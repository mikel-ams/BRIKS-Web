import { rng } from './level-gen.js';
export function mutator(seed, d) {
  const r = rng(seed ^ 0x913c)();
  return r < 0.13 * d
    ? 'fast'
    : r < 0.26 * d
      ? 'moving'
      : r < 0.37 * d
        ? 'fog'
        : 'none';
}
