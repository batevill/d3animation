/**
 * Shared deterministic Canvas 2D primitives for Kids Quiz fruit painters.
 * Logical canvas coordinate space: [-160..160, -160..160].
 * In silhouette mode (`isSil = true`), internal seeds, citrus segments, highlights,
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

/**
 * Fills a traced path with a 3-stop radial 3D storybook gradient when revealed,
 * or flat dark silhouette fill when `isSil = true`.
 */
export function fillFruitGradient(ctx, traceFn, isSil, flatCol, lightCol, midCol, darkCol, gx = -38, gy = -34, gr = 148) {
  traceFn();
  if (isSil) {
    ctx.fillStyle = SIL_FILL;
    ctx.fill();
    return;
  }
  if (!lightCol || !darkCol) {
    ctx.fillStyle = flatCol;
    ctx.fill();
    return;
  }
  const grad = ctx.createRadialGradient(gx, gy, Math.max(8, gr * 0.08), 0, 12, gr);
  grad.addColorStop(0, lightCol);
  grad.addColorStop(0.45, midCol || flatCol);
  grad.addColorStop(1, darkCol);
  ctx.fillStyle = grad;
  ctx.fill();
}

/**
 * Organic pointed veined leaf (replaces stiff geometric pill ellipses).
 */
export function drawVeinedLeaf(
  ctx,
  x,
  y,
  len,
  wid,
  angle,
  isSil,
  leafCol = "#22c55e",
  veinCol = "#15803d",
  swayT = 0,
  swayDir = 1
) {
  const st = strokeCol(isSil);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle + Math.sin(swayT * 3.0) * 0.045 * swayDir);

  const traceLeaf = () => {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(len * 0.45 * swayDir, -wid, len * swayDir, 0);
    ctx.quadraticCurveTo(len * 0.45 * swayDir, wid, 0, 0);
    ctx.closePath();
  };

  ctx.fillStyle = pickCol(isSil, leafCol);
  ctx.strokeStyle = st;
  ctx.lineWidth = 4.6;
  ctx.lineJoin = "round";
  traceLeaf();
  ctx.fill();

  if (!isSil) {
    // Upper leaf half lighter tint for crisp fold dimension
    ctx.save();
    traceLeaf();
    ctx.clip();
    ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(len * 0.45 * swayDir, -wid, len * swayDir, 0);
    ctx.closePath();
    ctx.fill();

    // Central midrib + two tiny side veins
    ctx.strokeStyle = veinCol;
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(len * 0.08 * swayDir, 0);
    ctx.quadraticCurveTo(len * 0.45 * swayDir, -wid * 0.08, len * 0.84 * swayDir, 0);
    ctx.moveTo(len * 0.34 * swayDir, -wid * 0.03);
    ctx.lineTo(len * 0.48 * swayDir, -wid * 0.38);
    ctx.moveTo(len * 0.52 * swayDir, -wid * 0.02);
    ctx.lineTo(len * 0.66 * swayDir, wid * 0.36);
    ctx.stroke();
    ctx.restore();
  }

  traceLeaf();
  ctx.stroke();
  ctx.restore();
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
    veinCol = "#15803d",
  } = {}
) {
  const st = strokeCol(isSil);
  const hw = stemW * 0.45;
  const bend = leafDir * Math.min(12, stemH * 0.25);
  const tipX = stemX + bend;
  const tipY = stemY - stemH;

  ctx.strokeStyle = st;
  ctx.lineWidth = 4.6;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  // Organically curved tapered twig stem
  ctx.fillStyle = pickCol(isSil, stemCol);
  ctx.beginPath();
  ctx.moveTo(stemX - hw, stemY + 6);
  ctx.quadraticCurveTo(stemX - hw * 0.5, stemY - stemH * 0.5, tipX - hw * 0.65, tipY);
  ctx.quadraticCurveTo(tipX, tipY - 5, tipX + hw * 0.65, tipY);
  ctx.quadraticCurveTo(stemX + hw * 0.9, stemY - stemH * 0.45, stemX + hw, stemY + 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  drawVeinedLeaf(
    ctx,
    leafX,
    leafY,
    leafRx * 1.9,
    leafRy * 1.25,
    leafRot,
    isSil,
    leafCol,
    veinCol,
    t,
    leafDir
  );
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

  const fleshGrad = ctx.createRadialGradient(cx - r * 0.25, cy - r * 0.25, r * 0.1, cx, cy, r * 0.82);
  fleshGrad.addColorStop(0, fleshCol);
  fleshGrad.addColorStop(1, rindCol);

  for (let i = 0; i < segCount; i++) {
    const a0 = (i / segCount) * Math.PI * 2 + 0.085;
    const a1 = ((i + 1) / segCount) * Math.PI * 2 - 0.085;
    const am = (a0 + a1) * 0.5;
    ctx.fillStyle = i % 2 === 0 ? fleshCol : fleshGrad;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(am) * r * 0.12, cy + Math.sin(am) * r * 0.12);
    ctx.arc(cx, cy, r * 0.78, a0, a1);
    ctx.closePath();
    ctx.fill();
  }

  // Tiny center pith dot & glossy juice crescent
  ctx.fillStyle = pithCol;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.09, 0, Math.PI * 2);
  ctx.fill();
  drawGloss(ctx, cx - r * 0.28, cy - r * 0.34, r * 0.26, r * 0.13, -0.5, 0.32);
}

export function drawDrupeCluster(ctx, coords, r, fillCol, isSil, glossAlpha = 0.4, shadeCol = null) {
  const st = strokeCol(isSil);
  const body = pickCol(isSil, fillCol);
  ctx.strokeStyle = st;
  ctx.lineWidth = 4.6;
  for (const [bx, by] of coords) {
    if (!isSil && shadeCol) {
      const grad = ctx.createRadialGradient(bx - r * 0.3, by - r * 0.3, r * 0.12, bx, by, r * 1.05);
      grad.addColorStop(0, fillCol);
      grad.addColorStop(1, shadeCol);
      ctx.fillStyle = grad;
    } else {
      ctx.fillStyle = body;
    }
    ctx.beginPath();
    ctx.arc(bx, by, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (!isSil && glossAlpha > 0) {
      drawGloss(ctx, bx - r * 0.3, by - r * 0.3, r * 0.25, r * 0.17, -0.5, glossAlpha);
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
    ctx.moveTo(0, -ry);
    ctx.quadraticCurveTo(rx * 1.15, ry * 0.18, 0, ry);
    ctx.quadraticCurveTo(-rx * 1.15, ry * 0.18, 0, -ry);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}
