// Seeded random numbers for DUEL SENJA — one tiny generator, deterministic
// replays: the same seed always deals the same leaves, crowd jumps and AI
// dice, so a screenshot staged from a seed renders identically every run.

/** mulberry32: a small fast seeded PRNG (state is one uint32). */
export function makeSeededRandom(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A random source with helpers, built on one seeded stream. */
export function makeRandom(seed) {
  const next = makeSeededRandom(seed);
  return {
    /** Float in [0, 1). */
    next,
    /** Float in [min, max). */
    range(min, max) {
      return min + next() * (max - min);
    },
    /** Integer in [min, max] inclusive. */
    int(min, max) {
      return min + Math.floor(next() * (max - min + 1));
    },
    /** True with probability p (0..1). */
    chance(p) {
      return next() < p;
    },
    /** One element of an array. */
    pick(list) {
      return list[Math.floor(next() * list.length)];
    },
  };
}
