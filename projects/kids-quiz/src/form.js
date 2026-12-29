import { renderCalmQuizBackdrop } from "./quizScene.js";
import { NATURE_SCENE_IDS } from "./natureScenes.js";
import { selectColors } from "./topics/colors.js";
import { getAnimalPoolForPreset, selectAnimals } from "./topics/animals.js";
import { getFruitPoolForPreset, selectFruits } from "./topics/fruits.js";
import { isLightHex } from "../../../shared/canvasHelpers.js";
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

const params = new URLSearchParams(window.location.search);
const form = document.getElementById("quiz-form");
const topicSelect = document.getElementById("topic-select");
const langSelect = document.getElementById("lang-select");
const countInput = document.getElementById("count-input");
const poolSelect = document.getElementById("pool-select");
const poolWrap = document.getElementById("pool-wrap");
const seedInput = document.getElementById("seed-input");
const shuffleBtn = document.getElementById("shuffle-btn");
const previewDots = document.getElementById("preview-dots");

if (["animals", "fruits"].includes(params.get("topic"))) {
  topicSelect.value = params.get("topic");
  countInput.value = params.get("topic") === "animals" ? "5" : "4";
}
langSelect.value = resolveStudioLang(params);

let previewSceneId = NATURE_SCENE_IDS[0];
const start = performance.now();
function loop(now) {
  renderCalmQuizBackdrop(ctx, (now - start) / 1000, null, 0, previewSceneId);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

function getMaxCount() {
  if (topicSelect.value === "animals") return getAnimalPoolForPreset(poolSelect.value).length;
  if (topicSelect.value === "fruits") return getFruitPoolForPreset(poolSelect.value).length;
  return 10;
}

function getSafeCount() {
  const maxN = getMaxCount();
  const def = topicSelect.value === "animals" ? Math.min(5, maxN) : Math.min(4, maxN);
  const raw = parseInt(countInput.value, 10);
  if (Number.isNaN(raw)) return def;
  return Math.max(1, Math.min(maxN, raw));
}

function syncPoolOptions() {
  const topic = topicSelect.value;
  const isEn = langSelect.value === "en";
  poolSelect.innerHTML = "";
  if (topic === "animals") {
    const opts = isEn
      ? [
          ["all", "All Animals (34)"],
          ["wonder", "25 Wonder Facts"],
          ["farm", "Farm & Pets (9)"],
          ["wild", "Wild & Safari (10)"],
          ["water", "Water & Ocean (7)"],
          ["critters", "Forest & Sky (8)"],
        ]
      : [
          ["all", "Barchasi (34)"],
          ["wonder", "Qiziqarli (25)"],
          ["farm", "Ferma (9)"],
          ["wild", "Yovvoyi (10)"],
          ["water", "Suv (7)"],
          ["critters", "Tabiat (8)"],
        ];
    for (const [val, label] of opts) {
      const opt = document.createElement("option");
      opt.value = val;
      opt.textContent = label;
      poolSelect.appendChild(opt);
    }
    poolWrap.style.display = "flex";
  } else if (topic === "fruits") {
    const opts = isEn
      ? [
          ["all", "All Fruits (32)"],
          ["classic", "Classic Favorites (20)"],
          ["orchard", "Orchard & Stone (11)"],
          ["berries", "Berries & Vine (6)"],
          ["citrus", "Citrus & Melons (7)"],
          ["tropical", "Tropical (8)"],
        ]
      : [
          ["all", "Barchasi (32)"],
          ["classic", "Asosiy (20)"],
          ["orchard", "Bog‘ (11)"],
          ["berries", "Rezavor (6)"],
          ["citrus", "Sitrus (7)"],
          ["tropical", "Tropik (8)"],
        ];
    for (const [val, label] of opts) {
      const opt = document.createElement("option");
      opt.value = val;
      opt.textContent = label;
      poolSelect.appendChild(opt);
    }
    poolWrap.style.display = "flex";
  } else {
    const opt = document.createElement("option");
    opt.value = getSafeCount() > 8 ? "full" : "core";
    opt.textContent = isEn ? "Core / Full" : "Asosiy";
    poolSelect.appendChild(opt);
    poolWrap.style.display = "none";
  }
}

function chipTextColor(p) {
  return p.darkText || p.colorId === "yellow" || p.colorId === "white" || isLightHex(p.fill)
    ? "#0f172a"
    : "#ffffff";
}

function refreshRandomPreview() {
  const seed = Math.floor(Math.random() * 90000) + 10000;
  seedInput.value = String(seed);
  const isEn = langSelect.value === "en";
  const topic = topicSelect.value;
  const count = getSafeCount();
  countInput.max = String(getMaxCount());
  previewSceneId = NATURE_SCENE_IDS[seed % NATURE_SCENE_IDS.length];

  previewDots.innerHTML = "";

  if (topic === "animals") {
    const res = selectAnimals({ pool: poolSelect.value, count, seed });
    for (const p of res.picks.slice(0, 12)) {
      const chip = document.createElement("span");
      chip.className = "dot-chip";
      chip.style.background = p.fill;
      chip.style.color = chipTextColor(p);
      chip.textContent = isEn ? p.en : `${p.uz} • ${p.en}`;
      previewDots.appendChild(chip);
    }
    if (res.picks.length > 12) {
      const more = document.createElement("span");
      more.className = "dot-chip";
      more.style.background = "#0f172a";
      more.style.color = "#ffd43b";
      more.textContent = `+${res.picks.length - 12}`;
      previewDots.appendChild(more);
    }
  } else if (topic === "fruits") {
    const res = selectFruits({ pool: poolSelect.value, count, seed });
    for (const p of res.picks.slice(0, 12)) {
      const chip = document.createElement("span");
      chip.className = "dot-chip";
      chip.style.background = p.fill;
      chip.style.color = chipTextColor(p);
      chip.textContent = isEn ? `${p.en} ×${p.count}` : `${p.uz} • ${p.en} ×${p.count}`;
      previewDots.appendChild(chip);
    }
    if (res.picks.length > 12) {
      const more = document.createElement("span");
      more.className = "dot-chip";
      more.style.background = "#0f172a";
      more.style.color = "#ffd43b";
      more.textContent = `+${res.picks.length - 12}`;
      previewDots.appendChild(more);
    }
  } else {
    const poolName = count > 8 ? "full" : "core";
    poolSelect.value = poolName;
    const res = selectColors({ pool: poolName, count, seed });
    for (const p of res.picks) {
      const chip = document.createElement("span");
      chip.className = "dot-chip";
      chip.style.background = p.fill;
      chip.style.color = chipTextColor(p);
      chip.textContent = isEn ? `${p.en} (${p.propId})` : `${p.uz} • ${p.en}`;
      previewDots.appendChild(chip);
    }
  }
}

function syncLabels() {
  const isEn = langSelect.value === "en";
  const langInput = document.getElementById("lang-input");
  if (langInput) langInput.value = langSelect.value;
  const topic = topicSelect.value;
  const inputsGrid = document.getElementById("quiz-inputs-grid");
  if (inputsGrid) inputsGrid.classList.toggle("three", topic !== "colors");
  const prevPool = poolSelect.value;
  syncPoolOptions();
  if ([...poolSelect.options].some((o) => o.value === prevPool)) {
    poolSelect.value = prevPool;
  }

  const maxN = getMaxCount();
  const topicOpts = isEn
    ? { colors: "Colors (10)", animals: "Animals (34)", fruits: "Fruits (32)" }
    : { colors: "Ranglar (10)", animals: "Hayvonlar (34)", fruits: "Mevalar (32)" };
  for (const opt of topicSelect.options) {
    if (topicOpts[opt.value]) opt.textContent = topicOpts[opt.value];
  }
  document.getElementById("form-badge").textContent =
    topic === "animals"
      ? isEn
        ? "34 ANIMALS • SHADOW + SOUND + EN"
        : "34 TA HAYVON • SOYA + OVOZ + UZ/EN"
      : topic === "fruits"
        ? isEn
          ? "32 FRUITS • SHADOW + 1..N COUNT"
          : "32 TA MEVA • SOYA + 1..N SANASH + UZ/EN"
        : isEn
          ? "RANDOM MAIN COLORS • QUIZ + SFX"
          : "RANDOM ASOSIY RANGLAR • UZ + EN";
  document.getElementById("form-title").textContent =
    topic === "animals"
      ? isEn
        ? "Let's Learn Animals!"
        : "Hayvonlarni o‘rganamiz!"
      : topic === "fruits"
        ? isEn
          ? "Learn Fruits & Count!"
          : "Mevalar va Sanash!"
        : isEn
          ? "Let's Learn Colors!"
          : "Ranglarni o‘rganamiz!";
  document.getElementById("form-sub").textContent =
    topic === "animals"
      ? isEn
        ? "Listen to fun clues and sounds, guess the shadow in 3-2-1, and discover animated animals across 5 nature scenes!"
        : "Qiziqarli ishora va ovoz orqali 3-2-1 taymerda sirli hayvon soyasini toping va inglizchasini o‘rganing!"
      : topic === "fruits"
        ? isEn
          ? "Guess each fruit shadow in 3-2-1, discover its name, and count the yummy fruits 1 to N together!"
          : "3-2-1 taymerda meva soyasini toping, nomini o‘rganing va 1 dan N gacha birga sanab chiqing!"
        : isEn
          ? "Every video automatically picks random colors, objects, and animated nature scenes. Just choose count and language!"
          : "Har safar ranglar, obyektlar va jonli tabiat manzarasi avtomatik tasodifiy tanlanadi. Shunchaki son va tilni kiriting!";

  document.getElementById("topic-label").textContent = isEn ? "Topic" : "Mavzu";
  document.getElementById("count-label").textContent =
    topic === "animals" || topic === "fruits"
      ? isEn
        ? `Count (1–${maxN})`
        : `Soni (1–${maxN})`
      : isEn
        ? "Count (1–10)"
        : "Soni (1–10)";
  document.getElementById("pool-label").textContent = isEn ? "Category" : "Guruh";

  const hubBackBtn = document.getElementById("hub-back-btn");
  if (hubBackBtn) hubBackBtn.textContent = isEn ? "← Categories" : "← Kategoriyalar";
  shuffleBtn.textContent = isEn ? "Shuffle" : "Aralashtirish";
  document.getElementById("submit-btn").textContent = isEn ? "Start →" : "Boshlash →";
  refreshRandomPreview();
}

topicSelect.addEventListener("change", () => {
  countInput.value = topicSelect.value === "animals" ? "5" : "4";
  syncLabels();
});

form.addEventListener("submit", () => {
  countInput.value = String(getSafeCount());
});
bindFormSubmitLoading(
  form,
  document.getElementById("submit-btn"),
  () => (langSelect.value === "en" ? "Generating..." : "Tayyorlanmoqda...")
);

langSelect.addEventListener("change", () => {
  setStudioLang(langSelect.value);
  syncLabels();
});
poolSelect.addEventListener("change", () => {
  countInput.value = String(getSafeCount());
  syncLabels();
});
countInput.addEventListener("input", refreshRandomPreview);
shuffleBtn.addEventListener("click", refreshRandomPreview);
syncLabels();
