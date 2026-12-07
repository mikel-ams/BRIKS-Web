import { keepAlive } from './compact.js';
export function burst(p, x, y, color, n = 12) {
  for (let i = 0; i < n; i++) {
    let a = Math.random() * Math.PI * 2,
      s = 10 + Math.random() * 48,
      size = 0.55 + Math.random() * 1.25,
      mass = 0.55 + size * 1.05 + Math.random() * 0.35;
    p.push({
      x,
      y,
      z: size > 0.95 ? 2 : 1,
      vx: Math.cos(a) * s * (0.8 + Math.random() * 0.4),
      vy: Math.sin(a) * s * (0.8 + Math.random() * 0.55),
      life: 0.24 + Math.random() * 0.34,
      max: 0.6,
      color,
      size,
      mass,
    });
  }
  if (p.length > 350) p.splice(0, p.length - 350);
}
export function tick(p, dt) {
  for (let a of p) {
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.vy += (42 + 28 * (a.mass || 1)) * dt;
    a.life -= dt;
  }
  return keepAlive(p);
}
