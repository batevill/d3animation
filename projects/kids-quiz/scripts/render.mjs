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
const rendererPath = new URL("../src/quizScene.js", import.meta.url).href;

// CLI:
//   npm run render:colors 4 uz
//   npm run render:animals 5 uz
//   npm run render:fruits 4 uz
//   npm run render:animals 5 all -- --pool wonder
const argv = process.argv.slice(2);
let topicArg = "colors";
let langArg = "uz";
let countNum = null;
let poolArg = null;
let sceneArg = "random";
let seedArg = null;
let colorsArg = null;
let animalsArg = null;
let fruitsArg = null;
let outNameArg = null;
let usePng = false;
let useChrome = false;

for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  const low = a.toLowerCase();
  if (a === "--png") usePng = true;
  else if (a === "--chrome") useChrome = true;
  else if (a === "--topic" && argv[i + 1] !== undefined) topicArg = argv[++i].toLowerCase();
  else if (a === "--lang" && argv[i + 1] !== undefined) langArg = argv[++i].toLowerCase();
  else if (a === "--count" && argv[i + 1] !== undefined) countNum = parseInt(argv[++i], 10);
  else if (a === "--pool" && argv[i + 1] !== undefined) poolArg = argv[++i].toLowerCase();
  else if (a === "--scene" && argv[i + 1] !== undefined) sceneArg = argv[++i];
  else if (a === "--seed" && argv[i + 1] !== undefined) seedArg = argv[++i];
  else if (a === "--colors" && argv[i + 1] !== undefined) colorsArg = argv[++i];
  else if (a === "--animals" && argv[i + 1] !== undefined) animalsArg = argv[++i];
  else if (a === "--fruits" && argv[i + 1] !== undefined) fruitsArg = argv[++i];
  else if (a === "--out-name" && argv[i + 1] !== undefined) outNameArg = argv[++i];
  else if (["colors", "animals", "fruits"].includes(low)) topicArg = low;
  else if (["uz", "en", "all"].includes(low)) langArg = low;
  else if (/^\d+$/.test(a)) countNum = parseInt(a, 10);
}

const topic = ["animals", "fruits"].includes(topicArg) ? topicArg : "colors";
const maxCount = topic === "animals" ? 34 : topic === "fruits" ? 32 : 10;
const defaultCount = topic === "animals" ? 5 : 4;
const count = String(Math.max(1, Math.min(maxCount, countNum || defaultCount)));
const pool = poolArg || (topic === "animals" || topic === "fruits" ? "all" : Number(count) > 8 ? "full" : "core");
const langs = langArg === "all" ? ["uz", "en"] : [langArg === "en" ? "en" : "uz"];
const sharedSeed = seedArg || (langs.length > 1 ? String(Math.floor(Math.random() * 90000) + 10000) : null);

for (const lang of langs) {
  console.log(`\n=== Rendering ${topic.toUpperCase()} (${lang.toUpperCase()}) count=${count} pool=${pool} (random & nature) ===`);

  const audioScript = path.join(__dirname, "build_audio.py");
  const audioArgs = [
    audioScript,
    "--topic", topic,
    "--lang", lang,
    "--count", count,
    "--pool", pool,
    "--scene", sceneArg,
    "--no-preview-mp3",
  ];
  if (sharedSeed !== null) audioArgs.push("--seed", sharedSeed);
  if (colorsArg) audioArgs.push("--colors", colorsArg);
  if (animalsArg) audioArgs.push("--animals", animalsArg);
  if (fruitsArg) audioArgs.push("--fruits", fruitsArg);
  if (outNameArg) audioArgs.push("--out-name", outNameArg);

  const audioRes = spawnSync("python3", audioArgs, { stdio: "inherit" });
  if (audioRes.status !== 0) {
    process.exit(audioRes.status ?? 1);
  }

  const timelinePath = path.join(projectDir, "assets", "timeline.json");
  const outAudioPath = path.join(projectDir, "out", "audio.wav");
  const timeline = JSON.parse(fs.readFileSync(timelinePath, "utf8"));
  const fileStem =
    timeline.fileStem ||
    (topic === "animals" ? "learn_animals" : topic === "fruits" ? "learn_fruits" : "learn_colors");
  const outVideoPath = path.join(rootDir, "videos", topic, lang, `${fileStem}.mp4`);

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

  await publishVideo({
    project: "kids-quiz",
    lang,
    videoPath: outVideoPath,
    timeline,
  });
}
