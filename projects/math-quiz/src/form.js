import { renderMathBackdrop } from "./mathScene.js";
import { bindFormSubmitLoading } from "../../../shared/browserGuard.js";

const canvas = document.getElementById("bg-canvas");
const ctx = canvas.getContext("2d");

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
resize();
window.addEventListener("resize", resize);

const form = document.getElementById("math-form");
const modeSelect = document.getElementById("mode-select");
const aspectSelect = document.getElementById("aspect-select");
const opsSelect = document.getElementById("ops-select");
const levelSelect = document.getElementById("level-select");
const choicesSelect = document.getElementById("choices-select");
const langSelect = document.getElementById("lang-select");
const minDurWrap = document.getElementById("min-dur-wrap");
const minDurInput = document.getElementById("min-dur-input");
const readOptWrap = document.getElementById("read-opt-wrap");
const readOptSelect = document.getElementById("read-opt-select");
const seedInput = document.getElementById("seed-input");
const shuffleBtn = document.getElementById("shuffle-btn");
const cliNote = document.getElementById("cli-note");

let previewPaletteIdx = 0;
const start = performance.now();
function loop(now) {
  renderMathBackdrop(ctx, (now - start) / 1000, previewPaletteIdx);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

function refreshSeedAndCommand() {
  const seed = Math.floor(Math.random() * 90000) + 10000;
  seedInput.value = String(seed);
  previewPaletteIdx = seed % 5;
  syncCommandHint();
}

function syncModeFields() {
  const isLong = modeSelect.value === "long";
  minDurWrap.style.display = isLong ? "flex" : "none";
  readOptWrap.style.display = isLong ? "flex" : "none";
  syncCommandHint();
}

function syncCommandHint() {
  const isLong = modeSelect.value === "long";
  const target = isLong ? "math-long" : "math-short";
  const aspect = aspectSelect.value;
  const ops = opsSelect.value;
  const level = levelSelect.value;
  const choices = choicesSelect.value;
  const lang = langSelect.value;
  const extra = isLong
    ? ` MIN_DUR=${minDurInput.value || 180}${readOptSelect.value === "1" ? " READ_OPT=1" : ""}`
    : "";
  cliNote.textContent = `Make: make ${target} ASPECT=${aspect} OPS=${ops} LEVEL=${level} CHOICES=${choices} L=${lang}${extra}`;
}

[modeSelect, aspectSelect, opsSelect, levelSelect, choicesSelect, langSelect, minDurInput, readOptSelect].forEach(
  (el) => el.addEventListener("change", syncModeFields)
);
shuffleBtn.addEventListener("click", refreshSeedAndCommand);

refreshSeedAndCommand();
syncModeFields();
bindFormSubmitLoading(form);
