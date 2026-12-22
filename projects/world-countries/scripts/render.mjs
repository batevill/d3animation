import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { exportNodeCanvasVideo } from "../../../shared/exportNodeCanvas.mjs";
import { publishVideo } from "../../../bot/index.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectDir = path.resolve(__dirname, "..");
const rootDir = path.resolve(projectDir, "..", "..");
const rendererPath = new URL("../src/worldScene.js", import.meta.url).href;
const buildAudioPath = path.join(__dirname, "build_audio.py");

// CLI:
//   npm run render:country              -> renders next queued country in UZ
//   npm run render:country -- en        -> renders next queued country in EN
//   npm run render:country -- --status  -> prints queue progress
//   npm run render:country -- --reset   -> resets queue back to #1
//   npm run render:country -- --country UZB -> renders Uzbekistan without advancing auto queue
const argv = process.argv.slice(2);
let langArg = "uz";
let countryArg = null;
let showStatus = false;
let resetQueue = false;

for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  const low = a.toLowerCase();
  if (a === "--status") showStatus = true;
  else if (a === "--reset") resetQueue = true;
  else if (a === "--lang" && argv[i + 1] !== undefined) langArg = argv[++i].toLowerCase() === "en" ? "en" : "uz";
  else if (a === "--country" && argv[i + 1] !== undefined) countryArg = argv[++i];
  else if (["uz", "en"].includes(low)) langArg = low;
  else if (!a.startsWith("--") && countryArg === null) countryArg = a;
}

if (resetQueue) {
  const res = spawnSync("python3", [buildAudioPath, "--lang", langArg, "--reset"], { stdio: "inherit" });
  process.exit(res.status ?? 0);
}

if (showStatus) {
  const res = spawnSync("python3", [buildAudioPath, "--lang", langArg, "--status"], { stdio: "inherit" });
  process.exit(res.status ?? 0);
}

const audioArgs = [buildAudioPath, "--lang", langArg, "--no-preview-mp3"];
if (countryArg) audioArgs.push("--country", countryArg);

const audioRes = spawnSync("python3", audioArgs, { stdio: "inherit" });
if (audioRes.status !== 0) {
  process.exit(audioRes.status ?? 1);
}

const timelinePath = path.join(projectDir, "assets", "timeline.json");
const outAudioPath = path.join(projectDir, "out", "audio.wav");
const timeline = JSON.parse(fs.readFileSync(timelinePath, "utf8"));
const fileStem = timeline.fileStem;
const outVideoPath = path.join(rootDir, "videos", "countries", langArg, `${fileStem}.mp4`);

await exportNodeCanvasVideo({
  rendererPath,
  exportName: "renderCountryFrame",
  timelinePath,
  outVideoPath,
  outAudioPath,
  fps: 30,
  width: 1080,
  height: 1920,
  preset: "veryfast",
  crf: 18,
});

// Advance queue only after MP4 video export completes cleanly
const commitRes = spawnSync("python3", [buildAudioPath, "--commit"], { stdio: "inherit" });
if (commitRes.status !== 0) {
  process.exit(commitRes.status ?? 1);
}

await publishVideo({
  project: "world-countries",
  lang: langArg,
  videoPath: outVideoPath,
  timeline,
});
