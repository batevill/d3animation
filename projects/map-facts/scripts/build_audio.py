#!/usr/bin/env python3
"""
Generates energetic English narration + exact WordBoundary timestamps
for the original "5 Wild Facts About Uzbekistan" 2D infographic Short.
"""
import json
import math
import os
import struct
import subprocess
import sys
import wave


def find_edge_python():
    cache_root = os.path.expanduser("~/.cache/pipx")
    if os.path.isdir(cache_root):
        for root, dirs, files in os.walk(cache_root):
            if "edge-tts" in files and "python" in files:
                return os.path.join(root, "python")
    return sys.executable


SCRIPT = [
    {
        "id": "hook",
        "scene": "hook",
        "badge": "5 WILD FACTS",
        "question": "",
        "voice": "en-US-AndrewNeural",
        "rate": "+10%",
        "text": "Five mind-blowing facts about Uzbekistan. Wait until you hear the last one!",
        "gap_after": 0.22,
    },
    {
        "id": "fact_1_intro",
        "scene": "landlocked_globe",
        "badge": "FACT 1 • GEOGRAPHY",
        "question": "DOUBLE LANDLOCKED?",
        "voice": "en-US-AndrewNeural",
        "rate": "+10%",
        "text": "Fact one. Only two countries on Earth require crossing at least two borders to reach an ocean.",
        "gap_after": 0.18,
    },
    {
        "id": "fact_1_detail",
        "scene": "landlocked_maps",
        "badge": "FACT 1 • GEOGRAPHY",
        "question": "NO OCEAN ACCESS",
        "voice": "en-US-AndrewNeural",
        "rate": "+10%",
        "text": "One is tiny Liechtenstein in Europe. The other is Uzbekistan, surrounded entirely by landlocked neighbors. And the Caspian? That's a lake!",
        "gap_after": 0.25,
    },
    {
        "id": "fact_2",
        "scene": "silk_road",
        "badge": "FACT 2 • SILK ROAD",
        "question": "WHAT'S THE SECRET?",
        "voice": "en-US-AndrewNeural",
        "rate": "+10%",
        "text": "Fact two. Uzbekistan ranks third globally in silk production, right behind China and India. Why? The historic Silk Road passed straight through its cities!",
        "gap_after": 0.25,
    },
    {
        "id": "fact_3",
        "scene": "uranium",
        "badge": "FACT 3 • ENERGY",
        "question": "WHY DOES IT MATTER?",
        "voice": "en-US-AndrewNeural",
        "rate": "+10%",
        "text": "Fact three. It's the world's fifth-largest uranium producer, supplying about seven percent of global output to power nuclear plants for millions of homes.",
        "gap_after": 0.25,
    },
    {
        "id": "fact_4_intro",
        "scene": "gold_map",
        "badge": "FACT 4 • GOLD",
        "question": "130 TONS PER YEAR",
        "voice": "en-US-AndrewNeural",
        "rate": "+10%",
        "text": "Fact four. Uzbekistan mines roughly one hundred thirty tons of gold every year, ranking in the global top ten.",
        "gap_after": 0.18,
    },
    {
        "id": "fact_4_pit",
        "scene": "muruntau_pit",
        "badge": "FACT 4 • MURUNTAU",
        "question": "HOW DEEP IS IT?",
        "voice": "en-US-AndrewNeural",
        "rate": "+10%",
        "text": "Its Muruntau mine in the Kyzylkum Desert stretches three point five kilometers wide and over six hundred meters deep — nearly double the height of the Eiffel Tower!",
        "gap_after": 0.25,
    },
    {
        "id": "fact_5",
        "scene": "reserves",
        "badge": "FACT 5 • RESERVES",
        "question": "HOW DOES IT WORK?",
        "voice": "en-US-AndrewNeural",
        "rate": "+10%",
        "text": "Fact five. Over eighty percent of Uzbekistan's national reserves are held in physical gold. Its Central Bank buys domestic gold instead of relying only on dollars.",
        "gap_after": 0.25,
    },
    {
        "id": "cta",
        "scene": "cta",
        "badge": "YOUR TURN",
        "question": "WHICH FACT WON?",
        "voice": "en-US-AndrewNeural",
        "rate": "+8%",
        "text": "Which fact surprised you the most? Drop your pick in the comments!",
        "gap_after": 0.45,
    },
]

SYNTH_WORKER = r'''
import asyncio, json, sys, edge_tts

async def run():
    cfg = json.loads(sys.argv[1])
    out_mp3 = sys.argv[2]
    out_json = sys.argv[3]
    c = edge_tts.Communicate(cfg["text"], cfg["voice"], rate=cfg["rate"], boundary="WordBoundary")
    words = []
    with open(out_mp3, "wb") as f:
        async for msg in c.stream():
            if msg["type"] == "audio":
                f.write(msg["data"])
            elif msg["type"] == "WordBoundary":
                words.append({
                    "word": msg["text"],
                    "start": msg["offset"] / 1e7,
                    "end": (msg["offset"] + msg["duration"]) / 1e7,
                })
    with open(out_json, "w") as wf:
        json.dump(words, wf)

asyncio.run(run())
'''


def get_wav_duration(wav_path):
    with wave.open(wav_path, "rb") as wf:
        return wf.getnframes() / float(wf.getframerate())


def add_sfx_and_bed(speech_wav, out_wav, cues):
    """Adds crisp transition pops and a subtle modern ambient synth pulse."""
    with wave.open(speech_wav, "rb") as wf:
        sr = wf.getframerate()
        raw = wf.readframes(wf.getnframes())
    n = len(raw) // 2
    samples = list(struct.unpack(f"<{n}h", raw))

    # Crisp transition whoosh/pop on major cue starts
    for c in cues[1:]:
        idx0 = int(c["start"] * sr)
        pop_len = int(0.09 * sr)
        for j in range(pop_len):
            if idx0 + j >= n:
                break
            dt = j / sr
            freq = 520 + (dt / 0.09) * 420
            env = math.exp(-dt * 38.0)
            pop = int(env * 0.14 * 32767 * math.sin(2 * math.pi * freq * dt))
            samples[idx0 + j] = max(-32767, min(32767, samples[idx0 + j] + pop))

    # Warm modern documentary beat (116 BPM)
    beat_period = 60.0 / 116.0
    for i in range(n):
        t = i / sr
        bp = t % beat_period
        kick = math.exp(-bp * 28.0) * math.sin(2 * math.pi * (86 - bp * 110) * bp)
        pad = 0.25 * math.sin(2 * math.pi * 130.81 * t) + 0.18 * math.sin(2 * math.pi * 196.0 * t)
        bed = int((0.045 * kick + 0.012 * pad) * 32767)
        samples[i] = max(-32767, min(32767, samples[i] + bed))

    with wave.open(out_wav, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(struct.pack(f"<{n}h", *samples))


def main():
    edge_py = find_edge_python()
    project_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    tmp_dir = os.path.join(project_dir, "out", "tts_tmp")
    assets_dir = os.path.join(project_dir, "assets")
    out_dir = os.path.join(project_dir, "out")
    os.makedirs(tmp_dir, exist_ok=True)
    os.makedirs(assets_dir, exist_ok=True)
    os.makedirs(out_dir, exist_ok=True)

    sr = 44100
    all_pcm = bytearray()
    cursor = 0.0
    timeline_cues = []

    for idx, item in enumerate(SCRIPT):
        mp3_path = os.path.join(tmp_dir, f"{idx:02d}_{item['id']}.mp3")
        wav_path = os.path.join(tmp_dir, f"{idx:02d}_{item['id']}.wav")
        wjson_path = os.path.join(tmp_dir, f"{idx:02d}_{item['id']}.json")

        if not (os.path.exists(mp3_path) and os.path.getsize(mp3_path) > 500 and os.path.exists(wjson_path)):
            for attempt in range(4):
                try:
                    subprocess.run(
                        [edge_py, "-c", SYNTH_WORKER, json.dumps(item), mp3_path, wjson_path],
                        check=True,
                    )
                    break
                except subprocess.CalledProcessError:
                    if attempt == 3:
                        raise
                    print(f"Retrying TTS for {item['id']} (attempt {attempt + 2})...")

        subprocess.run(
            ["ffmpeg", "-y", "-i", mp3_path, "-ar", str(sr), "-ac", "1", "-sample_fmt", "s16", wav_path, "-loglevel", "error"],
            check=True,
        )

        dur = get_wav_duration(wav_path)
        with wave.open(wav_path, "rb") as wf:
            all_pcm.extend(wf.readframes(wf.getnframes()))

        raw_words = json.load(open(wjson_path))
        shifted_words = [
            {
                "word": w["word"],
                "start": round(cursor + w["start"], 4),
                "end": round(cursor + w["end"], 4),
            }
            for w in raw_words
        ]

        cue_start = round(cursor, 4)
        cue_end = round(cursor + dur, 4)
        timeline_cues.append({
            "id": item["id"],
            "scene": item["scene"],
            "badge": item["badge"],
            "question": item["question"],
            "text": item["text"],
            "start": cue_start,
            "end": cue_end,
            "words": shifted_words,
        })

        gap_samples = int(item["gap_after"] * sr)
        all_pcm.extend(b"\x00\x00" * gap_samples)
        cursor += dur + item["gap_after"]
        print(f"[{cue_start:5.2f}s - {cue_end:5.2f}s] {item['scene']}: {item['text']}")

    speech_wav = os.path.join(tmp_dir, "speech_only.wav")
    with wave.open(speech_wav, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(bytes(all_pcm))

    master_wav = os.path.join(out_dir, "audio.wav")
    add_sfx_and_bed(speech_wav, master_wav, timeline_cues)

    preview_mp3 = os.path.join(assets_dir, "audio.mp3")
    subprocess.run(
        ["ffmpeg", "-y", "-i", master_wav, "-b:a", "192k", preview_mp3, "-loglevel", "error"],
        check=True,
    )

    timeline = {
        "duration": round(cursor, 3),
        "cues": timeline_cues,
    }
    timeline_path = os.path.join(assets_dir, "timeline.json")
    with open(timeline_path, "w") as f:
        json.dump(timeline, f, indent=2)

    print(f"Total duration: {timeline['duration']}s -> saved {timeline_path} & {master_wav}")


if __name__ == "__main__":
    main()

