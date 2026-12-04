/**
 * Responsive Animated Counting Train World (works on desktop widescreen, mobile portrait, and 1080x1920):
 * - Drifting cloudy sky & glowing bokeh sparkles
 * - Rolling green parks/gardens with blossoming trees & flowers
 * - Colorful animated steam train passing through the park
 * - Cute modular 3-second animated animals inside 3x3 safe zones
 * - Vibrant bouncy outlined numbers + word cards
 */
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

function drawTrain(ctx, frontX, trackY, scale, t) {
  ctx.save();
  ctx.translate(frontX, trackY);
  ctx.scale(scale, scale);

  const wheelAngle = t * 8;
  const chugBob = Math.sin(t * 16) * 2.5;

  const carColors = [
    { body: "#228be6", roof: "#ffd43b" },
    { body: "#40c057", roof: "#ff922b" },
    { body: "#be4bdb", roof: "#38bdf8" },
    { body: "#ff922b", roof: "#f06595" },
    { body: "#f06595", roof: "#ffd43b" },
  ];

  carColors.forEach((col, idx) => {
    const cx = -328 - idx * 215;
    const cy = -18 + Math.sin(t * 16 + idx + 1) * 1.8;

    ctx.fillStyle = "#334155";
    ctx.fillRect(cx + 88, cy - 28, 38, 10);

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
  });

  const lx = -105;
  const ly = -20 + chugBob;

  // Steam puffs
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

  // Chimney
  ctx.fillStyle = "#1e293b";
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
  ctx.fillStyle = "#ef4444";
  ctx.beginPath();
  ctx.roundRect(lx - 15, ly - 110, 118, 86, 18);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#fbbf24";
  ctx.fillRect(lx + 18, ly - 110, 12, 86);
  ctx.fillRect(lx + 62, ly - 110, 12, 86);

  // Cab
  ctx.fillStyle = "#fbbf24";
  ctx.beginPath();
  ctx.roundRect(lx - 98, ly - 145, 92, 121, 14);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#0ea5e9";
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

function drawPill(ctx, x, y, text, bg, fg, border = "#ffffff", size = 32, maxWidth = 900) {
  ctx.save();
  let fontSize = size;
  ctx.font = `900 ${fontSize}px Inter, system-ui, sans-serif`;
  while (ctx.measureText(text).width + 48 > maxWidth && fontSize > 16) {
    fontSize -= 2;
    ctx.font = `900 ${fontSize}px Inter, system-ui, sans-serif`;
  }
  const w = ctx.measureText(text).width + 44;
  const h = fontSize + 24;
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - h / 2, w, h, h / 2);
  ctx.fill();
  ctx.strokeStyle = border;
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = fg;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, y + 1);
  ctx.restore();
}

/**
 * Draws only the continuous animated backdrop (sky, clouds, sun, park, trees, train).
 * Used on both the Input Form page and the Player page!
 */
export function renderScenicBackdrop(ctx, t) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const sc = Math.max(0.55, Math.min(1.15, Math.min(W, H) / 920));
  const trackY = H * 0.80;

  // 1. Dreamy Sky Gradient
  const sky = ctx.createLinearGradient(0, 0, 0, trackY);
  sky.addColorStop(0, "#1cb5e0");
  sky.addColorStop(0.58, "#74d7f7");
  sky.addColorStop(1, "#d0f4ff");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Soft Bokeh Sparkles
  for (let i = 0; i < 16; i++) {
    const bx = ((i * 237 + t * (16 + (i % 4) * 6)) % (W + 140)) - 70;
    const by = H * 0.1 + ((i * 151) % (trackY * 0.65)) + Math.sin(t * 1.3 + i) * 14;
    const br = (18 + (i % 5) * 10) * sc;
    ctx.fillStyle = "rgba(255, 255, 255, 0.16)";
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }

  // Warm Sun
  const sunX = W * 0.87;
  const sunY = H * 0.15;
  const sunR = 120 * sc;
  const sunGrad = ctx.createRadialGradient(sunX, sunY, sunR * 0.2, sunX, sunY, sunR);
  sunGrad.addColorStop(0, "#fff3bf");
  sunGrad.addColorStop(0.5, "#ffd43b");
  sunGrad.addColorStop(1, "rgba(255, 212, 59, 0)");
  ctx.fillStyle = sunGrad;
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
  ctx.fill();

  // 2. Drifting Cloudy Skies
  const cloudCount = Math.max(4, Math.ceil(W / 280));
  for (let i = 0; i < cloudCount; i++) {
    const speed = 18 + (i % 3) * 9;
    const cy = H * (0.12 + ((i * 0.13) % 0.42));
    const cx = (((i * 340) + t * speed) % (W + 320)) - 160;
    drawCloud(ctx, cx, cy, sc * (0.8 + (i % 3) * 0.18), 0.9);
  }

  // 3. Rolling Distant Park Hills
  ctx.fillStyle = "#8ce99a";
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
  ctx.fillStyle = "#51cf66";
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

  // Train gliding left-to-right across the park
  const trainScale = sc * 0.88;
  const trainCycle = W + 1450 * trainScale;
  const trainFrontX = ((t * 195) % trainCycle) - 60;
  drawTrain(ctx, trainFrontX, trackY, trainScale, t);

  // Foreground Garden Grass & Blossoming Flowers
  ctx.fillStyle = "#37b24d";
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

/**
 * Full player frame renderer (scenic background + header + accumulated numbers + hero number).
 */
export function renderCountingFrame(ctx, t, timeline) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const sc = Math.max(0.55, Math.min(1.15, Math.min(W, H) / 920));

  renderScenicBackdrop(ctx, t);
  drawFeaturedAnimals(ctx, t);

  if (!timeline || !timeline.items) return;

  const items = timeline.items;
  let active = items.find((it) => t >= it.start && t <= it.end);
  if (!active) {
    active = [...items].reverse().find((it) => t >= it.start) || items[0];
  }

  // Accumulated Numbers Strip at top (windowed to latest 10 numbers so 0..99 never overflows!)
  const spokenNums = items.filter((it) => it.kind === "number" && t >= it.start);
  const allCount = timeline.numbers.length;
  const maxVisible = Math.max(5, Math.min(10, Math.floor((W - 140) / (86 * sc))));
  const visibleNums = spokenNums.slice(-maxVisible);
  const chipSize = (visibleNums.length > 8 ? 40 : 48) * sc;
  const gapX = (visibleNums.length > 8 ? 72 : 86) * sc;

  if (allCount > maxVisible && spokenNums.length > 0) {
    drawPill(ctx, W / 2, H * 0.08, `${spokenNums.length} / ${allCount}`, "rgba(15,23,42,0.75)", "#ffd43b", "#ffffff", Math.round(20 * sc), 240);
  }

  visibleNums.forEach((it, idx) => {
    const rx = W / 2 + (idx - (visibleNums.length - 1) / 2) * gapX;
    const ry = H * 0.16;
    const colorObj = NUM_COLORS[Math.abs(it.num) % NUM_COLORS.length];
    const pop = clamp01((t - it.start) / 0.22);
    const s = easeOutBack(pop);
    drawOutlinedNumber(ctx, String(it.num), rx, ry, chipSize, colorObj.fill, colorObj.stroke, s);
  });

  // Hero Number / Intro / Outro in center sky area
  const centerY = H * 0.43;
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
      const outroMsg = timeline.lang === "en" ? "GREAT JOB! 🎉" : "BARAKALLA! 🎉";
      drawPill(ctx, W / 2, centerY + floatY, outroMsg, "#40c057", "#ffffff", "#ffffff", Math.round(48 * sc), W * 0.8);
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

      // Visual counting beads (1..10) so 3-5 year olds connect the digit with object count
      if (active.num >= 1 && active.num <= 10) {
        const count = active.num;
        const beadR = (count > 6 ? 15 : 18) * sc;
        const beadStep = (count > 6 ? 44 : 52) * sc;
        const beadsY = pillY + 68 * sc;
        for (let i = 0; i < count; i++) {
          const beadPop = clamp01((localT - i * 0.05) / 0.20);
          if (beadPop <= 0) continue;
          const bScale = easeOutBack(beadPop);
          const bx = W / 2 + (i - (count - 1) / 2) * beadStep;
          const by = beadsY + Math.sin(t * 4 + i * 0.7) * (3 * sc);
          const bCol = NUM_COLORS[(i + 1) % NUM_COLORS.length];
          ctx.save();
          ctx.translate(bx, by);
          ctx.scale(bScale, bScale);
          ctx.fillStyle = bCol.fill;
          ctx.strokeStyle = "#0f172a";
          ctx.lineWidth = Math.max(3, beadR * 0.22);
          ctx.beginPath();
          ctx.arc(0, 0, beadR, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "rgba(255, 255, 255, 0.7)";
          ctx.beginPath();
          ctx.arc(-beadR * 0.3, -beadR * 0.3, beadR * 0.26, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    }
  }
}
