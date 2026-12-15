/**
 * Shared deterministic Canvas 2D primitives for all 70 Kids Quiz fruit painters.
 * Logical canvas coordinate space: [-160..160, -160..160].
 * In silhouette mode (`isSil = true`), internal seeds, citrus segments, shadows,
 * and facial features are skipped and strokes use SIL_FILL (#1e293b) for crisp silhouettes.
 */
import {
  OUTLINE,
  SIL_FILL,
  drawCheeks,
  drawEyes,
  drawGloss,
  drawSmile,
  pickCol,
  strokeCol,
} from "../animals/shared.js";

export { OUTLINE, SIL_FILL, drawCheeks, drawEyes, drawGloss, drawSmile, pickCol, strokeCol };

export function drawFace(
  ctx,
  y,
  spread,
  isSil,
  blink,
  eyeR = 7.2,
  smileY = null,
  smileR = 11,
  cheekY = null,
  offsetX = 0
) {
  if (isSil) return;
  const sy = smileY ?? y + 16;
  const cy = cheekY ?? y + 19;
  drawEyes(ctx, y, spread, blink, eyeR, OUTLINE, false, offsetX);
  ctx.fillStyle = "rgba(255, 107, 139, 0.52)";
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(offsetX + dir * (spread + 18), cy, 9.5, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  drawSmile(ctx, offsetX, sy, smileR, OUTLINE);
}

export function drawStemAndLeaf(
  ctx,
  isSil,
  t,
  {
    stemX = 0,
    stemY = -88,
    stemH = 42,
    stemW = 14,
    leafX = 8,
    leafY = -112,
    leafDir = 1,
    leafRx = 32,
    leafRy = 14,
    leafRot = -0.32,
    leafCol = "#22c55e",
    stemCol = "#78350f",
  } = {}
) {
  const st = strokeCol(isSil);
  ctx.strokeStyle = st;
  ctx.lineWidth = 5;
  ctx.lineJoin = "round";

  ctx.fillStyle = pickCol(isSil, stemCol);
  ctx.beginPath();
  ctx.roundRect(stemX - stemW / 2, stemY - stemH, stemW, stemH + 8, 6);
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.translate(leafX, leafY);
  ctx.rotate(leafRot + Math.sin(t * 3.0) * 0.05 * leafDir);
  ctx.fillStyle = pickCol(isSil, leafCol);
  ctx.beginPath();
  ctx.ellipse(leafDir * (leafRx * 0.85), 0, leafRx, leafRy, leafDir * -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawClippedShade(ctx, traceFn, shadeCol, alpha = 0.35, cx = 38, cy = 78, rx = 96, ry = 64) {
  ctx.save();
  traceFn();
  ctx.clip();
  ctx.fillStyle = shadeCol;
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawCitrusWheel(ctx, cx, cy, r, rindCol, pithCol, fleshCol, segCount, isSil) {
  const st = strokeCol(isSil);
  ctx.strokeStyle = st;
  ctx.lineWidth = 5.5;
  ctx.lineJoin = "round";

  ctx.fillStyle = pickCol(isSil, rindCol);
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (isSil) return;

  ctx.fillStyle = pithCol;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.87, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < segCount; i++) {
    const a0 = (i / segCount) * Math.PI * 2 + 0.08;
    const a1 = ((i + 1) / segCount) * Math.PI * 2 - 0.08;
    ctx.fillStyle = fleshCol;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos((a0 + a1) * 0.5) * r * 0.14, cy + Math.sin((a0 + a1) * 0.5) * r * 0.14);
    ctx.arc(cx, cy, r * 0.78, a0, a1);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawDrupeCluster(ctx, coords, r, fillCol, isSil, glossAlpha = 0.4) {
  const st = strokeCol(isSil);
  const body = pickCol(isSil, fillCol);
  ctx.fillStyle = body;
  ctx.strokeStyle = st;
  ctx.lineWidth = 4.8;
  for (const [bx, by] of coords) {
    ctx.beginPath();
    ctx.arc(bx, by, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (!isSil && glossAlpha > 0) {
      drawGloss(ctx, bx - r * 0.3, by - r * 0.3, r * 0.24, r * 0.17, -0.5, glossAlpha);
    }
  }
}

export function drawTeardropSeeds(ctx, pts, col, rx = 4.2, ry = 7) {
  ctx.fillStyle = col;
  for (const [sx, sy, rot] of pts) {
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(rot || 0);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
