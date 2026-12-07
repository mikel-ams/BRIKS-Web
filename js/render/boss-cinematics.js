// Simulation clock drives a finite, non-interactive destruction sequence.
import { BOSS_DEATH_SECONDS } from '../config/constants.js';
export const DEATH_SECONDS = [...BOSS_DEATH_SECONDS];
export function drawDeath(rect, b, d, color, quality, motion = true) {
  const t = Math.min(1, d.elapsed / d.duration),
    cx = b.x + b.w / 2,
    cy = b.y + b.h / 2,
    id = b.id;
  const r = (x, y, w, h, c, k, angle = 0, a = 1) =>
    rect(x, y, w, h, 9, c, k, angle, a);
  const body = (dx, dy, alpha = 1) =>
    r(b.x + dx, b.y + dy, b.w, b.h, color, `bossBody:${id}:3`, 0, alpha);
  if (!motion) {
    body(0, 0, 1 - t);
    return;
  }
  if (t < 0.32) body(Math.sin(t * 65) * 1.2, 0, 1 - t * 0.8);
  // Specific silhouettes and effects are tied to the defeated boss, not to gameplay collisions.
  if (id === 0 && t < 0.65) {
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6,
        rad = 1 + t * 9;
      r(
        cx + Math.cos(a) * (b.w / 2 + rad),
        cy + Math.sin(a) * (b.h / 2 + rad),
        2,
        2,
        '#69dfff',
        null,
        0,
        1 - t / 0.65,
      );
    }
  }
  if (id === 1 || id === 3) {
    const count = id === 1 ? 4 : 3;
    for (let j = 0; j < count; j++) {
      const u = Math.max(0, t - (id === 3 ? j * 0.1 : 0));
      if (u > 0.8) continue;
      const ww = b.w / count - 1,
        x = b.x + (j * b.w) / count + (j - (count - 1) / 2) * u * 7;
      r(x, b.y + u * u * 26, ww, b.h, '#263247', null, 0, 1 - u / 0.8);
      r(x + 1, b.y + u * u * 26, ww - 2, 2, color, null, 0, 1 - u / 0.8);
    }
  }
  if (id === 4 || id === 9) {
    for (let j = 0; j < 3; j++) {
      const a = (j * Math.PI * 2) / 3 + t * 6;
      const radius = (b.w * 0.55 + 10) * (1 - t) + t * 5;
      r(
        cx + Math.cos(a) * radius,
        cy + Math.sin(a) * radius * 0.6,
        4,
        3,
        color,
        null,
        0,
        1 - t,
      );
    }
  }
  if (id === 8) {
    for (const side of [-1, 1]) {
      const u = Math.min(1, t * 2);
      r(
        cx + side * (b.w * 0.38 + u * 9),
        cy + 12 + u * 7,
        5,
        5,
        '#79edac',
        null,
        0,
        1 - u,
      );
    }
  }
  const n = quality === 'off' ? 10 : 28;
  for (let i = 0; i < n; i++) {
    const delay = id === 8 ? (i % 5) * 0.09 : id === 5 ? (i % 3) * 0.12 : 0,
      u = Math.max(0, (t - delay) / (1 - delay));
    if (u <= 0) continue;
    const a = i * 2.399 + id * 0.5,
      spread = (8 + (i % 7) * 2) * u,
      dx = Math.cos(a) * spread * (id === 4 ? 2 : 1),
      dy = Math.sin(a) * spread + (id === 1 || id === 3 ? u * u * 30 : 0);
    const x = cx + ((((i % 7) - 3) * b.w) / 8) * (1 - u) + dx,
      y = cy + (Math.floor(i / 7) - 1.5) * 4 + dy;
    r(
      x,
      y,
      id === 7 ? 7 + (i % 4) : id === 1 || id === 3 ? 5 + (i % 4) : 2 + (i % 3),
      id === 7 ? 1 : 2 + (i % 3),
      i % 4 === 0 ? '#fff3cd' : color,
      null,
      0,
      (1 - u) * (id === 6 ? 0.65 : 1),
    );
  }
  if ([0, 2, 4, 8, 9].includes(id))
    for (let j = 0; j < (id === 9 ? 3 : 2); j++) {
      const u = t - j * 0.18;
      if (u < 0 || u > 0.75) continue;
      const rad = 4 + u * 43;
      for (let i = 0; i < 20; i++) {
        const a = (i * Math.PI) / 10;
        r(
          cx + Math.cos(a) * rad,
          cy + Math.sin(a) * rad,
          1.5,
          1.5,
          j === 0 ? color : '#fff0c6',
          null,
          0,
          1 - u / 0.75,
        );
      }
    }
  if (id === 5 && t < 0.65) {
    body(-14 * t, -6 * t, (1 - t / 0.65) * 0.35);
    body(14 * t, 6 * t, (1 - t / 0.65) * 0.35);
  }
  if (id === 6 && t < 0.8) body(0, -12 * t, (1 - t / 0.8) * 0.38);
  if (id === 7 && t < 0.65)
    for (let i = 0; i < 5; i++)
      r(
        b.x + Math.sin(i * 8 + t * 23) * 8,
        b.y + i * 3,
        b.w,
        1,
        color,
        null,
        0,
        0.65 * (1 - t / 0.65),
      );
  if ([2, 8, 9].includes(id) && t < 0.8) {
    const size = 8 + Math.sin(t * Math.PI) * 22;
    r(
      cx - size / 2,
      cy - size / 2,
      size,
      size,
      color,
      'bossGlow:A2',
      0,
      0.7 * (1 - t),
    );
  }
}
