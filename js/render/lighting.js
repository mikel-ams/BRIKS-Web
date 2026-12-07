import { activeTilt, projectField } from './foreground-tilt.js';
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export function lightProfile(p, g, s) {
  if (!s.lighting || s.quality === 'off' || g.state === 'menu' || !p.lighting)
    return null;
  return {
    ...p.lighting,
    color: g.effects.fire
      ? '#ffab58'
      : g.effects.blast
        ? '#ffd05e'
        : p.lighting.color,
    balls: g.balls.slice(0, s.quality === 'low' ? 2 : 5),
  };
}
export function gaussian(d) {
  return Math.exp(-4.5 * d * d);
}
export function illumination(l, x, y) {
  if (!l) return 0;
  let n = 0;
  for (const b of l.balls)
    n += gaussian(Math.hypot(x - b.x, y - b.y) / l.radius) * l.strength;
  return clamp(n, 0, 0.75);
}
export function rgb(c) {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
// Receivers remain aligned with logical collision surfaces, not light-sized tiles.
export function surfaceRects(g) {
  const a = g.paddle;
  return [
    [0, 0, 3, 256],
    [141, 0, 3, 256],
    [0, 0, 144, 3],
    [a.x - a.w / 2, a.y, a.w, a.h],
    ...g.blocks.filter((b) => b.alive).map((b) => [b.x, b.y, b.w, b.h]),
  ];
}
function surfacePath(ctx, g, tilt) {
  const a = g.paddle;
  const rects = surfaceRects(g);
  for (let i = 0; i < rects.length; i++) {
    const [x, y, w, h] = rects[i];
    if (!activeTilt(tilt)) {
      ctx.rect(x, y, w, h);
      continue;
    }
    const z = i < 3 ? -3.2 : 2;
    const corners = [
      [x, y],
      [x + w, y],
      [x + w, y + h],
      [x, y + h],
    ].map(([xx, yy]) => projectField(xx, yy, z, tilt));
    ctx.moveTo(corners[0].x, corners[0].y);
    for (const p of corners.slice(1)) ctx.lineTo(p.x, p.y);
    ctx.closePath();
  }
}
export function paintSurfaceMask(ctx, g, tilt) {
  ctx.clearRect(0, 0, 144, 256);
  ctx.fillStyle = '#ffffff';
  if (!activeTilt(tilt)) {
    for (const a of surfaceRects(g)) ctx.fillRect(...a);
    return;
  }
  ctx.beginPath();
  surfacePath(ctx, g, tilt);
  ctx.fill();
}
// Gaussian sampled in 16 stops, rasterized at display buffer resolution.
export function canvasLight(ctx, l, g, tilt) {
  if (!l || !ctx.createRadialGradient) return;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const [r, gg, b] = rgb(l.color);
  function paint(strength) {
    for (const source of l.balls) {
      const ball = activeTilt(tilt)
        ? projectField(source.x, source.y, 5, tilt)
        : source;
      const rad = l.radius * 1.5,
        grad = ctx.createRadialGradient(ball.x, ball.y, 0, ball.x, ball.y, rad);
      for (let i = 0; i <= 16; i++) {
        const t = i / 16;
        grad.addColorStop(
          t,
          `rgba(${r},${gg},${b},${i === 16 ? 0 : Math.min(0.65, gaussian(t * 1.5) * strength)})`,
        );
      }
      ctx.fillStyle = grad;
      ctx.fillRect(ball.x - rad, ball.y - rad, rad * 2, rad * 2);
    }
  }
  paint(l.halo);
  ctx.beginPath();
  surfacePath(ctx, g, tilt);
  ctx.clip();
  paint(l.strength * 0.68);
  ctx.restore();
}
