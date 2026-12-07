import { keepAlive } from './compact.js';
// Cosmetic state only: never used by collision detection or scoring.
export function visualState() {
  return {
    pieces: [],
    rings: [],
    flashes: [],
    laser: [],
    pops: [],
    thunder: [],
    explosions: [],
    traces: [],
  };
}
export function pushImpact(v, b, broken) {
  v.flashes.push({ x: b.x, y: b.y, w: b.w, h: b.h, life: 0.11, max: 0.11 });
  if (!broken) return;
  v.rings.push({
    x: b.x + b.w / 2,
    y: b.y + b.h / 2,
    color: b.color,
    life: 0.22,
    max: 0.22,
  });
  for (let i = 0; i < 9; i++) {
    const size = 0.65 + random() * 1.5,
      life = 0.28 + random() * 0.26;
    v.pieces.push({
      x: b.x + random() * b.w,
      y: b.y + random() * b.h,
      w: size * (1 + random() * 0.5),
      h: size,
      vx: (random() - 0.5) * 65,
      vy: -10 - random() * 36,
      z: i % 4,
      life,
      max: life,
      color: b.color,
      mass: 0.7 + size * 0.9,
    });
  }
  if (v.pieces.length > 160) v.pieces.splice(0, v.pieces.length - 160);
}
export function tickVisual(v, dt) {
  for (const e of v.explosions) {
    for (const a of e.sparks) {
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      a.vx *= Math.exp(-dt * a.drag);
      a.vy = a.vy * Math.exp(-dt * a.drag) + a.gravity * dt;
      a.life -= dt;
    }
    keepAlive(e.sparks);
  }
  for (const a of v.pieces) {
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.vy += (85 + 35 * (a.mass || 1)) * dt;
  }
  for (const k of Object.keys(v)) {
    for (const a of v[k]) a.life -= dt;
    keepAlive(v[k]);
  }
}
// All effects are deterministic or cosmetic; they never consume the drop PRNG.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function kickPaddle(p, force = 1) {
  p.recoilV = Math.min(75, (p.recoilV || 0) + 35 * force);
}
export function animatePaddle(p, laser, dt) {
  p.recoilV =
    ((p.recoilV || 0) - (p.recoil || 0) * 270 * dt) * Math.exp(-dt * 14);
  p.recoil = clamp((p.recoil || 0) + p.recoilV * dt, -0.7, 2.5);
  if (Math.abs(p.recoil) < 0.015 && Math.abs(p.recoilV) < 0.15) {
    p.recoil = 0;
    p.recoilV = 0;
  }
  const k = 1 - Math.exp(-dt * 20);
  p.visualW += (p.w - p.visualW) * k;
  p.cannons += ((laser ? 1 : 0) - p.cannons) * (1 - Math.exp(-dt * 17));
  if (Math.abs(p.visualW - p.w) < 0.08) p.visualW = p.w;
  if (p.cannons < 0.015) p.cannons = 0;
  if (p.cannons > 0.985) p.cannons = 1;
}
// Dedicated cosmetic stream: does not consume the procedural drop RNG.
let visualSeed = 0x6c8e9cf5;
function random() {
  visualSeed ^= visualSeed << 13;
  visualSeed ^= visualSeed >>> 17;
  visualSeed ^= visualSeed << 5;
  return (visualSeed >>> 0) / 4294967296;
}
export function pushExplosion(v, x, y) {
  const sparks = [];
  for (let i = 0; i < 36; i++) {
    const angle = random() * Math.PI * 2,
      speed = 18 + random() ** 0.6 * 115,
      life = 0.16 + random() * 0.44;
    sparks.push({
      x: x + (random() - 0.5) * 4,
      y: y + (random() - 0.5) * 4,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 10,
      drag: 1 + random() * 4,
      gravity: 15 + random() * 70,
      life,
      max: life,
      size: 1 + Math.floor(random() * 3),
      tone: Math.floor(random() * 3),
    });
  }
  v.explosions.push({ x, y, life: 0.6, max: 0.6, sparks });
  if (v.explosions.length > 10) v.explosions.shift();
}
export function pushBossDestruction(v, b) {
  const ringColors = [b.id % 6, (b.id + 1) % 6, (b.id + 2) % 6];
  for (let i = 0; i < ringColors.length; i++)
    v.rings.push({
      x: b.x + b.w / 2,
      y: b.y + b.h / 2,
      color: ringColors[i],
      life: 0.32 + i * 0.06,
      max: 0.38 + i * 0.06,
    });
  for (let y = 0; y < 3; y++)
    for (let x = 0; x < 5; x++) {
      v.pieces.push({
        x: b.x + 3 + (x * (b.w - 6)) / 4,
        y: b.y + 2 + (y * (b.h + 10)) / 3,
        w: Math.max(2, b.w / 6),
        h: 2 + ((x + y) % 2),
        vx: (x - 2) * 18,
        vy: -38 - y * 10,
        z: 4 + y,
        life: 0.42 + 0.04 * (x + y),
        max: 0.62,
        color: (b.id + x + y) % 6,
      });
    }
  if (v.pieces.length > 160) v.pieces.splice(0, v.pieces.length - 160);
}
export function makeThunder(x, y, seed = 1) {
  const points = [[clamp(x + Math.sin(seed) * 4, 1, 143), 0]];
  const count = Math.max(2, Math.ceil(y / 7));
  for (let i = 1; i < count; i++) {
    const t = i / count;
    points.push([
      clamp(
        x +
          Math.sin(seed * 2.3 + i * 4.17) * 5 * Math.sin(Math.PI * t) +
          Math.cos(i * 1.7 + seed) * 2,
        1,
        143,
      ),
      y * t,
    ]);
  }
  points.push([x, y]);
  const branches = [];
  for (let i = 1; i < points.length - 1; i += 3) {
    const [px, py] = points[i],
      dir = (i + seed) % 2 ? 1 : -1;
    const endY = Math.min(y, py + 9 + (i % 3) * 3);
    branches.push([
      [px, py],
      [clamp(px + dir * 5, 1, 143), Math.min(endY, py + 4)],
      [clamp(px + dir * 10, 1, 143), endY],
    ]);
  }
  return { x, y, points, branches, life: 0.52, max: 0.52 };
}
// Pixel-stepped polyline with connected joints; no new geometry or textures per frame.
function pixelLine(rect, points, z, c, size = 1, alpha = 1) {
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i - 1],
      [a, b] = points[i];
    const n = Math.max(
      1,
      Math.ceil(Math.max(Math.abs(a - x), Math.abs(b - y)) / size),
    );
    for (let j = 0; j <= n; j++)
      rect(
        Math.round(x + ((a - x) * j) / n) - Math.floor(size / 2),
        Math.round(y + ((b - y) * j) / n) - Math.floor(size / 2),
        size,
        size,
        z,
        c,
        null,
        0,
        alpha,
      );
  }
}
export function clearFire(b) {
  if (b.embers) b.embers.length = 0;
  b.emberClock = 0;
}
export function tickFire(b, dt) {
  if (b.stuck) {
    clearFire(b);
    return;
  }
  const list = b.embers ?? (b.embers = []);
  for (const a of list) {
    a.vx += a.drift * dt;
    a.vy += a.gravity * dt;
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.life -= dt;
  }
  keepAlive(list);
  b.emberClock = (b.emberClock || 0) + dt * 55;
  const mag = Math.hypot(b.vx, b.vy) || 1,
    dx = b.vx / mag,
    dy = b.vy / mag;
  while (b.emberClock >= 1) {
    b.emberClock--;
    const scale = (b.r || 2.3) / 2.3,
      side = (random() - 0.5) * 5 * scale,
      back = 10 + random() * 28,
      spread = (random() - 0.5) * 85,
      life = 0.12 + random() * 0.38;
    b.embers.push({
      x: b.x - dx * 2 * scale - dy * side,
      y: b.y - dy * 2 * scale + dx * side,
      vx: -dx * back - dy * spread,
      vy: -dy * back + dx * spread,
      drift: (random() - 0.5) * 140,
      gravity: 10 + random() * 55,
      life,
      max: life,
      size: 1 + Math.floor(random() * 3),
    });
  }
  if (b.embers.length > 52) b.embers.splice(0, b.embers.length - 52);
}
export function drawFire(rect, b, time, quality, trail) {
  if (b.stuck || quality === 'off' || trail === 'off') return;
  const list = b.embers || [];
  for (let i = 0; i < list.length; i += quality === 'low' ? 2 : 1) {
    const a = list[i],
      f = a.life / a.max;
    if (trail === 'short' && f < 0.48) continue;
    const size = Math.max(0.45, (Math.ceil(a.size * f) * (b.r || 2.3)) / 2.3);
    const color =
      f > 0.78
        ? '#fff1a0'
        : f > 0.53
          ? '#ffbd42'
          : f > 0.28
            ? '#ff703b'
            : '#a83c24';
    rect(
      a.x - size / 2,
      a.y - size / 2,
      size,
      size,
      5,
      color,
      null,
      0,
      Math.min(1, f * 1.6),
    );
    if (f > 0.55 && size > 1) {
      const s = (b.r || 2.3) / 2.3;
      rect(
        a.x - s / 2,
        a.y - s / 2,
        s,
        s,
        6,
        '#ffffff',
        null,
        0,
        Math.min(1, f),
      );
    }
  }
}
export function drawVisual(rect, v, p, shade, quality) {
  if (!v) return;
  const color = (i) => p.colors[(i || 0) % p.colors.length];
  for (const a of v.flashes) {
    rect(a.x, a.y, a.w, 1, 8, '#ffffff', null, 0, a.life / a.max);
    if (a.life > 0.06) rect(a.x, a.y + a.h - 1, a.w, 1, 8, '#ffffff');
  }
  for (const a of v.thunder || []) {
    const f = a.life / a.max,
      c = p.colors[2];
    if (quality !== 'off') {
      pixelLine(rect, a.points, 8, c, 3, f);
      for (const branch of a.branches) {
        pixelLine(rect, branch, 8, c, 2, f);
        pixelLine(rect, branch, 9, '#ffffff', 1, f);
      }
    }
    pixelLine(rect, a.points, 9, '#ffffff', 1, f);
  }
  for (const a of v.traces || []) {
    rect(
      a.x - 0.45,
      a.y,
      0.9,
      a.h,
      9,
      '#ffcc55',
      null,
      0,
      (a.life / a.max) * 0.8,
    );
    if (quality !== 'off')
      rect(
        a.x - 1.1,
        a.y,
        2.2,
        a.h,
        8,
        '#ff914d',
        null,
        0,
        (a.life / a.max) * 0.28,
      );
  }
  for (const a of v.laser) {
    rect(a.x, a.y, 1, a.h, 8, p.colors[2], null, 0, a.life / 0.12);
    if (quality !== 'off')
      rect(
        a.x - 1,
        a.y,
        1,
        a.h,
        7,
        p.colors[2],
        null,
        0,
        (0.35 * a.life) / 0.12,
      );
  }
  if (quality === 'off') return;
  for (const a of v.pieces) {
    const f = a.life / a.max;
    rect(
      a.x,
      a.y,
      Math.max(0.6, a.w * f),
      Math.max(0.6, a.h),
      7 + a.z * 0.25,
      color(a.color),
      null,
      0,
      f,
    );
  }
  for (const a of v.rings) {
    let t = 1 - a.life / a.max,
      r = 3 + t * 9,
      c = color(a.color);
    for (let i = 0; i < 8; i++) {
      let q = (i * Math.PI) / 4;
      rect(
        a.x + Math.cos(q) * r,
        a.y + Math.sin(q) * r,
        1,
        1,
        9,
        c,
        null,
        0,
        a.life / a.max,
      );
    }
  }
  for (const a of v.explosions || []) {
    const t = 1 - a.life / a.max;
    for (let i = 0; i < a.sparks.length; i += quality === 'low' ? 3 : 1) {
      const b = a.sparks[i],
        f = clamp(b.life / b.max, 0, 1),
        size = Math.max(1, Math.ceil(b.size * f));
      const hot =
        b.tone === 0 ? '#fff0a0' : b.tone === 1 ? '#ffb449' : '#ff703b';
      rect(b.x, b.y, size, size, 8, hot, null, 0, f);
      if (quality === 'high' && f > 0.5)
        rect(
          b.x - b.vx * 0.012,
          b.y - b.vy * 0.012,
          1,
          1,
          7,
          hot,
          null,
          0,
          f * 0.5,
        );
    }
    if (t < 0.18) {
      let size = 3 + 5 * t;
      rect(a.x - size / 2, a.y - size / 2, size, size, 9, '#ffecae');
    }
  }
}
