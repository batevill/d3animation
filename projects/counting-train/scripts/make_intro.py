#!/usr/bin/env python3
"""
Fast single-clip generator for intro phrase or out-of-range numbers (>99 or <0).
Reuses UZ_VOICES from vois/generate_vois.py so there is a single source of truth.
"""
import argparse
import json
import os
import random
import subprocess
import sys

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

SYNTH_ONE = r'''
import asyncio, sys, edge_tts

async def main():
    mp3_path, voice, pitch, rate, text = sys.argv[1:6]
    for attempt in range(4):
        try:
            c = edge_tts.Communicate(text, voice, pitch=pitch, rate=rate)
            await asyncio.wait_for(c.save(mp3_path), timeout=10.0)
            return
        except Exception as exc:
            if attempt == 3:
                raise
            await asyncio.sleep(0.3)

asyncio.run(main())
'''


def synth_clip(text, vp, out_mp3):
    if os.path.exists(out_mp3) and os.path.getsize(out_mp3) > 400:
        return
    raw_mp3 = f"{out_mp3}.raw.{os.getpid()}.mp3"
    tmp_mp3 = f"{out_mp3}.tmp.{os.getpid()}.mp3"
    edge_py = find_edge_python()
    subprocess.run([edge_py, "-c", SYNTH_ONE, raw_mp3, vp["voice"], vp["pitch"], vp["rate"], text], check=True)
    subprocess.run(
        ["ffmpeg", "-y", "-i", raw_mp3, "-af", TRIM_FILTER, "-ar", "44100", "-ac", "1", "-b:a", "128k", tmp_mp3, "-loglevel", "error"],
        check=True,
    )
    os.replace(tmp_mp3, out_mp3)
    if os.path.exists(raw_mp3):
        os.remove(raw_mp3)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--mode", choices=["intro", "word"], default="intro")
    parser.add_argument("--from", dest="start_num", type=int, default=0)
    parser.add_argument("--to", dest="end_num", type=int, default=5)
    parser.add_argument("--step", dest="step_size", type=int, default=1)
    parser.add_argument("--num", type=int, default=0)
    parser.add_argument("--voice", default="random")
    parser.add_argument("--lang", choices=["uz", "en"], default="uz")
    args = parser.parse_args()

    lang = args.lang
    voice_pool = EN_VOICES if lang == "en" else UZ_VOICES
    num_to_word = number_to_english if lang == "en" else number_to_uzbek
    vp = random.choice(voice_pool) if args.voice == "random" else next((v for v in voice_pool if v["id"] == args.voice), random.choice(voice_pool))

    project_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    cache_dir = os.path.join(project_dir, "out", "live_cache")
    os.makedirs(cache_dir, exist_ok=True)

    if args.mode == "intro":
        step_mag = abs(args.step_size) if args.step_size != 0 else 1
        if lang == "en":
            if step_mag > 1:
                spoken_text = f"Now let's count by {num_to_word(step_mag)}s from {num_to_word(args.start_num)} to {num_to_word(args.end_num)}!"
                display_text = f"Let's count by {step_mag}s from {args.start_num} to {args.end_num}!"
            else:
                spoken_text = f"Now let's learn numbers from {num_to_word(args.start_num)} to {num_to_word(args.end_num)}!"
                display_text = f"Let's learn numbers from {args.start_num} to {args.end_num}!"
        else:
            if step_mag > 1:
                spoken_text = f"Hozir sizlar bilan {num_to_word(step_mag)} tadan {num_to_word(args.start_num)} dan {num_to_word(args.end_num)} gacha sanaymiz!"
                display_text = f"Hozir sizlar bilan {step_mag} tadan {args.start_num} dan {args.end_num} gacha sanaymiz!"
            else:
                spoken_text = f"Hozir sizlar bilan {num_to_word(args.start_num)} dan {num_to_word(args.end_num)} gacha sonlarni oʻrganamiz!"
                display_text = f"Hozir sizlar bilan {args.start_num} dan {args.end_num} gacha sonlarni oʻrganamiz!"
        step_tag = f"_st{step_mag}" if step_mag > 1 else ""
        fname = f"{lang}_intro_v2_{vp['id']}_{args.start_num}_{args.end_num}{step_tag}.mp3".replace("-", "m")
    else:
        bank_mp3 = os.path.join(ROOT_DIR, "vois", lang, vp["id"], f"{args.num}.mp3")
        if os.path.exists(bank_mp3) and os.path.getsize(bank_mp3) > 400:
            print(json.dumps({
                "audioUrl": f"/counting-media/voices/{lang}/{vp['id']}/{args.num}.mp3",
                "voiceId": vp["id"],
                "voiceLabel": vp["label"],
                "text": num_to_word(args.num),
            }, ensure_ascii=False))
            return
        spoken_text = f"{num_to_word(args.num)}!"
        display_text = num_to_word(args.num)
        fname = f"{lang}_word_{vp['id']}_{args.num}.mp3".replace("-", "m")

    out_mp3 = os.path.join(cache_dir, fname)
    synth_clip(spoken_text, vp, out_mp3)

    print(json.dumps({
        "audioUrl": f"/counting-media/out/live_cache/{fname}",
        "voiceId": vp["id"],
        "voiceLabel": vp["label"],
        "text": display_text,
    }, ensure_ascii=False))


if __name__ == "__main__":
    main()
