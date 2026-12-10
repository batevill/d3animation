import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { exportNodeCanvasVideo } from "../../../shared/exportNodeCanvas.mjs";
import { exportShortsVideo } from "../../../shared/exportVideo.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectDir = path.resolve(__dirname, "..");
const rootDir = path.resolve(projectDir, "..", "..");
const rendererPath = new URL("../src/quizScene.js", import.meta.url).href;

// Simple CLI: `npm run render:colors <count> <lang>` (e.g. `npm run render:colors 7 en`)
const argv = process.argv.slice(2);
let langArg = "uz";
let countNum = 4;
let usePng = false;
let useChrome = false;

for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  const low = a.toLowerCase();
  if (a === "--png") usePng = true;
  else if (a === "--chrome") useChrome = true;
  else if (a === "--lang" && argv[i + 1] !== undefined) langArg = argv[++i].toLowerCase();
  else if (a === "--count" && argv[i + 1] !== undefined) countNum = parseInt(argv[++i], 10) || 4;
  else if (["uz", "en", "all"].includes(low)) langArg = low;
  else if (/^\d+$/.test(a)) countNum = parseInt(a, 10);
}

const count = String(Math.max(1, Math.min(10, countNum)));
const pool = Number(count) > 8 ? "full" : "core";
const langs = langArg === "all" ? ["uz", "en"] : [langArg === "en" ? "en" : "uz"];
const sharedSeed = langs.length > 1 ? String(Math.floor(Math.random() * 90000) + 10000) : null;

for (const lang of langs) {
  console.log(`\n=== Rendering COLORS (${lang.toUpperCase()}) count=${count} (random colors & nature) ===`);

  const audioScript = path.join(__dirname, "build_audio.py");
  const audioArgs = [
    audioScript,
    "--topic", "colors",
    "--lang", lang,
    "--count", count,
    "--pool", pool,
    "--scene", "random",
  ];
  if (sharedSeed !== null) audioArgs.push("--seed", sharedSeed);

  const audioRes = spawnSync("python3", audioArgs, { stdio: "inherit" });
  if (audioRes.status !== 0) {
    process.exit(audioRes.status ?? 1);
  }

  const timelinePath = path.join(projectDir, "assets", "timeline.json");
  const outAudioPath = path.join(projectDir, "out", "audio.wav");
  const timeline = JSON.parse(fs.readFileSync(timelinePath, "utf8"));
  const fileStem = timeline.fileStem || "learn_colors";
  const outVideoPath = path.join(rootDir, "videos", "colors", lang, `${fileStem}.mp4`);

  if (usePng || useChrome) {
    await exportShortsVideo({
      entryUrlPath: "projects/kids-quiz/player.html",
      outVideoPath,
      outAudioPath,
      port: 5185,
      webgl: false,
      rawCanvas: !usePng,
      rawCanvasSelector: "#world-canvas",
    });
  } else {
    await exportNodeCanvasVideo({
      rendererPath,
      exportName: "renderQuizFrame",
      timelinePath,
      outVideoPath,
      outAudioPath,
      fps: 30,
      width: 1080,
      height: 1920,
      preset: "veryfast",
      crf: 18,
    });
  }
}
