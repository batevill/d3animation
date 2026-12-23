import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { exportNodeCanvasVideo } from "../../../shared/exportNodeCanvas.mjs";
import { publishVideo } from "../../../bot/index.mjs";
import { generateSpotFrames, loadCatalog } from "./generate_scene.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectDir = path.resolve(__dirname, "..");
const rootDir = path.resolve(projectDir, "..", "..");
const rendererPath = new URL("../src/nodeRenderer.js", import.meta.url).href;
const queueStatePath = path.join(projectDir, "assets", "queue_state.json");
const packsQueuePath = path.join(projectDir, "assets", "packs_queue.json");
const packsManifestPath = path.join(projectDir, "data", "packs_manifest.json");

// CLI:
//   node projects/spot-difference/scripts/render.mjs --scene kitchen --lang uz --seed 101
//   node projects/spot-difference/scripts/render.mjs --packs --lang uz
//   node projects/spot-difference/scripts/render.mjs --packs --pack 3 --lang en
//   node projects/spot-difference/scripts/render.mjs --packs --status --lang uz
const argv = process.argv.slice(2);
let sceneArg = "auto";
let packArg = null;
let langArg = "uz";
let duration = 15.0;
let seedArg = null;
let outName = "";
let queueMode = false;
let packsMode = false;
let listOnly = false;
let showStatus = false;
let resetQueue = false;

for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  const low = a.toLowerCase();
  if (a === "--scene" && argv[i + 1]) sceneArg = argv[++i].toLowerCase();
  else if (a === "--pack" && argv[i + 1]) packArg = argv[++i];
  else if (a === "--lang" && argv[i + 1]) langArg = argv[++i].toLowerCase();
  else if (a === "--duration" && argv[i + 1]) duration = parseFloat(argv[++i]) || 15.0;
  else if (a === "--seed" && argv[i + 1]) seedArg = parseInt(argv[++i], 10);
  else if (a === "--out-name" && argv[i + 1]) outName = argv[++i];
  else if (a === "--queue") queueMode = true;
  else if (a === "--packs") packsMode = true;
  else if (a === "--list") listOnly = true;
  else if (a === "--status") showStatus = true;
  else if (a === "--reset") resetQueue = true;
  else if (["uz", "en", "all"].includes(low)) langArg = low;
}

const langs = langArg === "all" ? ["uz", "en"] : [langArg === "en" ? "en" : "uz"];

function loadQueue(filePath) {
  if (!fs.existsSync(filePath)) {
    return { uz: { index: 0, cycle: 1 }, en: { index: 0, cycle: 1 } };
  }
  try {
    const data = JSON.parse(fs.readFileSync(filePath, "utf8"));
    return {
      uz: data.uz || { index: 0, cycle: 1 },
      en: data.en || { index: 0, cycle: 1 },
    };
  } catch {
    return { uz: { index: 0, cycle: 1 }, en: { index: 0, cycle: 1 } };
  }
}

function saveQueue(filePath, state) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(state, null, 2));
}

function formatStamp(d = new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  return (
    `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_` +
    `${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`
  );
}

if (packsMode) {
  // Automatically import any new images dropped into `spot differense image/`
  const impRes = spawnSync(
    "python3",
    [path.join(__dirname, "import_user_images.py"), "--incremental"],
    { stdio: "inherit" }
  );
  if (impRes.status !== 0) process.exit(impRes.status ?? 1);

  const manifest = JSON.parse(fs.readFileSync(packsManifestPath, "utf8"));
  const packs = manifest.packs || [];
  if (!packs.length) {
    console.error("No puzzle packs found in spot differense image/");
    process.exit(1);
  }

  if (listOnly) {
    console.log(`Available imported puzzle packs (${packs.length}):`);
    for (const p of packs) {
      const dc = p.diffCount ? `${p.diffCount} diffs` : "? diffs";
      console.log(`  #${String(p.index).padStart(2, "0")} ${p.id.padEnd(38)} [${dc}] (${p.sourceFile})`);
    }
    process.exit(0);
  }

  if (resetQueue) {
    const state = loadQueue(packsQueuePath);
    for (const l of langs) {
      state[l] = { index: 0, cycle: 1 };
      console.log(`Reset ${l.toUpperCase()} image-pack queue to #1 (${packs[0].id}).`);
    }
    saveQueue(packsQueuePath, state);
    process.exit(0);
  }

  if (showStatus) {
    const state = loadQueue(packsQueuePath);
    for (const l of langs) {
      const q = state[l];
      const nextP = packs[q.index % packs.length];
      console.log(
        `[${l.toUpperCase()}] Cycle ${q.cycle} — Next: #${(q.index % packs.length) + 1}/${packs.length} (${nextP.id})`
      );
    }
    process.exit(0);
  }

  const outDir = path.join(projectDir, "out");
  fs.mkdirSync(outDir, { recursive: true });

  for (const lang of langs) {
    const state = loadQueue(packsQueuePath);
    let chosenPack;
    const isExplicit = packArg !== null;
    if (isExplicit) {
      const num = parseInt(packArg, 10);
      chosenPack =
        (!Number.isNaN(num) && packs.find((p) => p.index === num)) ||
        packs.find((p) => p.id === packArg) ||
        packs[0];
    } else {
      chosenPack = packs[state[lang].index % packs.length];
    }

    const seed = Number.isFinite(seedArg) && seedArg !== null ? seedArg : chosenPack.index * 17 + 101;
    console.log(
      `\n=== Rendering SPOT IMAGE PACK (${lang.toUpperCase()}, #${chosenPack.index}/${packs.length} ${chosenPack.id}, diffs=${chosenPack.diffCount || "?"}) ===`
    );

    fs.copyFileSync(chosenPack.frameA, path.join(outDir, "frame_a.png"));
    fs.copyFileSync(chosenPack.frameB, path.join(outDir, "frame_b.png"));

    const numPad = String(chosenPack.index).padStart(3, "0");
    const outStem = outName || `${numPad}_${chosenPack.id}`;
    const metaJsonPath = path.join(outDir, "scene_meta.json");
    fs.writeFileSync(
      metaJsonPath,
      JSON.stringify(
        {
          sceneId: chosenPack.id,
          sceneTitle: {},
          diffCount: chosenPack.diffCount,
          sourcePack: true,
          frameA: chosenPack.frameA,
          frameB: chosenPack.frameB,
          diffsUz: [],
          diffsEn: [],
        },
        null,
        2
      )
    );

    const buildAudioScript = path.join(__dirname, "build_audio.py");
    const audioRes = spawnSync(
      "python3",
      [
        buildAudioScript,
        "--scene", chosenPack.id,
        "--lang", lang,
        "--duration", String(duration),
        "--seed", String(seed),
        "--meta-json", metaJsonPath,
        "--out-stem", outStem,
        "--out-subdir", "spot_img",
      ],
      { stdio: "inherit" }
    );
    if (audioRes.status !== 0) process.exit(audioRes.status ?? 1);

    const timelinePath = path.join(projectDir, "assets", "timeline.json");
    const timeline = JSON.parse(fs.readFileSync(timelinePath, "utf8"));
    const outAudioPath = path.join(outDir, "audio.wav");
    const outVideoPath = path.join(rootDir, "videos", "spot_img", lang, `${outStem}.mp4`);

    await exportNodeCanvasVideo({
      rendererPath,
      exportName: "renderSpotNodeFrame",
      timelinePath,
      outVideoPath,
      outAudioPath,
      fps: 30,
      width: 1080,
      height: 1920,
      preset: "veryfast",
      crf: 18,
    });

    if (!isExplicit) {
      const qIdx = state[lang].index;
      const nextIdx = (qIdx + 1) % packs.length;
      const nextCycle = nextIdx === 0 ? state[lang].cycle + 1 : state[lang].cycle;
      state[lang] = { index: nextIdx, cycle: nextCycle };
      saveQueue(packsQueuePath, state);
      console.log(
        `Image queue advanced [${lang.toUpperCase()}]: next is #${nextIdx + 1}/${packs.length} (${packs[nextIdx].id}), cycle ${nextCycle}`
      );
    }

    await publishVideo({
      project: "spot-difference",
      lang,
      videoPath: outVideoPath,
      timeline,
    });
  }
  process.exit(0);
}

// --- Built-in 2.5D Layered Scenes mode ---
const catalog = loadCatalog();
const sceneIds = catalog.scenes.map((s) => s.id);

if (listOnly) {
  console.log("Available Spot-the-Difference scenes (" + sceneIds.length + "):");
  for (const s of catalog.scenes) {
    console.log(`  - ${s.id.padEnd(10)} (${s.title.uz} / ${s.title.en})`);
  }
  process.exit(0);
}

if (resetQueue) {
  const state = loadQueue(queueStatePath);
  for (const l of langs) {
    state[l] = { index: 0, cycle: 1 };
    console.log(`Reset ${l.toUpperCase()} queue to #1 (${sceneIds[0]}).`);
  }
  saveQueue(queueStatePath, state);
  process.exit(0);
}

if (showStatus) {
  const state = loadQueue(queueStatePath);
  for (const l of langs) {
    const q = state[l];
    const nextScene = sceneIds[q.index % sceneIds.length];
    console.log(
      `[${l.toUpperCase()}] Cycle ${q.cycle} — Next: #${(q.index % sceneIds.length) + 1}/${sceneIds.length} (${nextScene})`
    );
  }
  process.exit(0);
}

const outDir = path.join(projectDir, "out");
fs.mkdirSync(outDir, { recursive: true });

for (const lang of langs) {
  const state = loadQueue(queueStatePath);
  let chosenScene = sceneArg;
  const qIndex = state[lang].index;
  const qCycle = state[lang].cycle;

  if (queueMode) {
    chosenScene = sceneIds[qIndex % sceneIds.length];
  } else if (chosenScene === "auto" || !sceneIds.includes(chosenScene)) {
    const pickIdx = seedArg ? Math.abs(seedArg) % sceneIds.length : Math.floor(Math.random() * sceneIds.length);
    chosenScene = sceneIds[pickIdx];
  }

  const seed =
    Number.isFinite(seedArg) && seedArg !== null
      ? seedArg
      : queueMode
        ? qCycle * 1000 + (qIndex % sceneIds.length) * 37 + (lang === "en" ? 500 : 100)
        : Math.floor(Math.random() * 90000) + 10000;

  console.log(`\n=== Rendering SPOT DIFFERENCE (${lang.toUpperCase()}, scene=${chosenScene}, seed=${seed}) ===`);

  const meta = await generateSpotFrames({ sceneId: chosenScene, seed, outDir });
  const outStem = outName || `spot_${formatStamp()}_${chosenScene}`;
  const metaJsonPath = path.join(outDir, "scene_meta.json");
  fs.writeFileSync(metaJsonPath, JSON.stringify(meta, null, 2));

  const buildAudioScript = path.join(__dirname, "build_audio.py");
  const audioRes = spawnSync(
    "python3",
    [
      buildAudioScript,
      "--scene", chosenScene,
      "--lang", lang,
      "--duration", String(duration),
      "--seed", String(seed),
      "--meta-json", metaJsonPath,
      "--out-stem", outStem,
    ],
    { stdio: "inherit" }
  );
  if (audioRes.status !== 0) {
    process.exit(audioRes.status ?? 1);
  }

  const timelinePath = path.join(projectDir, "assets", "timeline.json");
  const timeline = JSON.parse(fs.readFileSync(timelinePath, "utf8"));
  const outAudioPath = path.join(outDir, "audio.wav");
  const outVideoPath = path.join(rootDir, "videos", "spot", lang, `${outStem}.mp4`);

  await exportNodeCanvasVideo({
    rendererPath,
    exportName: "renderSpotNodeFrame",
    timelinePath,
    outVideoPath,
    outAudioPath,
    fps: 30,
    width: 1080,
    height: 1920,
    preset: "veryfast",
    crf: 18,
  });

  if (queueMode) {
    const nextIdx = (qIndex + 1) % sceneIds.length;
    const nextCycle = nextIdx === 0 ? qCycle + 1 : qCycle;
    state[lang] = { index: nextIdx, cycle: nextCycle };
    saveQueue(queueStatePath, state);
    console.log(`Queue advanced [${lang.toUpperCase()}]: next is #${nextIdx + 1}/${sceneIds.length} (${sceneIds[nextIdx]}), cycle ${nextCycle}`);
  }

  await publishVideo({
    project: "spot-difference",
    lang,
    videoPath: outVideoPath,
    timeline,
  });
}
