#!/usr/bin/env python3
"""
Procedural Stereo Audio Synthesizer & Timeline Builder for Realistic 3D Odd-One-Out.
Synthesizes warm felt-piano/Rhodes chords, delicate kalimba plucks, soft tactile
wooden ticks, stereo room reverb, and a clean harmonic reveal chime using NumPy + FFmpeg.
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


def add_stereo_reverb(stereo, sr=SR, mix=0.26):
    """Lightweight multi-tap Schroeder-style stereo room tail."""
    out = stereo.copy()
    taps_l = [(0.023, 0.38), (0.041, 0.28), (0.067, 0.21), (0.103, 0.14), (0.149, 0.09)]
    taps_r = [(0.029, 0.36), (0.047, 0.27), (0.073, 0.20), (0.113, 0.13), (0.163, 0.08)]
    wet = np.zeros_like(stereo)
    n = stereo.shape[0]
    for delay_s, gain in taps_l:
        d = int(delay_s * sr)
        if d < n:
            wet[d:, 0] += stereo[:-d, 0] * gain + stereo[:-d, 1] * (gain * 0.25)
    for delay_s, gain in taps_r:
        d = int(delay_s * sr)
        if d < n:
            wet[d:, 1] += stereo[:-d, 1] * gain + stereo[:-d, 0] * (gain * 0.25)

    # Vectorized one-pole lowpass on wet signal for warm studio room tone (fast at 30s-300s+)
    alpha = 0.22
    kernel_len = 48
    k = np.arange(kernel_len, dtype=np.float64)
    kernel = alpha * ((1.0 - alpha) ** k)
    kernel /= kernel.sum()
    for ch in range(2):
        wet[:, ch] = np.convolve(wet[:, ch], kernel, mode="full")[:n]
    out = out * (1.0 - mix * 0.4) + wet * mix
    return out


def synth_rhodes_note(freq, dur, sr=SR, vel=0.5):
    n = int(dur * sr)
    t = np.arange(n, dtype=np.float64) / sr
    attack = 1.0 - np.exp(-t * 140.0)
    # Warm electric piano / felt tone: strong fundamental + gentle 2nd & subtle bell tine transient
    body = (
        1.00 * np.sin(2.0 * np.pi * freq * t) * np.exp(-t * 1.15)
        + 0.28 * np.sin(2.0 * np.pi * (freq * 2.0) * t) * np.exp(-t * 2.2)
        + 0.08 * np.sin(2.0 * np.pi * (freq * 3.0) * t) * np.exp(-t * 4.5)
        + 0.12 * np.sin(2.0 * np.pi * (freq * 7.0) * t) * np.exp(-t * 26.0)
    )
    # Soft stereo chorus shimmer
    detune = 0.06 * np.sin(2.0 * np.pi * (freq * 1.0025) * t) * np.exp(-t * 1.4)
    env_tail = np.minimum(1.0, np.maximum(0.0, (dur - t) / 0.12))
    mono_l = vel * attack * env_tail * (body + detune)
    mono_r = vel * attack * env_tail * (body - detune * 0.7)
    return np.stack([mono_l, mono_r], axis=1)


def synth_kalimba_note(freq, dur, sr=SR, vel=0.4, pan=0.0):
    n = int(dur * sr)
    t = np.arange(n, dtype=np.float64) / sr
    attack = 1.0 - np.exp(-t * 220.0)
    tone = (
        1.00 * np.sin(2.0 * np.pi * freq * t) * np.exp(-t * 4.2)
        + 0.34 * np.sin(2.0 * np.pi * (freq * 2.0) * t) * np.exp(-t * 8.5)
        + 0.09 * np.sin(2.0 * np.pi * (freq * 3.98) * t) * np.exp(-t * 22.0)
    )
    tail = np.minimum(1.0, np.maximum(0.0, (dur - t) / 0.05))
    sig = vel * attack * tail * tone
    angle = (pan + 1.0) * 0.25 * np.pi
    return np.stack([sig * np.cos(angle), sig * np.sin(angle)], axis=1)


def synth_wood_tick(sr=SR, vel=0.14, freq=920.0, pan=0.0):
    dur = 0.06
    n = int(dur * sr)
    t = np.arange(n, dtype=np.float64) / sr
    # Soft muted woodblock pulse
    f_sweep = freq * (1.0 + 0.18 * np.exp(-t * 180.0))
    sig = vel * np.exp(-t * 85.0) * (
        0.75 * np.sin(2.0 * np.pi * f_sweep * t)
        + 0.25 * np.sin(2.0 * np.pi * (freq * 1.52) * t) * np.exp(-t * 140.0)
    )
    angle = (pan + 1.0) * 0.25 * np.pi
    return np.stack([sig * np.cos(angle), sig * np.sin(angle)], axis=1)


def place_stereo(buf, seg, start_sec, sr=SR):
    i0 = int(round(start_sec * sr))
    if i0 >= buf.shape[0] or i0 + seg.shape[0] <= 0:
        return
    src_start = max(0, -i0)
    dst_start = max(0, i0)
    length = min(seg.shape[0] - src_start, buf.shape[0] - dst_start)
    if length > 0:
        buf[dst_start : dst_start + length] += seg[src_start : src_start + length]


def build_soundtrack(duration, search_start, reveal_start, loop_end, out_wav, seed=42):
    rng = np.random.default_rng(seed)
    n_samples = int(round(duration * SR))
    mix = np.zeros((n_samples, 2), dtype=np.float64)

    # 4-chord warm progression (Fmaj9 -> Em7 -> Dm9 -> Cmaj9), looping cleanly at 4 bars per 15s (or 4 equal bars under 15s)
    # so 12s, 15s, 30s, 45s, 60s, 90s, 120s, 180s+ tracks keep balanced musical phrasing.
    chords = [
        [53, 60, 64, 67, 72],  # Fmaj9
        [52, 59, 62, 67, 71],  # Em7
        [50, 57, 60, 64, 69],  # Dm9
        [48, 55, 59, 62, 67],  # Cmaj9
    ]
    bar_dur = 3.75 if duration >= 15.0 else duration / 4.0
    total_bars = int(np.ceil(duration / bar_dur))
    for b_idx in range(total_bars):
        t0 = b_idx * bar_dur
        if t0 >= duration - 0.15:
            break
        chord = chords[b_idx % len(chords)]
        # Subtle voicing octave lift on alternating 4-bar phrases for long-form variety
        phrase_idx = b_idx // len(chords)
        oct_shift = 12 if (phrase_idx % 4 == 2) else 0
        for n_idx, midi in enumerate(chord):
            strum = n_idx * 0.032
            if t0 + strum >= duration - 0.08:
                continue
            vel = 0.12 if n_idx == 0 else 0.082
            note_midi = midi + (oct_shift if n_idx >= 3 else 0)
            note = synth_rhodes_note(midi_to_hz(note_midi), min(bar_dur + 0.45, duration - t0 - strum), vel=vel)
            place_stereo(mix, note, t0 + strum)

    # Gentle kalimba arpeggio melody across steady 1/6-bar steps (loops seamlessly across long durations)
    step_dur = bar_dur / 6.0
    total_steps = int(duration / step_dur)
    arp_patterns = [
        [1, 2, 4, 3, 2, 4],
        [0, 2, 3, 4, 2, 1],
    ]
    for s in range(total_steps):
        t_step = s * step_dur
        if t_step >= duration - 0.15:
            break
        if t_step >= reveal_start - 0.15 and t_step < reveal_start + 0.35:
            continue
        bar_i = s // 6
        phrase_i = bar_i // len(chords)
        chord = chords[bar_i % len(chords)]
        pattern = arp_patterns[phrase_i % len(arp_patterns)]
        note_midi = chord[pattern[s % len(pattern)]] + 12
        pan = -0.35 if (s % 2 == 0) else 0.35
        vel = 0.095 if (s % 3 == 0) else 0.068
        pluck = synth_kalimba_note(midi_to_hz(note_midi), min(0.85, duration - t_step), vel=vel, pan=pan)
        place_stereo(mix, pluck, t_step)

    # Subtle tactile settle taps during 0.00s - 0.55s
    for k in range(6):
        t_tap = 0.04 + k * 0.075
        tap = synth_wood_tick(vel=0.055, freq=740.0 + k * 65.0, pan=(k - 2.5) * 0.18)
        place_stereo(mix, tap, t_tap)

    # Soft, understated pulse ticks during search phase:
    # calm wider pulse on long videos (>20s), then gentle 0.70s ticks in final countdown window
    t_tick = max(search_start + 0.35, 1.0)
    tick_idx = 0
    while t_tick < reveal_start - 0.25:
        dist_to_rev = reveal_start - t_tick
        in_countdown = duration <= 20.0 or dist_to_rev <= 4.5
        tick_interval = 0.70 if in_countdown else 1.25
        freq = 1040.0 if (tick_idx % 2 == 0) else 880.0
        pan = -0.12 if (tick_idx % 2 == 0) else 0.12
        vel = 0.092 if dist_to_rev <= 2.2 else (0.065 if in_countdown else 0.046)
        tick = synth_wood_tick(vel=vel, freq=freq, pan=pan)
        place_stereo(mix, tick, t_tick)
        t_tick += tick_interval
        tick_idx += 1

    # Crystal harmonic reveal chime at reveal_start
    reveal_notes = [72, 76, 79, 83, 88]  # C5, E5, G5, B5, E6
    for idx, m in enumerate(reveal_notes):
        chime = synth_kalimba_note(
            midi_to_hz(m),
            min(2.1, duration - reveal_start - idx * 0.045),
            vel=0.14 if idx < 3 else 0.11,
            pan=(idx - 2) * 0.18,
        )
        place_stereo(mix, chime, reveal_start + idx * 0.045)

    # Subtle warm room reverb
    mix = add_stereo_reverb(mix, sr=SR, mix=0.28)

    # Smooth fade-in (0.04s) and fade-out (0.18s) at clip edges for click-free loop
    fade_in = int(0.04 * SR)
    fade_out = int(0.18 * SR)
    mix[:fade_in] *= np.linspace(0.0, 1.0, fade_in)[:, None]
    mix[-fade_out:] *= np.linspace(1.0, 0.0, fade_out)[:, None]

    # Soft limiter / target peak -1.5 dBFS
    peak = np.max(np.abs(mix))
    if peak > 1e-6:
        target = 0.78
        mix = np.tanh(mix / peak * 1.25) * (target / np.tanh(1.25))

    pcm = np.clip(mix * 32767.0, -32767, 32767).astype("<i2")
    os.makedirs(os.path.dirname(out_wav), exist_ok=True)
    with wave.open(out_wav, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


CATALOG_PATH = os.path.join(PROJECT_DIR, "data", "catalog.json")
QUEUE_PATH = os.path.join(PROJECT_DIR, "assets", "queue_state.json")


def load_catalog():
    with open(CATALOG_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


def load_queue_state(queue_path=QUEUE_PATH):
    if os.path.exists(queue_path):
        with open(queue_path, "r", encoding="utf-8") as f:
            state = json.load(f)
    else:
        state = {}
    for lang in ("uz", "en"):
        if lang not in state or not isinstance(state[lang], dict):
            state[lang] = {}
        st = state[lang]
        st.setdefault("nextIndex", 0)
        st.setdefault("cycle", 1)
        st.setdefault("totalRendered", 0)
        st.setdefault("completedInCycle", [])
        st.setdefault("lastCompleted", None)
    return state


def save_queue_state(state, queue_path=QUEUE_PATH):
    os.makedirs(os.path.dirname(queue_path), exist_ok=True)
    tmp_path = f"{queue_path}.tmp.{os.getpid()}"
    with open(tmp_path, "w", encoding="utf-8") as f:
        json.dump(state, f, indent=2, ensure_ascii=False)
    os.replace(tmp_path, queue_path)


def resolve_queued_item(catalog, item_ids, state, lang, explicit_diff="auto", explicit_seed=None):
    st = state[lang]
    total = len(item_ids)
    idx = int(st.get("nextIndex", 0))
    cycle = max(1, int(st.get("cycle", 1)))
    if idx < 0 or idx >= total:
        idx = 0
        cycle += 1
    item = item_ids[idx]
    item_spec = catalog["items"][item]
    available_diffs = [d["id"] for d in item_spec["diffs"]]
    diff_type = available_diffs[(cycle - 1) % len(available_diffs)] if explicit_diff == "auto" else explicit_diff
    lang_offset = 0 if lang == "uz" else 50000
    seed = explicit_seed if explicit_seed is not None else (10000 + lang_offset + (cycle - 1) * 1000 + idx)
    return idx, cycle, item, diff_type, seed


def commit_queue_entry(catalog, item_ids, timeline, queue_path=QUEUE_PATH):
    """Advance sequential odd-one-out queue after MP4 export succeeds; wraps #100 -> #1."""
    if not timeline.get("queueMode") or not timeline.get("advanceQueue"):
        return None
    state = load_queue_state(queue_path)
    lang = timeline["lang"]
    idx = int(timeline["itemIndex"])
    cycle = max(1, int(timeline.get("cycle", 1)))
    st = state[lang]
    total = len(item_ids)
    if idx != int(st.get("nextIndex", 0)) or cycle != max(1, int(st.get("cycle", 1))):
        return state

    entry = {
        "num": idx + 1,
        "item": timeline["item"],
        "diffType": timeline["diffType"],
        "cycle": cycle,
        "fileStem": timeline["fileStem"],
    }
    st["totalRendered"] = int(st.get("totalRendered", 0)) + 1
    st["lastCompleted"] = entry

    next_idx = idx + 1
    if next_idx >= total:
        st["nextIndex"] = 0
        st["cycle"] = cycle + 1
        st["completedInCycle"] = []
        msg = (
            f"[queue] Committed #{entry['num']}/{total} {entry['item']} ({entry['diffType']}). "
            f"Cycle {cycle} complete -> auto-reset to #1/{total} {item_ids[0]} (Cycle {st['cycle']})."
        )
    else:
        st["nextIndex"] = next_idx
        if not any(x.get("item") == entry["item"] for x in st["completedInCycle"]):
            st["completedInCycle"].append(entry)
        nxt_item = item_ids[next_idx]
        name_key = "nameEn" if lang == "en" else "nameUz"
        nxt_name = catalog["items"][nxt_item].get(name_key) or nxt_item
        msg = (
            f"[queue] Committed #{entry['num']}/{total} {entry['item']} ({entry['diffType']}). "
            f"Next in '{lang}' (Cycle {cycle}): #{next_idx + 1}/{total} {nxt_item} ({nxt_name})"
        )

    save_queue_state(state, queue_path)
    print(msg)
    return state


def resolve_reveal_label(catalog, item, diff_type, lang, custom_text=None):
    if custom_text is not None:
        return custom_text.strip()
    item_spec = catalog["items"].get(item, {})
    for d in item_spec.get("diffs", []):
        if d["id"] == diff_type:
            return d.get(lang) or d.get("en") or diff_type.replace("_", " ")
    return diff_type.replace("_", " ")


SINGULAR_IRREGULAR = {
    "Scissors": "Scissors",
    "Eyeglasses": "Eyeglasses",
    "Pliers": "Pliers",
    "Dice": "Dice",
    "Computer Mice": "Computer Mouse",
    "Knives": "Knife",
    "Dominoes": "Domino",
}


def singularize_en(plural):
    if plural in SINGULAR_IRREGULAR:
        return SINGULAR_IRREGULAR[plural]
    if plural.endswith("ies") and len(plural) > 3:
        return plural[:-3] + "y"
    if plural.endswith(("sses", "ches", "shes", "xes", "zes")):
        return plural[:-2]
    if plural.endswith("s") and not plural.endswith("ss"):
        return plural[:-1]
    return plural


def write_youtube_metadata(txt_path, item, diff_type, cols, rows, duration, item_spec=None):
    plural = (item_spec or {}).get("nameEn") or item.replace("_", " ").title()
    singular = singularize_en(plural)
    count = cols * rows

    title = f"Spot the Different {singular}! 👀 (3D Visual Test) #shorts #love #kids"
    if len(title.encode("utf-16-le")) // 2 > 100:
        title = f"Spot the Different {singular}! 👀 #shorts #love #kids"

    plural_after_3d = plural[3:] if plural.startswith("3D ") else plural
    obj_tag = singular.lower()
    obj_tag_no3d = obj_tag[3:] if obj_tag.startswith("3d ") else obj_tag

    description = (
        "Can your eyes spot the difference? 👀\n"
        f"Out of {count} realistic 3D {plural_after_3d}, only ONE is slightly different!\n\n"
        "⏱️ How many seconds did it take you? Drop your time (or row & column) in the comments! 👇\n\n"
        "🔔 Subscribe for daily 3D eye tests and calming visual puzzles!\n\n"
        "#love #eyeTest #spotTheDifference #visualPuzzle #shorts #kids"
    )

    tags = (
        f"{obj_tag}, 3d {obj_tag_no3d} puzzle, spot the odd one out, eye test, "
        "spot the difference, visual puzzle, brain teaser, observation test, 3d animation, "
        "satisfying puzzle, find the difference, shorts puzzle, iq test, love, kids"
    )

    pinned_comment = "Be honest: Did you find it BEFORE the reveal, or did you have to watch twice? 👀👇"

    body = (
        f"=== TITLE ===\n{title}\n\n"
        f"=== DESCRIPTION ===\n{description}\n\n"
        f"=== TAGS ===\n{tags}\n\n"
        f"=== PINNED COMMENT ===\n{pinned_comment}\n"
    )
    os.makedirs(os.path.dirname(txt_path), exist_ok=True)
    with open(txt_path, "w", encoding="utf-8") as f:
        f.write(body)


def main():
    catalog = load_catalog()
    item_ids = list(catalog["items"].keys())
    surface_ids = list(catalog["surfaces"].keys())

    parser = argparse.ArgumentParser()
    parser.add_argument("--item", default="caps", choices=["auto", *item_ids])
    parser.add_argument("--diff", default="auto")
    parser.add_argument("--surface", default="auto", choices=["auto", *surface_ids])
    parser.add_argument("--lang", default="uz", choices=["uz", "en"])
    parser.add_argument("--reveal-text", default=None)
    parser.add_argument("--cols", type=int, default=0)
    parser.add_argument("--rows", type=int, default=0)
    parser.add_argument("--duration", type=float, default=15.0)
    parser.add_argument("--seed", type=int, default=None)
    parser.add_argument("--out-stem", default="")
    parser.add_argument("--no-txt", action="store_true")
    parser.add_argument("--static-only", action="store_true")
    parser.add_argument("--list", action="store_true")
    parser.add_argument("--queue", action="store_true", help="Render next item in sequential cyclic queue (strictly 15s)")
    parser.add_argument("--status", action="store_true", help="Show sequential queue progress and exit")
    parser.add_argument("--reset", action="store_true", help="Reset sequential queue for --lang back to #1")
    parser.add_argument("--commit", action="store_true", help="Commit completed timeline item and advance queue")
    args = parser.parse_args()

    if args.list:
        for idx, iid in enumerate(item_ids, 1):
            spec = catalog["items"][iid]
            diffs_str = ", ".join(d["id"] for d in spec["diffs"])
            print(f"{idx:3d}. {iid:16s} ({spec['cols']}x{spec['rows']}, {spec['surface']:10s}): {diffs_str}")
        return

    if args.reset:
        state = load_queue_state()
        state[args.lang] = {
            "nextIndex": 0,
            "cycle": 1,
            "totalRendered": 0,
            "completedInCycle": [],
            "lastCompleted": None,
        }
        save_queue_state(state)
        first_id = item_ids[0]
        first_name = catalog["items"][first_id].get("nameEn" if args.lang == "en" else "nameUz") or first_id
        print(f"Odd3D queue reset for '{args.lang}' -> next: #1/{len(item_ids)} {first_id} ({first_name})")
        return

    if args.status:
        state = load_queue_state()
        st = state[args.lang]
        nxt = int(st.get("nextIndex", 0)) % len(item_ids)
        cycle = max(1, int(st.get("cycle", 1)))
        done_in_cycle = len(st.get("completedInCycle", []))
        total_done = int(st.get("totalRendered", 0))
        nxt_id = item_ids[nxt]
        nxt_name = catalog["items"][nxt_id].get("nameEn" if args.lang == "en" else "nameUz") or nxt_id
        print(
            f"Odd3D queue [{args.lang}] (Cycle {cycle}): {done_in_cycle}/{len(item_ids)} completed | "
            f"Total rendered: {total_done} | Next: #{nxt + 1}/{len(item_ids)} {nxt_id} ({nxt_name})"
        )
        return

    if args.commit:
        tl_path = os.path.join(PROJECT_DIR, "assets", "timeline.json")
        if not os.path.exists(tl_path):
            raise FileNotFoundError("Missing timeline.json for --commit")
        with open(tl_path, "r", encoding="utf-8") as f:
            tl = json.load(f)
        commit_queue_entry(catalog, item_ids, tl)
        return

    if args.queue:
        state = load_queue_state()
        item_idx, cycle, item, diff_type, actual_seed = resolve_queued_item(
            catalog, item_ids, state, args.lang, explicit_diff=args.diff, explicit_seed=args.seed
        )
        item_num = item_idx + 1
        duration = 15.0
        out_subdir = args.lang
        rng = np.random.default_rng(actual_seed)
        item_spec = catalog["items"][item]
        cols = args.cols if args.cols > 0 else int(item_spec["cols"])
        rows = args.rows if args.rows > 0 else int(item_spec["rows"])
        surface_key = item_spec["surface"] if args.surface == "auto" else args.surface
        stem = args.out_stem.strip() or f"{item_num:03d}_{item}_c{cycle:02d}_{diff_type}"
    else:
        actual_seed = args.seed if args.seed is not None else int(np.random.SeedSequence().generate_state(1)[0] % 90000 + 10000)
        rng = np.random.default_rng(actual_seed)

        item = str(rng.choice(item_ids)) if args.item == "auto" else args.item
        item_idx = item_ids.index(item)
        item_num = item_idx + 1
        cycle = 1
        out_subdir = ""
        item_spec = catalog["items"][item]
        cols = args.cols if args.cols > 0 else int(item_spec["cols"])
        rows = args.rows if args.rows > 0 else int(item_spec["rows"])

        available_diffs = [d["id"] for d in item_spec["diffs"]]
        diff_type = str(rng.choice(available_diffs)) if args.diff == "auto" else args.diff
        surface_key = item_spec["surface"] if args.surface == "auto" else args.surface
        duration = max(5.0, args.duration)
        dur_tag = f"_{int(round(duration))}s" if abs(duration - 15.0) > 1e-6 else ""
        stem = args.out_stem.strip() or f"odd3d_{item}_{cols}x{rows}_{diff_type}{dur_tag}_s{actual_seed}"

    surface_track = catalog["surfaces"][surface_key]["track"]
    settle_end = 0.65
    search_start = 0.0
    reveal_start = round(max(2.0, duration - 3.0), 3)
    reveal_hold_end = round(max(reveal_start + 0.5, duration - 0.45), 3)

    # Pick odd index away from outer corners so it feels fair & satisfying
    mid_candidates = [
        r * cols + c
        for r in range(1, max(2, rows - 1))
        for c in range(1, max(2, cols - 1))
    ]
    odd_index = int(rng.choice(mid_candidates)) if mid_candidates else int(rng.integers(0, cols * rows))

    out_wav = os.path.join(PROJECT_DIR, "out", "audio.wav")
    out_mp3 = os.path.join(PROJECT_DIR, "assets", "audio.mp3")
    timeline_path = os.path.join(PROJECT_DIR, "assets", "timeline.json")
    video_txt = os.path.join(ROOT_DIR, "videos", "odd3d", out_subdir, f"{stem}.txt") if out_subdir else os.path.join(ROOT_DIR, "videos", "odd3d", f"{stem}.txt")

    build_soundtrack(duration, search_start, reveal_start, duration, out_wav, seed=actual_seed)
    os.makedirs(os.path.dirname(out_mp3), exist_ok=True)
    subprocess.run(
        ["ffmpeg", "-y", "-i", out_wav, "-ar", "44100", "-ac", "2", "-b:a", "192k", out_mp3, "-loglevel", "error"],
        check=True,
    )

    reveal_label = resolve_reveal_label(catalog, item, diff_type, args.lang, args.reveal_text)

    timeline = {
        "item": item,
        "itemIndex": item_idx,
        "itemNum": item_num,
        "cycle": cycle,
        "queueMode": bool(args.queue),
        "advanceQueue": bool(args.queue),
        "outSubdir": out_subdir,
        "diffType": diff_type,
        "surface": surface_key,
        "surfaceTrack": surface_track,
        "lang": args.lang,
        "revealLabel": reveal_label,
        "staticOnly": bool(args.static_only),
        "cols": cols,
        "rows": rows,
        "oddIndex": odd_index,
        "oddRow": odd_index // cols + 1,
        "oddCol": odd_index % cols + 1,
        "seed": actual_seed,
        "duration": duration,
        "settleEnd": settle_end,
        "revealStart": reveal_start,
        "revealHoldEnd": reveal_hold_end,
        "fileStem": stem,
    }
    with open(timeline_path, "w", encoding="utf-8") as f:
        json.dump(timeline, f, indent=2, ensure_ascii=False)

    if not args.no_txt:
        write_youtube_metadata(video_txt, item, diff_type, cols, rows, duration, item_spec)
    print(json.dumps(timeline, ensure_ascii=False))


if __name__ == "__main__":
    main()
