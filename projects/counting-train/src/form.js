import { renderScenicBackdrop } from "./drawWorld.js";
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

const start = performance.now();
function loop(now) {
  const t = (now - start) / 1000;
  renderScenicBackdrop(ctx, t);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

const form = document.getElementById("range-form");
const fromInput = document.getElementById("from-input");
const toInput = document.getElementById("to-input");
const langSelect = document.getElementById("lang-select");
const stepSelect = document.getElementById("step-select");
const animalSfxSelect = document.getElementById("animal-sfx-select");

function setSelectOptionLabels(selectEl, labels) {
  if (!selectEl) return;
  for (const opt of selectEl.options) {
    if (labels[opt.value] !== undefined) opt.textContent = labels[opt.value];
  }
}

if (langSelect) {
  langSelect.value = resolveStudioLang(new URLSearchParams(window.location.search));
  const langInput = document.getElementById("lang-input");
  const badgeEl = document.getElementById("form-badge");
  const titleEl = document.getElementById("form-title");
  const subEl = document.getElementById("form-sub");
  const fromLabelEl = document.getElementById("from-label");
  const toLabelEl = document.getElementById("to-label");
  const stepLabelEl = document.getElementById("step-label");
  const animalSfxLabelEl = document.getElementById("animal-sfx-label");
  const submitBtn = document.getElementById("submit-btn");
  const noteEl = document.querySelector(".note");
  const syncFormLang = () => {
    const isEn = langSelect.value === "en";
    if (langInput) langInput.value = langSelect.value;
    if (badgeEl) {
      badgeEl.textContent = isEn
        ? "ENGLISH / UZBEK • RANDOM VOICES EVERY 2–4 NUMBERS"
        : "O‘ZBEKCHA / ENGLISH • HAR 2–4 SONDA RANDOM OVOZ";
    }
    if (titleEl) titleEl.textContent = isEn ? "Let's Learn Numbers!" : "Sonlarni o‘rganamiz!";
    if (subEl) {
      subEl.textContent = isEn
        ? "Enter start and end numbers (e.g. 0 to 100) — voices switch every 2–4 numbers over the animated train park."
        : "Boshlang‘ich va oxirgi sonni kiriting (masalan 0 dan 100 gacha) — har 2–4 sonda ovoz almashib, poyezd fonida birga sanaymiz.";
    }
    if (fromLabelEl) fromLabelEl.textContent = isEn ? "Start (From)" : "1-son (Dan)";
    if (toLabelEl) toLabelEl.textContent = isEn ? "End (To)" : "2-son (Gacha)";
    if (stepLabelEl) stepLabelEl.textContent = isEn ? "Count By (Step)" : "Qadam (Step)";
    setSelectOptionLabels(
      stepSelect,
      isEn
        ? { "1": "By 1s (1s)", "2": "By 2s (2s)", "5": "By 5s (5s)", "10": "By 10s (10s)" }
        : { "1": "1 tadan (1s)", "2": "2 tadan (2s)", "5": "5 tadan (5s)", "10": "10 tadan (10s)" }
    );
    if (animalSfxLabelEl) animalSfxLabelEl.textContent = isEn ? "Animal SFX" : "Hayvoncha ovozi";
    setSelectOptionLabels(animalSfxSelect, isEn ? { "1": "On", "0": "Off" } : { "1": "Yoqilgan", "0": "O‘chirilgan" });
    if (submitBtn) submitBtn.textContent = isEn ? "Start →" : "Boshlash →";
    if (noteEl) noteEl.textContent = isEn ? "Example: 0 to 5 or 10 to 20" : "Masalan: 0 dan 5 gacha yoki 10 dan 20 gacha";
    const hubBackBtn = document.getElementById("hub-back-btn");
    if (hubBackBtn) hubBackBtn.textContent = isEn ? "← Categories" : "← Kategoriyalar";
  };
  langSelect.addEventListener("change", () => {
    setStudioLang(langSelect.value);
    syncFormLang();
  });
  syncFormLang();
}

form.addEventListener("submit", (e) => {
  const a = parseInt(fromInput.value, 10);
  const b = parseInt(toInput.value, 10);
  const stepVal = stepSelect ? Math.max(1, parseInt(stepSelect.value, 10) || 1) : 1;
  const count = Math.floor(Math.abs(b - a) / stepVal) + 1;
  if (Number.isNaN(a) || Number.isNaN(b) || count > 1001) {
    e.preventDefault();
    const isEn = langSelect && langSelect.value === "en";
    alert(
      isEn
        ? "Please enter valid numbers (max 1001 steps)."
        : "Iltimos, to‘g‘ri sonlarni kiriting (jami 1001 tadan oshmasin)."
    );
  }
});

bindFormSubmitLoading(
  form,
  document.getElementById("submit-btn"),
  () => (langSelect && langSelect.value === "en" ? "Generating..." : "Tayyorlanmoqda...")
);

