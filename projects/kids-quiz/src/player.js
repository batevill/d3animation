import { renderCalmQuizBackdrop, renderQuizFrame } from "./quizScene.js";
import fallbackTimeline from "../assets/timeline.json";
import { fetchProtectedAudioBuffer, installBrowserViewGuard, setButtonLoading } from "../../../shared/browserGuard.js";
import { mountPlayerLangSwitch, resolveStudioLang } from "../../../shared/studioLang.js";
import { resizeCanvasHiDpi } from "../../../shared/tvMode.js";

const params = new URLSearchParams(window.location.search);
const isExport = params.get("export") === "1";

if (isExport) {
  document.body.classList.add("export-mode");
}

const canvas = document.getElementById("world-canvas");
const ctx = canvas.getContext("2d", isExport ? { willReadFrequently: true } : undefined);

function resize() {
  resizeCanvasHiDpi(canvas, ctx, isExport, 1080, 1920);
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
  const lang = resolveStudioLang(params);
  const count = params.get("count") || (topic === "animals" ? "5" : "4");
  const pool = params.get("pool") || (topic === "colors" ? "core" : "all");
  const scene = params.get("scene") || "random";
  const fixedObjects = params.get("fixedObjects") === "1" ? "1" : "0";
  let seed = params.get("seed") || "";

  const overlay = document.getElementById("status-overlay");
  const overlaySpinner = document.getElementById("overlay-spinner");
  const overlayTitle = document.getElementById("overlay-title");
  const manualPlayBtn = document.getElementById("manual-play-btn");
  const replayBtn = document.getElementById("replay-btn");
  const rerollBtn = document.getElementById("reroll-btn");
  const seedBadge = document.getElementById("seed-badge");
  const backBtn = document.getElementById("back-btn");
  const hubBtn = document.getElementById("hub-btn");

  if (backBtn) {
    backBtn.href = `./index.html?topic=${topic}&lang=${lang}`;
  }
  if (lang === "en") {
    if (hubBtn) hubBtn.textContent = "Categories";
    if (backBtn) backBtn.textContent = "← Back";
    replayBtn.textContent = "Replay";
    rerollBtn.textContent = "New Random";
    manualPlayBtn.textContent = "▶ Play";
  }
  mountPlayerLangSwitch(lang);

  let activeTimeline = null;
  let audioCtx = null;
  let decodedBuffer = null;
  let sourceNode = null;
  let playStartedAt = 0;
  let pausedOffset = 0;
  let isPlayingAudio = false;
  let loadSeq = 0;
  let idleClock = 0;
  let lastNow = performance.now();

  function ensureAudioCtx() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      audioCtx = new Ctx();
    }
    return audioCtx;
  }

  function getPlaybackTime() {
    if (!decodedBuffer) return 0;
    if (!isPlayingAudio || !audioCtx) return pausedOffset;
    return Math.min(decodedBuffer.duration, Math.max(0, audioCtx.currentTime - playStartedAt));
  }

  function stopAudioSource() {
    if (sourceNode) {
      sourceNode.onended = null;
      try {
        sourceNode.stop();
      } catch {
        // already stopped
      }
      sourceNode.disconnect();
      sourceNode = null;
    }
  }

  function pauseAudio() {
    if (!isPlayingAudio) return;
    pausedOffset = getPlaybackTime();
    isPlayingAudio = false;
    stopAudioSource();
  }

  async function startAudioAt(offsetSec = 0) {
    if (!decodedBuffer) return false;
    const ctxAudio = ensureAudioCtx();
    if (ctxAudio.state === "suspended") {
      await ctxAudio.resume();
    }
    if (ctxAudio.state !== "running") return false;
    stopAudioSource();
    const safeOffset = Math.max(0, Math.min(decodedBuffer.duration - 0.02, offsetSec));
    const src = ctxAudio.createBufferSource();
    src.buffer = decodedBuffer;
    src.connect(ctxAudio.destination);
    pausedOffset = safeOffset;
    playStartedAt = ctxAudio.currentTime - safeOffset;
    isPlayingAudio = true;
    src.onended = () => {
      if (isPlayingAudio && getPlaybackTime() >= decodedBuffer.duration - 0.05) {
        isPlayingAudio = false;
        pausedOffset = 0;
      }
    };
    src.start(0, safeOffset);
    sourceNode = src;
    return true;
  }

  const guard = installBrowserViewGuard({
    sessionLabel: "QUIZ",
    lang,
    onFocusLost: pauseAudio,
    onResumeRequest: () => {
      if (decodedBuffer && overlay.classList.contains("hidden")) {
        startAudioAt(pausedOffset).catch(() => {});
      }
    },
    onPlayPause: () => {
      if (!manualPlayBtn.classList.contains("hidden")) {
        manualPlayBtn.click();
      } else if (isPlayingAudio) {
        pauseAudio();
      } else if (decodedBuffer) {
        startAudioAt(pausedOffset || 0).catch(() => {});
      }
    },
  });

  const topBar = document.querySelector(".top-bar");

  function frameLoop(now) {
    const dt = Math.min(0.05, (now - lastNow) / 1000);
    lastNow = now;
    idleClock += dt;

    if (activeTimeline && decodedBuffer) {
      activeTimeline._safeTop = topBar ? topBar.getBoundingClientRect().bottom : 0;
      renderQuizFrame(ctx, getPlaybackTime(), activeTimeline);
    } else {
      renderCalmQuizBackdrop(ctx, idleClock);
    }
    requestAnimationFrame(frameLoop);
  }
  requestAnimationFrame(frameLoop);

  async function loadAndPlay(forceNewSeed = false) {
    const mySeq = ++loadSeq;
    pauseAudio();
    decodedBuffer = null;
    pausedOffset = 0;
    overlay.classList.remove("hidden");
    if (overlaySpinner) overlaySpinner.classList.remove("hidden");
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

    const resp = await fetch(`/api/quiz-build?${q.toString()}`, { cache: "no-store" });
    if (!resp.ok) throw new Error(await resp.text());
    const data = await resp.json();
    if (mySeq !== loadSeq) return;

    activeTimeline = data.timeline;
    seed = String(activeTimeline.seed);
    guard.setSessionLabel(data.sessionId || activeTimeline.seed);

    if (seedBadge) {
      const names = activeTimeline.picks.map((p) => (lang === "en" ? p.en : p.uz)).join(" • ");
      seedBadge.textContent = `${activeTimeline.sceneId || "nature"} • ${names}`;
    }

    const ctxAudio = ensureAudioCtx();
    decodedBuffer = await fetchProtectedAudioBuffer(ctxAudio, data.audioUrl, data.sessionId || "live");
    if (mySeq !== loadSeq) return;

    try {
      const started = await startAudioAt(0);
      if (started) {
        overlay.classList.add("hidden");
        guard.hideShield();
      } else {
        if (overlaySpinner) overlaySpinner.classList.add("hidden");
        overlayTitle.textContent = lang === "en" ? "Ready to play!" : "O‘ynashga tayyor!";
        manualPlayBtn.classList.remove("hidden");
      }
    } catch {
      if (overlaySpinner) overlaySpinner.classList.add("hidden");
      overlayTitle.textContent = lang === "en" ? "Ready to play!" : "O‘ynashga tayyor!";
      manualPlayBtn.classList.remove("hidden");
    }
  }

  const loadingLbl = lang === "en" ? "Loading..." : "Tayyorlanmoqda...";

  manualPlayBtn.addEventListener("click", async () => {
    if (!decodedBuffer) return;
    setButtonLoading(manualPlayBtn, true, loadingLbl);
    try {
      await startAudioAt(pausedOffset || 0);
      overlay.classList.add("hidden");
      guard.hideShield();
    } finally {
      setButtonLoading(manualPlayBtn, false);
    }
  });

  replayBtn.addEventListener("click", async () => {
    if (!decodedBuffer) return;
    setButtonLoading(replayBtn, true, loadingLbl);
    try {
      await startAudioAt(0);
      overlay.classList.add("hidden");
      guard.hideShield();
    } finally {
      setButtonLoading(replayBtn, false);
    }
  });

  rerollBtn.addEventListener("click", async () => {
    setButtonLoading(rerollBtn, true, loadingLbl);
    setButtonLoading(replayBtn, true, loadingLbl);
    try {
      await loadAndPlay(true);
    } catch (err) {
      if (overlaySpinner) overlaySpinner.classList.add("hidden");
      overlayTitle.textContent = err.message;
    } finally {
      setButtonLoading(rerollBtn, false);
      setButtonLoading(replayBtn, false);
    }
  });

  loadAndPlay(false).catch((err) => {
    if (overlaySpinner) overlaySpinner.classList.add("hidden");
    overlayTitle.textContent = `${lang === "en" ? "Error" : "Xatolik"}: ${err.message}`;
  });
}
