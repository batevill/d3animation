#!/usr/bin/env python3
"""
Prepare Spot-the-Difference 2.5D assets:
- Resize/crop all 6 background scenes to 990x636 PNG in assets/scenes/
- Slice all 6 4x2 prop sprite sheets and remove ONLY exterior white background via border flood-fill
"""
from collections import deque
import os
import shutil
import numpy as np
from PIL import Image

PROJECT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCENES_DIR = os.path.join(PROJECT_DIR, "assets", "scenes")
PROPS_DIR = os.path.join(PROJECT_DIR, "assets", "props")
LEGACY_V4_DIR = os.path.join(PROJECT_DIR, "assets", "v4")

ARTIFACT_DIR = "/home/dilshod/.gemini/antigravity/brain/06467749-3212-4534-bde0-83bb93d329cf"

BG_SOURCES = {
    "kitchen.png": os.path.join(ARTIFACT_DIR, "kitchen_bg_1798007975134.jpg"),
    "park.png": os.path.join(ARTIFACT_DIR, "park_bg_1798007984706.jpg"),
    "bedroom.png": os.path.join(ARTIFACT_DIR, "bedroom_bg_1798008757215.jpg"),
    "cafe.png": os.path.join(ARTIFACT_DIR, "cafe_bg_1798008767278.jpg"),
    "beach.png": os.path.join(ARTIFACT_DIR, "beach_bg_1798008756251.jpg"),
    "study.png": os.path.join(ARTIFACT_DIR, "study_bg_1798008772884.jpg"),
    "camping.png": os.path.join(ARTIFACT_DIR, "camping_bg_1798009552813.jpg"),
    "balloons.png": os.path.join(ARTIFACT_DIR, "balloons_bg_1798009549358.jpg"),
}

SHEET_SOURCES = {
    "kitchen": (
        os.path.join(ARTIFACT_DIR, "kitchen_props_sheet_1798007977831.jpg"),
        ["teapot", "honey", "croissants", "basil", "mug", "lemon", "bread", "timer"],
    ),
    "park": (
        os.path.join(ARTIFACT_DIR, "park_props_sheet_1798007986297.jpg"),
        ["basket", "ball", "sailboat", "cat", "donut", "ladybug", "thermos", "grapes"],
    ),
    "bedroom": (
        os.path.join(ARTIFACT_DIR, "bedroom_props_sheet_1798008757831.jpg"),
        ["teddy", "robot", "books", "rocket", "lamp", "soccer", "cactus", "duck"],
    ),
    "cafe": (
        os.path.join(ARTIFACT_DIR, "cafe_props_sheet_1798008767604.jpg"),
        ["latte", "cake", "milkshake", "macarons", "muffin", "espresso", "candy_jar", "waffle"],
    ),
    "beach": (
        os.path.join(ARTIFACT_DIR, "beach_props_sheet_1798008758264.jpg"),
        ["crab", "starfish", "sandcastle", "flipflops", "pineapple", "sunglasses", "bucket", "snorkel"],
    ),
    "study": (
        os.path.join(ARTIFACT_DIR, "study_props_sheet_1798008768359.jpg"),
        ["globe", "notebook", "magnifier", "banker_lamp", "apple", "pencils", "telescope", "owl"],
    ),
}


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


def main():
    os.makedirs(SCENES_DIR, exist_ok=True)
    for out_name, src in BG_SOURCES.items():
        img = Image.open(src).convert("RGB")
        fitted = fit_cover(img, 990, 636)
        out_path = os.path.join(SCENES_DIR, out_name)
        fitted.save(out_path, "PNG")
        print(f"Saved scene: {out_path}")

    for group, (src, names) in SHEET_SOURCES.items():
        sheet = Image.open(src).convert("RGB")
        sw, sh = sheet.size
        cols, rows = 4, 2
        cw, ch = sw / cols, sh / rows
        out_dir = os.path.join(PROPS_DIR, group)
        os.makedirs(out_dir, exist_ok=True)
        for idx, name in enumerate(names):
            r = idx // cols
            c = idx % cols
            box = (int(round(c * cw)), int(round(r * ch)), int(round((c + 1) * cw)), int(round((r + 1) * ch)))
            cell = sheet.crop(box)
            prop = extract_prop_rgba(cell)
            out_path = os.path.join(out_dir, f"{name}.png")
            prop.save(out_path, "PNG")
        print(f"Saved 8 props in: {out_dir}")

    if os.path.exists(LEGACY_V4_DIR):
        shutil.rmtree(LEGACY_V4_DIR)
        print("Cleaned legacy assets/v4/")


if __name__ == "__main__":
    main()
