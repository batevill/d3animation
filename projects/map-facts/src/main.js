import { renderFactsCanvas } from "./drawScenes.js";
import timelineData from "../assets/timeline.json";
import audioUrl from "../assets/audio.mp3?url";

const params = new URLSearchParams(window.location.search);
const isExport = params.get("export") === "1";

if (isExport) {
  document.body.classList.add("export-mode");
}

const stage = document.getElementById("stage");
const canvas = document.getElementById("scene-canvas");
const ctx = canvas.getContext("2d");
const factPill = document.getElementById("fact-pill");
const dotsWrap = document.getElementById("dots-wrap");
const questionBanner = document.getElementById("question-banner");
const captionWords = document.getElementById("caption-words");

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

function getFactIndex(scene) {
  if (scene === "landlocked_globe" || scene === "landlocked_maps") return 0;
  if (scene === "silk_road") return 1;
  if (scene === "uranium") return 2;
  if (scene === "gold_map" || scene === "muruntau_pit") return 3;
  if (scene === "reserves") return 4;
  if (scene === "cta") return 5;
  return -1;
}

function updateCaptions(cue, t) {
  if (!cue || !cue.words || cue.words.length === 0) {
    captionWords.innerHTML = "";
    return false;
  }

  // Group into tight 2-3 word chunks so captions feel punchy and readable
  const chunkSize = 3;
  const words = cue.words;
  let activeIdx = words.findIndex((w) => t >= w.start && t <= w.end + 0.08);
  if (activeIdx === -1) {
    for (let i = words.length - 1; i >= 0; i--) {
      if (t >= words[i].start) {
        activeIdx = i;
        break;
      }
    }
  }
  if (activeIdx === -1) activeIdx = 0;

  const chunkIdx = Math.floor(activeIdx / chunkSize);
  const startIdx = chunkIdx * chunkSize;
  const slice = words.slice(startIdx, startIdx + chunkSize);

  captionWords.innerHTML = slice
    .map((w, i) => {
      const globalIdx = startIdx + i;
      const isCurrent = globalIdx === activeIdx;
      return `<span class="cw ${isCurrent ? "active" : ""}">${w.word}</span>`;
    })
    .join("");

  const activeWord = words[activeIdx];
  return Boolean(activeWord && t >= activeWord.start && t <= activeWord.end + 0.05);
}

function updateAt(t) {
  if (!timeline) return;
  const clamped = Math.max(0, Math.min(timeline.duration, t));

  let cue = timeline.cues.find((c) => clamped >= c.start && clamped <= c.end);
  if (!cue) {
    cue = [...timeline.cues].reverse().find((c) => clamped >= c.start) || timeline.cues[0];
  }

  factPill.textContent = cue.badge;

  if (cue.question) {
    questionBanner.textContent = cue.question;
    questionBanner.classList.add("visible");
  } else {
    questionBanner.classList.remove("visible");
  }

  const factIdx = getFactIndex(cue.scene);
  Array.from(dotsWrap.children).forEach((dot, idx) => {
    dot.classList.toggle("done", factIdx > idx);
    dot.classList.toggle("active", factIdx === idx);
  });

  const speaking = updateCaptions(cue, clamped);
  renderFactsCanvas(ctx, clamped, cue, speaking);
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

