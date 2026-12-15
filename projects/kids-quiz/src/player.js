import { renderCalmQuizBackdrop, renderQuizFrame } from "./quizScene.js";
import fallbackTimeline from "../assets/timeline.json";

const params = new URLSearchParams(window.location.search);
const isExport = params.get("export") === "1";

if (isExport) {
  document.body.classList.add("export-mode");
}

const canvas = document.getElementById("world-canvas");
const ctx = canvas.getContext("2d", isExport ? { willReadFrequently: true } : undefined);

function resize() {
  if (isExport) {
    canvas.width = 1080;
    canvas.height = 1920;
  } else {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
}
resize();
window.addEventListener("resize", resize);

window.__DURATION = fallbackTimeline.duration;
window.__renderAt = (t) => renderQuizFrame(ctx, t, fallbackTimeline);

if (isExport) {
  renderQuizFrame(ctx, 0, fallbackTimeline);
  window.__READY = true;
} else {
  startLiveQuizPlayer();
}

async function startLiveQuizPlayer() {
  const rawTopic = params.get("topic") || "colors";
  const topic = ["animals", "fruits"].includes(rawTopic) ? rawTopic : "colors";
  const lang = params.get("lang") === "en" ? "en" : "uz";
  const count = params.get("count") || (topic === "animals" ? "5" : "4");
  const pool = params.get("pool") || (topic === "colors" ? "core" : "all");
  const scene = params.get("scene") || "random";
  const fixedObjects = params.get("fixedObjects") === "1" ? "1" : "0";
  let seed = params.get("seed") || "";

  const overlay = document.getElementById("status-overlay");
  const overlayTitle = document.getElementById("overlay-title");
  const manualPlayBtn = document.getElementById("manual-play-btn");
  const replayBtn = document.getElementById("replay-btn");
  const rerollBtn = document.getElementById("reroll-btn");
  const seedBadge = document.getElementById("seed-badge");
  const backBtn = document.getElementById("back-btn");
  const hubBtn = document.getElementById("hub-btn");

  if (backBtn) {
    backBtn.href = `./index.html?topic=${topic}`;
  }
  if (lang === "en") {
    if (hubBtn) hubBtn.textContent = "Categories";
    if (backBtn) backBtn.textContent = "← Back";
    replayBtn.textContent = "Replay";
    rerollBtn.textContent = "New Random";
    manualPlayBtn.textContent = "▶ Play";
  }

  let activeTimeline = null;
  let audioEl = null;
  let idleClock = 0;
  let lastNow = performance.now();

  function frameLoop(now) {
    const dt = Math.min(0.05, (now - lastNow) / 1000);
    lastNow = now;
    idleClock += dt;

    if (activeTimeline && audioEl) {
      const t = audioEl.currentTime || 0;
      renderQuizFrame(ctx, t, activeTimeline);
    } else {
      renderCalmQuizBackdrop(ctx, idleClock);
    }
    requestAnimationFrame(frameLoop);
  }
  requestAnimationFrame(frameLoop);

  async function loadAndPlay(forceNewSeed = false) {
    if (audioEl) {
      audioEl.pause();
      audioEl = null;
    }
    overlay.classList.remove("hidden");
    manualPlayBtn.classList.add("hidden");
    overlayTitle.textContent =
      topic === "animals"
        ? lang === "en"
          ? "Generating random animals & audio..."
          : "Tasodifiy hayvonlar va ovoz tayyorlanmoqda..."
        : topic === "fruits"
          ? lang === "en"
            ? "Generating random fruits & counting audio..."
            : "Mevalar va sanash ovozi tayyorlanmoqda..."
          : lang === "en"
            ? "Generating random colors & audio..."
            : "Tasodifiy ranglar va ovoz tayyorlanmoqda...";

    if (forceNewSeed) {
      seed = String(Math.floor(Math.random() * 90000) + 10000);
    }

    const q = new URLSearchParams({
      topic,
      lang,
      count,
      pool,
      scene,
      fixedObjects,
    });
    if (seed) q.set("seed", seed);

    const resp = await fetch(`/api/quiz-build?${q.toString()}`);
    if (!resp.ok) throw new Error(await resp.text());
    const data = await resp.json();
    activeTimeline = data.timeline;
    seed = String(activeTimeline.seed);

    const names = activeTimeline.picks.map((p) => (lang === "en" ? p.en : p.uz)).join(" • ");
    seedBadge.textContent = `${activeTimeline.sceneId || "nature"} • ${names}`;

    audioEl = new Audio(`${data.audioUrl}?v=${Date.now()}`);
    try {
      await audioEl.play();
      overlay.classList.add("hidden");
    } catch {
      overlayTitle.textContent = lang === "en" ? "Ready to play!" : "O‘ynashga tayyor!";
      manualPlayBtn.classList.remove("hidden");
    }
  }

  manualPlayBtn.addEventListener("click", async () => {
    if (!audioEl) return;
    await audioEl.play();
    overlay.classList.add("hidden");
  });

  replayBtn.addEventListener("click", async () => {
    if (!audioEl) return;
    audioEl.currentTime = 0;
    await audioEl.play();
    overlay.classList.add("hidden");
  });

  rerollBtn.addEventListener("click", () => {
    loadAndPlay(true).catch((err) => {
      overlayTitle.textContent = err.message;
    });
  });

  loadAndPlay(false).catch((err) => {
    overlayTitle.textContent = `${lang === "en" ? "Error" : "Xatolik"}: ${err.message}`;
  });
}
