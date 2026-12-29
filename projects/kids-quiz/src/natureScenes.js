/**
 * High-Craft Deterministic Animated Nature Backdrop Scenes (1080x1920 + Browser).
 * Features 2-tone sunlit/shaded mountains, volumetric clouds, sandy/pebble shorelines,
 * multi-layered flowing water, reflections, reeds, and lively wildlife.
 */
import { getLogicalCanvasSize, lerpHex } from "../../../shared/canvasHelpers.js";

export const NATURE_SCENE_IDS = [
  "lake_fishing",
  "mountain_river",
  "waterfall_valley",
  "rainbow_pond",
  "sunset_valley",
];

function drawCloud(ctx, x, y, scale = 1, alpha = 0.88) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.globalAlpha = alpha;

  const puffs = [[0, 0, 44], [-48, 12, 34], [50, 10, 36]];
  // Soft cool underside shadow
  ctx.fillStyle = "#dbeafe";
  ctx.beginPath();
  ctx.roundRect(-84, 15, 172, 32, 16);
  ctx.fill();

  // Bright fluffy cloud top
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  for (const [px, py, pr] of puffs) {
    ctx.moveTo(px + pr, py);
    ctx.arc(px, py, pr, 0, Math.PI * 2);
  }
  ctx.roundRect(-84, 10, 172, 30, 15);
  ctx.fill();
  ctx.restore();
}

function drawFlyingBird(ctx, x, y, scale, wingPhase, color = "#1e293b") {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const flap = Math.sin(wingPhase) * 9;
  ctx.strokeStyle = color;
  ctx.lineWidth = 3.2;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-18, flap);
  ctx.quadraticCurveTo(-8, -8, 0, 0);
  ctx.quadraticCurveTo(8, -8, 18, flap);
  ctx.stroke();
  ctx.restore();
}

function drawButterfly(ctx, x, y, scale, color, t) {
  ctx.save();
  ctx.translate(x, y);
  const flap = 0.55 + 0.45 * Math.abs(Math.sin(t * 10));
  ctx.scale(scale * flap, scale);
  ctx.fillStyle = color;
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 2;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(dir * 9, -4, 9, 11, dir * 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(dir * 7, 6, 6, 7, -dir * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.ellipse(0, 1, 2.5, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPineTree(ctx, x, y, scale = 1, colSun = "#22c55e", colShade = "#15803d") {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Soft ground shadow
  ctx.fillStyle = "rgba(15, 23, 42, 0.14)";
  ctx.beginPath();
  ctx.ellipse(0, 4, 24, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#78350f";
  ctx.fillRect(-6, -16, 12, 20);

  const tiers = [
    [-30, -14, 0, -58, 30, -14],
    [-25, -36, 0, -80, 25, -36],
    [-19, -56, 0, -98, 19, -56],
  ];
  for (const [x1, y1, x2, y2, x3, y3] of tiers) {
    // Left sunlit half
    ctx.fillStyle = colSun;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineTo(x2, y1);
    ctx.closePath();
    ctx.fill();
    // Right shaded half
    ctx.fillStyle = colShade;
    ctx.beginPath();
    ctx.moveTo(x2, y1);
    ctx.lineTo(x2, y2);
    ctx.lineTo(x3, y3);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawParkTree(ctx, x, y, scale = 1, sway = 0, blossom = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  ctx.fillStyle = "rgba(15, 23, 42, 0.14)";
  ctx.beginPath();
  ctx.ellipse(0, 4, 28, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#7c4a2d";
  ctx.beginPath();
  ctx.roundRect(-9, -48, 18, 52, 6);
  ctx.fill();

  ctx.save();
  ctx.translate(0, -48);
  ctx.rotate(sway);
  ctx.fillStyle = "#2b8a3e";
  ctx.beginPath();
  ctx.arc(0, -28, 36, 0, Math.PI * 2);
  ctx.arc(-26, -10, 26, 0, Math.PI * 2);
  ctx.arc(26, -10, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#40c057";
  ctx.beginPath();
  ctx.arc(-6, -34, 26, 0, Math.PI * 2);
  ctx.arc(18, -18, 20, 0, Math.PI * 2);
  ctx.fill();
  // Sunlit crown highlight
  ctx.fillStyle = "#8ce99a";
  ctx.globalAlpha = 0.45;
  ctx.beginPath();
  ctx.arc(-14, -44, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  if (blossom) {
    for (const [bx, by] of [[-18, -32], [14, -40], [22, -12], [-22, -8]]) {
      ctx.fillStyle = "#fbcfe8";
      ctx.beginPath();
      ctx.arc(bx, by, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#f472b6";
      ctx.beginPath();
      ctx.arc(bx, by, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  ctx.restore();
}

function drawRock(ctx, x, y, rx, ry, colLight = "#94a3b8", colDark = "#64748b") {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = colDark;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = colLight;
  ctx.beginPath();
  ctx.ellipse(-rx * 0.18, -ry * 0.12, rx * 0.68, ry * 0.72, 0, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawReedCluster(ctx, x, y, sc, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sc, sc);
  for (let i = -1; i <= 1; i++) {
    const lean = i * 6 + Math.sin(t * 2.2 + i + x * 0.02) * 3;
    ctx.strokeStyle = "#15803d";
    ctx.lineWidth = 3.2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(i * 4, 4);
    ctx.quadraticCurveTo(i * 4 + lean * 0.5, -18, i * 4 + lean, -34);
    ctx.stroke();
    if (i === 0) {
      ctx.fillStyle = "#78350f";
      ctx.beginPath();
      ctx.ellipse(lean, -30, 4.2, 9, 0.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawLilyPad(ctx, x, y, sc, hasFlower = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sc, sc);
  ctx.fillStyle = "#22c55e";
  ctx.strokeStyle = "#14532d";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.ellipse(0, 0, 20, 9, 0, 0.25, Math.PI * 1.9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  if (hasFlower) {
    ctx.fillStyle = "#f472b6";
    ctx.beginPath();
    ctx.arc(-2, -4, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fef08a";
    ctx.beginPath();
    ctx.arc(-2, -4, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawFlowerCluster(ctx, x, y, scale, color, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const sway = Math.sin(t * 2.4 + x * 0.02) * 0.1;
  ctx.rotate(sway);
  ctx.fillStyle = "#16a34a";
  ctx.beginPath();
  ctx.ellipse(0, 4, 18, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  for (let i = -1; i <= 1; i++) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(i * 10, -5 - (i === 0 ? 3 : 0), 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fef08a";
    ctx.beginPath();
    ctx.arc(i * 10, -5 - (i === 0 ? 3 : 0), 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawGrassTuft(ctx, x, y, sc, col = "#16a34a") {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sc, sc);
  ctx.strokeStyle = col;
  ctx.lineWidth = 2.6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-5, -10, -9, -14);
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(0, -12, 1, -17);
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(6, -10, 10, -13);
  ctx.stroke();
  ctx.restore();
}

function drawSnowMountainRange(ctx, W, horizonY, sc, farColor, sunFace, shadeFace, snowSun = "#ffffff", snowShade = "#dbeafe", hasSnow = true) {
  // Clamp mountain peak heights to horizonY so wide desktop monitors don't push peaks behind mid-screen text
  const peakSpan = Math.min(W, horizonY * 0.72);
  // Far misty alpine ridge
  const farPeaks = [
    [0.00, 0.045],
    [0.14, 0.145],
    [0.30, 0.075],
    [0.48, 0.165],
    [0.68, 0.085],
    [0.85, 0.155],
    [1.00, 0.055],
  ];
  ctx.fillStyle = farColor;
  ctx.beginPath();
  ctx.moveTo(0, horizonY + 20);
  for (const [px, ph] of farPeaks) {
    ctx.lineTo(W * px, horizonY - peakSpan * ph * 0.95);
  }
  ctx.lineTo(W, horizonY + 20);
  ctx.closePath();
  ctx.fill();

  // Mid 2-tone faceted mountain peaks (sunlit left slope, shaded right slope)
  const midPeaks = [
    { x: 0.18, h: 0.132, w: 0.28 },
    { x: 0.56, h: 0.120, w: 0.28 },
    { x: 0.88, h: 0.140, w: 0.26 },
  ];
  for (const m of midPeaks) {
    const mx = W * m.x;
    const mh = peakSpan * m.h;
    const mw = W * m.w;
    const topY = horizonY - mh;

    // Left sunlit face
    ctx.fillStyle = sunFace;
    ctx.beginPath();
    ctx.moveTo(mx - mw, horizonY + 12);
    ctx.lineTo(mx, topY);
    ctx.lineTo(mx + mw * 0.06, horizonY + 12);
    ctx.closePath();
    ctx.fill();

    // Right shaded face
    ctx.fillStyle = shadeFace;
    ctx.beginPath();
    ctx.moveTo(mx, topY);
    ctx.lineTo(mx + mw, horizonY + 12);
    ctx.lineTo(mx + mw * 0.06, horizonY + 12);
    ctx.closePath();
    ctx.fill();

    if (hasSnow) {
      const capH = mh * 0.38;
      const capW = mw * 0.38;
      ctx.fillStyle = snowSun;
      ctx.beginPath();
      ctx.moveTo(mx, topY);
      ctx.lineTo(mx + capW * 0.06, topY + capH * 1.08);
      ctx.lineTo(mx - capW * 0.42, topY + capH * 0.82);
      ctx.lineTo(mx - capW, topY + capH);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = snowShade;
      ctx.beginPath();
      ctx.moveTo(mx, topY);
      ctx.lineTo(mx + capW, topY + capH);
      ctx.lineTo(mx + capW * 0.42, topY + capH * 0.82);
      ctx.lineTo(mx + capW * 0.06, topY + capH * 1.08);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function drawJumpingFish(ctx, x, y, scale, angle, fill = "#fb923c") {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  ctx.fillStyle = fill;
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-14, 0);
  ctx.lineTo(-26, -10);
  ctx.lineTo(-24, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, 0, 16, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#fff7ed";
  ctx.beginPath();
  ctx.ellipse(2, 4, 9, 4, 0, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.arc(8, -2, 2.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawWaterSplash(ctx, x, y, sc, age, maxAge = 0.9) {
  if (age < 0 || age > maxAge) return;
  const p = age / maxAge;
  ctx.save();
  ctx.globalAlpha = 1 - p;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = (3 - p * 1.8) * sc;
  ctx.beginPath();
  ctx.ellipse(x, y, (10 + p * 34) * sc, (4 + p * 12) * sc, 0, 0, Math.PI * 2);
  ctx.stroke();

  if (p < 0.65) {
    ctx.fillStyle = "#e0f2fe";
    for (let k = -2; k <= 2; k++) {
      if (k === 0) continue;
      const dx = k * 9 * sc * (1 + p);
      const dy = -Math.sin((p / 0.65) * Math.PI) * 18 * sc;
      ctx.beginPath();
      ctx.arc(x + dx, y + dy, 3.2 * sc, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawBearInBoat(ctx, x, y, sc, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sc, sc);
  const bob = Math.sin(t * 2.4) * 3;
  const tilt = Math.sin(t * 1.9) * 0.045;

  // Water reflection ring beneath boat
  ctx.fillStyle = "rgba(15, 23, 42, 0.16)";
  ctx.beginPath();
  ctx.ellipse(0, 24, 54, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, bob);
  ctx.rotate(tilt);

  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 3.2;
  for (const dir of [-1, 1]) {
    ctx.fillStyle = "#b45309";
    ctx.beginPath();
    ctx.arc(dir * 18, -56, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = "#b45309";
  ctx.beginPath();
  ctx.ellipse(-2, -16, 24, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -40, 23, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Straw sunhat with red ribbon
  ctx.fillStyle = "#facc15";
  ctx.beginPath();
  ctx.ellipse(0, -58, 28, 7, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(-15, -72, 30, 15, 7);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#ef4444";
  ctx.fillRect(-14, -62, 28, 4);

  ctx.fillStyle = "#fef3c7";
  ctx.beginPath();
  ctx.ellipse(4, -34, 10, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.arc(-6, -44, 2.8, 0, Math.PI * 2);
  ctx.arc(9, -44, 2.8, 0, Math.PI * 2);
  ctx.fill();

  // Fishing rod
  ctx.strokeStyle = "#78350f";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(14, -18);
  ctx.quadraticCurveTo(54, -54, 96, -56);
  ctx.stroke();

  const bobberY = 14 + Math.sin(t * 4.5) * 3;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(96, -56);
  ctx.lineTo(100, bobberY);
  ctx.stroke();

  ctx.fillStyle = "#ef4444";
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(100, bobberY, 6, Math.PI, 0);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(100, bobberY, 6, 0, Math.PI);
  ctx.fill();
  ctx.stroke();

  // Two-tone wooden rowboat
  ctx.fillStyle = "#92400e";
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(-58, -8);
  ctx.lineTo(58, -8);
  ctx.quadraticCurveTo(46, 20, 26, 22);
  ctx.lineTo(-28, 22);
  ctx.quadraticCurveTo(-48, 20, -58, -8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#d97706";
  ctx.beginPath();
  ctx.roundRect(-62, -13, 124, 9, 4);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function evalCubic1D(p0, p1, p2, p3, u) {
  const inv = 1 - u;
  return inv * inv * inv * p0 + 3 * inv * inv * u * p1 + 3 * inv * u * u * p2 + u * u * u * p3;
}

function findCubicXAtY(x0, y0, x1, y1, x2, y2, x3, y3, targetY) {
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 18; i++) {
    const mid = (lo + hi) * 0.5;
    if (evalCubic1D(y0, y1, y2, y3, mid) < targetY) lo = mid;
    else hi = mid;
  }
  return evalCubic1D(x0, x1, x2, x3, (lo + hi) * 0.5);
}

function drawWoodenBridge(ctx, leftX, rightX, bankY, sc) {
  const cx = (leftX + rightX) * 0.5;
  const hw = Math.max(68 * sc, (rightX - leftX) * 0.5);
  const arch = Math.min(28 * sc, Math.max(16 * sc, hw * 0.22));
  const archY = (f) => -arch * (1 - f * f);

  ctx.save();
  ctx.translate(cx, bankY);
  ctx.strokeStyle = "#451a03";
  ctx.lineWidth = Math.max(2, 2.6 * sc);
  ctx.lineJoin = "round";

  // Bank abutment stones grounding both ends on shore
  for (const dir of [-1, 1]) {
    ctx.fillStyle = "#94a3b8";
    ctx.beginPath();
    ctx.ellipse(dir * (hw - 4 * sc), 9 * sc, 16 * sc, 7 * sc, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Handrail posts along arch (outer posts planted down onto shore abutments)
  const postFracs = [-0.88, -0.44, 0, 0.44, 0.88];
  const postW = 9 * sc;
  const railLift = 27 * sc;
  ctx.fillStyle = "#78350f";
  for (const f of postFracs) {
    const px = f * hw;
    const deckTop = archY(f);
    const baseBot = Math.abs(f) > 0.7 ? 11 * sc : deckTop + 10 * sc;
    const postTop = deckTop - railLift;
    ctx.beginPath();
    ctx.roundRect(px - postW * 0.5, postTop, postW, baseBot - postTop, 3 * sc);
    ctx.fill();
    ctx.stroke();
  }

  // Upper & lower curved wooden handrails
  for (const [offsetY, woodCol, thick] of [
    [railLift - 13 * sc, "#92400e", 3.6 * sc],
    [railLift - 2 * sc, "#92400e", 5.5 * sc],
  ]) {
    const edgeF = 0.92;
    const rx = edgeF * hw;
    const endY = archY(edgeF) - offsetY;
    const cpY = -2 * arch - offsetY;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-rx, endY);
    ctx.quadraticCurveTo(0, cpY, rx, endY);
    ctx.lineWidth = thick + 3 * sc;
    ctx.strokeStyle = "#451a03";
    ctx.stroke();
    ctx.lineWidth = thick;
    ctx.strokeStyle = woodCol;
    ctx.stroke();
  }

  // Arched wooden bridge deck spanning bank-to-bank
  const deckH = 14 * sc;
  ctx.fillStyle = "#b45309";
  ctx.strokeStyle = "#451a03";
  ctx.lineWidth = Math.max(2, 2.6 * sc);
  ctx.beginPath();
  ctx.moveTo(-hw, 0);
  ctx.quadraticCurveTo(0, -2 * arch, hw, 0);
  ctx.lineTo(hw, deckH);
  ctx.quadraticCurveTo(0, -2 * arch + deckH, -hw, deckH);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Plank grain dividers
  ctx.strokeStyle = "rgba(69, 26, 3, 0.55)";
  ctx.lineWidth = Math.max(1.5, 2 * sc);
  for (let i = -3; i <= 3; i++) {
    const f = i * 0.22;
    const px = f * hw;
    const py = archY(f);
    ctx.beginPath();
    ctx.moveTo(px, py + 1.5 * sc);
    ctx.lineTo(px, py + deckH - 1.5 * sc);
    ctx.stroke();
  }

  ctx.restore();
}

function drawSwimmingDuck(ctx, x, y, sc, dir, t) {
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 4) * 2);
  ctx.scale(dir * sc, sc);
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 2.6;
  ctx.fillStyle = "#facc15";
  ctx.beginPath();
  ctx.ellipse(-2, 4, 22, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#eab308";
  ctx.beginPath();
  ctx.ellipse(-4, 5, 11, 6, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#facc15";
  ctx.beginPath();
  ctx.arc(13, -8, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#f97316";
  ctx.beginPath();
  ctx.ellipse(25, -7, 7, 3.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.arc(16, -10, 2.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawWindmill(ctx, x, y, sc, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sc, sc);

  ctx.fillStyle = "rgba(15, 23, 42, 0.16)";
  ctx.beginPath();
  ctx.ellipse(0, 22, 34, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 3;

  ctx.fillStyle = "#fef3c7";
  ctx.beginPath();
  ctx.moveTo(-26, 20);
  ctx.lineTo(-14, -68);
  ctx.lineTo(14, -68);
  ctx.lineTo(26, 20);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#ef4444";
  ctx.beginPath();
  ctx.moveTo(-20, -68);
  ctx.lineTo(0, -96);
  ctx.lineTo(20, -68);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#78350f";
  ctx.beginPath();
  ctx.roundRect(-9, -6, 18, 26, [9, 9, 0, 0]);
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.translate(0, -56);
  ctx.rotate(t * 0.85);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.roundRect(-5, -52, 10, 44, 3);
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = "#fbbf24";
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.restore();
}

function drawMeadowBase(ctx, W, H, horizonY, sc, t, colBack, colFront) {
  ctx.fillStyle = colBack;
  ctx.beginPath();
  ctx.moveTo(0, horizonY);
  for (let x = 0; x <= W; x += 30) {
    ctx.lineTo(x, horizonY - 12 * sc + Math.sin(x * 0.005 + t * 0.25) * 8 * sc);
  }
  ctx.lineTo(W, horizonY - 12 * sc + Math.sin(W * 0.005 + t * 0.25) * 8 * sc);
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = colFront;
  ctx.beginPath();
  ctx.moveTo(0, horizonY + 24 * sc);
  for (let x = 0; x <= W; x += 30) {
    ctx.lineTo(x, horizonY + 20 * sc + Math.cos(x * 0.006 + t * 0.3) * 8 * sc);
  }
  ctx.lineTo(W, horizonY + 20 * sc + Math.cos(W * 0.006 + t * 0.3) * 8 * sc);
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();
}

function drawSkyAndSun(ctx, W, H, horizonY, sc, t, skyColors, sunColors, accentHex, tintStrength) {
  const c0 = accentHex && tintStrength > 0 ? lerpHex(skyColors[0], accentHex, tintStrength * 0.24) : skyColors[0];
  const c1 = accentHex && tintStrength > 0 ? lerpHex(skyColors[1], accentHex, tintStrength * 0.20) : skyColors[1];
  const c2 = accentHex && tintStrength > 0 ? lerpHex(skyColors[2], accentHex, tintStrength * 0.16) : skyColors[2];

  const sky = ctx.createLinearGradient(0, 0, 0, horizonY);
  sky.addColorStop(0, c0);
  sky.addColorStop(0.56, c1);
  sky.addColorStop(1, c2);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  const sunX = W * sunColors.x;
  const sunY = H * sunColors.y;
  const sunR = 88 * sc;
  const sunGrad = ctx.createRadialGradient(sunX, sunY, sunR * 0.2, sunX, sunY, sunR);
  sunGrad.addColorStop(0, sunColors.core);
  sunGrad.addColorStop(0.5, sunColors.outer);
  sunGrad.addColorStop(1, "rgba(255, 212, 59, 0)");
  ctx.fillStyle = sunGrad;
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < 4; i++) {
    const cx = (((i * 340) + t * (12 + i * 3)) % (W + 300)) - 150;
    const cy = H * (0.14 + (i % 3) * 0.12);
    drawCloud(ctx, cx, cy, sc * (0.72 + (i % 2) * 0.15), sunColors.cloudAlpha ?? 0.85);
  }

  for (let i = 0; i < 8; i++) {
    const bx = ((i * 221 + t * (10 + (i % 3) * 4)) % (W + 120)) - 60;
    const by = H * 0.18 + ((i * 137) % (horizonY * 0.55)) + Math.sin(t * 1.1 + i) * 9;
    const br = (12 + (i % 4) * 7) * sc;
    ctx.fillStyle = "rgba(255, 255, 255, 0.16)";
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function renderNatureScene(ctx, t, sceneId = "mountain_river", accentHex = null, tintStrength = 0) {
  const { W, H } = getLogicalCanvasSize(ctx);
  const sc = Math.max(0.55, Math.min(1.15, Math.min(W, H) / 920));
  const horizonY = H * 0.80;

  if (sceneId === "lake_fishing") {
    drawSkyAndSun(ctx, W, H, horizonY, sc, t, ["#2bb7f5", "#8ce0ff", "#e6f7ff"], { x: 0.13, y: 0.11, core: "#fff9db", outer: "#ffd43b" }, accentHex, tintStrength);
    drawFlyingBird(ctx, ((t * 42) % (W + 120)) - 60, H * 0.19 + Math.sin(t * 1.5) * 12, sc * 0.85, t * 7);
    drawSnowMountainRange(ctx, W, horizonY, sc, "#93c5fd", "#74869e", "#52637a", "#ffffff", "#dbeafe", true);
    drawMeadowBase(ctx, W, H, horizonY, sc, t, "#86efac", "#4ade80");

    for (const [tx, ts] of [[0.08, 0.92], [0.16, 0.72], [0.82, 0.82], [0.91, 0.96]]) {
      drawPineTree(ctx, W * tx, horizonY + 8 * sc, sc * ts);
    }

    // Warm sandy shoreline rim
    const lakeTop = horizonY + (H - horizonY) * 0.19;
    ctx.fillStyle = "#fde68a";
    ctx.beginPath();
    ctx.moveTo(0, lakeTop + 18 * sc);
    ctx.quadraticCurveTo(W * 0.5, lakeTop - 24 * sc, W, lakeTop + 14 * sc);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();

    const lakeGrad = ctx.createLinearGradient(0, lakeTop, 0, H);
    lakeGrad.addColorStop(0, "#38bdf8");
    lakeGrad.addColorStop(1, "#0284c7");
    ctx.fillStyle = lakeGrad;
    ctx.beginPath();
    ctx.moveTo(0, lakeTop + 28 * sc);
    ctx.quadraticCurveTo(W * 0.5, lakeTop - 14 * sc, W, lakeTop + 24 * sc);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();

    // Animated water shimmer ripples
    ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
    ctx.lineWidth = 3 * sc;
    ctx.lineCap = "round";
    for (let i = 0; i < 8; i++) {
      const rx = ((i * 190 + t * (28 + (i % 3) * 12)) % (W + 160)) - 80;
      const ry = lakeTop + 34 * sc + (i % 4) * ((H - lakeTop - 50 * sc) / 4);
      ctx.beginPath();
      ctx.moveTo(rx - 28 * sc, ry);
      ctx.quadraticCurveTo(rx, ry - 4 * sc, rx + 28 * sc, ry);
      ctx.stroke();
    }

    // Reeds, shore rocks, and lily pads
    drawRock(ctx, W * 0.14, lakeTop + 20 * sc, 24 * sc, 13 * sc);
    drawReedCluster(ctx, W * 0.10, lakeTop + 22 * sc, sc * 1.1, t);
    drawReedCluster(ctx, W * 0.87, lakeTop + 22 * sc, sc * 1.0, t + 1);
    drawLilyPad(ctx, W * 0.74, lakeTop + 88 * sc, sc, true);
    drawLilyPad(ctx, W * 0.18, lakeTop + 118 * sc, sc * 0.85, false);

    const boatX = W * 0.38;
    const boatY = lakeTop + (H - lakeTop) * 0.44;
    drawBearInBoat(ctx, boatX, boatY, sc * 1.12, t);

    const fishCycle = t % 4.2;
    const bobberX = boatX + 112 * sc;
    const jumpYBase = boatY + 18 * sc;
    if (fishCycle < 1.05) {
      const u = fishCycle / 1.05;
      const fx = bobberX + (u - 0.5) * 44 * sc;
      const fy = jumpYBase - Math.sin(u * Math.PI) * 58 * sc;
      drawJumpingFish(ctx, fx, fy, sc * 0.95, (u - 0.5) * 1.8, "#fb923c");
    }
    if (fishCycle > 0.95 && fishCycle < 1.85) {
      drawWaterSplash(ctx, bobberX + 20 * sc, jumpYBase, sc, fishCycle - 0.95);
    }
    return;
  }

  if (sceneId === "waterfall_valley") {
    drawSkyAndSun(ctx, W, H, horizonY, sc, t, ["#0ea5e9", "#7dd3fc", "#ecfeff"], { x: 0.84, y: 0.12, core: "#fff9db", outer: "#fde047" }, accentHex, tintStrength);
    drawSnowMountainRange(ctx, W, horizonY, sc, "#7dd3fc", "#64748b", "#475569", "#ffffff", "#dbeafe", true);
    drawMeadowBase(ctx, W, H, horizonY, sc, t, "#8ce99a", "#40c057");

    // Two-tone rocky waterfall cliff
    const cliffW = W * 0.31;
    const cliffTop = horizonY - Math.min(W, horizonY * 0.72) * 0.145;
    ctx.fillStyle = "#64748b";
    ctx.beginPath();
    ctx.moveTo(0, cliffTop);
    ctx.lineTo(cliffW * 0.86, cliffTop + 12 * sc);
    ctx.lineTo(cliffW, horizonY + 34 * sc);
    ctx.lineTo(0, horizonY + 34 * sc);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#475569";
    ctx.beginPath();
    ctx.moveTo(cliffW * 0.72, cliffTop + 10 * sc);
    ctx.lineTo(cliffW * 0.86, cliffTop + 12 * sc);
    ctx.lineTo(cliffW, horizonY + 34 * sc);
    ctx.lineTo(cliffW * 0.78, horizonY + 34 * sc);
    ctx.closePath();
    ctx.fill();

    const wfX = cliffW * 0.40;
    const wfW = 74 * sc;
    const poolY = horizonY + (H - horizonY) * 0.25;
    ctx.fillStyle = "#38bdf8";
    ctx.beginPath();
    ctx.roundRect(wfX, cliffTop + 8 * sc, wfW, poolY - cliffTop + 14 * sc, 12);
    ctx.fill();

    ctx.strokeStyle = "#e0f2fe";
    ctx.lineWidth = 4 * sc;
    ctx.lineCap = "round";
    for (let i = 0; i < 6; i++) {
      const sx = wfX + 10 * sc + i * (wfW * 0.16);
      const syPhase = (t * 1.4 + i * 0.23) % 1;
      const y0 = cliffTop + 14 * sc + syPhase * (poolY - cliffTop - 24 * sc);
      ctx.beginPath();
      ctx.moveTo(sx, y0);
      ctx.lineTo(sx, Math.min(poolY, y0 + 28 * sc));
      ctx.stroke();
    }

    // Sandy creek bank rim
    ctx.fillStyle = "#fde68a";
    ctx.beginPath();
    ctx.moveTo(wfX - 44 * sc, poolY - 6 * sc);
    ctx.quadraticCurveTo(W * 0.55, poolY + 18 * sc, W, poolY + 44 * sc);
    ctx.lineTo(W, H);
    ctx.lineTo(wfX - 58 * sc, H);
    ctx.closePath();
    ctx.fill();

    const creekGrad = ctx.createLinearGradient(0, poolY, W, H);
    creekGrad.addColorStop(0, "#38bdf8");
    creekGrad.addColorStop(1, "#0284c7");
    ctx.fillStyle = creekGrad;
    ctx.beginPath();
    ctx.moveTo(wfX - 36 * sc, poolY + 2 * sc);
    ctx.quadraticCurveTo(W * 0.55, poolY + 26 * sc, W, poolY + 54 * sc);
    ctx.lineTo(W, H);
    ctx.lineTo(wfX - 50 * sc, H);
    ctx.quadraticCurveTo(wfX - 64 * sc, poolY + 30 * sc, wfX - 36 * sc, poolY + 2 * sc);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "rgba(255, 255, 255, 0.65)";
    ctx.lineWidth = 3.2 * sc;
    for (let i = 0; i < 7; i++) {
      const u = (t * 0.38 + i * 0.145) % 1;
      const fx = wfX + u * (W - wfX);
      const fy = poolY + 34 * sc + u * 48 * sc + ((i % 3) - 1) * 18 * sc;
      ctx.beginPath();
      ctx.moveTo(fx - 20 * sc, fy);
      ctx.quadraticCurveTo(fx, fy - 4 * sc, fx + 22 * sc, fy + 2 * sc);
      ctx.stroke();
    }

    for (let i = 0; i < 6; i++) {
      const pulse = Math.sin(t * 5 + i) * 5 * sc;
      ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
      ctx.beginPath();
      ctx.arc(wfX + i * 14 * sc, poolY + 6 * sc + pulse * 0.4, (14 + (i % 2) * 5) * sc, 0, Math.PI * 2);
      ctx.fill();
    }

    drawRock(ctx, wfX - 42 * sc, poolY + 12 * sc, 22 * sc, 13 * sc);
    drawRock(ctx, wfX + wfW + 18 * sc, poolY + 14 * sc, 18 * sc, 11 * sc);
    drawParkTree(ctx, W * 0.78, horizonY + 12 * sc, sc * 0.95, Math.sin(t * 2) * 0.04, true);
    drawFlowerCluster(ctx, W * 0.66, H * 0.92, sc, "#f472b6", t);
    drawGrassTuft(ctx, W * 0.52, horizonY + 26 * sc, sc);
    drawButterfly(ctx, W * 0.62 + Math.sin(t * 1.4) * 50 * sc, H * 0.82 + Math.cos(t * 2.2) * 18 * sc, sc * 0.95, "#f472b6", t);
    return;
  }

  if (sceneId === "rainbow_pond") {
    drawSkyAndSun(ctx, W, H, horizonY, sc, t, ["#0ea5e9", "#7dd3fc", "#f0f9ff"], { x: 0.14, y: 0.11, core: "#fff9db", outer: "#fde047" }, accentHex, tintStrength);

    const rbCols = ["#ff6b6b", "#ffa94d", "#ffd43b", "#69db7c", "#4dabf7", "#9775fa"];
    const rcx = W * 0.50;
    const rcy = horizonY + 24 * sc;
    const baseR = Math.min(W * 0.48, H * 0.34);
    ctx.save();
    ctx.globalAlpha = 0.36;
    ctx.lineCap = "round";
    rbCols.forEach((col, i) => {
      ctx.strokeStyle = col;
      ctx.lineWidth = 12 * sc;
      ctx.beginPath();
      ctx.arc(rcx, rcy, baseR - i * 11 * sc, Math.PI * 1.04, Math.PI * 1.96);
      ctx.stroke();
    });
    ctx.restore();

    drawSnowMountainRange(ctx, W, horizonY, sc, "#93c5fd", "#60a5fa", "#3b82f6", "#ffffff", "#dbeafe", false);
    drawMeadowBase(ctx, W, H, horizonY, sc, t, "#86efac", "#22c55e");

    drawParkTree(ctx, W * 0.10, horizonY + 18 * sc, sc * 0.95, Math.sin(t * 1.8) * 0.04, true);
    drawParkTree(ctx, W * 0.88, horizonY + 14 * sc, sc * 0.9, Math.sin(t * 1.8 + 1) * 0.04, true);

    const pondX = W * 0.48;
    const pondY = horizonY + (H - horizonY) * 0.56;
    const pondRx = W * 0.31;
    const pondRy = (H - horizonY) * 0.34;
    // Sandy pond rim
    ctx.fillStyle = "#fde68a";
    ctx.beginPath();
    ctx.ellipse(pondX, pondY, pondRx + 10 * sc, pondRy + 7 * sc, 0, 0, Math.PI * 2);
    ctx.fill();

    const pondGrad = ctx.createRadialGradient(pondX, pondY - 12 * sc, 10, pondX, pondY, pondRx);
    pondGrad.addColorStop(0, "#7dd3fc");
    pondGrad.addColorStop(1, "#0284c7");
    ctx.fillStyle = pondGrad;
    ctx.beginPath();
    ctx.ellipse(pondX, pondY, pondRx, pondRy, 0, 0, Math.PI * 2);
    ctx.fill();

    drawLilyPad(ctx, pondX - pondRx * 0.55, pondY + pondRy * 0.25, sc * 0.9, true);
    drawReedCluster(ctx, pondX + pondRx * 0.95, pondY, sc, t);

    const duck1X = pondX - 42 * sc + Math.sin(t * 0.7) * 58 * sc;
    const duck2X = pondX + 48 * sc - Math.sin(t * 0.55) * 44 * sc;
    const duck1Dir = Math.cos(t * 0.7) >= 0 ? 1 : -1;
    const duck2Dir = Math.cos(t * 0.55) <= 0 ? 1 : -1;

    ctx.strokeStyle = "rgba(255, 255, 255, 0.60)";
    ctx.lineWidth = 2.5 * sc;
    for (const dx of [duck1X, duck2X]) {
      const rp = (t * 0.8) % 1;
      ctx.beginPath();
      ctx.ellipse(dx, pondY + 10 * sc, (16 + rp * 24) * sc, (6 + rp * 8) * sc, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    drawSwimmingDuck(ctx, duck1X, pondY - 6 * sc, sc * 1.05, duck1Dir, t);
    drawSwimmingDuck(ctx, duck2X, pondY + 16 * sc, sc * 0.85, duck2Dir, t + 1.2);

    drawFlowerCluster(ctx, W * 0.14, H * 0.91, sc, "#ffd43b", t);
    drawFlowerCluster(ctx, W * 0.84, H * 0.90, sc, "#f472b6", t + 1);
    drawGrassTuft(ctx, W * 0.22, H * 0.87, sc);
    return;
  }

  if (sceneId === "sunset_valley") {
    drawSkyAndSun(ctx, W, H, horizonY, sc, t, ["#8b5cf6", "#f472b6", "#fed7aa"], { x: 0.16, y: 0.14, core: "#fef08a", outer: "#fb923c", cloudAlpha: 0.70 }, accentHex, tintStrength);
    drawSnowMountainRange(ctx, W, horizonY, sc, "#a78bfa", "#8b5cf6", "#5b21b6", "#fde68a", "#f59e0b", false);
    drawMeadowBase(ctx, W, H, horizonY, sc, t, "#6ee7b7", "#10b981");

    // Warm creek with sandy bank edge
    ctx.fillStyle = "#fde68a";
    ctx.beginPath();
    ctx.moveTo(W * 0.60, horizonY - 4 * sc);
    ctx.quadraticCurveTo(W * 0.50, horizonY + (H - horizonY) * 0.45, W * 0.76, H);
    ctx.lineTo(W * 0.98, H);
    ctx.quadraticCurveTo(W * 0.70, horizonY + (H - horizonY) * 0.42, W * 0.71, horizonY - 4 * sc);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#38bdf8";
    ctx.beginPath();
    ctx.moveTo(W * 0.62, horizonY - 4 * sc);
    ctx.quadraticCurveTo(W * 0.52, horizonY + (H - horizonY) * 0.45, W * 0.78, H);
    ctx.lineTo(W * 0.96, H);
    ctx.quadraticCurveTo(W * 0.68, horizonY + (H - horizonY) * 0.42, W * 0.69, horizonY - 4 * sc);
    ctx.closePath();
    ctx.fill();

    for (let i = 0; i < 7; i++) {
      const u = (t * 0.35 + i * 0.14) % 1;
      const sx = W * (0.65 + u * 0.22 - Math.sin(u * Math.PI) * 0.08);
      const sy = horizonY + u * (H - horizonY);
      ctx.fillStyle = "#fef08a";
      ctx.beginPath();
      ctx.ellipse(sx, sy, (10 + u * 16) * sc, (3 + u * 3) * sc, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    drawWindmill(ctx, W * 0.24, horizonY + (H - horizonY) * 0.42, sc * 1.1, t);
    drawFlowerCluster(ctx, W * 0.44, H * 0.92, sc, "#fbbf24", t);
    drawFlowerCluster(ctx, W * 0.12, H * 0.93, sc, "#f472b6", t + 0.7);
    drawGrassTuft(ctx, W * 0.53, H * 0.89, sc, "#059669");

    // Soft halo fireflies
    for (let i = 0; i < 7; i++) {
      const fx = W * (0.15 + i * 0.11) + Math.sin(t * 1.6 + i) * 20 * sc;
      const fy = horizonY + 24 * sc + ((i * 37) % Math.max(40, (H - horizonY) * 0.65)) + Math.cos(t * 2 + i) * 10 * sc;
      const glow = 0.45 + 0.55 * Math.sin(t * 4 + i * 1.3);
      ctx.fillStyle = `rgba(254, 240, 138, ${glow * 0.28})`;
      ctx.beginPath();
      ctx.arc(fx, fy, 11 * sc, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(254, 240, 138, ${glow})`;
      ctx.beginPath();
      ctx.arc(fx, fy, 4.2 * sc, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  // Default: "mountain_river"
  drawSkyAndSun(ctx, W, H, horizonY, sc, t, ["#1cb5e0", "#74d7f7", "#e0f2fe"], { x: 0.14, y: 0.11, core: "#fff9db", outer: "#ffd43b" }, accentHex, tintStrength);
  drawFlyingBird(ctx, ((t * 36) % (W + 120)) - 60, H * 0.18 + Math.sin(t * 1.6) * 10, sc * 0.85, t * 7.5);
  drawFlyingBird(ctx, (((t * 36) + 95) % (W + 140)) - 70, H * 0.21 + Math.cos(t * 1.4) * 8, sc * 0.72, t * 7.5 + 1);
  drawSnowMountainRange(ctx, W, horizonY, sc, "#93c5fd", "#74869e", "#52637a", "#ffffff", "#dbeafe", true);
  drawMeadowBase(ctx, W, H, horizonY, sc, t, "#8ce99a", "#51cf66");

  for (const [tx, ts] of [[0.09, 0.92], [0.18, 0.74], [0.80, 0.78], [0.89, 0.94]]) {
    drawPineTree(ctx, W * tx, horizonY + 10 * sc, sc * ts);
  }

  // River curve control points shared for banks, water ripples & bridge anchors
  const riverTopY = horizonY - 8 * sc;
  const riverH = H - horizonY;
  const lSand = [W * 0.40, riverTopY, W * 0.32, horizonY + riverH * 0.40, W * 0.54, horizonY + riverH * 0.62, W * 0.25, H];
  const rSand = [W * 0.50, riverTopY, W * 0.50, horizonY + riverH * 0.36, W * 0.75, horizonY + riverH * 0.56, W * 0.71, H];
  const lWater = [W * 0.42, riverTopY, W * 0.34, horizonY + riverH * 0.40, W * 0.56, horizonY + riverH * 0.62, W * 0.28, H];
  const rWater = [W * 0.48, riverTopY, W * 0.48, horizonY + riverH * 0.36, W * 0.72, horizonY + riverH * 0.56, W * 0.68, H];

  // Sandy riverbanks
  ctx.fillStyle = "#fde68a";
  ctx.beginPath();
  ctx.moveTo(lSand[0], lSand[1]);
  ctx.bezierCurveTo(lSand[2], lSand[3], lSand[4], lSand[5], lSand[6], lSand[7]);
  ctx.lineTo(rSand[6], rSand[7]);
  ctx.bezierCurveTo(rSand[4], rSand[5], rSand[2], rSand[3], rSand[0], rSand[1]);
  ctx.closePath();
  ctx.fill();

  const rGrad = ctx.createLinearGradient(0, horizonY, 0, H);
  rGrad.addColorStop(0, "#7dd3fc");
  rGrad.addColorStop(1, "#0284c7");
  ctx.fillStyle = rGrad;
  ctx.beginPath();
  ctx.moveTo(lWater[0], lWater[1]);
  ctx.bezierCurveTo(lWater[2], lWater[3], lWater[4], lWater[5], lWater[6], lWater[7]);
  ctx.lineTo(rWater[6], rWater[7]);
  ctx.bezierCurveTo(rWater[4], rWater[5], rWater[2], rWater[3], rWater[0], rWater[1]);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "rgba(255, 255, 255, 0.70)";
  ctx.lineCap = "round";
  for (let i = 0; i < 8; i++) {
    const u = (t * 0.46 + i * 0.125) % 1;
    const ry = horizonY + u * riverH;
    const wl = findCubicXAtY(...lWater, ry);
    const wr = findCubicXAtY(...rWater, ry);
    const lane = ((i % 3) - 1) * 0.42;
    const rx = (wl + wr) * 0.5 + lane * (wr - wl) * 0.5;
    const segLen = (10 + u * 24) * sc;
    ctx.lineWidth = (2 + u * 2.5) * sc;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 3 * sc, ry + segLen);
    ctx.stroke();
  }

  const bridgeY = horizonY + riverH * 0.36;
  const bridgeLeftX = findCubicXAtY(...lSand, bridgeY) - 10 * sc;
  const bridgeRightX = findCubicXAtY(...rSand, bridgeY) + 10 * sc;
  drawWoodenBridge(ctx, bridgeLeftX, bridgeRightX, bridgeY, sc);
  drawRock(ctx, W * 0.34, horizonY + (H - horizonY) * 0.60, 19 * sc, 11 * sc);
  drawReedCluster(ctx, W * 0.68, horizonY + (H - horizonY) * 0.56, sc, t);

  const fishCycle = t % 3.8;
  const fxBase = W * 0.49;
  const fyBase = horizonY + (H - horizonY) * 0.72;
  if (fishCycle < 1.0) {
    const u = fishCycle / 1.0;
    drawJumpingFish(ctx, fxBase + (u - 0.5) * 48 * sc, fyBase - Math.sin(u * Math.PI) * 52 * sc, sc * 0.95, (u - 0.5) * 1.7, "#f97316");
  }
  if (fishCycle > 0.90 && fishCycle < 1.80) {
    drawWaterSplash(ctx, fxBase + 22 * sc, fyBase + 4 * sc, sc, fishCycle - 0.90);
  }

  drawFlowerCluster(ctx, W * 0.15, H * 0.91, sc, "#ffd43b", t);
  drawFlowerCluster(ctx, W * 0.83, H * 0.92, sc, "#f06595", t + 1.2);
  drawGrassTuft(ctx, W * 0.25, H * 0.86, sc);
}
