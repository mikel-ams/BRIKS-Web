import { t } from '../i18n/t.js';
import { rng } from './level-gen.js';
export const PATTERNS = [
  t('s0006'),
  'Diamante',
  'Olas',
  'Ajedrez',
  t('s0007'),
  'Anillos',
  'Zigzag',
  'Columnas',
  'Espiral',
  'Islas',
  t('s0008'),
  'Circuitos',
];
export function patternMap(seed, difficulty, index) {
  const random = rng(seed),
    d = Math.max(0.12, Math.min(0.96, difficulty)),
    rows = 5 + Math.floor(d * 5),
    mid = (rows - 1) / 2;
  const kind = index ?? Math.floor(random() * PATTERNS.length),
    phase = random() * Math.PI * 2;
  let cells = Array.from({ length: rows }, () =>
    Array.from({ length: 9 }, () => random() < 0.56),
  );
  if (kind === 10)
    for (let step = 0; step < 2; step++)
      cells = cells.map((row, y) =>
        row.map((v, x) => {
          let n = 0;
          for (let dy = -1; dy <= 1; dy++)
            for (let dx = -1; dx <= 1; dx++)
              if (dx || dy) n += cells[y + dy]?.[x + dx] ? 1 : 0;
          return n >= 4 || (v && n === 3);
        }),
      );
  let map = Array.from({ length: rows }, (_, y) =>
    Array.from({ length: 9 }, (_, x) => {
      const dx = Math.abs(x - 4),
        dy = Math.abs(y - mid),
        r = Math.max(dx, dy),
        a = Math.atan2(y - mid, x - 4),
        wave = Math.sin(x * 0.8 + phase) * 1.4;
      const filled = [
        () =>
          (Math.imul(seed ^ ((4 - dx) * 37 + y * 137), 0x45d9f3b) >>> 0) % 100 <
          70,
        () => dx + dy < 4.7,
        () => Math.abs(y - mid - wave) < 1.7,
        () => (x + y) % 2 === 0,
        () => dx <= y + 1,
        () => Math.abs(r - 3) < 0.75 || r < 1.2,
        () =>
          Math.abs(
            y - ((x % 6 < 3 ? x % 6 : 6 - (x % 6)) + Math.floor(mid / 2)),
          ) < 1.5,
        () => x % 3 !== 1 && y % 4 !== 3,
        () => Math.abs(Math.sin(a * 1.6 + r * 1.35 + phase)) > 0.48,
        () =>
          ((x < 3 || x > 5) && (y < 2 || y > rows - 3)) || (dx <= 1 && dy <= 1),
        () => cells[y][x],
        () => x % 4 === 0 || y % 3 === 0 || (x + y) % 5 === 0,
      ][kind]();
      const q = random();
      return !filled || x === 4
        ? '.'
        : q < 0.035 * d
          ? 'X'
          : q < 0.15 * d
            ? 'H'
            : q < 0.34 * d
              ? 'R'
              : q < 0.45 * d
                ? 'M'
                : q < 0.54 * d
                  ? 'G'
                  : q < 0.66 * d
                    ? 'E'
                    : q < 0.66 * d + 0.075
                      ? 'P'
                      : 'N';
    }).join(''),
  );
  // Keep an open center, no solid bottom obstacles, and at least one support drop.
  map[rows - 1] = map[rows - 1].replaceAll('X', 'N');
  let count = map.join('').replace(/[.X]/g, '').length;
  if (count < 12) map[rows - 1] = 'NNNP.NNNN';
  if (!map.some((r) => r.includes('P'))) {
    let y = map.length - 1;
    while (y >= 0 && !/[NRHEMG]/.test(map[y])) y--;
    if (y >= 0) map[y] = map[y].replace(/[NRHEMG]/, 'P');
  }
  return { map, pattern: kind };
}
