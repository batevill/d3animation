/**
 * Deterministic 1080x1920 World Countries Educational Shorts Renderer (Node Skia + Browser).
 * Renders real Natural Earth globe/map geometry (`d3-geo` + `world-atlas`), animated counters,
 * continent/capital cards, and fun country facts with zero Math.random() calls.
 */
import { geoAzimuthalEqualArea, geoGraticule10, geoOrthographic, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import world50 from "world-atlas/countries-50m.json" with { type: "json" };
import world110 from "world-atlas/countries-110m.json" with { type: "json" };
import {
  FONT_FAMILY,
  clamp01,
  drawCelebrationBurst,
  drawMiniStar,
  drawOutlinedText,
  drawWrappedPill,
  easeInOutCubic,
  easeOutBack,
  getLogicalCanvasSize,
  lerpNum,
} from "../../../shared/canvasHelpers.js";

const countries110 = feature(world110, world110.objects.countries);
const countries50 = feature(world50, world50.objects.countries);
const byId50 = new Map();
for (const f of countries50.features) {
  if (f.id == null) continue;
  const id = String(f.id);
  if (!byId50.has(id)) byId50.set(id, []);
  byId50.get(id).push(f);
}
function getCountryFeatureCollection(worldId) {
  if (!worldId) return null;
  const feats = byId50.get(String(worldId));
  return feats && feats.length > 0 ? { type: "FeatureCollection", features: feats } : null;
}
const graticule = geoGraticule10();

function formatInt(n) {
  return Math.round(n)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

function formatArea(a) {
  const num = Number(a);
  if (!Number.isFinite(num)) return "0";
  if (Number.isInteger(num) || num >= 10) return formatInt(num);
  return num.toFixed(2);
}

function drawBackdrop(ctx, W, H, t, palette) {
  const bg1 = palette?.bg1 || "#1e1b4b";
  const bg2 = palette?.bg2 || "#0f172a";
  const accent = palette?.accent || "#fbbf24";

  const g = ctx.createRadialGradient(W * 0.5, H * 0.36, 40, W * 0.5, H * 0.5, H * 0.78);
  g.addColorStop(0, bg1);
  g.addColorStop(1, bg2);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Subtle deterministic twinkling stars
  ctx.save();
  for (let i = 0; i < 36; i++) {
    const sx = ((i * 197 + 43) % (W - 40)) + 20;
    const sy = ((i * 313 + 71) % (H - 80)) + 40;
    const tw = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2.6 + i * 1.3));
    const r = 1.8 + (i % 3) * 1.1;
    ctx.globalAlpha = tw;
    ctx.fillStyle = i % 5 === 0 ? accent : "#ffffff";
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Gentle floating bokeh accents
  ctx.save();
  for (let i = 0; i < 8; i++) {
    const bx = ((i * 251 + t * (10 + (i % 3) * 5)) % (W + 160)) - 80;
    const by = H * 0.14 + ((i * 211) % (H * 0.72)) + Math.sin(t * 1.1 + i) * 18;
    const br = 36 + (i % 4) * 22;
    ctx.globalAlpha = 0.06;
    ctx.fillStyle = i % 2 === 0 ? accent : "#38bdf8";
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawChannelBadge(ctx, W, H, sc, label = "TinyMind123", isWide = false, safePad = 0) {
  ctx.save();
  const fontSize = Math.round(18 * sc);
  ctx.font = `900 ${fontSize}px ${FONT_FAMILY}`;
  const textW = ctx.measureText(label).width;
  const starR = 8 * sc;
  const padX = 14 * sc;
  const gap = 8 * sc;
  const h = 36 * sc;
  const w = padX * 2 + starR * 2 + gap + textW;
  const x = isWide ? Math.max(24, safePad) : W / 2 - w / 2;
  const cy = isWide ? H - h / 2 - 18 : H * 0.062;
  const y = cy - h / 2;

  ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
  ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
  ctx.lineWidth = 2.2 * sc;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fill();
  ctx.stroke();

  drawMiniStar(ctx, x + padX + starR, cy, starR, starR * 0.46, 0, "#ffd43b", "#0f172a");
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(label, x + padX + starR * 2 + gap, cy + 1);
  ctx.restore();
}

function drawMapPin(ctx, x, y, color = "#ef4444", label = "★", scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  ctx.fillStyle = "rgba(15, 23, 42, 0.32)";
  ctx.beginPath();
  ctx.ellipse(0, 3, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = color;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(0, -30, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-10, -16);
  ctx.lineTo(10, -16);
  ctx.lineTo(0, 0);
  ctx.closePath();
  ctx.fill();

  if (label === "★") {
    drawMiniStar(ctx, 0, -30, 11, 5.2, 0, color === "#fbbf24" ? "#0f172a" : "#fbbf24", "#0f172a");
  } else {
    ctx.fillStyle = color === "#fbbf24" ? "#0f172a" : "#ffffff";
    ctx.font = `900 18px ${FONT_FAMILY}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, 0, -30);
  }
  ctx.restore();
}

function drawGlobe(ctx, cx, cy, r, centerLonLat, rotateOffset, t, countryFeat, accent) {
  const proj = geoOrthographic()
    .scale(r)
    .translate([cx, cy])
    .clipAngle(90)
    .rotate([-(centerLonLat[0] + rotateOffset), -centerLonLat[1] * 0.72]);
  const path = geoPath(proj, ctx);

  ctx.save();
  // Atmosphere glow
  const glow = ctx.createRadialGradient(cx, cy, r * 0.86, cx, cy, r * 1.24);
  glow.addColorStop(0, "rgba(56, 189, 248, 0.35)");
  glow.addColorStop(1, "rgba(56, 189, 248, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.24, 0, Math.PI * 2);
  ctx.fill();

  // Ocean sphere
  const ocean = ctx.createRadialGradient(cx - r * 0.28, cy - r * 0.28, r * 0.1, cx, cy, r);
  ocean.addColorStop(0, "#38bdf8");
  ocean.addColorStop(1, "#0369a1");
  ctx.fillStyle = ocean;
  ctx.beginPath();
  path({ type: "Sphere" });
  ctx.fill();

  // Grid
  ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  path(graticule);
  ctx.stroke();

  // World landmass
  ctx.fillStyle = "#4ade80";
  ctx.strokeStyle = "#14532d";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  path(countries110);
  ctx.fill();
  ctx.stroke();

  // Highlighted target country
  if (countryFeat) {
    ctx.fillStyle = accent;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    path(countryFeat);
    ctx.fill();
    ctx.stroke();
  } else {
    const fallbackPt = proj(centerLonLat);
    if (fallbackPt) {
      ctx.fillStyle = accent;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(fallbackPt[0], fallbackPt[1], 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Globe rim
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  path({ type: "Sphere" });
  ctx.stroke();

  // Target radar pulse + pin when near front
  const pt = proj(centerLonLat);
  if (pt) {
    const pulse = (t * 1.6) % 1;
    ctx.strokeStyle = `rgba(251, 191, 36, ${(1 - pulse) * 0.85})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(pt[0], pt[1], 14 + pulse * 46, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "#ef4444";
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(pt[0], pt[1], 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawZoomMapCard(ctx, x, y, w, h, country, countryFeat, t, accent) {
  const center = country.center || [0, 20];
  const area = Math.max(200, Number(country.area) || 100000);
  const mapScale = Math.max(460, Math.min(2750, 14500 / Math.pow(area, 0.19)));

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 30);
  ctx.save();
  ctx.clip();

  // Ocean backdrop
  const sea = ctx.createLinearGradient(x, y, x, y + h);
  sea.addColorStop(0, "#0284c7");
  sea.addColorStop(1, "#0ea5e9");
  ctx.fillStyle = sea;
  ctx.fillRect(x, y, w, h);

  const proj = geoAzimuthalEqualArea()
    .rotate([-center[0], -center[1]])
    .scale(mapScale)
    .translate([x + w / 2, y + h / 2]);
  const path = geoPath(proj, ctx);

  ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  path(graticule);
  ctx.stroke();

  // Neighbors
  ctx.fillStyle = "#86efac";
  ctx.strokeStyle = "#166534";
  ctx.lineWidth = 2;
  for (const feat of countries50.features) {
    if (country.worldId && String(feat.id) === String(country.worldId)) continue;
    ctx.beginPath();
    path(feat);
    ctx.fill();
    ctx.stroke();
  }

  // Highlighted country
  if (countryFeat) {
    ctx.fillStyle = accent;
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 4;
    ctx.beginPath();
    path(countryFeat);
    ctx.fill();
    ctx.stroke();
  } else {
    const fallbackPt = proj(center);
    if (fallbackPt) {
      ctx.fillStyle = accent;
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(fallbackPt[0], fallbackPt[1], 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Capital / center pin
  const pt = proj(center);
  if (pt) {
    const pulse = (t * 1.5) % 1;
    ctx.strokeStyle = `rgba(239, 68, 68, ${(1 - pulse) * 0.85})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(pt[0], pt[1], 14 + pulse * 44, 0, Math.PI * 2);
    ctx.stroke();

    const pinScale = 1.15 + Math.sin(t * 6) * 0.06;
    drawMapPin(ctx, pt[0], pt[1], "#ef4444", "★", pinScale);
  }

  ctx.restore();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.78)";
  ctx.lineWidth = 4.5;
  ctx.stroke();
  ctx.restore();
}

function drawGlassCard(ctx, x, y, w, h, border = "rgba(255,255,255,0.28)", bg = "rgba(15, 23, 42, 0.78)") {
  ctx.save();
  ctx.fillStyle = bg;
  ctx.strokeStyle = border;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 26);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawWrappedTextBox(ctx, text, cx, cy, maxW, maxH, baseSize = 40, color = "#ffffff") {
  ctx.save();
  const words = String(text).trim().split(/\s+/);
  let fs = baseSize;
  let lines = [];

  const layout = (size) => {
    ctx.font = `800 ${size}px ${FONT_FAMILY}`;
    const out = [];
    let cur = "";
    for (const w of words) {
      const test = cur ? `${cur} ${w}` : w;
      if (ctx.measureText(test).width <= maxW) {
        cur = test;
      } else {
        if (cur) out.push(cur);
        cur = w;
      }
    }
    if (cur) out.push(cur);
    return out;
  };

  lines = layout(fs);
  while ((lines.length * fs * 1.32 > maxH || Math.max(...lines.map((l) => ctx.measureText(l).width)) > maxW) && fs > 22) {
    fs -= 2;
    lines = layout(fs);
  }

  const lineH = fs * 1.32;
  const startY = cy - ((lines.length - 1) * lineH) / 2;
  ctx.font = `800 ${fs}px ${FONT_FAMILY}`;
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  lines.forEach((line, i) => {
    ctx.fillText(line, cx, startY + i * lineH);
  });
  ctx.restore();
}

function fitOutlinedTitle(ctx, text, cx, cy, maxW, maxFontSize, fill, stroke, scale = 1) {
  let fs = maxFontSize;
  ctx.save();
  ctx.font = `900 ${fs}px ${FONT_FAMILY}`;
  const w = ctx.measureText(text).width;
  if (w > maxW) {
    fs = Math.max(34, Math.floor(fs * (maxW / w)));
  }
  ctx.restore();
  drawOutlinedText(ctx, text, cx, cy, fs, fill, stroke, scale);
}

/**
 * Main deterministic frame renderer for 195 World Countries (16:9 TV/Desktop & 9:16 Mobile/Shorts).
 */
export function renderCountryFrame(ctx, t, timeline) {
  const { W: rawW, H: rawH } = getLogicalCanvasSize(ctx);
  const isWide = rawW >= rawH * 1.1;

  const country = timeline?.country || {
    num: 43,
    uz: "O'zbekiston",
    en: "Uzbekistan",
    iso3: "UZB",
    worldId: "860",
    capitalUz: "Toshkent",
    capitalEn: "Tashkent",
    continentUz: "Osiyo",
    continentEn: "Asia",
    regionUz: "Markaziy Osiyo",
    regionEn: "Central Asia",
    pop: 37724223,
    area: 448978,
    land: 425400,
    water: 23578,
    density: 88.68,
    worldPopSharePct: 0.457,
    popRank: 43,
    areaRank: 56,
    densityRank: 102,
    center: [63.3, 41.78],
    factUz: "Dunyodagi ikki karra dengizga chiqish imkoni yo'q ikki davlatdan biri.",
    factEn: "Uzbekistan is one of only two double-landlocked countries in the entire world.",
  };

  const lang = timeline?.lang === "en" ? "en" : "uz";
  const palette = timeline?.palette || { bg1: "#1e1b4b", bg2: "#0f172a", accent: "#fbbf24", badge: "#f59e0b" };
  const countryFeat = getCountryFeatureCollection(country.worldId);

  const items = timeline?.items || [];
  let active = items.find((it) => t >= it.start && t <= it.end);
  if (!active && items.length > 0) {
    active = [...items].reverse().find((it) => t >= it.start) || items[0];
  }
  const kind = active?.kind || "hook";
  const localT = active ? Math.max(0, t - active.start) : t;
  const dur = active ? Math.max(0.4, active.end - active.start) : 3;
  const p = clamp01(localT / dur);

  drawBackdrop(ctx, rawW, rawH, t, palette);
  const displayName = (lang === "en" ? country.en : country.uz).toUpperCase();
  const headerText =
    lang === "en"
      ? `WORLD COUNTRIES  •  ${country.iso3}`
      : `DUNYO DAVLATLARI  •  ${country.iso3}`;

  if (isWide) {
    const W = rawW;
    const H = rawH;
    const safeTop = typeof timeline?._safeTop === "number" && timeline._safeTop > 0 ? timeline._safeTop : 0;
    const sc = Math.max(0.56, Math.min(1.06, Math.min(W / 1480, Math.max(380, H - safeTop) / 780)));
    const safePad = Math.max(28, Math.round(W * 0.032));
    const bodyTop = safeTop > 0 ? safeTop + 14 * sc : H * 0.075;
    const bodyBot = H - 24 * sc;
    const midY = bodyTop + (bodyBot - bodyTop) * 0.50;

    drawChannelBadge(ctx, W, H, sc, "TinyMind123", true, safePad);
    drawWrappedPill(ctx, W / 2, bodyTop + 16 * sc, headerText, "rgba(15, 23, 42, 0.78)", palette.accent, "#ffffff", Math.round(22 * sc), W * 0.55);

    if (kind === "hook") {
      const spinP = easeInOutCubic(clamp01(p * 1.45));
      const rotOffset = lerpNum(-55, 0, spinP);
      const globeScale = lerpNum(0.88, 1.05, easeOutBack(clamp01(p * 1.6)));
      const globeR = Math.round(Math.min(255 * sc, (bodyBot - bodyTop) * 0.36) * globeScale);
      drawGlobe(ctx, W * 0.33, midY + 12 * sc, globeR, country.center || [0, 20], rotOffset, t, countryFeat, palette.accent);

      const nameScale = easeOutBack(clamp01((localT - 0.12) / 0.35));
      fitOutlinedTitle(ctx, displayName, W * 0.72, midY - 34 * sc, W * 0.44, Math.round(74 * sc), palette.accent, "#0f172a", nameScale);

      const subText = lang === "en" ? `${country.continentEn.toUpperCase()} • LET'S EXPLORE!` : `${country.continentUz.toUpperCase()} • SAYOHAT BOSHLANDI!`;
      drawWrappedPill(ctx, W * 0.72, midY + 74 * sc, subText, "#0f172a", "#ffffff", palette.accent, Math.round(25 * sc), W * 0.44, "star", t * 1.2);
      return;
    }

    if (kind === "location") {
      const enter = easeOutBack(clamp01(localT / 0.32));
      const mapW = Math.min(W * 0.44, 620 * sc);
      const mapH = Math.min((bodyBot - bodyTop) * 0.68, 440 * sc);
      ctx.save();
      ctx.translate(W * 0.30, midY + 14 * sc);
      ctx.scale(enter, enter);
      drawZoomMapCard(ctx, -mapW / 2, -mapH / 2, mapW, mapH, country, countryFeat, t, palette.accent);
      ctx.restore();

      const cardW = Math.min(W * 0.42, 540 * sc);
      const cardH = Math.round(146 * sc);
      const cardX = W * 0.73;

      const card1Pop = easeOutBack(clamp01((localT - 0.10) / 0.30));
      const regionEn = country.regionEn || country.continentEn;
      ctx.save();
      ctx.translate(cardX, midY - 76 * sc);
      ctx.scale(card1Pop, card1Pop);
      drawGlassCard(ctx, -cardW / 2, -cardH / 2, cardW, cardH, "#38bdf8");
      const locTitle = lang === "en" ? "CONTINENT & REGION" : "QIT’A VA MINTAQA";
      const locVal =
        lang === "en"
          ? (regionEn.toLowerCase() === country.continentEn.toLowerCase()
              ? country.continentEn
              : `${country.continentEn} • ${regionEn}`)
          : `${country.continentUz} • ${country.regionUz}`;
      drawOutlinedText(ctx, locTitle, 0, -cardH * 0.24, Math.round(20 * sc), "#38bdf8", "#0f172a");
      drawWrappedTextBox(ctx, locVal, 0, cardH * 0.14, cardW * 0.90, cardH * 0.48, Math.round(30 * sc), "#ffffff");
      ctx.restore();

      const card2Pop = easeOutBack(clamp01((localT - 0.25) / 0.30));
      const capDisplay = lang === "en" ? (country.capitalEn || country.capitalUz) : country.capitalUz;
      ctx.save();
      ctx.translate(cardX, midY + 98 * sc);
      ctx.scale(card2Pop, card2Pop);
      drawGlassCard(ctx, -cardW / 2, -cardH / 2, cardW, cardH, palette.accent);
      const capTitle = lang === "en" ? "CAPITAL CITY" : "POYTAXTI";
      drawOutlinedText(ctx, capTitle, 0, -cardH * 0.24, Math.round(20 * sc), palette.accent, "#0f172a");
      drawWrappedTextBox(ctx, capDisplay, 0, cardH * 0.14, cardW * 0.90, cardH * 0.48, Math.round(34 * sc), "#ffffff");
      ctx.restore();
      return;
    }

    if (kind === "stats") {
      const titleY = bodyTop + 88 * sc;
      fitOutlinedTitle(ctx, displayName, W * 0.5, titleY, W * 0.80, Math.round(50 * sc), "#ffffff", "#0f172a");

      const countP = easeInOutCubic(clamp01(localT / Math.min(1.6, dur * 0.55)));
      const animPop = Math.round(country.pop * countP);
      const animArea = country.area * countP;

      const cardW = Math.min(W * 0.41, 560 * sc);
      const cardH = Math.min(264 * sc, (bodyBot - titleY) * 0.56);
      const yTop = titleY + 52 * sc;
      const leftX = W * 0.5 - cardW - 22 * sc;
      const rightX = W * 0.5 + 22 * sc;

      // Left Card: Population
      drawGlassCard(ctx, leftX, yTop, cardW, cardH, palette.accent);
      const popTitle = lang === "en" ? "POPULATION" : "AHOLI SONI";
      const popRankLbl = lang === "en" ? `#${country.popRank} IN WORLD` : `DUNYODA #${country.popRank}-O‘RIN`;
      drawOutlinedText(ctx, popTitle, leftX + cardW * 0.28, yTop + 38 * sc, Math.round(22 * sc), palette.accent, "#0f172a");
      drawWrappedPill(ctx, leftX + cardW * 0.72, yTop + 38 * sc, popRankLbl, palette.accent, "#0f172a", "#ffffff", Math.round(16 * sc), cardW * 0.42);
      const popSuffix = lang === "en" ? "" : " kishi";
      fitOutlinedTitle(ctx, `${formatInt(animPop)}${popSuffix}`, leftX + cardW * 0.5, yTop + cardH * 0.44, cardW * 0.88, Math.round(50 * sc), "#ffffff", "#0f172a");

      const barW = cardW * 0.84;
      const barX1 = leftX + (cardW - barW) / 2;
      const barY = yTop + cardH * 0.67;
      ctx.fillStyle = "rgba(255, 255, 255, 0.16)";
      ctx.beginPath();
      ctx.roundRect(barX1, barY, barW, 18 * sc, 9 * sc);
      ctx.fill();
      ctx.fillStyle = palette.accent;
      ctx.beginPath();
      ctx.roundRect(barX1, barY, barW * Math.max(0.03, Math.min(1, (country.worldPopSharePct / 20) * countP)), 18 * sc, 9 * sc);
      ctx.fill();
      const shareTxt = lang === "en" ? `${country.worldPopSharePct}% of world population` : `Dunyo aholisining ${country.worldPopSharePct}% qismi`;
      drawWrappedTextBox(ctx, shareTxt, leftX + cardW * 0.5, yTop + cardH * 0.84, barW, 34 * sc, Math.round(19 * sc), "#cbd5e1");

      // Right Card: Area
      drawGlassCard(ctx, rightX, yTop, cardW, cardH, "#38bdf8");
      const areaTitle = lang === "en" ? "TOTAL AREA" : "UMUMIY MAYDONI";
      const areaRankLbl = lang === "en" ? `#${country.areaRank} IN WORLD` : `DUNYODA #${country.areaRank}-O‘RIN`;
      drawOutlinedText(ctx, areaTitle, rightX + cardW * 0.28, yTop + 38 * sc, Math.round(22 * sc), "#38bdf8", "#0f172a");
      drawWrappedPill(ctx, rightX + cardW * 0.72, yTop + 38 * sc, areaRankLbl, "#38bdf8", "#0f172a", "#ffffff", Math.round(16 * sc), cardW * 0.42);
      fitOutlinedTitle(ctx, `${formatArea(animArea)} km²`, rightX + cardW * 0.5, yTop + cardH * 0.44, cardW * 0.88, Math.round(48 * sc), "#ffffff", "#0f172a");

      const barX2 = rightX + (cardW - barW) / 2;
      const landRatio = country.area > 0 ? clamp01(country.land / country.area) : 1;
      ctx.fillStyle = "#0ea5e9";
      ctx.beginPath();
      ctx.roundRect(barX2, barY, barW, 18 * sc, 9 * sc);
      ctx.fill();
      ctx.fillStyle = "#4ade80";
      ctx.beginPath();
      ctx.roundRect(barX2, barY, Math.max(16 * sc, barW * landRatio * countP), 18 * sc, 9 * sc);
      ctx.fill();
      const lwText =
        lang === "en"
          ? `Land: ${formatArea(country.land)} km²  •  Water: ${formatArea(country.water)} km²`
          : `Quruqlik: ${formatArea(country.land)} km²  •  Suv: ${formatArea(country.water)} km²`;
      drawWrappedTextBox(ctx, lwText, rightX + cardW * 0.5, yTop + cardH * 0.84, barW, 34 * sc, Math.round(18 * sc), "#cbd5e1");

      const densText =
        lang === "en"
          ? `LAND DENSITY: ${country.density}/km²  •  RANK #${country.densityRank}`
          : `ZICHLIK (QURUQLIK): ${country.density}/km²  •  #${country.densityRank}-O‘RIN`;
      drawWrappedPill(ctx, W * 0.5, Math.min(bodyBot - 36 * sc, yTop + cardH + 58 * sc), densText, "#0f172a", "#ffffff", "#4ade80", Math.round(23 * sc), W * 0.72);
      return;
    }

    if (kind === "fact") {
      const pop = easeOutBack(clamp01(localT / 0.35));
      const badgeLbl = lang === "en" ? "FUN FACT!" : "QIZIQARLI FAKT!";
      const mapSize = Math.round(Math.min(360 * sc, (bodyBot - bodyTop) * 0.56));
      ctx.save();
      ctx.translate(W * 0.28, midY - 12 * sc);
      ctx.scale(pop, pop);
      drawZoomMapCard(ctx, -mapSize / 2, -mapSize / 2, mapSize, mapSize, country, countryFeat, t, palette.accent);
      ctx.restore();
      fitOutlinedTitle(ctx, displayName, W * 0.28, midY + mapSize / 2 + 44 * sc, W * 0.42, Math.round(48 * sc), palette.accent, "#0f172a");

      const factW = Math.min(W * 0.46, 620 * sc);
      const factH = Math.round(Math.min(310 * sc, (bodyBot - bodyTop) * 0.56));
      drawWrappedPill(ctx, W * 0.72, midY - factH / 2 - 42 * sc, badgeLbl, palette.accent, "#0f172a", "#ffffff", Math.round(30 * sc), factW, "star", t * 1.4);
      const factText =
        lang === "en"
          ? (country.factEn || `${country.en} ranks #${country.popRank} in population (${formatInt(country.pop)}) and #${country.areaRank} in area (${formatArea(country.area)} km²).`)
          : country.factUz;
      drawGlassCard(ctx, W * 0.72 - factW / 2, midY - factH / 2 + 24 * sc, factW, factH, palette.accent, "rgba(15, 23, 42, 0.86)");
      drawWrappedTextBox(ctx, factText, W * 0.72, midY + 24 * sc, factW * 0.88, factH * 0.82, Math.round(34 * sc), "#ffffff");
      return;
    }

    // Outro (16:9)
    drawCelebrationBurst(ctx, W * 0.33, midY, sc, localT, palette.accent);
    const outroPop = easeOutBack(clamp01(localT / 0.35));
    ctx.save();
    ctx.translate(W * 0.33, midY + 12 * sc);
    ctx.scale(outroPop, outroPop);
    drawGlobe(ctx, 0, 0, Math.round(215 * sc), country.center || [0, 20], 0, t, countryFeat, palette.accent);
    ctx.restore();

    fitOutlinedTitle(ctx, displayName, W * 0.72, midY - 76 * sc, W * 0.44, Math.round(56 * sc), palette.accent, "#0f172a");
    const capOutro = lang === "en" ? (country.capitalEn || country.capitalUz) : country.capitalUz;
    const summary =
      lang === "en"
        ? `${capOutro}  •  ${formatInt(country.pop)}  •  ${formatArea(country.area)} km²`
        : `${capOutro}  •  ${formatInt(country.pop)} kishi  •  ${formatArea(country.area)} km²`;
    drawWrappedPill(ctx, W * 0.72, midY + 20 * sc, summary, "#0f172a", "#ffffff", "#38bdf8", Math.round(23 * sc), W * 0.44);
    const cta = lang === "en" ? "NEXT COUNTRY COMING UP!" : "KEYINGI DAVLATNI KUTING!";
    drawWrappedPill(ctx, W * 0.72, midY + 116 * sc, cta, "#22c55e", "#ffffff", "#ffffff", Math.round(30 * sc), W * 0.44, "party");
    return;
  }

  // Portrait (9:16): uniform fit into normalized 1080x1920 logical canvas
  const W = 1080;
  const H = 1920;
  const sc = 1.0;
  const fitScale = Math.min(rawW / W, rawH / H);
  ctx.save();
  ctx.translate((rawW - W * fitScale) / 2, (rawH - H * fitScale) / 2);
  ctx.scale(fitScale, fitScale);

  drawChannelBadge(ctx, W, H, sc);

  // Top category + ISO header pill (no ambiguous sequential numbering)
  drawWrappedPill(ctx, W / 2, H * 0.125, headerText, "rgba(15, 23, 42, 0.78)", palette.accent, "#ffffff", Math.round(24 * sc), W * 0.82);

  if (kind === "hook") {
    const spinP = easeInOutCubic(clamp01(p * 1.45));
    const rotOffset = lerpNum(-55, 0, spinP);
    const globeScale = lerpNum(0.88, 1.05, easeOutBack(clamp01(p * 1.6)));
    const globeR = Math.round(285 * sc * globeScale);
    drawGlobe(ctx, W / 2, H * 0.42, globeR, country.center || [0, 20], rotOffset, t, countryFeat, palette.accent);

    const nameScale = easeOutBack(clamp01((localT - 0.12) / 0.35));
    fitOutlinedTitle(ctx, displayName, W / 2, H * 0.695, W * 0.86, Math.round(78 * sc), palette.accent, "#0f172a", nameScale);

    const subText = lang === "en" ? `${country.continentEn.toUpperCase()} • LET'S EXPLORE!` : `${country.continentUz.toUpperCase()} • SAYOHAT BOSHLANDI!`;
    drawWrappedPill(ctx, W / 2, H * 0.768, subText, "#0f172a", "#ffffff", palette.accent, Math.round(26 * sc), W * 0.80, "star", t * 1.2);
    ctx.restore();
    return;
  }

  if (kind === "location") {
    const enter = easeOutBack(clamp01(localT / 0.32));
    ctx.save();
    ctx.translate(W / 2, H * 0.375);
    ctx.scale(enter, enter);
    drawZoomMapCard(ctx, -445, -310, 890, 620, country, countryFeat, t, palette.accent);
    ctx.restore();

    const card1Pop = easeOutBack(clamp01((localT - 0.10) / 0.30));
    const regionEn = country.regionEn || country.continentEn;
    ctx.save();
    ctx.translate(W / 2, H * 0.615);
    ctx.scale(card1Pop, card1Pop);
    drawGlassCard(ctx, -430, -68, 860, 136, "#38bdf8");
    const locTitle = lang === "en" ? "CONTINENT & REGION" : "QIT’A VA MINTAQA";
    const locVal =
      lang === "en"
        ? (regionEn.toLowerCase() === country.continentEn.toLowerCase()
            ? country.continentEn
            : `${country.continentEn} • ${regionEn}`)
        : `${country.continentUz} • ${country.regionUz}`;
    drawOutlinedText(ctx, locTitle, 0, -32, Math.round(21 * sc), "#38bdf8", "#0f172a");
    drawWrappedTextBox(ctx, locVal, 0, 18, 790, 64, Math.round(32 * sc), "#ffffff");
    ctx.restore();

    const card2Pop = easeOutBack(clamp01((localT - 0.25) / 0.30));
    const capDisplay = lang === "en" ? (country.capitalEn || country.capitalUz) : country.capitalUz;
    ctx.save();
    ctx.translate(W / 2, H * 0.725);
    ctx.scale(card2Pop, card2Pop);
    drawGlassCard(ctx, -430, -68, 860, 136, palette.accent);
    const capTitle = lang === "en" ? "CAPITAL CITY" : "POYTAXTI";
    drawOutlinedText(ctx, capTitle, 0, -32, Math.round(21 * sc), palette.accent, "#0f172a");
    drawWrappedTextBox(ctx, capDisplay, 0, 18, 790, 64, Math.round(36 * sc), "#ffffff");
    ctx.restore();
    ctx.restore();
    return;
  }

  if (kind === "stats") {
    fitOutlinedTitle(ctx, displayName, W / 2, H * 0.20, W * 0.86, Math.round(54 * sc), "#ffffff", "#0f172a");

    const countP = easeInOutCubic(clamp01(localT / Math.min(1.6, dur * 0.55)));
    const animPop = Math.round(country.pop * countP);
    const animArea = country.area * countP;

    // Card 1: Population
    drawGlassCard(ctx, 85, H * 0.255, W - 170, 260, palette.accent);
    const popTitle = lang === "en" ? "POPULATION" : "AHOLI SONI";
    const popRankLbl = lang === "en" ? `#${country.popRank} IN WORLD` : `DUNYODA #${country.popRank}-O‘RIN`;
    drawOutlinedText(ctx, popTitle, 270, H * 0.295, Math.round(24 * sc), palette.accent, "#0f172a");
    drawWrappedPill(ctx, W - 265, H * 0.295, popRankLbl, palette.accent, "#0f172a", "#ffffff", Math.round(19 * sc), 310);

    const popSuffix = lang === "en" ? "" : " kishi";
    fitOutlinedTitle(ctx, `${formatInt(animPop)}${popSuffix}`, W / 2, H * 0.358, W - 240, Math.round(58 * sc), "#ffffff", "#0f172a");

    // World pop share progress bar
    const shareBarW = W - 260;
    const shareX = 130;
    const shareY = H * 0.405;
    ctx.fillStyle = "rgba(255, 255, 255, 0.16)";
    ctx.beginPath();
    ctx.roundRect(shareX, shareY, shareBarW, 20, 10);
    ctx.fill();
    const fillFrac = Math.max(0.025, Math.min(1, (country.worldPopSharePct / 20) * countP));
    ctx.fillStyle = palette.accent;
    ctx.beginPath();
    ctx.roundRect(shareX, shareY, shareBarW * fillFrac, 20, 10);
    ctx.fill();

    const shareTxt =
      lang === "en"
        ? `${country.worldPopSharePct}% of world population`
        : `Dunyo aholisining ${country.worldPopSharePct}% qismi`;
    drawWrappedTextBox(ctx, shareTxt, W / 2, H * 0.440, shareBarW, 36, Math.round(22 * sc), "#cbd5e1");

    // Card 2: Area + Land/Water bar
    drawGlassCard(ctx, 85, H * 0.485, W - 170, 270, "#38bdf8");
    const areaTitle = lang === "en" ? "TOTAL AREA" : "UMUMIY MAYDONI";
    const areaRankLbl = lang === "en" ? `#${country.areaRank} IN WORLD` : `DUNYODA #${country.areaRank}-O‘RIN`;
    drawOutlinedText(ctx, areaTitle, 270, H * 0.525, Math.round(24 * sc), "#38bdf8", "#0f172a");
    drawWrappedPill(ctx, W - 265, H * 0.525, areaRankLbl, "#38bdf8", "#0f172a", "#ffffff", Math.round(19 * sc), 310);

    fitOutlinedTitle(ctx, `${formatArea(animArea)} km²`, W / 2, H * 0.590, W - 240, Math.round(56 * sc), "#ffffff", "#0f172a");

    // Land vs Water bar
    const lwW = W - 260;
    const lwX = 130;
    const lwY = H * 0.640;
    const landRatio = country.area > 0 ? clamp01(country.land / country.area) : 1;
    ctx.fillStyle = "#0ea5e9";
    ctx.beginPath();
    ctx.roundRect(lwX, lwY, lwW, 22, 11);
    ctx.fill();
    ctx.fillStyle = "#4ade80";
    ctx.beginPath();
    ctx.roundRect(lwX, lwY, Math.max(18, lwW * landRatio * countP), 22, 11);
    ctx.fill();

    const lwText =
      lang === "en"
        ? `Land: ${formatArea(country.land)} km²  •  Water: ${formatArea(country.water)} km²`
        : `Quruqlik: ${formatArea(country.land)} km²  •  Suv: ${formatArea(country.water)} km²`;
    drawWrappedTextBox(ctx, lwText, W / 2, H * 0.678, lwW, 38, Math.round(21 * sc), "#cbd5e1");

    // Card 3: Density pill
    const densText =
      lang === "en"
        ? `LAND DENSITY: ${country.density}/km²  •  RANK #${country.densityRank}`
        : `ZICHLIK (QURUQLIK): ${country.density}/km²  •  #${country.densityRank}-O‘RIN`;
    drawWrappedPill(ctx, W / 2, H * 0.768, densText, "#0f172a", "#ffffff", "#4ade80", Math.round(24 * sc), W - 140);
    ctx.restore();
    return;
  }

  if (kind === "fact") {
    const pop = easeOutBack(clamp01(localT / 0.35));
    const badgeLbl = lang === "en" ? "FUN FACT!" : "QIZIQARLI FAKT!";
    drawWrappedPill(ctx, W / 2, H * 0.21, badgeLbl, palette.accent, "#0f172a", "#ffffff", Math.round(34 * sc), W * 0.72, "star", t * 1.4);

    // Circular highlighted map emblem in center-top
    ctx.save();
    ctx.translate(W / 2, H * 0.39);
    ctx.scale(pop, pop);
    drawZoomMapCard(ctx, -195, -195, 390, 390, country, countryFeat, t, palette.accent);
    ctx.restore();

    fitOutlinedTitle(ctx, displayName, W / 2, H * 0.545, W * 0.86, Math.round(52 * sc), palette.accent, "#0f172a");

    // Fact card
    const factText =
      lang === "en"
        ? (country.factEn || `${country.en} ranks #${country.popRank} in population (${formatInt(country.pop)}) and #${country.areaRank} in area (${formatArea(country.area)} km²).`)
        : country.factUz;
    drawGlassCard(ctx, 85, H * 0.590, W - 170, 330, palette.accent, "rgba(15, 23, 42, 0.86)");
    drawWrappedTextBox(ctx, factText, W / 2, H * 0.590 + 165, W - 250, 260, Math.round(38 * sc), "#ffffff");
    ctx.restore();
    return;
  }

  // Outro
  drawCelebrationBurst(ctx, W / 2, H * 0.42, sc, localT, palette.accent);
  const outroPop = easeOutBack(clamp01(localT / 0.35));
  ctx.save();
  ctx.translate(W / 2, H * 0.34);
  ctx.scale(outroPop, outroPop);
  drawGlobe(ctx, 0, 0, 210 * sc, country.center || [0, 20], 0, t, countryFeat, palette.accent);
  ctx.restore();

  fitOutlinedTitle(ctx, displayName, W / 2, H * 0.55, W * 0.86, Math.round(58 * sc), palette.accent, "#0f172a");

  const capOutro = lang === "en" ? (country.capitalEn || country.capitalUz) : country.capitalUz;
  const summary =
    lang === "en"
      ? `${capOutro}  •  ${formatInt(country.pop)}  •  ${formatArea(country.area)} km²`
      : `${capOutro}  •  ${formatInt(country.pop)} kishi  •  ${formatArea(country.area)} km²`;
  drawWrappedPill(ctx, W / 2, H * 0.635, summary, "#0f172a", "#ffffff", "#38bdf8", Math.round(24 * sc), W * 0.86);

  const cta = lang === "en" ? "NEXT COUNTRY COMING UP!" : "KEYINGI DAVLATNI KUTING!";
  drawWrappedPill(ctx, W / 2, H * 0.745, cta, "#22c55e", "#ffffff", "#ffffff", Math.round(32 * sc), W * 0.82, "party");
  ctx.restore();
}
