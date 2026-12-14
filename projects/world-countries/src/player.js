import { renderCountryFrame } from "./worldScene.js";
import db from "../data/countries.json" with { type: "json" };

const canvas = document.getElementById("world-canvas");
const ctx = canvas.getContext("2d");
const nextBtn = document.getElementById("next-btn");

let idx = 42; // Default preview: Uzbekistan (#43)
let start = performance.now();

function buildPreviewTimeline(country) {
  return {
    lang: "uz",
    totalCountries: db.totalCount,
    palette: { bg1: "#1e1b4b", bg2: "#0f172a", accent: "#fbbf24", badge: "#f59e0b" },
    country,
    items: [
      { kind: "hook", start: 0, end: 3.5 },
      { kind: "location", start: 3.5, end: 7.5 },
      { kind: "stats", start: 7.5, end: 11.5 },
      { kind: "fact", start: 11.5, end: 15.5 },
      { kind: "outro", start: 15.5, end: 18.5 },
    ],
  };
}

if (nextBtn) {
  nextBtn.addEventListener("click", () => {
    idx = (idx + 1) % db.countries.length;
    start = performance.now();
  });
}

function tick(now) {
  const t = ((now - start) / 1000) % 18.5;
  renderCountryFrame(ctx, t, buildPreviewTimeline(db.countries[idx]));
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
