#!/usr/bin/env python3
"""
Procedural Stereo Audio Synthesizer & Metadata Builder for Spot-the-Difference (15s Shorts).
Generates warm ambient marimba/Rhodes backing + countdown ticks (faster in last 3s),
timeline.json, and YouTube .txt metadata (with answers saved ONLY in .txt, never in video).
"""
import argparse
import json
import os
import subprocess
import sys
import wave

import numpy as np

PROJECT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ROOT_DIR = os.path.dirname(os.path.dirname(PROJECT_DIR))
SR = 44100


def midi_to_hz(midi):
    return 440.0 * (2.0 ** ((midi - 69.0) / 12.0))


def synth_rhodes_note(freq, dur, vel=0.45):
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float64) / SR
    attack = 1.0 - np.exp(-t * 140.0)
    body = (
        1.00 * np.sin(2.0 * np.pi * freq * t) * np.exp(-t * 1.25)
        + 0.26 * np.sin(2.0 * np.pi * (freq * 2.0) * t) * np.exp(-t * 2.4)
        + 0.08 * np.sin(2.0 * np.pi * (freq * 3.0) * t) * np.exp(-t * 4.5)
    )
    detune = 0.05 * np.sin(2.0 * np.pi * (freq * 1.0022) * t) * np.exp(-t * 1.5)
    env_tail = np.minimum(1.0, np.maximum(0.0, (dur - t) / 0.12))
    return np.stack(
        [vel * attack * env_tail * (body + detune), vel * attack * env_tail * (body - detune * 0.7)],
        axis=1,
    )


def synth_marimba_pluck(freq, dur, vel=0.32, pan=0.0):
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float64) / SR
    attack = 1.0 - np.exp(-t * 260.0)
    tone = (
        1.0 * np.sin(2.0 * np.pi * freq * t) * np.exp(-t * 5.2)
        + 0.30 * np.sin(2.0 * np.pi * (freq * 4.0) * t) * np.exp(-t * 16.0)
    )
    env_tail = np.minimum(1.0, np.maximum(0.0, (dur - t) / 0.05))
    sig = vel * attack * env_tail * tone
    g_l = np.sqrt(0.5 * (1.0 - pan))
    g_r = np.sqrt(0.5 * (1.0 + pan))
    return np.stack([sig * g_l, sig * g_r], axis=1)


def synth_tick(urgent=False):
    dur = 0.065
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float64) / SR
    f1 = 1480.0 if urgent else 1080.0
    f2 = 2240.0 if urgent else 1620.0
    click = (
        0.75 * np.sin(2.0 * np.pi * f1 * t) * np.exp(-t * 95.0)
        + 0.35 * np.sin(2.0 * np.pi * f2 * t) * np.exp(-t * 150.0)
    )
    amp = 0.28 if urgent else 0.20
    sig = amp * click
    return np.stack([sig, sig], axis=1)


def synth_pop():
    dur = 0.14
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float64) / SR
    f = 420.0 + 480.0 * (1.0 - np.exp(-t * 35.0))
    sig = 0.26 * np.sin(2.0 * np.pi * f * t) * np.exp(-t * 24.0)
    return np.stack([sig, sig], axis=1)


def synth_end_bell():
    dur = 0.65
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float64) / SR
    sig = (
        0.22 * np.sin(2.0 * np.pi * 880.0 * t) * np.exp(-t * 6.5)
        + 0.14 * np.sin(2.0 * np.pi * 1318.5 * t) * np.exp(-t * 8.0)
    )
    return np.stack([sig, sig], axis=1)


def mix_at(buf, clip, start_s):
    idx = int(round(start_s * SR))
    if idx < 0 or idx >= buf.shape[0]:
        return
    end = min(buf.shape[0], idx + clip.shape[0])
    buf[idx:end] += clip[: end - idx]


def add_reverb(stereo, mix=0.22):
    out = stereo.copy()
    wet = np.zeros_like(stereo)
    n = stereo.shape[0]
    for d_s, g in [(0.025, 0.34), (0.047, 0.24), (0.079, 0.16), (0.118, 0.10)]:
        d = int(d_s * SR)
        if d < n:
            wet[d:, 0] += stereo[:-d, 0] * g
            wet[d:, 1] += stereo[:-d, 1] * g
    return out * (1.0 - mix * 0.35) + wet * mix


def build_audio_wav(duration, out_wav, seed=42):
    rng = np.random.default_rng(seed)
    n = int(round(duration * SR))
    buf = np.zeros((n, 2), dtype=np.float64)

    chords = [
        [57, 64, 67, 71, 72],  # Am9
        [53, 60, 64, 69, 72],  # Fmaj7
        [50, 57, 60, 64, 69],  # Dm9
        [52, 59, 64, 67, 71],  # Em7
    ]
    bar_s = 2.0
    t_cur = 0.0
    bar_idx = 0
    while t_cur < duration - 0.1:
        notes = chords[bar_idx % len(chords)]
        for j, m in enumerate(notes):
            mix_at(buf, synth_rhodes_note(midi_to_hz(m), min(2.2, duration - t_cur), vel=0.14), t_cur + j * 0.03)
        for step in range(4):
            st = t_cur + step * 0.5
            if st < duration - 0.2:
                note = notes[(step + bar_idx) % len(notes)] + 12
                pan = float(rng.uniform(-0.28, 0.28))
                mix_at(buf, synth_marimba_pluck(midi_to_hz(note), 0.38, vel=0.13, pan=pan), st)
        t_cur += bar_s
        bar_idx += 1

    mix_at(buf, synth_pop(), 0.12)

    for sec in range(1, 12):
        mix_at(buf, synth_tick(urgent=False), float(sec))
    t_urg = 11.5
    while t_urg <= 14.01:
        mix_at(buf, synth_tick(urgent=True), t_urg)
        t_urg += 0.5

    mix_at(buf, synth_end_bell(), min(14.2, duration - 0.6))

    buf = add_reverb(buf, mix=0.22)
    peak = float(np.max(np.abs(buf))) or 1.0
    if peak > 0.88:
        buf *= 0.88 / peak

    pcm = np.clip(buf * 32767.0, -32767, 32767).astype(np.int16)
    os.makedirs(os.path.dirname(out_wav), exist_ok=True)
    with wave.open(out_wav, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def write_youtube_txt(meta_path, timeline, diffs):
    lang = timeline["lang"]
    scene_title = timeline.get("sceneTitle", {})
    s_name = scene_title.get(lang, scene_title.get("en", ""))
    diff_count = timeline.get("diffCount")
    count_uz = f"{diff_count} ta farqni" if diff_count else "barcha farqlarni"
    count_en = f"All {diff_count} Differences" if diff_count else "All Differences"
    suffix = f" ({s_name})" if s_name else ""

    if lang == "uz":
        title = f"15 soniyada {count_uz} topa olasizmi? 👀🔥{suffix} #shorts #love"
        if len(title) > 100:
            title = f"15 soniyada {count_uz} topa olasizmi? 👀🔥 #shorts #love"
        desc = (
            f"15 soniya ichida ikkita rasm orasidagi {count_uz} topa olasizmi? 👀\n"
            "Javoblar videoda ko'rsatilmaydi — nechtasini topganingizni izohda yozib qoldiring! 👇\n\n"
            "🎯 Ko'z o'tkirligi, diqqat va kuzatuvchanlikni sinovdan o'tkazing.\n"
            "🔔 Har kuni yangi mantiqiy o'yinlar va boshqotirmalar uchun layk bosing va obuna bo'ling!\n\n"
            "#girl #love #kids #farqniTop #diqqatSinovi #boshqotirma #kozSinovi #shorts"
        )
        tags = (
            "farqni top, 5 ta farq, barcha farqlarni top, diqqat sinovi, ko'z sinovi, "
            "boshqotirma, mantiqiy test, bolalar uchun o'yin, kuzatuvchanlik testi, "
            "15 soniya challenge, spot the difference, find the difference, visual puzzle, "
            "brain teaser, eye test, iq test, love, girl, kids, shorts"
        )
    else:
        title = f"Can You Spot {count_en} in 15 Seconds? 👀🔥{suffix} #shorts #love"
        if len(title) > 100:
            title = f"Can You Spot {count_en} in 15 Seconds? 👀🔥 #shorts #love"
        desc = (
            f"Can your eyes find {count_en.lower()} between these two pictures in just 15 seconds? 👀\n"
            "Answers are NOT shown in the video — comment how many you spotted! 👇\n\n"
            "🎯 Challenge your brain, focus, and observation skills!\n"
            "🔔 Like and subscribe for daily spot-the-difference games and visual puzzles!\n\n"
            "#girl #love #kids #spotTheDifference #findTheDifference #eyeTest #visualPuzzle #shorts"
        )
        tags = (
            "spot the difference, find the difference, 5 differences, 15 second challenge, "
            "eye test, visual puzzle, brain teaser, observation test, hidden differences, "
            "puzzle game, kids puzzle, mind game, attention test, iq test, shorts puzzle, "
            "find the differences for kids, visual challenge, love, girl, kids"
        )

    if len(tags) > 500:
        tags = tags[:497].rsplit(",", 1)[0].strip()

    body = (
        f"=== TITLE ===\n{title}\n\n"
        f"=== DESCRIPTION ===\n{desc}\n\n"
        f"=== TAGS ===\n{tags}\n"
    )
    if diffs:
        diff_lines = "\n".join(f"  {i+1}. {d}" for i, d in enumerate(diffs))
        body += f"\n--- [MUALLIF / PINNED COMMENT UCHUN — {len(diffs)} TA FARQ] ---\n{diff_lines}\n"
    os.makedirs(os.path.dirname(meta_path), exist_ok=True)
    with open(meta_path, "w", encoding="utf-8") as f:
        f.write(body)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--scene", required=True)
    parser.add_argument("--lang", default="uz")
    parser.add_argument("--duration", type=float, default=15.0)
    parser.add_argument("--seed", type=int, default=101)
    parser.add_argument("--meta-json", required=True)
    parser.add_argument("--out-stem", required=True)
    parser.add_argument("--out-subdir", default="spot")
    parser.add_argument("--web-only", action="store_true")
    parser.add_argument("--timeline-out", default="")
    parser.add_argument("--mp3-out", default="")
    args = parser.parse_args()

    with open(args.meta_json, "r", encoding="utf-8") as f:
        meta = json.load(f)

    out_wav = os.path.join(PROJECT_DIR, "out", "audio.wav")
    if args.web_only and args.mp3_out:
        tmp_wav = args.mp3_out.replace(".mp3", ".wav")
        build_audio_wav(args.duration, tmp_wav, seed=args.seed)
        subprocess.run(
            ["ffmpeg", "-y", "-i", tmp_wav, "-codec:a", "libmp3lame", "-b:a", "192k", args.mp3_out],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        if os.path.exists(tmp_wav):
            os.remove(tmp_wav)
    else:
        build_audio_wav(args.duration, out_wav, seed=args.seed)

    diffs = meta.get("diffsUz" if args.lang == "uz" else "diffsEn", [])
    timeline = {
        "project": "spot-difference",
        "scene": args.scene,
        "sceneTitle": meta.get("sceneTitle", {}),
        "lang": args.lang,
        "duration": args.duration,
        "width": 1080,
        "height": 1920,
        "fps": 30,
        "seed": args.seed,
        "diffCount": meta.get("diffCount", 5 if diffs else None),
        "sourcePack": bool(meta.get("sourcePack", False)),
        "fileStem": args.out_stem,
        "frameA": meta["frameA"],
        "frameB": meta["frameB"],
        "diffs": diffs,
        "showAnswers": False,
    }

    tl_path = args.timeline_out or os.path.join(PROJECT_DIR, "assets", "timeline.json")
    os.makedirs(os.path.dirname(tl_path), exist_ok=True)
    with open(tl_path, "w", encoding="utf-8") as f:
        json.dump(timeline, f, ensure_ascii=False, indent=2)

    if not args.web_only:
        txt_path = os.path.join(ROOT_DIR, "videos", args.out_subdir, args.lang, f"{args.out_stem}.txt")
        write_youtube_txt(txt_path, timeline, diffs)
        print(f"Audio & timeline built: {out_wav} | {txt_path}")


if __name__ == "__main__":
    main()
