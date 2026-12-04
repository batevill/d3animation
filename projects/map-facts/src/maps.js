import { geoOrthographic, geoMercator, geoPath, geoGraticule10 } from "d3-geo";
import { feature } from "topojson-client";
import world50 from "world-atlas/countries-50m.json";
import world110 from "world-atlas/countries-110m.json";

const countries110 = feature(world110, world110.objects.countries);
const countries50 = feature(world50, world50.objects.countries);

const byId50 = new Map(countries50.features.map((f) => [String(f.id), f]));
export const uzbekistan50 = byId50.get("860");
export const liechtenstein50 = byId50.get("438");

const graticule = geoGraticule10();

// Pre-filter European & Central Asian country subsets for snappy 60fps/headless rendering
const EUROPE_IDS = new Set([
  "438", "756", "040", "276", "380", "250", "191", "705", "203", "703", "348", "056", "442", "528",
]);
const CENTRAL_ASIA_IDS = new Set([
  "860", "398", "417", "762", "795", "004", "364", "031", "643", "156", "586", "356", "268", "051",
]);

const europeCountries = countries50.features.filter((f) => EUROPE_IDS.has(String(f.id)));
const centralAsiaCountries = countries50.features.filter((f) => CENTRAL_ASIA_IDS.has(String(f.id)));

function drawLabelPill(ctx, x, y, text, bg = "#0f172a", fg = "#ffffff", border = "#38bdf8", size = 18) {
  ctx.save();
  ctx.font = `900 ${size}px Inter, system-ui, sans-serif`;
  const w = ctx.measureText(text).width + 26;
  const h = size + 16;
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - h / 2, w, h, h / 2);
  ctx.fill();
  ctx.strokeStyle = border;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = fg;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, y + 1);
  ctx.restore();
}

export function drawMapPin(ctx, x, y, color = "#ef4444", label = "!", scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  ctx.fillStyle = color;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, -28, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-10, -14);
  ctx.lineTo(10, -14);
  ctx.lineTo(0, 0);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = color === "#fbbf24" ? "#0f172a" : "#ffffff";
  ctx.font = "900 20px Inter, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 0, -28);
  ctx.restore();
}

/**
 * Real Natural Earth orthographic 3D globe using d3-geo.
 */
export function drawRealGlobe(ctx, cx, cy, r, rotateLonLat, t = 0, showPins = false) {
  const proj = geoOrthographic()
    .scale(r)
    .translate([cx, cy])
    .clipAngle(90)
    .rotate(rotateLonLat);

  const path = geoPath(proj, ctx);

  ctx.save();

  // Outer atmosphere glow
  const glow = ctx.createRadialGradient(cx, cy, r * 0.85, cx, cy, r * 1.25);
  glow.addColorStop(0, "rgba(56, 189, 248, 0.35)");
  glow.addColorStop(1, "rgba(56, 189, 248, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.25, 0, Math.PI * 2);
  ctx.fill();

  // Ocean sphere
  const ocean = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
  ocean.addColorStop(0, "#38bdf8");
  ocean.addColorStop(1, "#0369a1");
  ctx.fillStyle = ocean;
  ctx.beginPath();
  path({ type: "Sphere" });
  ctx.fill();

  // Graticule lines
  ctx.strokeStyle = "rgba(255,255,255,0.16)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  path(graticule);
  ctx.stroke();

  // All countries (110m for crisp clean continents + borders)
  ctx.fillStyle = "#4ade80";
  ctx.strokeStyle = "#14532d";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  path(countries110);
  ctx.fill();
  ctx.stroke();

  // Highlight Uzbekistan using high-res 50m polygon
  if (uzbekistan50) {
    ctx.fillStyle = "#fbbf24";
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    path(uzbekistan50);
    ctx.fill();
    ctx.stroke();
  }

  // Highlight Liechtenstein dot on globe
  const liPt = proj([9.55, 47.14]);
  if (liPt) {
    ctx.fillStyle = "#ef4444";
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(liPt[0], liPt[1], 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Globe rim
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  path({ type: "Sphere" });
  ctx.stroke();

  if (showPins) {
    const pulse = 1 + Math.sin(t * 7) * 0.08;
    const liPin = proj([9.55, 47.14]);
    const uzPin = proj([64.5, 41.3]);
    if (liPin) drawMapPin(ctx, liPin[0], liPin[1], "#ef4444", "1", pulse);
    if (uzPin) drawMapPin(ctx, uzPin[0], uzPin[1], "#fbbf24", "2", pulse);
  }

  ctx.restore();
}

/**
 * Real Europe map card showing Liechtenstein surrounded by Switzerland & Austria,
 * with a dashed 2-border path to the Adriatic Sea.
 */
export function drawEuropeCard(ctx, x, y, w, h, t = 0) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 28);
  ctx.save();
  ctx.clip();

  // Ocean/Sea base (Adriatic / Ligurian Sea visible at bottom)
  ctx.fillStyle = "#0ea5e9";
  ctx.fillRect(x, y, w, h);

  const bbox = {
    type: "MultiPoint",
    coordinates: [[5.5, 44.0], [16.8, 49.2]],
  };
  const proj = geoMercator().fitExtent([[x + 12, y + 12], [x + w - 12, y + h - 12]], bbox);
  const path = geoPath(proj, ctx);

  for (const c of countries50.features) {
    const id = String(c.id);
    if (id === "438") continue;
    const isNeighbor = id === "756" || id === "040";
    ctx.fillStyle = isNeighbor ? "#86efac" : "#4ade80";
    ctx.strokeStyle = "#14532d";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    path(c);
    ctx.fill();
    ctx.stroke();
  }

  // Highlight Liechtenstein + magnifying ring so tiny border is unmistakable
  if (liechtenstein50) {
    ctx.fillStyle = "#ef4444";
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 3;
    ctx.beginPath();
    path(liechtenstein50);
    ctx.fill();
    ctx.stroke();
  }

  const liPt = proj([9.55, 47.14]);
  const atPt = proj([13.2, 46.7]); // Austria -> Slovenia/Italy border
  const seaPt = proj([13.6, 45.2]); // Adriatic Sea

  if (liPt && atPt && seaPt) {
    ctx.save();
    ctx.strokeStyle = "#ef4444";
    ctx.lineWidth = 5;
    ctx.setLineDash([12, 8]);
    ctx.lineDashOffset = -t * 40;
    ctx.beginPath();
    ctx.moveTo(liPt[0], liPt[1]);
    ctx.lineTo(atPt[0], atPt[1]);
    ctx.lineTo(seaPt[0], seaPt[1]);
    ctx.stroke();
    ctx.restore();

    // Small border crossing markers 1 & 2
    drawMapPin(ctx, (liPt[0] + atPt[0]) / 2, (liPt[1] + atPt[1]) / 2, "#f59e0b", "1", 0.72);
    drawMapPin(ctx, (atPt[0] + seaPt[0]) / 2, (atPt[1] + seaPt[1]) / 2, "#ef4444", "2", 0.72);
  }

  // Accurate country labels
  const chPt = proj([8.2, 46.8]);
  const auPt = proj([14.2, 47.5]);
  const adriaticPt = proj([14.4, 44.3]);
  if (chPt) drawLabelPill(ctx, chPt[0] - 30, chPt[1] + 8, "SWITZERLAND", "#0f172a", "#ffffff", "#86efac", 16);
  if (auPt) drawLabelPill(ctx, auPt[0], auPt[1] - 12, "AUSTRIA", "#0f172a", "#ffffff", "#86efac", 16);
  if (liPt) drawLabelPill(ctx, liPt[0], liPt[1] - 42, "LIECHTENSTEIN • 2 BORDERS", "#ef4444", "#ffffff", "#ffffff", 18);
  if (adriaticPt) drawLabelPill(ctx, adriaticPt[0], adriaticPt[1], "ADRIATIC SEA", "#0369a1", "#ffffff", "#ffffff", 15);

  ctx.restore();
  ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();
}

/**
 * Real Central Asia map card showing exact Uzbekistan & neighbor borders + Caspian Sea (Lake).
 */
export function drawCentralAsiaCard(ctx, x, y, w, h, t = 0) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 28);
  ctx.save();
  ctx.clip();

  // Water base (makes Caspian Sea appear naturally with exact coastline!)
  ctx.fillStyle = "#0ea5e9";
  ctx.fillRect(x, y, w, h);

  const bbox = {
    type: "MultiPoint",
    coordinates: [[46.8, 35.2], [80.8, 47.6]],
  };
  const proj = geoMercator().fitExtent([[x + 14, y + 14], [x + w - 14, y + h - 14]], bbox);
  const path = geoPath(proj, ctx);

  for (const c of countries50.features) {
    const id = String(c.id);
    if (id === "860") continue;
    const isNeighbor = ["398", "417", "762", "795", "004"].includes(id);
    ctx.fillStyle = isNeighbor ? "#bef264" : "#86efac";
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    path(c);
    ctx.fill();
    ctx.stroke();
  }

  // Real Uzbekistan highlight
  if (uzbekistan50) {
    ctx.fillStyle = "#fbbf24";
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    path(uzbekistan50);
    ctx.fill();
    ctx.stroke();
  }

  // Animated 2-border escape route (Uzbekistan -> Turkmenistan -> Iran -> Persian Gulf / or via Kazakhstan -> Russia -> Sea)
  const uzStart = proj([64.5, 41.3]);
  const tmMid = proj([58.5, 39.0]);
  const irEnd = proj([54.0, 35.5]);
  if (uzStart && tmMid && irEnd) {
    ctx.save();
    ctx.strokeStyle = "#ef4444";
    ctx.lineWidth = 5;
    ctx.setLineDash([12, 8]);
    ctx.lineDashOffset = -t * 40;
    ctx.beginPath();
    ctx.moveTo(uzStart[0], uzStart[1]);
    ctx.lineTo(tmMid[0], tmMid[1]);
    ctx.lineTo(irEnd[0], irEnd[1]);
    ctx.stroke();
    ctx.restore();
    drawMapPin(ctx, tmMid[0], tmMid[1], "#f59e0b", "1", 0.72);
    drawMapPin(ctx, irEnd[0], irEnd[1], "#ef4444", "2", 0.72);
  }

  // Accurate geo-projected labels
  const uzLbl = proj([64.5, 41.7]);
  const kzLbl = proj([66.0, 46.2]);
  const kgLbl = proj([75.0, 41.5]);
  const tjLbl = proj([71.2, 38.6]);
  const tmLbl = proj([59.5, 39.2]);
  const caspianLbl = proj([50.8, 41.5]);

  if (kzLbl) drawLabelPill(ctx, kzLbl[0], kzLbl[1], "KAZAKHSTAN", "#1e293b", "#ffffff", "#4ade80", 15);
  if (kgLbl) drawLabelPill(ctx, kgLbl[0], kgLbl[1], "KYRGYZSTAN", "#1e293b", "#ffffff", "#4ade80", 14);
  if (tjLbl) drawLabelPill(ctx, tjLbl[0], tjLbl[1], "TAJIKISTAN", "#1e293b", "#ffffff", "#4ade80", 14);
  if (tmLbl) drawLabelPill(ctx, tmLbl[0] - 25, tmLbl[1] + 28, "TURKMENISTAN", "#1e293b", "#ffffff", "#4ade80", 14);
  if (caspianLbl) drawLabelPill(ctx, caspianLbl[0], caspianLbl[1], "CASPIAN = LAKE", "#0369a1", "#ffffff", "#ffffff", 15);
  if (uzLbl) drawLabelPill(ctx, uzLbl[0], uzLbl[1] - 32, "UZBEKISTAN", "#0f172a", "#fbbf24", "#fbbf24", 20);

  ctx.restore();
  ctx.strokeStyle = "rgba(251, 191, 36, 0.65)";
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();
}

/**
 * Real close-up Uzbekistan map for Fact 4 (Gold / Muruntau) with accurate lat/lon pins.
 */
export function drawUzbekistanGoldMap(ctx, x, y, w, h) {
  if (!uzbekistan50) return;
  const proj = geoMercator().fitExtent([[x + 30, y + 30], [x + w - 30, y + h - 30]], uzbekistan50);
  const path = geoPath(proj, ctx);

  ctx.save();
  // Softly draw surrounding neighbors clipped to box for context
  ctx.beginPath();
  ctx.roundRect(x - 20, y - 20, w + 40, h + 40, 26);
  ctx.clip();

  ctx.fillStyle = "rgba(120, 53, 15, 0.35)";
  ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
  ctx.lineWidth = 2;
  for (const c of centralAsiaCountries) {
    if (String(c.id) === "860") continue;
    ctx.beginPath();
    path(c);
    ctx.fill();
    ctx.stroke();
  }

  // Real Uzbekistan border in bright gold
  ctx.fillStyle = "#fbbf24";
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  path(uzbekistan50);
  ctx.fill();
  ctx.stroke();

  // Exact GPS coordinates!
  const muruntau = proj([64.57, 41.50]); // Navoiy / Kyzylkum Desert
  const tashkent = proj([69.24, 41.30]);

  if (tashkent) {
    ctx.fillStyle = "#0f172a";
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(tashkent[0], tashkent[1], 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawLabelPill(ctx, tashkent[0] + 68, tashkent[1] - 32, "TASHKENT", "#0f172a", "#ffffff", "#38bdf8", 16);
  }

  if (muruntau) {
    drawMapPin(ctx, muruntau[0], muruntau[1], "#ef4444", "Au", 1.15);
    drawLabelPill(ctx, muruntau[0], muruntau[1] - 66, "MURUNTAU (NAVOIY)", "#ef4444", "#ffffff", "#ffffff", 18);
  }

  ctx.restore();
}
