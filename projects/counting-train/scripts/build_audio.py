#!/usr/bin/env python3
"""
Fast Dynamic Uzbek Counting Audio & Timeline Builder.
- Uses pre-baked 0..100 clips from voicebank/ (sub-second generation even for 0..99!)
- Randomly switches voices every 2, 3, or 4 numbers so long sequences stay lively.
"""
import argparse
import concurrent.futures
import json
import math
import os
import random
import struct
import subprocess
import sys
import wave

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
sys.path.insert(0, os.path.join(ROOT_DIR, "vois"))
from generate_vois import (
    EN_VOICES,
    TRIM_FILTER,
    UZ_VOICES,
    find_edge_python,
    number_to_english,
    number_to_uzbek,
)

SYNTH_WORKER = r'''
import asyncio, json, sys, edge_tts

async def synth_one(mp3_path, voice, pitch, rate, text):
    c = edge_tts.Communicate(text, voice, pitch=pitch, rate=rate)
    await c.save(mp3_path)

async def run():
    jobs = json.loads(sys.argv[1])
    for mp3_path, voice, pitch, rate, text in jobs:
        for attempt in range(4):
            try:
                await asyncio.wait_for(synth_one(mp3_path, voice, pitch, rate, text), timeout=12.0)
                break
            except Exception as exc:
                if attempt == 3:
                    raise
                print("Retrying:", text, exc, flush=True)

asyncio.run(run())
'''


def get_wav_duration(wav_path):
    with wave.open(wav_path, "rb") as wf:
        return wf.getnframes() / float(wf.getframerate())


def ensure_marimba_loop(loop_wav):
    """Creates a tiny 4.8s seamless marimba loop WAV once so FFmpeg can mix it in milliseconds."""
    if os.path.exists(loop_wav) and os.path.getsize(loop_wav) > 1000:
        return
    sr = 44100
    scale = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50]
    melody = [0, 2, 4, 2, 3, 4, 5, 4, 2, 3, 1, 2, 0, 2, 3, 4]
    step_dur = 0.30
    total_samples = int(len(melody) * step_dur * sr)
    buf = bytearray()
    for i in range(total_samples):
        t = i / sr
        step_idx = int(t / step_dur) % len(melody)
        note_t = t - step_idx * step_dur
        freq = scale[melody[step_idx]]
        pluck = math.exp(-note_t * 14.0) * (
            math.sin(2 * math.pi * freq * note_t) + 0.25 * math.sin(2 * math.pi * freq * 2 * note_t)
        )
        bass_t = t % (step_dur * 4)
        bass = math.exp(-bass_t * 7.0) * math.sin(2 * math.pi * 130.81 * bass_t)
        s = int((0.050 * pluck + 0.030 * bass) * 32767)
        buf += struct.pack("<h", max(-32767, min(32767, s)))
    with wave.open(loop_wav, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(bytes(buf))


def mix_pops_fast(speech_wav, number_items):
    """Adds short pop chimes ONLY at the exact 0.12s windows where numbers appear (near-zero CPU)."""
    import array
    with wave.open(speech_wav, "rb") as wf:
        sr = wf.getframerate()
        arr = array.array("h")
        arr.frombytes(wf.readframes(wf.getnframes()))
    n = len(arr)
    scale = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50]
    chime_len = int(0.12 * sr)
    for idx, it in enumerate(number_items):
        idx0 = int(it["start"] * sr)
        note_freq = scale[idx % len(scale)] * 1.5
        for j in range(chime_len):
            pos = idx0 + j
            if pos >= n:
                break
            dt = j / sr
            chime = int(math.exp(-dt * 28.0) * 0.12 * 32767 * math.sin(2 * math.pi * note_freq * dt))
            v = arr[pos] + chime
            arr[pos] = 32767 if v > 32767 else (-32767 if v < -32767 else v)
    with wave.open(speech_wav, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(arr.tobytes())


def pick_other_voice(voice_pool, current_voice, forced_id="random"):
    if forced_id != "random":
        match = next((v for v in voice_pool if v["id"] == forced_id), None)
        if match:
            return match
    choices = [v for v in voice_pool if not current_voice or v["id"] != current_voice["id"]]
    return random.choice(choices)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--from", dest="start_num", type=int, default=0)
    parser.add_argument("--to", dest="end_num", type=int, default=5)
    parser.add_argument("--voice", default="random")
    parser.add_argument("--lang", choices=["uz", "en"], default="uz")
    parser.add_argument("--speed", type=float, default=0.84, help="Playback tempo for numbers (0.5..1.5)")
    parser.add_argument("--gap", type=float, default=0.55, help="Minimum pause duration in seconds between numbers")
    parser.add_argument("--min-beat", dest="min_beat", type=float, default=1.40, help="Minimum total duration (speech + pause) per number so young kids can repeat")
    args = parser.parse_args()

    num_speed = max(0.5, min(1.5, args.speed))
    num_gap = max(0.1, args.gap)
    min_beat = max(0.4, args.min_beat)
    lang = args.lang
    voice_pool = EN_VOICES if lang == "en" else UZ_VOICES
    num_to_word = number_to_english if lang == "en" else number_to_uzbek

    start_num = args.start_num
    end_num = args.end_num
    if abs(end_num - start_num) > 1000:
        raise ValueError("Range too large (max 1001 numbers).")

    step = 1 if end_num >= start_num else -1
    numbers = list(range(start_num, end_num + step, step))

    project_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    voices_dir = os.path.join(ROOT_DIR, "vois", lang)
    phrases_dir = os.path.join(project_dir, "phrases")
    tmp_dir = os.path.join(project_dir, "out", "tts_tmp")
    assets_dir = os.path.join(project_dir, "assets")
    out_dir = os.path.join(project_dir, "out")
    os.makedirs(tmp_dir, exist_ok=True)
    os.makedirs(assets_dir, exist_ok=True)
    os.makedirs(out_dir, exist_ok=True)

    # Assign voices: random switch every 2, 3, or 4 numbers!
    entries = []
    intro_voice = pick_other_voice(voice_pool, None, args.voice)
    if lang == "en":
        intro_spoken = f"Now let's learn numbers from {num_to_word(start_num)} to {num_to_word(end_num)}!"
        intro_display = f"Let's learn numbers from {start_num} to {end_num}!"
        outro_text = "Great job!"
    else:
        intro_spoken = f"Hozir sizlar bilan {num_to_word(start_num)} dan {num_to_word(end_num)} gacha sonlarni oʻrganamiz!"
        intro_display = f"Hozir sizlar bilan {start_num} dan {end_num} gacha sonlarni oʻrganamiz!"
        outro_text = "Barakalla!"

    entries.append({"kind": "intro", "num": None, "text": intro_spoken, "display": intro_display, "voice": intro_voice, "gap": 0.55})

    current_voice = intro_voice
    block_left = 0
    for n in numbers:
        if block_left <= 0:
            block_left = random.choice([2, 3, 4])
            current_voice = pick_other_voice(voice_pool, current_voice, args.voice)
        entries.append({"kind": "number", "num": n, "text": f"{num_to_word(n)}!", "voice": current_voice, "gap": num_gap})
        block_left -= 1

    outro_voice = pick_other_voice(voice_pool, current_voice, args.voice)
    entries.append({"kind": "outro", "num": None, "text": outro_text, "voice": outro_voice, "gap": 0.55})

    # Resolve each entry from voices/<id>/<n>.mp3 or phrases/ or synthesize on demand
    jobs = []
    conversions = []
    bank_conversions = []
    speed_tag = int(round(num_speed * 100))
    for idx, ent in enumerate(entries):
        v = ent["voice"]
        item_speed = num_speed if ent["kind"] == "number" else 1.0
        item_tag = speed_tag if ent["kind"] == "number" else 100
        safe_tag = f"{lang}_{v['id']}_s{item_tag}_{ent['kind']}_{start_num}_{end_num}_{ent['num']}".replace("-", "m")
        wav_path = os.path.join(tmp_dir, f"{safe_tag}.wav")
        ent["wav_path"] = wav_path

        tempo_args = ["-af", f"atempo={item_speed:.2f}"] if abs(item_speed - 1.0) > 1e-3 else []

        if ent["kind"] == "number":
            src_mp3 = os.path.join(voices_dir, v["id"], f"{ent['num']}.mp3")
            if os.path.exists(src_mp3) and os.path.getsize(src_mp3) > 400:
                if not os.path.exists(wav_path):
                    bank_conversions.append((src_mp3, tempo_args, wav_path))
                continue
        elif ent["kind"] == "outro":
            src_mp3 = os.path.join(phrases_dir, v["id"], "outro.mp3")
            if os.path.exists(src_mp3) and os.path.getsize(src_mp3) > 400:
                if not os.path.exists(wav_path):
                    bank_conversions.append((src_mp3, [], wav_path))
                continue

        # Dynamic fallback (e.g. intro sentence or unbaked numbers)
        if not (os.path.exists(wav_path) and os.path.getsize(wav_path) > 500):
            mp3_path = os.path.join(tmp_dir, f"{safe_tag}.tmp.mp3")
            jobs.append((mp3_path, v["voice"], v["pitch"], v["rate"], ent["text"]))
            conversions.append((mp3_path, wav_path, item_speed))

    if bank_conversions:
        def _conv_bank(item):
            src_mp3, t_args, wav_path = item
            subprocess.run(["ffmpeg", "-y", "-i", src_mp3, *t_args, "-ar", "44100", "-ac", "1", "-sample_fmt", "s16", wav_path, "-loglevel", "error"], check=True)
        with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex:
            list(ex.map(_conv_bank, bank_conversions))

    if jobs:
        edge_py = find_edge_python()
        subprocess.run([edge_py, "-c", SYNTH_WORKER, json.dumps(jobs)], check=True)
        for mp3_path, wav_path, item_speed in conversions:
            af_chain = f"{TRIM_FILTER},atempo={item_speed:.2f}" if abs(item_speed - 1.0) > 1e-3 else TRIM_FILTER
            subprocess.run(
                ["ffmpeg", "-y", "-i", mp3_path, "-af", af_chain, "-ar", "44100", "-ac", "1", "-sample_fmt", "s16", wav_path, "-loglevel", "error"],
                check=True,
            )
            if os.path.exists(mp3_path):
                os.remove(mp3_path)

    sr = 44100
    all_pcm = bytearray()
    cursor = 0.25
    all_pcm.extend(b"\x00\x00" * int(cursor * sr))

    timeline_items = []
    for ent in entries:
        dur = get_wav_duration(ent["wav_path"])
        with wave.open(ent["wav_path"], "rb") as wf:
            all_pcm.extend(wf.readframes(wf.getnframes()))

        item_start = round(cursor, 4)
        item_end = round(cursor + dur, 4)
        timeline_items.append({
            "kind": ent["kind"],
            "num": ent["num"],
            "word": num_to_word(ent["num"]) if ent["num"] is not None else ent.get("display", ent["text"]),
            "voiceId": ent["voice"]["id"],
            "voiceLabel": ent["voice"]["label"],
            "start": item_start,
            "end": item_end,
        })

        actual_gap = max(num_gap, min_beat - dur) if ent["kind"] == "number" else ent["gap"]
        all_pcm.extend(b"\x00\x00" * int(actual_gap * sr))
        cursor += dur + actual_gap

    speech_wav = os.path.join(tmp_dir, "speech_only.wav")
    with wave.open(speech_wav, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(bytes(all_pcm))

    mix_pops_fast(speech_wav, [x for x in timeline_items if x["kind"] == "number"])
    loop_wav = os.path.join(tmp_dir, "marimba_loop.wav")
    ensure_marimba_loop(loop_wav)

    master_wav = os.path.join(out_dir, "audio.wav")
    preview_mp3 = os.path.join(assets_dir, "audio.mp3")
    # Mix speech+pops with looped marimba music in native FFmpeg and emit both WAV and MP3 in one pass
    subprocess.run(
        [
            "ffmpeg", "-y",
            "-i", speech_wav,
            "-stream_loop", "-1", "-i", loop_wav,
            "-filter_complex", "[0:a][1:a]amix=inputs=2:duration=first:normalize=0,asplit=2[awav][amp3]",
            "-map", "[awav]", "-ar", "44100", "-ac", "1", master_wav,
            "-map", "[amp3]", "-b:a", "192k", preview_mp3,
            "-loglevel", "error",
        ],
        check=True,
    )

    voices_used = list(dict.fromkeys(x["voiceLabel"] for x in timeline_items))
    random_label = "Random (switching)" if lang == "en" else "Tasodifiy (almashuvchi)"
    timeline = {
        "lang": lang,
        "from": start_num,
        "to": end_num,
        "numbers": numbers,
        "voiceId": intro_voice["id"],
        "voiceLabel": random_label if args.voice == "random" else intro_voice["label"],
        "voicesUsed": voices_used,
        "duration": round(cursor, 3),
        "items": timeline_items,
    }
    timeline_path = os.path.join(assets_dir, "timeline.json")
    with open(timeline_path, "w") as f:
        json.dump(timeline, f, indent=2, ensure_ascii=False)

    print(f"Lang: {lang} | Range {start_num}..{end_num} | Voices: {len(voices_used)} | Duration: {timeline['duration']}s")


if __name__ == "__main__":
    main()
