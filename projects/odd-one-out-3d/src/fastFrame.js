import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadImage } from "@napi-rs/canvas";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectDir = path.resolve(__dirname, "..");
const basePath = path.join(projectDir, "out", "frame_base.png");
const revealPath = path.join(projectDir, "out", "frame_reveal.png");

const baseImg = fs.existsSync(basePath) ? await loadImage(basePath) : null;
const revealImg = fs.existsSync(revealPath) ? await loadImage(revealPath) : null;

function clamp01(x) {
  return x < 0 ? 0 : x > 1 ? 1 : x;
}

function easeInOutCubic(x) {
  const c = clamp01(x);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

function drawProgressBar(ctx, frac, width, height, trackColor) {
  const barW = Math.round(width * 0.72);
  const barH = 12;
  const barX = Math.round((width - barW) / 2);
  const barY = Math.round(height * 0.836);
  const r = barH / 2;

  // Recessed track
  ctx.fillStyle = trackColor || "rgba(74, 64, 53, 0.85)";
  ctx.beginPath();
  ctx.roundRect(barX, barY, barW, barH, r);
  ctx.fill();

  const fillW = Math.max(barH, Math.round(barW * clamp01(frac)));
  if (frac > 0.005) {
    const grad = ctx.createLinearGradient(barX, barY, barX + fillW, barY);
    grad.addColorStop(0, "#d4982c");
    grad.addColorStop(1, "#f1c258");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(barX, barY, fillW, barH, r);
    ctx.fill();
  }
}

/**
 * Fast parallel Node Skia compositor driven by 2 pre-rendered realistic 3D keyframes:
 * - out/frame_base.png: clean resting 3D puzzle board
 * - out/frame_reveal.png: lifted odd 3D object + golden halo + difference callout
 */
export function renderOdd3DFrame(ctx, t, timeline) {
  const width = ctx.canvas.width;
  const height = ctx.canvas.height;
  const duration = timeline.duration ?? 15.0;
  const revealStart = timeline.revealStart ?? duration - 3.0;
  const revealHoldEnd = timeline.revealHoldEnd ?? duration - 0.45;
  const fadeInDur = 0.42;
  const clamped = Math.max(0, Math.min(duration, t));

  if (!baseImg) {
    throw new Error(`Missing base 3D keyframe: ${basePath}`);
  }

  let revealAlpha = 0;
  if (!timeline.staticOnly && revealImg) {
    if (clamped >= revealStart && clamped < revealStart + fadeInDur) {
      revealAlpha = easeInOutCubic((clamped - revealStart) / fadeInDur);
    } else if (clamped >= revealStart + fadeInDur && clamped < revealHoldEnd) {
      revealAlpha = 1;
    } else if (clamped >= revealHoldEnd) {
      revealAlpha = 1 - easeInOutCubic((clamped - revealHoldEnd) / Math.max(0.05, duration - revealHoldEnd));
    }
  }

  // Base 3D frame
  ctx.globalAlpha = 1;
  ctx.drawImage(baseImg, 0, 0, width, height);

  // Smooth dissolve to revealed 3D frame + callout label
  if (revealAlpha > 0.002 && revealImg) {
    ctx.save();
    ctx.globalAlpha = revealAlpha;
    ctx.drawImage(revealImg, 0, 0, width, height);
    ctx.restore();
  }

  // Slim progress bar depleting cleanly during search phase
  let barFrac = 1;
  if (clamped <= revealStart) {
    barFrac = 1 - clamped / Math.max(0.01, revealStart);
  } else if (clamped < revealHoldEnd) {
    barFrac = 0;
  } else {
    barFrac = easeInOutCubic((clamped - revealHoldEnd) / Math.max(0.05, duration - revealHoldEnd));
  }
  drawProgressBar(ctx, barFrac, width, height, timeline.surfaceTrack);
}
