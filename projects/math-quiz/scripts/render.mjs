import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { exportNodeCanvasVideo } from "../../../shared/exportNodeCanvas.mjs";
import { exportShortsVideo } from "../../../shared/exportVideo.mjs";
import { publishVideo } from "../../../bot/index.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectDir = path.resolve(__dirname, "..");
const rootDir = path.resolve(projectDir, "..", "..");
const rendererPath = new URL("../src/mathScene.js", import.meta.url).href;

// CLI:
//   node projects/math-quiz/scripts/render.mjs --mode short --aspect 9:16 --ops add --lang uz
//   node projects/math-quiz/scripts/render.mjs --mode long --aspect 16:9 --ops mixed --min-duration 180 --choices-count 4 --lang en
const argv = process.argv.slice(2);
let mode = "short";
let aspect = "9:16";
let ops = "mixed";
let level = "medium";
let minVal = null;
let maxVal = null;
let choicesCount = "3";
let countNum = null;
let duration = "15";
let minDuration = "180";
let readOptions = false;
let visualAid = "auto";
let langArg = "uz";
let voice = "random";
let speed = "0.95";
let seedArg = null;
let outName = null;
let usePng = false;
let useChrome = false;

for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  const low = a.toLowerCase();
  if (a === "--png") usePng = true;
  else if (a === "--chrome") useChrome = true;
  else if (a === "--read-options") readOptions = true;
  else if (a === "--mode" && argv[i + 1] !== undefined) mode = argv[++i].toLowerCase();
  else if (a === "--aspect" && argv[i + 1] !== undefined) aspect = argv[++i];
  else if (a === "--ops" && argv[i + 1] !== undefined) ops = argv[++i].toLowerCase();
  else if (a === "--level" && argv[i + 1] !== undefined) level = argv[++i].toLowerCase();
  else if (a === "--min-val" && argv[i + 1] !== undefined) minVal = argv[++i];
  else if (a === "--max-val" && argv[i + 1] !== undefined) maxVal = argv[++i];
  else if (a === "--choices-count" && argv[i + 1] !== undefined) choicesCount = argv[++i];
  else if (a === "--count" && argv[i + 1] !== undefined) countNum = argv[++i];
  else if (a === "--duration" && argv[i + 1] !== undefined) duration = argv[++i];
  else if (a === "--min-duration" && argv[i + 1] !== undefined) minDuration = argv[++i];
  else if (a === "--visual-aid" && argv[i + 1] !== undefined) visualAid = argv[++i].toLowerCase();
  else if (a === "--lang" && argv[i + 1] !== undefined) langArg = argv[++i].toLowerCase();
  else if (a === "--voice" && argv[i + 1] !== undefined) voice = argv[++i];
  else if (a === "--speed" && argv[i + 1] !== undefined) speed = argv[++i];
  else if (a === "--seed" && argv[i + 1] !== undefined) seedArg = argv[++i];
  else if (a === "--out-name" && argv[i + 1] !== undefined) outName = argv[++i];
  else if (["short", "long"].includes(low)) mode = low;
  else if (["uz", "en", "all"].includes(low)) langArg = low;
}

const langs = langArg === "all" ? ["uz", "en"] : [langArg === "en" ? "en" : "uz"];
const sharedSeed = seedArg || (langs.length > 1 ? String(Math.floor(Math.random() * 90000) + 10000) : null);

for (const lang of langs) {
  console.log(`\n=== Rendering MATH QUIZ (${mode.toUpperCase()}, ${lang.toUpperCase()}, aspect=${aspect}, ops=${ops}, level=${level}) ===`);

  const audioScript = path.join(__dirname, "build_audio.py");
  const audioArgs = [
    audioScript,
    "--mode", mode,
    "--aspect", aspect,
    "--ops", ops,
    "--level", level,
    "--choices-count", String(choicesCount),
    "--duration", String(duration),
    "--min-duration", String(minDuration),
    "--visual-aid", visualAid,
    "--lang", lang,
    "--voice", voice,
    "--speed", String(speed),
    "--no-preview-mp3",
  ];
  if (minVal !== null) audioArgs.push("--min-val", String(minVal));
  if (maxVal !== null) audioArgs.push("--max-val", String(maxVal));
  if (countNum !== null) audioArgs.push("--count", String(countNum));
  if (readOptions) audioArgs.push("--read-options");
  if (sharedSeed !== null) audioArgs.push("--seed", sharedSeed);
  if (outName) audioArgs.push("--out-name", outName);

  const audioRes = spawnSync("python3", audioArgs, { stdio: "inherit" });
  if (audioRes.status !== 0) {
    process.exit(audioRes.status ?? 1);
  }

  const timelinePath = path.join(projectDir, "assets", "timeline.json");
  const outAudioPath = path.join(projectDir, "out", "audio.wav");
  const timeline = JSON.parse(fs.readFileSync(timelinePath, "utf8"));
  const width = timeline.width || 1080;
  const height = timeline.height || 1920;
  const fileStem = timeline.fileStem || `math_${mode}_${lang}`;
  const outVideoPath = path.join(rootDir, "videos", "math", lang, `${fileStem}.mp4`);

  if (usePng || useChrome) {
    await exportShortsVideo({
      entryUrlPath: "projects/math-quiz/player.html",
      outVideoPath,
      outAudioPath,
      width,
      height,
      port: 5186,
      webgl: false,
      rawCanvas: !usePng,
      rawCanvasSelector: "#world-canvas",
    });
  } else {
    await exportNodeCanvasVideo({
      rendererPath,
      exportName: "renderMathFrame",
      timelinePath,
      outVideoPath,
      outAudioPath,
      fps: 30,
      width,
      height,
      preset: "veryfast",
      crf: 18,
    });
  }

  await publishVideo({
    project: "math-quiz",
    lang,
    videoPath: outVideoPath,
    timeline,
  });
}
