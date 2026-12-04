#!/usr/bin/env python3
"""
Generates a two-voice English dialogue track with exact word-level timestamps
for the 2D Top-Down Traffic Explainer Shorts template.
"""
import asyncio
import json
import math
import os
import re
import struct
import subprocess
import sys
import wave

# Resolve edge-tts inside pipx cache or current python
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
        "speaker": "instructor",
        "voice": "en-US-AndrewNeural",
        "rate": "+8%",
        "scene": "hook",
        "text": "Five places where overtaking is strictly forbidden. You'll memorize all five in one minute.",
        "gap_after": 0.25,
    },
    {
        "id": "alex_problem",
        "speaker": "alex",
        "voice": "en-US-BrianNeural",
        "rate": "+10%",
        "scene": "problem",
        "text": "Hey coach, this tractor is crawling ahead of me. I'm going to pass it right now!",
        "gap_after": 0.25,
    },
    {
        "id": "rule_1",
        "speaker": "instructor",
        "voice": "en-US-AndrewNeural",
        "rate": "+8%",
        "scene": "intersection",
        "text": "First place: intersections. Overtaking at a signalized intersection is forbidden. Even without traffic lights, never overtake if you are on a minor road.",
        "gap_after": 0.30,
    },
    {
        "id": "rule_2",
        "speaker": "instructor",
        "voice": "en-US-AndrewNeural",
        "rate": "+8%",
        "scene": "crosswalk",
        "text": "Second: pedestrian crosswalks. A tractor blocks your view of anyone stepping out. Never overtake at a zebra crossing.",
        "gap_after": 0.30,
    },
    {
        "id": "rule_3",
        "speaker": "instructor",
        "voice": "en-US-AndrewNeural",
        "rate": "+8%",
        "scene": "bridge",
        "text": "Third: bridges and overpasses. Overtaking is banned both on top of a bridge and underneath an overpass.",
        "gap_after": 0.30,
    },
    {
        "id": "rule_4",
        "speaker": "instructor",
        "voice": "en-US-AndrewNeural",
        "rate": "+8%",
        "scene": "railway",
        "text": "Fourth: railway crossings. Overtaking is strictly forbidden right on the tracks and within one hundred meters before the crossing.",
        "gap_after": 0.30,
    },
    {
        "id": "rule_5",
        "speaker": "instructor",
        "voice": "en-US-AndrewNeural",
        "rate": "+8%",
        "scene": "blind_hill",
        "text": "Fifth: blind curves and hilltops. You cannot see oncoming traffic around a bend or over the crest of a hill. Zero overtaking.",
        "gap_after": 0.30,
    },
    {
        "id": "recap",
        "speaker": "instructor",
        "voice": "en-US-AndrewNeural",
        "rate": "+6%",
        "scene": "recap",
        "text": "Repeat after me: intersection, crosswalk, bridge, railway, blind curve. Never overtake in these five places.",
        "gap_after": 0.25,
    },
    {
        "id": "ending",
        "speaker": "alex",
        "voice": "en-US-BrianNeural",
        "rate": "+8%",
        "scene": "ending",
        "text": "Got it, coach! I'll stay patient and follow behind the tractor.",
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


def add_sfx_and_bed(speech_wav, out_wav, cue_events):
    """Mixes subtle clean UI pop SFX at scene transitions and a soft background pulse."""
    with wave.open(speech_wav, "rb") as wf:
        sr = wf.getframerate()
        raw = wf.readframes(wf.getnframes())
    n = len(raw) // 2
    samples = list(struct.unpack(f"<{n}h", raw))

    # Add crisp short UI pop when each rule/scene activates
    pop_times = [c["start"] for c in cue_events if c["scene"] in ("intersection", "crosswalk", "bridge", "railway", "blind_hill", "recap")]
    for pt in pop_times:
        idx0 = int(pt * sr)
        pop_len = int(0.08 * sr)
        for j in range(pop_len):
            if idx0 + j >= n:
                break
            dt = j / sr
            freq = 620 + (dt / 0.08) * 340
            env = math.exp(-dt * 42.0)
            pop = int(env * 0.16 * 32767 * math.sin(2 * math.pi * freq * dt))
            samples[idx0 + j] = max(-32767, min(32767, samples[idx0 + j] + pop))

    # Very subtle warm background beat (112 BPM) so Shorts feels lively without competing with speech
    beat_period = 60.0 / 112.0
    for i in range(n):
        t = i / sr
        bp = t % beat_period
        kick = math.exp(-bp * 30.0) * math.sin(2 * math.pi * (88 - bp * 120) * bp)
        pad = 0.25 * math.sin(2 * math.pi * 110 * t) + 0.15 * math.sin(2 * math.pi * 165 * t)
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
            "speaker": item["speaker"],
            "scene": item["scene"],
            "text": item["text"],
            "start": cue_start,
            "end": cue_end,
            "words": shifted_words,
        })

        gap_samples = int(item["gap_after"] * sr)
        all_pcm.extend(b"\x00\x00" * gap_samples)
        cursor += dur + item["gap_after"]
        print(f"[{cue_start:5.2f}s - {cue_end:5.2f}s] ({item['speaker']}) {item['text']}")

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

