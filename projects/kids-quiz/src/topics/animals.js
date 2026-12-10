import poolData from "../../scenarios/animals_pool.json" with { type: "json" };
import { createSeededRng, orderForContrast, shuffleWithRng } from "./topicUtils.js";

export const ANIMAL_POOL = poolData.animals;
export const ANIMAL_BY_ID = Object.fromEntries(ANIMAL_POOL.map((a) => [a.id, a]));
export { createSeededRng };

export function getAnimalPoolForPreset(poolPreset = "all") {
  if (poolPreset === "wonder") {
    return ANIMAL_POOL.filter((a) => a.wonder);
  }
  if (["farm", "wild", "water", "critters"].includes(poolPreset)) {
    return ANIMAL_POOL.filter((a) => a.pool === poolPreset);
  }
  return ANIMAL_POOL;
}

/**
 * Selects N unique animals using deterministic Mulberry32 seed,
 * balancing habitats/groups and interleaving warm/cool accents.
 */
export function selectAnimals({
  pool = "all",
  count = 5,
  seed = null,
  animalIds = null,
} = {}) {
  const numericSeed =
    seed === null || seed === undefined
      ? Math.floor(Math.random() * 90000) + 10000
      : Number(seed);
  const rng = createSeededRng(numericSeed);

  let chosen;
  if (Array.isArray(animalIds) && animalIds.length > 0) {
    chosen = animalIds
      .map((id) => ANIMAL_BY_ID[id.trim().toLowerCase()])
      .filter(Boolean);
    if (chosen.length === 0) {
      throw new Error(`No valid animals matched: ${animalIds.join(", ")}`);
    }
  } else {
    const candidates = getAnimalPoolForPreset(pool);
    const safeCount = Math.max(1, Math.min(candidates.length, Number(count) || 5));
    const shuffled = shuffleWithRng(candidates, rng).slice(0, safeCount);
    chosen = orderForContrast(shuffled, (a) => `${a.group}:${a.pool}`);
  }

  const picks = chosen.map((a) => ({
    animalId: a.id,
    propId: a.id,
    pool: a.pool,
    wonder: Boolean(a.wonder),
    en: a.en,
    uz: a.uz,
    fill: a.fill,
    shade: a.shade,
    stroke: a.stroke,
    bgTint: a.bgTint,
    darkText: Boolean(a.darkText),
    group: a.group,
    soundEn: a.soundEn,
    soundUz: a.soundUz,
    speakSound: Boolean(a.speakSound),
    enLook: a.enLook,
    uzLook: a.uzLook,
    enQuestion: a.enQuestion,
    uzQuestion: a.uzQuestion,
    enFact: a.enFact,
    uzFact: a.uzFact,
  }));

  return { seed: numericSeed, pool, picks };
}
