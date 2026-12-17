#!/usr/bin/env python3
"""
Sequential 195-Country Educational Video Audio, Queue & YouTube Metadata Builder.

- Picks the next unrendered country from `assets/queue_state.json` (1 video per run)
  or renders a specific country when `--country <num|ISO3|name>` is passed.
- Does NOT advance `queue_state.json` until `--commit` is invoked after MP4 export succeeds.
- Formats numbers & Excel Uzbek facts cleanly for natural Edge-TTS pronunciation.
"""
import argparse
import array
import hashlib
import json
import math
import os
import re
import subprocess
import sys
import wave

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
PROJECT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_PATH = os.path.join(PROJECT_DIR, "data", "countries.json")
QUEUE_PATH = os.path.join(PROJECT_DIR, "assets", "queue_state.json")
ASSETS_DIR = os.path.join(PROJECT_DIR, "assets")
OUT_DIR = os.path.join(PROJECT_DIR, "out")
TMP_DIR = os.path.join(OUT_DIR, "tts_tmp")

sys.path.insert(0, os.path.join(ROOT_DIR, "vois"))
sys.path.insert(0, os.path.join(ROOT_DIR, "projects", "counting-train", "scripts"))

from generate_vois import (
    EN_VOICES,
    TRIM_FILTER,
    UZ_VOICES,
    find_edge_python,
    number_to_english,
    number_to_uzbek,
)
from build_audio import ensure_marimba_loop, get_wav_duration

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

# Prefer natural clear adult/youth voices for geography narration
PREFERRED_UZ_VOICES = [
    v for v in UZ_VOICES if v["id"] in ("01_madina_tabiiy", "02_madina_yosh", "06_sardor_tabiiy", "07_sardor_yosh")
] or UZ_VOICES
PREFERRED_EN_VOICES = [
    v for v in EN_VOICES if v["voice"].startswith("en-US-")
] or EN_VOICES

CONTINENT_COLOR = {
    "Osiyo": {"bg1": "#1e1b4b", "bg2": "#0f172a", "accent": "#fbbf24", "badge": "#f59e0b"},
    "Afrika": {"bg1": "#451a03", "bg2": "#0f172a", "accent": "#fb923c", "badge": "#ea580c"},
    "Yevropa": {"bg1": "#172554", "bg2": "#0f172a", "accent": "#38bdf8", "badge": "#0284c7"},
    "Shimoliy Amerika": {"bg1": "#064e3b", "bg2": "#0f172a", "accent": "#34d399", "badge": "#10b981"},
    "Janubiy Amerika": {"bg1": "#14532d", "bg2": "#0f172a", "accent": "#a3e635", "badge": "#65a30d"},
    "Avstraliya va Okeaniya": {"bg1": "#0c4a6e", "bg2": "#0f172a", "accent": "#22d3ee", "badge": "#06b6d4"},
}

ROMAN_ORDINALS_UZ = {
    "XXI": "yigirma birinchi",
    "XX": "yigirmanchi",
    "XIX": "oʻn toʻqqizinchi",
}


def load_countries():
    with open(DATA_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


def load_queue_state():
    if os.path.exists(QUEUE_PATH):
        with open(QUEUE_PATH, "r", encoding="utf-8") as f:
            state = json.load(f)
    else:
        state = {}
    for lang in ("uz", "en"):
        if lang not in state or not isinstance(state[lang], dict):
            state[lang] = {"nextIndex": 0, "completed": []}
        state[lang].setdefault("nextIndex", 0)
        state[lang].setdefault("completed", [])
    return state


def save_queue_state(state):
    os.makedirs(os.path.dirname(QUEUE_PATH), exist_ok=True)
    with open(QUEUE_PATH, "w", encoding="utf-8") as f:
        json.dump(state, f, indent=2, ensure_ascii=False)


def normalize_uz_apostrophes(text):
    # Convert ASCII straight apostrophe after o/g into Uzbek okina (ʻ) for cleaner TTS
    text = re.sub(r"\b([OoGg])'", r"\1ʻ", text)
    text = re.sub(r"([OoGg])'", r"\1ʻ", text)
    text = text.replace("'", "ʼ")
    return text


def uz_ordinal(n):
    word = number_to_uzbek(int(n))
    last_char = word[-1] if word else ""
    suffix = "nchi" if last_char in ("a", "e", "i", "o", "u", "ʻ") else "inchi"
    return f"{word}{suffix}"


def uz_spoken_decimal(num_str):
    if "." not in num_str:
        return number_to_uzbek(int(num_str))
    whole_s, frac_s = num_str.split(".", 1)
    whole = int(whole_s)
    frac = int(frac_s)
    if frac_s == "5":
        if whole == 0:
            return "yarim"
        return f"{number_to_uzbek(whole)} yarim"
    return f"{number_to_uzbek(whole)} butun {number_to_uzbek(frac)}"


def uz_spoken_pop(pop):
    if pop >= 1_000_000_000:
        b = pop // 1_000_000_000
        m = round((pop % 1_000_000_000) / 1_000_000)
        if m == 1000:
            b += 1
            m = 0
        if m > 0:
            return f"taxminan {number_to_uzbek(b)} milliard {number_to_uzbek(m)} million"
        return f"taxminan {number_to_uzbek(b)} milliard"
    if pop >= 2_000_000:
        m = round(pop / 1_000_000)
        return f"taxminan {number_to_uzbek(m)} million"
    if pop >= 1_000_000:
        m = pop // 1_000_000
        k = round((pop % 1_000_000) / 100_000) * 100
        if k > 0:
            return f"taxminan {number_to_uzbek(m)} million {number_to_uzbek(k)} ming"
        return f"taxminan {number_to_uzbek(m)} million"
    if pop >= 10_000:
        k = round(pop / 1_000)
        return f"taxminan {number_to_uzbek(k)} ming"
    return number_to_uzbek(pop)


def uz_spoken_area(area):
    a = float(area)
    if a >= 1_000_000:
        m = int(a // 1_000_000)
        k = round((a % 1_000_000) / 1000)
        if k > 0:
            return f"taxminan {number_to_uzbek(m)} million {number_to_uzbek(k)} ming"
        return f"taxminan {number_to_uzbek(m)} million"
    if a >= 10_000:
        k = round(a / 1000)
        return f"taxminan {number_to_uzbek(k)} ming"
    if a >= 10:
        return number_to_uzbek(round(a))
    return uz_spoken_decimal(f"{a:g}")


def en_spoken_pop(pop):
    if pop >= 1_000_000_000:
        return f"{pop / 1_000_000_000:.2f} billion"
    if pop >= 1_000_000:
        val = pop / 1_000_000
        return f"{val:.1f} million" if val < 10 else f"{round(val)} million"
    if pop >= 10_000:
        return f"{round(pop / 1000)} thousand"
    return str(pop)


def en_spoken_area(area):
    a = float(area)
    if a >= 1_000_000:
        return f"{a / 1_000_000:.2f} million"
    if a >= 10_000:
        return f"{round(a / 1000)} thousand"
    if a >= 10:
        return str(round(a))
    return f"{a:g}"


def uz_tts_clean(text):
    t = text.strip()
    # Remove English parenthetical glosses inside Uzbek facts, keeping Uzbek text clean
    t = re.sub(r"\s*\((?:double landlocked|landlocked|saffron|cashew|Great Blue Hole|Boiling Lake|Rai stones|Nollywood|Big Five|Modern|aurora|steelpan)[^)]*\)", "", t, flags=re.IGNORECASE)
    # Collapse spaces inside multi-digit numbers like "17 000" -> "17000"
    t = re.sub(r"(?<=\d)\s+(?=\d{3}\b)", "", t)
    # Roman numerals like XXI asrda
    for rom, repl in ROMAN_ORDINALS_UZ.items():
        t = re.sub(rf"\b{rom}\b", repl, t)
    # Special symbols & abbreviations
    t = t.replace("~", "taxminan ")
    t = t.replace(".tv", " nuqta ti-vi")
    t = t.replace("km²", "kvadrat kilometr")
    t = re.sub(r"\bkm\b", "kilometr", t)
    t = re.sub(r"\bm\b", "metr", t)
    t = re.sub(r"(\d+(?:\.\d+)?)%\s*ini\b", lambda m: f"{uz_spoken_decimal(m.group(1))} foizini", t)
    t = re.sub(r"(\d+(?:\.\d+)?)%\s*i\b", lambda m: f"{uz_spoken_decimal(m.group(1))} foizi", t)
    t = re.sub(r"(\d+(?:\.\d+)?)%", lambda m: f"{uz_spoken_decimal(m.group(1))} foiz", t)
    # Ordinals like 1-o'rinda, 2-o'rinda, 1-May
    t = re.sub(r"\b(\d+)-o'rinda\b", lambda m: f"{uz_ordinal(int(m.group(1)))} oʻrinda", t)
    t = re.sub(r"\b(\d+)-(May|may)\b", lambda m: f"{uz_ordinal(int(m.group(1)))} may", t)
    t = re.sub(r"\b(\d+)-(\d+)(?=\s)", lambda m: f"{uz_spoken_decimal(m.group(1))} dan {uz_spoken_decimal(m.group(2))}", t)
    t = re.sub(r"\b(\d+)-yil(gacha|da|dan)?\b", lambda m: f"{number_to_uzbek(int(m.group(1)))}-yil{m.group(2) or ''}", t)
    t = re.sub(r"\b(\d+)-(\w+)", lambda m: f"{uz_ordinal(int(m.group(1)))} {m.group(2)}", t)
    # Remaining numbers (decimal or integer, including negative like -155)
    t = re.sub(r"-(\d+)\b", lambda m: f"minus {number_to_uzbek(int(m.group(1)))}", t)
    t = re.sub(r"\b(\d+\.\d+)\b", lambda m: uz_spoken_decimal(m.group(1)), t)
    t = re.sub(r"\b(\d+)\b", lambda m: number_to_uzbek(int(m.group(1))) if int(m.group(1)) < 1_000_000 else m.group(1), t)
    t = t.replace(";", ",")
    t = re.sub(r"\s+", " ", t).strip()
    return normalize_uz_apostrophes(t)


def clean_capital_uz_tts(cap):
    c = normalize_uz_apostrophes(cap)
    if "/" in c:
        parts = [p.strip() for p in c.split("/") if p.strip()]
        if len(parts) >= 2:
            return ", ".join(parts[:-1]) + " va " + parts[-1]
    return c


def clean_capital_en_tts(cap):
    c = re.sub(r"\s*\(de facto\)", "", str(cap or "")).strip()
    if "/" in c:
        parts = [p.strip() for p in c.split("/") if p.strip()]
        if len(parts) >= 2:
            return ", ".join(parts[:-1]) + " and " + parts[-1]
    return c


def en_tts_clean(text):
    t = str(text or "").strip()
    t = re.sub(r"#(\d+)", r"number \1", t)
    t = re.sub(r"(\d[\d,]*)\+%", r"more than \1 percent", t)
    t = re.sub(r"(\d[\d,]*)\+", r"over \1", t)
    t = t.replace("/sq mi", " per square mile")
    t = re.sub(r"\bsq mi\b", "square miles", t)
    t = t.replace("~", "about ")
    t = re.sub(r"(\d)–(\d)", r"\1 to \2", t)
    t = t.replace("—", ", ")
    t = re.sub(r"\s+", " ", t).strip()
    return t


def make_slug(text):
    s = re.sub(r"[^a-z0-9]+", "_", text.lower()).strip("_")
    return s or "country"


def utf16_len(text):
    return len(text.encode("utf-16-le")) // 2


def fit_title_utf16(primary, fallback, limit=100):
    if utf16_len(primary) <= limit:
        return primary
    if utf16_len(fallback) <= limit:
        return fallback
    cur = fallback
    while utf16_len(cur) > limit and len(cur) > 1:
        cur = cur[:-1]
    return cur.rstrip()


def format_tags_list(items, max_chars=495):
    seen = set()
    kept = []
    cur_len = 0
    for raw in items:
        item = re.sub(r"\s+", " ", str(raw or "")).strip()
        if not item or item in seen:
            continue
        seen.add(item)
        add_len = len(item) + (2 if kept else 0)
        if cur_len + add_len > max_chars:
            break
        kept.append(item)
        cur_len += add_len
    return ", ".join(kept)


def format_us_population(pop):
    if pop >= 1_000_000_000:
        return f"~{pop / 1_000_000_000:.2f} Billion"
    if pop >= 1_000_000:
        return f"~{pop / 1_000_000:.1f} Million"
    return f"~{pop:,}"


def build_youtube_metadata(country, lang):
    uz_name = country["uz"]
    en_name = country["en"]
    iso3 = country["iso3"]
    flag = country.get("flag") or "🌍"
    pop_str = f"{country['pop']:,}"
    area_val = country["area"]
    area_str = f"{area_val:,}"
    dens_str = f"{country['density']:g}"

    if lang == "en":
        article = country.get("articleEn", "")
        art_name = f"{article}{en_name}"
        region_en = country.get("regionEn") or country["continentEn"]
        capital_en = country.get("capitalEn") or country["capitalUz"]
        hook = country.get("titleHookEn") or f"{en_name} Map & Facts!"
        fact_lead = country.get("factLeadEn") or f"Did you know {art_name} ranks #{country['popRank']} in the world by population?"

        v1 = fit_title_utf16(f"{hook} {flag} #geography #facts", f"{hook} {flag} #shorts")
        v2 = fit_title_utf16(f"How Big is {art_name}? {flag}🗺️ #worldmap #shorts", f"How Big is {en_name}? {flag} #shorts")
        v3 = fit_title_utf16(f"{en_name} in 30 Seconds! {flag} | Map & Facts #countries", f"{en_name} in 30s! {flag} #countries")
        variants = [v1, v2, v3]
        title = variants[(country["num"] - 1) % 3]

        pop_disp = format_us_population(country["pop"])
        sq_mi = float(area_val) * 0.3861021585
        sq_mi_str = f"{round(sq_mi):,}" if sq_mi >= 10 else f"{sq_mi:.2f}"
        dens_sq_mi = float(country["density"]) * 2.5899881103
        dens_sq_mi_str = f"~{round(dens_sq_mi):,}" if dens_sq_mi >= 10 else f"~{dens_sq_mi:.1f}"
        country_tag = re.sub(r"[^a-z0-9]", "", en_name.lower()) or iso3.lower()

        desc = (
            f"{fact_lead} {flag} Discover quick, fun geography facts about {art_name} in this Short!\n\n"
            f"📍 Region: {region_en}\n"
            f"🏛️ Capital: {capital_en}\n"
            f"👥 Population: {pop_disp} (#{country['popRank']} in the world)\n"
            f"🗺️ Total Area: {sq_mi_str} sq mi ({area_str} km²)\n"
            f"📊 Density: {dens_sq_mi_str} people/sq mi\n\n"
            "👇 Which country should we explore next? Drop a flag in the comments!\n\n"
            f"#geography #worldfacts #{country_tag} #learngeography #shorts"
        )

        cap_tag = capital_en.split("/")[0].replace("(de facto)", "").replace(",", "").strip().lower()
        tags = format_tags_list([
            en_name.lower(),
            f"{en_name.lower()} facts",
            "geography facts",
            "world geography",
            "countries of the world",
            "learn geography",
            "map facts",
            region_en.lower(),
            cap_tag,
            "educational shorts",
            "fun facts for kids",
            "country profile",
        ])
        return (
            f"=== TITLE ===\n{title}\n\n"
            f"=== TITLE VARIANTS ===\n"
            f"1-variant (Fakt bilan): {v1}\n"
            f"2-variant (Savol bilan): {v2}\n"
            f"3-variant (Qisqa va aniq): {v3}\n\n"
            f"=== DESCRIPTION ===\n{desc}\n\n"
            f"=== TAGS ===\n{tags}\n"
        )

    title = fit_title_utf16(
        f"{uz_name} {flag} | Aholisi, Xarita va Qiziqarli Fakt! #davlatlar #kids #love",
        f"{uz_name} {flag} | Dunyo Davlatlari #davlatlar #kids #love",
    )
    desc = (
        f"{uz_name} ({en_name}) haqida qisqa va qiziqarli ma’lumotlar! {flag}\n\n"
        f"📍 Qit’a / Mintaqa: {country['continentUz']} • {country['regionUz']}\n"
        f"🏛️ Poytaxti: {country['capitalUz']}\n"
        f"👥 Aholisi: {pop_str} kishi (Dunyoda #{country['popRank']}-o‘rin)\n"
        f"🗺️ Maydoni: {area_str} km² (Dunyoda #{country['areaRank']}-o‘rin)\n"
        f"📊 Zichlik: {dens_str} kishi/km²\n"
        f"💡 Qiziqarli fakt: {country['factUz']}\n\n"
        "👍 Keyingi davlatni o‘tkazib yubormaslik uchun layk bosing va obuna bo‘ling!\n\n"
        "#DunyoDavlatlari #Geografiya #BolalarUchun #davlatlar #kids #love"
    )
    tags = format_tags_list([
        uz_name.lower(),
        en_name.lower(),
        "dunyo davlatlari",
        f"{uz_name.lower()} haqida",
        f"{uz_name.lower()} aholisi",
        "geografiya bolalar uchun",
        country["continentUz"].lower(),
        "davlatlar",
        "kids",
        "love",
        iso3.lower(),
    ])
    return f"=== TITLE ===\n{title}\n\n=== DESCRIPTION ===\n{desc}\n\n=== TAGS ===\n{tags}\n"


def synthesize_segments(segments, speed=1.0):
    os.makedirs(TMP_DIR, exist_ok=True)
    pid = os.getpid()
    jobs = []
    conversions = []
    seen = set()
    speed_tag = int(round(speed * 100))

    for idx, seg in enumerate(segments):
        vp = seg["voice"]
        text = seg["text"]
        key = hashlib.sha1(f"{vp['id']}|{speed_tag}|{text}".encode("utf-8")).hexdigest()[:16]
        wav_path = os.path.join(TMP_DIR, f"wc_{vp['id']}_{key}.wav")
        seg["wav_path"] = wav_path
        if wav_path in seen or (os.path.exists(wav_path) and os.path.getsize(wav_path) > 500):
            continue
        seen.add(wav_path)
        mp3_path = os.path.join(TMP_DIR, f"wc_{vp['id']}_{key}.tmp.{pid}_{idx}.mp3")
        tmp_wav = os.path.join(TMP_DIR, f"wc_{vp['id']}_{key}.tmp.{pid}_{idx}.wav")
        jobs.append((mp3_path, vp["voice"], vp["pitch"], vp["rate"], text))
        conversions.append((mp3_path, tmp_wav, wav_path))

    if jobs:
        edge_py = find_edge_python()
        subprocess.run([edge_py, "-c", SYNTH_WORKER], input=json.dumps(jobs), text=True, check=True)
        af = f"{TRIM_FILTER},atempo={speed:.2f}" if abs(speed - 1.0) > 1e-3 else TRIM_FILTER
        for mp3_path, tmp_wav, wav_path in conversions:
            try:
                subprocess.run(
                    ["ffmpeg", "-y", "-i", mp3_path, "-af", af, "-ar", "44100", "-ac", "1", "-sample_fmt", "s16", tmp_wav, "-loglevel", "error"],
                    check=True,
                )
                os.replace(tmp_wav, wav_path)
            finally:
                for p in (mp3_path, tmp_wav):
                    if os.path.exists(p):
                        os.remove(p)


def add_tone(arr, sr, start_sec, f0, f1, dur, amp):
    n = len(arr)
    idx0 = int(start_sec * sr)
    total = int(dur * sr)
    for j in range(total):
        pos = idx0 + j
        if pos < 0 or pos >= n:
            continue
        dt = j / sr
        u = j / max(1, total)
        env = math.sin(math.pi * min(1.0, u / 0.14)) if u < 0.14 else math.exp(-(dt - dur * 0.14) * (7.0 / max(0.05, dur)))
        freq = f0 + (f1 - f0) * u
        val = 0.78 * math.sin(2 * math.pi * freq * dt) + 0.22 * math.sin(4 * math.pi * freq * dt)
        s = int(env * amp * 32767 * val)
        v = arr[pos] + s
        arr[pos] = 32767 if v > 32767 else (-32767 if v < -32767 else v)


def mix_transition_sfx(speech_wav, items):
    with wave.open(speech_wav, "rb") as wf:
        sr = wf.getframerate()
        arr = array.array("h")
        arr.frombytes(wf.readframes(wf.getnframes()))

    for it in items:
        st = it["start"]
        kind = it["kind"]
        if kind == "hook":
            add_tone(arr, sr, st + 0.02, 523.25, 783.99, 0.14, 0.10)
        elif kind in ("location", "stats"):
            add_tone(arr, sr, st + 0.01, 480.0, 720.0, 0.09, 0.10)
        elif kind == "fact":
            for k, nf in enumerate((587.33, 739.99, 880.0, 1174.66)):
                add_tone(arr, sr, st + 0.02 + k * 0.055, nf, nf, 0.20, 0.095)
        elif kind == "outro":
            for k, nf in enumerate((523.25, 659.25, 783.99, 1046.50)):
                add_tone(arr, sr, st + 0.02 + k * 0.05, nf, nf, 0.28, 0.085)

    with wave.open(speech_wav, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(arr.tobytes())


def resolve_country(countries, state, lang, explicit_country=None):
    if explicit_country:
        q = str(explicit_country).strip()
        if q.isdigit():
            idx = int(q) - 1
            if 0 <= idx < len(countries):
                return idx, countries[idx], False
        q_low = q.lower()
        for idx, c in enumerate(countries):
            if c["iso3"].lower() == q_low or c["en"].lower() == q_low or c["uz"].lower() == q_low:
                return idx, c, False
        raise ValueError(f"Country not found: {explicit_country}")

    next_idx = state[lang]["nextIndex"]
    if next_idx >= len(countries):
        raise RuntimeError(
            f"All {len(countries)} countries have already been rendered for '{lang}'! "
            "Run with `--reset` to start again or `--country <num|ISO3>` for a specific country."
        )
    return next_idx, countries[next_idx], True


def pick_country_voice(country, lang):
    """Pick consistent deterministic voice per country number."""
    pool = PREFERRED_EN_VOICES if lang == "en" else PREFERRED_UZ_VOICES
    return pool[(country["num"] - 1) % len(pool)]


def build_country_stages(country, lang):
    """Return ordered narration stages for one country in the requested language."""
    if lang == "en":
        cap_clean = clean_capital_en_tts(country.get("capitalEn") or country["capitalUz"])
        cont_en = country["continentEn"]
        reg_en = country.get("regionEn") or cont_en
        art = "" if country["en"] == "DR Congo" else country.get("articleEn", "")
        art_name = f"{art}{country['en']}"
        art_cap = art_name[0].upper() + art_name[1:]
        if cont_en.lower() in reg_en.lower():
            loc_phrase = f"{art_cap} is in {reg_en}."
        elif reg_en.lower() == "caribbean":
            loc_phrase = f"{art_cap} is in the Caribbean, {cont_en}."
        else:
            loc_phrase = f"{art_cap} is in {reg_en}, {cont_en}."
        fact_en = en_tts_clean(
            country.get("factEn")
            or f"{art_cap} ranks number {country['popRank']} in population and number {country['areaRank']} in total area worldwide."
        )
        return [
            {
                "kind": "hook",
                "text": f"{country['en']}!",
                "gap": 0.45,
            },
            {
                "kind": "location",
                "text": f"{loc_phrase} Its capital city is {cap_clean}!",
                "gap": 0.25,
            },
            {
                "kind": "stats",
                "text": f"It has about {en_spoken_pop(country['pop'])} people, and an area of {en_spoken_area(country['area'])} square kilometers!",
                "gap": 0.28,
            },
            {
                "kind": "fact",
                "text": f"Fun fact! {fact_en}",
                "gap": 0.30,
            },
            {
                "kind": "outro",
                "text": "Which country comes next? Like and subscribe to find out!",
                "gap": 0.45,
            },
        ]

    uz_name_tts = normalize_uz_apostrophes(country["uz"])
    cont_tts = normalize_uz_apostrophes(country["continentUz"])
    reg_tts = normalize_uz_apostrophes(country["regionUz"])
    cap_tts = clean_capital_uz_tts(country["capitalUz"])
    fact_tts = uz_tts_clean(country["factUz"])
    return [
        {
            "kind": "hook",
            "text": f"{uz_name_tts}!",
            "gap": 0.45,
        },
        {
            "kind": "location",
            "text": f"{uz_name_tts} {cont_tts} qitʼasining {reg_tts} mintaqasida joylashgan. Poytaxti — {cap_tts}!",
            "gap": 0.24,
        },
        {
            "kind": "stats",
            "text": f"Aholisi {uz_spoken_pop(country['pop'])} kishi, maydoni esa {uz_spoken_area(country['area'])} kvadrat kilometr!",
            "gap": 0.28,
        },
        {
            "kind": "fact",
            "text": f"Qiziqarli fakt! {fact_tts}",
            "gap": 0.30,
        },
        {
            "kind": "outro",
            "text": "Keyingi davlatni koʻrish uchun layk bosing va obuna boʻling!",
            "gap": 0.45,
        },
    ]


def precache_all_countries(countries, lang_arg):
    """Pre-synthesize and cache all 195 countries' Edge-TTS segments for offline web playback."""
    langs = ["uz", "en"] if lang_arg == "all" else [lang_arg]
    counting_tmp = os.path.join(ROOT_DIR, "projects", "counting-train", "out", "tts_tmp")
    os.makedirs(counting_tmp, exist_ok=True)
    ensure_marimba_loop(os.path.join(counting_tmp, "marimba_loop_v2.wav"), None)

    for l in langs:
        speed = 1.02 if l == "uz" else 0.98
        all_segs = []
        for c in countries:
            v = pick_country_voice(c, l)
            for st in build_country_stages(c, l):
                all_segs.append({"voice": v, "text": st["text"]})

        batch_size = 45
        total_batches = (len(all_segs) + batch_size - 1) // batch_size
        print(f"[precache] {l.upper()}: caching up to {len(all_segs)} segments across {len(countries)} countries ({total_batches} batches)...", flush=True)
        for bi in range(total_batches):
            chunk = all_segs[bi * batch_size : (bi + 1) * batch_size]
            synthesize_segments(chunk, speed=speed)
            print(f"[precache] {l.upper()}: batch {bi + 1}/{total_batches} OK", flush=True)
    print("[precache] All requested country voices are cached for offline playback!")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--lang", choices=["uz", "en", "all"], default="uz")
    parser.add_argument("--country", default=None, help="Optional country № (1..195), ISO-3 (e.g. UZB), or name")
    parser.add_argument("--status", action="store_true", help="Show sequential queue progress and exit")
    parser.add_argument("--reset", action="store_true", help="Reset queue index for --lang back to #1")
    parser.add_argument("--commit", action="store_true", help="Mark current timeline country as completed in queue")
    parser.add_argument("--precache", action="store_true", help="Pre-cache Edge-TTS audio for all 195 countries without changing queue")
    parser.add_argument("--no-preview-mp3", action="store_true")
    parser.add_argument("--web-only", action="store_true", help="Skip CLI out/audio.wav, assets/timeline.json and YouTube .txt writes")
    parser.add_argument("--timeline-out", default=None, help="Custom timeline.json output path for isolated web sessions")
    parser.add_argument("--mp3-out", default=None, help="Custom preview .mp3 output path for isolated web sessions")
    args = parser.parse_args()

    db = load_countries()
    countries = db["countries"]

    if args.precache:
        precache_all_countries(countries, args.lang)
        return

    if args.lang == "all":
        raise ValueError("--lang all is only supported together with --precache")

    state = load_queue_state()

    if args.reset:
        state[args.lang] = {"nextIndex": 0, "completed": []}
        save_queue_state(state)
        print(f"Queue reset for '{args.lang}' -> next: #1 {countries[0]['uz']} ({countries[0]['iso3']})")
        return

    if args.status:
        st = state[args.lang]
        nxt = st["nextIndex"]
        done_cnt = len(st["completed"])
        nxt_label = f"#{countries[nxt]['num']} {countries[nxt]['uz']} ({countries[nxt]['iso3']})" if nxt < len(countries) else "ALL 195 COMPLETED"
        print(f"Queue [{args.lang}]: {done_cnt}/195 completed | Next: {nxt_label}")
        return

    if args.commit:
        tl_path = os.path.join(ASSETS_DIR, "timeline.json")
        if not os.path.exists(tl_path):
            raise FileNotFoundError("Missing timeline.json for --commit")
        tl = json.load(open(tl_path, "r", encoding="utf-8"))
        lang = tl["lang"]
        idx = tl["countryIndex"]
        c = tl["country"]
        st = state[lang]
        if tl.get("advanceQueue") and idx == st["nextIndex"]:
            st["nextIndex"] = idx + 1
        if not any(x.get("iso3") == c["iso3"] for x in st["completed"]):
            st["completed"].append({"num": c["num"], "iso3": c["iso3"], "uz": c["uz"], "fileStem": tl["fileStem"]})
        save_queue_state(state)
        nxt = st["nextIndex"]
        nxt_msg = f"#{countries[nxt]['num']} {countries[nxt]['uz']}" if nxt < len(countries) else "ALL 195 DONE!"
        print(f"[queue] Committed #{c['num']} {c['uz']} ({c['iso3']}). Next in '{lang}': {nxt_msg}")
        return

    os.makedirs(ASSETS_DIR, exist_ok=True)
    os.makedirs(OUT_DIR, exist_ok=True)
    os.makedirs(TMP_DIR, exist_ok=True)

    country_idx, country, advance_queue = resolve_country(countries, state, args.lang, args.country)
    lang = args.lang
    voice = pick_country_voice(country, lang)
    stages = build_country_stages(country, lang)

    segments = [{"voice": voice, "text": st["text"]} for st in stages]
    synthesize_segments(segments, speed=1.02 if lang == "uz" else 0.98)

    sr = 44100
    all_pcm = bytearray()
    cursor = 0.22
    all_pcm.extend(b"\x00\x00" * int(cursor * sr))

    items = []
    for st_cfg, seg in zip(stages, segments):
        dur = get_wav_duration(seg["wav_path"])
        with wave.open(seg["wav_path"], "rb") as wf:
            all_pcm.extend(wf.readframes(wf.getnframes()))
        item_start = round(cursor, 4)
        item_end = round(cursor + dur + st_cfg["gap"], 4)
        items.append({
            "kind": st_cfg["kind"],
            "text": st_cfg["text"],
            "start": item_start,
            "end": item_end,
            "speechEnd": round(cursor + dur, 4),
        })
        all_pcm.extend(b"\x00\x00" * int(st_cfg["gap"] * sr))
        cursor += dur + st_cfg["gap"]

    mp3_target = args.mp3_out or os.path.join(ASSETS_DIR, "audio.mp3")
    timeline_target = args.timeline_out or os.path.join(ASSETS_DIR, "timeline.json")
    speech_dir = os.path.dirname(os.path.abspath(mp3_target)) if args.web_only else TMP_DIR
    os.makedirs(speech_dir, exist_ok=True)
    speech_wav = os.path.join(speech_dir, f"country_speech.{os.getpid()}.wav")

    try:
        with wave.open(speech_wav, "wb") as wf:
            wf.setnchannels(1)
            wf.setsampwidth(2)
            wf.setframerate(sr)
            wf.writeframes(bytes(all_pcm))

        mix_transition_sfx(speech_wav, items)

        counting_tmp = os.path.join(ROOT_DIR, "projects", "counting-train", "out", "tts_tmp")
        os.makedirs(counting_tmp, exist_ok=True)
        loop_wav = os.path.join(counting_tmp, "marimba_loop_v2.wav")
        ensure_marimba_loop(loop_wav, None)

        master_wav = os.path.join(OUT_DIR, "audio.wav")
        if args.web_only:
            os.makedirs(os.path.dirname(os.path.abspath(mp3_target)), exist_ok=True)
            subprocess.run(
                [
                    "ffmpeg", "-y",
                    "-i", speech_wav,
                    "-stream_loop", "-1", "-i", loop_wav,
                    "-filter_complex", "[1:a]volume=0.52[bg];[0:a][bg]amix=inputs=2:duration=first:normalize=0",
                    "-ar", "44100", "-ac", "1", "-b:a", "192k", mp3_target,
                    "-loglevel", "error",
                ],
                check=True,
            )
        elif args.no_preview_mp3:
            subprocess.run(
                [
                    "ffmpeg", "-y",
                    "-i", speech_wav,
                    "-stream_loop", "-1", "-i", loop_wav,
                    "-filter_complex", "[1:a]volume=0.52[bg];[0:a][bg]amix=inputs=2:duration=first:normalize=0",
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
                    "-filter_complex", "[1:a]volume=0.52[bg];[0:a][bg]amix=inputs=2:duration=first:normalize=0,asplit=2[awav][amp3]",
                    "-map", "[awav]", "-ar", "44100", "-ac", "1", master_wav,
                    "-map", "[amp3]", "-b:a", "192k", mp3_target,
                    "-loglevel", "error",
                ],
                check=True,
            )
    finally:
        if os.path.exists(speech_wav):
            os.remove(speech_wav)

    slug = make_slug(country["en"] if lang == "en" else country["uz"])
    file_stem = f"{country['num']:03d}_{country['iso3']}_{slug}"

    palette = CONTINENT_COLOR.get(country["continentUz"], CONTINENT_COLOR["Osiyo"])
    timeline = {
        "lang": lang,
        "countryIndex": country_idx,
        "advanceQueue": advance_queue,
        "fileStem": file_stem,
        "totalCountries": len(countries),
        "totalWorldPop": db["totalPop"],
        "duration": round(cursor, 3),
        "palette": palette,
        "country": country,
        "items": items,
    }
    os.makedirs(os.path.dirname(os.path.abspath(timeline_target)), exist_ok=True)
    tmp_tl = f"{timeline_target}.tmp.{os.getpid()}"
    with open(tmp_tl, "w", encoding="utf-8") as f:
        json.dump(timeline, f, indent=2, ensure_ascii=False)
    os.replace(tmp_tl, timeline_target)

    if not args.web_only:
        meta_out = os.path.join(ROOT_DIR, "videos", "countries", lang, f"{file_stem}.txt")
        os.makedirs(os.path.dirname(meta_out), exist_ok=True)
        with open(meta_out, "w", encoding="utf-8") as yf:
            yf.write(build_youtube_metadata(country, lang))
        print(f"Metadata saved: {meta_out}")

    print(f"Country #{country['num']}/195: {country['uz']} ({country['en']}, {country['iso3']}) | Voice: {voice['label']} | Duration: {timeline['duration']}s")
    print(f"FILE_STEM={file_stem}")


if __name__ == "__main__":
    main()
