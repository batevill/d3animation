import poolData from "../../scenarios/fruits_pool.json" with { type: "json" };
import { createSeededRng, orderForContrast, shuffleWithRng } from "./topicUtils.js";

export const FRUIT_POOL = poolData.fruits;
export const FRUIT_BY_ID = Object.fromEntries(FRUIT_POOL.map((f) => [f.id, f]));
export const FRUIT_PRESETS = ["orchard", "berries", "citrus", "tropical"];
export { createSeededRng };

/**
 * Filters fruit pool items by preset (`all`, `classic`, `orchard`, `berries`, `citrus`, `tropical`).
 */
export function getFruitPoolForPreset(poolPreset = "all") {
  if (poolPreset === "classic") {
    return FRUIT_POOL.filter((f) => f.classic);
  }
  if (FRUIT_PRESETS.includes(poolPreset)) {
    return FRUIT_POOL.filter((f) => f.pool === poolPreset);
  }
  return FRUIT_POOL;
}

/**
 * Selects N unique fruits using deterministic Mulberry32 seed,
 * interleaving groups, pools, and counting targets so consecutive cards stay varied.
 */
export function selectFruits({
  pool = "all",
  count = 4,
  seed = null,
  fruitIds = null,
} = {}) {
  const numericSeed =
    seed === null || seed === undefined
      ? Math.floor(Math.random() * 90000) + 10000
      : Number(seed);
  const rng = createSeededRng(numericSeed);

  let chosen;
  if (Array.isArray(fruitIds) && fruitIds.length > 0) {
    chosen = fruitIds
      .map((id) => FRUIT_BY_ID[id.trim().toLowerCase()])
      .filter(Boolean);
    if (chosen.length === 0) {
      throw new Error(`No valid fruits matched: ${fruitIds.join(", ")}`);
    }
  } else {
    const candidates = getFruitPoolForPreset(pool);
    const safeCount = Math.max(1, Math.min(candidates.length, Number(count) || 4));
    const shuffled = shuffleWithRng(candidates, rng).slice(0, safeCount);
    chosen = orderForContrast(shuffled, (f) => `${f.group}:${f.count}`);
  }

  const picks = chosen.map((f) => ({
    fruitId: f.id,
    propId: f.id,
    pool: f.pool,
    classic: Boolean(f.classic),
    count: Number(f.count) || 3,
    en: f.en,
    pluralEn: f.pluralEn || `${f.en}s`,
    uz: f.uz,
    fill: f.fill,
    shade: f.shade,
    stroke: f.stroke,
    bgTint: f.bgTint,
    darkText: Boolean(f.darkText),
    group: f.group,
    enLook: f.enLook,
    uzLook: f.uzLook,
    enQuestion: f.enQuestion,
    uzQuestion: f.uzQuestion,
    enFact: f.enFact,
    uzFact: f.uzFact,
  }));

  return { seed: numericSeed, pool, picks };
}
