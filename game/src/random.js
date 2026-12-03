// A small seeded random source: the same seed always deals the same grids,
// which is what makes the staged screenshot scenes reproducible.

export function makeRandom(seed) {
  let state = (seed >>> 0) || 1;
  const next = () => {
    // xorshift32: tiny, fast and good enough for dealing letter tiles.
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 4294967296;
  };
  return {
    next,
    /** Integer in [0, bound). */
    int(bound) {
      return Math.floor(next() * bound);
    },
    /** One element of a non-empty array. */
    pick(items) {
      return items[Math.floor(next() * items.length)];
    },
    /** True with the given probability (0..1). */
    chance(probability) {
      return next() < probability;
    },
  };
}
