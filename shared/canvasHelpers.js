/**
 * Shared deterministic Canvas 2D drawing primitives for Node Skia and Browser.
 */

export const FONT_FAMILY = '"Ubuntu Sans", "Noto Sans", "DejaVu Sans", system-ui, sans-serif';

export function getLogicalCanvasSize(ctx) {
  return {
    W: ctx._logicalW || ctx.canvas.width,
    H: ctx._logicalH || ctx.canvas.height,
  };
}

export function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

export function easeOutBack(x) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

export function easeInOutCubic(x) {
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function lerpNum(a, b, f) {
  return a + (b - a) * f;
}

export function lerpHex(hexA, hexB, f) {
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const r = Math.round(((a >> 16) & 255) + (((b >> 16) & 255) - ((a >> 16) & 255)) * f);
  const g = Math.round(((a >> 8) & 255) + (((b >> 8) & 255) - ((a >> 8) & 255)) * f);
  const bl = Math.round((a & 255) + ((b & 255) - (a & 255)) * f);
  return `#${((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1)}`;
}

export function drawMiniStar(ctx, x, y, outerR, innerR, rot, fill, stroke = "#0f172a") {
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
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

export function drawPartyCone(ctx, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 24, size / 24);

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

export function isLightHex(hex) {
  if (typeof hex !== "string") return false;
  const h = hex.trim().replace(/^#/, "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return false;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.5;
}

export function drawOutlinedText(ctx, text, x, y, fontSize, fill, stroke, scale = 1, alpha = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.globalAlpha = alpha;
  ctx.font = `900 ${fontSize}px ${FONT_FAMILY}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  ctx.fillStyle = "rgba(15, 23, 42, 0.34)";
  ctx.fillText(text, 0, Math.max(4, fontSize * 0.055));

  ctx.lineJoin = "round";
  ctx.lineWidth = Math.max(10, fontSize * 0.16);
  ctx.strokeStyle = stroke;
  ctx.strokeText(text, 0, 0);

  ctx.lineWidth = Math.max(2.6, fontSize * 0.046);
  ctx.strokeStyle = "#ffffff";
  ctx.strokeText(text, 0, 0);

  ctx.fillStyle = fill;
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

export function drawOutlinedWordCard(
  ctx,
  text,
  x,
  y,
  fontSize,
  fill,
  stroke,
  cardBg = "rgba(15, 23, 42, 0.84)",
  cardBorder = "#ffffff",
  scale = 1
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.font = `900 ${fontSize}px ${FONT_FAMILY}`;
  const textW = ctx.measureText(text).width;
  const padX = Math.max(24, fontSize * 0.44);
  const padY = Math.max(10, fontSize * 0.22);
  const w = textW + padX * 2;
  const h = fontSize * 1.15 + padY * 2;
  const r = Math.min(36, h / 2);

  ctx.fillStyle = "rgba(15, 23, 42, 0.28)";
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2 + 6, w, h, r);
  ctx.fill();

  ctx.fillStyle = cardBg;
  ctx.strokeStyle = cardBorder;
  ctx.lineWidth = Math.max(3, fontSize * 0.055);
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, r);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  drawOutlinedText(ctx, text, x, y, fontSize, fill, stroke, scale);
}

export function drawWrappedPill(
  ctx,
  x,
  y,
  text,
  bg,
  fg,
  border = "#ffffff",
  size = 32,
  maxWidth = 880,
  iconKind = null,
  iconRot = 0
) {
  ctx.save();
  let fontSize = size;
  const words = String(text).trim().split(/\s+/);
  let lines = [String(text)];

  const layout = (fs) => {
    ctx.font = `800 ${fs}px ${FONT_FAMILY}`;
    const slot = iconKind ? fs * 0.92 + fs * 0.24 : 0;
    const availW = maxWidth - 52 - slot;
    const out = [];
    let cur = "";
    for (const w of words) {
      const test = cur ? `${cur} ${w}` : w;
      if (ctx.measureText(test).width <= availW) {
        cur = test;
      } else {
        if (cur) out.push(cur);
        cur = w;
      }
    }
    if (cur) out.push(cur);
    return { out, slot };
  };

  let res = layout(fontSize);
  const maxLineW = (linesList) => Math.max(...linesList.map((l) => ctx.measureText(l).width));
  while ((res.out.length > 2 || maxLineW(res.out) + res.slot + 48 > maxWidth) && fontSize > 14) {
    fontSize -= 2;
    res = layout(fontSize);
  }
  lines = res.out;
  ctx.font = `800 ${fontSize}px ${FONT_FAMILY}`;
  const widest = maxLineW(lines);
  const lineH = fontSize * 1.24;
  const w = Math.min(maxWidth, widest + res.slot + 52);
  const h = lines.length * lineH + 24;

  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - h / 2, w, h, Math.min(34, h / 2));
  ctx.fill();
  ctx.strokeStyle = border;
  ctx.lineWidth = 4;
  ctx.stroke();

  const textX = iconKind ? x - res.slot / 2 : x;
  ctx.fillStyle = fg;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const startY = y - ((lines.length - 1) * lineH) / 2;
  lines.forEach((line, idx) => {
    ctx.fillText(line, textX, startY + idx * lineH + 1);
  });

  if (iconKind) {
    const iconX = x + (widest + fontSize * 0.24) / 2;
    if (iconKind === "star") {
      drawMiniStar(ctx, iconX, y, fontSize * 0.44, fontSize * 0.21, iconRot, "#ffd43b", "#0f172a");
    } else if (iconKind === "party") {
      drawPartyCone(ctx, iconX, y, fontSize * 0.86);
    }
  }
  ctx.restore();
}

export function drawCelebrationBurst(ctx, cx, cy, sc, dt, accentColor = "#ffd43b") {
  if (dt < 0 || dt > 1.55) return;
  const colors = [accentColor, "#ffd43b", "#ff3b3b", "#40c057", "#38bdf8", "#f06595", "#ffffff"];
  const alpha = dt > 1.1 ? clamp01((1.55 - dt) / 0.45) : 1;

  if (dt < 0.9) {
    const rp = dt / 0.9;
    ctx.save();
    ctx.globalAlpha = (1 - rp) * 0.72;
    ctx.strokeStyle = accentColor === "#ffffff" ? "#ffd43b" : accentColor;
    ctx.lineWidth = (11 - rp * 7) * sc;
    ctx.beginPath();
    ctx.arc(cx, cy, (140 + rp * 230) * sc, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  for (let k = 0; k < 26; k++) {
    const ang = (k / 26) * Math.PI * 2 + (k % 5) * 0.08;
    const speed = (250 + ((k * 73) % 180)) * sc;
    const dist = speed * dt * (1 - dt * 0.22);
    const px = cx + Math.cos(ang) * dist;
    const py = cy + Math.sin(ang) * dist * 0.86 + 170 * dt * dt * sc;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(px, py);
    ctx.rotate(ang + dt * (4 + (k % 4)));
    ctx.fillStyle = colors[k % colors.length];
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 1.6;
    if (k % 3 === 0) {
      drawMiniStar(ctx, 0, 0, 9 * sc, 4.2 * sc, 0, colors[k % colors.length], "#0f172a");
    } else {
      ctx.beginPath();
      ctx.roundRect(-8 * sc, -4.5 * sc, 16 * sc, 9 * sc, 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }
}
