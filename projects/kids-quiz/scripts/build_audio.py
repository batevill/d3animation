#!/usr/bin/env python3
"""
AI-free Bilingual Audio, Random Topic Selector, Procedural & Animal SFX & Timeline Builder
for Kids Quiz (`colors`, `animals` & `fruits` -> videos/<topic>/{uz,en}/).

Features:
- Supports `--topic colors` (10 colors, 25 objects), `--topic animals` (34 animals),
  and `--topic fruits` (32 fruits with `1..N` counting stage using `vois/` clips).
- Every run picks items randomly (or deterministically via --seed) with
  contrast balancing across groups/habitats.
- In 'uz' mode, Uzbek sentences use UZ_VOICES while target English words
  are spoken separately by paired EN_VOICES for crisp native pronunciation.
- Emits timeline.json, out/audio.wav, assets/audio.mp3, and YouTube .txt metadata.
"""
import argparse
import array
import json
import math
import os
import random
import subprocess
import sys
import time
import wave

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
PROJECT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VOICEBANK_DIR = os.path.join(PROJECT_DIR, "voicebank")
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
from build_audio import ensure_marimba_loop, get_wav_duration

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from build_animal_sfx import SFX_DIR as ANIMAL_SFX_DIR, ensure_all_animal_sfx
from quiz_common import en_count_phrase, segment_cache_key, uz_count_phrase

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
    sem = asyncio.Semaphore(6)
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


def load_pool(filename, key):
    pool_path = os.path.join(PROJECT_DIR, "scenarios", filename)
    with open(pool_path, "r", encoding="utf-8") as f:
        return json.load(f)[key]


def order_for_contrast(items, key_fn=lambda c: c["group"]):
    if len(items) <= 2:
        return list(items)
    remaining = list(items)
    ordered = [remaining.pop(0)]
    while remaining:
        prev_key = key_fn(ordered[-1])
        diff_idx = next((i for i, c in enumerate(remaining) if key_fn(c) != prev_key), 0)
        ordered.append(remaining.pop(diff_idx))
    return ordered


def select_random_colors(pool_name="core", count=4, seed=None, color_ids=None, fixed_objects=False):
    all_colors = load_pool("colors_pool.json", "colors")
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


def select_random_animals(pool_name="all", count=5, seed=None, animal_ids=None):
    all_animals = load_pool("animals_pool.json", "animals")
    by_id = {a["id"]: a for a in all_animals}
    actual_seed = seed if seed is not None else random.SystemRandom().randint(10000, 99999)
    rng = random.Random(actual_seed)

    if animal_ids:
        chosen = []
        for raw_id in animal_ids:
            aid = raw_id.strip().lower()
            if aid in by_id and by_id[aid] not in chosen:
                chosen.append(by_id[aid])
        if not chosen:
            raise ValueError(f"No valid animals matched: {animal_ids}")
    else:
        if pool_name == "wonder":
            candidates = [a for a in all_animals if a.get("wonder")]
        elif pool_name in ("farm", "wild", "water", "critters"):
            candidates = [a for a in all_animals if a["pool"] == pool_name]
        else:
            candidates = list(all_animals)

        safe_count = max(1, min(len(candidates), count))
        shuffled = list(candidates)
        rng.shuffle(shuffled)
        chosen = order_for_contrast(shuffled[:safe_count], lambda a: f"{a['group']}:{a['pool']}")

    picks = []
    for a in chosen:
        picks.append({
            "animalId": a["id"],
            "propId": a["id"],
            "pool": a["pool"],
            "wonder": bool(a.get("wonder")),
            "en": a["en"],
            "uz": a["uz"],
            "fill": a["fill"],
            "shade": a["shade"],
            "stroke": a["stroke"],
            "bgTint": a["bgTint"],
            "darkText": bool(a.get("darkText")),
            "group": a["group"],
            "soundEn": a["soundEn"],
            "soundUz": a["soundUz"],
            "speakSound": bool(a.get("speakSound")),
            "enLook": a["enLook"],
            "uzLook": a["uzLook"],
            "enQuestion": a["enQuestion"],
            "uzQuestion": a["uzQuestion"],
            "enFact": a["enFact"],
            "uzFact": a["uzFact"],
        })
    return actual_seed, picks


def select_random_fruits(pool_name="all", count=4, seed=None, fruit_ids=None):
    all_fruits = load_pool("fruits_pool.json", "fruits")
    by_id = {f["id"]: f for f in all_fruits}
    actual_seed = seed if seed is not None else random.SystemRandom().randint(10000, 99999)
    rng = random.Random(actual_seed)

    if fruit_ids:
        chosen = []
        for raw_id in fruit_ids:
            fid = raw_id.strip().lower()
            if fid in by_id and by_id[fid] not in chosen:
                chosen.append(by_id[fid])
        if not chosen:
            raise ValueError(f"No valid fruits matched: {fruit_ids}")
    else:
        if pool_name == "classic":
            candidates = [f for f in all_fruits if f.get("classic")]
        elif pool_name in ("orchard", "berries", "citrus", "tropical"):
            candidates = [f for f in all_fruits if f["pool"] == pool_name]
        else:
            candidates = list(all_fruits)

        safe_count = max(1, min(len(candidates), count))
        shuffled = list(candidates)
        rng.shuffle(shuffled)
        chosen = order_for_contrast(shuffled[:safe_count], lambda f: f"{f['group']}:{f['count']}")

    picks = []
    for f in chosen:
        picks.append({
            "fruitId": f["id"],
            "propId": f["id"],
            "pool": f["pool"],
            "classic": bool(f.get("classic")),
            "count": int(f.get("count", 3)),
            "en": f["en"],
            "pluralEn": f.get("pluralEn", f"{f['en']}s"),
            "uz": f["uz"],
            "fill": f["fill"],
            "shade": f["shade"],
            "stroke": f["stroke"],
            "bgTint": f["bgTint"],
            "darkText": bool(f.get("darkText")),
            "group": f["group"],
            "enLook": f["enLook"],
            "uzLook": f["uzLook"],
            "enQuestion": f["enQuestion"],
            "uzQuestion": f["uzQuestion"],
            "enFact": f["enFact"],
            "uzFact": f["uzFact"],
        })
    return actual_seed, picks


def pair_en_voice(uz_voice, rng):
    is_female = "madina" in uz_voice["id"]
    us_voices = [v for v in EN_VOICES if v["voice"].startswith("en-US-")] or EN_VOICES
    female_en = [v for v in us_voices if "girl" in v["id"]]
    male_en = [v for v in us_voices if "boy" in v["id"]]
    pool = female_en if is_female and female_en else (male_en if male_en else us_voices)
    return rng.choice(pool)


def synthesize_segments_to_cache(segments, tmp_dir, speed=0.95):
    """Resolves TTS segments from (1) WAV cache, (2) offline voicebank MP3, or (3) online Edge-TTS."""
    import concurrent.futures
    jobs = []
    online_conversions = []
    bank_decodes = []
    seen_wavs = set()
    cached_hits = 0

    for seg in segments:
        vp = seg["voice"]
        text = seg["text"]
        vois_num = seg.get("vois_num")
        vois_lang = seg.get("vois_lang")
        key = segment_cache_key(vp["id"], text, speed=speed)
        cache_prefix = f"vois_{vois_lang}" if vois_num is not None else "seg"
        wav_path = os.path.join(tmp_dir, f"{cache_prefix}_{vp['id']}_{key}.wav")
        seg["wav_path"] = wav_path
        if wav_path in seen_wavs:
            continue
        seen_wavs.add(wav_path)
        if os.path.exists(wav_path) and os.path.getsize(wav_path) > 500:
            cached_hits += 1
            continue

        if vois_num is not None:
            vois_mp3 = os.path.join(ROOT_DIR, "vois", vois_lang, vp["id"], f"{int(vois_num)}.mp3")
            if os.path.exists(vois_mp3) and os.path.getsize(vois_mp3) > 400:
                bank_decodes.append((vois_mp3, wav_path))
                continue

        bank_mp3 = os.path.join(VOICEBANK_DIR, vp["id"], f"{key}.mp3")
        if os.path.exists(bank_mp3) and os.path.getsize(bank_mp3) > 400:
            bank_decodes.append((bank_mp3, wav_path))
        else:
            mp3_path = os.path.join(tmp_dir, f"seg_{vp['id']}_{key}.{os.getpid()}.tmp.mp3")
            jobs.append((mp3_path, vp["voice"], vp["pitch"], vp["rate"], text))
            online_conversions.append((mp3_path, wav_path, bank_mp3))

    print(
        f"[audio] TTS segments: {cached_hits} wav-cached, {len(bank_decodes)} offline-bank, {len(jobs)} online",
        flush=True,
    )

    if bank_decodes:
        def _decode_bank(pair):
            bank_mp3, wav_path = pair
            tmp_wav = f"{wav_path}.tmp.{os.getpid()}.wav"
            subprocess.run(
                ["ffmpeg", "-y", "-i", bank_mp3, "-ar", "44100", "-ac", "1", "-sample_fmt", "s16", tmp_wav, "-loglevel", "error"],
                check=True,
            )
            os.replace(tmp_wav, wav_path)

        with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex:
            list(ex.map(_decode_bank, bank_decodes))

    if jobs:
        edge_py = find_edge_python()
        subprocess.run([edge_py, "-c", SYNTH_WORKER], input=json.dumps(jobs), text=True, check=True)
        af_chain = f"{TRIM_FILTER},atempo={speed:.2f}" if abs(speed - 1.0) > 1e-3 else TRIM_FILTER

        def _conv(triple):
            mp3_path, wav_path, bank_mp3 = triple
            tmp_wav = f"{wav_path}.tmp.{os.getpid()}.wav"
            subprocess.run(
                ["ffmpeg", "-y", "-i", mp3_path, "-af", af_chain, "-ar", "44100", "-ac", "1", "-sample_fmt", "s16", tmp_wav, "-loglevel", "error"],
                check=True,
            )
            os.replace(tmp_wav, wav_path)
            # Also persist into offline voicebank so future runs require zero network calls
            os.makedirs(os.path.dirname(bank_mp3), exist_ok=True)
            tmp_bank = f"{bank_mp3}.tmp.{os.getpid()}.mp3"
            subprocess.run(
                ["ffmpeg", "-y", "-i", wav_path, "-ar", "44100", "-ac", "1", "-b:a", "96k", tmp_bank, "-loglevel", "error"],
                check=True,
            )
            os.replace(tmp_bank, bank_mp3)
            if os.path.exists(mp3_path):
                os.remove(mp3_path)

        with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex:
            list(ex.map(_conv, online_conversions))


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


def overlay_wav_clip(arr, sr, clip_path, start_sec, gain=0.85, max_dur=None):
    if not (clip_path and os.path.exists(clip_path)):
        return
    with wave.open(clip_path, "rb") as wf:
        clip_sr = wf.getframerate()
        clip_arr = array.array("h")
        clip_arr.frombytes(wf.readframes(wf.getnframes()))
    if clip_sr != sr or not clip_arr:
        return
    max_samples = len(clip_arr) if max_dur is None else min(len(clip_arr), int(max_dur * sr))
    fade_samples = min(int(0.025 * sr), max_samples // 4)
    idx0 = int(start_sec * sr)
    n = len(arr)
    for j in range(max_samples):
        pos = idx0 + j
        if pos < 0 or pos >= n:
            continue
        env = 1.0
        if fade_samples > 0:
            if j < fade_samples:
                env = j / fade_samples
            elif j > max_samples - fade_samples:
                env = (max_samples - j) / fade_samples
        v = arr[pos] + int(clip_arr[j] * gain * env)
        arr[pos] = 32767 if v > 32767 else (-32767 if v < -32767 else v)


def mix_quiz_sfx(speech_wav, timeline_items, sfx_overlays=None):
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
            for k, frac in enumerate((0.20, 0.50, 0.80)):
                freq = 780.0 if k < 2 else 980.0
                add_tone(arr, sr, st + dur * frac, freq, freq * 0.85, 0.055, 0.09)
        elif kind in ("reveal_fill", "reveal_answer"):
            for k, nf in enumerate((523.25, 659.25, 783.99, 1046.50)):
                add_tone(arr, sr, st + 0.03 + k * 0.065, nf, nf, 0.24, 0.11, "soft_bell")
        elif kind == "practice_count":
            scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.50]
            for idx_c, cue in enumerate(it.get("cues", [])):
                nf = scale[idx_c % len(scale)] * 1.25
                add_tone(arr, sr, cue["start"], nf, nf * 1.15, 0.11, 0.125)
            if isinstance(it.get("summaryStart"), (int, float)):
                s_st = it["summaryStart"]
                for k, nf in enumerate((523.25, 659.25, 783.99, 1046.50)):
                    add_tone(arr, sr, s_st + 0.02 + k * 0.055, nf, nf, 0.22, 0.11, "soft_bell")
        elif kind == "finale":
            scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.50]
            for idx, cue in enumerate(it.get("cues", [])):
                nf = scale[idx % len(scale)]
                add_tone(arr, sr, cue["start"], nf, nf, 0.14, 0.10, "soft_bell")
        elif kind == "outro":
            for nf in (523.25, 659.25, 783.99, 1046.50):
                add_tone(arr, sr, st + 0.02, nf, nf, 0.38, 0.065, "soft_bell")

    for ov in (sfx_overlays or []):
        overlay_wav_clip(arr, sr, ov["wav_path"], ov["start"], gain=ov.get("gain", 0.85), max_dur=ov.get("max_dur"))

    with wave.open(speech_wav, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(arr.tobytes())


def utf16_len(text):
    return len(text.encode("utf-16-le")) // 2


def fit_youtube_title(prefix, items, suffix, max_len=100):
    for k in range(len(items), 0, -1):
        ellipsis = "..." if k < len(items) else ""
        mid = ", ".join(items[:k]) + ellipsis
        candidate = f"{prefix} ({mid}) {suffix}"
        if utf16_len(candidate) <= max_len:
            return candidate
    fallback = f"{prefix} {suffix}"
    while utf16_len(fallback) > max_len and fallback:
        fallback = fallback[:-1]
    return fallback.rstrip()


def fit_youtube_tags(base_tags, item_tags, max_len=500):
    tags = []
    out = ""
    for raw in base_tags + item_tags:
        clean = raw.strip()
        if not clean or clean in tags:
            continue
        candidate = f"{out}, {clean}" if out else clean
        if len(candidate) <= max_len:
            tags.append(clean)
            out = candidate
    return out


def build_youtube_metadata(topic, lang, picks, seed):
    if topic == "animals":
        if lang == "en":
            en_names = [p["en"] for p in picks]
            animal_list = ", ".join(en_names)
            title = fit_youtube_title("Learn Animals & Sounds", en_names, "🐾 | Kids Quiz #kids #animal #love")
            hook = f"Can you guess these amazing animals from their shadows and sounds? Let's learn {animal_list}! 🐾"
            desc = (
                f"{hook}\n\n"
                "Welcome to an interactive, AI-free animal guessing adventure for toddlers and preschoolers (ages 3–5)! "
                "Children hear a fun fact clue and animal sound, look at the mystery shadow with a 3-2-1 timer, and discover each animated animal!\n\n"
                f"🦁 Animals in this video ({len(picks)}): {animal_list}\n\n"
                "🎯 Perfect for:\n"
                "• Toddlers and preschoolers learning animal names & sounds\n"
                "• Early science curiosity & fun animal facts\n"
                "• Interactive parent-child guessing games\n\n"
                "👍 Like and subscribe for more animal & kids learning videos!\n\n"
                "#LearnAnimals #AnimalSounds #AnimalsForKids #KidsQuiz #kids #animal #love"
            )
            tags = fit_youtube_tags(
                [
                    "learn animals",
                    "animal sounds",
                    "animals for kids",
                    "animal quiz for kids",
                    "guess the animal",
                    "educational videos for kids",
                    "kids",
                    "animal",
                    "love",
                ],
                [n.lower() for n in en_names] + ["toddler learning", "preschool animals", f"seed {seed}"],
            )
        else:
            uz_names = [p["uz"] for p in picks]
            en_names = [p["en"] for p in picks]
            list_uz = ", ".join(uz_names)
            list_en = ", ".join(en_names)
            title = fit_youtube_title("Hayvonlarni O‘rganamiz", uz_names, "🐾 | Learn Animals #kids #animal #love")
            hook = f"Keling, soya va ovozlar orqali {list_uz} kabi qiziqarli hayvonlarni topamiz va inglizchasini o‘rganamiz! 🐾"
            desc = (
                f"{hook}\n\n"
                "3–5 yoshli bolajonlar uchun qiziqarli va interaktiv hayvonlar viktorinasi! "
                "Avval hayvonning o‘ziga xos jihati va ovozi eshittiriladi, bola 3-2-1 taymerda sirli soyani topishga ulguradi, so‘ngra hayvonning o‘zbekcha hamda inglizcha nomi aniq talaffuz qilinadi.\n\n"
                f"🦁 Ushbu videodagi hayvonlar ({len(picks)} ta): {list_uz} ({list_en})\n\n"
                "🎯 Kimlar uchun:\n"
                "• Kichkintoylar va bog‘cha yoshidagi bolalar\n"
                "• Hayvonlar nomini o‘zbek va ingliz tillarida o‘rganuvchilar\n"
                "• Interaktiv savol-javob va mantiqiy o‘yinlar\n\n"
                "👍 Video yoqqan bo‘lsa layk bosing va kanalimizga obuna bo‘ling!\n\n"
                "#HayvonlarniOrganamiz #BolalarUchun #InglizchaHayvonlar #LearnAnimals #kids #animal #love"
            )
            tags = fit_youtube_tags(
                [
                    "hayvonlarni organamiz",
                    "bolalar uchun hayvonlar",
                    "inglizcha hayvonlar",
                    "hayvon ovozlari",
                    "hayvonlar viktorinasi",
                    "bogcha bolalari uchun",
                    "kids",
                    "animal",
                    "love",
                ],
                [n.lower() for n in uz_names + en_names] + ["learn animals uzbek", f"seed {seed}"],
            )
        return f"=== TITLE ===\n{title}\n\n=== DESCRIPTION ===\n{desc}\n\n=== TAGS ===\n{tags}\n"

    if topic == "fruits":
        if lang == "en":
            en_names = [p["en"] for p in picks]
            fruit_list = ", ".join(en_names)
            title = fit_youtube_title("Learn Fruits & Count", en_names, "🍓 | Kids Quiz #fruits #kids #love")
            hook = f"Can you guess these yummy fruits and count them 1-2-3? Let's learn {fruit_list}! 🍓"
            desc = (
                f"{hook}\n\n"
                "Welcome to an interactive, AI-free fruit guessing and counting quiz for toddlers and preschoolers (ages 3–5)! "
                "Children guess each fruit from its shadow, discover its name, and count 1 to 5 together with fun pop animations!\n\n"
                f"🍎 Fruits in this video ({len(picks)}): {fruit_list}\n\n"
                "🎯 Perfect for:\n"
                "• Toddlers and preschoolers learning fruit names & counting\n"
                "• Early math 1–5 practice & healthy food vocabulary\n"
                "• Interactive parent-child guessing games\n\n"
                "👍 Like and subscribe for more fruits & counting videos!\n\n"
                "#LearnFruits #FruitsForKids #CountingForKids #KidsQuiz #fruits #kids #love"
            )
            tags = fit_youtube_tags(
                [
                    "learn fruits",
                    "fruits for kids",
                    "counting for kids",
                    "learn to count",
                    "fruit quiz for kids",
                    "preschool learning",
                    "kids",
                    "fruits",
                    "love",
                ],
                [n.lower() for n in en_names] + ["toddler counting", "preschool fruits", f"seed {seed}"],
            )
        else:
            uz_names = [p["uz"] for p in picks]
            en_names = [p["en"] for p in picks]
            list_uz = ", ".join(uz_names)
            list_en = ", ".join(en_names)
            title = fit_youtube_title("Mevalar va Sanash", uz_names, "🍓 | Learn Fruits #fruits #kids #love")
            hook = f"Keling, {list_uz} kabi mazali mevalarni topamiz, inglizchasini o‘rganamiz va 1 dan 5 gacha sanaymiz! 🍓"
            desc = (
                f"{hook}\n\n"
                "3–5 yoshli bolajonlar uchun qiziqarli mevalar va sanash viktorinasi! "
                "Avval mevaning sirli soyasi 3-2-1 taymerda topiladi, nomi o‘zbek va ingliz tillarida aytiladi, so‘ngra mevalar 1 dan N gacha birga sanaladi.\n\n"
                f"🍎 Ushbu videodagi mevalar ({len(picks)} ta): {list_uz} ({list_en})\n\n"
                "🎯 Kimlar uchun:\n"
                "• Kichkintoylar va bog‘cha yoshidagi bolalar\n"
                "• Meva nomlarini o‘zbekcha va inglizcha o‘rganuvchilar\n"
                "• 1 dan 5 gacha qiziqarli sanash mashqlari\n\n"
                "👍 Video yoqqan bo‘lsa layk bosing va kanalimizga obuna bo‘ling!\n\n"
                "#MevalarniOrganamiz #SanashniOrganamiz #BolalarUchun #LearnFruits #fruits #kids #love"
            )
            tags = fit_youtube_tags(
                [
                    "mevalarni organamiz",
                    "sanashni organamiz",
                    "bolalar uchun mevalar",
                    "inglizcha mevalar",
                    "mevalar viktorinasi",
                    "bolalar uchun sanash",
                    "kids",
                    "fruits",
                    "love",
                ],
                [n.lower() for n in uz_names + en_names] + ["learn fruits uzbek", f"seed {seed}"],
            )
        return f"=== TITLE ===\n{title}\n\n=== DESCRIPTION ===\n{desc}\n\n=== TAGS ===\n{tags}\n"

    if lang == "en":
        en_colors = [p["en"] for p in picks]
        color_list = ", ".join(en_colors)
        title = fit_youtube_title("Learn Colors", en_colors, "🎨 | Kids Color Quiz #colors #kids #love")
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
            "#LearnColors #ColorsForKids #PreschoolLearning #KidsQuiz #colors #kids #love"
        )
        tags = fit_youtube_tags(
            [
                "learn colors",
                "colors for kids",
                "colors for toddlers",
                "color quiz for kids",
                "preschool colors",
                "educational videos for kids",
                "guess the color",
                "kids",
                "love",
            ],
            [c.lower() for c in en_colors] + ["toddler learning", "kindergarten colors", f"seed {seed}"],
        )
    else:
        uz_colors = [p["uz"] for p in picks]
        en_colors = [p["en"] for p in picks]
        color_list_uz = ", ".join(uz_colors)
        color_list_en = ", ".join(en_colors)
        title = fit_youtube_title("Ranglarni O‘rganamiz", uz_colors, "🎨 | Learn Colors #ranglar #kids #love")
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
            "#RanglarniOrganamiz #BolalarUchun #InglizchaRanglar #LearnColors #ranglar #kids #love"
        )
        tags = fit_youtube_tags(
            [
                "ranglarni organamiz",
                "bolalar uchun ranglar",
                "inglizcha ranglar",
                "ranglar viktorinasi",
                "bogcha bolalari uchun",
                "kichkintoylar uchun dars",
                "kids",
                "love",
            ],
            [c.lower() for c in uz_colors + en_colors] + ["learn colors uzbek", f"seed {seed}"],
        )
    return f"=== TITLE ===\n{title}\n\n=== DESCRIPTION ===\n{desc}\n\n=== TAGS ===\n{tags}\n"


def build_color_blocks(lang, picks, main_pool, enc_pool, rng_py, cur_voice, add_seg, fixed_voice):
    blocks = []
    hook_text = (
        "What colors will we discover today? Let's play!"
        if lang == "en"
        else "Bugun qaysi ranglarni topamiz? Keling, birga oʻynaymiz!"
    )
    blocks.append({
        "kind": "hook",
        "itemIndex": None,
        "display": "What colors will we find?" if lang == "en" else "Bugun qaysi ranglarni topamiz?",
        "segments": [add_seg(cur_voice, hook_text, 0.22)],
        "tail_pad": 0.0,
    })

    for idx, p in enumerate(picks):
        if not fixed_voice:
            others = [v for v in main_pool if v["id"] != cur_voice["id"]]
            cur_voice = rng_py.choice(others) if others else cur_voice
        en_voice = cur_voice if lang == "en" else pair_en_voice(cur_voice, rng_py)

        look_phrase = p["enLook"] if lang == "en" else p["uzLook"]
        question_spoken = p["enQuestion"] if lang == "en" else p["uzQuestion"]

        blocks.append({
            "kind": "intro_clue",
            "itemIndex": idx,
            "display": look_phrase,
            "segments": [add_seg(cur_voice, look_phrase, 0.14)],
            "tail_pad": 0.0,
        })
        blocks.append({
            "kind": "question_wait",
            "itemIndex": idx,
            "display": question_spoken.upper(),
            "segments": [add_seg(cur_voice, question_spoken, 0.0)],
            "tail_pad": 1.80,
        })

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
            "itemIndex": idx,
            "display": rev_disp,
            "segments": segs,
            "tail_pad": 0.05,
        })
        blocks.append({
            "kind": "reinforce",
            "itemIndex": idx,
            "display": p["enName"].upper() if lang == "en" else f"{p['uz'].upper()} • {p['en'].upper()}",
            "segments": [],
            "tail_pad": 0.50,
        })

    finale_segs = []
    for idx, p in enumerate(picks):
        en_voice = cur_voice if lang == "en" else pair_en_voice(cur_voice, rng_py)
        if lang == "en":
            finale_segs.append({"itemIndex": idx, "segs": [add_seg(en_voice, f"{p['en']}!", 0.14)]})
        else:
            finale_segs.append({
                "itemIndex": idx,
                "segs": [add_seg(cur_voice, f"{p['uz']}!", 0.08), add_seg(en_voice, f"{p['en']}!", 0.14)],
            })
    blocks.append({
        "kind": "finale",
        "itemIndex": None,
        "display": "LOOK AT ALL THE COLORS!" if lang == "en" else "RANGLARNI TAKRORLAYMIZ!",
        "finale_groups": finale_segs,
        "segments": [],
        "tail_pad": 0.15,
    })
    return blocks, cur_voice


def build_animal_blocks(lang, picks, main_pool, enc_pool, rng_py, cur_voice, add_seg, fixed_voice):
    ensure_all_animal_sfx(fetch_cc0=False)

    blocks = []
    hook_text = (
        "What amazing animals will we discover today? Let's play!"
        if lang == "en"
        else "Bugun qaysi qiziqarli hayvonlarni topamiz? Keling, birga oʻynaymiz!"
    )
    blocks.append({
        "kind": "hook",
        "itemIndex": None,
        "display": "What animals will we find?" if lang == "en" else "Bugun qaysi hayvonlarni topamiz?",
        "segments": [add_seg(cur_voice, hook_text, 0.22)],
        "tail_pad": 0.0,
    })

    for idx, p in enumerate(picks):
        if not fixed_voice:
            others = [v for v in main_pool if v["id"] != cur_voice["id"]]
            cur_voice = rng_py.choice(others) if others else cur_voice
        en_voice = cur_voice if lang == "en" else pair_en_voice(cur_voice, rng_py)

        look_phrase = p["enLook"] if lang == "en" else p["uzLook"]
        question_spoken = p["enQuestion"] if lang == "en" else p["uzQuestion"]
        sfx_wav = os.path.join(ANIMAL_SFX_DIR, f"{p['animalId']}.wav")
        sfx_dur = min(0.95, get_wav_duration(sfx_wav)) if os.path.exists(sfx_wav) else 0.75

        blocks.append({
            "kind": "intro_clue",
            "itemIndex": idx,
            "display": look_phrase,
            "segments": [add_seg(cur_voice, look_phrase, 0.08)],
            "tail_pad": sfx_dur + 0.08,
            "tail_sfx": {"wav_path": sfx_wav, "dur": sfx_dur, "gain": 0.88},
        })

        blocks.append({
            "kind": "question_wait",
            "itemIndex": idx,
            "display": question_spoken.upper(),
            "segments": [add_seg(cur_voice, question_spoken, 0.0)],
            "tail_pad": 1.90,
            "wait_sfx": {"wav_path": sfx_wav, "dur": min(0.85, sfx_dur), "gain": 0.72},
        })

        _, enc_text = enc_pool[idx % len(enc_pool)]
        if lang == "en":
            article = "an" if p["en"][0].lower() in "aeiou" else "a"
            sound_part = f" {p['soundEn']}" if p["speakSound"] else ""
            segs = [
                add_seg(en_voice, f"It's {article} {p['en'].lower()}!{sound_part}", 0.10),
                add_seg(en_voice, p["enFact"], 0.08),
                add_seg(en_voice, enc_text, 0.0),
            ]
            rev_disp = f"IT'S {article.upper()} {p['en'].upper()}!"
        else:
            sound_part = f"{p['soundUz']} " if p["speakSound"] else ""
            segs = [
                add_seg(cur_voice, f"Bu {p['uz'].lower()}! Inglizchada:", 0.10),
                add_seg(en_voice, f"{p['en']}!", 0.12),
                add_seg(cur_voice, f"{sound_part}{p['uzFact']}", 0.08),
                add_seg(cur_voice, enc_text, 0.0),
            ]
            rev_disp = f"BU {p['uz'].upper()}!"

        blocks.append({
            "kind": "reveal_answer",
            "itemIndex": idx,
            "display": rev_disp,
            "segments": segs,
            "tail_pad": 0.05,
        })
        blocks.append({
            "kind": "reinforce",
            "itemIndex": idx,
            "display": f"{p['en'].upper()} • {p['soundEn'].upper()}" if lang == "en" else f"{p['uz'].upper()} • {p['en'].upper()}",
            "segments": [],
            "tail_pad": 0.50,
        })

    finale_segs = []
    for idx, p in enumerate(picks):
        en_voice = cur_voice if lang == "en" else pair_en_voice(cur_voice, rng_py)
        if lang == "en":
            finale_segs.append({"itemIndex": idx, "segs": [add_seg(en_voice, f"{p['en']}!", 0.12)]})
        else:
            finale_segs.append({
                "itemIndex": idx,
                "segs": [add_seg(cur_voice, f"{p['uz']}!", 0.06), add_seg(en_voice, f"{p['en']}!", 0.12)],
            })
    blocks.append({
        "kind": "finale",
        "itemIndex": None,
        "display": "LOOK AT ALL THE ANIMALS!" if lang == "en" else "HAYVONLARNI TAKRORLAYMIZ!",
        "finale_groups": finale_segs,
        "segments": [],
        "tail_pad": 0.15,
    })
    return blocks, cur_voice


def build_fruit_blocks(lang, picks, main_pool, enc_pool, rng_py, cur_voice, add_seg, fixed_voice):
    blocks = []
    hook_text = (
        "What fruits will we find? Let's count!"
        if lang == "en"
        else "Qaysi mevalarni topamiz? Keling, sanaymiz!"
    )
    blocks.append({
        "kind": "hook",
        "itemIndex": None,
        "display": "What fruits will we find?" if lang == "en" else "Bugun qaysi mevalarni topamiz?",
        "segments": [add_seg(cur_voice, hook_text, 0.06)],
        "tail_pad": 0.0,
    })

    for idx, p in enumerate(picks):
        if not fixed_voice:
            others = [v for v in main_pool if v["id"] != cur_voice["id"]]
            cur_voice = rng_py.choice(others) if others else cur_voice
        en_voice = cur_voice if lang == "en" else pair_en_voice(cur_voice, rng_py)

        look_phrase = p["enLook"] if lang == "en" else p["uzLook"]
        question_spoken = p["enQuestion"] if lang == "en" else p["uzQuestion"]

        blocks.append({
            "kind": "intro_clue",
            "itemIndex": idx,
            "display": look_phrase,
            "segments": [add_seg(cur_voice, look_phrase, 0.02)],
            "tail_pad": 0.0,
        })
        blocks.append({
            "kind": "question_wait",
            "itemIndex": idx,
            "display": question_spoken.upper(),
            "segments": [add_seg(cur_voice, question_spoken, 0.0)],
            "tail_pad": 1.05,
        })

        if lang == "en":
            if p["fruitId"] == "grapes":
                rev_spoken = f"They're {p['en'].lower()}!"
                rev_disp = f"THEY'RE {p['en'].upper()}!"
            else:
                article = "an" if p["en"][0].lower() in "aeiou" else "a"
                rev_spoken = f"It's {article} {p['en'].lower()}!"
                rev_disp = f"IT'S {article.upper()} {p['en'].upper()}!"
            rev_segs = [add_seg(en_voice, rev_spoken, 0.03)]
        else:
            rev_segs = [
                add_seg(cur_voice, f"Bu {p['uz'].lower()}! Inglizchada:", 0.03),
                add_seg(en_voice, f"{p['en']}!", 0.03),
            ]
            rev_disp = f"BU {p['uz'].upper()}!"

        blocks.append({
            "kind": "reveal_answer",
            "itemIndex": idx,
            "display": rev_disp,
            "segments": rev_segs,
            "tail_pad": 0.0,
        })

        target_count = max(1, int(p.get("count", 3)))
        _, enc_text = enc_pool[idx % len(enc_pool)]
        prefix_segs = [add_seg(cur_voice, "Let's count!" if lang == "en" else "Sanaymiz!", 0.05)]
        count_segs = [
            add_seg(cur_voice, f"{n}!", 0.04, vois_num=n, vois_lang=lang)
            for n in range(1, target_count + 1)
        ]
        if lang == "en":
            sum_segs = [add_seg(en_voice, f"{en_count_phrase(target_count, p)} {enc_text}", 0.0)]
            noun_up = (p["en"] if target_count == 1 else p.get("pluralEn", f"{p['en']}s")).upper()
            sum_disp = f"{target_count} {noun_up}!"
        else:
            sum_segs = [add_seg(cur_voice, f"{uz_count_phrase(target_count, p['uz'])} {enc_text}", 0.0)]
            sum_disp = f"{target_count} TA {p['uz'].upper()}!"

        blocks.append({
            "kind": "practice_count",
            "itemIndex": idx,
            "countTarget": target_count,
            "display": "LET'S COUNT!" if lang == "en" else "KELING, SANAYMIZ!",
            "summaryDisplay": sum_disp,
            "prefix_segs": prefix_segs,
            "count_segs": count_segs,
            "summary_segs": sum_segs,
            "segments": [],
            "tail_pad": 0.05,
        })

    finale_segs = []
    for idx, p in enumerate(picks):
        en_voice = cur_voice if lang == "en" else pair_en_voice(cur_voice, rng_py)
        if lang == "en":
            finale_segs.append({"itemIndex": idx, "segs": [add_seg(en_voice, f"{p['en']}!", 0.06)]})
        else:
            finale_segs.append({
                "itemIndex": idx,
                "segs": [add_seg(cur_voice, f"{p['uz']}!", 0.03), add_seg(en_voice, f"{p['en']}!", 0.05)],
            })
    blocks.append({
        "kind": "finale",
        "itemIndex": None,
        "display": "LOOK AT ALL THE FRUITS!" if lang == "en" else "MEVALARNI TAKRORLAYMIZ!",
        "finale_groups": finale_segs,
        "segments": [],
        "tail_pad": 0.10,
    })
    return blocks, cur_voice


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--topic", choices=["colors", "animals", "fruits"], default="colors")
    parser.add_argument("--lang", choices=["uz", "en"], default="uz")
    parser.add_argument("--count", type=int, default=None, help="Number of items per video (default: 4 colors/fruits, 5 animals)")
    parser.add_argument("--pool", default=None, help="Preset pool (colors: core|primary|full; animals: all|wonder|farm|wild|water|critters; fruits: all|classic|orchard|berries|citrus|tropical)")
    parser.add_argument("--scene", choices=["random"] + NATURE_SCENES, default="random")
    parser.add_argument("--seed", type=int, default=None, help="Random seed (omit for fresh random pick each run)")
    parser.add_argument("--colors", default=None, help="Optional comma-separated color IDs override")
    parser.add_argument("--animals", default=None, help="Optional comma-separated animal IDs override")
    parser.add_argument("--fruits", default=None, help="Optional comma-separated fruit IDs override")
    parser.add_argument("--fixed-objects", action="store_true", help="Use default first object per color instead of random object")
    parser.add_argument("--voice", default="random")
    parser.add_argument("--speed", type=float, default=0.95, help="Speech rate multiplier (0.7..1.2)")
    parser.add_argument("--out-name", dest="out_name", default=None, help="Optional output file stem (e.g. learn_animals)")
    parser.add_argument("--meta-out", dest="meta_out", default=None, help="Output path for YouTube metadata .txt")
    parser.add_argument("--timeline-out", dest="timeline_out", default=None, help="Custom output path for timeline.json (for isolated web sessions)")
    parser.add_argument("--mp3-out", dest="mp3_out", default=None, help="Custom output path for audio.mp3 (for isolated web sessions)")
    parser.add_argument("--web-only", dest="web_only", action="store_true", help="Skip out/audio.wav and YouTube .txt writes for concurrent web preview")
    parser.add_argument("--no-preview-mp3", dest="no_preview_mp3", action="store_true", help="Skip encoding assets/audio.mp3 during CLI render")
    args = parser.parse_args()

    topic = args.topic
    lang = args.lang
    speech_speed = max(0.7, min(1.2, args.speed))
    count = args.count if args.count is not None else (5 if topic == "animals" else 4)
    pool = args.pool or ("all" if topic in ("animals", "fruits") else "core")

    if topic == "animals":
        animal_ids = [x.strip() for x in args.animals.split(",") if x.strip()] if args.animals else None
        actual_seed, picks = select_random_animals(
            pool_name=pool,
            count=count,
            seed=args.seed,
            animal_ids=animal_ids,
        )
    elif topic == "fruits":
        fruit_ids = [x.strip() for x in args.fruits.split(",") if x.strip()] if args.fruits else None
        actual_seed, picks = select_random_fruits(
            pool_name=pool,
            count=count,
            seed=args.seed,
            fruit_ids=fruit_ids,
        )
    else:
        color_ids = [x.strip() for x in args.colors.split(",") if x.strip()] if args.colors else None
        actual_seed, picks = select_random_colors(
            pool_name=pool,
            count=count,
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

    us_en_voices = [v for v in EN_VOICES if v["voice"].startswith("en-US-")] or EN_VOICES
    main_pool = us_en_voices if lang == "en" else UZ_VOICES
    voice_lookup = EN_VOICES if lang == "en" else UZ_VOICES
    enc_pool = EN_ENCOURAGEMENTS if lang == "en" else UZ_ENCOURAGEMENTS
    rng_py = random.Random(actual_seed + 7)
    cur_voice = (
        next((v for v in voice_lookup if v["id"] == args.voice), None)
        if args.voice != "random"
        else rng_py.choice(main_pool)
    ) or main_pool[0]

    all_segments = []

    def add_seg(voice, text, pause_after=0.0, **extra):
        seg = {"voice": voice, "text": text, "pause_after": pause_after, **extra}
        all_segments.append(seg)
        return seg

    fixed_voice = args.voice != "random"
    if topic == "animals":
        blocks, cur_voice = build_animal_blocks(lang, picks, main_pool, enc_pool, rng_py, cur_voice, add_seg, fixed_voice)
    elif topic == "fruits":
        blocks, cur_voice = build_fruit_blocks(lang, picks, main_pool, enc_pool, rng_py, cur_voice, add_seg, fixed_voice)
    else:
        blocks, cur_voice = build_color_blocks(lang, picks, main_pool, enc_pool, rng_py, cur_voice, add_seg, fixed_voice)

    outro_voice = rng_py.choice([v for v in main_pool if v["id"] != cur_voice["id"]] or main_pool)
    outro_text = "Great job!" if lang == "en" else "Barakalla!"
    blocks.append({
        "kind": "outro",
        "itemIndex": None,
        "display": outro_text.upper(),
        "segments": [add_seg(outro_voice, outro_text, 0.0)],
        "tail_pad": 0.30 if topic == "fruits" else 0.55,
    })

    synthesize_segments_to_cache(all_segments, tmp_dir, speed=speech_speed)

    sr = 44100
    all_pcm = bytearray()
    cursor = 0.25
    all_pcm.extend(b"\x00\x00" * int(cursor * sr))

    timeline_items = []
    sfx_overlays = []

    for blk in blocks:
        blk_start = round(cursor, 4)
        cues = []
        sfx_cues = []
        summary_start = None

        def _append_segs(seg_list):
            nonlocal cursor
            for seg in seg_list:
                dur = get_wav_duration(seg["wav_path"])
                with wave.open(seg["wav_path"], "rb") as wf:
                    all_pcm.extend(wf.readframes(wf.getnframes()))
                cursor += dur
                if seg["pause_after"] > 0:
                    all_pcm.extend(b"\x00\x00" * int(seg["pause_after"] * sr))
                    cursor += seg["pause_after"]

        if blk["kind"] == "finale":
            for grp in blk["finale_groups"]:
                c_start = round(cursor, 4)
                _append_segs(grp["segs"])
                c_end = round(cursor, 4)
                cues.append({
                    "itemIndex": grp["itemIndex"],
                    "colorIndex": grp["itemIndex"],
                    "start": c_start,
                    "end": c_end,
                })
        elif blk["kind"] == "practice_count":
            _append_segs(blk["prefix_segs"])
            for k, cseg in enumerate(blk["count_segs"]):
                c_start = round(cursor, 4)
                _append_segs([cseg])
                c_end = round(cursor, 4)
                cues.append({"num": k + 1, "index": k, "start": c_start, "end": c_end})
            summary_start = round(cursor, 4)
            _append_segs(blk["summary_segs"])
        else:
            _append_segs(blk["segments"])

        if blk.get("tail_sfx"):
            tsfx = blk["tail_sfx"]
            sfx_st = round(cursor, 4)
            sfx_en = round(cursor + tsfx["dur"], 4)
            sfx_overlays.append({"wav_path": tsfx["wav_path"], "start": sfx_st, "max_dur": tsfx["dur"], "gain": tsfx["gain"]})
            sfx_cues.append({"start": sfx_st, "end": sfx_en})

        if blk.get("wait_sfx") and blk["tail_pad"] > 0.8:
            wsfx = blk["wait_sfx"]
            sfx_st = round(cursor + 0.35, 4)
            sfx_en = round(sfx_st + wsfx["dur"], 4)
            sfx_overlays.append({"wav_path": wsfx["wav_path"], "start": sfx_st, "max_dur": wsfx["dur"], "gain": wsfx["gain"]})
            sfx_cues.append({"start": sfx_st, "end": sfx_en})

        if blk["tail_pad"] > 0:
            all_pcm.extend(b"\x00\x00" * int(blk["tail_pad"] * sr))
            cursor += blk["tail_pad"]

        blk_end = round(cursor, 4)
        item_entry = {
            "kind": blk["kind"],
            "itemIndex": blk["itemIndex"],
            "colorIndex": blk["itemIndex"],
            "display": blk["display"],
            "start": blk_start,
            "end": blk_end,
        }
        if cues:
            item_entry["cues"] = cues
        if sfx_cues:
            item_entry["sfxCues"] = sfx_cues
        if blk["kind"] == "practice_count":
            item_entry["countTarget"] = blk["countTarget"]
            item_entry["summaryDisplay"] = blk["summaryDisplay"]
            if summary_start is not None:
                item_entry["summaryStart"] = summary_start
        timeline_items.append(item_entry)

    timeline_path = args.timeline_out or os.path.join(assets_dir, "timeline.json")
    preview_mp3 = args.mp3_out or os.path.join(assets_dir, "audio.mp3")
    session_work_dir = os.path.dirname(os.path.abspath(timeline_path)) if (args.web_only or args.timeline_out or args.mp3_out) else tmp_dir
    os.makedirs(session_work_dir, exist_ok=True)
    speech_wav = os.path.join(session_work_dir, f"quiz_speech_only_{os.getpid()}.wav")
    with wave.open(speech_wav, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(bytes(all_pcm))

    print("[audio] Mixing SFX & marimba...", flush=True)
    mix_quiz_sfx(speech_wav, timeline_items, sfx_overlays=sfx_overlays)

    counting_tmp = os.path.join(ROOT_DIR, "projects", "counting-train", "out", "tts_tmp")
    os.makedirs(counting_tmp, exist_ok=True)
    loop_wav = os.path.join(counting_tmp, "marimba_loop_v2.wav")
    phrases_loop_mp3 = os.path.join(phrases_dir, "marimba_loop.mp3")
    ensure_marimba_loop(loop_wav, phrases_loop_mp3)

    master_wav = os.path.join(out_dir, "audio.wav")
    os.makedirs(os.path.dirname(os.path.abspath(preview_mp3)), exist_ok=True)
    if args.web_only:
        subprocess.run(
            [
                "ffmpeg", "-y",
                "-i", speech_wav,
                "-stream_loop", "-1", "-i", loop_wav,
                "-filter_complex", "[1:a]volume=0.75[bg];[0:a][bg]amix=inputs=2:duration=first:normalize=0",
                "-b:a", "192k", preview_mp3,
                "-loglevel", "error",
            ],
            check=True,
        )
        if os.path.exists(speech_wav):
            os.remove(speech_wav)
    elif args.no_preview_mp3:
        subprocess.run(
            [
                "ffmpeg", "-y",
                "-i", speech_wav,
                "-stream_loop", "-1", "-i", loop_wav,
                "-filter_complex", "[1:a]volume=0.75[bg];[0:a][bg]amix=inputs=2:duration=first:normalize=0",
                "-ar", "44100", "-ac", "1", master_wav,
                "-loglevel", "error",
            ],
            check=True,
        )
    else:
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

    if topic in ("animals", "fruits"):
        ts = int(time.time())
        default_stem = f"learn_{topic}_{ts}"
        if not args.out_name and not args.meta_out and not args.web_only:
            out_dir_lang = os.path.join(ROOT_DIR, "videos", topic, lang)
            if os.path.exists(os.path.join(out_dir_lang, f"{default_stem}.txt")) or os.path.exists(os.path.join(out_dir_lang, f"{default_stem}.mp4")):
                default_stem = f"learn_{topic}_{int(time.time() * 1000)}"
    else:
        color_slug = "_".join(p["colorId"] for p in picks)
        default_stem = f"learn_colors_{color_slug}_s{actual_seed}"

    file_stem = args.out_name or default_stem
    timeline = {
        "topic": topic,
        "lang": lang,
        "pool": pool,
        "sceneId": scene_id,
        "seed": actual_seed,
        "fileStem": file_stem,
        "duration": round(cursor, 3),
        "picks": picks,
        "items": timeline_items,
    }
    os.makedirs(os.path.dirname(os.path.abspath(timeline_path)), exist_ok=True)
    with open(timeline_path, "w", encoding="utf-8") as f:
        json.dump(timeline, f, indent=2, ensure_ascii=False)

    if not args.web_only:
        out_meta_path = args.meta_out or os.path.join(ROOT_DIR, "videos", topic, lang, f"{file_stem}.txt")
        os.makedirs(os.path.dirname(out_meta_path), exist_ok=True)
        with open(out_meta_path, "w", encoding="utf-8") as yf:
            yf.write(build_youtube_metadata(topic, lang, picks, actual_seed))
        print(f"Metadata saved: {out_meta_path}")

    if topic == "animals":
        summary = ", ".join(p["animalId"] for p in picks)
        print(f"Topic: animals | Lang: {lang} | Scene: {scene_id} | Seed: {actual_seed} | Animals ({len(picks)}): {summary} | Duration: {timeline['duration']}s")
    elif topic == "fruits":
        summary = ", ".join(f"{p['fruitId']}(x{p['count']})" for p in picks)
        print(f"Topic: fruits | Lang: {lang} | Scene: {scene_id} | Seed: {actual_seed} | Fruits ({len(picks)}): {summary} | Duration: {timeline['duration']}s")
    else:
        summary = ", ".join(f"{p['colorId']}:{p['propId']}" for p in picks)
        print(f"Topic: colors | Lang: {lang} | Scene: {scene_id} | Seed: {actual_seed} | Colors ({len(picks)}): {summary} | Duration: {timeline['duration']}s")
    print(f"FILE_STEM={file_stem}")


if __name__ == "__main__":
    main()
