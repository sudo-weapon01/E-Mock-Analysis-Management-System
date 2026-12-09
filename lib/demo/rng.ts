/**
 * Deterministic pseudo-random generator.
 *
 * The demo dataset must look the same on every request (otherwise charts jump
 * between renders), so we seed a small LCG instead of using Math.random().
 */
export function createRng(seed = 20261209) {
  let state = seed >>> 0;
  return function next() {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0xffffffff;
  };
}

/** Box–Muller normal sample, clamped to a sensible range. */
export function normal(rng: () => number, mean: number, sd: number) {
  const u = Math.max(rng(), 1e-9);
  const v = Math.max(rng(), 1e-9);
  const z = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  return mean + z * sd;
}

export function pick<T>(rng: () => number, items: readonly T[]): T {
  return items[Math.floor(rng() * items.length) % items.length];
}
