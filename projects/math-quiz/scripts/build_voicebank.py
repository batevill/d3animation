#!/usr/bin/env python3
"""
Pre-populates the offline Math Quiz voicebank:
  projects/math-quiz/voicebank/<voice_id>/<sha1>.mp3

Covers all operators, question endings, option labels, answer reveals, hooks,
milestones, encouragements, and outros across all 9 UZ and 7 EN voices so renders
(paired with `vois/` 0..1000 numbers) run completely offline with 0 online calls.
"""
import argparse
import concurrent.futures
import json
import os
import subprocess
import sys

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
PROJECT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VOICEBANK_DIR = os.path.join(PROJECT_DIR, "voicebank")
TMP_DIR = os.path.join(PROJECT_DIR, "out", "tts_tmp")
sys.path.insert(0, os.path.join(ROOT_DIR, "vois"))
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from generate_vois import EN_VOICES, TRIM_FILTER, UZ_VOICES, find_edge_python
from math_common import collect_voicebank_texts, segment_cache_key

BATCH_SYNTH_SCRIPT = r'''
import asyncio, json, os, sys, edge_tts

async def synth_one(sem, mp3_path, voice, pitch, rate, text):
    if os.path.exists(mp3_path) and os.path.getsize(mp3_path) > 400:
        return None
    async with sem:
        for attempt in range(6):
            try:
                c = edge_tts.Communicate(text, voice, pitch=pitch, rate=rate)
                await asyncio.wait_for(c.save(mp3_path), timeout=20.0)
                return None
            except Exception as exc:
                if attempt == 5:
                    return f"Failed {mp3_path} ({text}): {exc}"
                await asyncio.sleep(1.0 * (attempt + 1))

async def main():
    jobs = json.loads(sys.stdin.read())
    sem = asyncio.Semaphore(6)
    tasks = [synth_one(sem, mp3, v, p, r, t) for mp3, v, p, r, t in jobs]
    done = 0
    errors = []
    for fut in asyncio.as_completed(tasks):
        err = await fut
        if err:
            errors.append(err)
        done += 1
        if done % 40 == 0 or done == len(tasks):
            print(f"Synthesized {done}/{len(tasks)}", flush=True)
    if errors:
        for e in errors[:5]:
            print(e, flush=True)
        raise RuntimeError(f"Batch had {len(errors)} failure(s)")

asyncio.run(main())
'''


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--lang", choices=["all", "uz", "en"], default="all")
    parser.add_argument("--speed", type=float, default=0.95)
    parser.add_argument("--batch-size", type=int, default=80)
    args = parser.parse_args()

    speed = max(0.7, min(1.2, args.speed))
    uz_texts, en_texts = collect_voicebank_texts()

    entries = []
    if args.lang in ("all", "uz"):
        for vp in UZ_VOICES:
            for t in uz_texts:
                entries.append((vp, t))
    if args.lang in ("all", "en"):
        for vp in EN_VOICES:
            for t in en_texts:
                entries.append((vp, t))

    os.makedirs(TMP_DIR, exist_ok=True)
    jobs = []
    conversions = []
    already = 0

    for vp, text in entries:
        key = segment_cache_key(vp["id"], text, speed=speed)
        final_mp3 = os.path.join(VOICEBANK_DIR, vp["id"], f"{key}.mp3")
        if os.path.exists(final_mp3) and os.path.getsize(final_mp3) > 400:
            already += 1
            continue
        os.makedirs(os.path.dirname(final_mp3), exist_ok=True)
        raw_mp3 = os.path.join(TMP_DIR, f"vb_{vp['id']}_{key}.raw.mp3")
        jobs.append((raw_mp3, vp["voice"], vp["pitch"], vp["rate"], text))
        conversions.append((raw_mp3, final_mp3))

    print(
        f"Math voicebank ({args.lang}, speed={speed:.2f}): {len(entries)} clips total | "
        f"{already} cached | {len(jobs)} to synthesize",
        flush=True,
    )
    if not jobs:
        return

    edge_py = find_edge_python()
    af_chain = f"{TRIM_FILTER},atempo={speed:.2f}" if abs(speed - 1.0) > 1e-3 else TRIM_FILTER

    def _trim_encode(pair):
        raw_mp3, final_mp3 = pair
        if not (os.path.exists(raw_mp3) and os.path.getsize(raw_mp3) > 400):
            return
        tmp_mp3 = f"{final_mp3}.tmp.mp3"
        subprocess.run(
            ["ffmpeg", "-y", "-i", raw_mp3, "-af", af_chain, "-ar", "44100", "-ac", "1", "-b:a", "96k", tmp_mp3, "-loglevel", "error"],
            check=True,
        )
        os.replace(tmp_mp3, final_mp3)
        if os.path.exists(raw_mp3):
            os.remove(raw_mp3)

    bs = max(1, args.batch_size)
    for start in range(0, len(jobs), bs):
        batch_jobs = jobs[start : start + bs]
        batch_conv = conversions[start : start + bs]
        print(f"Batch {start // bs + 1}/{(len(jobs) + bs - 1) // bs}: synthesizing {len(batch_jobs)} clips...", flush=True)
        subprocess.run([edge_py, "-c", BATCH_SYNTH_SCRIPT], input=json.dumps(batch_jobs), text=True, check=True)
        with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex:
            list(ex.map(_trim_encode, batch_conv))

    print("Math voicebank ready!", flush=True)


if __name__ == "__main__":
    main()
