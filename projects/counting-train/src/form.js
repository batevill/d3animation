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

if (langSelect) {
  const titleEl = document.getElementById("form-title");
  const subEl = document.getElementById("form-sub");
  const fromLabelEl = document.getElementById("from-label");
  const toLabelEl = document.getElementById("to-label");
  const submitBtn = document.getElementById("submit-btn");
  const syncFormLang = () => {
    const isEn = langSelect.value === "en";
    if (titleEl) titleEl.textContent = isEn ? "Let's Learn Numbers!" : "Sonlarni o‘rganamiz!";
    if (subEl) {
      subEl.textContent = isEn
        ? "Enter start and end numbers (e.g. 0 to 99) — voices switch every 2–4 numbers over the animated train park."
        : "Boshlang‘ich va oxirgi sonni kiriting (masalan 0 dan 99 gacha) — har 2–4 sonda ovoz almashib, poyezd fonida birga sanaymiz.";
    }
    if (fromLabelEl) fromLabelEl.textContent = isEn ? "Start (From)" : "1-son (Dan)";
    if (toLabelEl) toLabelEl.textContent = isEn ? "End (To)" : "2-son (Gacha)";
    if (submitBtn) submitBtn.textContent = isEn ? "Start →" : "Boshlash →";
  };
  langSelect.addEventListener("change", syncFormLang);
  syncFormLang();
}

form.addEventListener("submit", (e) => {
  const a = parseInt(fromInput.value, 10);
  const b = parseInt(toInput.value, 10);
  if (Number.isNaN(a) || Number.isNaN(b) || Math.abs(b - a) > 1000) {
    e.preventDefault();
    const isEn = langSelect && langSelect.value === "en";
    alert(
      isEn
        ? "Please enter valid numbers with a range of at most 1000."
        : "Iltimos, oraliq 1000 tadan oshmaydigan to‘g‘ri sonlarni kiriting."
    );
  }
});

