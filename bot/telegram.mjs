import { spawnSync } from "node:child_process";
import dns from "node:dns";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";

// Node 22 Happy Eyeballs (autoSelectFamily) times out when IPv6 is unreachable (ENETUNREACH)
dns.setDefaultResultOrder("ipv4first");
net.setDefaultAutoSelectFamily(false);

const MAX_DIRECT_BYTES = 49 * 1024 * 1024;
const TARGET_COMPRESSED_BITS = 46 * 1024 * 1024 * 8;
const RETRY_DELAYS_MS = [5000, 30000, 120000];

export function maskToken(text, token) {
  const s = String(text ?? "");
  if (!token) return s;
  return s.split(token).join("***");
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function callTelegram(cfg, method, payload, { isForm = false, timeoutMs = 120000 } = {}) {
  if (!cfg.botToken) {
    throw new Error("TELEGRAM_BOT_TOKEN kiritilmagan (bot/.env ni tekshiring)");
  }
  const url = `${cfg.apiBase}/bot${cfg.botToken}/${method}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: isForm ? undefined : { "Content-Type": "application/json" },
      body: isForm ? payload : JSON.stringify(payload),
      signal: controller.signal,
    });
    const text = await res.text();
    let json;
    try {
      json = JSON.parse(text);
    } catch {
      const err = new Error(`Telegram HTTP ${res.status}: ${maskToken(text.slice(0, 200), cfg.botToken)}`);
      err.statusCode = res.status;
      err.retryable = res.status >= 500 || res.status === 429;
      throw err;
    }

    if (!json.ok) {
      const code = json.error_code || res.status;
      const err = new Error(`Telegram API ${code}: ${maskToken(json.description || "Unknown error", cfg.botToken)}`);
      err.statusCode = code;
      err.retryAfterSec = json.parameters?.retry_after || 0;
      err.retryable = code === 429 || code >= 500;
      throw err;
    }
    return json.result;
  } catch (err) {
    if (err.name === "AbortError") {
      const te = new Error(`Telegram API timeout (${Math.round(timeoutMs / 1000)}s)`);
      te.retryable = true;
      throw te;
    }
    if (err.statusCode === undefined) {
      err.retryable = true;
      const causeCode = err.cause?.code || err.cause?.errors?.[0]?.code || "";
      const detail = causeCode ? `${err.message} (${causeCode})` : err.message;
      err.message = maskToken(detail, cfg.botToken);
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export async function checkBotAndChannel(cfg) {
  const me = await callTelegram(cfg, "getMe", {}, { timeoutMs: 15000 });
  const chat = await callTelegram(cfg, "getChat", { chat_id: cfg.channelId }, { timeoutMs: 15000 });
  const member = await callTelegram(
    cfg,
    "getChatMember",
    { chat_id: cfg.channelId, user_id: me.id },
    { timeoutMs: 15000 }
  );
  const canPost =
    member.status === "creator" ||
    (member.status === "administrator" && member.can_post_messages !== false);
  return { me, chat, member, canPost };
}

function probeDurationSec(videoPath) {
  const res = spawnSync(
    "ffprobe",
    ["-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", videoPath],
    { encoding: "utf8" }
  );
  const parsed = Number.parseFloat(String(res.stdout || "").trim());
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

function prepareUploadFile(job, cfg) {
  const stat = fs.statSync(job.videoPath);
  if (stat.size <= MAX_DIRECT_BYTES) {
    return { uploadPath: job.videoPath, cleanup: () => {}, compressed: false };
  }
  const mb = (stat.size / (1024 * 1024)).toFixed(1);
  if (!cfg.compressIfLarge) {
    const err = new Error(`file too large: ${mb} MB (Telegram limit 50 MB)`);
    err.retryable = false;
    throw err;
  }

  const dur = Number(job.duration) || probeDurationSec(job.videoPath) || 180;
  const audioKbps = 96;
  const totalKbps = Math.max(250, Math.floor(TARGET_COMPRESSED_BITS / dur / 1000));
  const videoKbps = Math.max(150, totalKbps - audioKbps);

  fs.mkdirSync(cfg.tmpDir, { recursive: true });
  const tmpOut = path.join(cfg.tmpDir, `tg_${process.pid}_${Date.now()}.mp4`);

  const ff = spawnSync(
    "ffmpeg",
    [
      "-y",
      "-i",
      job.videoPath,
      "-c:v",
      "libx264",
      "-preset",
      "veryfast",
      "-b:v",
      `${videoKbps}k`,
      "-maxrate",
      `${Math.round(videoKbps * 1.2)}k`,
      "-bufsize",
      `${videoKbps * 2}k`,
      "-pix_fmt",
      "yuv420p",
      "-movflags",
      "+faststart",
      "-c:a",
      "aac",
      "-b:a",
      `${audioKbps}k`,
      tmpOut,
      "-loglevel",
      "error",
    ],
    { encoding: "utf8" }
  );

  if (ff.status !== 0 || !fs.existsSync(tmpOut)) {
    if (fs.existsSync(tmpOut)) fs.unlinkSync(tmpOut);
    const err = new Error(`ffmpeg siqishda xato (${mb} MB): ${ff.stderr || "exit " + ff.status}`);
    err.retryable = false;
    throw err;
  }

  const compSize = fs.statSync(tmpOut).size;
  if (compSize > 50 * 1024 * 1024) {
    fs.unlinkSync(tmpOut);
    const err = new Error(`compressed file still too large: ${(compSize / (1024 * 1024)).toFixed(1)} MB`);
    err.retryable = false;
    throw err;
  }

  return {
    uploadPath: tmpOut,
    compressed: true,
    cleanup: () => {
      try {
        if (fs.existsSync(tmpOut)) fs.unlinkSync(tmpOut);
      } catch {
        // ignore temp cleanup failure
      }
    },
  };
}

export async function sendVideoWithRetry(job, captionHtml, cfg) {
  const { uploadPath, cleanup } = prepareUploadFile(job, cfg);
  try {
    let attempt = 0;
    while (true) {
      try {
        const blob = await fs.openAsBlob(uploadPath, { type: "video/mp4" });
        const form = new FormData();
        form.append("chat_id", cfg.channelId);
        form.append("video", blob, path.basename(job.videoPath));
        form.append("caption", captionHtml);
        form.append("parse_mode", "HTML");
        form.append("supports_streaming", "true");
        if (Number(job.width) > 0) form.append("width", String(Math.round(job.width)));
        if (Number(job.height) > 0) form.append("height", String(Math.round(job.height)));
        if (Number(job.duration) > 0) form.append("duration", String(Math.round(job.duration)));
        if (cfg.postSilent) form.append("disable_notification", "true");

        return await callTelegram(cfg, "sendVideo", form, { isForm: true, timeoutMs: 300000 });
      } catch (err) {
        if (!err.retryable || attempt >= RETRY_DELAYS_MS.length) {
          throw err;
        }
        const waitMs =
          err.statusCode === 429 && err.retryAfterSec > 0
            ? (err.retryAfterSec + 1) * 1000
            : RETRY_DELAYS_MS[attempt];
        attempt++;
        await sleep(waitMs);
      }
    }
  } finally {
    cleanup();
  }
}
