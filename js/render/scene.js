import { WIDTH, HEIGHT } from '../config/constants.js';
import { drawDeath } from './boss-cinematics.js';
import { phaseColor } from './boss-art.js';
import { SKINS } from '../game/arcade.js';
import { drawBoss } from './boss-art.js';
import { shade } from './layers.js';
import { chapterArt } from './art.js';
import { drawVisual, drawFire } from './visual-fx.js';
// Both renderers consume this scene. Depth is visual only; top faces share physics coordinates.
export function layerOffset(x, y, w, h, i, m, s) {
  if (s.layerParallax === false) return { x: 0, y: 0 };
  const gain =
    s.motion === false || m.enabled === false
      ? 0
      : ({ off: 0, low: 0.4, medium: 0.75, high: 1 }[s.depthIntensity] ?? 0.75);
  const cx = (x + w / 2 - 72) / 72,
    cy = (y + h / 2 - 128) / 128;
  // Two rear planes only. Keep the effect compact, horizontally biased and bounded.
  const step = Math.max(0, Math.min(2, i)),
    mx = Math.max(-1, Math.min(1, Number(m.x) || 0)),
    my = Math.max(-1, Math.min(1, Number(m.y) || 0));
  return {
    x: step * (cx * 0.82 + mx * gain * 0.42),
    y: step * (cy * 0.28 + my * gain * 0.32),
  };
}
// Keep the guide and both renderers on the same color and HP markings.
export function blockColor(b, p, ch = 0) {
  return b.type === 'X'
    ? '#69758d'
    : p.colors[(b.color + ch) % p.colors.length];
}
export function blockDetails(flat, b, c) {
  if (Number.isFinite(b.max) && b.hp % 1 === 0.5)
    flat(
      b.x + b.w * 0.45,
      b.y + 2,
      b.w * 0.1,
      b.h - 3,
      3,
      '#ffffff',
      null,
      0,
      0.65,
    );
  if (Number.isFinite(b.max) && b.max > 1) {
    for (let i = 0; i < b.max; i++)
      flat(
        b.x + 1 + i * 2,
        b.y + b.h - 2,
        1,
        1,
        3,
        i < b.hp ? '#ffffff' : c,
        null,
        0,
        i < b.hp ? 1 : 0.22,
      );
  }
}
export function scene(g, p, m, s, rect) {
  let ch = g.level?.ch || 0;
  const quality = s.quality,
    neon = p.crt < 0.1,
    accent = chapterArt(p, ch).accent;
  const flat = (x, y, w, h, z, c, k, angle = 0, alpha = 1) =>
    rect(x, y, w, h, z, c, k, angle, alpha);
  // Background planes are composed independently in both renderers.
  // Historic 1.9.5 playfield rail, completed with a visual-only bottom edge.
  // Shared scene geometry, behind gameplay and independent of the CSS shell.
  for (let i = 0; i < 3; i++) {
    const c = [p.scenery.wallDark, p.scenery.wallMid, p.scenery.accent][i];
    flat(-2 + i * 0.5, 0, 3, HEIGHT, -8 + i * 2.4, c);
    flat(WIDTH - 1 - i * 0.5, 0, 3, HEIGHT, -8 + i * 2.4, c);
    flat(-2, -2 + i * 0.5, 148, 3, -8 + i * 2.4, c);
    flat(-2, 255 - i * 0.5, 148, 3, -8 + i * 2.4, c);
  }
  const stack = (x, y, w, h, c, k, z = 0) => {
    for (let i = 2; i > 0; i--) {
      const shift = layerOffset(x, y, w, h, i, m, s);
      flat(
        x + shift.x,
        y + shift.y,
        w,
        h,
        z - i * 0.7,
        c,
        null,
        0,
        i === 1 ? 0.54 : 0.28,
      );
    }
    flat(x, y, w, h, z, c, k);
    if (neon && s.bloom && !['off', 'low'].includes(quality)) {
      flat(x + 1, y, w - 2, 1, z + 0.08, shade(c, 1.12));
      flat(x, y + 1, 1, Math.max(1, h - 2), z + 0.08, shade(c, 1.07));
    }
  };
  for (const b of g.blocks) {
    if (!b.alive) continue;
    const c = blockColor(b, p, ch);
    if (b.rebuild > 0 && quality !== 'off') {
      const t = 1 - b.rebuild / 0.65;
      flat(b.x - 3, b.y - 3, b.w + 6, b.h + 6, 3, c, 'rebuild', 0, 1 - t);
      const w = b.w * Math.max(0.08, t),
        h = b.h * Math.max(0.12, t);
      stack(b.x + (b.w - w) / 2, b.y + (b.h - h) / 2, w, h, c, b.type, 2);
      if (t < 0.65) continue;
    } else {
      stack(b.x, b.y, b.w, b.h, c, b.type, 2);
    }
    blockDetails(flat, b, c);
  }
  drawBoss(
    flat,
    stack,
    g.boss,
    p,
    accent,
    quality,
    s.motion !== false && m.enabled !== false,
  );
  if (g.bossDeath && g.boss)
    drawDeath(
      flat,
      g.boss,
      g.bossDeath,
      phaseColor(g.boss, p),
      quality,
      s.motion !== false && m.enabled !== false,
    );
  // Subtle bottom contrast shadow to improve paddle readability over bright atlas backgrounds.
  for (let i = 0; i < 18; i++) {
    const y = HEIGHT - (18 - i) * 2.4,
      alpha = 0.028 + i * 0.007;
    flat(0, y, WIDTH, 2.6, 1.6, '#050914', null, 0, Math.min(0.17, alpha));
  }
  const skin = SKINS.find((x) => x.id === s.skin),
    a = g.paddle,
    pc = g.effects.freeze
      ? '#81b9e8'
      : g.effects.invert
        ? '#ff625d'
        : g.jam > 0
          ? p.colors[0]
          : g.effects.fire
            ? p.colors[0]
            : g.effects.laser
              ? p.colors[2]
              : skin?.paddle || p.paddle;
  const recoil = quality === 'off' ? 0 : a.recoil || 0,
    py = a.y + recoil;
  const vw = a.visualW ?? a.w,
    anim = quality !== 'off' && Math.abs(vw - a.w) > 0.15;
  // Stepped round corners on every layer; physical collider is unchanged.
  const rounded = (x, y, w, h, c, z, details = false, alpha = 1) => {
    const corner = Math.min(2, w / 5),
      step = h / 5;
    for (let row = 0; row < 5; row++) {
      const inset =
        row === 0 || row === 4
          ? corner
          : row === 1 || row === 3
            ? corner * 0.5
            : 0;
      flat(
        x + inset,
        y + row * step,
        w - 2 * inset,
        step,
        z,
        shade(c, [1.17, 1.03, 1, 0.88, 0.66][row]),
        null,
        0,
        alpha,
      );
    }
    if (details && w > 10) {
      flat(x + 3, y + step * 2, w - 6, step * 2, z + 0.08, shade(c, 0.35));
      flat(x + 4, y + step * 2, 2, step, z + 0.12, '#ffffff');
      flat(x + w - 6, y + step * 2, 2, step, z + 0.12, '#ffffff');
      flat(x + w * 0.4, y + step * 3, w * 0.2, step, z + 0.12, c);
    }
  };
  if (g.ghostPose && (g.level?.ghost || s.showGhost)) {
    const {x,w}=g.ghostPose;
    rounded(x-w/2,a.y,w,a.h,'#ad80ff',1.9,false,0.25);
  }
  const paddleStack = (w, c, z = 2, details = true) => {
    for (let i = 2; i > 0; i--) {
      let shift = layerOffset(a.x - w / 2, py, w, a.h, i, m, s);
      rounded(
        a.x - w / 2 + shift.x,
        py + shift.y,
        w,
        a.h,
        c,
        z - i * 0.7,
        false,
        i === 1 ? 0.54 : 0.28,
      );
    }
    rounded(a.x - w / 2, py, w, a.h, c, z, details);
  };
  if (anim) {
    paddleStack(a.w, shade(pc, 0.55), 2, false);
    rounded(
      a.x - Math.min(vw, a.w) / 2,
      py,
      Math.min(vw, a.w),
      a.h,
      pc,
      3,
      true,
    );
    if (vw > a.w) {
      for (const sign of [-1, 1]) {
        const ghostW = (vw - a.w) / 2,
          ghostX = sign < 0 ? a.x - vw / 2 : a.x + a.w / 2;
        rounded(ghostX, py + 1, ghostW, 3, pc, 1, false, 0.3);
      }
    }
  } else paddleStack(a.w, pc);
  const deployment =
    quality === 'off'
      ? Number(!!g.effects.laser || !!g.cannon?.ammo)
      : a.cannons || 0;
  if (deployment > 0 && (g.effects.laser || !g.cannon?.ammo)) {
    for (const sign of [-1, 1]) {
      const x = a.x + sign * a.w * 0.3,
        y = a.y - 5 * deployment;
      flat(x - 2, y, 4, Math.max(1, 5 * deployment + 1), 4, shade(pc, 0.55));
      flat(x - 1, y, 2, Math.max(1, 5 * deployment), 5, '#c4d8e8');
      flat(x - 2, y, 4, 1, 6, pc);
      if (g.visual.laser.some((b) => Math.abs(b.x - x) < 3 && b.life > 0.055))
        flat(x - 1, y - 2, 2, 2, 7, '#fff3a0');
    }
  }
  if (g.cannon?.ammo) {
    const x = a.x,
      y = py - 6 * deployment;
    flat(x - 3, y, 6, Math.max(1, 6 * deployment), 5, pc);
    flat(x - 1, y, 2, Math.max(1, 6 * deployment), 6, '#fff3a0');
    flat(x - 3, y, 6, 1, 7, '#ffcc55');
  }
  for (const shot of g.cannonShots || []) {
    flat(
      shot.x - 0.65,
      shot.y,
      1.3,
      shot.tracer ? 4 : 2.6,
      10,
      shot.tracer ? '#ffcc55' : '#ffffff',
    );
  }
  if (Math.abs(recoil) > 0.12)
    flat(a.x - a.w / 2 + 2, a.y, a.w - 4, 1, 4, shade(pc, 0.85));
  if (g.effects.sticky)
    flat(a.x - a.w / 2 + 3, a.y - 1, a.w - 6, 1, 3, p.colors[2]);
  for (const b of g.balls) {
    let c = g.effects.fire
      ? p.colors[0]
      : g.effects.blast
        ? p.colors[1]
        : skin?.ball || p.ball;
    const diameter = (b.r * 5) / 2.3,
      scale = b.r / 2.3;
    if (g.effects.fire) drawFire(flat, b, g.time, quality, 'classic');
    else if (!b.stuck && quality !== 'off') {
      const boosted = (b.boost || 0) > 0 || (b.strike || 0) > 0,
        count = boosted ? 30 : 12,
        start = Math.max(0, b.trail.length - count);
      for (let i = start; i < b.trail.length; i += boosted ? 1 : 2) {
        const t = b.trail[i],
          f = (i - start + 1) / Math.max(1, b.trail.length - start),
          size = scale * (1.2 + 1.1 * f);
        flat(
          t.x - size / 2,
          t.y - size / 2,
          size,
          size,
          0,
          boosted ? p.colors[1] : c,
          'ballTrail',
          0,
          0.12 + 0.58 * f,
        );
      }
    }
    // One coherent transparent sprite; all pixels share the same projected plane.
    if ((b.strike || 0) > 0 || (b.boost || 0) > 0) {
      const pulse = Math.max(
          0.35,
          Math.min(1, (b.strike || 0) / 2.35 + (b.boost || 0) / 65),
        ),
        size = diameter * 1.4;
      flat(
        b.x - size / 2,
        b.y - size / 2,
        size,
        size,
        4.9,
        p.colors[1],
        'ballHalo',
        0,
        pulse,
      );
    }
    flat(
      b.x - diameter / 2,
      b.y - diameter / 2,
      diameter,
      diameter,
      5,
      c,
      'ballFace',
    );
  }
  for (const d of g.drops) {
    // One shared sprite, exact capsule including its internal icon.
    flat(d.x - 5, d.y - 4, 10, 8, 11, '#ffffff', 'power:' + d.type);
  }
  if (quality !== 'off')
    for (const a of g.particles) {
      const c = p.colors[(a.color + ch) % 6],
        size = Math.max(0.5, (a.size || 1) * Math.min(1, a.life * 5));
      flat(
        a.x,
        a.y,
        size,
        size,
        6 + a.z * 0.1,
        c,
        null,
        0,
        Math.min(1, a.life * 3),
      );
    }
  if (g.shield) {
    flat(0, HEIGHT - 3, WIDTH, 1, 2, p.colors[2]);
    for (let i = 0; i < 12; i++)
      flat(i * 12, 251, 6, 1, 2, shade(p.colors[2], 0.55));
  }
  if (g.level?.mutator === 'fog')
    for (let i = 0; i < 15; i++) flat(0, 27 + i * 4, WIDTH, 1, 6, p.far);
  drawVisual(flat, g.visual, p, shade, quality);
}
