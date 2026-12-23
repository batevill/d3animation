import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { generateSpotFrames, loadCatalog } from "./generate_scene.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
let scene = "random";
let lang = "uz";
let seed = null;
let outDir = "";
let timelineOut = "";
let mp3Out = "";

for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === "--scene" && argv[i + 1]) scene = argv[++i].toLowerCase();
  else if (a === "--lang" && argv[i + 1]) lang = argv[++i].toLowerCase() === "en" ? "en" : "uz";
  else if (a === "--seed" && argv[i + 1]) seed = parseInt(argv[++i], 10);
  else if (a === "--out-dir" && argv[i + 1]) outDir = argv[++i];
  else if (a === "--timeline-out" && argv[i + 1]) timelineOut = argv[++i];
  else if (a === "--mp3-out" && argv[i + 1]) mp3Out = argv[++i];
}

const catalog = loadCatalog();
const ids = catalog.scenes.map((s) => s.id);
const chosen = ids.includes(scene) ? scene : ids[Math.floor(Math.random() * ids.length)];
const finalSeed = Number.isFinite(seed) && seed !== null ? seed : Math.floor(Math.random() * 90000) + 10000;

fs.mkdirSync(outDir, { recursive: true });
const meta = await generateSpotFrames({ sceneId: chosen, seed: finalSeed, outDir });
const metaJsonPath = path.join(outDir, "scene_meta.json");
fs.writeFileSync(metaJsonPath, JSON.stringify(meta, null, 2));

const res = spawnSync(
  "python3",
  [
    path.join(__dirname, "build_audio.py"),
    "--scene", chosen,
    "--lang", lang,
    "--duration", "15.0",
    "--seed", String(finalSeed),
    "--meta-json", metaJsonPath,
    "--out-stem", `spot_${chosen}_s${finalSeed}`,
    "--web-only",
    "--timeline-out", timelineOut,
    "--mp3-out", mp3Out,
  ],
  { stdio: "inherit" }
);
process.exit(res.status ?? 0);
