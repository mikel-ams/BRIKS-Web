import { Game } from '../engine/physics.js';
// Independent exhibition: no player callbacks, storage, or director updates.
export class AttractMode {
  constructor(levelAt) {
    this.levelAt = levelAt;
    this.game = new Game();
    this.index = 0;
    this.clock = 0;
    this.wait = 0;
    this.levels = [1, 14, 27, 42, 56, 73, 88, 91];
    this.reset();
  }
  reset() {
    this.game.load(
      this.levelAt(this.levels[this.index % this.levels.length]),
      true,
    );
    this.clock = 0;
    this.wait = 0.45;
    this.drift = (Math.random() - 0.5) * 12;
    this.noise = Math.random() * Math.PI * 2;
    this.reaction = 0;
    this.aim = 72;
    this.velocity = 0;
    this.error = 0;
  }
  update(dt) {
    const g = this.game;
    this.clock += dt;
    if (g.state === 'clear' || g.state === 'over' || this.clock > 42) {
      this.index++;
      this.reset();
      return;
    }
    const b = g.balls
      .filter((b) => !b.stuck && b.vy > 0)
      .sort((a, b) => b.y - a.y)[0];
    let wander =
      Math.sin(this.clock * 0.63 + this.noise) * 18 +
      Math.sin(this.clock * 1.47 + this.noise * 1.7) * 7 +
      this.drift;
    let aim = g.w / 2 + wander;
    if (b) {
      const t = Math.max(0, (g.paddle.y - b.r - b.y) / Math.max(1, b.vy));
      const span = g.w - 2 * b.r;
      const p = (((b.x - b.r + b.vx * t) % (2 * span)) + 2 * span) % (2 * span);
      const target = b.r + (p > span ? 2 * span - p : p);
      const anticipation =
        Math.sin(this.clock * 1.37 + this.noise) * g.paddle.w * 0.18;
      aim = target + anticipation + wander * 0.35;
    }
    this.reaction -= dt;
    if (this.reaction <= 0) {
      this.reaction = 0.12 + Math.random() * 0.17;
      this.error += (Math.random() - 0.5) * 8;
      this.error = Math.max(-9, Math.min(9, this.error));
      this.aim = aim + this.error;
    }
    if (!g.effects.freeze) {
      const error = this.aim - g.paddle.x;
      const wanted =
        Math.abs(error) < 2 ? 0 : Math.max(-245, Math.min(245, error * 8));
      this.velocity += (wanted - this.velocity) * (1 - Math.exp(-dt * 10));
      g.move(g.paddle.x + this.velocity * dt);
    } else this.velocity = 0;
    if (g.state === 'ready' || g.balls.some((b) => b.stuck)) {
      this.wait -= dt;
      if (this.wait <= 0) {
        g.launch();
        this.wait = 0.45;
      }
    } else this.wait = 0.45;
    g.update(dt);
  }
}
