/**
 * Shared deterministic PRNG, Fisher-Yates shuffle, and contrast-aware ordering
 * used by Kids Quiz topic selectors (colors, animals, ...).
 */

export function createSeededRng(seed) {
  let a = (Number(seed) >>> 0) || 1;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffleWithRng(arr, rng) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Interleave items so consecutive quiz cards differ by group/palette whenever possible.
 */
export function orderForContrast(items, keyFn = (item) => item.group) {
  if (items.length <= 2) return [...items];
  const remaining = [...items];
  const ordered = [remaining.shift()];
  while (remaining.length > 0) {
    const prevKey = keyFn(ordered[ordered.length - 1]);
    const diffIdx = remaining.findIndex((c) => keyFn(c) !== prevKey);
    const pickIdx = diffIdx >= 0 ? diffIdx : 0;
    ordered.push(remaining.splice(pickIdx, 1)[0]);
  }
  return ordered;
}
