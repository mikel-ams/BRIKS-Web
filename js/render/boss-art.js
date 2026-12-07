import { shotSpec } from '../game/boss-shots.js';
import { shade } from './layers.js';
import { weakRange } from '../game/bosses.js';
import { BOSS_PHASE_FX_SECONDS } from '../config/constants.js';
// Pixel silhouettes, telegraphs and projectiles are shared by Canvas and WebGL.
export const PHASE_FX_SECONDS = BOSS_PHASE_FX_SECONDS;
export function phaseBlend(b) {
  return b.phase === 1
    ? 1
    : Math.max(0, Math.min(1, b.phaseTime / PHASE_FX_SECONDS));
}
// Quantized blend avoids generating a new material for every frame.
export function phaseColor(b, p) {
  const t = Math.round(phaseBlend(b) * 8) / 8,
    a = p.colors[(b.id + b.phase - 2 + 6) % 6],
    z = p.colors[(b.id + b.phase - 1) % 6];
  const f = t * t * (3 - 2 * t);
  return (
    '#' +
    [1, 3, 5]
      .map((i) =>
        Math.round(
          parseInt(a.slice(i, i + 2), 16) * (1 - f) +
            parseInt(z.slice(i, i + 2), 16) * f,
        )
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}
export function drawBoss(rect, stack, b, p, accent, quality, motion = true) {
  if (!b?.alive) return;
  const c = phaseColor(b, p),
    dark = shade(c, 0.32),
    muted = shade(c, 0.55),
    light = shade(c, 1.08),
    ink = '#101321';
  let { x, y, w, h } = b;
  const r = (x, y, w, h, c, z = 6) => rect(x, y, w, h, z, c);
  const offset =
    motion && quality !== 'off'
      ? ((b.hitFlash || 0) / 0.14) * Math.sin((b.hitFlash || 0) * 95) * 1.25
      : 0;
  const protectedBody = !b.open;
  const glow =
    b.mode === 'armor' ? '#ffcc55' : b.mode === 'ghost' ? '#59e4d3' : '#69dfff';
  if (protectedBody) {
    const pulse = 0.66 + (b.guardFlash || 0) * 2;
    rect(
      x - 1.5,
      y - 1.5,
      w + 3,
      h + 3,
      3.9,
      glow,
      `bossOutline:${b.id}`,
      0,
      pulse,
    );
  }
  rect(
    x + offset,
    y,
    w,
    h,
    4,
    c,
    `bossBody:${b.id}:${b.phase}`,
    0,
    b.mode === 'ghost' && !b.open ? 0.35 : 1,
  );
  if (b.hitFlash > 0)
    rect(
      x + offset,
      y,
      w,
      h,
      4.1,
      '#ffffff',
      `bossOutline:${b.id}`,
      0,
      b.hitFlash * 2,
    );
  r(x + offset + w / 2 - 5, y + h - 2, 10, 1, b.open ? light : muted, 7);
  if (b.mode === 'core') {
    const [a, z] = weakRange(b);
    r(a + offset, y + 2, z - a, h - 4, ink, 6);
    r(a + offset + 2, y + 4, z - a - 4, h - 8, accent, 7);
    r(x + offset + w / 2 - 2, y + 6, 4, 4, light, 8);
    r(x + offset + 2, y + 1, Math.max(1, a - x - 2), 1, '#69dfff', 7);
    r(z + offset, y + 1, Math.max(1, x + w - z - 2), 1, '#69dfff', 7);
  }
  for (const a of b.parts) {
    const col =
      a.kind === 'clone'
        ? shade(c, 0.45)
        : a.kind === 'cell'
          ? p.colors[2]
          : a.kind === 'armor'
            ? muted
            : accent;
    if (a.kind !== 'clone')
      rect(
        a.x - 0.5,
        a.y - 0.5,
        a.w + 1,
        a.h + 1,
        3.8,
        a.kind === 'armor' ? '#ffcc55' : '#69dfff',
        null,
        0,
        0.36,
      );
    stack(a.x, a.y, a.w, a.h, col, a.kind === 'clone' ? 'H' : null, 4);
    if (a.kind === 'clone') {
      r(a.x + 6, a.y + 5, 4, 2, ink);
      r(a.x + a.w - 10, a.y + 5, 4, 2, ink);
    } else if (Number.isFinite(a.hp)) {
      for (let i = 0; i < a.hp; i++)
        r(a.x + 2 + i * 3, a.y + 1, 2, 2, light, 7);
    } else r(a.x + 1, a.y + 1, Math.max(1, a.w - 2), 1, muted, 7);
  }
  const t = phaseBlend(b);
  if (t < 1 && quality !== 'off') {
    const radius = 4 + t * 12,
      cy = y + h / 2,
      cx = x + w / 2;
    for (let i = 0; i < 12; i++) {
      let a = (i * Math.PI) / 6 + t * 0.8;
      let px = cx + Math.cos(a) * (w / 2 + radius),
        py = cy + Math.sin(a) * (h / 2 + radius);
      if (px >= 1 && px <= 141)
        r(px, py, 2, 2, shade(c, 0.35 + 0.65 * (1 - t)), 5);
    } // charge band moves upward, without white flash or collision geometry
    r(x + 2, y + h - 2 - (h - 4) * t, w - 4, 1, shade(c, 0.8), 8);
  }
  if (b.warning) {
    const a = shotSpec(b.warning.type, b.warning.enhanced);
    for (const x of b.warning.lanes) {
      for (let y = b.y + b.h + 12; y < 225; y += 12)
        r(x, y, 1, 3, shade(a.color, 0.68), 1);
      r(x - 4, 223, 9, 1, a.color, 7);
      r(x - 2, 225, 5, 1, a.color, 7);
    }
  }
  for (const s of b.shots) {
    const a = shotSpec(s.type, s.enhanced),
      size = a.enhanced ? 15 : 11,
      cy = s.y + s.h / 2;
    // Transparent radial texture, no extra canvas or opaque quad; cosmetic only.
    rect(
      s.x - size / 2,
      cy - size / 2,
      size,
      size,
      6,
      a.color,
      'bossGlow:' + a.key,
      0,
      0.875,
    );
    if (quality !== 'off')
      for (let i = 1; i <= (a.enhanced ? 4 : 2); i++)
        rect(
          s.x - 0.6,
          s.y - i * 1.6,
          1.2,
          1.2,
          6.2,
          a.color,
          null,
          0,
          i === 1 ? 0.75 : 0.25,
        );
    rect(s.x - s.w / 2, s.y, s.w, s.h, 7, a.color, 'bossShot:' + a.key);
  }
}
