import { blocksFrom } from '../game/blocks.js';
import { circleAABB, reflect } from '../engine/collisions.js';
import { rng } from './level-gen.js';
import { WIDTH } from '../engine/entities.js';
// Bounded physical probes, not a proof of completion. Same circle/AABB and 120 Hz as the game.
export function probe(map, seed = 0, d = 0.4) {
  const blocks = blocksFrom(map),
    total = blocks.filter((b) => b.type !== 'X').length,
    random = rng(seed ^ 0xc0ffee),
    hit = new Set(),
    broken = new Set();
  const moving = blocks.filter((b) => b.type === 'M');
  const top = Math.min(...blocks.map((b) => b.y)),
    bottom = Math.max(...blocks.map((b) => b.y + b.h));
  let steps = 0,
    returns = 0;
  const speed = 100 + d * 55,
    dt = 1 / 120;
  for (let trial = 0; trial < 5; trial++) {
    let angle = (random() - 0.5) * 1.8,
      b = {
        x: 16 + random() * 112,
        y: 228,
        r: 2.3,
        vx: Math.sin(angle) * speed,
        vy: -Math.cos(angle) * speed,
      };
    for (let j = 0; j < 1800; j++) {
      steps++;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.x < b.r) {
        b.x = b.r;
        b.vx = Math.abs(b.vx);
      }
      if (b.x > WIDTH - b.r) {
        b.x = WIDTH - b.r;
        b.vx = -Math.abs(b.vx);
      }
      if (b.y < b.r) {
        b.y = b.r;
        b.vy = Math.abs(b.vy);
      }
      if (b.vy > 0 && b.y + b.r >= 233) {
        b.y = 233 - b.r - 0.1;
        let alive = blocks.filter((r) => r.alive && r.type !== 'X');
        if (!alive.length) break;
        let target = alive[Math.floor(random() * alive.length)];
        angle = Math.max(
          -1.12,
          Math.min(
            1.12,
            Math.atan2(target.x + target.w / 2 - b.x, b.y - target.y) +
              (random() - 0.5) * 0.32,
          ),
        );
        b.vx = Math.sin(angle) * speed;
        b.vy = -Math.cos(angle) * speed;
        returns++;
      }
      // Outside the vertical block envelope no contact is possible. Moving
      // blocks still advance exactly as before, including during empty flights.
      const dy = b.y < top ? b.y - top : b.y > bottom ? b.y - bottom : 0;
      if (dy * dy >= b.r * b.r) {
        for (const r of moving)
          if (r.alive) r.x = r.baseX + Math.sin(steps * dt * 1.6 + r.phase) * 3;
        continue;
      }
      for (const r of blocks) {
        if (!r.alive) continue;
        if (r.type === 'M')
          r.x = r.baseX + Math.sin(steps * dt * 1.6 + r.phase) * 3;
        const c = circleAABB(b, r);
        if (!c) continue;
        if (reflect(b, c) && r.type !== 'X') {
          hit.add(r.id);
          if (--r.hp <= 0) {
            r.alive = false;
            broken.add(r.id);
          }
        }
        break;
      }
      if (broken.size === total) break;
    }
    if (broken.size === total) break;
  }
  return {
    total,
    hit: hit.size,
    broken: broken.size,
    coverage: hit.size / Math.max(1, total),
    steps,
    returns,
    complete: broken.size === total,
  };
}
