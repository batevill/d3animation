#!/usr/bin/env python3
"""
Pre-populates the offline Kids Quiz voicebank:
  projects/kids-quiz/voicebank/<voice_id>/<sha1>.mp3

Includes all 34 animals' short names, clues, questions, facts, fruits & counting phrases,
and repeatable phrases across all 9 UZ voices and 7 EN voices (plus optional colors phrases),
matching `build_audio.py`'s exact cache keys at speed=0.95 so CLI renders run offline in <2s!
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

from generate_vois import (
    EN_ENCOURAGEMENTS,
    EN_VOICES,
    TRIM_FILTER,
    UZ_ENCOURAGEMENTS,
    UZ_VOICES,
    find_edge_python,
)
from quiz_common import en_count_phrase, segment_cache_key as cache_key, uz_count_phrase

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
        if done % 50 == 0 or done == len(tasks):
            print(f"Synthesized {done}/{len(tasks)}", flush=True)
    if errors:
        for e in errors[:5]:
            print(e, flush=True)
        raise RuntimeError(f"Batch had {len(errors)} failure(s)")

asyncio.run(main())
'''


def expand_voices(uz_texts, en_texts):
    entries = []
    for vp in UZ_VOICES:
        for t in sorted(uz_texts):
            entries.append((vp, t))
    for vp in EN_VOICES:
        for t in sorted(en_texts):
            entries.append((vp, t))
    return entries


def collect_animals_entries():
    pool_path = os.path.join(PROJECT_DIR, "scenarios", "animals_pool.json")
    with open(pool_path, "r", encoding="utf-8") as f:
        animals = json.load(f)["animals"]

    uz_texts = {
        "Bugun qaysi qiziqarli hayvonlarni topamiz? Keling, birga oʻynaymiz!",
        "Barakalla!",
        *(enc for _, enc in UZ_ENCOURAGEMENTS),
    }
    en_texts = {
        "What amazing animals will we discover today? Let's play!",
        "Great job!",
        *(enc for _, enc in EN_ENCOURAGEMENTS),
    }

    for a in animals:
        uz_texts.add(a["uzLook"])
        uz_texts.add(a["uzQuestion"])
        uz_texts.add(f"Bu {a['uz'].lower()}! Inglizchada:")
        uz_sound = f"{a['soundUz']} " if a.get("speakSound") else ""
        uz_texts.add(f"{uz_sound}{a['uzFact']}")
        uz_texts.add(f"{a['uz']}!")

        en_texts.add(a["enLook"])
        en_texts.add(a["enQuestion"])
        en_texts.add(f"{a['en']}!")
        article = "an" if a["en"][0].lower() in "aeiou" else "a"
        en_sound = f" {a['soundEn']}" if a.get("speakSound") else ""
        en_texts.add(f"It's {article} {a['en'].lower()}!{en_sound}")
        en_texts.add(a["enFact"])

    return expand_voices(uz_texts, en_texts)


def collect_colors_entries():
    pool_path = os.path.join(PROJECT_DIR, "scenarios", "colors_pool.json")
    with open(pool_path, "r", encoding="utf-8") as f:
        colors = json.load(f)["colors"]

    uz_texts = {
        "Bugun qaysi ranglarni topamiz? Keling, birga oʻynaymiz!",
        "Barakalla!",
    }
    en_texts = {
        "What colors will we discover today? Let's play!",
        "Great job!",
        *(enc for _, enc in EN_ENCOURAGEMENTS),
    }
    for c in colors:
        uz_texts.add(f"Bu {c['uz'].lower()} rang! Inglizchada:")
        uz_texts.add(f"{c['uz']}!")
        en_texts.add(f"{c['en']}!")
        for obj in c["objects"]:
            uz_texts.add(obj["uzLook"])
            uz_texts.add(obj["uzQuestion"])
            for _, enc in UZ_ENCOURAGEMENTS:
                uz_texts.add(f"Bu {obj['uzName']}! {enc}")
            en_texts.add(obj["enLook"])
            en_texts.add(obj["enQuestion"])
            en_texts.add(f"It's {c['en']}! {obj['enName'].capitalize()}!")

    return expand_voices(uz_texts, en_texts)


def collect_fruits_entries():
    pool_path = os.path.join(PROJECT_DIR, "scenarios", "fruits_pool.json")
    with open(pool_path, "r", encoding="utf-8") as f:
        fruits = json.load(f)["fruits"]

    uz_texts = {
        "Qaysi mevalarni topamiz? Keling, sanaymiz!",
        "Sanaymiz!",
        "Barakalla!",
    }
    en_texts = {
        "What fruits will we find? Let's count!",
        "Let's count!",
        "Great job!",
    }
    for fr in fruits:
        n = int(fr.get("count", 3))
        uz_texts.add(fr["uzLook"])
        uz_texts.add(fr["uzQuestion"])
        uz_texts.add(f"Bu {fr['uz'].lower()}! Inglizchada:")
        uz_texts.add(f"{fr['uz']}!")
        for _, enc in UZ_ENCOURAGEMENTS:
            uz_texts.add(f"{uz_count_phrase(n, fr['uz'])} {enc}")

        en_texts.add(fr["enLook"])
        en_texts.add(fr["enQuestion"])
        en_texts.add(f"{fr['en']}!")
        if fr["id"] == "grapes":
            en_texts.add(f"They're {fr['en'].lower()}!")
        else:
            article = "an" if fr["en"][0].lower() in "aeiou" else "a"
            en_texts.add(f"It's {article} {fr['en'].lower()}!")
        for _, enc in EN_ENCOURAGEMENTS:
            en_texts.add(f"{en_count_phrase(n, fr)} {enc}")

    return expand_voices(uz_texts, en_texts)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--topic", choices=["animals", "colors", "fruits", "both", "all"], default="animals")
    parser.add_argument("--speed", type=float, default=0.95)
    parser.add_argument("--batch-size", type=int, default=60)
    args = parser.parse_args()

    entries = []
    if args.topic in ("animals", "both", "all"):
        entries.extend(collect_animals_entries())
    if args.topic in ("colors", "both", "all"):
        entries.extend(collect_colors_entries())
    if args.topic in ("fruits", "all"):
        entries.extend(collect_fruits_entries())

    af_chain = f"{TRIM_FILTER},atempo={args.speed:.2f}" if abs(args.speed - 1.0) > 1e-3 else TRIM_FILTER
    migrated = 0
    jobs = []
    conversions = []
    seen = set()

    for vp, text in entries:
        key = cache_key(vp["id"], text, speed=args.speed)
        vdir = os.path.join(VOICEBANK_DIR, vp["id"])
        os.makedirs(vdir, exist_ok=True)
        out_mp3 = os.path.join(vdir, f"{key}.mp3")
        if out_mp3 in seen:
            continue
        seen.add(out_mp3)

        if os.path.exists(out_mp3) and os.path.getsize(out_mp3) > 400:
            continue

        cached_wav = os.path.join(TMP_DIR, f"seg_{vp['id']}_{key}.wav")
        if os.path.exists(cached_wav) and os.path.getsize(cached_wav) > 500:
            subprocess.run(
                ["ffmpeg", "-y", "-i", cached_wav, "-ar", "44100", "-ac", "1", "-b:a", "96k", out_mp3, "-loglevel", "error"],
                check=True,
            )
            migrated += 1
            continue

        raw_mp3 = os.path.join(vdir, f"{key}.raw.mp3")
        jobs.append((raw_mp3, vp["voice"], vp["pitch"], vp["rate"], text))
        conversions.append((raw_mp3, out_mp3))

    print(
        f"Voicebank ({args.topic}): {len(seen)} total | {len(seen) - len(jobs) - migrated} already banked | {migrated} migrated from tmp | {len(jobs)} to synthesize",
        flush=True,
    )

    if jobs:
        edge_py = find_edge_python()
        bs = max(1, args.batch_size)
        total = len(jobs)
        num_batches = (total + bs - 1) // bs

        def _trim(pair):
            raw_mp3, out_mp3 = pair
            subprocess.run(
                ["ffmpeg", "-y", "-i", raw_mp3, "-af", af_chain, "-ar", "44100", "-ac", "1", "-b:a", "96k", out_mp3, "-loglevel", "error"],
                check=True,
            )
            if os.path.exists(raw_mp3):
                os.remove(raw_mp3)

        for b_idx in range(num_batches):
            s = b_idx * bs
            e = min(total, s + bs)
            print(f"[Batch {b_idx + 1}/{num_batches}] Synthesizing {s + 1}..{e} of {total}...", flush=True)
            subprocess.run([edge_py, "-c", BATCH_SYNTH_SCRIPT], input=json.dumps(jobs[s:e]), text=True, check=True)
            with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex:
                list(ex.map(_trim, conversions[s:e]))

    total_files = sum(
        len([fn for fn in os.listdir(os.path.join(VOICEBANK_DIR, d)) if fn.endswith(".mp3") and not fn.endswith(".raw.mp3")])
        for d in os.listdir(VOICEBANK_DIR)
        if os.path.isdir(os.path.join(VOICEBANK_DIR, d))
    )
    print(f"Done! Voicebank total files: {total_files}")


if __name__ == "__main__":
    main()
