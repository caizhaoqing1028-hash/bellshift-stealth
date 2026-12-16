// Seeded random numbers: every heist plays the same way from the same seed, so staged screenshots
// and the level checker see exactly what a player sees.

/** A mulberry32 generator: returns a function giving floats in [0, 1). */
export function createRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** An integer in [lo, hi] from a generator. */
export function rngInt(rng, lo, hi) {
  return lo + Math.floor(rng() * (hi - lo + 1));
}

/** One item of a list, picked by a generator. */
export function rngPick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}
