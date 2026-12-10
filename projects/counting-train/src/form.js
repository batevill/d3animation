import { renderScenicBackdrop } from "./drawWorld.js";

const canvas = document.getElementById("bg-canvas");
const ctx = canvas.getContext("2d");

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
resize();
window.addEventListener("resize", resize);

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
const encourageSelect = document.getElementById("encourage-select");

function setSelectOptionLabels(selectEl, labels) {
  if (!selectEl) return;
  for (const opt of selectEl.options) {
    if (labels[opt.value] !== undefined) opt.textContent = labels[opt.value];
  }
}

if (langSelect) {
  const titleEl = document.getElementById("form-title");
  const subEl = document.getElementById("form-sub");
  const fromLabelEl = document.getElementById("from-label");
  const toLabelEl = document.getElementById("to-label");
  const stepLabelEl = document.getElementById("step-label");
  const animalSfxLabelEl = document.getElementById("animal-sfx-label");
  const encourageLabelEl = document.getElementById("encourage-label");
  const submitBtn = document.getElementById("submit-btn");
  const syncFormLang = () => {
    const isEn = langSelect.value === "en";
    if (titleEl) titleEl.textContent = isEn ? "Let's Learn Numbers!" : "Sonlarni o‘rganamiz!";
    if (subEl) {
      subEl.textContent = isEn
        ? "Enter start and end numbers (e.g. 0 to 100) — voices switch every 2–4 numbers over the animated train park."
        : "Boshlang‘ich va oxirgi sonni kiriting (masalan 0 dan 100 gacha) — har 2–4 sonda ovoz almashib, poyezd fonida birga sanaymiz.";
    }
    if (fromLabelEl) fromLabelEl.textContent = isEn ? "Start (From)" : "1-son (Dan)";
    if (toLabelEl) toLabelEl.textContent = isEn ? "End (To)" : "2-son (Gacha)";
    if (stepLabelEl) stepLabelEl.textContent = isEn ? "Count By (Step)" : "Qadam (Step)";
    if (animalSfxLabelEl) animalSfxLabelEl.textContent = isEn ? "Animal SFX" : "Hayvoncha ovozi";
    if (encourageLabelEl) encourageLabelEl.textContent = isEn ? "Praise Breaks" : "Rag‘bat iborasi";
    setSelectOptionLabels(animalSfxSelect, isEn ? { "1": "On", "0": "Off" } : { "1": "Yoqilgan", "0": "O‘chirilgan" });
    setSelectOptionLabels(
      encourageSelect,
      isEn
        ? { "25": "Every 25", "50": "Every 50", "0": "Off (0)" }
        : { "25": "Har 25 sonda", "50": "Har 50 sonda", "0": "O‘chirilgan (0)" }
    );
    if (submitBtn) submitBtn.textContent = isEn ? "Start →" : "Boshlash →";
    const hubBackBtn = document.getElementById("hub-back-btn");
    if (hubBackBtn) hubBackBtn.textContent = isEn ? "← Categories" : "← Kategoriyalar";
  };
  langSelect.addEventListener("change", syncFormLang);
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

