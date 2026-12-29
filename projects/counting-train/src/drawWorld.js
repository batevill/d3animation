/**
 * Responsive Animated Counting Train World (works on desktop widescreen, mobile portrait, and 1080x1920):
 * - Drifting cloudy sky & glowing bokeh sparkles
 * - Rolling green parks/gardens with blossoming trees & flowers
 * - Colorful animated steam train passing through the park
 * - Cute modular 3-second animated animals inside 3x3 safe zones
 * - Vibrant bouncy outlined numbers + word cards
 */
import { getLogicalCanvasSize } from "../../../shared/canvasHelpers.js";
import { drawFeaturedAnimals } from "./animals.js";

const NUM_COLORS = [
  { fill: "#ff3b3b", stroke: "#8c0000" }, // 0
  { fill: "#228be6", stroke: "#0b3d75" }, // 1
  { fill: "#ffd43b", stroke: "#8a6200" }, // 2
  { fill: "#da42f5", stroke: "#5c0b6e" }, // 3
  { fill: "#40c057", stroke: "#14532d" }, // 4
  { fill: "#fd7e14", stroke: "#7c2d12" }, // 5
  { fill: "#7950f2", stroke: "#3b178a" }, // 6
  { fill: "#94d82d", stroke: "#3a5c05" }, // 7
  { fill: "#ff6b6b", stroke: "#8a1515" }, // 8
  { fill: "#f06595", stroke: "#7a143c" }, // 9
];

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function easeOutBack(x) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function drawCloud(ctx, x, y, scale = 1, alpha = 0.92) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(0, 0, 48, 0, Math.PI * 2);
  ctx.arc(-52, 14, 36, 0, Math.PI * 2);
  ctx.arc(54, 12, 40, 0, Math.PI * 2);
  ctx.arc(100, 22, 28, 0, Math.PI * 2);
  ctx.arc(-92, 24, 26, 0, Math.PI * 2);
  ctx.roundRect(-96, 14, 200, 38, 19);
  ctx.fill();
  ctx.restore();
}

function drawParkTree(ctx, x, y, scale = 1, blossom = true) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  ctx.fillStyle = "#7c4a2d";
  ctx.beginPath();
  ctx.roundRect(-14, -70, 28, 76, 8);
  ctx.fill();

  ctx.fillStyle = "#2b8a3e";
  ctx.beginPath();
  ctx.arc(0, -108, 56, 0, Math.PI * 2);
  ctx.arc(-42, -82, 42, 0, Math.PI * 2);
  ctx.arc(42, -82, 42, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#40c057";
  ctx.beginPath();
  ctx.arc(-10, -118, 42, 0, Math.PI * 2);
  ctx.arc(28, -94, 30, 0, Math.PI * 2);
  ctx.fill();

  if (blossom) {
    const spots = [[-28, -118], [18, -130], [34, -84], [-42, -78], [2, -92]];
    ctx.fillStyle = "#ffdeeb";
    for (const [bx, by] of spots) {
      ctx.beginPath();
      ctx.arc(bx, by, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#f06595";
    for (const [bx, by] of spots) {
      ctx.beginPath();
      ctx.arc(bx, by, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawFlowerBed(ctx, x, y, scale = 1, color = "#ffd43b") {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = "#2f9e44";
  ctx.beginPath();
  ctx.ellipse(0, 0, 26, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = color;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.arc(i * 14, -8 - (i === 0 ? 4 : 0), 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawWheel(ctx, x, y, r, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "#1e293b";
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#f8fafc";
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(0, 0, r - 4, 0, Math.PI * 2);
  ctx.stroke();

  ctx.rotate(angle);
  ctx.strokeStyle = "#fbbf24";
  ctx.lineWidth = 3.5;
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 4);
    ctx.beginPath();
    ctx.moveTo(-r + 5, 0);
    ctx.lineTo(r - 5, 0);
    ctx.stroke();
  }
  ctx.fillStyle = "#ef4444";
  ctx.beginPath();
  ctx.arc(0, 0, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMiniStar(ctx, x, y, outerR, innerR, rot, fill, stroke = "#0f172a") {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.restore();
}

const TRAIN_SPEED = 195;

const TRAIN_PALETTES = [
  {
    name: "classic",
    loco: { boiler: "#ef4444", stripe: "#fbbf24", cab: "#fbbf24", roof: "#0ea5e9", chimney: "#334155" },
    cars: [
      { body: "#228be6", roof: "#ffd43b" },
      { body: "#40c057", roof: "#ff922b" },
      { body: "#be4bdb", roof: "#38bdf8" },
      { body: "#ff922b", roof: "#f06595" },
      { body: "#f06595", roof: "#ffd43b" },
      { body: "#06b6d4", roof: "#ff6b6b" },
    ],
  },
  {
    name: "ocean",
    loco: { boiler: "#2563eb", stripe: "#fde047", cab: "#38bdf8", roof: "#f97316", chimney: "#334155" },
    cars: [
      { body: "#ffd43b", roof: "#ef4444" },
      { body: "#ff6b6b", roof: "#2dd4bf" },
      { body: "#84cc16", roof: "#a855f7" },
      { body: "#ec4899", roof: "#fde047" },
      { body: "#fb923c", roof: "#3b82f6" },
      { body: "#2dd4bf", roof: "#f43f5e" },
    ],
  },
  {
    name: "emerald",
    loco: { boiler: "#22c55e", stripe: "#fef08a", cab: "#facc15", roof: "#ef4444", chimney: "#334155" },
    cars: [
      { body: "#fb923c", roof: "#fde047" },
      { body: "#38bdf8", roof: "#f472b6" },
      { body: "#a855f7", roof: "#a3e635" },
      { body: "#ef4444", roof: "#38bdf8" },
      { body: "#facc15", roof: "#3b82f6" },
      { body: "#e879f9", roof: "#4ade80" },
    ],
  },
  {
    name: "sunset",
    loco: { boiler: "#f97316", stripe: "#fef08a", cab: "#a855f7", roof: "#2dd4bf", chimney: "#334155" },
    cars: [
      { body: "#14b8a6", roof: "#fde047" },
      { body: "#f472b6", roof: "#38bdf8" },
      { body: "#facc15", roof: "#ef4444" },
      { body: "#3b82f6", roof: "#fb923c" },
      { body: "#84cc16", roof: "#ec4899" },
      { body: "#8b5cf6", roof: "#fbbf24" },
    ],
  },
  {
    name: "berry",
    loco: { boiler: "#ec4899", stripe: "#fef08a", cab: "#fde047", roof: "#8b5cf6", chimney: "#334155" },
    cars: [
      { body: "#38bdf8", roof: "#ff6b6b" },
      { body: "#a3e635", roof: "#f97316" },
      { body: "#6366f1", roof: "#fde047" },
      { body: "#34d399", roof: "#f472b6" },
      { body: "#fbbf24", roof: "#2563eb" },
      { body: "#f43f5e", roof: "#22d3ee" },
    ],
  },
  {
    name: "tropical",
    loco: { boiler: "#06b6d4", stripe: "#fde047", cab: "#fb7185", roof: "#facc15", chimney: "#334155" },
    cars: [
      { body: "#fb7185", roof: "#fde047" },
      { body: "#a855f7", roof: "#34d399" },
      { body: "#f59e0b", roof: "#3b82f6" },
      { body: "#4ade80", roof: "#ec4899" },
      { body: "#3b82f6", roof: "#fb923c" },
      { body: "#ec4899", roof: "#a3e635" },
    ],
  },
];

function mixHash32(h, val) {
  h ^= val | 0;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

function hashString32(str, seed = 2166136261) {
  let h = seed >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function getTimelineSeed(timeline) {
  if (!timeline) return 0x9e3779b9;
  const key = `${timeline.from ?? ""}|${timeline.to ?? ""}|${Math.round((timeline.duration ?? 0) * 100)}|${timeline.lang ?? ""}|${timeline.numbers?.length ?? 0}`;
  return hashString32(key);
}

function hashPass(seed, passIdx, salt = 0) {
  let h = mixHash32(seed, passIdx + 1);
  h = mixHash32(h, salt + 0x9e3779b9);
  return h >>> 0;
}

/**
 * Deterministically computes the active train pass (car count 3..6, palette, cycle distance, and frontX)
 * so parallel workers render identical frames and transitions occur only while 100% off-screen.
 */
export function computeTrainPassState(t, W, trainScale, timeline = null) {
  const seed = getTimelineSeed(timeline);
  const startOffset = 60 * trainScale;
  const endMargin = 60 * trainScale;
  let remaining = Math.max(0, t) * TRAIN_SPEED;
  let passIdx = 0;
  let prevCarCount = -1;
  let prevPal1 = -1;
  let prevPal2 = -1;

  while (true) {
    const rawCar = 3 + (hashPass(seed, passIdx, 1) % 4);
    const carCount =
      passIdx > 0 && rawCar === prevCarCount
        ? 3 + ((rawCar - 3 + 1 + (hashPass(seed, passIdx, 4) % 3)) % 4)
        : rawCar;

    let paletteIdx = hashPass(seed, passIdx, 2) % TRAIN_PALETTES.length;
    if (paletteIdx === prevPal1 || paletteIdx === prevPal2) {
      const step = 1 + (hashPass(seed, passIdx, 3) % (TRAIN_PALETTES.length - 1));
      for (let k = 0; k < TRAIN_PALETTES.length; k++) {
        const candidate = (paletteIdx + step + k) % TRAIN_PALETTES.length;
        if (candidate !== prevPal1 && candidate !== prevPal2) {
          paletteIdx = candidate;
          break;
        }
      }
    }

    const trainRearExtent = (213 + carCount * 215) * trainScale;
    const cycleDist = W + startOffset + trainRearExtent + endMargin;

    if (remaining < cycleDist || passIdx >= 50000) {
      return {
        passIdx,
        carCount,
        paletteIdx,
        palette: TRAIN_PALETTES[paletteIdx],
        cycleDist,
        frontX: remaining - startOffset,
      };
    }

    remaining -= cycleDist;
    prevCarCount = carCount;
    prevPal2 = prevPal1;
    prevPal1 = paletteIdx;
    passIdx++;
  }
}

function drawTrain(ctx, frontX, trackY, scale, t, trainInfo = null) {
  ctx.save();
  ctx.translate(frontX, trackY);
  ctx.scale(scale, scale);

  const wheelAngle = t * 8;
  const chugBob = Math.sin(t * 16) * 2.5;
  const passState = trainInfo?.passState;
  const carCount = Math.max(3, Math.min(6, passState?.carCount ?? 5));
  const palette = passState?.palette || TRAIN_PALETTES[0];
  const recentNums = (trainInfo?.recentNums || []).slice(-carCount);
  const activeColor = trainInfo?.activeColor || "#ffffff";
  const pulseAge = trainInfo?.pulseAge ?? 99;

  for (let idx = 0; idx < carCount; idx++) {
    const col = palette.cars[idx % palette.cars.length];
    const cx = -328 - idx * 215;
    const cy = -18 + Math.sin(t * 16 + idx + 1) * 1.8;

    ctx.fillStyle = "#334155";
    ctx.fillRect(cx + 88, cy - 28, 38, 10);

    // Optional wagon roof number board showing recent spoken numbers (latest in front car)
    const wagonItem = recentNums[recentNums.length - 1 - idx];
    if (wagonItem !== undefined && wagonItem.num !== null) {
      const nCol = NUM_COLORS[Math.abs(wagonItem.num) % NUM_COLORS.length];
      ctx.fillStyle = "#334155";
      ctx.fillRect(cx - 4, cy - 134, 8, 10);
      ctx.fillStyle = "#0f172a";
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(cx - 34, cy - 160, 68, 30, 14);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = nCol.fill;
      const wDigits = String(wagonItem.num).length;
      ctx.font = `900 ${wDigits >= 4 ? 15 : wDigits >= 3 ? 17 : 20}px Inter, system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(wagonItem.num), cx, cy - 144);
    }

    ctx.fillStyle = col.body;
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(cx - 90, cy - 110, 180, 92, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = col.roof;
    ctx.beginPath();
    ctx.roundRect(cx - 98, cy - 126, 196, 24, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#e0f2fe";
    for (let w = -1; w <= 1; w++) {
      ctx.beginPath();
      ctx.roundRect(cx + w * 52 - 18, cy - 90, 36, 36, 8);
      ctx.fill();
      ctx.stroke();
    }

    drawWheel(ctx, cx - 50, -18, 22, wheelAngle);
    drawWheel(ctx, cx + 50, -18, 22, wheelAngle);
  }

  const lx = -105;
  const ly = -20 + chugBob;

  // Steam puffs (draw active number's festive colored puff after white puffs so it always pops cleanly)
  for (let p = 0; p < 5; p++) {
    const phase = (t * 1.4 + p * 0.2) % 1;
    const sx = lx + 56 - phase * 180;
    const sy = ly - 155 - phase * 115;
    const sr = 14 + phase * 34;
    ctx.fillStyle = `rgba(255, 255, 255, ${(1 - phase) * 0.78})`;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }
  if (pulseAge >= 0 && pulseAge < 0.75) {
    const pNorm = pulseAge / 0.75;
    const fadeAlpha = clamp01(1 - Math.max(0, (pNorm - 0.35) / 0.65));
    const rx = lx + 57 - pNorm * 68;
    const ry = ly - 162 - pNorm * 92;
    const ringRadius = 18 + pNorm * 32;
    ctx.save();
    ctx.globalAlpha = fadeAlpha * 0.25;
    ctx.fillStyle = activeColor;
    ctx.beginPath();
    ctx.ellipse(rx, ry, ringRadius * 0.95, ringRadius * 0.62, -0.15, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = fadeAlpha * 0.95;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 6.5 - pNorm * 2.5;
    ctx.beginPath();
    ctx.ellipse(rx, ry, ringRadius, ringRadius * 0.65, -0.15, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = activeColor;
    ctx.lineWidth = 4 - pNorm * 1.5;
    ctx.stroke();

    const starCount = 5;
    for (let k = 0; k < starCount; k++) {
      const ang = (k / starCount) * Math.PI * 2 + pNorm * 1.4;
      const sx = rx + Math.cos(ang) * (ringRadius + 5);
      const sy = ry + Math.sin(ang) * (ringRadius * 0.65 + 4);
      const sSize = (8.5 - pNorm * 2.2) * (k % 2 === 0 ? 1.15 : 0.88);
      drawMiniStar(ctx, sx, sy, sSize, sSize * 0.46, ang, activeColor, "#0f172a");
    }
    ctx.restore();
  }

  // Chimney
  const loco = palette.loco;
  ctx.fillStyle = loco.chimney;
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(lx + 42, ly - 105);
  ctx.lineTo(lx + 36, ly - 148);
  ctx.lineTo(lx + 78, ly - 148);
  ctx.lineTo(lx + 72, ly - 105);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Boiler
  ctx.fillStyle = loco.boiler;
  ctx.beginPath();
  ctx.roundRect(lx - 15, ly - 110, 118, 86, 18);
  ctx.fill();

  ctx.fillStyle = loco.stripe;
  ctx.fillRect(lx + 18, ly - 110, 12, 86);
  ctx.fillRect(lx + 62, ly - 110, 12, 86);
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 4;
  ctx.stroke();

  // Cab
  ctx.fillStyle = loco.cab;
  ctx.beginPath();
  ctx.roundRect(lx - 98, ly - 145, 92, 121, 14);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = loco.roof;
  ctx.beginPath();
  ctx.roundRect(lx - 108, ly - 162, 112, 24, 12);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#e0f2fe";
  ctx.beginPath();
  ctx.roundRect(lx - 78, ly - 125, 52, 46, 10);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#475569";
  ctx.beginPath();
  ctx.moveTo(lx + 98, ly - 50);
  ctx.lineTo(lx + 128, ly - 18);
  ctx.lineTo(lx + 98, ly - 18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  drawWheel(ctx, lx - 58, -22, 28, wheelAngle);
  drawWheel(ctx, lx + 10, -22, 24, wheelAngle);
  drawWheel(ctx, lx + 68, -22, 24, wheelAngle);

  ctx.restore();
}

function drawOutlinedNumber(ctx, text, x, y, fontSize, fill, stroke, scale = 1, alpha = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.globalAlpha = alpha;
  ctx.font = `900 ${fontSize}px "Fredoka", "Nunito", "Inter", system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  ctx.fillStyle = "rgba(15, 23, 42, 0.25)";
  ctx.fillText(text, 0, Math.max(4, fontSize * 0.04));

  ctx.lineJoin = "round";
  ctx.lineWidth = Math.max(6, fontSize * 0.11);
  ctx.strokeStyle = stroke;
  ctx.strokeText(text, 0, 0);

  ctx.lineWidth = Math.max(2.5, fontSize * 0.045);
  ctx.strokeStyle = "#ffffff";
  ctx.strokeText(text, 0, 0);

  ctx.fillStyle = fill;
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

function drawPartyCone(ctx, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  const s = size / 24;
  ctx.scale(s, s);

  // Confetti dots & curved streamer bursting out top-right
  const bits = [
    [-2, -11, 2.3, "#ffd43b"],
    [5, -12, 2.5, "#ff6b6b"],
    [11, -7, 2.3, "#38bdf8"],
    [12, 1, 2.2, "#ffd43b"],
    [6, -5, 2.0, "#ffffff"],
  ];
  for (const [bx, by, br, col] of bits) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = "#ffd43b";
  ctx.lineWidth = 2.2;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(2, -3);
  ctx.quadraticCurveTo(6, -9, 10, -10);
  ctx.stroke();

  // Golden party cone angled toward top-right
  ctx.fillStyle = "#ffd43b";
  ctx.beginPath();
  ctx.moveTo(-10, 10);
  ctx.lineTo(-4, -5);
  ctx.lineTo(5, 4);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "#ff6b6b";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-6.5, 1.5);
  ctx.lineTo(-1.5, 6.5);
  ctx.stroke();

  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 1.8;
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(-10, 10);
  ctx.lineTo(-4, -5);
  ctx.lineTo(5, 4);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

function drawPill(ctx, x, y, text, bg, fg, border = "#ffffff", size = 32, maxWidth = 900, iconKind = null, iconRot = 0) {
  ctx.save();
  let fontSize = size;
  const calcIconMetrics = (fs) => {
    if (!iconKind) return { slot: 0, gap: 0 };
    return { slot: fs * 0.92, gap: fs * 0.24 };
  };
  ctx.font = `900 ${fontSize}px Inter, system-ui, sans-serif`;
  let im = calcIconMetrics(fontSize);
  while (ctx.measureText(text).width + im.gap + im.slot + 48 > maxWidth && fontSize > 16) {
    fontSize -= 2;
    ctx.font = `900 ${fontSize}px Inter, system-ui, sans-serif`;
    im = calcIconMetrics(fontSize);
  }
  const textW = ctx.measureText(text).width;
  const w = textW + im.gap + im.slot + 44;
  const h = fontSize + 24;
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - h / 2, w, h, h / 2);
  ctx.fill();
  ctx.strokeStyle = border;
  ctx.lineWidth = 4;
  ctx.stroke();

  const textX = iconKind ? x - (im.gap + im.slot) / 2 : x;
  ctx.fillStyle = fg;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, textX, y + 1);

  if (iconKind) {
    const iconX = x + (textW + im.gap) / 2;
    if (iconKind === "star") {
      drawMiniStar(ctx, iconX, y, fontSize * 0.44, fontSize * 0.21, iconRot, "#ffd43b", "#0f172a");
    } else if (iconKind === "party") {
      drawPartyCone(ctx, iconX, y, fontSize * 0.86);
    }
  }
  ctx.restore();
}

const BACKDROP_THEMES = [
  {
    name: "morning",
    sky: ["#1cb5e0", "#74d7f7", "#d0f4ff"],
    hills: ["#8ce99a", "#51cf66", "#37b24d"],
    sunY: 0.15,
    sunCore: "#fff3bf",
    sunOuter: "#ffd43b",
    sunAlpha: 1,
    rainbow: 0,
    night: 0,
    cloudAlpha: 0.90,
  },
  {
    name: "rainbow",
    sky: ["#0ea5e9", "#60d5f7", "#e0f2fe"],
    hills: ["#86efac", "#4ade80", "#22c55e"],
    sunY: 0.14,
    sunCore: "#fff9db",
    sunOuter: "#ffe066",
    sunAlpha: 1,
    rainbow: 1,
    night: 0,
    cloudAlpha: 0.92,
  },
  {
    name: "sunset",
    sky: ["#6d28d9", "#ec4899", "#fed7aa"],
    hills: ["#74c69d", "#52b788", "#2d6a4f"],
    sunY: 0.24,
    sunCore: "#fef08a",
    sunOuter: "#f97316",
    sunAlpha: 1,
    rainbow: 0,
    night: 0,
    cloudAlpha: 0.78,
  },
  {
    name: "night",
    sky: ["#0f172a", "#1e3a8a", "#3b82f6"],
    hills: ["#34d399", "#2b8a3e", "#237032"],
    sunY: 0.28,
    sunCore: "#fef08a",
    sunOuter: "#f97316",
    sunAlpha: 0,
    rainbow: 0,
    night: 1,
    cloudAlpha: 0.42,
  },
];

function lerpHex(hexA, hexB, f) {
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const r = Math.round(((a >> 16) & 255) + (((b >> 16) & 255) - ((a >> 16) & 255)) * f);
  const g = Math.round(((a >> 8) & 255) + (((b >> 8) & 255) - ((a >> 8) & 255)) * f);
  const bl = Math.round((a & 255) + ((b & 255) - (a & 255)) * f);
  return `#${((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1)}`;
}

function lerpNum(a, b, f) {
  return a + (b - a) * f;
}

function blendTheme(themeState) {
  const tA = BACKDROP_THEMES[themeState.prevIdx % BACKDROP_THEMES.length];
  const tB = BACKDROP_THEMES[themeState.idx % BACKDROP_THEMES.length];
  const f = clamp01(themeState.blend);
  return {
    sky: tA.sky.map((c, i) => lerpHex(c, tB.sky[i], f)),
    hills: tA.hills.map((c, i) => lerpHex(c, tB.hills[i], f)),
    sunY: lerpNum(tA.sunY, tB.sunY, f),
    sunCore: lerpHex(tA.sunCore, tB.sunCore, f),
    sunOuter: lerpHex(tA.sunOuter, tB.sunOuter, f),
    sunAlpha: lerpNum(tA.sunAlpha, tB.sunAlpha, f),
    rainbow: lerpNum(tA.rainbow, tB.rainbow, f),
    night: lerpNum(tA.night, tB.night, f),
    cloudAlpha: lerpNum(tA.cloudAlpha, tB.cloudAlpha, f),
  };
}

function computeThemeState(t, timeline) {
  if (!timeline || !timeline.items) {
    return { prevIdx: 0, idx: 0, blend: 1 };
  }
  const spoken = timeline.items.filter((it) => it.kind === "number" && t >= it.start);
  if (spoken.length === 0) {
    return { prevIdx: 0, idx: 0, blend: 1 };
  }
  const phase = Math.floor((spoken.length - 1) / 10);
  const idx = phase % BACKDROP_THEMES.length;
  if (phase === 0) {
    return { prevIdx: 0, idx: 0, blend: 1 };
  }
  const prevIdx = (phase - 1) % BACKDROP_THEMES.length;
  const switchItem = spoken[phase * 10];
  const blend = switchItem ? clamp01((t - switchItem.start) / 1.8) : 1;
  return { prevIdx, idx, blend };
}

function drawMilestoneConfetti(ctx, W, centerY, sc, t, numItems) {
  const colors = ["#ff3b3b", "#ffd43b", "#40c057", "#228be6", "#be4bdb", "#ff922b", "#ffffff"];
  for (const it of numItems) {
    if (it.num === null || it.num === 0 || it.num % 10 !== 0) continue;
    const dt = t - it.start;
    if (dt < 0 || dt > 1.45) continue;

    const isCentury = it.num % 100 === 0;
    const count = isCentury ? 36 : 24;
    const alpha = dt > 1.05 ? clamp01((1.45 - dt) / 0.40) : 1;

    // Expanding golden celebratory ring on 100 / 200 / 300 milestones
    if (isCentury && dt < 0.95) {
      const rp = dt / 0.95;
      ctx.save();
      ctx.globalAlpha = (1 - rp) * 0.75;
      ctx.strokeStyle = "#ffd43b";
      ctx.lineWidth = (10 - rp * 6) * sc;
      ctx.beginPath();
      ctx.arc(W / 2, centerY, (95 + rp * 250) * sc, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (let k = 0; k < count; k++) {
      const baseAng = (k / count) * Math.PI * 2 + ((it.num * 13 + k * 7) % 10) * 0.04;
      const speed = (220 + ((k * 71 + it.num * 17) % 190)) * sc;
      const dist = speed * dt * (1 - dt * 0.25);
      const px = W / 2 + Math.cos(baseAng) * dist;
      const py = centerY + Math.sin(baseAng) * dist * 0.88 + 180 * dt * dt * sc;
      const col = colors[(k + Math.abs(it.num)) % colors.length];

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(px, py);
      ctx.rotate(baseAng + dt * (4 + (k % 5)));
      ctx.fillStyle = col;
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 1.6;
      if (k % 3 === 0) {
        ctx.beginPath();
        ctx.arc(0, 0, 7.5 * sc, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.roundRect(-8 * sc, -4.5 * sc, 16 * sc, 9 * sc, 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }
}

function computeCelestialProgress(t, timeline) {
  if (!timeline || !timeline.items) {
    return { sunP: (t % 32) / 32, moonP: 0 };
  }
  const numItems = timeline.items.filter((it) => it.kind === "number");
  const totalNums = timeline.totalNumbers || timeline.numbers?.length || numItems.length;
  const totalDur = Math.max(4, timeline.duration || 14);

  if (timeline.liveMode) {
    const spoken = numItems.filter((it) => t >= it.start);
    const phase = spoken.length > 0 ? Math.floor((spoken.length - 1) / 10) : 0;
    const cycleIdx = Math.floor(phase / BACKDROP_THEMES.length);
    const beatSec = Math.max(0.8, timeline.beatSec || 1.4);
    const introSec = timeline.introSec || 3.2;
    const outroSec = timeline.outroSec || 1.5;

    const dayStartIdx = cycleIdx * 40;
    const dayStartT = dayStartIdx === 0 ? (timeline.items[0]?.start ?? 0) : (numItems[dayStartIdx]?.start ?? 0);
    const dayEndCount = Math.max(1, Math.min(30, totalNums - dayStartIdx));
    let dayEndT;
    if (dayStartIdx + 30 < numItems.length) {
      dayEndT = numItems[dayStartIdx + 30].start;
    } else {
      const includesTail = dayStartIdx + dayEndCount >= totalNums;
      dayEndT =
        dayStartT +
        (dayStartIdx === 0 ? introSec : 0) +
        dayEndCount * beatSec +
        (includesTail ? outroSec : 0);
    }
    const sunP = clamp01((t - dayStartT) / Math.max(4, dayEndT - dayStartT));

    let moonP = 0;
    const nightStartIdx = cycleIdx * 40 + 30;
    if (nightStartIdx < numItems.length) {
      const nightStartT = numItems[nightStartIdx].start;
      const nightEndCount = Math.max(1, Math.min(10, totalNums - nightStartIdx));
      let nightEndT;
      if (nightStartIdx + 10 < numItems.length) {
        nightEndT = numItems[nightStartIdx + 10].start;
      } else {
        const includesTail = nightStartIdx + nightEndCount >= totalNums;
        nightEndT = nightStartT + nightEndCount * beatSec + (includesTail ? outroSec : 0);
      }
      moonP = clamp01((t - nightStartT) / Math.max(4, nightEndT - nightStartT));
    }
    return { sunP, moonP };
  }

  if (numItems.length <= 10) {
    return { sunP: clamp01(t / totalDur), moonP: 0 };
  }

  const spoken = numItems.filter((it) => t >= it.start);
  const phase = spoken.length > 0 ? Math.floor((spoken.length - 1) / 10) : 0;
  const cycleIdx = Math.floor(phase / BACKDROP_THEMES.length);

  const dayStartIdx = cycleIdx * 40;
  const dayEndIdx = Math.min(numItems.length - 1, cycleIdx * 40 + 29);
  const dayStartT = dayStartIdx === 0 ? 0 : numItems[dayStartIdx].start;
  const dayEndT = dayEndIdx + 1 < numItems.length ? numItems[dayEndIdx + 1].start : totalDur;
  const sunP = clamp01((t - dayStartT) / Math.max(4, dayEndT - dayStartT));

  let moonP = 0;
  const nightStartIdx = cycleIdx * 40 + 30;
  if (nightStartIdx < numItems.length) {
    const nightEndIdx = Math.min(numItems.length - 1, cycleIdx * 40 + 39);
    const nightStartT = numItems[nightStartIdx].start;
    const nightEndT = nightEndIdx + 1 < numItems.length ? numItems[nightEndIdx + 1].start : totalDur;
    moonP = clamp01((t - nightStartT) / Math.max(4, nightEndT - nightStartT));
  }
  return { sunP, moonP };
}

/**
 * Draws only the continuous animated backdrop (sky, themes, rainbow/stars, clouds, moving sun/moon, park, trees, train).
 * Used on both the Input Form page and the Player page!
 */
export function renderScenicBackdrop(ctx, t, themeState = { prevIdx: 0, idx: 0, blend: 1 }, trainInfo = null, celestial = { sunP: (t % 32) / 32, moonP: 0 }) {
  const { W, H } = getLogicalCanvasSize(ctx);
  const sc = Math.max(0.55, Math.min(1.15, Math.min(W, H) / 920));
  const trackY = H * 0.80;
  const th = blendTheme(themeState);

  // 1. Dynamic Sky Gradient
  const sky = ctx.createLinearGradient(0, 0, 0, trackY);
  sky.addColorStop(0, th.sky[0]);
  sky.addColorStop(0.58, th.sky[1]);
  sky.addColorStop(1, th.sky[2]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Twinkling Stars (night theme)
  if (th.night > 0.02) {
    ctx.save();
    for (let i = 0; i < 28; i++) {
      const sx = ((i * 193 + 57) % (W - 40)) + 20;
      const sy = H * 0.04 + ((i * 127) % Math.max(80, Math.round(trackY * 0.48)));
      const tw = 0.45 + 0.55 * Math.sin(t * 3.2 + i * 1.4);
      const sr = (2.2 + (i % 3) * 1.2) * sc;
      ctx.globalAlpha = th.night * tw;
      ctx.fillStyle = i % 4 === 0 ? "#fef08a" : "#ffffff";
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Dreamy Pastel Rainbow (afternoon rainbow theme)
  if (th.rainbow > 0.02) {
    const rbBands = ["#ff6b6b", "#ffa94d", "#ffd43b", "#69db7c", "#4dabf7", "#9775fa"];
    const rcx = W * 0.50;
    const rcy = trackY - H * 0.04;
    const baseR = Math.min(W * 0.52, H * 0.46);
    const bandW = 14 * sc;
    ctx.save();
    ctx.globalAlpha = 0.34 * th.rainbow;
    ctx.lineCap = "round";
    for (let i = 0; i < rbBands.length; i++) {
      ctx.strokeStyle = rbBands[i];
      ctx.lineWidth = bandW;
      ctx.beginPath();
      ctx.arc(rcx, rcy, baseR - i * (bandW - 1), Math.PI * 1.06, Math.PI * 1.94);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Soft Bokeh Sparkles
  for (let i = 0; i < 16; i++) {
    const bx = ((i * 237 + t * (16 + (i % 4) * 6)) % (W + 140)) - 70;
    const by = H * 0.1 + ((i * 151) % (trackY * 0.65)) + Math.sin(t * 1.3 + i) * 14;
    const br = (18 + (i % 5) * 10) * sc;
    ctx.fillStyle = `rgba(255, 255, 255, ${0.16 * (1 - 0.5 * th.night)})`;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }

  // Warm Sun gliding left-to-right along a sky arc (fades nicely as night falls)
  if (th.sunAlpha > 0.02) {
    const sunP = clamp01(celestial?.sunP ?? ((t % 32) / 32));
    const sunX = W * lerpNum(0.11, 0.89, sunP);
    const sunY = H * (th.sunY - 0.055 * Math.sin(sunP * Math.PI));
    const sunR = 112 * sc;
    const sunGrad = ctx.createRadialGradient(sunX, sunY, sunR * 0.2, sunX, sunY, sunR);
    sunGrad.addColorStop(0, th.sunCore);
    sunGrad.addColorStop(0.5, th.sunOuter);
    sunGrad.addColorStop(1, "rgba(255, 212, 59, 0)");
    ctx.save();
    ctx.globalAlpha = th.sunAlpha;
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Glowing Crescent Moon gliding left-to-right across the starry night sky
  if (th.night > 0.02) {
    const moonP = clamp01(celestial?.moonP ?? 0.5);
    const mx = W * lerpNum(0.12, 0.88, moonP);
    const my = H * (0.20 - 0.075 * Math.sin(moonP * Math.PI));
    const mr = 46 * sc;
    ctx.save();
    ctx.globalAlpha = th.night;
    const glow = ctx.createRadialGradient(mx, my, mr * 0.4, mx, my, mr * 2.1);
    glow.addColorStop(0, "rgba(254, 240, 138, 0.45)");
    glow.addColorStop(1, "rgba(254, 240, 138, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(mx, my, mr * 2.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#fef08a";
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0.35 * Math.PI, 1.72 * Math.PI, false);
    ctx.bezierCurveTo(mx - mr * 0.15, my - mr * 0.45, mx - mr * 0.15, my + mr * 0.45, mx + Math.cos(0.35 * Math.PI) * mr, my + Math.sin(0.35 * Math.PI) * mr);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // 2. Drifting Cloudy Skies
  const cloudCount = Math.max(4, Math.ceil(W / 280));
  for (let i = 0; i < cloudCount; i++) {
    const speed = 18 + (i % 3) * 9;
    const cy = H * (0.12 + ((i * 0.13) % 0.42));
    const cx = (((i * 340) + t * speed) % (W + 320)) - 160;
    drawCloud(ctx, cx, cy, sc * (0.8 + (i % 3) * 0.18), th.cloudAlpha);
  }

  // 3. Rolling Distant Park Hills
  ctx.fillStyle = th.hills[0];
  ctx.beginPath();
  ctx.moveTo(0, trackY);
  for (let x = 0; x <= W; x += 24) {
    const hy = trackY - H * 0.18 + Math.sin((x + t * 25) * 0.004) * (28 * sc);
    ctx.lineTo(x, hy);
  }
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();

  // Midground Lush Garden Lawn
  ctx.fillStyle = th.hills[1];
  ctx.beginPath();
  ctx.moveTo(0, trackY);
  for (let x = 0; x <= W; x += 24) {
    const hy = trackY - H * 0.11 + Math.sin((x + t * 55) * 0.006 + 1.4) * (18 * sc);
    ctx.lineTo(x, hy);
  }
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();

  // Scrolling Park Trees
  const treePeriod = 290 * sc;
  const treeShift = (t * 70) % treePeriod;
  const treeCount = Math.ceil(W / treePeriod) + 2;
  for (let i = -1; i < treeCount; i++) {
    const tx = i * treePeriod - treeShift + 80;
    drawParkTree(ctx, tx, trackY - H * 0.06, sc * (i % 2 === 0 ? 0.95 : 0.8), i % 2 === 0);
  }

  // 4. Railway Track
  ctx.fillStyle = "#e9ecef";
  ctx.fillRect(0, trackY, W, 12);
  ctx.fillStyle = "#495057";
  ctx.fillRect(0, trackY - 7, W, 9);

  ctx.fillStyle = "#7c4a2d";
  const slShift = (t * 130) % 42;
  for (let x = -42 - slShift; x < W + 42; x += 42) {
    ctx.fillRect(x, trackY + 2, 20, 10);
  }

  // Train gliding left-to-right across the park with deterministic per-pass colors & 3..6 cars
  const trainScale = sc * 0.88;
  const passState = trainInfo?.passState || computeTrainPassState(t, W, trainScale, trainInfo?.timeline || null);
  drawTrain(ctx, passState.frontX, trackY, trainScale, t, { ...trainInfo, passState });

  // Foreground Garden Grass & Blossoming Flowers
  ctx.fillStyle = th.hills[2];
  ctx.fillRect(0, trackY + 12, W, H - (trackY + 12));

  const flowerPeriod = 220 * sc;
  const fShift = (t * 110) % flowerPeriod;
  const fCount = Math.ceil(W / flowerPeriod) + 2;
  const fCols = ["#ffd43b", "#ff6b6b", "#da77f2", "#74c0fc"];
  for (let i = -1; i < fCount; i++) {
    const fx = i * flowerPeriod - fShift + 60;
    drawFlowerBed(ctx, fx, trackY + (H - trackY) * 0.35, sc * 0.9, fCols[Math.abs(i) % fCols.length]);
    drawFlowerBed(ctx, fx + 100 * sc, trackY + (H - trackY) * 0.72, sc * 0.9, fCols[Math.abs(i + 2) % fCols.length]);
  }
}

function drawChannelBadge(ctx, W, H, sc, safeTop = 0, label = "TinyMind123") {
  const isWide = W >= H * 1.1;
  ctx.save();
  const fontSize = Math.round(20 * sc);
  ctx.font = `900 ${fontSize}px Inter, system-ui, sans-serif`;
  const textW = ctx.measureText(label).width;
  const starR = 8.5 * sc;
  const padX = 16 * sc;
  const gap = 9 * sc;
  const h = 40 * sc;
  const w = padX * 2 + starR * 2 + gap + textW;
  const x = isWide || safeTop > 0 ? 18 : W / 2 - w / 2;
  const cy = isWide || safeTop > 0 ? H - h / 2 - 14 : H * 0.225;
  const y = cy - h / 2;

  ctx.fillStyle = "rgba(15, 23, 42, 0.50)";
  ctx.strokeStyle = "rgba(255, 255, 255, 0.78)";
  ctx.lineWidth = 2.4 * sc;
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

/**
 * Full player frame renderer (dynamic scenic background + 2 animals + header + confetti + hero number).
 */
export function renderCountingFrame(ctx, t, timeline) {
  const { W, H } = getLogicalCanvasSize(ctx);
  const safeTop = typeof timeline?._safeTop === "number" ? timeline._safeTop : 0;
  const isWide = W >= H * 1.1;
  const sc = isWide
    ? Math.max(0.55, Math.min(1.05, Math.min(W / 1280, Math.max(360, H - safeTop) / 760)))
    : Math.max(0.55, Math.min(1.15, Math.min(W, H) / 920));

  const items = timeline?.items || [];
  const spokenNums = items.filter((it) => it.kind === "number" && t >= it.start);
  let active = items.find((it) => t >= it.start && t <= it.end);
  if (!active && items.length > 0) {
    active = [...items].reverse().find((it) => t >= it.start) || items[0];
  }

  const latestSpoken = spokenNums[spokenNums.length - 1];
  const passState = computeTrainPassState(t, W, sc * 0.88, timeline);
  const trainInfo = latestSpoken
    ? {
        recentNums: spokenNums.slice(-passState.carCount),
        activeColor: NUM_COLORS[Math.abs(latestSpoken.num) % NUM_COLORS.length].fill,
        pulseAge: t - latestSpoken.start,
        passState,
      }
    : { passState };

  const themeState = computeThemeState(t, timeline);
  const celestial = computeCelestialProgress(t, timeline);
  renderScenicBackdrop(ctx, t, themeState, trainInfo, celestial);
  drawFeaturedAnimals(ctx, t);

  if (!timeline || !timeline.items) return;

  // Accumulated Numbers Strip at top (windowed to latest 10 numbers so 0..99 never overflows!)
  const allCount = timeline.numbers.length;
  const maxVisible = Math.max(5, Math.min(10, Math.floor((W - 140) / (86 * sc))));
  const visibleNums = spokenNums.slice(-maxVisible);
  const maxNumDigits = visibleNums.reduce((m, it) => Math.max(m, String(it.num).length), 1);
  let chipSize = (visibleNums.length > 8 ? 40 : 48) * sc;
  let gapX = (visibleNums.length > 8 ? 72 : 86) * sc;
  if (maxNumDigits >= 4) {
    chipSize = (visibleNums.length > 7 ? 32 : 38) * sc;
    gapX = Math.min((W - 110) / Math.max(1, visibleNums.length - 0.15), 118 * sc);
  } else if (maxNumDigits === 3) {
    chipSize = (visibleNums.length > 8 ? 35 : 40) * sc;
    gapX = Math.min((W - 110) / Math.max(1, visibleNums.length - 0.15), 106 * sc);
  }

  const counterY = safeTop > 0 ? safeTop + 20 * sc : H * 0.08;
  const stripY = safeTop > 0
    ? Math.max(H * 0.16, safeTop + (allCount > maxVisible ? 60 : 34) * sc)
    : H * 0.16;

  if (allCount > maxVisible && spokenNums.length > 0) {
    drawPill(ctx, W / 2, counterY, `${spokenNums.length} / ${allCount}`, "rgba(15,23,42,0.75)", "#ffd43b", "#ffffff", Math.round(20 * sc), 240);
  }

  visibleNums.forEach((it, idx) => {
    const rx = W / 2 + (idx - (visibleNums.length - 1) / 2) * gapX;
    const ry = stripY;
    const colorObj = NUM_COLORS[Math.abs(it.num) % NUM_COLORS.length];
    const pop = clamp01((t - it.start) / 0.22);
    const s = easeOutBack(pop);
    drawOutlinedNumber(ctx, String(it.num), rx, ry, chipSize, colorObj.fill, colorObj.stroke, s);
  });

  // Hero Number / Intro / Outro centered safely between top strip and railway track
  const heroMinY = stripY + (isWide ? 145 : 195) * sc;
  const heroMaxY = H * 0.64;
  const centerY = isWide ? Math.min(heroMaxY, Math.max(heroMinY, (stripY + H * 0.72) * 0.50)) : H * 0.43;
  if (active) {
    const localT = Math.max(0, t - active.start);
    const pop = clamp01(localT / 0.28);
    const bounce = easeOutBack(pop);
    const floatY = Math.sin(t * 4) * 8;

    if (active.kind === "intro") {
      const msg =
        active.word ||
        (timeline.lang === "en"
          ? `Let's learn numbers from ${timeline.from} to ${timeline.to}!`
          : `Hozir sizlar bilan ${timeline.from} dan ${timeline.to} gacha sonlarni oʻrganamiz!`);
      drawPill(ctx, W / 2, centerY + floatY, msg, "#0f172a", "#ffd43b", "#ffffff", Math.round(36 * sc), W * 0.86);
    } else if (active.kind === "outro") {
      const outroMsg = timeline.lang === "en" ? "GREAT JOB!" : "BARAKALLA!";
      if (pop > 0.15) {
        for (let k = 0; k < 6; k++) {
          const ang = (k * Math.PI) / 3 + t * 1.4;
          const wobble = Math.sin(t * 5 + k) * 8 * sc;
          const starR = 9 * sc;
          drawMiniStar(
            ctx,
            W / 2 + Math.cos(ang) * (250 * sc + wobble),
            centerY + floatY + Math.sin(ang) * (84 * sc + wobble * 0.4),
            starR,
            starR * 0.46,
            ang,
            k % 2 === 0 ? "#ffd43b" : "#ffffff",
            "#0f172a"
          );
        }
      }
      drawPill(ctx, W / 2, centerY + floatY, outroMsg, "#40c057", "#ffffff", "#ffffff", Math.round(48 * sc), W * 0.8, "party");
    } else if (active.num !== null) {
      const colObj = NUM_COLORS[Math.abs(active.num) % NUM_COLORS.length];
      const numStr = String(active.num);
      const baseHero = numStr.length >= 3 ? 210 : numStr.length === 2 ? 270 : 320;
      const heroSize = baseHero * sc;

      if (pop > 0.2) {
        for (let k = 0; k < 6; k++) {
          const ang = (k * Math.PI) / 3 + t * 1.6;
          const dist = 195 * sc + Math.sin(t * 6 + k) * 14;
          const sx = W / 2 + Math.cos(ang) * dist;
          const sy = centerY + Math.sin(ang) * (dist * 0.72);
          ctx.fillStyle = k % 2 === 0 ? "#ffd43b" : "#ffffff";
          ctx.beginPath();
          ctx.arc(sx, sy, 10 * sc, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      drawMilestoneConfetti(ctx, W, centerY, sc, t, spokenNums);

      const heroScale = pop >= 1 ? 1 + 0.045 * Math.sin((localT - 0.28) * Math.PI * 2.2) : bounce;
      drawOutlinedNumber(ctx, numStr, W / 2, centerY + floatY, heroSize, colObj.fill, colObj.stroke, heroScale);
      const pillY = centerY + heroSize * 0.56;
      drawPill(
        ctx,
        W / 2,
        pillY,
        active.word.toUpperCase(),
        "#0f172a",
        "#ffd43b",
        "#ffffff",
        Math.round(34 * sc),
        W * 0.7
      );
    }
  }

  drawChannelBadge(ctx, W, H, sc, safeTop);
}
