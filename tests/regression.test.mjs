import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
const root = resolve(process.env.BRIKS_ROOT || '.');
const base = process.env.BRIKS_BASE ? resolve(process.env.BRIKS_BASE) : null;
const load = (file, dir = root) =>
  import(pathToFileURL(resolve(dir, file)).href);
const json = (file, dir = root) =>
  JSON.parse(readFileSync(resolve(dir, file), 'utf8'));
const { Game } = await load('js/engine/physics.js');
const { getLevel } = await load('js/game/levels.js');
const { Director } = await load('js/ai/director.js');
const { validate, repair } = await load('js/ai/validator.js');
const { loop } = await load('js/core/loop.js');
const backup = await load('js/core/backup.js');
const hand = json('data/levels.json');
const director = new Director(0.4);
const level = (n = 1) => getLevel(n, 'campaign', hand, director);
const store = (initial = {}) => {
  const m = new Map(
    Object.entries(initial).map(([k, v]) => [k, JSON.stringify(v)]),
  );
  return {
    m,
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
  };
};
const envelope = (data) => ({ format: 'briks-save', version: 1, data });
function raf() {
  let serial = 0;
  const pending = new Map();
  globalThis.requestAnimationFrame = (fn) => {
    pending.set(++serial, fn);
    return serial;
  };
  globalThis.cancelAnimationFrame = (id) => pending.delete(id);
  return {
    pending,
    tick: (t) => {
      const jobs = [...pending.values()];
      pending.clear();
      for (const fn of jobs) fn(t);
    },
  };
}
test('BUG-001: stop cancels queued frame and is idempotent', () => {
  const r = raf();
  let updates = 0,
    draws = 0;
  const stop = loop(
    () => updates++,
    () => draws++,
  );
  r.tick(0);
  r.tick(20);
  assert.equal(draws, 2);
  assert.equal(updates, 2);
  stop();
  stop();
  r.tick(40);
  assert.equal(draws, 2);
  assert.equal(r.pending.size, 0);
});
test('BUG-001: stop called inside update prevents draw/reschedule', () => {
  const r = raf();
  let updates = 0,
    draws = 0;
  const stop = loop(
    () => {
      updates++;
      stop();
    },
    () => draws++,
  );
  r.tick(1);
  r.tick(51);
  assert.equal(updates, 1);
  assert.equal(draws, 1);
  assert.equal(r.pending.size, 0);
});
test('BUG-001: stop before first frame', () => {
  const r = raf();
  const stop = loop(
    () => assert.fail(),
    () => assert.fail(),
  );
  stop();
  r.tick(20);
  assert.equal(r.pending.size, 0);
});
test('BUG-002: partial restore preserves progress, score, other settings and foreign keys', () => {
  const s = store({
    'briks.progress': 90,
    'briks.best': 12345,
    'briks.settings': { palette: 'neon', theme: 'dark', sound: false },
    other: 42,
  });
  backup.restoreBackup(envelope({ settings: { theme: 'light' } }), s);
  assert.equal(s.getItem('briks.progress'), '90');
  assert.equal(s.getItem('briks.best'), '12345');
  assert.deepEqual(JSON.parse(s.getItem('briks.settings')), {
    palette: 'neon',
    theme: 'light',
    sound: false,
  });
  assert.equal(s.getItem('other'), '42');
});
test('BUG-002: recovery is saved and exportable', () => {
  const s = store({ 'briks.progress': 90, 'briks.best': 12345 });
  backup.restoreBackup(envelope({ progress: 8, best: 20 }), s);
  assert.deepEqual(
    backup.recoveryBackup(s),
    envelope({ progress: 90, best: 12345 }),
  );
  assert.equal(s.getItem('briks.progress'), '8');
});
test('BUG-002: quota error before recovery leaves live keys untouched', () => {
  const s = store({ 'briks.progress': 90 });
  s.setItem = () => {
    throw Error('quota');
  };
  assert.throws(() => backup.restoreBackup(envelope({ progress: 1 }), s));
  assert.equal(s.getItem('briks.progress'), '90');
});
test('BUG-002: write failure halfway rolls back prior keys', () => {
  const s = store({ 'briks.progress': 90, 'briks.best': 12345 });
  const orig = s.setItem;
  let failed = false;
  s.setItem = (k, v) => {
    if (k === 'briks.best' && !failed) {
      failed = true;
      throw Error('quota');
    }
    orig(k, v);
  };
  assert.throws(() =>
    backup.restoreBackup(envelope({ progress: 1, best: 2 }), s),
  );
  assert.equal(s.getItem('briks.progress'), '90');
  assert.equal(s.getItem('briks.best'), '12345');
  assert.deepEqual(
    backup.recoveryBackup(s),
    envelope({ progress: 90, best: 12345 }),
  );
});
test('Backup: invalid value does not mutate storage', () => {
  const s = store({ 'briks.progress': 90 });
  for (const data of [
    { progress: 101 },
    { best: -1 },
    { lastEndlessSeed: 4294967296 },
    { settings: { theme: 'unknown' } },
    { unknown: 1 },
  ])
    assert.throws(() => backup.restoreBackup(envelope(data), s));
  assert.equal(s.m.size, 1);
  assert.equal(s.getItem('briks.progress'), '90');
});
test('Backup: version 1 roundtrip retains all known valid categories', () => {
  const s = store({
    'briks.progress': 90,
    'briks.best': 12345,
    'briks.records': { 1: 3 },
    'briks.skill': 0.3,
    'briks.endlessProfile': { fixed: { played: 2 } },
    'briks.endlessBest': 12,
    'briks.marathonBest': 40,
    'briks.lastEndlessSeed': 4294967295,
    'briks.endlessSeedMode': 'fixed',
    'briks.settings': { theme: 'light' },
  });
  const x = backup.makeBackup(s),
    dest = store();
  backup.restoreBackup(x, dest);
  assert.deepEqual(backup.makeBackup(dest), x);
});
test('BUG-003: laser and cannon coexist, retain ammo and emit both shot types', () => {
  const events = [];
  const g = new Game((e) => events.push(e));
  g.load(level(), true);
  g.launch();
  g.power('cannon');
  g.power('laser');
  const cannon = g.cannon;
  g.laserClock = 0.45;
  g.update(1 / 120);
  assert.equal(g.cannon, cannon);
  for (let i = 0; i < 50; i++) g.update(1 / 120);
  assert.ok(events.includes('laserShot'));
  assert.ok(events.includes('cannonShot'));
  assert.ok(g.cannon?.ammo > 0);
});
test('BUG-004: repair handles malformed input safely', () => {
  for (const input of [
    null,
    undefined,
    3,
    {},
    [],
    [null],
    [12],
    ['x'],
    ['XXXXXXXXX'],
    Array(13).fill('NNNNNNNNN'),
  ])
    assert.equal(validate(repair(input)).ok, true);
});
test('BUG-004: valid maps are unchanged and repair sealed maps', () => {
  const map = ['NNNNNNNNN', 'NNNNNNNNN'];
  assert.equal(repair(map), map);
  const sealed = ['NNNNNNNNN', 'XXXXXXXXX'];
  assert.equal(validate(sealed).ok, false);
  assert.equal(validate(repair(sealed)).ok, true);
});
test('BUG-005: restart restores score/lives at entry, clears powers, preserves map', () => {
  const g = new Game();
  g.load(level(), true);
  g.score = 900;
  g.lives = 2;
  const next = level(2);
  g.load(next);
  g.launch();
  g.score = 1500;
  g.lives = 1;
  g.power('cannon');
  assert.equal(g.restartLevel(), true);
  assert.equal(g.score, 900);
  assert.equal(g.lives, 2);
  assert.equal(g.level, next);
  assert.equal(g.state, 'ready');
  assert.equal(g.cannon, null);
  assert.equal(g.balls.length, 1);
  g.score += 300;
  g.restartLevel();
  assert.equal(g.score, 900);
});
test('BUG-005: new run resets score and lives; advance preserves totals', () => {
  const g = new Game();
  g.score = 50;
  g.lives = 1;
  g.load(level(), true);
  assert.equal(g.score, 0);
  assert.equal(g.lives, 3);
  g.score = 77;
  g.lives = 2;
  g.load(level(2));
  assert.equal(g.score, 77);
  assert.equal(g.lives, 2);
});
test('Settings: same defaults and validation on loading and backup', async () => {
  const { normalizeSettings, settingsPatch, validSetting, defaults } =
    await load('js/core/settings-schema.js');
  assert.deepEqual(normalizeSettings(null), defaults);
  assert.deepEqual(
    settingsPatch({
      theme: 'light',
      quality: 'broken',
      musicVolume: 2,
      sound: false,
    }),
    { theme: 'light', sound: false },
  );
  assert.equal(normalizeSettings({ musicVolume: 2 }).musicVolume, 1);
  assert.equal(validSetting('__proto__', {}), false);
  assert.equal(validSetting('skin', 'invalid'), false);
  assert.deepEqual(
    backup.validateBackup(
      envelope({
        settings: { theme: 'light', quality: 'broken', sound: false },
      }),
    ),
    { settings: { theme: 'light', sound: false } },
  );
});
test('Input: abort old listeners, keyboard launches once after canvas rebind', async () => {
  const { input } = await load('js/core/input.js');
  globalThis.window = new EventTarget();
  globalThis.document = new EventTarget();
  const g = new Game();
  g.load(level(), true);
  let launches = 0;
  const actions = { canPlay: () => true, launch: () => launches++ };
  const event = () =>
    Object.assign(new Event('keydown', { cancelable: true }), {
      key: 'Enter',
      repeat: false,
    });
  const first = input(new EventTarget(), g, { control: 'relative' }, actions);
  window.dispatchEvent(event());
  first.destroy();
  window.dispatchEvent(event());
  const second = input(new EventTarget(), g, { control: 'relative' }, actions);
  window.dispatchEvent(event());
  second.destroy();
  window.dispatchEvent(event());
  assert.equal(launches, 2);
});
test('Campaign: 100 levels valid, all 10 bosses present', () => {
  let bosses = 0;
  for (let n = 1; n <= 100; n++) {
    const l = level(n);
    assert.equal(validate(l.map).ok, true, `level ${n}`);
    const g = new Game();
    g.load(l, true);
    assert.ok(g.blocks.length);
    if (l.boss) {
      assert.ok(g.boss.alive);
      bosses++;
    }
  }
  assert.equal(bosses, 10);
});
test('Endless: 100 actual generated maps, deterministic with equal seed/skill', async () => {
  const { endlessLevel } = await load('js/ai/endless.js');
  for (const seed of [0, 1, 1837, 4294967295])
    for (let n = 1; n <= 25; n++) {
      const a = endlessLevel(n, seed, 0.4);
      assert.equal(validate(a.map).ok, true, `${seed}/${n}`);
      assert.deepEqual(a, endlessLevel(n, seed, 0.4));
    }
});
test('Endless: fallback service works in Node with no browser Worker', async () => {
  const { prepareEndless } = await load('js/ai/service.js');
  const { endlessLevel } = await load('js/ai/endless.js');
  assert.deepEqual(
    await prepareEndless(2, 1837, 0.4),
    endlessLevel(2, 1837, 0.4),
  );
});
test('Marathon: a cleared row rebuilds using real motor', async () => {
  const g = new Game();
  g.load(getLevel(1, 'marathon', hand, director, 1837), true);
  g.launch();
  for (const b of g.blocks) if (b.row === 0) b.alive = false;
  for (let i = 0; i < 100; i++) g.update(1 / 120);
  assert.ok(g.marathon.wave >= 1);
  assert.ok(g.blocks.some((b) => b.row === 0 && b.alive));
  assert.equal(g.level.marathon, true);
});
test('Real motor: 30 simulated seconds in each game mode, finite state', () => {
  for (const mode of ['campaign', 'endless', 'marathon']) {
    const g = new Game();
    g.load(getLevel(1, mode, hand, director, 1837), true);
    for (let i = 0; i < 3600; i++) {
      if (g.state === 'ready') g.launch();
      if (g.state === 'clear' || g.state === 'over')
        g.load(getLevel(1, mode, hand, director, 1837), true);
      const ball = g.balls[0];
      if (ball) g.move(ball.x);
      g.update(1 / 120);
      assert.ok(Number.isFinite(g.score) && Number.isFinite(g.lives));
      for (const b of g.balls)
        assert.ok([b.x, b.y, b.vx, b.vy].every(Number.isFinite));
    }
  }
});
if (base) {
  test('Baseline parity: campaign level data unchanged for all 100 maps', async () => {
    const old = await load('js/game/levels.js', base);
    for (let n = 1; n <= 100; n++)
      assert.deepEqual(level(n), old.getLevel(n, 'campaign', hand, director));
  });
}
const skiaPath = process.env.BRIKS_SKIA;
if (skiaPath && base) {
  test('Real Canvas raster: Arcade mode pixel parity with 1.9.4', async () => {
    const require = createRequire(import.meta.url);
    const { Canvas } = require(skiaPath);
    const makeCanvas = () => {
      const c = new Canvas(144, 256);
      c.style = {};
      return c;
    };
    globalThis.document = {
      createElement: makeCanvas,
      body: { style: { setProperty() {} }, classList: { toggle() {} } },
    };
    const { CanvasRenderer } = await load('js/render/renderer.js'),
      { CanvasRenderer: OldRenderer } = await load(
        'js/render/renderer.js',
        base,
      ),
      { normalizeSettings } = await load('js/core/settings-schema.js');
    const palettes = json('data/palettes.json');
    let cases = 0;
    for (const palette of Object.keys(palettes))
      for (const quality of ['off', 'low'])
        for (const scenery of ['arcade']) {
          const a = new CanvasRenderer(makeCanvas()),
            b = new OldRenderer(makeCanvas()),
            g = new Game();
          g.load(level(1), true);
          const s = normalizeSettings({
            palette,
            quality,
            scenery,
            lighting: true,
            bloom: true,
            motion: false,
          });
          const m = { x: 0, y: 0, depth: 0, enabled: false };
          a.draw(g, palettes[palette], m, s, 0);
          b.draw(g, palettes[palette], m, s, 0);
          const aa = a.ctx.getImageData(
              0,
              0,
              a.canvas.width,
              a.canvas.height,
            ).data,
            bb = b.ctx.getImageData(0, 0, b.canvas.width, b.canvas.height).data;
          assert.ok(aa.some((v) => v !== 0));
          assert.deepEqual(aa, bb, `${palette}/${quality}/${scenery}`);
          a.dispose();
          b.dispose();
          cases++;
        }
    assert.equal(cases, Object.keys(palettes).length * 2);
    console.log('Canvas raster comparisons:', cases);
  });
}
test('Second pass: sparse arrays rejected without throwing and safely repaired', () => {
  const sparse = ['NNNNNNNNN', , 'NNNNNNNNN'];
  assert.equal(validate(sparse).ok, false);
  assert.equal(validate(repair(sparse)).ok, true);
});
test('Second pass: empty previous storage does not produce unusable recovery export', () => {
  const s = store();
  backup.restoreBackup(envelope({ progress: 2 }), s);
  assert.equal(backup.recoveryBackup(s), null);
});
test('Second pass: import actual main module and all eager dependencies', async () => {
  globalThis.localStorage = store();
  const main = await load('js/main.js');
  assert.equal(typeof main.start, 'function');
});
if (skiaPath) {
  test('Second pass: render swap and lost WebGL context use one transition and dispose old renderer', async () => {
    const { Canvas } = createRequire(import.meta.url)(skiaPath);
    class Surface extends EventTarget {
      constructor() {
        super();
        this.native = new Canvas(144, 256);
        this.style = {};
      }
      getContext(...a) {
        return this.native.getContext(...a);
      }
      cloneNode() {
        return new Surface();
      }
      replaceWith(n) {
        this.replacement = n;
      }
    }
    globalThis.document = { createElement: () => new Surface() };
    const { createRenderController } = await load('js/render/controller.js');
    let canvas = new Surface(),
      disposed = 0,
      renderer = {
        name: 'old',
        dispose() {
          disposed++;
        },
      },
      swaps = 0,
      paused = 0,
      fallback = 0;
    const controller = createRenderController({
      getCanvas: () => canvas,
      getRenderer: () => renderer,
      switchRenderer: (c, r) => {
        canvas = c;
        renderer = r;
        swaps++;
      },
      pause: () => paused++,
      onStatus: () => {},
      onFallback: () => fallback++,
    });
    const candidate = {
        name: 'WebGL',
        dispose() {
          disposed++;
        },
      },
      next = new Surface();
    controller.stage(next, candidate);
    assert.equal(controller.activate(), true);
    assert.equal(controller.activate(), false);
    assert.equal(disposed, 1);
    assert.equal(swaps, 1);
    const loss = new Event('webglcontextlost', { cancelable: true });
    next.dispatchEvent(loss);
    assert.equal(loss.defaultPrevented, true);
    assert.equal(paused, 1);
    assert.equal(fallback, 1);
    assert.equal(swaps, 2);
    assert.equal(disposed, 2);
    assert.equal(renderer.name, 'CANVAS / 2.5D');
    next.dispatchEvent(new Event('webglcontextlost', { cancelable: true }));
    assert.equal(swaps, 2);
  });
}
