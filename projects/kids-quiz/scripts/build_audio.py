#!/usr/bin/env python3
"""
AI-free Bilingual Audio, Random Color Selector, Procedural SFX & Timeline Builder
for Kids Color Quiz (videos/colors/{uz,en}/).

Features:
- Every run picks main colors randomly (or deterministically via --seed) with
  warm/cool contrast balancing and random concrete vector props.
- In 'uz' mode, Uzbek sentences use UZ_VOICES while target English color names
  are spoken separately by paired EN_VOICES for crisp native pronunciation.
- Emits timeline.json, out/audio.wav, assets/audio.mp3, and YouTube .txt metadata.
"""
import argparse
import array
import hashlib
import json
import math
import os
import random
import subprocess
import sys
import wave

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
PROJECT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
COUNTING_SCRIPTS_DIR = os.path.join(ROOT_DIR, "projects", "counting-train", "scripts")
sys.path.insert(0, os.path.join(ROOT_DIR, "vois"))
sys.path.insert(0, COUNTING_SCRIPTS_DIR)

from generate_vois import (
    EN_ENCOURAGEMENTS,
    EN_VOICES,
    TRIM_FILTER,
    UZ_ENCOURAGEMENTS,
    UZ_VOICES,
    find_edge_python,
)
from build_audio import ensure_marimba_loop, get_wav_duration, pick_other_voice

SYNTH_WORKER = r'''
import asyncio, json, sys, edge_tts

async def synth_one(sem, mp3_path, voice, pitch, rate, text):
    async with sem:
        for attempt in range(4):
            try:
                c = edge_tts.Communicate(text, voice, pitch=pitch, rate=rate)
                await asyncio.wait_for(c.save(mp3_path), timeout=15.0)
                return
            except Exception as exc:
                if attempt == 3:
                    raise
                print("Retrying TTS:", text, exc, flush=True)
                await asyncio.sleep(0.5 * (attempt + 1))

async def run():
    jobs = json.loads(sys.stdin.read())
    sem = asyncio.Semaphore(4)
    await asyncio.gather(*(synth_one(sem, mp3, v, p, r, t) for mp3, v, p, r, t in jobs))

asyncio.run(run())
'''


NATURE_SCENES = [
    "lake_fishing",
    "mountain_river",
    "waterfall_valley",
    "rainbow_pond",
    "sunset_valley",
]


def load_colors_pool():
    pool_path = os.path.join(PROJECT_DIR, "scenarios", "colors_pool.json")
    with open(pool_path, "r", encoding="utf-8") as f:
        return json.load(f)["colors"]


def order_for_contrast(items):
    if len(items) <= 2:
        return list(items)
    remaining = list(items)
    ordered = [remaining.pop(0)]
    while remaining:
        prev = ordered[-1]
        diff_idx = next((i for i, c in enumerate(remaining) if c["group"] != prev["group"]), 0)
        ordered.append(remaining.pop(diff_idx))
    return ordered


def select_random_colors(pool_name="core", count=4, seed=None, color_ids=None, fixed_objects=False):
    all_colors = load_colors_pool()
    by_id = {c["id"]: c for c in all_colors}
    actual_seed = seed if seed is not None else random.SystemRandom().randint(10000, 99999)
    rng = random.Random(actual_seed)

    if color_ids:
        chosen = []
        for raw_id in color_ids:
            cid = raw_id.strip().lower()
            if cid in by_id and by_id[cid] not in chosen:
                chosen.append(by_id[cid])
        if not chosen:
            raise ValueError(f"No valid colors matched: {color_ids}")
    else:
        if pool_name == "primary":
            candidates = [c for c in all_colors if (c.get("primary") or (count > 3 and c["id"] == "green"))]
        elif pool_name == "full" or count > 8:
            candidates = list(all_colors)
        else:
            candidates = [c for c in all_colors if c.get("tier") == "core"]

        safe_count = max(1, min(len(candidates), count))
        cool = [c for c in candidates if c["group"] != "warm"]
        warm = [c for c in candidates if c["group"] == "warm"]
        rng.shuffle(cool)
        rng.shuffle(warm)

        if safe_count >= 3 and cool and warm and pool_name != "primary":
            target_cool = min(len(cool), max(1, safe_count // 2))
            target_warm = min(len(warm), safe_count - target_cool)
            picked = cool[:target_cool] + warm[:target_warm]
            if len(picked) < safe_count:
                rest = cool[target_cool:] + warm[target_warm:]
                rng.shuffle(rest)
                picked.extend(rest[: safe_count - len(picked)])
            rng.shuffle(picked)
            chosen = order_for_contrast(picked)
        else:
            shuffled = list(candidates)
            rng.shuffle(shuffled)
            chosen = order_for_contrast(shuffled[:safe_count])

    picks = []
    for c in chosen:
        obj = c["objects"][0] if fixed_objects else rng.choice(c["objects"])
        picks.append({
            "colorId": c["id"],
            "en": c["en"],
            "uz": c["uz"],
            "fill": c["fill"],
            "shade": c["shade"],
            "stroke": c["stroke"],
            "bgTint": c["bgTint"],
            "group": c["group"],
            "propId": obj["id"],
            "enName": obj["enName"],
            "uzName": obj["uzName"],
            "enLook": obj["enLook"],
            "enQuestion": obj["enQuestion"],
            "uzLook": obj["uzLook"],
            "uzQuestion": obj["uzQuestion"],
        })
    return actual_seed, picks


def pair_en_voice(uz_voice, rng):
    is_female = "madina" in uz_voice["id"]
    female_en = [v for v in EN_VOICES if "girl" in v["id"]]
    male_en = [v for v in EN_VOICES if "boy" in v["id"]]
    pool = female_en if is_female and female_en else (male_en if male_en else EN_VOICES)
    return rng.choice(pool)


def synthesize_segments_to_cache(segments, tmp_dir, speed=0.94):
    """Synthesizes unique (voice, text, speed) TTS segments into cached 44.1kHz mono WAVs."""
    import concurrent.futures
    jobs = []
    conversions = []
    seen_wavs = set()
    speed_tag = int(round(speed * 100))

    for seg in segments:
        vp = seg["voice"]
        text = seg["text"]
        key = hashlib.sha1(f"{vp['id']}|{speed_tag}|{text}".encode("utf-8")).hexdigest()[:16]
        wav_path = os.path.join(tmp_dir, f"seg_{vp['id']}_{key}.wav")
        seg["wav_path"] = wav_path
        if wav_path in seen_wavs:
            continue
        seen_wavs.add(wav_path)
        if not (os.path.exists(wav_path) and os.path.getsize(wav_path) > 500):
            mp3_path = os.path.join(tmp_dir, f"seg_{vp['id']}_{key}.tmp.mp3")
            jobs.append((mp3_path, vp["voice"], vp["pitch"], vp["rate"], text))
            conversions.append((mp3_path, wav_path))

    if jobs:
        edge_py = find_edge_python()
        subprocess.run([edge_py, "-c", SYNTH_WORKER], input=json.dumps(jobs), text=True, check=True)
        af_chain = f"{TRIM_FILTER},atempo={speed:.2f}" if abs(speed - 1.0) > 1e-3 else TRIM_FILTER

        def _conv(pair):
            mp3_path, wav_path = pair
            subprocess.run(
                ["ffmpeg", "-y", "-i", mp3_path, "-af", af_chain, "-ar", "44100", "-ac", "1", "-sample_fmt", "s16", wav_path, "-loglevel", "error"],
                check=True,
            )
            if os.path.exists(mp3_path):
                os.remove(mp3_path)

        with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex:
            list(ex.map(_conv, conversions))


def add_tone(arr, sr, start_sec, freq_from, freq_to, dur, amp, wave_shape="sine"):
    n = len(arr)
    idx0 = int(start_sec * sr)
    total = int(dur * sr)
    for j in range(total):
        pos = idx0 + j
        if pos < 0 or pos >= n:
            continue
        dt = j / sr
        u = j / max(1, total)
        env = math.sin(math.pi * min(1.0, u / 0.12)) if u < 0.12 else math.exp(-(dt - dur * 0.12) * (6.5 / max(0.05, dur)))
        freq = freq_from + (freq_to - freq_from) * u
        val = math.sin(2 * math.pi * freq * dt)
        if wave_shape == "soft_bell":
            val = 0.78 * val + 0.22 * math.sin(2 * math.pi * freq * 2.0 * dt)
        s = int(env * amp * 32767 * val)
        v = arr[pos] + s
        arr[pos] = 32767 if v > 32767 else (-32767 if v < -32767 else v)


def mix_quiz_sfx(speech_wav, timeline_items):
    with wave.open(speech_wav, "rb") as wf:
        sr = wf.getframerate()
        arr = array.array("h")
        arr.frombytes(wf.readframes(wf.getnframes()))

    for it in timeline_items:
        kind = it["kind"]
        st = it["start"]
        en = it["end"]
        dur = max(0.1, en - st)

        if kind == "intro_clue":
            add_tone(arr, sr, st + 0.02, 420.0, 680.0, 0.09, 0.11)
        elif kind == "question_wait":
            # 3 gentle countdown woodblock ticks synced with 3..2..1 ring
            for k, frac in enumerate((0.20, 0.50, 0.80)):
                freq = 780.0 if k < 2 else 980.0
                add_tone(arr, sr, st + dur * frac, freq, freq * 0.85, 0.055, 0.09)
        elif kind == "reveal_fill":
            # Immediate celebration tada arpeggio as answer reveals
            for k, nf in enumerate((523.25, 659.25, 783.99, 1046.50)):
                add_tone(arr, sr, st + 0.03 + k * 0.065, nf, nf, 0.24, 0.11, "soft_bell")
        elif kind == "finale":
            scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.50]
            for idx, cue in enumerate(it.get("cues", [])):
                nf = scale[idx % len(scale)]
                add_tone(arr, sr, cue["start"], nf, nf, 0.14, 0.10, "soft_bell")
        elif kind == "outro":
            for nf in (523.25, 659.25, 783.99, 1046.50):
                add_tone(arr, sr, st + 0.02, nf, nf, 0.38, 0.065, "soft_bell")

    with wave.open(speech_wav, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(arr.tobytes())


def build_youtube_metadata(lang, picks, seed):
    if lang == "en":
        color_list = ", ".join(p["en"] for p in picks)
        title = f"Learn Colors for Kids ({color_list}) 🎨 | Color Quiz for Toddlers & Preschool #colors #kids"
        hook = f"Can you guess these colors? Let's learn {color_list}! 🎨"
        desc = (
            f"{hook}\n\n"
            "Welcome to a fun, calm, and interactive color guessing quiz for toddlers and preschoolers (ages 3–5)! "
            "Children look at each colorful object, get a 3-2-1 countdown to name its color, and celebrate when the answer pops up!\n\n"
            f"🌈 Colors in this video: {color_list}\n\n"
            "🎯 Perfect for:\n"
            "• Toddlers and preschoolers learning basic colors\n"
            "• Kindergarten color recognition & vocabulary practice\n"
            "• Interactive parent-child guessing games\n\n"
            "👍 Like and subscribe for more colorful learning videos!\n\n"
            "#LearnColors #ColorsForKids #PreschoolLearning #KidsQuiz #Toddlers #colors"
        )
        tags = (
            f"learn colors, colors for kids, colors for toddlers, color quiz for kids, preschool colors, "
            f"educational videos for kids, guess the color, {color_list.lower()}, toddler learning, kindergarten colors, seed {seed}"
        )
    else:
        color_list_uz = ", ".join(p["uz"] for p in picks)
        color_list_en = ", ".join(p["en"] for p in picks)
        title = f"Ranglarni O‘rganamiz ({color_list_uz}) 🎨 | Bolalar uchun inglizcha ranglar | Learn Colors #ranglar #bolalar"
        hook = f"Keling, {color_list_uz} ranglarini birga topamiz va inglizchasini o‘rganamiz! 🎨"
        desc = (
            f"{hook}\n\n"
            "3–5 yoshli bolajonlar uchun qiziqarli va interaktiv ranglar viktorinasi! "
            "Ekranda yorqin rangli obyekt ko‘rsatiladi, 3-2-1 taymerda bola uning rangini aytishga ulguradi, so‘ngra javob va inglizcha nomi aniq talaffuz qilinadi.\n\n"
            f"🌈 Ushbu videodagi ranglar: {color_list_uz} ({color_list_en})\n\n"
            "🎯 Kimlar uchun:\n"
            "• Kichkintoylar va bog‘cha yoshidagi bolalar\n"
            "• Ranglarni o‘zbek va ingliz tillarida o‘rganuvchilar\n"
            "• Interaktiv savol-javob mashqlari\n\n"
            "👍 Video yoqqan bo‘lsa layk bosing va kanalimizga obuna bo‘ling!\n\n"
            "#RanglarniOrganamiz #BolalarUchun #InglizchaRanglar #LearnColors #Bogcha #ranglar"
        )
        tags = (
            f"ranglarni organamiz, bolalar uchun ranglar, inglizcha ranglar, ranglar viktorinasi, bogcha bolalari uchun, "
            f"kichkintoylar uchun dars, {color_list_uz.lower()}, {color_list_en.lower()}, learn colors uzbek, seed {seed}"
        )
    return f"=== TITLE ===\n{title}\n\n=== DESCRIPTION ===\n{desc}\n\n=== TAGS ===\n{tags}\n"


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--topic", choices=["colors"], default="colors")
    parser.add_argument("--lang", choices=["uz", "en"], default="uz")
    parser.add_argument("--count", type=int, default=4, help="Number of random colors per video (default 4)")
    parser.add_argument("--pool", choices=["core", "primary", "full"], default="core")
    parser.add_argument("--scene", choices=["random"] + NATURE_SCENES, default="random")
    parser.add_argument("--seed", type=int, default=None, help="Random seed (omit for fresh random pick each run)")
    parser.add_argument("--colors", default=None, help="Optional comma-separated color IDs override (e.g. red,blue,yellow,green)")
    parser.add_argument("--fixed-objects", action="store_true", help="Use default first object per color instead of random object")
    parser.add_argument("--voice", default="random")
    parser.add_argument("--speed", type=float, default=0.95, help="Speech rate multiplier (0.7..1.2)")
    parser.add_argument("--out-name", dest="out_name", default=None, help="Optional output file stem (e.g. learn_colors)")
    parser.add_argument("--meta-out", dest="meta_out", default=None, help="Output path for YouTube metadata .txt")
    args = parser.parse_args()

    lang = args.lang
    speech_speed = max(0.7, min(1.2, args.speed))
    color_ids = [x.strip() for x in args.colors.split(",") if x.strip()] if args.colors else None
    actual_seed, picks = select_random_colors(
        pool_name=args.pool,
        count=args.count,
        seed=args.seed,
        color_ids=color_ids,
        fixed_objects=args.fixed_objects,
    )
    rng = random.Random(actual_seed)
    scene_id = rng.choice(NATURE_SCENES) if args.scene == "random" else args.scene

    tmp_dir = os.path.join(PROJECT_DIR, "out", "tts_tmp")
    assets_dir = os.path.join(PROJECT_DIR, "assets")
    out_dir = os.path.join(PROJECT_DIR, "out")
    phrases_dir = os.path.join(ROOT_DIR, "projects", "counting-train", "phrases")
    os.makedirs(tmp_dir, exist_ok=True)
    os.makedirs(assets_dir, exist_ok=True)
    os.makedirs(out_dir, exist_ok=True)

    main_pool = EN_VOICES if lang == "en" else UZ_VOICES
    enc_pool = EN_ENCOURAGEMENTS if lang == "en" else UZ_ENCOURAGEMENTS
    rng_py = random.Random(actual_seed + 7)
    cur_voice = (
        next((v for v in main_pool if v["id"] == args.voice), None)
        if args.voice != "random"
        else rng_py.choice(main_pool)
    ) or main_pool[0]

    # Build structured timeline blocks with list of speech segments
    blocks = []
    all_segments = []

    def add_seg(voice, text, pause_after=0.0):
        seg = {"voice": voice, "text": text, "pause_after": pause_after}
        all_segments.append(seg)
        return seg

    # 1. Hook
    hook_text = (
        "What colors will we discover today? Let's play!"
        if lang == "en"
        else "Bugun qaysi ranglarni topamiz? Keling, birga oʻynaymiz!"
    )
    blocks.append({
        "kind": "hook",
        "colorIndex": None,
        "display": "What colors will we find?" if lang == "en" else "Bugun qaysi ranglarni topamiz?",
        "segments": [add_seg(cur_voice, hook_text, 0.22)],
        "tail_pad": 0.0,
    })

    # 2. Per-color 4-stage interactive micro-cycle
    for idx, p in enumerate(picks):
        if args.voice == "random":
            others = [v for v in main_pool if v["id"] != cur_voice["id"]]
            cur_voice = rng_py.choice(others) if others else cur_voice
        en_voice = cur_voice if lang == "en" else pair_en_voice(cur_voice, rng_py)

        look_phrase = p["enLook"] if lang == "en" else p["uzLook"]
        question_spoken = p["enQuestion"] if lang == "en" else p["uzQuestion"]
        question_disp = question_spoken.upper()

        # Stage A: intro_clue (show colorful object & invite child to look)
        blocks.append({
            "kind": "intro_clue",
            "colorIndex": idx,
            "display": look_phrase,
            "segments": [add_seg(cur_voice, look_phrase, 0.14)],
            "tail_pad": 0.0,
        })

        # Stage B: question_wait (ask "What color is this X?" + 3-2-1 thinking pause)
        blocks.append({
            "kind": "question_wait",
            "colorIndex": idx,
            "display": question_disp,
            "segments": [add_seg(cur_voice, question_spoken, 0.0)],
            "tail_pad": 1.80,
        })

        # Stage C: reveal_fill (paint wave + bilingual pronunciation + praise)
        _, enc_text = enc_pool[idx % len(enc_pool)]
        if lang == "en":
            segs = [
                add_seg(en_voice, f"It's {p['en']}! {p['enName'].capitalize()}!", 0.14),
                add_seg(en_voice, enc_text, 0.0),
            ]
            rev_disp = f"IT'S {p['en'].upper()}!"
        else:
            segs = [
                add_seg(cur_voice, f"Bu {p['uz'].lower()} rang! Inglizchada:", 0.10),
                add_seg(en_voice, f"{p['en']}!", 0.14),
                add_seg(cur_voice, f"Bu {p['uzName']}! {enc_text}", 0.0),
            ]
            rev_disp = f"BU {p['uz'].upper()} RANG!"

        blocks.append({
            "kind": "reveal_fill",
            "colorIndex": idx,
            "display": rev_disp,
            "segments": segs,
            "tail_pad": 0.05,
        })

        # Stage D: reinforce (short joyful hold with unlocked palette dot)
        blocks.append({
            "kind": "reinforce",
            "colorIndex": idx,
            "display": p["enName"].upper() if lang == "en" else f"{p['uz'].upper()} • {p['en'].upper()}",
            "segments": [],
            "tail_pad": 0.50,
        })

    # 3. Finale rainbow recap
    finale_segs = []
    for idx, p in enumerate(picks):
        en_voice = cur_voice if lang == "en" else pair_en_voice(cur_voice, rng_py)
        if lang == "en":
            finale_segs.append({"colorIndex": idx, "segs": [add_seg(en_voice, f"{p['en']}!", 0.14)]})
        else:
            finale_segs.append({
                "colorIndex": idx,
                "segs": [
                    add_seg(cur_voice, f"{p['uz']}!", 0.08),
                    add_seg(en_voice, f"{p['en']}!", 0.14),
                ],
            })
    blocks.append({
        "kind": "finale",
        "colorIndex": None,
        "display": "LOOK AT ALL THE COLORS!" if lang == "en" else "RANGLARNI TAKRORLAYMIZ!",
        "finale_groups": finale_segs,
        "segments": [],
        "tail_pad": 0.15,
    })

    # 4. Outro
    outro_voice = rng_py.choice([v for v in main_pool if v["id"] != cur_voice["id"]] or main_pool)
    outro_text = "Great job!" if lang == "en" else "Barakalla!"
    blocks.append({
        "kind": "outro",
        "colorIndex": None,
        "display": outro_text.upper(),
        "segments": [add_seg(outro_voice, outro_text, 0.0)],
        "tail_pad": 0.55,
    })

    # Synthesize all speech segments into cached WAVs
    synthesize_segments_to_cache(all_segments, tmp_dir, speed=speech_speed)

    # Assemble master speech PCM & exact timeline timestamps
    sr = 44100
    all_pcm = bytearray()
    cursor = 0.25
    all_pcm.extend(b"\x00\x00" * int(cursor * sr))

    timeline_items = []
    for blk in blocks:
        blk_start = round(cursor, 4)
        cues = []

        if blk["kind"] == "finale":
            for grp in blk["finale_groups"]:
                c_start = round(cursor, 4)
                for seg in grp["segs"]:
                    dur = get_wav_duration(seg["wav_path"])
                    with wave.open(seg["wav_path"], "rb") as wf:
                        all_pcm.extend(wf.readframes(wf.getnframes()))
                    cursor += dur
                    if seg["pause_after"] > 0:
                        all_pcm.extend(b"\x00\x00" * int(seg["pause_after"] * sr))
                        cursor += seg["pause_after"]
                c_end = round(cursor, 4)
                cues.append({"colorIndex": grp["colorIndex"], "start": c_start, "end": c_end})
        else:
            for seg in blk["segments"]:
                dur = get_wav_duration(seg["wav_path"])
                with wave.open(seg["wav_path"], "rb") as wf:
                    all_pcm.extend(wf.readframes(wf.getnframes()))
                cursor += dur
                if seg["pause_after"] > 0:
                    all_pcm.extend(b"\x00\x00" * int(seg["pause_after"] * sr))
                    cursor += seg["pause_after"]

        if blk["tail_pad"] > 0:
            all_pcm.extend(b"\x00\x00" * int(blk["tail_pad"] * sr))
            cursor += blk["tail_pad"]

        blk_end = round(cursor, 4)
        item_entry = {
            "kind": blk["kind"],
            "colorIndex": blk["colorIndex"],
            "display": blk["display"],
            "start": blk_start,
            "end": blk_end,
        }
        if cues:
            item_entry["cues"] = cues
        timeline_items.append(item_entry)

    speech_wav = os.path.join(tmp_dir, "quiz_speech_only.wav")
    with wave.open(speech_wav, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(bytes(all_pcm))

    mix_quiz_sfx(speech_wav, timeline_items)

    counting_tmp = os.path.join(ROOT_DIR, "projects", "counting-train", "out", "tts_tmp")
    os.makedirs(counting_tmp, exist_ok=True)
    loop_wav = os.path.join(counting_tmp, "marimba_loop_v2.wav")
    phrases_loop_mp3 = os.path.join(phrases_dir, "marimba_loop.mp3")
    ensure_marimba_loop(loop_wav, phrases_loop_mp3)

    master_wav = os.path.join(out_dir, "audio.wav")
    preview_mp3 = os.path.join(assets_dir, "audio.mp3")
    subprocess.run(
        [
            "ffmpeg", "-y",
            "-i", speech_wav,
            "-stream_loop", "-1", "-i", loop_wav,
            "-filter_complex", "[1:a]volume=0.75[bg];[0:a][bg]amix=inputs=2:duration=first:normalize=0,asplit=2[awav][amp3]",
            "-map", "[awav]", "-ar", "44100", "-ac", "1", master_wav,
            "-map", "[amp3]", "-b:a", "192k", preview_mp3,
            "-loglevel", "error",
        ],
        check=True,
    )

    color_slug = "_".join(p["colorId"] for p in picks)
    file_stem = args.out_name or f"learn_colors_{color_slug}_s{actual_seed}"
    timeline = {
        "topic": "colors",
        "lang": lang,
        "pool": args.pool,
        "sceneId": scene_id,
        "seed": actual_seed,
        "fileStem": file_stem,
        "duration": round(cursor, 3),
        "picks": picks,
        "items": timeline_items,
    }
    timeline_path = os.path.join(assets_dir, "timeline.json")
    with open(timeline_path, "w", encoding="utf-8") as f:
        json.dump(timeline, f, indent=2, ensure_ascii=False)

    out_meta_path = args.meta_out or os.path.join(ROOT_DIR, "videos", "colors", lang, f"{file_stem}.txt")
    os.makedirs(os.path.dirname(out_meta_path), exist_ok=True)
    with open(out_meta_path, "w", encoding="utf-8") as yf:
        yf.write(build_youtube_metadata(lang, picks, actual_seed))

    summary_colors = ", ".join(f"{p['colorId']}:{p['propId']}" for p in picks)
    print(f"Topic: colors | Lang: {lang} | Scene: {scene_id} | Seed: {actual_seed} | Colors ({len(picks)}): {summary_colors} | Duration: {timeline['duration']}s")
    print(f"Metadata saved: {out_meta_path}")
    print(f"FILE_STEM={file_stem}")


if __name__ == "__main__":
    main()
