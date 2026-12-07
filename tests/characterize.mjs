// Test-only deterministic input and clock. Does not change production RNG or engine.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { Game } from '../js/engine/physics.js';
import { getLevel } from '../js/game/levels.js';
import { validate } from '../js/ai/validator.js';
import { Telemetry } from '../js/game/telemetry.js';
import { normalize, track } from '../js/game/arcade.js';
const hand = JSON.parse(
  readFileSync(new URL('../data/levels.json', import.meta.url)),
);
const dt = 1 / 120,
  clamp = (x, a, b) => Math.max(a, Math.min(b, x));
function rng(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
function canonical(v) {
  if (Array.isArray(v)) return v.map(canonical);
  if (v && typeof v === 'object')
    return Object.fromEntries(
      Object.keys(v)
        .sort()
        .map((k) => [k, canonical(v[k])]),
    );
  return v;
}
const hash = (v) =>
  createHash('sha256')
    .update(JSON.stringify(canonical(v)))
    .digest('hex');
const fields = (o, keys) => o && Object.fromEntries(keys.map((k) => [k, o[k]]));
function snapshot(g) {
  return {
    state: g.state,
    time: g.time,
    score: g.score,
    lives: g.lives,
    speed: g.speed,
    combo: g.combo,
    maxCombo: g.maxCombo,
    hits: g.hits,
    lost: g.lost,
    returns: g.returns,
    powerCount: g.powerCount,
    paddle: g.paddle,
    balls: g.balls.map((b) =>
      fields(b, [
        'x',
        'y',
        'r',
        'vx',
        'vy',
        'stuck',
        'anchorX',
        'boost',
        'assistUsed',
        'strike',
      ]),
    ),
    blocks: g.blocks.map((b) =>
      fields(b, [
        'id',
        'x',
        'y',
        'w',
        'h',
        'type',
        'alive',
        'hp',
        'hits',
        'row',
        'col',
      ]),
    ),
    boss: g.boss,
    bossDeath: g.bossDeath,
    effects: g.effects,
    drops: g.drops,
    cannon: g.cannon,
    cannonShots: g.cannonShots,
    shield: g.shield,
    jam: g.jam,
    marathon: g.marathon,
    stallIdle: g.stallIdle,
    endgameIdle: g.endgameIdle,
  };
}
function run(mode, n, profile, seconds, seed, legacyProjection = false) {
  const oldRandom = Math.random,
    oldDate = globalThis.Date,
    oldTZ = process.env.TZ;
  let calls = 0;
  const stream = rng(seed ^ 0x1ac7),
    botRandom = rng(seed ^ 0x1423);
  Math.random = () => {
    calls++;
    return stream();
  };
  process.env.TZ = 'UTC';
  globalThis.Date = class extends oldDate {
    constructor(...args) {
      super(...(args.length ? args : ['2026-11-30T12:00:00Z']));
    }
    static now() {
      return 1796040000000;
    }
  };
  try {
    const level = getLevel(n, mode, hand, { skill: 0.4 }, seed);
    assert.ok(validate(level.map).ok);
    const events = createHash('sha256'),
      states = createHash('sha256');
    let bonusTotal = 0, bonusCount = 0;
    let count = 0,
      step = 0,
      aim = 72,
      wait = 0;
    const arcade = normalize({}),
      telemetry = new Telemetry({ since: '2026-11-30' });
    const g = new Game((event, detail, pos) => {
      // Test-only projection: remove the newly approved bonus before legacy observers run.
      // This preserves the original reference and checks exact physics/event parity.
      if (event === 'bonus') {
        bonusTotal += detail.amount; bonusCount++;
        if (legacyProjection) { g.score -= detail.amount; return; }
      }
      // Score pop-ups are presentation-only; exclude them from the historical gameplay trace.
      if (event === 'score') return;
      events.update(
        JSON.stringify(canonical([step, event, detail, pos])) + '\n',
      );
      count++;
      telemetry.event(event, detail, g);
      track(arcade, event, g, mode, 'fixed', detail);
    });
    g.load(level, true);
    telemetry.start(g, mode, 'fixed');
    track(arcade, 'start', g, mode, 'fixed');
    for (
      ;
      step < seconds * 120 && ['ready', 'play'].includes(g.state);
      step++
    ) {
      if (g.state === 'ready' || g.balls.some((b) => b.stuck)) g.launch();
      const p = g.paddle,
        b =
          g.balls
            .filter((b) => !b.stuck && b.vy > 0)
            .sort((a, b) => (p.y - a.y) / a.vy - (p.y - b.y) / b.vy)[0] ||
          g.balls[0];
      if (b && profile !== 'inmovil' && !g.effects.freeze) {
        let target = b.x;
        if (profile === 'punteria' || profile === 'limitado') {
          if (wait <= 0) {
            const t = b.vy > 0 ? Math.max(0, (p.y - b.r - b.y) / b.vy) : 0,
              w = 144 - 2 * b.r,
              v = (((b.x + b.vx * t - b.r) % (2 * w)) + 2 * w) % (2 * w);
            aim =
              b.r +
              (v <= w ? v : 2 * w - v) +
              (profile === 'limitado' ? (botRandom() - 0.5) * 14 : 0);
            wait = profile === 'limitado' ? 0.17 : 0.025;
          }
          target = aim;
          wait -= dt;
        }
        const speed = profile === 'limitado' ? 150 : 270;
        g.move(p.x + clamp(target - p.x, -speed * dt, speed * dt));
      }
      g.update(dt);
      telemetry.tick(g, dt);
      assert.ok(Number.isFinite(g.score) && Number.isFinite(g.lives));
      assert.ok(
        g.balls.every((b) => [b.x, b.y, b.vx, b.vy].every(Number.isFinite)),
      );
      if (step % 120 === 0)
        states.update(JSON.stringify(canonical(snapshot(g))) + '\n');
    }
    telemetry.finish(
      ['clear', 'over'].includes(g.state) ? g.state : 'abandoned',
      g,
    );
    return {
      mode,
      n,
      profile,
      seed,
      seconds,
      steps: step,
      result: g.state,
      score: g.score,
      lives: g.lives,
      hits: g.hits,
      bossHP: g.boss?.hp ?? null,
      randomCalls: calls,
      eventCount: count,
      levelHash: hash(level),
      eventHash: events.digest('hex'),
      traceHash: states.digest('hex'),
      finalHash: hash(snapshot(g)),
      arcadeHash: hash(arcade),
      telemetryHash: hash(telemetry.data),
      ...(legacyProjection ? {} : { bonusTotal, bonusCount }),
    };
  } finally {
    Math.random = oldRandom;
    globalThis.Date = oldDate;
    if (oldTZ === undefined) delete process.env.TZ;
    else process.env.TZ = oldTZ;
  }
}
export function characterize(legacyProjection = false) {
  const out = [];
  for (let n = 1; n <= 100; n++)
    out.push(run('campaign', n, 'centrado', 20, 1837, legacyProjection));
  for (const profile of ['inmovil', 'centrado', 'punteria', 'limitado']) {
    for (let n = 10; n <= 100; n += 10)
      out.push(run('campaign', n, profile, 90, 1837, legacyProjection));
    for (const mode of ['endless', 'marathon'])
      out.push(run(mode, 1, profile, 90, 42, legacyProjection));
  }
  return out;
}
if (process.argv.includes('--capture')) {
  const version = readFileSync(
    new URL('../js/core/version.js', import.meta.url),
    'utf8',
  );
  assert.match(version, /VERSION\s*=\s*['"]1\.14\.4['"]/);
  const data = characterize(true);
  writeFileSync(
    new URL('./baseline-1.14.4.json', import.meta.url),
    JSON.stringify(data, null, 2) + '\n',
    { flag: 'wx' },
  );
  console.log(`Captured ${data.length} scenarios from 1.14.4`);
}
