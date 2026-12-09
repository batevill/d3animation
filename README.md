# Shorts Animation Studio (`d3animation`)

Organized multi-track workspace for code-driven YouTube Shorts videos (`1080x1920`, `30fps`).

## Directory Structure
- `projects/map-facts/` — Geography & Map Facts 2D explainer (`d3-geo` + `world-atlas` real borders, animated charts, Atlas mascot, English narration)
- `projects/road-rules/` — Auto / Driving Rules 2D top-down simulator (progress checklist, two-voice English dialogue, karaoke subtitles)
- `projects/counting-train/` — Dynamic UZ / EN counting Shorts (`from..to` range input, random voices, cloudy skies & park train)
- `videos/numbers/{uz,en}/`, `videos/facts/`, `videos/auto/` — Exported MP4 videos organized by track and language
- `shared/exportVideo.mjs` — Shared headless Chrome + FFmpeg MP4 exporter
- `.agents/skills/` — Installed Antigravity skills (`threejs-*`, `watch`, `rea-video`, `shot-director`)

## Commands
- Live preview studio hub: `npm run dev` (open `http://localhost:5173`)
- Build all projects: `npm run build`
- Render Map Facts MP4: `npm run render:map-facts` -> `videos/facts/uzbekistan_facts.mp4`
- Render Road Rules MP4: `npm run render:road-rules` -> `videos/auto/traffic.mp4`
- Render Counting Train MP4 (UZ): `npm run render:counting -- 0 5 uz` -> `videos/numbers/uz/count_0_5.mp4`
- Render Counting Train MP4 (EN): `npm run render:counting -- 0 5 en` -> `videos/numbers/en/count_0_5.mp4`
- Skip Counting (by 5s/10s): `npm run render:counting -- 0 100 en --step 5` -> `videos/numbers/en/count_0_100_step5.mp4` (+ `projects/counting-train/out/chapters_*.txt`)

## Voice Bank (`vois/`)
- **Voices:** `16` total (`9` Uzbek in `vois/uz/`, `7` English in `vois/en/`)
- **Generated number range:** `0` .. `899` (`900` numbers per voice; last generated number: **`899`**)
- **Generated audio files:** `14,400` number clips (`8,100` UZ + `6,300` EN) + `48` phrase clips (`16` outro + `32` encouragement clips in `projects/counting-train/phrases/`)
- **Generate next (final to 1000):** `python3 vois/generate_vois.py --from 900 --to 1000`
