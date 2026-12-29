import { renderSpotFrame } from "./spotScene.js";
import { mountPlayerLangSwitch, resolveStudioLang } from "../../../shared/studioLang.js";
import { fetchProtectedBlob, installBrowserViewGuard } from "../../../shared/browserGuard.js";
import { resizeCanvasHiDpi } from "../../../shared/tvMode.js";

const canvas = document.getElementById("world-canvas");
const ctx = canvas.getContext("2d");
const overlay = document.getElementById("overlay");
const ovTitle = document.getElementById("ov-title");
const playBtn = document.getElementById("play-btn");
const replayBtn = document.getElementById("replay-btn");
const infoPill = document.getElementById("info-pill");
const topBar = document.querySelector(".top-bar");
const backBtn = document.querySelector(".top-bar a.btn");

const params = new URLSearchParams(window.location.search);
const scene = params.get("scene") || "random";
const lang = resolveStudioLang(params);
const isEn = lang === "en";
const seed = params.get("seed") || "";

if (backBtn) {
  backBtn.href = `/projects/spot-difference/index.html?lang=${lang}`;
  backBtn.textContent = isEn ? "← Settings" : "← Sozlamalar";
}
if (replayBtn) replayBtn.textContent = isEn ? "Replay" : "Qayta ko‘rish";
if (infoPill) infoPill.textContent = isEn ? "Generating..." : "Tayyorlanmoqda...";
if (ovTitle) ovTitle.textContent = isEn ? "Generating scene & audio..." : "Sahna va audio tayyorlanmoqda...";
if (playBtn) playBtn.textContent = isEn ? "▶ Play" : "▶ Boshlash";
mountPlayerLangSwitch(lang);

let timeline = null;
let audioEl = null;
let rafId = 0;
let playing = false;
let currentElapsed = 0;
let startMs = 0;

function resize() {
  resizeCanvasHiDpi(canvas, ctx, false);
  if (timeline) drawAt(currentElapsed);
}
resize();
window.addEventListener("resize", resize);

function loadImg(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
}

function drawAt(t) {
  if (!timeline) return;
  timeline._safeTop = topBar ? topBar.getBoundingClientRect().bottom : 0;
  renderSpotFrame(ctx, t, timeline);
}

function pausePlayback() {
  if (!playing) return;
  playing = false;
  cancelAnimationFrame(rafId);
  if (audioEl) audioEl.pause();
}

function resumeOrStartPlayback(fromStart = false) {
  if (!timeline) return;
  cancelAnimationFrame(rafId);
  overlay.classList.add("hidden");
  guard.hideShield();

  const dur = timeline.duration || 15.0;
  if (fromStart || currentElapsed >= dur - 0.05) {
    currentElapsed = 0;
  }
  if (audioEl) {
    audioEl.currentTime = currentElapsed;
    audioEl.play().catch(() => {});
  }
  playing = true;
  startMs = performance.now() - currentElapsed * 1000;

  const tick = (now) => {
    if (!playing) return;
    currentElapsed = Math.min(dur, (now - startMs) / 1000);
    drawAt(currentElapsed);
    if (currentElapsed < dur) {
      rafId = requestAnimationFrame(tick);
    } else {
      playing = false;
    }
  };
  rafId = requestAnimationFrame(tick);
}

const guard = installBrowserViewGuard({
  sessionLabel: "SPOT",
  lang,
  onFocusLost: pausePlayback,
  onResumeRequest: () => {
    if (timeline && overlay.classList.contains("hidden")) {
      resumeOrStartPlayback(false);
    }
  },
  onPlayPause: () => {
    if (!overlay.classList.contains("hidden") && playBtn.style.display !== "none") {
      resumeOrStartPlayback(true);
    } else if (playing) {
      pausePlayback();
    } else if (timeline) {
      resumeOrStartPlayback(false);
    }
  },
});

async function init() {
  const qs = new URLSearchParams({ scene, lang });
  if (seed) qs.set("seed", seed);

  const res = await fetch(`/api/spot-build?${qs.toString()}`);
  if (!res.ok) {
    ovTitle.textContent = isEn ? "Error generating scene!" : "Xatolik yuz berdi!";
    return;
  }
  const data = await res.json();
  const [imgA, imgB] = await Promise.all([loadImg(data.frameAUrl), loadImg(data.frameBUrl)]);

  timeline = { ...data.timeline, _imgA: imgA, _imgB: imgB };
  guard.setSessionLabel(data.sessionId || timeline.seed);
  infoPill.textContent = `${timeline.sceneTitle?.[lang] || timeline.scene} • seed #${timeline.seed}`;

  const blob = await fetchProtectedBlob(data.audioUrl, data.sessionId || "spot");
  audioEl = new Audio(URL.createObjectURL(blob));

  drawAt(0);
  ovTitle.textContent = isEn ? "Video ready!" : "Video tayyor!";
  playBtn.style.display = "inline-block";
  playBtn.onclick = () => resumeOrStartPlayback(true);
  replayBtn.onclick = () => resumeOrStartPlayback(true);

  try {
    await audioEl.play();
    audioEl.pause();
    audioEl.currentTime = 0;
    resumeOrStartPlayback(true);
  } catch {
    // TV/browser waiting for initial user gesture stays on clean ready button
    playBtn.focus({ preventScroll: true });
  }
}

init();
