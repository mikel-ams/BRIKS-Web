import { rng } from '../ai/level-gen.js';
import { blocksFrom } from './blocks.js';
export const ROWS = 6,
  REBUILD = 0.65;
// Slowly ramp pressure; no difficulty spikes from wave modulo arithmetic.
export function marathonBalance(wave) {
  const t = Math.min(1, Math.max(0, wave) / 160);
  return {
    dropRate: 0.17 - 0.09 * t,
    aid: 0.4 - 0.24 * t,
    drought: Math.round(17 + 15 * t),
    lifeScale: 1 - 0.72 * t,
    shieldScale: 1 - 0.45 * t,
    skipScale: 1 - 0.65 * t,
    prize: 0.035 - 0.015 * t,
    explosive: 0.065 - 0.015 * t,
    hard: 0.025 + 0.085 * t,
    reinforced: 0.1 + 0.13 * t,
    regen: 0.025 + 0.045 * t,
    speedFloor: Math.min(210, 112 + wave * 1.1),
  };
}
export function marathonRow(seed, row, wave) {
  const r = rng(
    (seed ^
      Math.imul(wave + 1, 2654435761) ^
      Math.imul(row + 1, 1597334677)) >>>
      0,
  );
  const pattern = (wave + row) % 5;
  let line = '';
  const balance = marathonBalance(wave);
  for (let c = 0; c < 9; c++) {
    let open =
      pattern === 0
        ? c % 3 === 1
        : pattern === 1
          ? Math.abs(c - 4) > 2
          : pattern === 2
            ? (c + row) % 4 === 0
            : pattern === 3
              ? c === 2 || c === 6
              : r() < 0.24;
    const q = r();
    const { prize, explosive, hard, reinforced, regen } = balance;
    line += open
      ? '.'
      : q < prize
        ? 'P'
        : q < prize + explosive
          ? 'E'
          : q < prize + explosive + hard
            ? 'H'
            : q < prize + explosive + hard + reinforced
              ? 'R'
              : q < prize + explosive + hard + reinforced + regen
                ? 'G'
                : 'N';
  }
  return /[NREHGP]/.test(line) ? line : 'NNN...NNN';
}
export function marathonLevel(seed) {
  return {
    n: 1,
    ch: 0,
    d: 0.32,
    seed: seed >>> 0,
    map: Array.from({ length: ROWS }, (_, i) => marathonRow(seed, i, 0)),
    boss: false,
    marathon: true,
    endless: true,
    dropRate: 0.17,
    aid: 0.4,
    mutator: 'none',
    pattern: 'MARATHON',
    rhythm: 'build',
  };
}
export function initMarathon(g) {
  g.marathon = {
    wave: 0,
    rows: Array(ROWS).fill(null),
    partial: Array(ROWS).fill(0),
    serial: g.blocks.length,
    counts: Array(ROWS).fill(0),
    dead: Array(ROWS).fill(0),
  };
  for (const b of g.blocks) b.row = Math.round((b.y - 38) / 9);
}
export function tickMarathon(g, dt) {
  const m = g.marathon;
  const { counts, dead } = m;
  counts.fill(0);
  dead.fill(0);
  for (const b of g.blocks) {
    if (b.alive) counts[b.row]++;
    else dead[b.row]++;
  }
  for (let row = 0; row < ROWS; row++) {
    const empty = counts[row] === 0,
      damaged = dead[row] > 0;
    if (!empty) {
      m.rows[row] = null;
      m.partial[row] = damaged ? m.partial[row] + dt : 0;
      if (m.partial[row] < 12) continue;
    } else {
      m.partial[row] = 0;
      if (m.rows[row] === null) {
        m.rows[row] = 0.48;
        continue;
      }
      m.rows[row] -= dt;
      if (m.rows[row] > 0) continue;
    }
    const y = 38 + row * 9;
    if (g.balls.some((b) => Math.abs(b.y - (y + 3.5)) < b.r + 9)) continue;
    const members = g.blocks.filter((b) => b.row === row),
      alive = members.filter((b) => b.alive);
    const wave = m.wave + 1,
      map = marathonRow(g.level.seed, row, wave);
    let fresh = blocksFrom([map]).filter(
      (b) => !alive.some((a) => Math.abs(a.baseX - b.baseX) < 1),
    );
    if (!fresh.length && !empty) {
      const dead = members.find((b) => !b.alive);
      if (dead)
        fresh = [{ ...dead, type: 'N', hp: 1, max: 1, alive: true, regen: 0 }];
    }
    if (!fresh.length) continue;
    m.wave = wave;
    for (const b of fresh) {
      b.id = m.serial++;
      b.row = row;
      b.y = y;
      b.color = (b.color + wave + row) % 6;
      b.rebuild = REBUILD;
    }
    g.blocks = g.blocks.filter((b) => b.row !== row || b.alive).concat(fresh);
    m.rows[row] = null;
    m.partial[row] = 0;
    g.level.n = wave + 1;
    const balance = marathonBalance(wave);
    g.level.dropRate = balance.dropRate;
    g.level.aid = balance.aid;
    g.speed = Math.min(210, Math.max(g.speed, balance.speedFloor));
    g.emit('marathonRebuild', wave, { x: 72, y });
  }
  for (const b of g.blocks)
    if (b.rebuild > 0) {
      const next = Math.max(0, b.rebuild - dt);
      if (
        b.rebuild > 0.25 &&
        next <= 0.25 &&
        g.balls.some(
          (a) =>
            Math.abs(a.x - b.x - b.w / 2) < a.r + b.w / 2 + 1 &&
            Math.abs(a.y - b.y - b.h / 2) < a.r + b.h / 2 + 1,
        )
      )
        continue;
      b.rebuild = next;
    }
}
