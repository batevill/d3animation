import poolData from "../../scenarios/colors_pool.json" with { type: "json" };
import { createSeededRng, orderForContrast, shuffleWithRng } from "./topicUtils.js";

export const COLOR_POOL = poolData.colors;
export const COLOR_BY_ID = Object.fromEntries(COLOR_POOL.map((c) => [c.id, c]));
export { createSeededRng };

export function getPoolForPreset(poolPreset = "core") {
  if (poolPreset === "primary") {
    return COLOR_POOL.filter((c) => c.primary || c.id === "green");
  }
  if (poolPreset === "full") {
    return COLOR_POOL;
  }
  return COLOR_POOL.filter((c) => c.tier === "core");
}

/**
 * Selects N unique main colors + one concrete vector prop per color using seed.
 * Also supports explicit comma-separated colorIds override.
 */
export function selectColors({
  pool = "core",
  count = 4,
  seed = null,
  colorIds = null,
  fixedObjects = false,
} = {}) {
  const numericSeed = seed === null || seed === undefined ? Math.floor(Math.random() * 90000) + 10000 : Number(seed);
  const rng = createSeededRng(numericSeed);

  let chosen;
  if (Array.isArray(colorIds) && colorIds.length > 0) {
    chosen = colorIds.map((id) => COLOR_BY_ID[id.trim().toLowerCase()]).filter(Boolean);
    if (chosen.length === 0) {
      throw new Error(`No valid colors matched: ${colorIds.join(", ")}`);
    }
  } else {
    const numCount = Number(count) || 4;
    const candidates = pool === "primary" && numCount <= 3
      ? COLOR_POOL.filter((c) => c.primary)
      : (pool === "core" && numCount > 8 ? COLOR_POOL : getPoolForPreset(pool));
    const safeCount = Math.max(1, Math.min(candidates.length, numCount));
    const cool = shuffleWithRng(candidates.filter((c) => c.group !== "warm"), rng);
    const warm = shuffleWithRng(candidates.filter((c) => c.group === "warm"), rng);
    if (safeCount >= 3 && cool.length > 0 && warm.length > 0 && pool !== "primary") {
      const targetCool = Math.min(cool.length, Math.max(1, Math.floor(safeCount / 2)));
      const targetWarm = Math.min(warm.length, safeCount - targetCool);
      const picked = [...cool.slice(0, targetCool), ...warm.slice(0, targetWarm)];
      if (picked.length < safeCount) {
        const rest = shuffleWithRng([...cool.slice(targetCool), ...warm.slice(targetWarm)], rng);
        picked.push(...rest.slice(0, safeCount - picked.length));
      }
      chosen = orderForContrast(shuffleWithRng(picked, rng));
    } else {
      const shuffled = shuffleWithRng(candidates, rng).slice(0, safeCount);
      chosen = orderForContrast(shuffled);
    }
  }

  const picks = chosen.map((color) => {
    const objIdx = fixedObjects ? 0 : Math.floor(rng() * color.objects.length);
    const obj = color.objects[objIdx] || color.objects[0];
    return {
      colorId: color.id,
      en: color.en,
      uz: color.uz,
      fill: color.fill,
      shade: color.shade,
      stroke: color.stroke,
      bgTint: color.bgTint,
      group: color.group,
      propId: obj.id,
      enName: obj.enName,
      uzName: obj.uzName,
      enLook: obj.enLook,
      enQuestion: obj.enQuestion,
      uzLook: obj.uzLook,
      uzQuestion: obj.uzQuestion,
    };
  });

  return { seed: numericSeed, pool, picks };
}
