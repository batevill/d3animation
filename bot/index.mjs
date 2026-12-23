import { spawn } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { ensureBotDirs, getConfig, ROOT_DIR } from "./config.mjs";
import { isWorkerRunning } from "./worker.mjs";

function formatStamp(d = new Date()) {
  const pad = (n, len = 2) => String(n).padStart(len, "0");
  return (
    `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_` +
    `${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}_${pad(d.getMilliseconds(), 3)}`
  );
}

function sha256File(filePath) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash("sha256");
    const stream = fs.createReadStream(filePath);
    stream.on("error", reject);
    stream.on("data", (chunk) => hash.update(chunk));
    stream.on("end", () => resolve(hash.digest("hex")));
  });
}

export function inferVideoContext(videoPath) {
  const abs = path.resolve(videoPath);
  const rel = path.relative(ROOT_DIR, abs).replace(/\\/g, "/");
  const parts = rel.split("/");
  // Expected: videos/<folder>/<lang>/<file>.mp4 or videos/<folder>/<file>.mp4
  let project = "unknown";
  let lang = "uz";
  let topic = null;

  if (parts[0] === "videos") {
    const folder = parts[1] || "";
    if (folder === "countries") project = "world-countries";
    else if (folder === "math") project = "math-quiz";
    else if (["animals", "colors", "fruits"].includes(folder)) {
      project = "kids-quiz";
      topic = folder;
    } else if (folder === "odd3d") project = "odd-one-out-3d";
    else if (folder === "spot" || folder === "spot_img") project = "spot-difference";
    else if (folder === "numbers") project = "counting-train";
    else if (folder === "facts") {
      project = "map-facts";
      lang = "en";
    } else if (folder === "auto") {
      project = "road-rules";
      lang = "en";
    }

    if (parts[2] === "en" || parts[2] === "uz") {
      lang = parts[2];
    }
  }
  return { project, lang, topic, videoPath: abs };
}

export function resolveDimensions(project, timeline) {
  if (timeline && Number(timeline.width) > 0 && Number(timeline.height) > 0) {
    return { width: Number(timeline.width), height: Number(timeline.height) };
  }
  return { width: 1080, height: 1920 };
}

export async function createOutboxJob({
  project,
  lang,
  videoPath,
  metaPath = null,
  timeline = null,
  force = false,
}) {
  const cfg = getConfig();
  ensureBotDirs(cfg);

  const absVideo = path.resolve(videoPath);
  if (!fs.existsSync(absVideo)) {
    throw new Error(`Video topilmadi: ${absVideo}`);
  }

  const inferred = inferVideoContext(absVideo);
  const finalProject = project || inferred.project;
  const finalLang = lang || inferred.lang;
  const resolvedMeta = metaPath ? path.resolve(metaPath) : absVideo.replace(/\.mp4$/i, ".txt");
  const metaText = fs.existsSync(resolvedMeta) ? fs.readFileSync(resolvedMeta, "utf8") : "";
  const sha256 = await sha256File(absVideo);

  const tlCopy = timeline && typeof timeline === "object" ? JSON.parse(JSON.stringify(timeline)) : {};
  if (finalProject === "kids-quiz" && !tlCopy.topic) {
    const folder = path.relative(ROOT_DIR, absVideo).replace(/\\/g, "/").split("/")[1];
    if (["animals", "colors", "fruits"].includes(folder)) tlCopy.topic = folder;
  }

  const { width, height } = resolveDimensions(finalProject, tlCopy);
  const duration = Number(tlCopy.duration) || 0;
  const stem = path.basename(absVideo, path.extname(absVideo)).replace(/[^a-zA-Z0-9_-]+/g, "_");
  const jobName = `${formatStamp()}_${finalProject}_${finalLang}_${stem}.json`;
  const jobPath = path.join(cfg.outboxDir, jobName);

  const job = {
    project: finalProject,
    lang: finalLang,
    videoPath: absVideo,
    metaPath: fs.existsSync(resolvedMeta) ? resolvedMeta : null,
    metaText,
    timeline: tlCopy,
    width,
    height,
    duration,
    sha256,
    force: Boolean(force),
    createdAt: new Date().toISOString(),
  };

  fs.writeFileSync(jobPath, JSON.stringify(job, null, 2), "utf8");
  return { job, jobPath, cfg };
}

/**
 * Single hook invoked at the end of render scripts once MP4 export (and queue commit) finishes.
 * Snapshots job into `bot/outbox/` and launches `bot/worker.mjs` in background without blocking render.
 */
export async function publishVideo({ project, lang, videoPath, metaPath = null, timeline = null, force = false }) {
  try {
    const cfg = getConfig();
    if (!cfg.autoPostEnabled) {
      console.log("[bot] Avto-post o'chirilgan (AUTO_POST_ENABLED=0 / BOT=0).");
      return { skipped: true, reason: "disabled" };
    }
    if (!cfg.botToken && !cfg.dryRun) {
      console.log("[bot] TELEGRAM_BOT_TOKEN kiritilmagan — avto-post o'tkazib yuborildi (bot/.env).");
      return { skipped: true, reason: "missing_token" };
    }

    const { jobPath } = await createOutboxJob({ project, lang, videoPath, metaPath, timeline, force });

    if (!isWorkerRunning(cfg)) {
      const workerScript = path.join(cfg.botDir, "worker.mjs");
      const child = spawn(process.execPath, [workerScript], {
        cwd: cfg.botDir,
        detached: true,
        stdio: "ignore",
      });
      child.unref();
    }

    console.log(`[bot] Telegramga yuborish navbatiga qo'shildi: ${path.basename(jobPath)}`);
    return { queued: true, jobPath };
  } catch (err) {
    console.warn(`[bot] Navbatga qo'shishda xato (video saqlandi): ${err?.message || err}`);
    return { error: err?.message || String(err) };
  }
}
