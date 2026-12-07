const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
import { ball } from './entities.js';
import { INITIAL_LIVES } from '../config/constants.js';
import { armCannon } from '../game/cannon.js';
import { thunderTargets, isNegativePower } from '../game/powerups.js';
import { makeThunder } from '../render/visual-fx.js';
export function syncBallSizeCore() {
  const r = this.effects.ballBig ? 3.5 : this.effects.ballSmall ? 1.55 : 2.3;
  for (const b of this.balls) {
    if (b.r === r) continue;
    b.r = r;
    b.x = clamp(b.x, r, this.w - r);
    b.y = Math.max(r, b.y);
  }
  this.move(this.paddle.x);
}
export function powerCore(type) {
  if (this.policy?.excludedPowers?.includes(type)) return;
  this.powerTip = { type, until: this.time + 5 };
  if (isNegativePower(type)) {
    this.applyPenalty(type);
    return;
  }
  this.powerCount++;
  this.emit('power', type);
  if (type === 'cannon') {
    armCannon(this);
    return;
  }
  if (type === 'thunder') {
    const columns = thunderTargets(this.blocks, this.dropRandom);
    const first = columns[0]?.at(-1);
    this.emit(
      'thunder',
      null,
      first
        ? { x: first.x + first.w / 2, y: first.y + first.h }
        : { x: this.paddle.x, y: 30 },
    );
    for (const col of columns) {
      const target = col.at(-1);
      if (!target) continue;
      this.visual.thunder.push(
        makeThunder(
          target.x + target.w / 2,
          target.y + target.h,
          target.id + 1,
        ),
      );
      if (this.visual.thunder.length > 9) this.visual.thunder.shift();
      for (const b of col) this.damage(b, true, true, 'thunder');
    }
    return;
  }
  if (type === 'life') {
    this.lives = Math.min(9, this.lives + 1);
    return;
  }
  if (type === 'shield') {
    this.shield = true;
    return;
  }
  if (type === 'skip') {
    if (this.marathon) {
      const row = this.blocks
        .filter((b) => b.alive)
        .sort((a, b) => a.y - b.y)[0]?.row;
      for (const b of this.blocks)
        if (b.alive && b.row === row) this.damage(b, true, true, 'thunder');
      return;
    }
    if (this.boss?.alive) {
      this.shield = true;
      return;
    }
    this.complete();
    return;
  }
  if (type === 'multi') {
    let b = this.balls.find((ball) => !ball.stuck) || this.balls[0];
    if (!b) return;
    for (let sign of [-1, 1])
      if (this.balls.length < 5)
        this.balls.push({
          ...b,
          magnetRelease: undefined,
          stallHistory: [],
          stuck: false,
          vx: sign * this.speed * 0.62,
          vy: -this.speed * 0.78,
          trail: [],
          embers: [],
          emberClock: 0,
          boost: 0,
          assistUsed: false,
        });
    return;
  }
  if (type === 'ballBig' || type === 'ballSmall') {
    delete this.effects[type === 'ballBig' ? 'ballSmall' : 'ballBig'];
    this.effects[type] = 15;
    this.syncBallSize();
    return;
  }
  if (type === 'wide') delete this.effects.small;
  if (type === 'small') delete this.effects.wide;
  if (type === 'fast') delete this.effects.slow;
  if (type === 'slow') delete this.effects.fast;
  this.effects[type] = type === 'laser' ? 12 : 15;
}
