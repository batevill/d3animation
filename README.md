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

