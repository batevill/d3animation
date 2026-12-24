#!/usr/bin/env python3
"""
Reusable asset importer for Spot-the-Difference 2.5D themes from themes_100.json.
- Resizes/crops raw background image to 990x636 PNG in assets/scenes/<id>.png
- Slices 4x2 prop sprite sheet on pure white background into 8 transparent RGBA PNGs
  in assets/props/<id>/<prop_id>.png
- Optionally renders a slot calibration overlay image if the theme is in catalog.json
"""
import argparse
from collections import deque
import json
import os
import numpy as np
from PIL import Image

PROJECT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
THEMES_PATH = os.path.join(PROJECT_DIR, "data", "themes_100.json")
SCENES_DIR = os.path.join(PROJECT_DIR, "assets", "scenes")
PROPS_DIR = os.path.join(PROJECT_DIR, "assets", "props")


def fit_cover(img: Image.Image, target_w=990, target_h=636) -> Image.Image:
    w, h = img.size
    scale = max(target_w / w, target_h / h)
    nw, nh = int(round(w * scale)), int(round(h * scale))
    resized = img.resize((nw, nh), Image.Resampling.LANCZOS)
    left = (nw - target_w) // 2
    top = (nh - target_h) // 2
    return resized.crop((left, top, left + target_w, top + target_h))


def extract_prop_rgba(cell: Image.Image) -> Image.Image:
    rgba = cell.convert("RGBA")
    arr = np.array(rgba, dtype=np.uint8)
    h, w, _ = arr.shape
    rgb = arr[:, :, :3].astype(np.int16)

    cmax = rgb.max(axis=2)
    cmin = rgb.min(axis=2)
    is_bg_cand = (cmin >= 232) & ((cmax - cmin) <= 22)

    visited = np.zeros((h, w), dtype=bool)
    q = deque()

    for x in range(w):
        if is_bg_cand[0, x]:
            visited[0, x] = True
            q.append((0, x))
        if is_bg_cand[h - 1, x] and not visited[h - 1, x]:
            visited[h - 1, x] = True
            q.append((h - 1, x))
    for y in range(h):
        if is_bg_cand[y, 0] and not visited[y, 0]:
            visited[y, 0] = True
            q.append((y, 0))
        if is_bg_cand[y, w - 1] and not visited[y, w - 1]:
            visited[y, w - 1] = True
            q.append((y, w - 1))

    while q:
        cy, cx = q.popleft()
        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            ny, nx = cy + dy, cx + dx
            if 0 <= ny < h and 0 <= nx < w and not visited[ny, nx] and is_bg_cand[ny, nx]:
                visited[ny, nx] = True
                q.append((ny, nx))

    alpha = np.where(visited, 0, 255).astype(np.uint8)
    pad = np.pad(visited, 1, mode="constant", constant_values=True)
    adj_bg = pad[:-2, 1:-1] | pad[2:, 1:-1] | pad[1:-1, :-2] | pad[1:-1, 2:]
    fringe = (~visited) & adj_bg & (cmin >= 200) & ((cmax - cmin) <= 35)
    alpha = np.where(fringe, 90, alpha)

    arr[:, :, 3] = alpha
    out = Image.fromarray(arr, mode="RGBA")
    bbox = out.getbbox()
    if bbox:
        out = out.crop(bbox)
    return out


def find_theme(theme_id: str):
    data = json.load(open(THEMES_PATH, encoding="utf-8"))
    for cat in data["categories"]:
        for t in cat["themes"]:
            if t["id"] == theme_id:
                return t
    raise SystemExit(f"Theme '{theme_id}' not found in {THEMES_PATH}")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--theme", required=True)
    parser.add_argument("--bg", default="")
    parser.add_argument("--sheet", default="")
    args = parser.parse_args()

    theme = find_theme(args.theme)
    os.makedirs(SCENES_DIR, exist_ok=True)

    if args.bg:
        img = Image.open(args.bg).convert("RGB")
        fitted = fit_cover(img, 990, 636)
        out_bg = os.path.join(SCENES_DIR, f"{args.theme}.png")
        fitted.save(out_bg, "PNG")
        print(f"Saved scene: {out_bg}")

    if args.sheet:
        sheet = Image.open(args.sheet).convert("RGB")
        sw, sh = sheet.size
        cols, rows = 4, 2
        cw, ch = sw / cols, sh / rows
        out_dir = os.path.join(PROPS_DIR, args.theme)
        os.makedirs(out_dir, exist_ok=True)
        names = [p["id"] for p in theme["props"]]
        for idx, name in enumerate(names):
            r = idx // cols
            c = idx % cols
            box = (int(round(c * cw)), int(round(r * ch)), int(round((c + 1) * cw)), int(round((r + 1) * ch)))
            cell = sheet.crop(box)
            prop = extract_prop_rgba(cell)
            out_path = os.path.join(out_dir, f"{name}.png")
            prop.save(out_path, "PNG")
            print(f"  prop[{idx+1}]: {name}.png -> {prop.size}")


if __name__ == "__main__":
    main()
