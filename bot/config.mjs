import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const BOT_DIR = __dirname;
export const ROOT_DIR = path.resolve(BOT_DIR, "..");

function parseEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return {};
  const raw = fs.readFileSync(filePath, "utf8");
  const out = {};
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    } else {
      const commentIdx = val.indexOf(" #");
      if (commentIdx !== -1) val = val.slice(0, commentIdx).trim();
    }
    out[key] = val;
  }
  return out;
}

function asBool(val, defaultVal = false) {
  if (val === undefined || val === null || val === "") return defaultVal;
  const low = String(val).trim().toLowerCase();
  if (["1", "true", "yes", "on"].includes(low)) return true;
  if (["0", "false", "no", "off"].includes(low)) return false;
  return defaultVal;
}

function asInt(val, defaultVal = 0) {
  const n = Number.parseInt(String(val ?? ""), 10);
  return Number.isFinite(n) ? n : defaultVal;
}

export function getConfig() {
  const fileEnv = {
    ...parseEnvFile(path.join(ROOT_DIR, ".env")),
    ...parseEnvFile(path.join(BOT_DIR, ".env")),
  };
  const read = (key, fallback = "") => {
    if (process.env[key] !== undefined && process.env[key] !== "") {
      return process.env[key];
    }
    if (fileEnv[key] !== undefined && fileEnv[key] !== "") {
      return fileEnv[key];
    }
    return fallback;
  };

  const botOverride = process.env.BOT;
  const autoPostEnabled =
    botOverride !== undefined && botOverride !== ""
      ? asBool(botOverride, true)
      : asBool(read("AUTO_POST_ENABLED", "1"), true);

  const outboxDir = path.join(BOT_DIR, "outbox");
  const stateDir = path.join(BOT_DIR, "state");
  const failedDir = path.join(stateDir, "failed");
  const tmpDir = path.join(stateDir, "tmp");
  const logsDir = path.join(BOT_DIR, "logs");

  return {
    botDir: BOT_DIR,
    rootDir: ROOT_DIR,
    outboxDir,
    stateDir,
    failedDir,
    tmpDir,
    logsDir,
    sentLogPath: path.join(stateDir, "sent.jsonl"),
    lockPath: path.join(stateDir, "worker.lock"),
    workerLogPath: path.join(logsDir, "worker.log"),
    botToken: read("TELEGRAM_BOT_TOKEN", "").trim(),
    channelId: read("TELEGRAM_CHANNEL_ID", "@bilasizmi_bu_fakt").trim(),
    autoPostEnabled,
    postLang: read("POST_LANG", "match").trim().toLowerCase(),
    postMinIntervalSec: Math.max(0, asInt(read("POST_MIN_INTERVAL_SEC", "0"), 0)),
    postSilent: asBool(read("POST_SILENT", "0"), false),
    compressIfLarge: asBool(read("COMPRESS_IF_LARGE", "1"), true),
    dryRun: asBool(read("DRY_RUN", "0"), false),
    apiBase: read("TELEGRAM_API_BASE", "https://api.telegram.org").replace(/\/+$/, ""),
  };
}

export function ensureBotDirs(cfg = getConfig()) {
  for (const dir of [cfg.outboxDir, cfg.stateDir, cfg.failedDir, cfg.tmpDir, cfg.logsDir]) {
    fs.mkdirSync(dir, { recursive: true });
  }
}
