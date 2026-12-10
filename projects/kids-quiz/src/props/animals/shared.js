/**
 * Shared drawing primitives for all 34 deterministic vector animals.
 * Logical canvas space: [-160..160, -160..160].
 * In silhouette mode (isSil = true), overlapping shapes use unified slate fills
 * and skip internal faces/patterns so the animal forms one crisp mystery shadow.
 */

export const OUTLINE = "#0f172a";
export const SIL_FILL = "#1e293b";
export const SIL_SHADE = "#1e293b";

export function pickCol(isSil, revealedCol, silCol = SIL_FILL) {
  return isSil ? silCol : revealedCol;
}

export function strokeCol(isSil) {
  return isSil ? SIL_FILL : OUTLINE;
}

export function drawGloss(ctx, x, y, rx, ry, rot = -0.45, alpha = 0.36) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawSingleEye(ctx, x, y, blink = false, r = 7.5, pupilCol = "#0f172a") {
  if (blink) {
    ctx.strokeStyle = pupilCol;
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(x, y + 2, r * 0.9, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
    return;
  }
  ctx.fillStyle = pupilCol;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.36, 0, Math.PI * 2);
  ctx.fill();
}

export function drawEyes(
  ctx,
  y,
  spread,
  blink = false,
  r = 7.5,
  pupilCol = "#0f172a",
  withWhite = false,
  offsetX = 0
) {
  for (const dir of [-1, 1]) {
    const ex = offsetX + dir * spread;
    if (!blink && withWhite) {
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(ex, y, r * 1.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    drawSingleEye(ctx, ex, y, blink, r, pupilCol);
  }
}

export function drawCheeks(ctx, y, spread, color = "rgba(255, 107, 139, 0.56)", rx = 11, ry = 7) {
  ctx.fillStyle = color;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(dir * spread, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawSmile(ctx, x, y, r = 11, stroke = OUTLINE) {
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 3.8;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(x, y, r, 0.16 * Math.PI, 0.84 * Math.PI);
  ctx.stroke();
}

export function drawWSmile(ctx, x, y, w = 14, stroke = OUTLINE) {
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 3.6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(x - w * 0.5, y, w * 0.55, 0.15 * Math.PI, 0.9 * Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + w * 0.5, y, w * 0.55, 0.1 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
}

export function drawWaterWave(ctx, y, t, isSil) {
  if (isSil) return;
  ctx.save();
  ctx.fillStyle = "#38bdf8";
  ctx.strokeStyle = "#0284c7";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-124, y + 18);
  for (let x = -124; x <= 124; x += 24) {
    const wy = y + Math.sin(x * 0.05 + t * 5) * 6;
    ctx.lineTo(x, wy);
  }
  ctx.quadraticCurveTo(0, y + 36, -124, y + 18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}
