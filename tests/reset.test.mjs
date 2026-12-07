import test from 'node:test';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
const root = process.env.BRIKS_ROOT || path.resolve('.');
class Store {
  constructor(entries = {}) {
    this.m = new Map(Object.entries(entries));
  }
  get length() {
    return this.m.size;
  }
  key(i) {
    return [...this.m.keys()][i] ?? null;
  }
  getItem(k) {
    return this.m.get(k) ?? null;
  }
  setItem(k, v) {
    this.m.set(k, String(v));
  }
  removeItem(k) {
    this.m.delete(k);
  }
}
const fixture = () =>
  new Store({
    'briks.settings': JSON.stringify({
      theme: 'light',
      sound: false,
      skin: 'zero',
      sfxVolume: 0.2,
    }),
    'briks.endlessSeedMode': '"fixed"',
    'briks.progress': '95',
    'briks.records': '{"1":3}',
    'briks.best': '45000',
    'briks.arcade': '{"runs":10}',
    'briks.telemetry': '{"history":[1]}',
    'briks.skill': '.8',
    'briks.endlessProfile': '{}',
    'briks.endlessBest': '20',
    'briks.marathonBest': '1000',
    'briks.lastEndlessSeed': '123',
    'briks.recovery': '{}',
    'briks.future': '1',
    'other.app': 'keep',
  });
globalThis.localStorage = fixture();
const mod = await import(pathToFileURL(root + '/js/core/storage.js'));
const { resetData, RESET_KEY, write, read } = mod;
const { normalizeSettings, defaults } = await import(
  pathToFileURL(root + '/js/core/settings-schema.js')
);
const { normalize, seedLegacy } = await import(
  pathToFileURL(root + '/js/game/arcade.js')
);
const { normalizeTelemetry } = await import(
  pathToFileURL(root + '/js/game/telemetry.js')
);
test('game reset keeps preferences only and removes unlockable skin', () => {
  const s = fixture();
  resetData('game', s);
  assert.deepEqual(JSON.parse(s.getItem('briks.settings')), {
    theme: 'light',
    sound: false,
    skin: 'classic',
    sfxVolume: 0.2,
  });
  assert.equal(s.getItem('briks.endlessSeedMode'), '"fixed"');
  assert.deepEqual(
    [...s.m.keys()].sort(),
    ['briks.settings', 'briks.endlessSeedMode', RESET_KEY, 'other.app'].sort(),
  );
});
test('factory reset removes all BRIKS data except generation marker; leaves other apps untouched', () => {
  const s = fixture();
  resetData('all', s);
  assert.deepEqual([...s.m.keys()].sort(), [RESET_KEY, 'other.app'].sort());
  assert.deepEqual(
    normalizeSettings(JSON.parse(s.getItem('briks.settings') || '{}')),
    defaults,
  );
});
test('empty reset returns to level one, zero scores, counters, no history', () => {
  globalThis.localStorage = fixture();
  resetData('all');
  assert.equal(read('progress', 1), 1);
  assert.equal(read('best', 0), 0);
  const a = seedLegacy(
    normalize(read('arcade', {})),
    read('records', {}),
    read('endlessProfile', {}),
    read('best', 0),
  );
  assert.equal(a.score, 0);
  assert.equal(a.runs, 0);
  assert.deepEqual(a.unlocked, {});
  assert.deepEqual(normalizeTelemetry(read('telemetry', {})).history, []);
});
test('stale writer cannot resurrect progress; new page can save', async () => {
  globalThis.localStorage = fixture();
  resetData('game');
  assert.equal(write('best', 50000), false);
  assert.equal(read('best', 0), 0);
  const fresh = await import(
    pathToFileURL(root + '/js/core/storage.js').href + '?newpage'
  );
  assert.equal(fresh.write('best', 100), true);
  assert.equal(read('best', 0), 100);
});
test('failed deletion rolls back all data', () => {
  const s = fixture();
  const before = [...s.m].sort();
  const remove = s.removeItem.bind(s);
  s.removeItem = (k) => {
    if (k === 'briks.arcade') throw Error('denied');
    remove(k);
  };
  assert.throws(() => resetData('all', s), /Se conservaron/);
  assert.deepEqual([...s.m].sort(), before);
});
test('failed marker write rolls back settings and progress', () => {
  const s = fixture();
  const before = [...s.m].sort();
  const set = s.setItem.bind(s);
  s.setItem = (k, v) => {
    if (k === RESET_KEY) throw Error('quota');
    set(k, v);
  };
  assert.throws(() => resetData('game', s), /Se conservaron/);
  assert.deepEqual([...s.m].sort(), before);
});
test('invalid kind leaves data unchanged', () => {
  const s = fixture();
  const before = [...s.m];
  assert.throws(() => resetData('typo', s));
  assert.deepEqual([...s.m], before);
});
test('successive resets use distinct generations', () => {
  const s = fixture();
  resetData('game', s);
  const first = s.getItem(RESET_KEY);
  resetData('all', s);
  assert.notEqual(s.getItem(RESET_KEY), first);
});
