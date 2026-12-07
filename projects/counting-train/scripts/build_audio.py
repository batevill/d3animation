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
    EN_ENCOURAGEMENTS,
    EN_VOICES,
    TRIM_FILTER,
    UZ_ENCOURAGEMENTS,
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


def ensure_marimba_loop(loop_wav, preview_mp3=None):
    """Creates a 19.2s seamless 4-chord (C-G-Am-F) children's marimba loop WAV + MP3 once."""
    if not (os.path.exists(loop_wav) and os.path.getsize(loop_wav) > 10000):
        sr = 44100
        # C5, D5, E5, F5, G5, A5, B5, C6
        scale = [523.25, 587.33, 659.25, 698.46, 783.99, 880.00, 987.77, 1046.50]
        # 64 steps x 0.30s = 19.2s across 4 cheerful bars: C -> G -> Am -> F/G
        melody = [
            0, 2, 4, 2, 7, 4, 2, 4, 0, 2, 4, 5, 4, 2, 1, 2,  # Bar 1: C major
            4, 2, 1, 4, 6, 4, 2, 1, 4, 5, 4, 2, 1, 2, 4, 2,  # Bar 2: G major
            5, 2, 0, 2, 5, 4, 2, 0, 5, 7, 5, 4, 2, 4, 5, 4,  # Bar 3: A minor
            3, 5, 7, 5, 3, 2, 0, 3, 4, 2, 1, 2, 4, 6, 7, 4,  # Bar 4: F -> G resolve
        ]
        # Bass roots per half-bar (8 steps = 2.4s): C3/G2, G2/D3, A2/E3, F2/G2
        bass_roots = [130.81, 98.00, 98.00, 146.83, 110.00, 164.81, 87.31, 98.00]
        step_dur = 0.30
        total_samples = int(len(melody) * step_dur * sr)
        buf = bytearray()
        for i in range(total_samples):
            t = i / sr
            step_idx = int(t / step_dur) % len(melody)
            note_t = t - step_idx * step_dur
            freq = scale[melody[step_idx]]
            pluck = math.exp(-note_t * 13.5) * (
                math.sin(2 * math.pi * freq * note_t) + 0.22 * math.sin(2 * math.pi * freq * 2 * note_t)
            )
            bass_idx = int(t / (step_dur * 8)) % len(bass_roots)
            bass_t = t % (step_dur * 4)
            bass_freq = bass_roots[bass_idx]
            bass = math.exp(-bass_t * 6.5) * math.sin(2 * math.pi * bass_freq * bass_t)
            s = int((0.048 * pluck + 0.028 * bass) * 32767)
            buf += struct.pack("<h", max(-32767, min(32767, s)))
        with wave.open(loop_wav, "wb") as wf:
            wf.setnchannels(1)
            wf.setsampwidth(2)
            wf.setframerate(sr)
            wf.writeframes(bytes(buf))

    if preview_mp3 and (not os.path.exists(preview_mp3) or os.path.getmtime(loop_wav) > os.path.getmtime(preview_mp3)):
        subprocess.run(
            ["ffmpeg", "-y", "-i", loop_wav, "-ar", "44100", "-ac", "1", "-b:a", "192k", preview_mp3, "-loglevel", "error"],
            check=True,
        )


def mix_pops_fast(speech_wav, number_items):
    """Adds pop chimes at numbers and sparkling arpeggios on 10 / 100 milestones."""
    import array
    with wave.open(speech_wav, "rb") as wf:
        sr = wf.getframerate()
        arr = array.array("h")
        arr.frombytes(wf.readframes(wf.getnframes()))
    n = len(arr)
    scale = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50]
    chime_len = int(0.12 * sr)
    for idx, it in enumerate(number_items):
        num_val = it.get("num")
        is_century = num_val is not None and num_val != 0 and num_val % 100 == 0
        is_decade = num_val is not None and num_val != 0 and num_val % 10 == 0
        idx0 = int(it["start"] * sr)

        if is_decade:
            notes = [1046.50, 1318.51, 1567.98, 2093.00] if is_century else [1046.50, 1318.51, 1567.98]
            note_len = int(0.24 * sr)
            step_samples = int(0.065 * sr)
            for k, nf in enumerate(notes):
                k0 = idx0 + k * step_samples
                for j in range(note_len):
                    pos = k0 + j
                    if pos >= n:
                        break
                    dt = j / sr
                    chime = int(math.exp(-dt * 16.0) * (0.11 if is_century else 0.095) * 32767 * math.sin(2 * math.pi * nf * dt))
                    v = arr[pos] + chime
                    arr[pos] = 32767 if v > 32767 else (-32767 if v < -32767 else v)
        else:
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


def mix_animal_bloops_fast(speech_wav, total_dur, timeline_items):
    """Adds subtle, gentle sparkle/bloop SFX every 1.5s when animals enter (ducked if speech is active)."""
    import array
    with wave.open(speech_wav, "rb") as wf:
        sr = wf.getframerate()
        arr = array.array("h")
        arr.frombytes(wf.readframes(wf.getnframes()))
    n = len(arr)
    bloop_len = int(0.065 * sr)
    speech_windows = [(it["start"], it["end"]) for it in timeline_items]
    slot = 0
    while True:
        ts = 0.06 if slot == 0 else slot * 1.5
        if ts >= total_dur - 0.55:
            break
        speaking = any(ts < e and (ts + 0.065) > s for s, e in speech_windows)
        amp = 0.018 if speaking else 0.042
        idx0 = int(ts * sr)
        f0 = 560.0 + (slot % 3) * 70.0
        for j in range(bloop_len):
            pos = idx0 + j
            if pos >= n:
                break
            dt = j / sr
            u = j / bloop_len
            env = math.sin(math.pi * u) * math.exp(-dt * 18.0)
            freq = f0 + 340.0 * u
            sample = int(env * amp * 32767 * math.sin(2 * math.pi * freq * dt))
            v = arr[pos] + sample
            arr[pos] = 32767 if v > 32767 else (-32767 if v < -32767 else v)
        slot += 1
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
    parser.add_argument("--step", dest="step_size", type=int, default=1, help="Counting step magnitude (e.g. 1, 2, 5, 10)")
    parser.add_argument("--voice", default="random")
    parser.add_argument("--lang", choices=["uz", "en"], default="uz")
    parser.add_argument("--speed", type=float, default=0.84, help="Playback tempo for numbers (0.5..1.5)")
    parser.add_argument("--gap", type=float, default=0.55, help="Minimum pause duration in seconds between numbers")
    parser.add_argument("--min-beat", dest="min_beat", type=float, default=1.40, help="Minimum total duration (speech + pause) per number so young kids can repeat")
    parser.add_argument("--encourage-every", dest="encourage_every", type=int, default=25, help="Insert short praise phrase every N numbers in >=30 videos (0 disables)")
    parser.add_argument("--no-animal-sfx", dest="no_animal_sfx", action="store_true", help="Disable subtle animal entrance bloop SFX")
    args = parser.parse_args()

    num_speed = max(0.5, min(1.5, args.speed))
    num_gap = max(0.1, args.gap)
    min_beat = max(0.4, args.min_beat)
    encourage_every = max(0, args.encourage_every)
    animal_sfx = not args.no_animal_sfx
    lang = args.lang
    voice_pool = EN_VOICES if lang == "en" else UZ_VOICES
    num_to_word = number_to_english if lang == "en" else number_to_uzbek

    start_num = args.start_num
    end_num = args.end_num
    step_mag = abs(args.step_size) if args.step_size != 0 else 1
    direction = 1 if end_num >= start_num else -1
    step = direction * step_mag
    numbers = list(range(start_num, end_num + direction, step))
    if len(numbers) > 1001:
        raise ValueError("Range too large (max 1001 numbers).")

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
        if step_mag > 1:
            intro_spoken = f"Now let's count by {num_to_word(step_mag)}s from {num_to_word(start_num)} to {num_to_word(end_num)}!"
            intro_display = f"Let's count by {step_mag}s from {start_num} to {end_num}!"
        else:
            intro_spoken = f"Now let's learn numbers from {num_to_word(start_num)} to {num_to_word(end_num)}!"
            intro_display = f"Let's learn numbers from {start_num} to {end_num}!"
        outro_text = "Great job!"
    else:
        if step_mag > 1:
            intro_spoken = f"Hozir sizlar bilan {num_to_word(step_mag)} tadan {num_to_word(start_num)} dan {num_to_word(end_num)} gacha sanaymiz!"
            intro_display = f"Hozir sizlar bilan {step_mag} tadan {start_num} dan {end_num} gacha sanaymiz!"
        else:
            intro_spoken = f"Hozir sizlar bilan {num_to_word(start_num)} dan {num_to_word(end_num)} gacha sonlarni oʻrganamiz!"
            intro_display = f"Hozir sizlar bilan {start_num} dan {end_num} gacha sonlarni oʻrganamiz!"
        outro_text = "Barakalla!"

    entries.append({"kind": "intro", "num": None, "text": intro_spoken, "display": intro_display, "voice": intro_voice, "gap": 0.55})

    enc_pool = EN_ENCOURAGEMENTS if lang == "en" else UZ_ENCOURAGEMENTS
    current_voice = intro_voice
    block_left = 0
    enc_idx = 0
    for idx_n, n in enumerate(numbers):
        if block_left <= 0:
            block_left = random.choice([2, 3, 4])
            current_voice = pick_other_voice(voice_pool, current_voice, args.voice)
        entries.append({"kind": "number", "num": n, "text": f"{num_to_word(n)}!", "voice": current_voice, "gap": num_gap})
        block_left -= 1

        if encourage_every > 0 and len(numbers) >= 30 and (idx_n + 1) % encourage_every == 0 and (len(numbers) - 1 - idx_n) >= 4:
            enc_fname, enc_text = enc_pool[enc_idx % len(enc_pool)]
            enc_idx += 1
            enc_voice = pick_other_voice(voice_pool, current_voice, args.voice)
            entries.append({"kind": "encourage", "num": None, "text": enc_text, "phrase_file": enc_fname, "voice": enc_voice, "gap": 0.45})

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
        step_tag = f"_st{step_mag}" if (ent["kind"] == "intro" and step_mag > 1) else ""
        safe_tag = f"{lang}_{v['id']}_s{item_tag}_{ent['kind']}_{start_num}_{end_num}{step_tag}_{ent['num']}".replace("-", "m")
        wav_path = os.path.join(tmp_dir, f"{safe_tag}.wav")
        ent["wav_path"] = wav_path

        tempo_args = ["-af", f"atempo={item_speed:.2f}"] if abs(item_speed - 1.0) > 1e-3 else []

        if ent["kind"] == "number":
            src_mp3 = os.path.join(voices_dir, v["id"], f"{ent['num']}.mp3")
            if os.path.exists(src_mp3) and os.path.getsize(src_mp3) > 400:
                if not os.path.exists(wav_path):
                    bank_conversions.append((src_mp3, tempo_args, wav_path))
                continue
        elif ent["kind"] in ("outro", "encourage"):
            pfile = ent.get("phrase_file", "outro.mp3")
            src_mp3 = os.path.join(phrases_dir, v["id"], pfile)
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
    if animal_sfx:
        mix_animal_bloops_fast(speech_wav, cursor, timeline_items)
    loop_wav = os.path.join(tmp_dir, "marimba_loop_v2.wav")
    phrases_loop_mp3 = os.path.join(phrases_dir, "marimba_loop.mp3")
    ensure_marimba_loop(loop_wav, phrases_loop_mp3)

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
        "step": step,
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

    # Generate YouTube-ready chapters.txt (00:00 Intro + grouped number sections)
    def fmt_ts(sec):
        total = max(0, int(sec))
        h, rem = divmod(total, 3600)
        m, s = divmod(rem, 60)
        return f"{h}:{m:02d}:{s:02d}" if h > 0 else f"{m:02d}:{s:02d}"

    num_items = [x for x in timeline_items if x["kind"] == "number"]
    chunk = 10
    groups = [num_items[i:i + chunk] for i in range(0, len(num_items), chunk)]
    if len(groups) > 1 and len(groups[-1]) <= 3:
        groups[-2].extend(groups[-1])
        groups.pop()

    chapter_lines = ["00:00 Intro"]
    for grp in groups:
        a, b = grp[0]["num"], grp[-1]["num"]
        label = f"{a}" if a == b else f"{a} - {b}"
        chapter_lines.append(f"{fmt_ts(grp[0]['start'])} {label}")
    chapters_text = "\n".join(chapter_lines) + "\n"

    chapters_assets_path = os.path.join(assets_dir, "chapters.txt")
    step_suffix = f"_step{step_mag}" if step_mag > 1 else ""
    chapters_out_path = os.path.join(out_dir, f"chapters_{lang}_{start_num}_{end_num}{step_suffix}.txt")
    for cp in (chapters_assets_path, chapters_out_path):
        with open(cp, "w", encoding="utf-8") as cf:
            cf.write(chapters_text)

    print(f"Lang: {lang} | Range {start_num}..{end_num} (step={step}) | Voices: {len(voices_used)} | Duration: {timeline['duration']}s")
    print(f"Chapters saved: {chapters_out_path}")


if __name__ == "__main__":
    main()
