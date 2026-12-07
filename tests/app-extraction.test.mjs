import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createPersistence } from '../js/app/persistence.js';
import { createSession, startSession, endSession } from '../js/app/session.js';
import { MODES, getMode } from '../js/modes/index.js';
import { createRouter } from '../js/app/router.js';
import { createEventHub } from '../js/app/events.js';
import {
  WIDTH,
  HEIGHT,
  INITIAL_LIVES,
  BALL_LAUNCH_SPEED,
  POWER_DROP,
  BOSS_DEATH_SECONDS,
  INITIAL_BOSS_HP,
} from '../js/config/constants.js';
import { powerWeights, curseWeights } from '../js/game/powerups.js';
import { stars, points } from '../js/game/scoring.js';
import { BallLight } from '../js/render/shaders/ball-light.js';
import { SkylineCRT } from '../js/render/shaders/skyline-fx.js';
import { t } from '../js/i18n/t.js';

test('persistence preserves legacy keys, write results and reset guards', () => {
  const calls = [];
  const storage = {
    read: (key, fallback) => `${key}:${fallback}`,
    write: (key, value) => {
      calls.push([key, value]);
      return value !== 'fail';
    },
  };
  const persistence = createPersistence(storage);
  assert.equal(persistence.dirty, true);
  assert.equal(persistence.read('progress', 1), 'progress:1');
  assert.equal(persistence.saveProgress(9), true);
  assert.equal(persistence.saveRecords({ 1: 3 }), true);
  assert.equal(persistence.saveTelemetry({ modes: {} }), true);
  assert.deepEqual(
    calls.map(([key]) => key),
    ['progress', 'records', 'telemetry'],
  );
  persistence.clearDirty();
  assert.equal(persistence.dirty, false);
  assert.equal(persistence.saveBest('fail'), false);
  persistence.setRestoring(true);
  assert.equal(persistence.restoring, true);
  assert.equal(persistence.saveBest(10), false);
  assert.equal(calls.length, 4);
});

test('session exposes game score/lives and preserves mode and level through end', () => {
  const game = { score: 420, lives: 2 };
  const session = createSession(() => game);
  startSession(session, { mode: 'campaign', level: 8 });
  assert.equal(session.active, true);
  assert.equal(session.mode, 'campaign');
  assert.equal(session.level, 8);
  assert.equal(session.score, 420);
  assert.equal(session.sessionScore, 420);
  assert.equal(session.lives, 2);
  game.score = 500;
  assert.equal(session.sessionScore, 500);
  assert.deepEqual(endSession(session), {
    mode: 'campaign',
    level: 8,
    lives: 2,
    score: 500,
    sessionScore: 500,
  });
  assert.equal(session.active, false);
});

test('main delegates all writes to the persistence adapter', async () => {
  const main = await readFile(
    new URL('../js/main.js', import.meta.url),
    'utf8',
  );
  assert.doesNotMatch(main, /\bwrite\s*\(/);
  assert.doesNotMatch(
    main,
    /import\s*\{[^}]*\b(?:read|write)\b[^}]*\}\s*from\s*['"].*core\/storage\.js/,
  );
});

test('mode registry retains campaign, endless, marathon and timeattack HUD and result labels', () => {
  assert.deepEqual(Object.keys(MODES), ['campaign', 'endless', 'marathon', 'timeattack', 'daily', 'bossrush', 'ghost']);
  const game = { level: { ch: 0, n: 4 }, marathon: { wave: 7 } };
  assert.deepEqual(getMode('campaign').hud({ game }), {
    modeLabel: 'CAPÍTULO 01',
    levelLabel: '04 / 100',
  });
  assert.deepEqual(getMode('endless').hud({ game }), {
    modeLabel: 'INFINITO',
    levelLabel: '04 / ∞',
  });
  assert.deepEqual(getMode('marathon').hud({ game }), {
    modeLabel: 'MODO MARATHON',
    levelLabel: '07 / ∞',
  });
  assert.match(
    getMode('campaign').result({ level: 100, game, levelName: () => 'Último' })
      .title,
    /CAMPAÑA/,
  );
  assert.equal(
    getMode('endless').result({ level: 4 }).subtitle,
    'MODO INFINITO · NIVEL 04',
  );
  assert.match(
    getMode('marathon').result({ phase: 'over', game, level: 1 }).summarySuffix,
    /7/,
  );
  const timeattack = getMode('timeattack');
  assert.match(
    timeattack.hud({ game: { blocks: [] }, run: { timeLeft: 92, blocksDestroyed: 11, totalBlocks: 36 } }).rightValue,
    /1:32/,
  );
  assert.match(
    timeattack.summary({ game: { score: 900 }, run: { timeLeft: 92, blocksDestroyed: 11, totalBlocks: 36 } }),
    /Bloques destruidos: 11 \/ 36/,
  );
  assert.throws(() => getMode('invalid'), /desconocido/);
});

test('router owns screen state, dataset mode and transition rendering', () => {
  const body = { dataset: {} },
    calls = [];
  const router = createRouter({ body, hide: () => calls.push('hide') });
  assert.equal(
    router.go('home', () => calls.push('home')),
    2,
  );
  assert.deepEqual(calls, ['hide', 'home']);
  assert.equal(router.screen, 'home');
  assert.equal(body.dataset.mode, 'menu');
  router.go('game');
  assert.equal(body.dataset.mode, 'game');
  router.go('paused', () => calls.push('pause'));
  assert.equal(body.dataset.mode, 'game');
  assert.deepEqual(calls, ['hide', 'home', 'hide', 'hide', 'pause']);
  router.go('generating');
  assert.equal(body.dataset.mode, 'game');
});

test('main delegates screen state and dataset mode to router', async () => {
  const main = await readFile(
    new URL('../js/main.js', import.meta.url),
    'utf8',
  );
  assert.doesNotMatch(main, /\bui\s*=/);
  assert.doesNotMatch(main, /document\.body\.dataset\.mode\s*=(?!=)/);
});

test('event hub preserves subscription order and supports named and wildcard listeners', () => {
  const hub = createEventHub(),
    calls = [];
  hub.on('*', (detail, pos, event) => calls.push(['all', detail, pos, event]));
  const off = hub.on('break', (detail, pos, event) =>
    calls.push(['break', detail, pos, event]),
  );
  hub.emit('break', 3, { x: 4, y: 5 });
  off();
  hub.emit('break', 4, null);
  assert.deepEqual(calls, [
    ['all', 3, { x: 4, y: 5 }, 'break'],
    ['break', 3, { x: 4, y: 5 }, 'break'],
    ['all', 4, null, 'break'],
  ]);
});

test('physics emitter delegates dispatch to event hub', async () => {
  const main = await readFile(
    new URL('../js/main.js', import.meta.url),
    'utf8',
  );
  assert.match(
    main,
    /new Game\(\(e, detail, pos\) => eventHub\.emit\(e, detail, pos\)\)/,
  );
});

test('centralized balance constants retain the 1.14.4 values', () => {
  assert.deepEqual(
    [WIDTH, HEIGHT, INITIAL_LIVES, BALL_LAUNCH_SPEED],
    [144, 256, 3, 104],
  );
  assert.deepEqual(POWER_DROP, {
    blockAid: 0.35,
    bossAid: 0.42,
    baseRate: 0.13,
    difficultyRate: 0.1,
    multiplier: 0.75,
    chainMultiplier: 0.75,
    curseChanceMin: 0.035,
    curseChanceMax: 0.1,
    curseChanceBase: 0.09,
    curseAidScale: 0.05,
    curseLowLifeReduction: 0.025,
    curseCooldown: 4,
  });
  assert.deepEqual(
    BOSS_DEATH_SECONDS,
    [1.2, 1.3, 1.6, 1.5, 1.5, 1.4, 1.5, 1.5, 1.8, 2.4],
  );
  assert.deepEqual(INITIAL_BOSS_HP, [20, 24, 28, 32, 36, 40, 44, 48, 54, 60]);
  assert.deepEqual(powerWeights(0.4, 3), {
    wide: 11.2,
    small: 1.7999999999999998,
    multi: 10,
    slow: 8.8,
    fast: 1.7999999999999998,
    sticky: 7,
    laser: 9,
    fire: 8,
    blast: 8,
    life: 2,
    shield: 9.8,
    skip: 1,
    thunder: 7,
    ballBig: 7,
    ballSmall: 5,
    cannon: 6,
  });
  assert.deepEqual(curseWeights(0.4, 3), {
    drain: 0.45,
    invert: 1.03,
    freeze: 0.76,
  });
  assert.deepEqual(
    [stars(0, 99), stars(0, 100), points(4), points(4, true)],
    [3, 2, 200, 500],
  );
  assert.match(BallLight.fragmentShader, /vUv\.x\*144\.,\(1\.-vUv\.y\)\*256\./);
  assert.deepEqual(SkylineCRT.uniforms.uRes.value, [WIDTH, HEIGHT]);
});

test('physics facade composes extracted ball, rules and effects modules', async () => {
  const [physics, ball] = await Promise.all([
    readFile(new URL('../js/engine/physics.js', import.meta.url), 'utf8'),
    readFile(new URL('../js/engine/ball.js', import.meta.url), 'utf8'),
  ]);
  assert.match(physics, /export class Game/);
  assert.match(physics, /updateBalls\(this, dt/);
  assert.match(physics, /from '\.\/rules\.js'/);
  assert.match(physics, /from '\.\/effects\.js'/);
  assert.doesNotMatch(ball, /render\//);
});

test('Spanish string catalog resolves keys and preserves unknown-key fallback', () => {
  assert.equal(t('s0001'), 'RECUPERACIÓN');
  assert.equal(t('s0303'), ' desbloqueadas · Cosméticas');
  assert.equal(t('s0304'), 'Duración · ');
  assert.equal(t('s0372'), 'Resistencia · ');
  assert.equal(t('untranslated-key'), 'untranslated-key');
});
