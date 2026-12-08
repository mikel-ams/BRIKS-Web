import { archiveResult } from './daily-calendar.js';
import { generate } from '../ai/level-gen.js';
import { validate } from '../ai/validator.js';
import { stars } from './scoring.js';

export const DAILY_DIFFICULTY = 0.55;
export const dailyDate = (date = new Date()) => new Date(date).toISOString().slice(0, 10);
export const dailySeed = (date = new Date()) => Number(dailyDate(date).replaceAll('-', ''));
const FALLBACK = Object.freeze(['NNN...NNN','..R...R..','NNN...NNN']);
export function dailyLevel(date = new Date(), fallback = FALLBACK) {
  const day = dailyDate(date), seed = dailySeed(date);
  let map;
  for (let i = 0; i < 20; i++) {
    const candidate = generate(seed + i, DAILY_DIFFICULTY);
    if (validate(candidate).ok) { map = candidate; break; }
  }
  map ??= [...(validate(fallback).ok ? fallback : FALLBACK)];
  return { n: 1, ch: seed % 10, d: DAILY_DIFFICULTY, seed, date: day, map, boss: false, mutator: 'none', daily: true, pattern: 'RETO DIARIO', rhythm: 'steady' };
}
export function dailyAvailable(previous, date = dailyDate()) {
  // Also refuse a date earlier than the last attempted day after clock rollback.
  return !previous?.played || previous.date < date;
}
export function reserveDaily(persistence, level, date = dailyDate()) {
  if (level.date !== date || !dailyAvailable(persistence.readMode('daily', null), date)) return false;
  const previous = persistence.readMode('daily', null);
  if (previous?.played && previous.date < date && !reconcileDaily(persistence, readDailyResult(previous))) return false;
  const record = { date, played: true, status: 'started', seed: level.seed, stars: 0, lost: 0, score: 0, blocks: 0, time: 0 };
  return persistence.saveMode('daily', record);
}
export async function withDailyLock(action) {
  // Web Locks serialize tabs on supported origins; synchronous read/write is the fallback.
  const locks = globalThis.navigator?.locks;
  return locks?.request ? locks.request('briks.daily.attempt', action) : action();
}
const COLORS = ['🟥','🟨','🟩','🟦','🟪','🟧'];
export function formatResult(result, colors = []) {
  const line = colors.slice(0, 80).map(c => COLORS[c] || COLORS[0]).join('');
  const losses = '⬜'.repeat(Math.min(12, result.lost || 0));
  const header = `BRIKS · ${result.archive ? 'RETO HISTÓRICO' : 'RETO DIARIO'} ${result.date} UTC\n${'★'.repeat(result.stars || 0)}${'☆'.repeat(3-(result.stars || 0))} · ${result.status === 'clear' ? 'COMPLETADO' : result.status === 'over' ? 'NO COMPLETADO' : 'ABANDONADO'}\n${result.score || 0} puntos · ${result.lost || 0} ${(result.lost || 0) === 1 ? 'vida perdida' : 'vidas perdidas'} · ${result.blocks || 0} ${(result.blocks || 0) === 1 ? 'bloque' : 'bloques'}\n`;
  // Count UTF-16 units (also within a 280-code-point limit); never cut a surrogate pair.
  const chars = Array.from(line + losses);
  let tail = '';
  for (const ch of chars) { if ((header + tail + ch).length > 279) break; tail += ch; }
  return header + tail + (tail.length < line.length + losses.length ? '…' : '');
}
export function dailySummary(r) {
  return `${r.date} UTC · ${r.status === 'clear' ? 'COMPLETADO' : r.status === 'over' ? 'NO COMPLETADO' : 'INTENTO CONSUMIDO'} · ${r.stars || 0}/3 estrellas · ${r.score || 0} puntos · ${r.blocks || 0} ${(r.blocks || 0) === 1 ? 'bloque' : 'bloques'} · ${r.lost || 0} ${(r.lost || 0) === 1 ? 'vida perdida' : 'vidas perdidas'} · ${Math.floor(r.time || 0)} s`;
}
export function readDailyResult(record) {
  if (!record) return { date: dailyDate(), status: 'abandoned', stars: 0, lost: 0, score: 0, blocks: 0, time: 0 };
  if (record.status !== 'started') return record;
  const result = { ...record, status: 'abandoned' };
  result.share = formatResult(result);
  return result;
}
export async function copyDailyResult(r) {
  try { await navigator.clipboard.writeText(r.share || formatResult(r)); return true; } catch { return false; }
}
export function currentStreak(previous = {}, date = dailyDate()) {
  const yesterday = new Date(Date.parse(date + 'T00:00:00Z') - 86400000).toISOString().slice(0, 10);
  return previous.lastDate === date || previous.lastDate === yesterday ? previous.current || 0 : 0;
}
export function updateStreak(previous = {}, result) {
  if (result.status !== 'clear' || (previous.lastDate && previous.lastDate >= result.date)) return previous;
  const yesterday = new Date(Date.parse(result.date + 'T00:00:00Z') - 86400000).toISOString().slice(0,10);
  const current = previous.lastDate === yesterday ? (previous.current || 0) + 1 : 1;
  return { current, best: Math.max(current, previous.best || 0), lastDate: result.date, completed: (previous.completed || 0) + 1, threeStars: (previous.threeStars || 0) + Number(result.stars === 3) };
}
export function reconcileDaily(persistence, record = persistence.readMode('daily', null)) {
  if (!record?.played || record.status === 'started') return true;
  let streakSaved = true;
  if (record.status === 'clear' && !record.archive) {
    const previous = persistence.readMode('dailyStreak', {}) || {};
    const next = updateStreak(previous, record);
    streakSaved = next === previous || persistence.saveMode('dailyStreak', next);
  }
  const archived = archiveResult(persistence, record);
  return streakSaved && archived;
}
export function finishDaily({ game, run, persistence }, status) {
  if (!run) return;
  if (run.result) {
    if (!run.archiveSaved) {
      const current = persistence.readMode('daily', null);
      run.archiveSaved = !run.result.archive && current?.date === run.result.date
        ? reconcileDaily(persistence, current) : archiveResult(persistence, run.result);
    }
    return run.result;
  }
  const level = game.level;
  if (!level?.daily) return;
  const broken = game.blocks.filter(b => !b.alive);
  const result = run.pendingResult || { date: level.date, seed: level.seed, played: true, status, stars: status === 'clear' ? stars(game.lost, game.time) : 0,
    lost: game.lost, score: game.score, blocks: broken.length, time: game.time };
  if (!run.pendingResult) result.share = formatResult(result, broken.map(b => b.color));
  run.pendingResult = result;
  if (level.archive) {
    result.archive = true;
    result.share = formatResult(result, broken.map(b => b.color));
    run.archiveSaved = archiveResult(persistence, result);
    run.result = result;
    return result;
  }
  const current = persistence.readMode('daily', null);
  // A previous-day run cannot overwrite a newer attempt. Keep its in-session result.
  if (current?.date === result.date && current.status === 'started') {
    if (!persistence.saveMode('daily', result)) return;
    run.archiveSaved = reconcileDaily(persistence, result);
  } else if (current?.date <= result.date || !current) return;
  else run.archiveSaved = archiveResult(persistence, result);
  run.result = result;
  return result;
}
