import {
  bossHitCore,
  spawnDropCore,
  bossDropCore,
  strikeNeighborCore,
  strikeBlockCore,
  damageCore,
  applyPenaltyCore,
  completeCore,
} from './rules.js';
import { DEFAULT_POLICY, normalizePolicy, finishGame } from './policy.js';
import { updateBalls } from './ball.js';
import { syncBallSizeCore, powerCore } from './effects.js';
import { DEATH_SECONDS } from '../render/boss-cinematics.js';
import {
  initMarathon,
  tickMarathon,
  marathonBalance,
  marathonLevel,
} from '../game/marathon.js';
import { rng } from '../ai/level-gen.js';
import { WIDTH, HEIGHT, ball, paddle } from './entities.js';
import { lowestTarget } from './targets.js';
import { blocksFrom } from '../game/blocks.js';
import { penaltyBonus, awardBonus } from '../game/scoring.js';
import { applyBossShot } from '../game/boss-shots.js';

import {
  createBoss,
  updateBoss,
  bossTargets,
  hitTarget,
  clearThreats,
} from '../game/bosses.js';
import { PowerDeck } from '../game/powerups.js';
import { tickCannon } from '../game/cannon.js';

import {
  INITIAL_LIVES,
  LEVEL_SPEED_BASE,
  LEVEL_SPEED_DIFFICULTY,
  FAST_MUTATOR_SPEED_BONUS,
  POWER_DROP,
} from '../config/constants.js';
import { burst, tick } from '../render/particles.js';
import {
  visualState,
  tickVisual,
  animatePaddle,
  kickPaddle,
  tickFire,
  clearFire,
} from '../render/visual-fx.js';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export class Game {
  constructor(emit = () => {}) {
    this.w = WIDTH;
    this.h = HEIGHT;
    this.emit = emit;
    this.score = 0;
    this.lives = INITIAL_LIVES;
    this.paddle = paddle();
    this.balls = [];
    this.blocks = [];
    this.particles = [];
    this.visual = visualState();
    this.drops = [];
    this.effects = {};
    this.boss = null;
    this.jam = 0;
    this.state = 'menu';
    this.stallIdle = 0;
    this.time = 0;
    this.endgameIdle = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.lost = 0;
    this.hits = 0;
    this.returns = 0;
    this.shake = 0;
    this.laserClock = 0;
    this.cannon = null;
    this.cannonShots = [];
    this.shield = false;
    this.levelStart = null;
    this.level = null;
    this.policy = DEFAULT_POLICY;
  }
  load(level, reset = false, policy = DEFAULT_POLICY) {
    this.policy = normalizePolicy(policy);
    if (reset) {
      this.score = 0;
      this.lives = INITIAL_LIVES;
    }
    this.levelStart = { score: this.score, lives: this.lives };
    this.level = level;
    this.ghostPose = null;
    this.powerCount = 0;
    this.inputTipUntil = 0;
    this.powerTip = null;
    this.bonusTip = null;
    this.bossTip = null;
    const seeded = this.policy.deterministicSeed ?? (level.endless ? level.seed : undefined);
    this.dropRandom = seeded !== undefined ? rng(seeded ^ 0x9b381) : Math.random;
    // Independent stream: launches never alter the power-up deck.
    this.launchRandom = rng(
      seeded !== undefined
        ? seeded ^ 0x51a7c3
        : Math.floor(Math.random() * 4294967296),
    );
    this.deck = new PowerDeck(this.dropRandom, this.policy.excludedPowers);
    this.dropMisses = 0;
    this.blocks = blocksFrom(level.map);
    this.marathon = null;
    if (level.marathon) initMarathon(this);
    if (level.mutator === 'moving')
      for (const b of this.blocks)
        if (b.id % 5 === 0 && b.type === 'N') b.type = 'M';
    this.bossDeath = null;
    this.boss = level.boss ? createBoss(level.ch, level.n) : null;
    this.jam = 0;
    this.paddle = paddle();
    this.speed =
      LEVEL_SPEED_BASE +
      level.d * LEVEL_SPEED_DIFFICULTY +
      (level.mutator === 'fast' ? FAST_MUTATOR_SPEED_BONUS : 0);
    this.balls = [ball(this.paddle.x, this.paddle.y - 4, this.speed)];
    this.effects = {};
    this.drops = [];
    this.particles = [];
    this.visual = visualState();
    this.time = 0;
    this.stallIdle = 0;
    this.endgameIdle = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.lost = 0;
    this.hits = 0;
    this.returns = 0;
    this.shield = false;
    this.shake = 0;
    this.laserClock = 0;
    this.cannon = null;
    this.cannonShots = [];
    this.bossDropClock = 0;
    this.state = 'ready';
  }
  restartLevel() {
    if (!this.level || !this.levelStart) return false;
    const { score, lives } = this.levelStart;
    this.score = score;
    this.lives = lives;
    this.load(
      this.level.marathon ? marathonLevel(this.level.seed) : this.level,
      false, this.policy,
    );
    return true;
  }
  move(x) {
    if (this.bossDeath) return;
    this.paddle.x = clamp(
      x,
      this.paddle.w / 2 + 1,
      this.w - this.paddle.w / 2 - 1,
    );
    for (const b of this.balls)
      if (b.stuck) {
        const half = this.paddle.w / 2;
        b.anchorX = clamp(b.anchorX || 0, -half, half);
        b.x = clamp(this.paddle.x + b.anchorX, b.r, this.w - b.r);
        b.y = this.paddle.y - b.r - 1;
      }
  }
  resetPaddleMotion() {
    this.paddle.sampleX = this.paddle.x;
    this.paddle.velocity = 0;
  }
  launch() {
    if (this.bossDeath || !['ready', 'play'].includes(this.state)) return;
    for (const b of this.balls)
      if (b.stuck) {
        b.stuck = false;
        b.trail.length = 0;
        clearFire(b);
        const saved = b.magnetRelease;
        delete b.magnetRelease;
        b.boost = saved?.boost || 0;
        b.assistUsed = saved?.assistUsed || false;
        b.strike = saved?.strike || 0;
        const speed = Math.min(
          320,
          this.speed *
            (this.effects.fast ? 1.3 : this.effects.slow ? 0.72 : 1) +
            b.boost,
        );
        const angle = saved
          ? Math.atan2(saved.vx, -saved.vy)
          : (((this.launchRandom || Math.random)() * 2 - 1) * Math.PI) / 6;
        b.vx = Math.sin(angle) * speed;
        b.vy = -Math.cos(angle) * speed;
        if (b.strike) this.emit('powerStrike');
        this.emit('launch');
      }
    if (this.state === 'ready') this.resetPaddleMotion();
    this.state = 'play';
  }
  bossHit(...args) {
    return bossHitCore.call(this, ...args);
  }
  spawnDrop(...args) {
    return spawnDropCore.call(this, ...args);
  }
  bossDrop(...args) {
    return bossDropCore.call(this, ...args);
  }
  strikeNeighbor(...args) {
    return strikeNeighborCore.call(this, ...args);
  }
  strikeBlock(...args) {
    return strikeBlockCore.call(this, ...args);
  }
  damage(...args) {
    return damageCore.call(this, ...args);
  }
  applyPenalty(...args) {
    return applyPenaltyCore.call(this, ...args);
  }
  syncBallSize(...args) {
    return syncBallSizeCore.call(this, ...args);
  }
  power(...args) {
    return powerCore.call(this, ...args);
  }
  complete(...args) {
    return completeCore.call(this, ...args);
  }
  update(dt) {
    this.particles = tick(this.particles, dt);
    tickVisual(this.visual, dt);
    this.shake = Math.max(0, this.shake - dt);
    if (this.state !== 'play') {
      if (this.state === 'ready') this.resetPaddleMotion();
      return;
    }
    if (this.bossDeath) {
      this.bossDeath.elapsed += dt;
      if (this.bossDeath.elapsed >= this.bossDeath.duration) {
        this.bossDeath = null;
        if (this.policy.clearOnBossDefeat || !this.blocks.some((b) => b.alive && b.type !== 'X'))
          this.complete();
      }
      return;
    }
    this.time += dt;
    if (this.balls.some((b) => !b.stuck)) this.stallIdle += dt;
    let remaining = 0;
    if (!this.boss?.alive)
      for (const r of this.blocks) {
        if (r.alive && r.type !== 'X' && ++remaining > 3) break;
      }
    if (!this.boss?.alive && remaining > 0 && remaining <= 3) {
      if (this.balls.some((b) => !b.stuck)) this.endgameIdle += dt;
    } else this.endgameIdle = 0;
    for (const k of Object.keys(this.effects)) {
      this.effects[k] -= dt;
      if (this.effects[k] <= 0) delete this.effects[k];
    }
    this.syncBallSize();
    this.bossDropClock = Math.max(0, (this.bossDropClock || 0) - dt);
    let p = this.paddle;
    this.jam = Math.max(0, this.jam - dt);
    p.w = this.effects.wide ? 45 : this.effects.small ? 20 : 30;
    if (this.jam > 0) p.w = Math.max(18, p.w - 8);
    animatePaddle(p, !!this.effects.laser || !!this.cannon?.ammo, dt);
    this.move(p.x);
    const raw = clamp((p.x - p.sampleX) / Math.max(dt, 1e-6), -600, 600);
    p.sampleX = p.x;
    p.velocity = this.effects.freeze
      ? 0
      : p.velocity + (raw - p.velocity) * (1 - Math.exp(-dt * 38));
    if (this.boss?.alive) {
      const oldShots = new Set(this.boss.shots);
      const bottom = this.blocks.reduce(
        (m, r) => (r.alive ? Math.max(m, r.y + r.h) : m),
        0,
      );
      updateBoss(
        this.boss,
        dt,
        this.w,
        p.x,
        Math.min(120, Math.max(48, bottom + 4)),
        (shot) =>
          this.emit('enemyDodged', shot.type + (shot.enhanced ? '2' : '')),
      );
      for (const shot of this.boss.shots)
        if (!oldShots.has(shot))
          this.emit('enemyShot', shot.type + (shot.enhanced ? '2' : ''), {
            x: shot.x,
            y: shot.y,
          });
      for (const shot of this.boss.shots) {
        if (
          shot.y + shot.h >= p.y &&
          shot.y <= p.y + p.h &&
          Math.abs(shot.x - p.x) < p.w / 2 + shot.w / 2
        ) {
          shot.y = 300;
          this.emit(
            this.shield ? 'enemyBlocked' : 'enemyHit',
            shot.type + (shot.enhanced ? '2' : ''),
          );
          applyBossShot(this, shot);
          shot.caught = true;
        }
      }
      for (const shot of this.boss.shots)
        if (shot.y >= 262 && !shot.caught)
          this.emit('enemyDodged', shot.type + (shot.enhanced ? '2' : ''));
      this.boss.shots = this.boss.shots.filter((s) => s.y < 262);
    }
    for (let b of this.blocks) {
      if (b.alive && b.type === 'M')
        b.x = b.baseX + Math.sin(this.time * 1.6 + b.phase) * 3;
      if (b.alive && b.type === 'G' && b.hp < b.max) {
        b.regen += dt;
        if (b.regen > 8) {
          b.hp = b.max;
          b.regen = 0;
        }
      }
    }
    if (!updateBalls(this, dt, { clearFire, tickFire, kickPaddle })) return;
    if (!this.balls.length) {
      clearThreats(this.boss);
      this.jam = 0;
      this.lost++;
      this.stallIdle = 0;
      this.lives -= this.policy.lifeCost ?? 1;
      this.combo = 0;
      this.emit('lost');
      this.policy.onLoss?.(this, 'ball');
      if (this.state === 'over' || this.state === 'clear') return;
      if (this.lives <= 0) {
        finishGame(this);
        return;
      }
      this.balls = [ball(p.x, p.y - 4, this.speed)];
      // Preserve pending capsules; return those near/past the catch line to a fair height.
      for (const d of this.drops) d.y = Math.min(d.y, p.y - 27);
      this.syncBallSize();
      this.state = 'ready';
      delete this.effects.invert;
      delete this.effects.freeze;
      return;
    }
    // Once every remaining ball has missed the paddle, hold drops during the loss animation.
    // A shield can still rescue a ball; multi-ball continues as long as a ball is playable.
    const pendingLoss =
      !this.shield &&
      this.balls.every((b) => !b.stuck && b.vy > 0 && b.y - b.r > p.y + p.h);
    if (!pendingLoss)
      for (const d of this.drops) {
        d.y += 48 * dt;
        if (
          d.y >= p.y - 3 &&
          d.y <= p.y + p.h &&
          Math.abs(d.x - p.x) < p.w / 2 + 4
        ) {
          d.y = this.h + 10;
          // Award only on actual collection (not enemy shots or direct penalties).
          awardBonus(this, 'penalty', d.type, penaltyBonus(d.type), { x: p.x, y: p.y - 4 });
          this.emit('capsuleCaught', d.type);
          this.power(d.type);
          if (this.state === 'clear' || this.state === 'over') break;
        }
      }
    for (const d of this.drops)
      if (d.y >= this.h + 5 && d.y < this.h + 10)
        this.emit('powerMiss', d.type);
    this.drops = this.drops.filter((d) => d.y < this.h + 5);
    if (this.state !== 'play' || this.bossDeath) return;
    if (this.effects.laser) {
      this.laserClock += dt;
      if (this.laserClock > 0.45) {
        this.laserClock = 0;
        this.emit('laserShot', null, { x: p.x, y: p.y - 10 });
        for (const x of [p.x - p.w * 0.3, p.x + p.w * 0.3]) {
          let r = lowestTarget(this.blocks, this.boss, x);
          let y = r ? r.y + r.h : 0;
          this.visual.laser.push({
            x,
            y,
            h: Math.max(1, p.y - 5 - y),
            life: 0.12,
          });
          if (r) {
            this.emit('laserHit');
            if (r === this.boss || r.kind) this.bossHit(r, x);
            else this.damage(r, false, false, 'laser');
          }
          burst(this.particles, x, p.y, 2, 4);
          if (this.bossDeath) return;
        }
      }
    }
    tickCannon(this, dt);
    if (this.bossDeath) return;
    if (this.marathon) {
      tickMarathon(this, dt);
      return;
    }
    if (
      !this.blocks.some((b) => b.alive && b.type !== 'X') &&
      !this.boss?.alive
    )
      this.complete();
  }
}
