import {
  STEP_DEFS,
  INSTRUCTOR_AVATAR_SVG,
  ALEX_AVATAR_SVG,
} from "./avatars.js";
import { renderTrafficCanvas, updateProgressHeader } from "./drawScene.js";
import timelineData from "../assets/timeline.json";
import audioUrl from "../assets/audio.mp3?url";

const params = new URLSearchParams(window.location.search);
const isExport = params.get("export") === "1";

if (isExport) {
  document.body.classList.add("export-mode");
}

const stage = document.getElementById("stage");
const progressRow = document.getElementById("progress-row");
const timerText = document.getElementById("timer-text");
const timerDot = document.getElementById("timer-dot");
const avatarRing = document.getElementById("avatar-ring");
const captionText = document.getElementById("caption-text");
const canvas = document.getElementById("sim-canvas");
const ctx = canvas.getContext("2d");

// Build the 5 progress step icons in header
STEP_DEFS.forEach((step) => {
  const item = document.createElement("div");
  item.className = "step-item";
  item.innerHTML = `
    <div class="step-circle">
      <span class="step-icon">?</span>
      <span class="step-check">✓</span>
    </div>
    <div class="step-label">${step.label}</div>
  `;
  progressRow.appendChild(item);
});

function fitPreviewStage() {
  if (isExport) {
    stage.style.transform = "none";
    return;
  }
  const scale = Math.min(window.innerWidth / 1080, window.innerHeight / 1920);
  stage.style.transform = `scale(${scale})`;
}
fitPreviewStage();
window.addEventListener("resize", fitPreviewStage);

let timeline = null;
let lastCueId = null;
let lastSpeaker = null;

function renderCaption(cue, t) {
  if (!cue) {
    captionText.innerHTML = "";
    return;
  }

  if (cue.speaker !== lastSpeaker) {
    lastSpeaker = cue.speaker;
    avatarRing.classList.toggle("alex", cue.speaker === "alex");
    avatarRing.innerHTML = cue.speaker === "alex" ? ALEX_AVATAR_SVG : INSTRUCTOR_AVATAR_SVG;
  }

  // Build spans once per cue for super fast word highlighting
  if (cue.id !== lastCueId) {
    lastCueId = cue.id;
    captionText.innerHTML = "";
    const words = cue.words || [];
    words.forEach((w, idx) => {
      const span = document.createElement("span");
      span.className = "w";
      span.textContent = (idx > 0 ? " " : "") + w.word;
      span.dataset.start = w.start;
      span.dataset.end = w.end;
      captionText.appendChild(span);
    });
  }

  const spans = captionText.querySelectorAll(".w");
  spans.forEach((sp) => {
    const ws = parseFloat(sp.dataset.start);
    const we = parseFloat(sp.dataset.end);
    sp.classList.toggle("current", t >= ws && t <= we + 0.08);
    sp.classList.toggle("spoken", t > we + 0.08);
  });
}

function updateAt(t) {
  if (!timeline) return;
  const clamped = Math.max(0, Math.min(timeline.duration, t));

  // Find active or most recent cue
  let cue = timeline.cues.find((c) => clamped >= c.start && clamped <= c.end);
  if (!cue) {
    cue =
      [...timeline.cues].reverse().find((c) => clamped >= c.start) ||
      timeline.cues[0];
  }

  // Format timer pill M:SS
  const secs = Math.floor(clamped);
  const mm = Math.floor(secs / 60);
  const ss = String(secs % 60).padStart(2, "0");
  timerText.textContent = `${mm}:${ss}`;
  timerDot.style.opacity = Math.floor(clamped * 2) % 2 === 0 ? "1" : "0.4";

  updateProgressHeader(progressRow, cue.scene);
  renderCaption(cue, clamped);
  renderTrafficCanvas(ctx, clamped, cue);
}

async function init() {
  timeline = timelineData;

  window.__DURATION = timeline.duration;
  window.__renderAt = (t) => updateAt(t);

  if (isExport) {
    updateAt(0);
    window.__READY = true;
    return;
  }

  // Interactive browser preview with synchronized MP3 audio
  const audio = new Audio(audioUrl);
  let playing = false;
  let elapsed = 0;

  const toggleBtn = document.getElementById("toggle-play");
  const restartBtn = document.getElementById("restart");
  const timeLabel = document.getElementById("time-label");

  updateAt(0);

  toggleBtn.addEventListener("click", async () => {
    if (!playing) {
      await audio.play();
      playing = true;
      toggleBtn.textContent = "Pause";
    } else {
      audio.pause();
      playing = false;
      toggleBtn.textContent = "Play";
    }
  });

  restartBtn.addEventListener("click", async () => {
    audio.currentTime = 0;
    elapsed = 0;
    await audio.play();
    playing = true;
    toggleBtn.textContent = "Pause";
  });

  function loop() {
    if (playing) {
      elapsed = audio.currentTime;
      if (elapsed >= timeline.duration) {
        audio.currentTime = 0;
        elapsed = 0;
      }
      updateAt(elapsed);
    }
    timeLabel.textContent = `${elapsed.toFixed(2)}s / ${timeline.duration.toFixed(2)}s`;
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}

init();

