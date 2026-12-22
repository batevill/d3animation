import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildCaption, visibleLength } from "./caption.mjs";
import { ensureBotDirs, getConfig } from "./config.mjs";
import { maskToken, sendVideoWithRetry } from "./telegram.mjs";

function appendLog(cfg, msg, echo = false) {
  const line = `[${new Date().toISOString()}] ${maskToken(msg, cfg.botToken)}`;
  try {
    fs.appendFileSync(cfg.workerLogPath, `${line}\n`, "utf8");
  } catch {
    // ignore log write failure
  }
  if (echo) console.log(line);
}

function isPidAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    return err?.code === "EPERM";
  }
}

export function isWorkerRunning(cfg = getConfig()) {
  if (!fs.existsSync(cfg.lockPath)) return false;
  try {
    const lock = JSON.parse(fs.readFileSync(cfg.lockPath, "utf8"));
    return isPidAlive(Number(lock.pid));
  } catch {
    return false;
  }
}

function acquireLock(cfg) {
  for (let i = 0; i < 2; i++) {
    try {
      const fd = fs.openSync(cfg.lockPath, "wx");
      fs.writeFileSync(fd, JSON.stringify({ pid: process.pid, startedAt: new Date().toISOString() }));
      fs.closeSync(fd);
      return true;
    } catch (err) {
      if (err?.code !== "EEXIST") throw err;
      if (isWorkerRunning(cfg)) return false;
      try {
        fs.unlinkSync(cfg.lockPath);
      } catch {
        return false;
      }
    }
  }
  return false;
}

function releaseLock(cfg) {
  try {
    if (fs.existsSync(cfg.lockPath)) {
      const lock = JSON.parse(fs.readFileSync(cfg.lockPath, "utf8"));
      if (Number(lock.pid) === process.pid) {
        fs.unlinkSync(cfg.lockPath);
      }
    }
  } catch {
    // ignore
  }
}

function loadSentHashes(cfg) {
  const seen = new Set();
  if (!fs.existsSync(cfg.sentLogPath)) return seen;
  const lines = fs.readFileSync(cfg.sentLogPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    if (!line.trim()) continue;
    try {
      const row = JSON.parse(line);
      if (row.sha256) seen.add(row.sha256);
    } catch {
      // skip malformed line
    }
  }
  return seen;
}

function buildPostUrl(channelId, messageId) {
  if (!messageId) return "";
  if (channelId.startsWith("@")) {
    return `https://t.me/${channelId.slice(1)}/${messageId}`;
  }
  return `message_id:${messageId}`;
}

export async function runWorker({ echo = false } = {}) {
  const cfg = getConfig();
  ensureBotDirs(cfg);

  if (!acquireLock(cfg)) {
    return { skipped: true, reason: "worker already running" };
  }

  let sentCount = 0;
  let failedCount = 0;

  try {
    const sentHashes = loadSentHashes(cfg);

    while (true) {
      const files = fs
        .readdirSync(cfg.outboxDir)
        .filter((f) => f.endsWith(".json"))
        .sort();
      if (files.length === 0) break;

      const fileName = files[0];
      const jobPath = path.join(cfg.outboxDir, fileName);
      let job;
      try {
        job = JSON.parse(fs.readFileSync(jobPath, "utf8"));
      } catch (err) {
        appendLog(cfg, `Buzilgan job (${fileName}): ${err.message}`, echo);
        fs.renameSync(jobPath, path.join(cfg.failedDir, fileName));
        failedCount++;
        continue;
      }

      if (!fs.existsSync(job.videoPath)) {
        job.error = `Video fayl topilmadi: ${job.videoPath}`;
        job.failedAt = new Date().toISOString();
        fs.writeFileSync(path.join(cfg.failedDir, fileName), JSON.stringify(job, null, 2));
        fs.unlinkSync(jobPath);
        appendLog(cfg, job.error, echo);
        failedCount++;
        continue;
      }

      if (!job.force && job.sha256 && sentHashes.has(job.sha256)) {
        fs.unlinkSync(jobPath);
        appendLog(cfg, `Dublikat o'tkazib yuborildi (${path.basename(job.videoPath)})`, echo);
        continue;
      }

      const caption = buildCaption(job, cfg);
      const visLen = visibleLength(caption);

      if (cfg.dryRun) {
        appendLog(
          cfg,
          `[DRY_RUN] ${job.project}/${job.lang} | ${path.basename(job.videoPath)} | caption=${visLen}/1024\n${caption}`,
          echo
        );
        fs.unlinkSync(jobPath);
        sentCount++;
        continue;
      }

      try {
        const res = await sendVideoWithRetry(job, caption, cfg);
        const postUrl = buildPostUrl(cfg.channelId, res.message_id);
        const record = {
          sha256: job.sha256,
          videoPath: job.videoPath,
          project: job.project,
          lang: job.lang,
          message_id: res.message_id,
          postUrl,
          sentAt: new Date().toISOString(),
        };
        fs.appendFileSync(cfg.sentLogPath, `${JSON.stringify(record)}\n`, "utf8");
        if (job.sha256) sentHashes.add(job.sha256);
        fs.unlinkSync(jobPath);
        sentCount++;
        appendLog(cfg, `Yuborildi: ${path.basename(job.videoPath)} -> ${postUrl}`, echo);

        if (cfg.postMinIntervalSec > 0) {
          const remaining = fs.readdirSync(cfg.outboxDir).filter((f) => f.endsWith(".json"));
          if (remaining.length > 0) {
            await new Promise((r) => setTimeout(r, cfg.postMinIntervalSec * 1000));
          }
        }
      } catch (err) {
        job.error = maskToken(err.message, cfg.botToken);
        job.failedAt = new Date().toISOString();
        fs.writeFileSync(path.join(cfg.failedDir, fileName), JSON.stringify(job, null, 2));
        fs.unlinkSync(jobPath);
        failedCount++;
        appendLog(cfg, `XATO (${path.basename(job.videoPath)}): ${job.error}`, echo);
      }
    }
  } finally {
    releaseLock(cfg);
  }

  return { sentCount, failedCount };
}

if (path.resolve(process.argv[1] || "") === fileURLToPath(import.meta.url)) {
  const echo = process.argv.includes("--echo");
  runWorker({ echo })
    .then((res) => {
      if (echo && res) {
        console.log(`[bot] Worker yakunlandi: yuborildi=${res.sentCount ?? 0}, xato=${res.failedCount ?? 0}`);
      }
    })
    .catch((err) => {
      console.error("[bot] Worker fatal error:", err?.message || err);
      process.exit(1);
    });
}
