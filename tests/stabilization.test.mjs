import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPersistence } from '../js/app/persistence.js';
import { dailyLevel, finishDaily, reserveDaily, reconcileDaily } from '../js/game/daily.js';
import { activeModal } from '../js/core/input.js';
import { Game } from '../js/engine/physics.js';
import { restoreBackup } from '../js/core/backup.js';
import { RESET_KEY } from '../js/core/storage.js';
import { updateBalls } from '../js/engine/ball.js';

class Store {
  constructor(entries = {}) { this.data = new Map(Object.entries(entries)); }
  getItem(key) { return this.data.get(key) ?? null; }
  setItem(key, value) { this.data.set(key, String(value)); }
  removeItem(key) { this.data.delete(key); }
  get length() { return this.data.size; }
  key(i) { return [...this.data.keys()][i] ?? null; }
}
const backup = { format: 'briks-save', version: 1, data: { progress: 50 } };
test('restore invalidates an existing writer and allows a newly loaded session', async () => {
  globalThis.localStorage = new Store({'briks.progress':'20'});
  const stale = await import('../js/core/storage.js?restore-stale');
  restoreBackup(backup);
  assert.ok(localStorage.getItem(RESET_KEY));
  assert.equal(stale.write('progress', 20), false);
  assert.equal(localStorage.getItem('briks.progress'), '50');
  const fresh = await import('../js/core/storage.js?restore-fresh');
  assert.equal(fresh.write('progress', 51), true);
  assert.equal(localStorage.getItem('briks.progress'), '51');
});
test('restore rolls back live data and marker if the generation cannot be written', () => {
  const store = new Store({'briks.progress':'20', [RESET_KEY]:'old'});
  const original = store.setItem.bind(store);
  store.setItem = (key, value) => { if (key === RESET_KEY) throw Error('denied'); original(key, value); };
  assert.throws(() => restoreBackup(backup, store), /Se conservaron/);
  assert.equal(store.getItem('briks.progress'), '20');
  assert.equal(store.getItem(RESET_KEY), 'old');
  assert.equal(JSON.parse(store.getItem('briks.recovery')).progress, '20');
});
test('storage retries a transient write and reports persistent errors until recovery', async () => {
  const store = globalThis.localStorage = new Store();
  const original = store.setItem.bind(store);
  let failures = 1;
  store.setItem = (key, value) => { if (failures-- > 0) throw Error('quota'); original(key, value); };
  const storage = await import('../js/core/storage.js?failure-recovery');
  assert.equal(storage.write('settings', {sound:false}), true);
  assert.deepEqual(storage.storageFailures(), []);
  failures = 2;
  assert.equal(storage.write('settings', {sound:true}), false);
  assert.deepEqual(storage.storageFailures(), ['write:settings']);
  assert.equal(storage.write('settings', {sound:true}), true);
  assert.deepEqual(storage.storageFailures(), []);
});
function memory() {
  const data = {}, denied = new Set();
  const persistence = createPersistence({read: (k,v) => structuredClone(data[k] ?? v), write: (k,v) => { if (denied.has(k)) return false; data[k] = structuredClone(v); return true; }});
  return {data, denied, persistence};
}
const day = '2028-02-29';
const tomorrow = '2028-03-01';
function started() {
  const ctx = memory(), game = new Game(), run = {};
  const level = dailyLevel(day);
  assert.equal(reserveDaily(ctx.persistence, level, day), true);
  game.load(level, true); game.score = 1234; game.time = 10;
  return {...ctx, game, run};
}
test('daily repairs a failed streak on next record, exactly once', () => {
  const ctx = started(); ctx.denied.add('dailyStreak');
  finishDaily(ctx, 'clear');
  assert.equal(ctx.data.daily.status, 'clear');
  assert.equal(ctx.data.dailyStreak, undefined);
  assert.equal(ctx.run.archiveSaved, false);
  ctx.denied.clear();
  finishDaily(ctx, 'clear'); finishDaily(ctx, 'clear');
  assert.equal(ctx.data.dailyStreak.completed, 1);
  assert.equal(ctx.data.dailyStreak.threeStars, 1);
  assert.equal(ctx.run.archiveSaved, true);
});
test('daily recovery survives reload and prevents next-day overwrite while writes fail', () => {
  const ctx = started(); ctx.denied.add('dailyStreak'); ctx.denied.add('dailyMonths');
  finishDaily(ctx, 'clear');
  assert.equal(reconcileDaily(ctx.persistence), false);
  assert.equal(reserveDaily(ctx.persistence, dailyLevel(tomorrow), tomorrow), false);
  assert.equal(ctx.data.daily.date, day);
  ctx.denied.clear();
  assert.equal(reconcileDaily(ctx.persistence), true);
  assert.equal(reconcileDaily(ctx.persistence), true);
  assert.equal(ctx.data.dailyStreak.completed, 1);
  assert.equal(ctx.data.dailyMonths['2028-02'], 2 ** 28);
  assert.equal(reserveDaily(ctx.persistence, dailyLevel(tomorrow), tomorrow), true);
  assert.equal(ctx.data.dailyHistory[day].status, 'clear');
});
test('daily retries a failed authoritative result with the original score and status', () => {
  const ctx = started(); ctx.denied.add('daily');
  finishDaily(ctx, 'clear');
  assert.equal(ctx.data.daily.status, 'started');
  ctx.denied.clear(); ctx.game.score = 9999;
  finishDaily(ctx, 'over');
  assert.equal(ctx.data.daily.score, 1234);
  assert.equal(ctx.data.daily.status, 'clear');
  assert.equal(ctx.data.dailyStreak.completed, 1);
});
test('modal resolution prefers active dialog and otherwise the last opened DOM dialog', () => {
  const settings = {id:'settings'}, reset = {id:'resetDialog'};
  const doc = {querySelectorAll: () => [settings, reset], activeElement:{closest: () => reset}};
  assert.equal(activeModal(doc), reset);
  doc.activeElement = null;
  assert.equal(activeModal(doc), reset);
  doc.querySelectorAll = () => [];
  assert.equal(activeModal(doc), null);
});
test('a zero or invalid velocity does not leave a launched ball stuck in place', () => {
  for (const [vx,vy] of [[0,0],[NaN,Infinity]]) {
    const game = new Game(); game.load(dailyLevel(day), true); game.launch();
    const ball = game.balls[0], y = ball.y;
    ball.vx = vx; ball.vy = vy;
    updateBalls(game, 1/120, {clearFire(){},tickFire(){},kickPaddle(){}});
    assert.ok(Number.isFinite(ball.vx) && Number.isFinite(ball.vy));
    assert.ok(ball.y < y);
    assert.ok(Math.abs(ball.vx) > 0);
  }
});
