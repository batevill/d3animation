import { renderMathBackdrop } from "./mathScene.js";
import { bindFormSubmitLoading } from "../../../shared/browserGuard.js";
import { resolveStudioLang, setStudioLang } from "../../../shared/studioLang.js";
import { initStudioTvSupport, resizeCanvasHiDpi } from "../../../shared/tvMode.js";

const canvas = document.getElementById("bg-canvas");
const ctx = canvas.getContext("2d");

function resize() {
  resizeCanvasHiDpi(canvas, ctx, false);
}
resize();
window.addEventListener("resize", resize);
initStudioTvSupport({ isPlayer: false });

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
const submitBtn = document.getElementById("submit-btn");
const cliNote = document.getElementById("cli-note");

langSelect.value = resolveStudioLang(new URLSearchParams(window.location.search));

function setOptionLabels(selectEl, labels) {
  if (!selectEl) return;
  for (const opt of selectEl.options) {
    if (labels[opt.value] !== undefined) opt.textContent = labels[opt.value];
  }
}

function syncFormLang() {
  const isEn = langSelect.value === "en";
  const langInput = document.getElementById("lang-input");
  if (langInput) langInput.value = langSelect.value;
  const hubBackBtn = document.getElementById("hub-back-btn");
  if (hubBackBtn) hubBackBtn.textContent = isEn ? "← Categories" : "← Kategoriyalar";
  const badgeEl = document.getElementById("form-badge");
  if (badgeEl) {
    badgeEl.textContent = isEn
      ? "0..1000 VOICE BANK • MULTIPLE CHOICE QUIZ"
      : "0..1000 OVOZ BANKI • VARIANTLI SAVOL-JAVOB";
  }
  const titleEl = document.getElementById("form-title");
  if (titleEl) titleEl.textContent = isEn ? "Math Quiz" : "Matematika Viktorinasi";
  const subEl = document.getElementById("form-sub");
  if (subEl) {
    subEl.textContent = isEn
      ? "Generate 15s Shorts or 3+ min practice videos for addition, subtraction, multiplication & division."
      : "Bolalar uchun qo‘shish, ayirish, ko‘paytirish va bo‘lish bo‘yicha 15 soniyalik Shorts yoki 3+ minutlik dars videolarini yarating.";
  }
  const setTxt = (id, en, uz) => {
    const el = document.getElementById(id);
    if (el) el.textContent = isEn ? en : uz;
  };
  setTxt("mode-label", "Mode", "Rejim (Mode)");
  setTxt("aspect-label", "Aspect Ratio", "Orientatsiya (Aspect)");
  setTxt("ops-label", "Operations", "Amal (Operations)");
  setTxt("level-label", "Difficulty", "Qiyinlik (Level)");
  setTxt("choices-label", "Choices", "Variantlar (Choices)");
  setTxt("min-dur-label", "Min Duration (s)", "Minimal davomiylik (s)");
  setTxt("read-opt-label", "Read Options", "Variantlarni o‘qish");

  setOptionLabels(modeSelect, isEn
    ? { short: "15s Single Problem (Short)", long: "3+ Min Multi-Problem (Long)" }
    : { short: "15s Bitta Amal (Short)", long: "3+ Min Ko‘p Misol (Long)" });
  setOptionLabels(aspectSelect, isEn
    ? { "9:16": "Vertical (9:16 • 1080×1920)", "16:9": "Horizontal (16:9 • 1920×1080)" }
    : { "9:16": "Vertikal (9:16 • 1080×1920)", "16:9": "Gorizontal (16:9 • 1920×1080)" });
  setOptionLabels(opsSelect, isEn
    ? { mixed: "Mixed (+, -, ×, ÷)", add: "Addition (+)", sub: "Subtraction (-)", mul: "Multiplication (×)", div: "Division (÷)", multi: "Multi-Step (a × b + c)", all: "All + Multi-Step" }
    : { mixed: "Aralash (+, -, ×, ÷)", add: "Qo‘shish (+)", sub: "Ayirish (-)", mul: "Ko‘paytirish (×)", div: "Bo‘lish (÷)", multi: "Ko‘p amalli (a × b + c)", all: "Hammasi + Ko‘p amalli" });
  setOptionLabels(levelSelect, isEn
    ? { easy: "Easy (0..20 • Visual Aid)", medium: "Medium (0..100)", hard: "Hard (0..1000)" }
    : { easy: "Oson (0..20 • Rasmli)", medium: "O‘rta (0..100)", hard: "Qiyin (0..1000)" });
  setOptionLabels(choicesSelect, isEn
    ? { "3": "3 Choices (A / B / C)", "4": "4 Choices (A / B / C / D)" }
    : { "3": "3 ta variant (A / B / C)", "4": "4 ta variant (A / B / C / D)" });
  setOptionLabels(readOptSelect, isEn
    ? { "0": "No (question only)", "1": "Yes (read A, B, C)" }
    : { "0": "Yo‘q (faqat misol)", "1": "Ha (A, B, C ni o‘qish)" });

  shuffleBtn.textContent = isEn ? "New Seed" : "Yangi Seed";
  if (submitBtn) submitBtn.textContent = isEn ? "Start →" : "Boshlash →";
}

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
  if (!cliNote) return;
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
  (el) => el.addEventListener("change", () => {
    if (el === langSelect) {
      setStudioLang(langSelect.value);
      syncFormLang();
    }
    syncModeFields();
  })
);
shuffleBtn.addEventListener("click", refreshSeedAndCommand);

refreshSeedAndCommand();
syncFormLang();
syncModeFields();
bindFormSubmitLoading(
  form,
  submitBtn,
  () => (langSelect.value === "en" ? "Generating..." : "Tayyorlanmoqda...")
);
