#!/usr/bin/env python3
"""
Automatically detects and extracts matching A/B puzzle panels (Top/Bottom or Left/Right)
from composite Spot-the-Difference images in `spot differense image/`.
Strips headers, footers, sidebars, and borders using fast coarse-to-fine quantile matching
with a clean middle-divider fallback.
"""
import argparse
import hashlib
import json
import os
import re
import numpy as np
from PIL import Image

PROJECT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ROOT_DIR = os.path.dirname(os.path.dirname(PROJECT_DIR))
DEFAULT_SRC_DIR = os.path.join(ROOT_DIR, "spot differense image")
PACKS_DIR = os.path.join(PROJECT_DIR, "assets", "packs")
MANIFEST_PATH = os.path.join(PROJECT_DIR, "data", "packs_manifest.json")

TARGET_W = 990
TARGET_H = 636


def slugify(name: str) -> str:
    stem = os.path.splitext(name)[0]
    s = re.sub(r"[^a-zA-Z0-9]+", "_", stem).strip("_").lower()
    if len(s) < 3:
        s = "puzzle_" + hashlib.md5(name.encode("utf-8")).hexdigest()[:8]
    return s[:48]


def extract_diff_count(filename: str):
    stem = os.path.splitext(filename)[0]
    m = re.search(r"\b(\d{1,2})\s*(?:differences?|diffs?|farq|отлич)", stem, re.I)
    if m:
        n = int(m.group(1))
        if 2 <= n <= 20:
            return n
    m2 = re.search(r"(?:find|spot)\s*(?:the\s*)?(\d{1,2})\b", stem, re.I)
    if m2:
        n = int(m2.group(1))
        if 2 <= n <= 20:
            return n
    return None


def find_vertical_panels(arr: np.ndarray):
    h, w, _ = arr.shape
    step = 4
    small = arr[::step, ::step]
    sh, sw, _ = small.shape
    px0, px1 = int(sw * 0.08), int(sw * 0.65)
    # Candidate strips with real edge/texture content (avoid pure white sky bands)
    row_stds = small[:, px0:px1].std(axis=(1, 2))
    const_strips = []
    for a, b in [(0.18, 0.28), (0.26, 0.36), (0.34, 0.44)]:
        y_a, y_b = int(sh * a), int(sh * b)
        if row_stds[y_a:y_b].mean() > 14:
            const_strips.append((y_a, y_b))
    strips = const_strips or [(int(sh * 0.22), int(sh * 0.38))]

    best_sdy, best_score = None, 1e9
    for sdy in range(int(sh * 0.28), int(sh * 0.62)):
        scores = []
        for py0, py1 in strips:
            if py1 + sdy > sh:
                continue
            d = np.abs(small[py0:py1, px0:px1] - small[py0 + sdy : py1 + sdy, px0:px1]).mean(axis=2)
            scores.append(float(np.percentile(d, 25)))
        if not scores:
            continue
        sc = min(scores)
        if sc < best_score:
            best_score = sc
            best_sdy = sdy

    if best_sdy is None:
        return None

    fpx0, fpx1 = int(w * 0.08), int(w * 0.65)
    fpy0, fpy1 = int(h * 0.22), int(h * 0.38)
    best_dy, best_fscore = best_sdy * step, 1e9
    for dy in range(max(int(h * 0.26), best_sdy * step - 6), min(int(h * 0.64), best_sdy * step + 7)):
        if fpy1 + dy > h:
            continue
        d = np.abs(arr[fpy0:fpy1, fpx0:fpx1] - arr[fpy0 + dy : fpy1 + dy, fpx0:fpx1]).mean(axis=2)
        sc = float(np.percentile(d, 25))
        if sc < best_fscore:
            best_fscore = sc
            best_dy = dy

    if best_fscore > 34.0:
        return None

    valid_h = h - best_dy
    diff_map = np.abs(arr[:valid_h, :] - arr[best_dy : best_dy + valid_h, :]).mean(axis=2)
    row_q20 = np.percentile(diff_map[:, fpx0:fpx1], 20, axis=1)
    row_match = row_q20 < 15.0

    # Bridge short gaps <= 30px inside panel
    bridged = row_match.copy()
    i = 0
    while i < len(bridged):
        if bridged[i]:
            j = i + 1
            while j < len(bridged) and not bridged[j]:
                j += 1
            if j < len(bridged) and (j - i) <= 30:
                bridged[i:j] = True
            i = j
        else:
            i += 1

    best_run = (0, 0)
    cur_start = None
    for y, ok in enumerate(bridged):
        if ok and cur_start is None:
            cur_start = y
        elif not ok and cur_start is not None:
            if (y - cur_start) > (best_run[1] - best_run[0]):
                best_run = (cur_start, y)
            cur_start = None
    if cur_start is not None and (len(bridged) - cur_start) > (best_run[1] - best_run[0]):
        best_run = (cur_start, len(bridged))

    y0, y1 = best_run
    # Never let Top Panel extend into Bottom Panel
    y1 = min(y1, y0 + best_dy - 4)
    if (y1 - y0) < int(h * 0.22):
        return None

    # Exclude rows with mostly solid/white border background or header text badges
    col_q25 = np.percentile(diff_map[y0:y1, :], 25, axis=0)
    col_q75 = np.percentile(diff_map[y0:y1, :], 75, axis=0)
    xs = np.where((col_q25 < 15.0) & (col_q75 < 42.0))[0]
    if len(xs) < int(w * 0.35):
        return None
    x0, x1 = int(xs[0]), int(xs[-1]) + 1

    pa = arr[y0:y1, x0:x1]
    pb = arr[y0 + best_dy : y1 + best_dy, x0:x1]
    vy = np.where(np.maximum(pa.std(axis=(1, 2)), pb.std(axis=(1, 2))) > 12)[0]
    vx = np.where(np.maximum(pa.std(axis=(0, 2)), pb.std(axis=(0, 2))) > 12)[0]
    if len(vy) > 40 and len(vx) > 40:
        ty0, ty1 = y0 + int(vy[0]) + 4, y0 + int(vy[-1]) - 3
        tx0, tx1 = x0 + int(vx[0]) + 4, x0 + int(vx[-1]) - 3
        if (ty1 - ty0) > 100 and (tx1 - tx0) > 100:
            y0, y1, x0, x1 = ty0, ty1, tx0, tx1

    return {
        "layout": "vertical",
        "score": best_fscore,
        "boxA": (x0, y0, x1, y1),
        "boxB": (x0, y0 + best_dy, x1, y1 + best_dy),
    }


def find_horizontal_panels(arr: np.ndarray):
    h, w, _ = arr.shape
    step = 4
    small = arr[::step, ::step]
    sh, sw, _ = small.shape
    py0, py1 = int(sh * 0.35), int(sh * 0.72)
    strips = [(int(sw * 0.10), int(sw * 0.25)), (int(sw * 0.20), int(sw * 0.38))]

    best_sdx, best_score = None, 1e9
    for sdx in range(int(sw * 0.30), int(sw * 0.62)):
        scores = []
        for px0, px1 in strips:
            if px1 + sdx > sw:
                continue
            d = np.abs(small[py0:py1, px0:px1] - small[py0:py1, px0 + sdx : px1 + sdx]).mean(axis=2)
            scores.append(float(np.percentile(d, 35)))
        if not scores:
            continue
        sc = min(scores)
        if sc < best_score:
            best_score = sc
            best_sdx = sdx

    if best_sdx is None or best_score > 22.0:
        return None

    best_dx = best_sdx * step
    fpy0, fpy1 = int(h * 0.35), int(h * 0.72)
    valid_w = w - best_dx
    diff_map = np.abs(arr[:, :valid_w] - arr[:, best_dx : best_dx + valid_w]).mean(axis=2)
    col_q35 = np.percentile(diff_map[fpy0:fpy1, :], 35, axis=0)
    xs = np.where(col_q35 < 20.0)[0]
    if len(xs) < int(w * 0.25):
        return None
    x0, x1 = int(xs[0]), int(xs[-1]) + 1

    row_q20 = np.percentile(diff_map[:, x0:x1], 20, axis=1)
    # Require real colored picture content (filters out NAME:/DATE: white worksheet header)
    row_sat = np.maximum(
        arr[:, x0:x1].max(axis=2) - arr[:, x0:x1].min(axis=2),
        arr[:, x0 + best_dx : x1 + best_dx].max(axis=2) - arr[:, x0 + best_dx : x1 + best_dx].min(axis=2),
    ).mean(axis=1)
    ys = np.where((row_q20 < 14.0) & (row_sat > 22.0))[0]
    if len(ys) < int(h * 0.25):
        return None
    # Largest contiguous vertical block (bridging <= 12px gaps)
    best_run = (0, 0)
    cur_s = ys[0]
    for k in range(1, len(ys)):
        if ys[k] - ys[k - 1] > 18:
            if ys[k - 1] - cur_s > best_run[1] - best_run[0]:
                best_run = (int(cur_s), int(ys[k - 1]) + 1)
            cur_s = ys[k]
    if ys[-1] - cur_s > best_run[1] - best_run[0]:
        best_run = (int(cur_s), int(ys[-1]) + 1)
    y0, y1 = best_run

    pa = arr[y0:y1, x0:x1]
    pb = arr[y0:y1, x0 + best_dx : x1 + best_dx]
    vy = np.where(np.maximum(pa.std(axis=(1, 2)), pb.std(axis=(1, 2))) > 10)[0]
    vx = np.where(np.maximum(pa.std(axis=(0, 2)), pb.std(axis=(0, 2))) > 10)[0]
    if len(vy) > 40 and len(vx) > 40:
        y0, y1 = y0 + int(vy[0]) + 3, y0 + int(vy[-1]) - 2
        x0, x1 = x0 + int(vx[0]) + 3, x0 + int(vx[-1]) - 2

    return {
        "layout": "horizontal",
        "score": best_score,
        "boxA": (x0, y0, x1, y1),
        "boxB": (x0 + best_dx, y0, x1 + best_dx, y1),
    }


def find_midgap_fallback(arr: np.ndarray):
    """Fallback for vertical images with slight horizontal shift or large center edits."""
    h, w, _ = arr.shape
    row_std = arr.std(axis=(1, 2))
    mid_s, mid_e = int(h * 0.42), int(h * 0.62)
    flat_mid = np.where(row_std[mid_s:mid_e] < 20)[0] + mid_s
    if not len(flat_mid):
        return None
    gap_y0, gap_y1 = int(flat_mid[0]), int(flat_mid[-1]) + 1

    # Header gap in top 4%..22%
    top_s, top_e = int(h * 0.04), int(h * 0.22)
    flat_top = np.where(row_std[top_s:top_e] < 20)[0] + top_s
    if len(flat_top):
        y0 = int(flat_top[-1]) + 4
    else:
        y0 = max(int(h * 0.085), gap_y0 - (h - gap_y1) + 4)

    panel_h = min(gap_y0 - y0, h - gap_y1)
    if panel_h < int(h * 0.25):
        return None
    a_y0 = gap_y0 - panel_h
    b_y1 = gap_y1 + panel_h

    return {
        "layout": "vertical_gap",
        "score": 99.0,
        "boxA": (0, a_y0, w, gap_y0),
        "boxB": (0, gap_y1, w, b_y1),
    }


def fit_panel_to_canvas(crop: Image.Image, target_w=TARGET_W, target_h=TARGET_H) -> Image.Image:
    w, h = crop.size
    ratio = w / h
    target_ratio = target_w / target_h
    if abs(ratio - target_ratio) / target_ratio <= 0.22:
        scale = max(target_w / w, target_h / h)
        nw, nh = int(round(w * scale)), int(round(h * scale))
        resized = crop.resize((nw, nh), Image.Resampling.LANCZOS)
        left = (nw - target_w) // 2
        top = (nh - target_h) // 2
        return resized.crop((left, top, left + target_w, top + target_h))
    scale = min(target_w / w, target_h / h)
    nw, nh = int(round(w * scale)), int(round(h * scale))
    resized = crop.resize((nw, nh), Image.Resampling.LANCZOS)
    canvas = Image.new("RGB", (target_w, target_h), (15, 23, 42))
    canvas.paste(resized, ((target_w - nw) // 2, (target_h - nh) // 2))
    return canvas


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--src-dir", default=DEFAULT_SRC_DIR)
    parser.add_argument("--incremental", action="store_true")
    args = parser.parse_args()

    if not os.path.isdir(args.src_dir):
        raise SystemExit(f"Source directory not found: {args.src_dir}")

    exts = (".jpg", ".jpeg", ".png", ".webp")
    files = sorted(f for f in os.listdir(args.src_dir) if f.lower().endswith(exts))
    os.makedirs(PACKS_DIR, exist_ok=True)

    existing = {}
    if args.incremental and os.path.exists(MANIFEST_PATH):
        try:
            old = json.load(open(MANIFEST_PATH, encoding="utf-8"))
            for item in old.get("packs", []):
                existing[item["sourceFile"]] = item
        except Exception:
            pass

    packs = []
    skipped = []
    used_ids = set()

    for fname in files:
        if args.incremental and fname in existing:
            item = existing[fname]
            if os.path.exists(item["frameA"]) and os.path.exists(item["frameB"]):
                used_ids.add(item["id"])
                packs.append(item)
                continue

        src_path = os.path.join(args.src_dir, fname)
        im = Image.open(src_path).convert("RGB")
        arr = np.array(im, dtype=np.int16)

        res = find_vertical_panels(arr)
        if res is None:
            res = find_horizontal_panels(arr)
        if res is None:
            res = find_midgap_fallback(arr)

        if res is None:
            skipped.append((fname, "could_not_detect_panels"))
            continue

        base_id = slugify(fname)
        pid = base_id
        n = 2
        while pid in used_ids:
            pid = f"{base_id}_{n}"
            n += 1
        used_ids.add(pid)

        crop_a = im.crop(res["boxA"])
        crop_b = im.crop(res["boxB"])

        out_a_img = fit_panel_to_canvas(crop_a)
        out_b_img = fit_panel_to_canvas(crop_b)

        pack_dir = os.path.join(PACKS_DIR, pid)
        os.makedirs(pack_dir, exist_ok=True)
        frame_a = os.path.join(pack_dir, "frame_a.png")
        frame_b = os.path.join(pack_dir, "frame_b.png")
        out_a_img.save(frame_a, "PNG")
        out_b_img.save(frame_b, "PNG")

        diff_count = extract_diff_count(fname)
        packs.append(
            {
                "index": len(packs) + 1,
                "id": pid,
                "sourceFile": fname,
                "layout": res["layout"],
                "diffCount": diff_count,
                "cropSize": list(crop_a.size),
                "frameA": frame_a,
                "frameB": frame_b,
            }
        )

    for i, item in enumerate(packs, 1):
        item["index"] = i

    os.makedirs(os.path.dirname(MANIFEST_PATH), exist_ok=True)
    with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
        json.dump({"total": len(packs), "skipped": skipped, "packs": packs}, f, ensure_ascii=False, indent=2)

    print(f"Imported {len(packs)}/{len(files)} puzzle packs -> {MANIFEST_PATH}")
    if skipped:
        print("Skipped:", skipped)


if __name__ == "__main__":
    main()
