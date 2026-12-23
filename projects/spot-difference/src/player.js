import { renderSpotFrame } from "./spotScene.js";

const canvas = document.getElementById("world-canvas");
const ctx = canvas.getContext("2d");
const overlay = document.getElementById("overlay");
const ovTitle = document.getElementById("ov-title");
const playBtn = document.getElementById("play-btn");
const replayBtn = document.getElementById("replay-btn");
const infoPill = document.getElementById("info-pill");

const params = new URLSearchParams(window.location.search);
const scene = params.get("scene") || "random";
const lang = params.get("lang") === "en" ? "en" : "uz";
const seed = params.get("seed") || "";

let timeline = null;
let audioEl = null;
let rafId = 0;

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
  renderSpotFrame(ctx, t, timeline);
}

function startPlayback() {
  cancelAnimationFrame(rafId);
  overlay.classList.add("hidden");
  if (audioEl) {
    audioEl.currentTime = 0;
    audioEl.play().catch(() => {});
  }
  const startMs = performance.now();
  const dur = timeline.duration || 15.0;

  const tick = (now) => {
    const t = Math.min(dur, (now - startMs) / 1000);
    drawAt(t);
    if (t < dur) {
      rafId = requestAnimationFrame(tick);
    }
  };
  rafId = requestAnimationFrame(tick);
}

async function init() {
  const qs = new URLSearchParams({ scene, lang });
  if (seed) qs.set("seed", seed);

  const res = await fetch(`/api/spot-build?${qs.toString()}`);
  if (!res.ok) {
    ovTitle.textContent = "Xatolik yuz berdi!";
    return;
  }
  const data = await res.json();
  const [imgA, imgB] = await Promise.all([loadImg(data.frameAUrl), loadImg(data.frameBUrl)]);

  timeline = { ...data.timeline, _imgA: imgA, _imgB: imgB };
  infoPill.textContent = `${timeline.sceneTitle?.[lang] || timeline.scene} • seed #${timeline.seed}`;

  const audioRes = await fetch(data.audioUrl, { headers: { "x-quiz-player": "1" } });
  const blob = await audioRes.blob();
  audioEl = new Audio(URL.createObjectURL(blob));

  drawAt(0);
  ovTitle.textContent = "Video tayyor!";
  playBtn.style.display = "inline-block";
  playBtn.onclick = startPlayback;
  replayBtn.onclick = startPlayback;
}

init();
