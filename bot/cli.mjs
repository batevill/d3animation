import fs from "node:fs";
import path from "node:path";
import { buildCaption, visibleLength } from "./caption.mjs";
import { ensureBotDirs, getConfig } from "./config.mjs";
import { createOutboxJob, inferVideoContext } from "./index.mjs";
import { checkBotAndChannel, maskToken } from "./telegram.mjs";
import { runWorker } from "./worker.mjs";

const argv = process.argv.slice(2);
const cmd = (argv[0] || "status").toLowerCase();

function getFlag(name) {
  const idx = argv.indexOf(`--${name}`);
  if (idx !== -1 && argv[idx + 1] !== undefined && !argv[idx + 1].startsWith("--")) {
    return argv[idx + 1];
  }
  return null;
}
function hasFlag(name) {
  return argv.includes(`--${name}`);
}

const cfg = getConfig();
ensureBotDirs(cfg);

if (cmd === "check") {
  try {
    const { me, chat, member, canPost } = await checkBotAndChannel(cfg);
    console.log(`Bot: @${me.username} (id=${me.id})`);
    console.log(`Kanal: ${chat.title || cfg.channelId} (${cfg.channelId})`);
    console.log(`Admin holati: ${member.status} | Post yuborish huquqi: ${canPost ? "HA" : "YO'Q"}`);
    if (!canPost) process.exit(1);
  } catch (err) {
    console.error("Tekshiruv xatosi:", maskToken(err.message, cfg.botToken));
    process.exit(1);
  }
} else if (cmd === "preview") {
  const video = getFlag("video");
  if (!video) {
    console.error("Foydalanish: node bot/cli.mjs preview --video <path.mp4> [--project ...] [--lang ...]");
    process.exit(1);
  }
  const abs = path.resolve(video);
  const inferred = inferVideoContext(abs);
  const project = getFlag("project") || inferred.project;
  const lang = getFlag("lang") || inferred.lang;
  const metaPath = abs.replace(/\.mp4$/i, ".txt");
  const metaText = fs.existsSync(metaPath) ? fs.readFileSync(metaPath, "utf8") : "";
  const timeline = inferred.topic ? { topic: inferred.topic } : {};
  const caption = buildCaption({ project, lang, videoPath: abs, metaText, timeline }, cfg);
  console.log(`=== PREVIEW (${project} / ${lang}) [${visibleLength(caption)}/1024] ===\n`);
  console.log(caption);
} else if (cmd === "send") {
  const video = getFlag("video");
  if (!video) {
    console.error("Foydalanish: node bot/cli.mjs send --video <path.mp4> [--project ...] [--lang ...] [--force]");
    process.exit(1);
  }
  const force = hasFlag("force") || process.env.FORCE === "1";
  await createOutboxJob({
    project: getFlag("project"),
    lang: getFlag("lang"),
    videoPath: video,
    force,
  });
  const res = await runWorker({ echo: true });
  if (res.failedCount > 0) process.exit(1);
} else if (cmd === "retry") {
  const failedFiles = fs.readdirSync(cfg.failedDir).filter((f) => f.endsWith(".json")).sort();
  if (failedFiles.length === 0) {
    console.log("Qayta yuboriladigan xatoli job yo'q.");
  } else {
    for (const f of failedFiles) {
      const src = path.join(cfg.failedDir, f);
      const dst = path.join(cfg.outboxDir, f);
      const job = JSON.parse(fs.readFileSync(src, "utf8"));
      delete job.error;
      delete job.failedAt;
      fs.writeFileSync(dst, JSON.stringify(job, null, 2));
      fs.unlinkSync(src);
    }
    console.log(`${failedFiles.length} ta job outbox/ ga qaytarildi. Yuborilmoqda...`);
    const res = await runWorker({ echo: true });
    if (res.failedCount > 0) process.exit(1);
  }
} else if (cmd === "status") {
  const outboxCount = fs.readdirSync(cfg.outboxDir).filter((f) => f.endsWith(".json")).length;
  const failedFiles = fs.readdirSync(cfg.failedDir).filter((f) => f.endsWith(".json")).sort();
  const sentLines = fs.existsSync(cfg.sentLogPath)
    ? fs.readFileSync(cfg.sentLogPath, "utf8").split(/\r?\n/).filter((l) => l.trim())
    : [];
  console.log(`Kanal: ${cfg.channelId} | AUTO_POST=${cfg.autoPostEnabled ? "ON" : "OFF"} | DRY_RUN=${cfg.dryRun ? "ON" : "OFF"}`);
  console.log(`Navbat (outbox): ${outboxCount} | Xatolar (failed): ${failedFiles.length} | Yuborilgan (sent): ${sentLines.length}`);
  if (failedFiles.length > 0) {
    console.log("Oxirgi xatolar:", failedFiles.slice(-3).join(", "));
  }
  if (sentLines.length > 0) {
    console.log("\nOxirgi yuborilgan postlar:");
    for (const line of sentLines.slice(-5)) {
      try {
        const r = JSON.parse(line);
        console.log(`  - [${r.project}/${r.lang}] ${path.basename(r.videoPath)} -> ${r.postUrl} (${r.sentAt})`);
      } catch {
        // skip
      }
    }
  }
} else {
  console.error(`Noma'lum buyruq: ${cmd}. Mavjud: check | preview | send | retry | status`);
  process.exit(1);
}
