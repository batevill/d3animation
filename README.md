# Shorts Animation Studio (`d3animation`)

Organized multi-track workspace for code-driven YouTube Shorts and educational counting videos (`1080x1920`, `30fps`).

## Directory Structure
- `projects/map-facts/` — Geography & Map Facts 2D explainer (`d3-geo` + `world-atlas` real borders, animated charts, Atlas mascot, English narration)
- `projects/road-rules/` — Auto / Driving Rules 2D top-down simulator (progress checklist, two-voice English dialogue, karaoke subtitles)
- `projects/counting-train/` — Dynamic UZ / EN counting videos (`0..1000`, step counting, random switching voices, day/night & weather sky cycle, milestone confetti, clean hero number + word card)
- `projects/counting-train/scripts/exportNodeCanvas.mjs` — Headless Chrome-free Node Skia (`@napi-rs/canvas`) parallel `RGBA` + FFmpeg (`-preset veryfast -crf 18`) exporter (`counting-train` default)
- `shared/exportVideo.mjs` — Shared headless Chrome + FFmpeg MP4 exporter (`map-facts`, `road-rules`, and `counting-train` `--chrome` / `--png` fallback)
- `videos/numbers/{uz,en}/`, `videos/facts/`, `videos/auto/` — Exported MP4 videos and matching YouTube metadata `.txt` files (`count_*.txt`)
- `YouTube.md` — Template used by `build_audio.py` to generate each video's concise `.txt` file (title, description, hashtags, tags)
- `.agents/skills/` — Installed Antigravity skills (`threejs-*`, `watch`, `rea-video`, `shot-director`)

## Commands
- Live preview studio hub: `npm run dev` (open `http://localhost:5173`)
- Build all projects: `npm run build`
- Render Map Facts MP4: `npm run render:map-facts` -> `videos/facts/uzbekistan_facts.mp4`
- Render Road Rules MP4: `npm run render:road-rules` -> `videos/auto/traffic.mp4`
- Render Counting Train MP4 + YouTube `.txt` (UZ): `npm run render:counting -- 0 5 uz` -> `videos/numbers/uz/count_0_5.mp4` + `count_0_5.txt`
- Render Counting Train MP4 + YouTube `.txt` (EN): `npm run render:counting -- 0 5 en` -> `videos/numbers/en/count_0_5.mp4` + `count_0_5.txt`
- Skip Counting (by 2s/5s/10s): `npm run render:counting -- 0 100 en --step 5` -> `videos/numbers/en/count_0_100_step5.mp4` + `count_0_100_step5.txt`
- Useful `render:counting` flags: `--step <N>`, `--voice <id|random>`, `--speed <0.84>`, `--gap <0.55>`, `--min-beat <1.40>`, `--encourage-every <25|50|0>`, `--no-animal-sfx`, `--chrome` (Chrome fast-canvas fallback), `--png` (Chrome PNG screenshot fallback)

## Voice Bank (`vois/`)
- **Voices:** `16` total (`9` Uzbek in `vois/uz/`, `7` English in `vois/en/`)
- **Generated number range:** `0` .. `1000` (`1,001` numbers per voice; complete `0..1000` bank)
- **Generated audio files:** `16,016` number clips (`9,009` UZ + `7,007` EN) + `48` phrase clips (`16` outro + `32` encouragement clips) and `marimba_loop.mp3` in `projects/counting-train/phrases/`
- **Regenerate / extend range:** `python3 vois/generate_vois.py --from 0 --to 1000`
