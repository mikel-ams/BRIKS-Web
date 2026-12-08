import { circleAABB, reflect } from './collisions.js';
import {
  assistLastBlocks,
  ASSIST_SECONDS,
  MIN_HORIZONTAL,
  minimumBounceAngle,
  assistRepeatedPath,
} from './endgame-assist.js';
import { bossTargets } from '../game/bosses.js';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export function updateBalls(game, dt, fx) {
  const p = game.paddle;
  for (const b of game.balls) {
    if (b.stuck) {
      b.trail.length = 0;
      fx.clearFire(b);
      b.strike = 0;
      continue;
    }
    const normalSpeed =
      game.speed * (game.effects.fast ? 1.3 : game.effects.slow ? 0.72 : 1);
    b.boost = Math.max(0, b.boost || 0);
    b.strike = Math.max(0, (b.strike || 0) - dt);
    let speed = Math.min(320, normalSpeed + b.boost);
    if (!Number.isFinite(b.vx) || !Number.isFinite(b.vy) || (!b.vx && !b.vy)) {
      b.vx = speed * MIN_HORIZONTAL;
      b.vy = -speed * Math.sqrt(1 - MIN_HORIZONTAL ** 2);
    }
    const mag = Math.hypot(b.vx, b.vy) || 1;
    b.vx *= speed / mag;
    b.vy *= speed / mag;
    if (Math.abs(b.vy) < speed * 0.17) {
      b.vy = (b.vy < 0 ? -1 : 1) * speed * 0.17;
      b.vx = (b.vx < 0 ? -1 : 1) * Math.sqrt(speed * speed - b.vy * b.vy);
    }
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.trail.push({ x: b.x, y: b.y });
    const trailLimit = b.boost > 0 || b.strike > 0 ? 30 : 12;
    if (b.trail.length > trailLimit)
      b.trail.splice(0, b.trail.length - trailLimit);
    if (b.x < b.r) {
      b.x = b.r;
      b.vx = Math.abs(b.vx);
      b.assistUsed = false;
      game.emit('surfaceBounce', 'wall');
    }
    if (b.x > game.w - b.r) {
      b.x = game.w - b.r;
      b.vx = -Math.abs(b.vx);
      b.assistUsed = false;
      game.emit('surfaceBounce', 'wall');
    }
    if (b.y < b.r) {
      b.y = b.r;
      b.vy = Math.abs(b.vy);
      b.assistUsed = false;
      game.emit('surfaceBounce', 'wall');
    }
    if (
      b.vy > 0 &&
      circleAABB(b, { x: p.x - p.w / 2, y: p.y, w: p.w, h: p.h })
    ) {
      b.bossTrap = null;
      game.returns++;
      game.combo = 0;
      const impulse = clamp((Math.abs(p.velocity) - 18) * 0.19, 0, 65);
      fx.kickPaddle(p, Math.min(1.6, 0.6 + speed / 240 + impulse / 65));
      const rawAngle = clamp(
        clamp((b.x - p.x) / (p.w / 2), -0.95, 0.95) * 1.15 +
          p.velocity * 0.00065,
        -1.24,
        1.24,
      );
      const angle = minimumBounceAngle(rawAngle, b.vx, b.x);
      b.boost = impulse;
      const outgoing = Math.min(320, normalSpeed + impulse);
      b.vx = Math.sin(angle) * outgoing;
      b.vy = -Math.cos(angle) * outgoing;
      b.y = p.y - b.r - 0.1;
      b.assistUsed = false;
      if (impulse >= 22 || Math.abs(p.velocity) >= 160) {
        b.strike = 2.35;
        if (!game.effects.sticky) game.emit('powerStrike');
      }
      // Track repeated returns in every phase, not only the last three bricks.
      const obstacles = game.blocks.filter(
        (r) => r.alive && !(r.rebuild > 0.25),
      );
      const targets = obstacles.filter((r) => r.type !== 'X');
      if (game.boss?.alive) {
        // Aim toward the boss body as a fallback; collision/damage rules remain authoritative.
        targets.push(game.boss);
      }
      const redirected = assistRepeatedPath(
        b,
        game.stallIdle,
        targets,
        obstacles,
      );
      if (
        !redirected &&
        game.endgameIdle >= ASSIST_SECONDS &&
        !game.boss?.alive
      )
        assistLastBlocks(b, targets, obstacles, MIN_HORIZONTAL);
      if (game.effects.sticky) {
        b.magnetRelease = {
          vx: b.vx,
          vy: b.vy,
          boost: b.boost,
          strike: b.strike,
          assistUsed: b.assistUsed,
        };
        b.anchorX = clamp(b.x - p.x, -p.w / 2, p.w / 2);
        b.stuck = true;
        b.trail.length = 0;
        fx.clearFire(b);
        b.boost = 0;
        b.strike = 0;
        game.move(p.x);
      }
      game.speed = Math.min(210, game.speed + 0.7);
      if (!b.stuck) game.emit('surfaceBounce', 'paddle');
      game.emit('bounce', b.stuck ? 'sticky' : null, { x: b.x, y: b.y });
      if (b.stuck) continue;
    }
    for (const r of game.blocks) {
      if (!r.alive || r.rebuild > 0.25) continue;
      let c = circleAABB(b, r);
      if (!c) continue;
      if (game.effects.fire) {
        game.emit('fireHit', null, { x: b.x, y: b.y });
        game.damage(r, false, false, (b.strike || 0) > 0 ? 'strike' : 'ball');
        b.boost *= 0.45;
        if ((b.strike || 0) > 0) b.strike = 0;
        continue;
      }
      if (reflect(b, c)) {
        b.bossTrap = null;
        game.emit('surfaceBounce', 'block');
        if ((b.strike || 0) > 0) game.strikeBlock(r, b.x);
        else game.damage(r);
        b.boost *= 0.45;
        b.assistUsed = false;
        if ((b.strike || 0) > 0) b.strike = 0;
      }
      break;
    }
    if (game.boss?.alive) {
      const boss = game.boss;
      // A trap is local to one ball and one continuous encounter with a physical defense.
      let left = boss.x,
        right = boss.x + boss.w,
        top = boss.y,
        bottom = boss.y + boss.h;
      for (const part of boss.parts) {
        left = Math.min(left, part.x);
        right = Math.max(right, part.x + part.w);
        top = Math.min(top, part.y);
        bottom = Math.max(bottom, part.y + part.h);
      }
      const margin = b.r + 5,
        near =
          boss.parts.length &&
          b.y >= top - margin &&
          b.y <= bottom + margin &&
          b.x >= left - margin &&
          b.x <= right + margin;
      if (!near) b.bossTrap = null;
      const trap = near
        ? (b.bossTrap ||= {
            hits: 0,
            part: false,
            last: -Infinity,
            escape: false,
          })
        : null;
      if (trap && !trap.escape && game.time - trap.last > 2.5) {
        trap.hits = 0;
        trap.part = false;
      }
      for (const target of bossTargets(boss)) {
        if (target !== boss && trap?.escape) continue;
        let c = circleAABB(b, target);
        if (c) {
          const impactX = b.x;
          if (reflect(b, c)) {
            game.emit('surfaceBounce', 'boss');
            const strike = (b.strike || 0) > 0;
            if (target === boss) {
              if (!trap?.escape) {
                game.bossHit(target, impactX, strike ? 2 : 1, c);
                if (game.bossDeath) return false;
                if (trap) {
                  trap.hits = trap.part ? trap.hits + 1 : 1;
                  trap.part = false;
                  trap.last = game.time;
                  if (trap.hits >= 3 && boss.parts.length) trap.escape = true;
                }
              }
            } else {
              if (trap) {
                trap.part = true;
                trap.last = game.time;
              }
              game.bossHit(target, impactX, strike ? 2 : 1, c);
            }
            b.boost *= 0.45;
            if (strike) b.strike = 0;
          }
          break;
        }
      }
    }
    if (b.boost < 0.5) b.boost = 0;
    if (game.effects.fire) fx.tickFire(b, dt);
    else fx.clearFire(b);
    if (b.y > game.h + b.r && game.shield) {
      game.shield = false;
      game.emit('guard');
      b.y = game.h - 5;
      b.vy = -Math.abs(b.vy);
      b.assistUsed = false;
      game.emit('surfaceBounce', 'shield');
    }
  }
  game.balls = game.balls.filter((b) => b.y < game.h + b.r);
  return true;
}
