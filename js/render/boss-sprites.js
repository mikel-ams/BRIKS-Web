import { shotSpec } from '../game/boss-shots.js';
import { shade } from './layers.js';
// All images are transparent, cached by spritefactory. The body stays inside the physical AABB.
export function paintBossShot(c, kind) {
  const [what, key] = kind.split(':');
  const a = shotSpec(key[0], key.endsWith('2'));
  if (what === 'bossGlow') {
    c.width = c.height = 48;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(24, 24, 0, 24, 24, 24);
    g.addColorStop(0, a.color + (a.enhanced ? 'c0' : '90'));
    g.addColorStop(0.35, a.color + (a.enhanced ? '70' : '44'));
    g.addColorStop(0.75, a.color + '16');
    g.addColorStop(1, a.color + '00');
    x.fillStyle = g;
    x.fillRect(0, 0, 48, 48);
    return c;
  }
  c.width = a.mask[0].length;
  c.height = a.mask.length;
  const x = c.getContext('2d');
  const palette = a.enhanced
    ? {
        ...a.colors,
        r: a.bright,
        o: a.hot,
        w: '#ffffff',
        m: a.colors.o,
        d: a.colors.r,
      }
    : a.colors;
  // Nose of missile and needle points down along the direction of travel.
  const rows = ['A', 'B'].includes(a.id) ? [...a.mask].reverse() : a.mask;
  rows.forEach((row, y) =>
    [...row].forEach((v, i) => {
      if (palette[v]) {
        x.fillStyle = palette[v];
        x.fillRect(i, y, 1, 1);
      }
    }),
  );
  return c;
}
export function paintBossBody(c, color, kind) {
  const [, id, phase] = kind
    .split(':')
    .map((s, i) => (i === 0 ? s : Number(s)));
  c.width = 48;
  c.height = 20;
  const x = c.getContext('2d');
  const dark = shade(color, 0.32),
    mid = shade(color, 0.65),
    light = shade(color, 1.32),
    ink = '#111827';
  const r = (a, b, w, h, col) => {
    x.fillStyle = col;
    x.fillRect(a, b, w, h);
  };
  // Stepped chamfers, different shoulder widths and panel layouts. Small transparent corners only.
  const corner = [3, 2, 4, 1, 4, 4, 3, 2, 2, 3][id];
  for (let y = 0; y < 20; y++) {
    const inset =
      y === 0 || y === 19
        ? corner
        : y === 1 || y === 18
          ? Math.max(1, corner - 2)
          : 0;
    r(
      inset,
      y,
      48 - 2 * inset,
      1,
      y === 0 ? light : y >= 17 ? dark : y === 1 ? light : color,
    );
  }
  r(2, 3, 44, 13, ink);
  r(3, 3, 1, 13, mid);
  r(44, 3, 1, 13, dark);
  r(5, 17, 38, 1, mid);
  const panel = (a, b, w, h) => {
    r(a, b, w, h, dark);
    r(a + 1, b + 1, w - 2, h - 2, mid);
    r(a + 1, b + 1, w - 2, 1, light);
    r(a + 1, b + h - 2, w - 2, 1, color);
  };
  const core = (cx, cy, w, h) => {
    r(cx - w / 2 + 2, cy - h / 2, w - 4, h, dark);
    r(cx - w / 2, cy - h / 2 + 2, w, h - 4, mid);
    r(cx - w / 2 + 2, cy - h / 2 + 2, w - 4, h - 4, color);
    r(cx - 2, cy - 2, 4, 4, light);
    r(cx - 1, cy - 1, 2, 2, '#fff4e1');
  };
  const vents = (a, b, n) => {
    for (let j = 0; j < n; j++) {
      r(a + j * 3, b, 2, 7, mid);
      r(a + j * 3, b, 2, 1, light);
    }
  };
  switch (id) {
    case 0:
      panel(5, 5, 15, 10);
      panel(28, 5, 15, 10);
      core(24, 10, 12, 12);
      for (const a of [7, 36]) r(a, 8, 5, 2, light);
      break;
    case 1:
      for (let j = 0; j < 4; j++) {
        panel(5 + j * 10, 4, 9, 12);
        r(7 + j * 10, 7, 2, 6, color);
      }
      break;
    case 2:
      vents(5, 6, 4);
      vents(33, 6, 4);
      core(24, 10, 16, 14);
      break;
    case 3:
      for (let j = 0; j < 3; j++) {
        panel(5 + j * 13, 4, 12, 12);
        for (const a of [7, 14]) r(a + j * 13, 7, 1, 2, light);
      }
      break;
    case 4:
      panel(5, 6, 10, 9);
      panel(33, 6, 10, 9);
      core(24, 10, 18, 14);
      r(8, 9, 5, 2, light);
      r(35, 9, 5, 2, light);
      break;
    case 5:
      for (let j = 0; j < 5; j++) {
        r(5 + j, 5 + j, 13 - j * 2, 1, mid);
        r(30 + j, 5 + j, 13 - j * 2, 1, mid);
      }
      r(10, 9, 10, 2, light);
      r(28, 9, 10, 2, light);
      core(24, 12, 10, 8);
      break;
    case 6:
      for (let j = 0; j < 3; j++) {
        r(5, 5 + j * 4, 38, 1, mid);
        r(12 + j * 9, 5, 1, 10, color);
      }
      core(24, 10, 12, 12);
      break;
    case 7:
      for (let j = 0; j < 5; j++) {
        panel(5 + j * 8, 4 + (j % 2) * 3, 7, 9);
        r(6 + j * 8, 6 + (j % 2) * 3, 3, 1, light);
      }
      break;
    case 8:
      for (const a of [5, 33]) {
        panel(a, 4, 10, 12);
        for (let j = 0; j < 3; j++) r(a + 2, 7 + j * 2, 6, 1, '#79edac');
      }
      core(24, 10, 16, 14);
      break;
    default:
      panel(5, 4, 13, 12);
      panel(30, 4, 13, 12);
      for (const a of [8, 33]) {
        r(a, 7, 7, 2, light);
        r(a, 11, 7, 2, color);
      }
      core(24, 10, 16, 16);
  }
  for (const a of [3, 44]) for (const b of [3, 15]) r(a, b, 1, 1, light);
  if (phase >= 2) {
    r(8, 2, 2, 4, ink);
    r(10, 5, 3, 1, ink);
    r(36, 15, 2, 3, ink);
    r(34, 14, 3, 1, ink);
  }
  if (phase >= 3) {
    r(16, 1, 2, 3, ink);
    r(18, 3, 2, 3, dark);
    r(39, 11, 3, 1, ink);
    r(41, 12, 1, 5, ink);
    r(6, 17, 6, 1, '#ffad70');
    r(35, 17, 6, 1, '#ffad70');
  }
  return c;
}

export function paintBossOutline(c, color, kind) {
  c.width = 48;
  c.height = 20;
  const ctx = c.getContext('2d'),
    id = Number(kind.split(':')[1]),
    corner = [3, 2, 4, 1, 4, 4, 3, 2, 2, 3][id];
  ctx.fillStyle = color;
  for (let y = 0; y < 20; y++) {
    const inset =
      y === 0 || y === 19
        ? corner
        : y === 1 || y === 18
          ? Math.max(1, corner - 2)
          : 0;
    if (y < 2 || y > 17) ctx.fillRect(inset, y, 48 - 2 * inset, 1);
    else {
      ctx.fillRect(inset, y, 2, 1);
      ctx.fillRect(46 - inset, y, 2, 1);
    }
  }
  return c;
}
