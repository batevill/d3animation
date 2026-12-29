import db from "../data/countries.json" with { type: "json" };
import { bindFormSubmitLoading, setButtonLoading } from "../../../shared/browserGuard.js";
import { resolveStudioLang, setStudioLang } from "../../../shared/studioLang.js";
import { initStudioTvSupport, resizeCanvasHiDpi } from "../../../shared/tvMode.js";

const bgCanvas = document.getElementById("bg-canvas");
const bgCtx = bgCanvas.getContext("2d");
const langSelect = document.getElementById("lang-select");
const langInput = document.getElementById("lang-input");
const searchInput = document.getElementById("country-search");
const countrySelect = document.getElementById("country-select");
const randomBtn = document.getElementById("random-btn");
const formBadge = document.getElementById("form-badge");
const formTitle = document.getElementById("form-title");
const formSub = document.getElementById("form-sub");
const searchLabel = document.getElementById("search-label");
const countryLabel = document.getElementById("country-label");
const submitBtn = document.getElementById("submit-btn");
const hubBackBtn = document.getElementById("hub-back-btn");

function resizeBg() {
  resizeCanvasHiDpi(bgCanvas, bgCtx, false);
}
resizeBg();
window.addEventListener("resize", resizeBg);
initStudioTvSupport({ isPlayer: false });

let t = 0;
function drawBg() {
  t += 0.016;
  const W = bgCtx._logicalW || bgCanvas.width;
  const H = bgCtx._logicalH || bgCanvas.height;
  const g = bgCtx.createRadialGradient(W * 0.5, H * 0.35, 30, W * 0.5, H * 0.5, Math.max(W, H) * 0.8);
  g.addColorStop(0, "#1e1b4b");
  g.addColorStop(1, "#020617");
  bgCtx.fillStyle = g;
  bgCtx.fillRect(0, 0, W, H);

  for (let i = 0; i < 42; i++) {
    const sx = ((i * 197 + 43) % (W - 20)) + 10;
    const sy = ((i * 313 + 71) % (H - 20)) + 10;
    const alpha = 0.2 + 0.5 * (0.5 + 0.5 * Math.sin(t * 2.2 + i * 1.1));
    bgCtx.fillStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
    bgCtx.beginPath();
    bgCtx.arc(sx, sy, 1.5 + (i % 3) * 0.9, 0, Math.PI * 2);
    bgCtx.fill();
  }
  requestAnimationFrame(drawBg);
}
requestAnimationFrame(drawBg);

function populateCountries(filter = "") {
  const prevValue = countrySelect.value || "UZB";
  const lang = langSelect.value === "en" ? "en" : "uz";
  const q = filter.trim().toLowerCase();

  countrySelect.innerHTML = "";
  const randOpt = document.createElement("option");
  randOpt.value = "random";
  randOpt.textContent = lang === "en" ? "🎲 Random Country (1–195)" : "🎲 Tasodifiy davlat (1–195)";
  countrySelect.appendChild(randOpt);

  for (const c of db.countries) {
    const hay = `${c.num} ${c.uz} ${c.en} ${c.iso3} ${c.capitalUz} ${c.capitalEn || ""}`.toLowerCase();
    if (q && !hay.includes(q)) continue;
    const opt = document.createElement("option");
    opt.value = c.iso3;
    opt.textContent = lang === "en"
      ? `#${c.num} ${c.en} (${c.iso3})`
      : `#${c.num} ${c.uz} — ${c.en} (${c.iso3})`;
    countrySelect.appendChild(opt);
  }

  const hasPrev = Array.from(countrySelect.options).some((o) => o.value === prevValue);
  if (hasPrev) {
    countrySelect.value = prevValue;
  } else if (q && countrySelect.options.length > 1) {
    countrySelect.selectedIndex = 1;
  } else {
    countrySelect.value = "random";
  }
}

function updateLabels() {
  const isEn = langSelect.value === "en";
  if (langInput) langInput.value = langSelect.value;
  hubBackBtn.textContent = isEn ? "← Categories" : "← Kategoriyalar";
  formBadge.textContent = isEn ? "195 COUNTRIES • 3D GLOBE + AUDIO" : "195 DAVLAT • 3D GLOBUS + OVOZ";
  formTitle.textContent = isEn ? "World Countries" : "Dunyo Davlatlari";
  formSub.textContent = isEn
    ? "Pick any country — watch its 3D globe location, capital, stats & world rank with voice narration."
    : "Istalgan davlatni tanlang — 3D globus, poytaxt, aholi statistikasi va qiziqarli fakt ovoz bilan jonli ko‘rsatiladi.";
  searchLabel.textContent = isEn ? "Search country" : "Davlat qidirish";
  searchInput.placeholder = isEn ? "e.g. Uzbekistan, Japan, USA..." : "Masalan: O‘zbekiston, Japan, UZB...";
  countryLabel.textContent = isEn ? "Country (1–195)" : "Davlat (1–195)";
  randomBtn.textContent = isEn ? "🎲 Random" : "🎲 Tasodifiy";
  submitBtn.textContent = isEn ? "Start →" : "Boshlash →";
  populateCountries(searchInput.value);
}

const countryForm = document.getElementById("country-form");
bindFormSubmitLoading(
  countryForm,
  submitBtn,
  () => (langSelect.value === "en" ? "Generating..." : "Tayyorlanmoqda...")
);

langSelect.value = resolveStudioLang(new URLSearchParams(window.location.search));

langSelect.addEventListener("change", () => {
  setStudioLang(langSelect.value);
  updateLabels();
});
searchInput.addEventListener("input", () => populateCountries(searchInput.value));
randomBtn.addEventListener("click", () => {
  const lang = langSelect.value === "en" ? "en" : "uz";
  setButtonLoading(randomBtn, true, lang === "en" ? "Loading..." : "Yuklanmoqda...");
  window.location.href = `./player.html?country=random&lang=${lang}`;
});

updateLabels();
