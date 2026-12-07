import {
  paintBossShot,
  paintBossBody,
  paintBossOutline,
} from './boss-sprites.js';
import { paintPower } from './power-art.js';
import { shade } from './layers.js';
export const BALL_MASK = ['01110', '11111', '11111', '11111', '01110'];
export const HALO_MASK = [
  '0011100',
  '0100010',
  '1000001',
  '1000001',
  '1000001',
  '0100010',
  '0011100',
];
export const transparentSprite = (k) =>
  (typeof k === 'string' &&
    (k.startsWith('power:') ||
      k.startsWith('bossShot:') ||
      k.startsWith('bossGlow:') ||
      k.startsWith('bossBody:') ||
      k.startsWith('bossOutline:'))) ||
  ['ballFace', 'ballTrail', 'ballHalo', 'itemShell'].includes(k);
export function sprite(color, kind = 'N') {
  const c = document.createElement('canvas');
  if (kind.startsWith('bossShot:') || kind.startsWith('bossGlow:'))
    return paintBossShot(c, kind);
  if (kind.startsWith('bossOutline:')) return paintBossOutline(c, color, kind);
  if (kind.startsWith('bossBody:')) return paintBossBody(c, color, kind);
  if (kind.startsWith('power:')) {
    c.width = 20;
    c.height = 16;
    const ctx = c.getContext('2d');
    ctx.scale(2, 2);
    paintPower(ctx, kind.slice(6));
    return c;
  }
  if (transparentSprite(kind)) {
    const halo = kind === 'ballHalo',
      item = kind === 'itemShell';
    c.width = item ? 10 : halo ? 7 : 5;
    c.height = item ? 8 : halo ? 7 : 5;
    const x = c.getContext('2d');
    const draw = (rows, colors) =>
      rows.forEach((row, j) =>
        [...row].forEach((v, i) => {
          if (v === '1') {
            x.fillStyle = colors[j] || color;
            x.fillRect(i, j, 1, 1);
          }
        }),
      );
    if (halo) draw(HALO_MASK, []);
    else if (item) {
      // Compact capsule with brighter ends and a darker central window.
      x.clearRect(0, 0, c.width, c.height);
      x.fillStyle = shade(color, 1.18);
      x.fillRect(1, 0, 8, 1);
      x.fillStyle = color;
      x.fillRect(0, 1, 10, 6);
      x.fillStyle = shade(color, 0.82);
      x.fillRect(1, 7, 8, 1);
      x.fillStyle = shade(color, 1.12);
      x.fillRect(0, 2, 2, 4);
      x.fillRect(8, 2, 2, 4);
      x.fillStyle = '#101726';
      x.fillRect(2, 2, 6, 4);
      x.fillStyle = '#ffffff';
      x.globalAlpha = 0.62;
      x.fillRect(2, 1, 5, 1);
      x.globalAlpha = 0.32;
      x.fillRect(1, 1, 1, 5);
      x.fillStyle = '#000000';
      x.globalAlpha = 0.22;
      x.fillRect(8, 1, 1, 5);
      x.globalAlpha = 1;
      x.fillStyle = '#ffffff';
      x.fillRect(0, 1, 1, 1);
      x.fillRect(9, 1, 1, 1);
    } else if (kind === 'ballTrail') draw(BALL_MASK, []);
    else {
      draw(BALL_MASK, [
        shade(color, 0.96),
        shade(color, 1.12),
        color,
        shade(color, 0.85),
        shade(color, 0.7),
      ]);
      x.fillStyle = '#ffffff';
      x.fillRect(1, 1, 1, 1);
      x.fillStyle = shade(color, 1.15);
      x.fillRect(2, 0, 1, 1);
    }
    return c;
  }
  if (kind === 'rebuild') {
    c.width = 32;
    c.height = 20;
    const ctx = c.getContext('2d');
    ctx.filter = 'blur(2px)';
    ctx.fillStyle = color;
    ctx.fillRect(5, 5, 22, 10);
    return c;
  }
  c.width = 16;
  c.height = 8;
  const x = c.getContext('2d');
  const r = (a, b, w, h, col) => {
    x.fillStyle = col;
    x.fillRect(a, b, w, h);
  };
  r(0, 0, 16, 8, color);
  r(0, 0, 16, 1, '#ffffff99');
  r(0, 1, 1, 6, '#ffffff44');
  r(0, 7, 16, 1, '#0009');
  r(15, 1, 1, 6, '#0007');
  r(2, 2, 12, 4, '#0002');
  r(2, 1, 5, 1, '#ffffff55');
  const mark = (rows, ox = 5, oy = 2, col = '#ffffffdd') =>
    rows.forEach((row, j) =>
      [...row].forEach((v, i) => {
        if (v === '1') r(ox + i, oy + j, 1, 1, col);
      }),
    );
  switch (kind) {
    case 'R':
      mark(['111111', '100001', '111111']);
      break;
    case 'H':
      mark(['110011', '111111', '110011']);
      break;
    case 'X':
      r(2, 2, 12, 4, '#161a2b');
      mark(['101101', '010010', '101101']);
      break;
    case 'E':
      mark(['001100', '111111', '011110', '100001']);
      break;
    case 'P':
      mark(['011110', '001100', '011110', '001100']);
      break;
    case 'G':
      mark(['011110', '100010', '010001', '011110']);
      break;
    case 'M':
      mark(['101101', '011110', '101101']);
      break;
    case 'PAD':
      r(2, 3, 12, 3, '#111827');
      r(3, 3, 2, 2, '#fff');
      r(11, 3, 2, 2, '#fff');
      r(6, 4, 4, 1, color);
      break;
    case 'BALL':
      r(2, 2, 10, 4, '#ffffff88');
      r(2, 1, 5, 2, '#fff');
      break;
  }
  return c;
}
