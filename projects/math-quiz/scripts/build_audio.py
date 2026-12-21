#!/usr/bin/env python3
"""
AI-free Bilingual Multiple-Choice Math Quiz Audio & Timeline Builder.

Uses:
  - Pre-recorded 0..1000 numbers from `vois/{uz,en}/<voice>/<n>.mp3`
  - Offline operator & quiz phrases from `projects/math-quiz/voicebank/<voice>/<sha1>.mp3`
    (with automatic edge-tts fallback & persistence if voicebank wasn't pre-built yet)

Supports:
  - `--mode short` (15.0s single-operation quiz) and `--mode long` (>= 180s multi-problem quiz)
  - `--aspect 9:16` (1080x1920) and `--aspect 16:9` (1920x1080)
  - `--ops add|sub|mul|div|mixed|multi|all` and `--choices-count 3|4`
"""
import argparse
import array
import concurrent.futures
import json
import math
import os
import random
import subprocess
import sys
import wave

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
PROJECT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VOICEBANK_DIR = os.path.join(PROJECT_DIR, "voicebank")
COUNTING_SCRIPTS_DIR = os.path.join(ROOT_DIR, "projects", "counting-train", "scripts")
sys.path.insert(0, os.path.join(ROOT_DIR, "vois"))
sys.path.insert(0, COUNTING_SCRIPTS_DIR)
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from generate_vois import (
    EN_VOICES,
    TRIM_FILTER,
    UZ_VOICES,
    find_edge_python,
    number_to_english,
    number_to_uzbek,
)
from build_audio import ensure_marimba_loop, get_wav_duration
from math_common import (
    ENCOURAGEMENTS,
    HOOK_PHRASES,
    MILESTONE_PHRASES,
    OP_NAMES,
    OP_SPOKEN,
    OP_SYMBOLS,
    OPTION_PREFIX_SPOKEN,
    OUTRO_PHRASES,
    QUESTION_END_SPOKEN,
    REVEAL_LETTER_PHRASES,
    resolve_aspect,
    segment_cache_key,
)
from math_generator import generate_problems

SR = 44100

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


def synthesize_segments_to_cache(segments, tmp_dir, speed=0.95):
    """Resolves TTS segments from (1) WAV cache, (2) vois/ or voicebank/, (3) Edge-TTS fallback."""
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
        seg_speed = seg.get("speed", speed)
        key = segment_cache_key(vp["id"], text, speed=seg_speed)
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
                bank_decodes.append((vois_mp3, wav_path, seg_speed))
                continue

        bank_mp3 = os.path.join(VOICEBANK_DIR, vp["id"], f"{key}.mp3")
        if os.path.exists(bank_mp3) and os.path.getsize(bank_mp3) > 400:
            # Voicebank clips are already baked at speed=0.95
            delta_tempo = 1.0 if abs(seg_speed - 0.95) < 1e-3 else seg_speed / 0.95
            bank_decodes.append((bank_mp3, wav_path, delta_tempo))
        else:
            mp3_path = os.path.join(tmp_dir, f"seg_{vp['id']}_{key}.{os.getpid()}.tmp.mp3")
            jobs.append((mp3_path, vp["voice"], vp["pitch"], vp["rate"], text))
            online_conversions.append((mp3_path, wav_path, bank_mp3, seg_speed))

    print(
        f"[audio] TTS segments: {cached_hits} wav-cached, {len(bank_decodes)} offline-bank, {len(jobs)} online",
        flush=True,
    )

    if bank_decodes:
        def _decode_bank(triple):
            bank_mp3, wav_path, tempo = triple
            tmp_wav = f"{wav_path}.tmp.{os.getpid()}.wav"
            cmd = ["ffmpeg", "-y", "-i", bank_mp3]
            if abs(tempo - 1.0) > 1e-3:
                safe_t = max(0.7, min(1.5, tempo))
                cmd.extend(["-af", f"atempo={safe_t:.3f}"])
            cmd.extend(["-ar", str(SR), "-ac", "1", "-sample_fmt", "s16", tmp_wav, "-loglevel", "error"])
            subprocess.run(cmd, check=True)
            os.replace(tmp_wav, wav_path)

        with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex:
            list(ex.map(_decode_bank, bank_decodes))

    if jobs:
        edge_py = find_edge_python()
        subprocess.run([edge_py, "-c", SYNTH_WORKER], input=json.dumps(jobs), text=True, check=True)

        def _conv(quad):
            mp3_path, wav_path, bank_mp3, seg_speed = quad
            af_chain = f"{TRIM_FILTER},atempo={seg_speed:.3f}" if abs(seg_speed - 1.0) > 1e-3 else TRIM_FILTER
            tmp_wav = f"{wav_path}.tmp.{os.getpid()}.wav"
            subprocess.run(
                ["ffmpeg", "-y", "-i", mp3_path, "-af", af_chain, "-ar", str(SR), "-ac", "1", "-sample_fmt", "s16", tmp_wav, "-loglevel", "error"],
                check=True,
            )
            os.replace(tmp_wav, wav_path)
            os.makedirs(os.path.dirname(bank_mp3), exist_ok=True)
            tmp_bank = f"{bank_mp3}.tmp.{os.getpid()}.mp3"
            subprocess.run(
                ["ffmpeg", "-y", "-i", wav_path, "-ar", str(SR), "-ac", "1", "-b:a", "96k", tmp_bank, "-loglevel", "error"],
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


def mix_math_sfx(speech_wav, timeline_items):
    with wave.open(speech_wav, "rb") as wf:
        sr = wf.getframerate()
        arr = array.array("h")
        arr.frombytes(wf.readframes(wf.getnframes()))

    for it in timeline_items:
        kind = it["kind"]
        st = it["start"]
        en = it["end"]
        dur = max(0.1, en - st)

        if kind == "question_speak":
            add_tone(arr, sr, st + 0.01, 440.0, 660.0, 0.09, 0.09)
        elif kind == "question_wait":
            steps = max(1, int(it.get("waitSeconds", 3)))
            step_dur = dur / steps
            for k in range(steps):
                tick_t = st + k * step_dur + 0.04
                freq = 760.0 if k < steps - 1 else 960.0
                add_tone(arr, sr, tick_t, freq, freq * 0.84, 0.055, 0.095)
        elif kind == "reveal_answer":
            for k, nf in enumerate((523.25, 659.25, 783.99, 1046.50)):
                add_tone(arr, sr, st + 0.02 + k * 0.06, nf, nf, 0.24, 0.12, "soft_bell")
        elif kind == "milestone":
            for k, nf in enumerate((587.33, 739.99, 880.00, 1174.66)):
                add_tone(arr, sr, st + 0.02 + k * 0.065, nf, nf, 0.26, 0.11, "soft_bell")
        elif kind == "outro":
            for nf in (523.25, 659.25, 783.99, 1046.50):
                add_tone(arr, sr, st + 0.02, nf, nf, 0.38, 0.075, "soft_bell")

    with wave.open(speech_wav, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(arr.tobytes())


def make_question_segments(prob, lang, voice, add_seg, read_options=False):
    num_word = number_to_english if lang == "en" else number_to_uzbek
    operands = prob["operands"]
    ops = prob["ops"]

    token_segs = []
    # Token 0: first operand
    token_segs.append({
        "tokenIndex": 0,
        "role": "operand",
        "segs": [add_seg(voice, f"{num_word(operands[0])}!", 0.05, vois_num=operands[0], vois_lang=lang)],
    })
    for i, op in enumerate(ops):
        op_phrase = OP_SPOKEN[lang][op]
        token_segs.append({
            "tokenIndex": 1 + i * 2,
            "role": "op",
            "segs": [add_seg(voice, op_phrase, 0.05)],
        })
        nxt = operands[i + 1]
        token_segs.append({
            "tokenIndex": 2 + i * 2,
            "role": "operand",
            "segs": [add_seg(voice, f"{num_word(nxt)}!", 0.06, vois_num=nxt, vois_lang=lang)],
        })

    q_end_list = QUESTION_END_SPOKEN[lang]
    q_end = q_end_list[prob["index"] % len(q_end_list)]
    tail_segs = [add_seg(voice, q_end, 0.06)]

    option_groups = []
    if read_options:
        for opt_idx, opt in enumerate(prob["options"]):
            pref = OPTION_PREFIX_SPOKEN[lang][opt["letter"]]
            val = opt["value"]
            option_groups.append({
                "optionIndex": opt_idx,
                "letter": opt["letter"],
                "segs": [
                    add_seg(voice, pref, 0.04),
                    add_seg(voice, f"{num_word(val)}!", 0.09, vois_num=val, vois_lang=lang),
                ],
            })

    return token_segs, tail_segs, option_groups


def make_reveal_segments(prob, lang, voice, add_seg, include_enc=True):
    num_word = number_to_english if lang == "en" else number_to_uzbek
    letter = prob["correctLetter"]
    ans = prob["answer"]
    segs = [
        add_seg(voice, REVEAL_LETTER_PHRASES[lang][letter], 0.05),
        add_seg(voice, f"{num_word(ans)}!", 0.08 if include_enc else 0.0, vois_num=ans, vois_lang=lang),
    ]
    if include_enc:
        enc_list = ENCOURAGEMENTS[lang]
        segs.append(add_seg(voice, enc_list[prob["index"] % len(enc_list)], 0.0))
    return segs


def _append_wav_segments(all_pcm, sr, cursor, seg_list, tempo=1.0, tmp_dir=None):
    for seg in seg_list:
        wav_path = seg["wav_path"]
        if abs(tempo - 1.0) > 1e-2 and tmp_dir:
            sped_wav = f"{wav_path}.t{int(round(tempo * 100))}.{os.getpid()}.wav"
            if not os.path.exists(sped_wav):
                subprocess.run(
                    ["ffmpeg", "-y", "-i", wav_path, "-af", f"atempo={tempo:.3f}", "-ar", str(sr), "-ac", "1", "-sample_fmt", "s16", sped_wav, "-loglevel", "error"],
                    check=True,
                )
            wav_path = sped_wav
        dur = get_wav_duration(wav_path)
        with wave.open(wav_path, "rb") as wf:
            all_pcm.extend(wf.readframes(wf.getnframes()))
        cursor += dur
        pause = seg.get("pause_after", 0.0) / max(0.8, tempo)
        if pause > 0:
            all_pcm.extend(b"\x00\x00" * int(round(pause * sr)))
            cursor += pause
    return cursor


def _measure_segs(seg_list):
    total = 0.0
    for seg in seg_list:
        total += get_wav_duration(seg["wav_path"]) + seg.get("pause_after", 0.0)
    return total


def utf16_len(text):
    return len(text.encode("utf-16-le")) // 2


def fmt_timestamp(sec):
    s = max(0, int(round(sec)))
    m, r = divmod(s, 60)
    h, m = divmod(m, 60)
    return f"{h:d}:{m:02d}:{r:02d}" if h > 0 else f"{m:02d}:{r:02d}"


def fit_youtube_title(prefix, suffix, max_len=100):
    cand = f"{prefix} {suffix}".strip()
    while utf16_len(cand) > max_len and cand:
        cand = cand[:-1]
    return cand.rstrip()


def fit_youtube_tags(tags_list, max_len=500):
    seen = set()
    out = ""
    for raw in tags_list:
        clean = raw.strip()
        if not clean or clean in seen:
            continue
        cand = f"{out}, {clean}" if out else clean
        if len(cand) <= max_len:
            seen.add(clean)
            out = cand
    return out


def build_youtube_metadata(mode, aspect_info, lang, ops_arg, level, choices_count, problems, timeline_items, total_dur, seed):
    op_label = OP_NAMES[lang].get(ops_arg, OP_NAMES[lang]["mixed"])
    sample_expr = problems[0]["questionText"] if problems else "2 + 2 = ?"
    dur_min = max(1, int(round(total_dur / 60.0)))

    choices_str_en = "A, B, C, or D" if choices_count >= 4 else "A, B, or C"
    choices_str_uz = "A, B, C yoki D" if choices_count >= 4 else "A, B yoki C"

    if lang == "en":
        if mode == "short":
            title = fit_youtube_title(f"Can You Solve {sample_expr}", f"🧠 | {op_label} Quiz ({choices_count} Choices) #math #kids")
            hook = f"Can you solve {sample_expr} before the timer runs out? Pick {choices_str_en}! 🧠✨"
        else:
            title = fit_youtube_title(f"{len(problems)} Fun Math Quizzes ({dur_min}+ Min)", f"🔢 | {op_label} for Kids #math #kids")
            hook = f"Ready for {len(problems)} fun multiple-choice math questions ({op_label})? Grab a seat and solve along! 🔢✨"
        desc_lines = [
            hook,
            "",
            f"An interactive, AI-free kids math quiz ({level.capitalize()} level, {aspect_info['aspect']}) with clear voiceover, 3-2-1 countdown timer, and instant answer reveal!",
            "",
            f"🧮 Operations: {op_label} | Choices: {choices_count} options | Problems: {len(problems)}",
        ]
        if mode == "long":
            desc_lines.append("")
            desc_lines.append("⏱️ Chapters:")
            desc_lines.append("00:00 Intro")
            for it in timeline_items:
                if it["kind"] == "question_speak":
                    p = problems[it["problemIndex"]]
                    desc_lines.append(f"{fmt_timestamp(it['start'])} {p['index'] + 1}. {p['questionText']}")
        desc_lines.extend([
            "",
            "👍 Like & subscribe for daily kids math challenges!",
            "",
            "#MathForKids #KidsMathQuiz #MentalMath #LearnMath #kids #math #education",
        ])
        tags = fit_youtube_tags([
            "math for kids",
            "kids math quiz",
            "mental math for kids",
            f"{op_label.lower()} quiz",
            "multiple choice math",
            "educational videos for kids",
            "elementary math",
            "kids learning",
            f"seed {seed}",
        ])
    else:
        if mode == "short":
            title = fit_youtube_title(f"{sample_expr} Topa olasizmi?", f"🧠 | {op_label} ({choices_count} variant) #matematika #bolalar")
            hook = f"{sample_expr} misolining toʻgʻri javobini taymer tugaguncha topa olasizmi? {choices_str_uz} ni tanlang! 🧠✨"
        else:
            title = fit_youtube_title(f"Bolalar Uchun {len(problems)} ta Matematika Misoli ({dur_min}+ Min)", f"🔢 | {op_label} #matematika #bolalar")
            hook = f"Bolalar uchun {len(problems)} ta qiziqarli variantli matematika savol-javoblari ({op_label})! Qani, birga hisoblaymiz! 🔢✨"
        desc_lines = [
            hook,
            "",
            f"Bolajonlar uchun ({level} daraja, {aspect_info['aspect']}) savol-javobli matematika mashgʻuloti! Har bir misolda ovozli savol, taymer va toʻgʻri variant animatsiyasi koʻrsatiladi.",
            "",
            f"🧮 Mavzu: {op_label} | Variantlar: {choices_count} ta | Misollar soni: {len(problems)} ta",
        ]
        if mode == "long":
            desc_lines.append("")
            desc_lines.append("⏱️ Vaqt kodlari:")
            desc_lines.append("00:00 Kirish")
            for it in timeline_items:
                if it["kind"] == "question_speak":
                    p = problems[it["problemIndex"]]
                    desc_lines.append(f"{fmt_timestamp(it['start'])} {p['index'] + 1}-misol: {p['questionText']}")
        desc_lines.extend([
            "",
            "👍 Video yoqqan boʻlsa layk bosing va kanalga obuna boʻling!",
            "",
            "#Matematika #BolalarUchun #MatematikaViktorina #MantiqiySavollar #matematika #bolalar",
        ])
        tags = fit_youtube_tags([
            "bolalar uchun matematika",
            "matematika viktorina",
            "savol javob matematika",
            "variantli matematika",
            "ogzaki hisoblash",
            f"{op_label.lower()} misollar",
            "bolalar talimi",
            "mantiqiy savollar",
            f"seed {seed}",
        ])

    return f"=== TITLE ===\n{title}\n\n=== DESCRIPTION ===\n" + "\n".join(desc_lines) + f"\n\n=== TAGS ===\n{tags}\n"


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--mode", choices=["short", "long"], default="short")
    parser.add_argument("--aspect", default="9:16", help="9:16|vertical|v or 16:9|horizontal|h")
    parser.add_argument("--ops", default="mixed", help="add|sub|mul|div|mixed|multi|all or comma list")
    parser.add_argument("--level", choices=["easy", "medium", "hard"], default="medium")
    parser.add_argument("--min-val", type=int, default=None)
    parser.add_argument("--max-val", type=int, default=None)
    parser.add_argument("--choices-count", type=int, default=3, help="3 (A/B/C) or 4 (A/B/C/D)")
    parser.add_argument("--count", type=int, default=None, help="Explicit question count (auto in long mode to hit --min-duration)")
    parser.add_argument("--duration", type=float, default=15.0, help="Target duration in seconds for short mode")
    parser.add_argument("--min-duration", type=float, default=180.0, help="Minimum duration in seconds for long mode")
    parser.add_argument("--read-options", action="store_true", help="Speak A/B/C options aloud before countdown")
    parser.add_argument("--visual-aid", choices=["auto", "on", "off"], default="auto")
    parser.add_argument("--lang", choices=["uz", "en"], default="uz")
    parser.add_argument("--voice", default="random")
    parser.add_argument("--speed", type=float, default=0.95)
    parser.add_argument("--seed", type=int, default=None)
    parser.add_argument("--out-name", default=None)
    parser.add_argument("--meta-out", default=None)
    parser.add_argument("--timeline-out", default=None)
    parser.add_argument("--mp3-out", default=None)
    parser.add_argument("--web-only", action="store_true")
    parser.add_argument("--no-preview-mp3", action="store_true")
    args = parser.parse_args()

    mode = args.mode
    aspect_info = resolve_aspect(args.aspect)
    lang = args.lang
    choices_count = 4 if args.choices_count >= 4 else 3
    speech_speed = max(0.7, min(1.2, args.speed))
    target_short_dur = max(8.0, args.duration)
    target_long_min = max(0.0, args.min_duration)

    if mode == "short":
        candidate_count = 1
    elif args.count is not None:
        candidate_count = max(1, args.count)
    else:
        # Estimate ~10.5s per problem; generate extra buffer so we strictly meet >= min_duration
        est_needed = max(18, int(math.ceil(target_long_min / 8.5)) + 6)
        candidate_count = min(80, est_needed)

    actual_seed, candidate_problems = generate_problems(
        count=candidate_count,
        ops_arg=args.ops,
        level=args.level,
        min_val=args.min_val,
        max_val=args.max_val,
        choices_count=choices_count,
        visual_aid=args.visual_aid,
        seed=args.seed,
    )

    rng_py = random.Random(actual_seed + 19)
    us_en_voices = [v for v in EN_VOICES if v["voice"].startswith("en-US-")] or EN_VOICES
    main_pool = us_en_voices if lang == "en" else UZ_VOICES
    voice_lookup = EN_VOICES if lang == "en" else UZ_VOICES
    fixed_voice = args.voice != "random"
    cur_voice = (
        next((v for v in voice_lookup if v["id"] == args.voice), None)
        if fixed_voice
        else rng_py.choice(main_pool)
    ) or main_pool[0]

    tmp_dir = os.path.join(PROJECT_DIR, "out", "tts_tmp")
    assets_dir = os.path.join(PROJECT_DIR, "assets")
    out_dir = os.path.join(PROJECT_DIR, "out")
    phrases_dir = os.path.join(ROOT_DIR, "projects", "counting-train", "phrases")
    os.makedirs(tmp_dir, exist_ok=True)
    os.makedirs(assets_dir, exist_ok=True)
    os.makedirs(out_dir, exist_ok=True)

    all_segments = []

    def add_seg(voice, text, pause_after=0.0, **extra):
        seg = {"voice": voice, "text": text, "pause_after": pause_after, **extra}
        all_segments.append(seg)
        return seg

    hook_voice = cur_voice
    hook_seg = add_seg(hook_voice, HOOK_PHRASES[lang][mode], 0.15)
    outro_voice = cur_voice if fixed_voice else rng_py.choice([v for v in main_pool if v["id"] != cur_voice["id"]] or main_pool)
    outro_seg = add_seg(outro_voice, OUTRO_PHRASES[lang], 0.0)

    prepared_problems = []
    for idx, prob in enumerate(candidate_problems):
        if not fixed_voice and idx > 0 and (mode == "long" and idx % 2 == 0):
            others = [v for v in main_pool if v["id"] != cur_voice["id"]]
            cur_voice = rng_py.choice(others) if others else cur_voice

        token_segs, tail_segs, option_groups = make_question_segments(
            prob, lang, cur_voice, add_seg, read_options=args.read_options
        )
        reveal_segs = make_reveal_segments(prob, lang, cur_voice, add_seg, include_enc=True)
        reveal_short_segs = make_reveal_segments(prob, lang, cur_voice, add_seg, include_enc=False)
        milestone_seg = None
        if mode == "long" and (idx + 1) % 5 == 0:
            ms_list = MILESTONE_PHRASES[lang]
            ms_voice = cur_voice if fixed_voice else rng_py.choice(main_pool)
            milestone_seg = add_seg(ms_voice, ms_list[(idx // 5) % len(ms_list)], 0.15)

        prepared_problems.append({
            "prob": prob,
            "voice": cur_voice,
            "token_segs": token_segs,
            "tail_segs": tail_segs,
            "option_groups": option_groups,
            "reveal_segs": reveal_segs,
            "reveal_short_segs": reveal_short_segs,
            "milestone_seg": milestone_seg,
        })

    synthesize_segments_to_cache(all_segments, tmp_dir, speed=speech_speed)

    all_pcm = bytearray()
    cursor = 0.0
    timeline_items = []
    used_problems = []

    if mode == "short":
        item = prepared_problems[0]
        prob = item["prob"]
        used_problems.append(prob)

        q_flat = [s for tg in item["token_segs"] for s in tg["segs"]] + item["tail_segs"] + [s for og in item["option_groups"] for s in og["segs"]]
        q_dur = _measure_segs(q_flat)
        r_full_dur = _measure_segs(item["reveal_segs"])
        r_short_dur = _measure_segs(item["reveal_short_segs"])
        hook_dur = _measure_segs([hook_seg])

        # Choose reveal variant and optional speech tempo so wait fits cleanly into target_short_dur (15.0s)
        use_hook_voice = (0.20 + hook_dur + q_dur + r_full_dur + 4.4) <= target_short_dur
        lead_dur = 0.20 if use_hook_voice else 0.45
        chosen_rev_segs = item["reveal_segs"]
        r_dur = r_full_dur
        min_wait = 3.2
        min_outro_hold = 0.70

        if lead_dur + (hook_dur if use_hook_voice else 0.0) + q_dur + r_dur + min_wait + min_outro_hold > target_short_dur:
            chosen_rev_segs = item["reveal_short_segs"]
            r_dur = r_short_dur

        speech_sum = q_dur + r_dur + (hook_dur if use_hook_voice else 0.0)
        budget_for_speech = target_short_dur - lead_dur - min_wait - min_outro_hold
        tempo = 1.0
        if speech_sum > budget_for_speech and budget_for_speech > 2.0:
            tempo = min(1.22, speech_sum / budget_for_speech)

        eff_hook_dur = (hook_dur / tempo) if use_hook_voice else 0.0
        eff_q_dur = q_dur / tempo
        eff_r_dur = r_dur / tempo
        remaining_after_speech = target_short_dur - lead_dur - eff_hook_dur - eff_q_dur - eff_r_dur - min_outro_hold
        wait_dur = max(3.0, min(5.0, remaining_after_speech))
        wait_digits = 5 if wait_dur >= 4.65 else (4 if wait_dur >= 3.7 else 3)

        if use_hook_voice:
            all_pcm.extend(b"\x00\x00" * int(round(0.20 * SR)))
            cursor += 0.20
            h_start = round(cursor, 4)
            cursor = _append_wav_segments(all_pcm, SR, cursor, [hook_seg], tempo=tempo, tmp_dir=tmp_dir)
            timeline_items.append({
                "kind": "hook",
                "problemIndex": 0,
                "scoreAfter": 0,
                "start": h_start,
                "end": round(cursor, 4),
                "display": "TEZ HISOBLA!" if lang == "uz" else "QUICK MATH!",
            })
        else:
            all_pcm.extend(b"\x00\x00" * int(round(lead_dur * SR)))
            cursor += lead_dur

        # Question speak
        q_start = round(cursor, 4)
        token_cues = []
        for tg in item["token_segs"]:
            t_st = round(cursor, 4)
            cursor = _append_wav_segments(all_pcm, SR, cursor, tg["segs"], tempo=tempo, tmp_dir=tmp_dir)
            token_cues.append({
                "tokenIndex": tg["tokenIndex"],
                "role": tg["role"],
                "start": t_st,
                "end": round(cursor, 4),
            })
        cursor = _append_wav_segments(all_pcm, SR, cursor, item["tail_segs"], tempo=tempo, tmp_dir=tmp_dir)
        option_cues = []
        for og in item["option_groups"]:
            o_st = round(cursor, 4)
            cursor = _append_wav_segments(all_pcm, SR, cursor, og["segs"], tempo=tempo, tmp_dir=tmp_dir)
            option_cues.append({
                "optionIndex": og["optionIndex"],
                "letter": og["letter"],
                "start": o_st,
                "end": round(cursor, 4),
            })
        timeline_items.append({
            "kind": "question_speak",
            "problemIndex": 0,
            "scoreAfter": 0,
            "start": q_start,
            "end": round(cursor, 4),
            "display": prob["questionText"],
            "tokenCues": token_cues,
            "optionCues": option_cues,
        })

        # Countdown wait
        w_start = round(cursor, 4)
        wait_samples = int(round(wait_dur * SR))
        all_pcm.extend(b"\x00\x00" * wait_samples)
        cursor += wait_samples / float(SR)
        timeline_items.append({
            "kind": "question_wait",
            "problemIndex": 0,
            "scoreAfter": 0,
            "start": w_start,
            "end": round(cursor, 4),
            "waitSeconds": wait_digits,
            "display": prob["questionText"],
        })

        # Reveal answer
        r_start = round(cursor, 4)
        cursor = _append_wav_segments(all_pcm, SR, cursor, chosen_rev_segs, tempo=tempo, tmp_dir=tmp_dir)
        timeline_items.append({
            "kind": "reveal_answer",
            "problemIndex": 0,
            "scoreAfter": 1,
            "start": r_start,
            "end": round(cursor, 4),
            "display": prob["solvedText"],
        })

        # Outro hold padded strictly to target_short_dur
        o_start = round(cursor, 4)
        pad_rem = max(0.35, target_short_dur - cursor)
        pad_samples = int(round(pad_rem * SR))
        all_pcm.extend(b"\x00\x00" * pad_samples)
        cursor += pad_samples / float(SR)
        timeline_items.append({
            "kind": "outro",
            "problemIndex": 0,
            "scoreAfter": 1,
            "start": o_start,
            "end": round(cursor, 4),
            "display": "BARAKALLA!" if lang == "uz" else "GREAT JOB!",
        })
    else:
        # Long mode (>= min_duration or explicit --count)
        cursor = 0.25
        all_pcm.extend(b"\x00\x00" * int(round(cursor * SR)))
        h_start = round(cursor, 4)
        cursor = _append_wav_segments(all_pcm, SR, cursor, [hook_seg])
        all_pcm.extend(b"\x00\x00" * int(round(0.45 * SR)))
        cursor += 0.45
        timeline_items.append({
            "kind": "hook",
            "problemIndex": None,
            "scoreAfter": 0,
            "start": h_start,
            "end": round(cursor, 4),
            "display": "MATEMATIKA OʻYINI!" if lang == "uz" else "MATH QUIZ TIME!",
        })

        outro_est = _measure_segs([outro_seg]) + 0.90
        score = 0

        for idx, item in enumerate(prepared_problems):
            prob = item["prob"]
            used_problems.append(prob)

            # Question speak
            q_start = round(cursor, 4)
            token_cues = []
            for tg in item["token_segs"]:
                t_st = round(cursor, 4)
                cursor = _append_wav_segments(all_pcm, SR, cursor, tg["segs"])
                token_cues.append({
                    "tokenIndex": tg["tokenIndex"],
                    "role": tg["role"],
                    "start": t_st,
                    "end": round(cursor, 4),
                })
            cursor = _append_wav_segments(all_pcm, SR, cursor, item["tail_segs"])
            option_cues = []
            for og in item["option_groups"]:
                o_st = round(cursor, 4)
                cursor = _append_wav_segments(all_pcm, SR, cursor, og["segs"])
                option_cues.append({
                    "optionIndex": og["optionIndex"],
                    "letter": og["letter"],
                    "start": o_st,
                    "end": round(cursor, 4),
                })
            timeline_items.append({
                "kind": "question_speak",
                "problemIndex": idx,
                "scoreAfter": score,
                "start": q_start,
                "end": round(cursor, 4),
                "display": prob["questionText"],
                "tokenCues": token_cues,
                "optionCues": option_cues,
            })

            # Think countdown (4s)
            wait_sec = 4.0
            w_start = round(cursor, 4)
            all_pcm.extend(b"\x00\x00" * int(round(wait_sec * SR)))
            cursor += wait_sec
            timeline_items.append({
                "kind": "question_wait",
                "problemIndex": idx,
                "scoreAfter": score,
                "start": w_start,
                "end": round(cursor, 4),
                "waitSeconds": 4,
                "display": prob["questionText"],
            })

            # Reveal answer + hold
            score += 1
            r_start = round(cursor, 4)
            cursor = _append_wav_segments(all_pcm, SR, cursor, item["reveal_segs"])
            all_pcm.extend(b"\x00\x00" * int(round(0.75 * SR)))
            cursor += 0.75
            timeline_items.append({
                "kind": "reveal_answer",
                "problemIndex": idx,
                "scoreAfter": score,
                "start": r_start,
                "end": round(cursor, 4),
                "display": prob["solvedText"],
            })

            # Check stop condition if auto-count
            if args.count is None and (cursor + outro_est) >= target_long_min:
                break

            # Milestone every 5 questions (only if continuing)
            if item["milestone_seg"] is not None and idx < len(prepared_problems) - 1:
                m_start = round(cursor, 4)
                cursor = _append_wav_segments(all_pcm, SR, cursor, [item["milestone_seg"]])
                all_pcm.extend(b"\x00\x00" * int(round(0.55 * SR)))
                cursor += 0.55
                timeline_items.append({
                    "kind": "milestone",
                    "problemIndex": None,
                    "scoreAfter": score,
                    "start": m_start,
                    "end": round(cursor, 4),
                    "display": f"{score} TA TOʻGʻRI!" if lang == "uz" else f"{score} SOLVED!",
                })
                if args.count is None and (cursor + outro_est) >= target_long_min:
                    break

        o_start = round(cursor, 4)
        cursor = _append_wav_segments(all_pcm, SR, cursor, [outro_seg])
        all_pcm.extend(b"\x00\x00" * int(round(0.90 * SR)))
        cursor += 0.90
        timeline_items.append({
            "kind": "outro",
            "problemIndex": None,
            "scoreAfter": score,
            "start": o_start,
            "end": round(cursor, 4),
            "display": "BARAKALLA!" if lang == "uz" else "GREAT JOB!",
        })

    timeline_path = args.timeline_out or os.path.join(assets_dir, "timeline.json")
    preview_mp3 = args.mp3_out or os.path.join(assets_dir, "audio.mp3")
    session_work_dir = os.path.dirname(os.path.abspath(timeline_path)) if (args.web_only or args.timeline_out or args.mp3_out) else tmp_dir
    os.makedirs(session_work_dir, exist_ok=True)
    speech_wav = os.path.join(session_work_dir, f"math_speech_only_{os.getpid()}.wav")
    with wave.open(speech_wav, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(bytes(all_pcm))

    print("[audio] Mixing SFX & marimba...", flush=True)
    mix_math_sfx(speech_wav, timeline_items)

    counting_tmp = os.path.join(ROOT_DIR, "projects", "counting-train", "out", "tts_tmp")
    os.makedirs(counting_tmp, exist_ok=True)
    loop_wav = os.path.join(counting_tmp, "marimba_loop_v2.wav")
    phrases_loop_mp3 = os.path.join(phrases_dir, "marimba_loop.mp3")
    ensure_marimba_loop(loop_wav, phrases_loop_mp3)

    master_wav = os.path.join(out_dir, "audio.wav")
    os.makedirs(os.path.dirname(os.path.abspath(preview_mp3)), exist_ok=True)
    # Soft sidechain-like clean balance: marimba_loop_v2 is already soft (~ -26dB), keep at 0.62 under voice
    if args.web_only:
        subprocess.run(
            [
                "ffmpeg", "-y",
                "-i", speech_wav,
                "-stream_loop", "-1", "-i", loop_wav,
                "-filter_complex", "[1:a]volume=0.62[bg];[0:a][bg]amix=inputs=2:duration=first:normalize=0",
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
                "-filter_complex", "[1:a]volume=0.62[bg];[0:a][bg]amix=inputs=2:duration=first:normalize=0",
                "-ar", str(SR), "-ac", "1", master_wav,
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
                "-filter_complex", "[1:a]volume=0.62[bg];[0:a][bg]amix=inputs=2:duration=first:normalize=0,asplit=2[awav][amp3]",
                "-map", "[awav]", "-ar", str(SR), "-ac", "1", master_wav,
                "-map", "[amp3]", "-b:a", "192k", preview_mp3,
                "-loglevel", "error",
            ],
            check=True,
        )

    ops_slug = args.ops.replace(",", "_").replace("+", "_")
    dur_rounded = int(round(cursor))
    if mode == "short":
        default_stem = f"short_{ops_slug}_{aspect_info['tag']}_s{actual_seed}"
    else:
        default_stem = f"long_{ops_slug}_{dur_rounded}s_{aspect_info['tag']}_s{actual_seed}"

    file_stem = args.out_name or default_stem
    timeline = {
        "mode": mode,
        "aspect": aspect_info["aspect"],
        "aspectTag": aspect_info["tag"],
        "width": aspect_info["width"],
        "height": aspect_info["height"],
        "lang": lang,
        "opsArg": args.ops,
        "level": args.level,
        "choicesCount": choices_count,
        "visualAidMode": args.visual_aid,
        "readOptions": bool(args.read_options),
        "seed": actual_seed,
        "fileStem": file_stem,
        "duration": round(cursor, 3),
        "problems": used_problems,
        "items": timeline_items,
    }
    os.makedirs(os.path.dirname(os.path.abspath(timeline_path)), exist_ok=True)
    with open(timeline_path, "w", encoding="utf-8") as f:
        json.dump(timeline, f, indent=2, ensure_ascii=False)

    if not args.web_only:
        out_meta_path = args.meta_out or os.path.join(ROOT_DIR, "videos", "math", lang, f"{file_stem}.txt")
        os.makedirs(os.path.dirname(out_meta_path), exist_ok=True)
        with open(out_meta_path, "w", encoding="utf-8") as yf:
            yf.write(
                build_youtube_metadata(
                    mode, aspect_info, lang, args.ops, args.level, choices_count, used_problems, timeline_items, cursor, actual_seed
                )
            )
        print(f"Metadata saved: {out_meta_path}")

    print(
        f"MathQuiz | Mode: {mode} | Aspect: {aspect_info['aspect']} ({aspect_info['width']}x{aspect_info['height']}) | "
        f"Lang: {lang} | Ops: {args.ops} | Level: {args.level} | Choices: {choices_count} | "
        f"Questions: {len(used_problems)} | Duration: {timeline['duration']}s | Seed: {actual_seed}"
    )
    print(f"FILE_STEM={file_stem}")


if __name__ == "__main__":
    main()
