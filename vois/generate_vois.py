#!/usr/bin/env python3
"""
Populates:
  - vois/uz/<voice_folder>/0.mp3 .. 99.mp3  (9 Uzbek voice folders x 100 files)
  - vois/en/<voice_folder>/0.mp3 .. 99.mp3  (7 English teen voice folders x 100 files)
  - projects/counting-train/phrases/<uz_folder>/outro.mp3
"""
import argparse
import concurrent.futures
import json
import os
import subprocess
import sys

UZ_VOICES = [
    {"id": "01_madina_tabiiy", "label": "Madina (Tabiiy)", "voice": "uz-UZ-MadinaNeural", "pitch": "+0Hz", "rate": "-4%"},
    {"id": "02_madina_yosh", "label": "Madina (Yosh, quvnoq)", "voice": "uz-UZ-MadinaNeural", "pitch": "+14Hz", "rate": "-2%"},
    {"id": "03_madina_osmir", "label": "Madina (Oʻsmir, shodon)", "voice": "uz-UZ-MadinaNeural", "pitch": "+24Hz", "rate": "+0%"},
    {"id": "04_madina_mayin_sekin", "label": "Madina (Mayin, sokin)", "voice": "uz-UZ-MadinaNeural", "pitch": "+8Hz", "rate": "-10%"},
    {"id": "05_madina_quvnoq_tez", "label": "Madina (Quvnoq, chaqqon)", "voice": "uz-UZ-MadinaNeural", "pitch": "+18Hz", "rate": "+6%"},
    {"id": "06_sardor_tabiiy", "label": "Sardor (Tabiiy)", "voice": "uz-UZ-SardorNeural", "pitch": "+0Hz", "rate": "-4%"},
    {"id": "07_sardor_yosh", "label": "Sardor (Yosh, jonli)", "voice": "uz-UZ-SardorNeural", "pitch": "+18Hz", "rate": "-2%"},
    {"id": "08_sardor_osmir", "label": "Sardor (Oʻsmir, shodon)", "voice": "uz-UZ-SardorNeural", "pitch": "+30Hz", "rate": "+0%"},
    {"id": "09_sardor_shodon_tez", "label": "Sardor (Chaqqon, tez)", "voice": "uz-UZ-SardorNeural", "pitch": "+22Hz", "rate": "+6%"},
]

EN_VOICES = [
    {"id": "01_teen_girl_ana_us_warm", "label": "Ana (US Teen Girl)", "voice": "en-US-AnaNeural", "pitch": "-6Hz", "rate": "-6%"},
    {"id": "02_teen_girl_maisie_uk_sweet", "label": "Maisie (UK Teen Girl)", "voice": "en-GB-MaisieNeural", "pitch": "-4Hz", "rate": "-5%"},
    {"id": "03_teen_girl_ava_us_cheerful", "label": "Ava (US Cheerful)", "voice": "en-US-AvaMultilingualNeural", "pitch": "+14Hz", "rate": "-6%"},
    {"id": "04_teen_girl_emma_us_clear", "label": "Emma (US Clear)", "voice": "en-US-EmmaMultilingualNeural", "pitch": "+12Hz", "rate": "-4%"},
    {"id": "05_teen_boy_brian_us_chill", "label": "Brian (US Teen Boy)", "voice": "en-US-BrianMultilingualNeural", "pitch": "+22Hz", "rate": "-5%"},
    {"id": "06_teen_boy_andrew_us_friendly", "label": "Andrew (US Friendly)", "voice": "en-US-AndrewMultilingualNeural", "pitch": "+24Hz", "rate": "-5%"},
    {"id": "07_teen_boy_ryan_uk_energetic", "label": "Ryan (UK Teen Boy)", "voice": "en-GB-RyanNeural", "pitch": "+24Hz", "rate": "-4%"},
]

UZ_ENCOURAGEMENTS = [("enc_0.mp3", "Zoʻr!"), ("enc_1.mp3", "Davom etamiz!")]
EN_ENCOURAGEMENTS = [("enc_0.mp3", "Awesome!"), ("enc_1.mp3", "Keep going!")]

UZ_ONES = ["nol", "bir", "ikki", "uch", "toʻrt", "besh", "olti", "yetti", "sakkiz", "toʻqqiz"]
UZ_TENS = ["", "oʻn", "yigirma", "oʻttiz", "qirq", "ellik", "oltmish", "yetmish", "sakson", "toʻqson"]

EN_0_19 = [
    "Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
    "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen",
]
EN_TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"]


def number_to_uzbek(n: int) -> str:
    if n < 0:
        return "minus " + number_to_uzbek(-n)
    if n < 10:
        return UZ_ONES[n]
    if n < 100:
        t, o = divmod(n, 10)
        return UZ_TENS[t] if o == 0 else f"{UZ_TENS[t]} {UZ_ONES[o]}"
    if n < 1000:
        h, rem = divmod(n, 100)
        p = "yuz" if h == 1 else f"{UZ_ONES[h]} yuz"
        return p if rem == 0 else f"{p} {number_to_uzbek(rem)}"
    if n < 1_000_000:
        th, rem = divmod(n, 1000)
        p = "ming" if th == 1 else f"{number_to_uzbek(th)} ming"
        return p if rem == 0 else f"{p} {number_to_uzbek(rem)}"
    return str(n)


def number_to_english(n: int) -> str:
    if n < 0:
        return "minus " + number_to_english(-n)
    if n < 20:
        return EN_0_19[n]
    if n < 100:
        t, o = divmod(n, 10)
        return EN_TENS[t] if o == 0 else f"{EN_TENS[t]}-{EN_0_19[o].lower()}"
    if n < 1000:
        h, rem = divmod(n, 100)
        p = f"{EN_0_19[h]} hundred"
        return p if rem == 0 else f"{p} {number_to_english(rem).lower()}"
    if n < 1_000_000:
        th, rem = divmod(n, 1000)
        p = f"{number_to_english(th)} thousand"
        return p if rem == 0 else f"{p} {number_to_english(rem).lower()}"
    return str(n)


def find_edge_python():
    cache_root = os.path.expanduser("~/.cache/pipx")
    if os.path.isdir(cache_root):
        for root, dirs, files in os.walk(cache_root):
            if "edge-tts" in files and "python" in files:
                return os.path.join(root, "python")
    return sys.executable


BATCH_SYNTH_SCRIPT = r'''
import asyncio, json, sys, edge_tts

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
                await asyncio.sleep(1.2 * (attempt + 1))

async def main():
    jobs = json.loads(sys.stdin.read())
    sem = asyncio.Semaphore(3)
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
        print(f"Total failed in batch: {len(errors)}", flush=True)

import os
asyncio.run(main())
'''

TRIM_FILTER = (
    "silenceremove=start_periods=1:start_duration=0.01:start_threshold=-42dB,"
    "areverse,"
    "silenceremove=start_periods=1:start_duration=0.01:start_threshold=-42dB,"
    "areverse"
)


def trim_to_mp3(pair):
    raw_mp3, out_mp3 = pair
    if not (os.path.exists(raw_mp3) and os.path.getsize(raw_mp3) > 400):
        return False
    subprocess.run(
        [
            "ffmpeg", "-y", "-i", raw_mp3,
            "-af", TRIM_FILTER,
            "-ar", "44100", "-ac", "1", "-b:a", "128k",
            out_mp3, "-loglevel", "error",
        ],
        check=True,
    )
    if os.path.exists(raw_mp3):
        os.remove(raw_mp3)
    return True


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--from", dest="start_num", type=int, default=0)
    parser.add_argument("--to", dest="end_num", type=int, default=99)
    parser.add_argument("--lang", choices=["uz", "en", "both"], default="both")
    parser.add_argument("--batch-size", type=int, default=50)
    args = parser.parse_args()

    if args.end_num < args.start_num:
        raise ValueError("--to must be >= --from")

    num_range = range(args.start_num, args.end_num + 1)

    vois_dir = os.path.dirname(os.path.abspath(__file__))
    root_dir = os.path.dirname(vois_dir)
    phrases_dir = os.path.join(root_dir, "projects", "counting-train", "phrases")

    jobs = []
    conversions = []

    # 1. 9 Uzbek folders + outro phrases
    if args.lang in ("uz", "both"):
        for vp in UZ_VOICES:
            vdir = os.path.join(vois_dir, "uz", vp["id"])
            pdir = os.path.join(phrases_dir, vp["id"])
            os.makedirs(vdir, exist_ok=True)
            os.makedirs(pdir, exist_ok=True)

            for n in num_range:
                out_mp3 = os.path.join(vdir, f"{n}.mp3")
                if os.path.exists(out_mp3) and os.path.getsize(out_mp3) > 400:
                    continue
                tmp_mp3 = os.path.join(vdir, f"{n}.raw.mp3")
                jobs.append((tmp_mp3, vp["voice"], vp["pitch"], vp["rate"], f"{number_to_uzbek(n)}!"))
                conversions.append((tmp_mp3, out_mp3))

            outro_mp3 = os.path.join(pdir, "outro.mp3")
            if not (os.path.exists(outro_mp3) and os.path.getsize(outro_mp3) > 400):
                tmp_mp3 = os.path.join(pdir, "outro.raw.mp3")
                jobs.append((tmp_mp3, vp["voice"], vp["pitch"], vp["rate"], "Barakalla!"))
                conversions.append((tmp_mp3, outro_mp3))

            for enc_fname, enc_text in UZ_ENCOURAGEMENTS:
                enc_mp3 = os.path.join(pdir, enc_fname)
                if not (os.path.exists(enc_mp3) and os.path.getsize(enc_mp3) > 400):
                    tmp_mp3 = os.path.join(pdir, f"{enc_fname}.raw.mp3")
                    jobs.append((tmp_mp3, vp["voice"], vp["pitch"], vp["rate"], enc_text))
                    conversions.append((tmp_mp3, enc_mp3))

    # 2. 7 English folders + outro phrases
    if args.lang in ("en", "both"):
        for vp in EN_VOICES:
            vdir = os.path.join(vois_dir, "en", vp["id"])
            pdir = os.path.join(phrases_dir, vp["id"])
            os.makedirs(vdir, exist_ok=True)
            os.makedirs(pdir, exist_ok=True)
            for n in num_range:
                out_mp3 = os.path.join(vdir, f"{n}.mp3")
                if os.path.exists(out_mp3) and os.path.getsize(out_mp3) > 400:
                    continue
                tmp_mp3 = os.path.join(vdir, f"{n}.raw.mp3")
                jobs.append((tmp_mp3, vp["voice"], vp["pitch"], vp["rate"], f"{number_to_english(n)}!"))
                conversions.append((tmp_mp3, out_mp3))

            outro_mp3 = os.path.join(pdir, "outro.mp3")
            if not (os.path.exists(outro_mp3) and os.path.getsize(outro_mp3) > 400):
                tmp_mp3 = os.path.join(pdir, "outro.raw.mp3")
                jobs.append((tmp_mp3, vp["voice"], vp["pitch"], vp["rate"], "Great job!"))
                conversions.append((tmp_mp3, outro_mp3))

            for enc_fname, enc_text in EN_ENCOURAGEMENTS:
                enc_mp3 = os.path.join(pdir, enc_fname)
                if not (os.path.exists(enc_mp3) and os.path.getsize(enc_mp3) > 400):
                    tmp_mp3 = os.path.join(pdir, f"{enc_fname}.raw.mp3")
                    jobs.append((tmp_mp3, vp["voice"], vp["pitch"], vp["rate"], enc_text))
                    conversions.append((tmp_mp3, enc_mp3))

    if jobs:
        total = len(jobs)
        bs = max(1, args.batch_size)
        num_batches = (total + bs - 1) // bs
        print(f"Generating {total} missing MP3 files ({args.start_num}..{args.end_num}) in {num_batches} batch(es)...", flush=True)
        edge_py = find_edge_python()
        for b_idx in range(num_batches):
            s = b_idx * bs
            e = min(total, s + bs)
            print(f"[Batch {b_idx + 1}/{num_batches}] Synthesizing {s + 1}..{e} of {total}...", flush=True)
            subprocess.run([edge_py, "-c", BATCH_SYNTH_SCRIPT], input=json.dumps(jobs[s:e]), text=True, check=True)
            print(f"[Batch {b_idx + 1}/{num_batches}] Trimming silence...", flush=True)
            with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex:
                list(ex.map(trim_to_mp3, conversions[s:e]))

    for lang, pool in [("uz", UZ_VOICES), ("en", EN_VOICES)]:
        if args.lang not in (lang, "both"):
            continue
        for vp in pool:
            vdir = os.path.join(vois_dir, lang, vp["id"])
            files = [f for f in os.listdir(vdir) if f.endswith(".mp3") and not f.endswith(".raw.mp3")]
            print(f"vois/{lang}/{vp['id']}: {len(files)} files")


if __name__ == "__main__":
    main()
