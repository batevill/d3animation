import { spawnSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";
import { chromium } from "playwright-core";
import { exportNodeCanvasVideo } from "../../../shared/exportNodeCanvas.mjs";
import { exportShortsVideo } from "../../../shared/exportVideo.mjs";
import { publishVideo } from "../../../bot/index.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectDir = path.resolve(__dirname, "..");
const rootDir = path.resolve(projectDir, "..", "..");
const buildAudioPath = path.join(__dirname, "build_audio.py");
const fastRendererPath = new URL("../src/fastFrame.js", import.meta.url).href;

// CLI:
//   node projects/odd-one-out-3d/scripts/render.mjs --item caps --lang uz --duration 15 --seed 2026
//   node projects/odd-one-out-3d/scripts/render.mjs --item pens --diff two_rings --lang en --duration 15
//   node projects/odd-one-out-3d/scripts/render.mjs --full-3d   (renders every frame in Chrome WebGL)
//   node projects/odd-one-out-3d/scripts/render.mjs --snapshot /tmp/snap_dir
//   node projects/odd-one-out-3d/scripts/render.mjs --queue --lang en   (sequential 15s cyclic queue)
const argv = process.argv.slice(2);
let item = "caps";
let diff = "auto";
let surface = "auto";
let lang = "uz";
let revealText = null;
let cols = 0;
let rows = 0;
let duration = 15.0;
let seed = null;
let outName = "";
let useScreenshot = false;
let full3D = false;
let staticOnly = false;
let listOnly = false;
let queueMode = false;
let showStatus = false;
let resetQueue = false;
let snapshotDir = "";

for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === "--item" && argv[i + 1]) item = argv[++i];
  else if (a === "--diff" && argv[i + 1]) diff = argv[++i];
  else if (a === "--surface" && argv[i + 1]) surface = argv[++i];
  else if (a === "--lang" && argv[i + 1]) lang = argv[++i].toLowerCase() === "en" ? "en" : "uz";
  else if (a === "--reveal-text" && argv[i + 1] !== undefined) revealText = argv[++i];
  else if (a === "--cols" && argv[i + 1]) cols = parseInt(argv[++i], 10) || 0;
  else if (a === "--rows" && argv[i + 1]) rows = parseInt(argv[++i], 10) || 0;
  else if (a === "--duration" && argv[i + 1]) duration = parseFloat(argv[++i]) || 15.0;
  else if (a === "--seed" && argv[i + 1]) seed = parseInt(argv[++i], 10);
  else if (a === "--out-name" && argv[i + 1]) outName = argv[++i];
  else if (a === "--png") useScreenshot = true;
  else if (a === "--full-3d") full3D = true;
  else if (a === "--static-only") staticOnly = true;
  else if (a === "--list") listOnly = true;
  else if (a === "--queue") queueMode = true;
  else if (a === "--status") showStatus = true;
  else if (a === "--reset") resetQueue = true;
  else if (a === "--snapshot" && argv[i + 1]) snapshotDir = argv[++i];
  else if (["uz", "en"].includes(a.toLowerCase())) lang = a.toLowerCase();
}

if (listOnly) {
  const res = spawnSync("python3", [buildAudioPath, "--list"], { stdio: "inherit" });
  process.exit(res.status ?? 0);
}

if (resetQueue) {
  const res = spawnSync("python3", [buildAudioPath, "--lang", lang, "--reset"], { stdio: "inherit" });
  process.exit(res.status ?? 0);
}

if (showStatus) {
  const res = spawnSync("python3", [buildAudioPath, "--lang", lang, "--status"], { stdio: "inherit" });
  process.exit(res.status ?? 0);
}

if (queueMode) {
  duration = 15.0;
}

const audioArgs = [
  buildAudioPath,
  "--item",
  item,
  "--diff",
  diff,
  "--surface",
  surface,
  "--lang",
  lang,
  "--duration",
  String(duration),
];
if (queueMode) audioArgs.push("--queue");
if (seed !== null && Number.isFinite(seed)) audioArgs.push("--seed", String(seed));
if (revealText !== null) audioArgs.push("--reveal-text", revealText);
if (staticOnly) audioArgs.push("--static-only");
if (snapshotDir) audioArgs.push("--no-txt");
if (cols > 0) audioArgs.push("--cols", String(cols));
if (rows > 0) audioArgs.push("--rows", String(rows));
if (outName) audioArgs.push("--out-stem", outName);

const audioRes = spawnSync("python3", audioArgs, { stdio: "inherit" });
if (audioRes.status !== 0) {
  process.exit(audioRes.status ?? 1);
}

const timelinePath = path.join(projectDir, "assets", "timeline.json");
const timeline = JSON.parse(fs.readFileSync(timelinePath, "utf8"));

async function startDistServer(port) {
  const distDir = path.resolve(rootDir, "dist");
  const mimeTypes = {
    ".html": "text/html; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".json": "application/json",
    ".mp3": "audio/mpeg",
    ".css": "text/css; charset=utf-8",
  };
  return new Promise((resolve) => {
    const s = http.createServer((req, res) => {
      const clean = (req.url || "/").split("?")[0].replace(/^\/+/, "") || "index.html";
      const file = path.join(distDir, clean);
      if (!file.startsWith(distDir) || !fs.existsSync(file)) {
        res.writeHead(404);
        res.end("Not found");
        return;
      }
      res.writeHead(200, { "Content-Type": mimeTypes[path.extname(file)] || "application/octet-stream" });
      fs.createReadStream(file).pipe(res);
    });
    s.listen(port, "127.0.0.1", () => resolve(s));
  });
}

async function launchWebGLBrowser() {
  for (const angleFlag of ["--use-angle=gl", "--use-angle=swiftshader"]) {
    let browser;
    try {
      browser = await chromium.launch({
        executablePath: "/usr/bin/google-chrome",
        headless: true,
        args: [
          "--no-sandbox",
          "--disable-dev-shm-usage",
          "--use-gl=angle",
          angleFlag,
          "--enable-webgl",
          "--ignore-gpu-blocklist",
        ],
      });
      const probe = await browser.newPage();
      const ok = await probe.evaluate(() => {
        const c = document.createElement("canvas");
        return Boolean(c.getContext("webgl2") || c.getContext("webgl"));
      });
      await probe.close();
      if (ok) return { browser, backend: angleFlag };
      await browser.close();
    } catch {
      if (browser) await browser.close().catch(() => {});
    }
  }
  throw new Error("Could not initialize WebGL in headless Chrome");
}

async function captureFramesWithChrome(jobs, querySuffix = "") {
  await build({ logLevel: "silent" });
  const server = await startDistServer(5186);
  let browser;
  try {
    const launched = await launchWebGLBrowser();
    browser = launched.browser;
    const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
    await page.goto(
      `http://127.0.0.1:5186/projects/odd-one-out-3d/index.html?export=1${querySuffix}`,
      { waitUntil: "load" }
    );
    await page.waitForFunction(() => window.__READY === true);
    for (const job of jobs) {
      await page.evaluate((sec) => window.__renderAt(sec), job.t);
      fs.mkdirSync(path.dirname(job.outPath), { recursive: true });
      await page.screenshot({ path: job.outPath, type: "png" });
    }
    return launched.backend;
  } finally {
    if (browser) await browser.close().catch(() => {});
    await new Promise((r) => server.close(r));
  }
}

if (snapshotDir) {
  const times = [0.0, 5.0, timeline.revealStart + 0.9];
  await captureFramesWithChrome(
    times.map((t) => ({
      t,
      outPath: path.join(snapshotDir, `snap_${timeline.item}_${t.toFixed(1)}s.png`),
    }))
  );
  console.log("Snapshots saved in:", snapshotDir);
  process.exit(0);
}

const outAudioPath = path.join(projectDir, "out", "audio.wav");
const outVideoPath = timeline.outSubdir
  ? path.join(rootDir, "videos", "odd3d", timeline.outSubdir, `${timeline.fileStem}.mp4`)
  : path.join(rootDir, "videos", "odd3d", `${timeline.fileStem}.mp4`);

if (full3D) {
  await exportShortsVideo({
    entryUrlPath: "projects/odd-one-out-3d/index.html",
    outVideoPath,
    outAudioPath,
    port: 5185,
    webgl: true,
    rawCanvas: !useScreenshot,
    rawCanvasSelector: "#scene-canvas",
    preset: "veryfast",
  });
} else {
  const basePng = path.join(projectDir, "out", "frame_base.png");
  const revealPng = path.join(projectDir, "out", "frame_reveal.png");
  const baseT = Math.min(timeline.revealStart * 0.5, (timeline.settleEnd || 0.65) + 0.35);
  const revealT = timeline.revealStart + 0.9;

  const jobs = [{ t: baseT, outPath: basePng }];
  if (!staticOnly) {
    jobs.push({ t: revealT, outPath: revealPng });
  }

  const backend = await captureFramesWithChrome(jobs, "&keyframes=1");
  console.log(`Captured ${jobs.length} 3D keyframe(s) via ${backend}`);

  await exportNodeCanvasVideo({
    rendererPath: fastRendererPath,
    exportName: "renderOdd3DFrame",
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

if (timeline.queueMode && timeline.advanceQueue) {
  const commitRes = spawnSync("python3", [buildAudioPath, "--commit"], { stdio: "inherit" });
  if (commitRes.status !== 0) {
    process.exit(commitRes.status ?? 1);
  }
}

await publishVideo({
  project: "odd-one-out-3d",
  lang,
  videoPath: outVideoPath,
  timeline,
});
