# Shorts Animation Studio (`d3animation`)

Organized multi-track workspace for code-driven YouTube Shorts videos (`1080x1920`, `30fps`).

## Directory Structure
- `projects/map-facts/` — Geography & Map Facts 2D explainer (`d3-geo` + `world-atlas` real borders, animated charts, Atlas mascot, English narration)
- `projects/road-rules/` — Auto / Driving Rules 2D top-down simulator (progress checklist, two-voice English dialogue, karaoke subtitles)
- `projects/counting-train/` — Dynamic Uzbek counting Shorts (`from..to` range input, random Uzbek voice, cloudy skies & park train)
- `shared/exportVideo.mjs` — Shared headless Chrome + FFmpeg MP4 exporter
- `.agents/skills/` — Installed Antigravity skills (`threejs-*`, `watch`, `rea-video`, `shot-director`)

## Commands
- Live preview studio hub: `npm run dev` (open `http://localhost:5173`)
- Build all projects: `npm run build`
- Render Map Facts MP4: `npm run render:map-facts` -> `projects/map-facts/out/uzbekistan_facts_en.mp4`
- Render Road Rules MP4: `npm run render:road-rules` -> `projects/road-rules/out/traffic_en.mp4`
- Render Counting Train MP4 (any range): `npm run render:counting -- 0 5` -> `projects/counting-train/out/count_0_5.mp4`

