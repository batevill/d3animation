/**
 * Unified 34-animal deterministic Canvas 2D painter registry.
 * Supports:
 *   - "silhouette": mystery dark slate shadow with gentle breathing/motion
 *   - "revealed": full vivid animated animal (with radial pop reveal when progress < 1)
 */
import { clamp01 } from "../../../../shared/canvasHelpers.js";
import { PETS_AND_FARM } from "./animals/petsAndFarm.js";
import { WILD_SAFARI } from "./animals/wildSafari.js";
import { WATER_AND_CRITTERS } from "./animals/waterAndCritters.js";

const ANIMAL_PAINTERS = {
  ...PETS_AND_FARM,
  ...WILD_SAFARI,
  ...WATER_AND_CRITTERS,
};

export function hasAnimalProp(animalId) {
  return Boolean(ANIMAL_PAINTERS[animalId]);
}

export function listAnimalPropIds() {
  return Object.keys(ANIMAL_PAINTERS);
}

/**
 * Draws any of the 34 animals deterministically inside [-160..160, -160..160].
 */
export function drawAnimalProp(ctx, animalId, spec, mode = "revealed", progress = 1, t = 0) {
  const painter = ANIMAL_PAINTERS[animalId] || ANIMAL_PAINTERS.cat;
  const blink = (t % 2.4) > 2.24;
  const state = { t, blink, progress, spec };

  // Soft storybook ground shadow
  ctx.save();
  ctx.fillStyle = "rgba(15, 23, 42, 0.12)";
  ctx.beginPath();
  ctx.ellipse(0, 136, 78, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (mode === "silhouette") {
    // Soft mystery aura behind silhouette so dark shape pops cleanly on white spotlight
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

  // Radial color burst transition from silhouette -> full color
  painter(ctx, true, state);
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(4, p * 230), 0, Math.PI * 2);
  ctx.clip();
  painter(ctx, false, state);
  ctx.restore();
}
