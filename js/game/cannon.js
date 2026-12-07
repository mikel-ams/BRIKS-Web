import { lowestTarget } from '../engine/targets.js';
// A salvo is finite, automatic and pauses with active gameplay. A tracer is every third shot.
export function armCannon(g) {
  const random = g.dropRandom || Math.random;
  g.cannon = {
    ammo: 15 + Math.floor(Math.min(0.999999, Math.max(0, random())) * 16),
    fired: 0,
    clock: 0.14,
  };
}
export function tickCannon(g, dt) {
  const c = g.cannon;
  if (c?.ammo) {
    c.clock -= dt;
    if (c.clock <= 0) {
      c.clock += 0.17;
      c.ammo--;
      c.fired++;
      const tracer = c.fired % 3 === 0;
      const x = g.paddle.x,
        y = g.paddle.y - 6;
      g.cannonShots.push({ x, y, tracer });
      g.emit('cannonShot', null, { x, y });
      if (tracer) g.emit('tracerShot', null, { x, y });
    }
  }
  for (const s of g.cannonShots) {
    const prev = s.y;
    s.y -= 240 * dt;
    // Sweep the segment so thin or fast-moving targets cannot be skipped.
    const hit = lowestTarget(g.blocks, g.boss, s.x, s.y, prev, true);
    const end = hit
      ? Math.max(s.y, Math.min(prev, hit.y + hit.h))
      : Math.max(0, s.y);
    if (s.tracer && prev > end) {
      g.visual.traces.push({
        x: s.x,
        y: end,
        h: prev - end,
        life: 0.32,
        max: 0.32,
      });
      if (g.visual.traces.length > 180)
        g.visual.traces.splice(0, g.visual.traces.length - 180);
    }
    if (hit) {
      s.dead = true;
      g.emit('cannonHit');
      if (hit === g.boss || hit.kind) {
        g.bossHit(hit, s.x);
        if (g.bossDeath) break;
        continue;
      }
      if (hit.type === 'X') {
        g.emit('guard');
        continue;
      }
      if (s.tracer) {
        const destroyed = g.damage(hit, false, true, 'cannon');
        if (destroyed) {
          const life = 0.56;
          for (const sign of [-1, 1])
            g.visual.pieces.push({
              x: hit.x + (sign > 0 ? hit.w / 2 : 0),
              y: hit.y,
              w: hit.w / 2,
              h: hit.h,
              vx: sign * 32,
              vy: -24,
              z: 3,
              life,
              max: life,
              color: hit.color,
              mass: 2,
            });
          if (g.visual.pieces.length > 160)
            g.visual.pieces.splice(0, g.visual.pieces.length - 160);
          g.emit('tracerBreak', null, { x: s.x, y: hit.y });
        }
      } else {
        g.damage(hit, false, false, 'cannon', 0.5);
      }
    }
  }
  g.cannonShots = g.cannonShots.filter((s) => !s.dead && s.y > 0);
}
