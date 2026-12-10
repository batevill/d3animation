import { renderCalmQuizBackdrop } from "./quizScene.js";
import { NATURE_SCENE_IDS } from "./natureScenes.js";
import { selectColors } from "./topics/colors.js";

const canvas = document.getElementById("bg-canvas");
const ctx = canvas.getContext("2d");

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
resize();
window.addEventListener("resize", resize);

const form = document.getElementById("quiz-form");
const langSelect = document.getElementById("lang-select");
const countInput = document.getElementById("count-input");
const seedInput = document.getElementById("seed-input");
const shuffleBtn = document.getElementById("shuffle-btn");
const previewDots = document.getElementById("preview-dots");

let previewSceneId = NATURE_SCENE_IDS[0];

const start = performance.now();
function loop(now) {
  renderCalmQuizBackdrop(ctx, (now - start) / 1000, null, 0, previewSceneId);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

function getSafeCount() {
  const raw = parseInt(countInput.value, 10);
  if (Number.isNaN(raw)) return 4;
  return Math.max(1, Math.min(10, raw));
}

function refreshRandomPreview() {
  const seed = Math.floor(Math.random() * 90000) + 10000;
  seedInput.value = String(seed);
  const isEn = langSelect.value === "en";
  const count = getSafeCount();
  previewSceneId = NATURE_SCENE_IDS[seed % NATURE_SCENE_IDS.length];

  const res = selectColors({ pool: count > 8 ? "full" : "core", count, seed });
  const cliNote = document.getElementById("cli-note");
  if (cliNote) cliNote.textContent = `CLI: npm run render:colors ${count} ${langSelect.value}`;
  previewDots.innerHTML = "";
  for (const p of res.picks) {
    const chip = document.createElement("span");
    chip.className = "dot-chip";
    chip.style.background = p.fill;
    chip.style.color = p.colorId === "yellow" || p.colorId === "white" ? "#0f172a" : "#ffffff";
    chip.textContent = isEn ? `${p.en} (${p.propId})` : `${p.uz} • ${p.en}`;
    previewDots.appendChild(chip);
  }
}

function syncLangLabels() {
  const isEn = langSelect.value === "en";
  document.getElementById("form-title").textContent = isEn ? "Let's Learn Colors!" : "Ranglarni o‘rganamiz!";
  document.getElementById("form-sub").textContent = isEn
    ? "Every video automatically picks random colors, objects, and animated nature scenes. Just choose count and language!"
    : "Har safar ranglar, obyektlar va jonli tabiat manzarasi avtomatik tasodifiy tanlanadi. Shunchaki son va tilni kiriting!";
  document.getElementById("lang-label").textContent = isEn ? "Language" : "Til (Language)";
  document.getElementById("count-label").textContent = isEn ? "Colors Count (1–10)" : "Ranglar soni (1–10)";
  const hubBackBtn = document.getElementById("hub-back-btn");
  if (hubBackBtn) hubBackBtn.textContent = isEn ? "← Categories" : "← Kategoriyalar";
  shuffleBtn.textContent = isEn ? "Shuffle" : "Aralashtirish";
  document.getElementById("submit-btn").textContent = isEn ? "Start →" : "Boshlash →";
  refreshRandomPreview();
}

form.addEventListener("submit", () => {
  countInput.value = String(getSafeCount());
});

langSelect.addEventListener("change", syncLangLabels);
countInput.addEventListener("input", refreshRandomPreview);
shuffleBtn.addEventListener("click", refreshRandomPreview);
syncLangLabels();
