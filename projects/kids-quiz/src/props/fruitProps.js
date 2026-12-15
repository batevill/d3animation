/**
 * Unified 32-fruit deterministic Canvas 2D painter registry.
 * Supports:
 *   - "silhouette": mystery dark slate shadow with gentle aura pulse
 *   - "revealed": full vivid animated fruit (with radial pop reveal when progress < 1)
 */
import { clamp01 } from "../../../../shared/canvasHelpers.js";
import { ORCHARD_FRUITS } from "./fruits/orchardFruits.js";
import { BERRIES_FRUITS } from "./fruits/berriesFruits.js";
import { CITRUS_MELONS_FRUITS } from "./fruits/citrusAndMelonsFruits.js";
import { TROPICAL_FRUITS } from "./fruits/tropicalFruits.js";

const FRUIT_PAINTERS = {
  ...ORCHARD_FRUITS,
  ...BERRIES_FRUITS,
  ...CITRUS_MELONS_FRUITS,
  ...TROPICAL_FRUITS,
};

export function hasFruitProp(fruitId) {
  return Boolean(FRUIT_PAINTERS[fruitId]);
}

export function listFruitPropIds() {
  return Object.keys(FRUIT_PAINTERS);
}

/**
 * Draws any of the 32 curated fruits deterministically inside [-160..160, -160..160].
 */
export function drawFruitProp(ctx, fruitId, spec, mode = "revealed", progress = 1, t = 0) {
  const painter = FRUIT_PAINTERS[fruitId] || FRUIT_PAINTERS.apple;
  const blink = (t % 2.4) > 2.24;
  const state = { t, blink, progress, spec };

  // Soft storybook ground shadow
  ctx.save();
  ctx.fillStyle = "rgba(15, 23, 42, 0.12)";
  ctx.beginPath();
  ctx.ellipse(0, 134, 74, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (mode === "silhouette") {
    const pulse = 0.5 + 0.5 * Math.sin(t * 4);
    ctx.save();
    ctx.fillStyle = `rgba(99, 102, 241, ${0.08 + pulse * 0.06})`;
    ctx.beginPath();
    ctx.arc(0, 0, 146, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    painter(ctx, true, state);
    return;
  }

  const p = clamp01(progress);
  if (p >= 0.995) {
    painter(ctx, false, state);
    return;
  }

  painter(ctx, true, state);
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(4, p * 230), 0, Math.PI * 2);
  ctx.clip();
  painter(ctx, false, state);
  ctx.restore();
}
