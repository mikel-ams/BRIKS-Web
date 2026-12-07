import { finishGame } from './policy.js';
import { DEATH_SECONDS } from '../render/boss-cinematics.js';
import { marathonBalance } from '../game/marathon.js';
import { points, blockBonus, awardBonus, awardScore } from '../game/scoring.js';
import { burst } from '../render/particles.js';
import {
  pushImpact,
  pushExplosion,
  pushBossDestruction,
  makeThunder,
  clearFire,
} from '../render/visual-fx.js';
import { hitTarget } from '../game/bosses.js';
import { applyBossShot } from '../game/boss-shots.js';
import { isNegativePower, thunderTargets } from '../game/powerups.js';
import { armCannon } from '../game/cannon.js';
import { ball } from './entities.js';
import { POWER_DROP } from '../config/constants.js';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export function bossHitCore(target, x, power = 1, normal = null) {
  const b = this.boss;
  if (!b?.alive) return 'none';
  const before = b.hp;
  const result = hitTarget(b, target, x, power, normal);
  if (result === 'guard') {
    b.guardFlash = 0.14;
    this.emit('bossGuard', b.id, { x, y: b.y + b.h / 2 });
    this.emit('guard');
    return result;
  }
  if (result === 'none') return result;
  this.stallIdle = 0;
  b.hitFlash = 0.14;
  if (before > b.hp)
    this.emit('bossDamage', {
      id: b.id,
      amount: before - b.hp,
      side:
        normal && Math.abs(normal.nx) > Math.abs(normal.ny)
          ? 'side'
          : normal?.ny < 0
            ? 'rear'
            : 'front',
    });
  const hitY = (target?.y ?? b.y) + (target?.h ?? b.h) / 2;
  if (result !== 'phase')
    pushImpact(
      this.visual,
      { ...target, color: b.id % 6 },
      result === 'defeat',
    );
  awardScore(this, result === 'part' ? 80 : Math.round(100 * (before - b.hp)), 'boss', { x, y: hitY }, { bossId: b.id });
  if (result !== 'phase') {
    burst(this.particles, x, hitY, b.id % 6, 14);
  }
  if (
    result !== 'guard' &&
    result !== 'none' &&
    this.bossDropClock <= 0 &&
    this.dropRandom() < 0.1
  ) {
    this.bossDropClock = 0.85;
    this.bossDrop(x, hitY);
  }
  if (result === 'defeat') {
    b.reward = this.policy?.bossReward ?? (1500 + b.id * 150);
    awardScore(this, b.reward, 'bossReward', { x: b.x + b.w / 2, y: b.y + b.h / 2 }, { bossId: b.id });
    this.lives = Math.min(9, this.lives + (this.policy?.bossLifeReward ?? 1));
    this.jam = 0;
    this.bossDeath = { elapsed: 0, duration: DEATH_SECONDS[b.id] };
    pushBossDestruction(this.visual, b);
    for (let i = 0; i < 4; i++)
      pushExplosion(
        this.visual,
        b.x + b.w * (0.2 + i * 0.18),
        b.y + b.h * (0.6 + (i % 2) * 0.18),
      );
    burst(this.particles, b.x + b.w / 2, b.y + b.h / 2, b.id % 6, 36);
  }
  this.emit(
    result === 'phase'
      ? 'bossPhase'
      : result === 'defeat'
        ? 'bossDefeat'
        : 'boss',
    b.id,
    { x, y: hitY },
  );
  return result;
}
export function spawnDropCore(block, forcePositive = false) {
  const aid = this.level.endless ? this.level.aid : POWER_DROP.blockAid;
  const type = this.deck.pickDrop(
    aid,
    this.lives,
    this.effects,
    this.shield,
    !!this.boss?.alive,
    forcePositive || block.type === 'P',
    this.marathon ? marathonBalance(this.marathon.wave) : null,
  );
  this.drops.push({ x: block.x + block.w / 2, y: block.y, type });
}
export function bossDropCore(x, y) {
  const aid = this.level.endless ? this.level.aid : POWER_DROP.bossAid;
  const type = this.deck.pickDrop(
    aid,
    this.lives,
    this.effects,
    this.shield,
    true,
    true,
  );
  this.drops.push({ x, y, type });
}
export function strikeNeighborCore(block, impactX) {
  const candidates = this.blocks.filter(
    (other) => other.alive && other !== block && other.type !== 'X',
  );
  if (!candidates.length) return null;
  const center = block.x + block.w / 2;
  const direct =
    Math.abs(impactX - center) <= Math.max(1.5, block.w * 0.13)
      ? candidates
          .filter(
            (other) =>
              impactX >= other.x &&
              impactX <= other.x + other.w &&
              other.y < block.y,
          )
          .sort((a, b) => b.y - a.y)[0]
      : null;
  if (direct) return direct;
  return (
    candidates.sort(
      (a, b) =>
        Math.hypot(
          a.x + a.w / 2 - impactX,
          a.y + a.h / 2 - (block.y + block.h / 2),
        ) -
        Math.hypot(
          b.x + b.w / 2 - impactX,
          b.y + b.h / 2 - (block.y + block.h / 2),
        ),
    )[0] || null
  );
}
export function strikeBlockCore(block, impactX) {
  if (!block?.alive || block.type === 'X') return;
  const durable = Number.isFinite(block.max) && block.max > 1;
  this.damage(block, false, false, 'strike', durable ? 2 : null);
  if (durable || block.alive) return;
  const extra = this.strikeNeighbor(block, impactX);
  if (extra) this.damage(extra, true, false, 'strike', 1);
}
export function damageCore(
  block,
  chain = false,
  force = false,
  source = 'ball',
  amountOverride = null,
) {
  const fire =
    (source === 'ball' || source === 'strike') && !!this.effects.fire;
  const blast =
    source === 'blast' ||
    ((source === 'ball' || source === 'strike') && !!this.effects.blast);
  if (!block.alive || (block.type === 'X' && !fire && !blast)) return false;
  this.hits++;
  if (block.type !== 'X') {
    this.endgameIdle = 0;
    this.stallIdle = 0;
  }
  let amount =
    amountOverride ?? (blast ? Math.max(1, Math.ceil(block.max / 2)) : 1);
  if (source === 'strike' && amountOverride == null)
    amount = block.max > 1 ? 2 : 1;
  block.hp =
    block.type === 'X'
      ? fire || blast
        ? 0
        : block.hp
      : force || fire
        ? 0
        : block.hp - amount;
  this.shake = 0.055;
  this.emit('hit', block.type);
  const broken = block.hp <= 0;
  pushImpact(this.visual, block, broken);
  if (broken) {
    block.alive = false;
    this.combo++;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    awardScore(this, points(this.combo), 'block', { x: block.x + block.w / 2, y: block.y + block.h / 2 }, { blockType: block.type });
    burst(
      this.particles,
      block.x + block.w / 2,
      block.y + block.h / 2,
      block.color,
      source === 'strike' ? 16 : 12,
    );
    awardBonus(this, 'block', block.type, blockBonus(block.type), { x: block.x + block.w / 2, y: block.y + block.h / 2 });
    this.emit('break', block.type);
    const rate =
      (this.level.endless
        ? this.level.dropRate
        : POWER_DROP.baseRate +
          (1 - this.level.d) * POWER_DROP.difficultyRate) *
      POWER_DROP.multiplier *
      (chain ? POWER_DROP.chainMultiplier : 1);
    const guaranteed = block.type === 'P';
    const balance = this.marathon ? marathonBalance(this.marathon.wave) : null;
    const drought = balance?.drought ?? 17;
    const ramp = balance ? 0.012 : 0.027;
    const rampStart = balance ? Math.floor(drought * 0.55) : 7;
    if (
      guaranteed ||
      this.dropRandom() <
        Math.min(
          0.65,
          rate + Math.max(0, this.dropMisses - rampStart) * ramp,
        ) ||
      this.dropMisses >= drought
    ) {
      const rescue = this.dropMisses >= drought;
      this.dropMisses = 0;
      this.spawnDrop(block, rescue);
    } else this.dropMisses++;
  }
  if (!chain && (blast || (broken && block.type === 'E'))) {
    pushExplosion(this.visual, block.x + block.w / 2, block.y + block.h / 2);
    this.emit('explosion', null, {
      x: block.x + block.w / 2,
      y: block.y + block.h / 2,
    });
    for (const other of this.blocks)
      if (
        other !== block &&
        Math.hypot(other.x - block.x, other.y - block.y) < 20
      )
        this.damage(other, true, false, blast ? 'blast' : 'chain');
  }
  return broken;
}
export function applyPenaltyCore(type) {
  if (this.shield) {
    this.shield = false;
    this.emit('guard');
    return;
  }
  this.emit('penalty', type);
  this.shake = Math.max(this.shake, 0.08);
  if (type === 'drain') {
    this.lives = Math.max(0, this.lives - (this.policy?.lifeCost ?? 1));
    this.lost++;
    this.combo = 0;
    this.emit('lost');
    this.policy?.onLoss?.(this, 'drain');
    if (this.lives <= 0) finishGame(this);
    return;
  }
  if (type === 'invert') {
    delete this.effects.freeze;
    this.effects.invert = Math.max(this.effects.invert || 0, 6);
    return;
  }
  if (type === 'freeze') {
    delete this.effects.invert;
    this.effects.freeze = Math.max(this.effects.freeze || 0, 2.4);
  }
}
export function completeCore() {
  if (this.bossDeath || this.state === 'clear' || this.state === 'over') return;
  this.state = 'clear';
  this.emit('clear');
}
