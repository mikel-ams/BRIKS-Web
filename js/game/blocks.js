import { WIDTH } from '../engine/entities.js';
export const TYPES = {
  N: { hp: 1 },
  R: { hp: 2 },
  H: { hp: 4 },
  X: { hp: Infinity },
  E: { hp: 1 },
  M: { hp: 1 },
  G: { hp: 2 },
  P: { hp: 1 },
};
export function blocksFrom(map, w = WIDTH) {
  let out = [];
  let id = 0;
  const cols = map[0].length,
    bw = (w - 12) / cols;
  map.forEach((row, r) =>
    [...row].forEach((type, c) => {
      if (!TYPES[type]) return;
      const x = 6 + c * bw + 1;
      out.push({
        id: id++,
        type,
        hp: TYPES[type].hp,
        max: TYPES[type].hp,
        x,
        baseX: x,
        y: 38 + r * 9,
        w: bw - 2,
        h: 7,
        color: (r + c) % 6,
        alive: true,
        phase: c * 0.6 + r,
        regen: 0,
      });
    }),
  );
  return out;
}
