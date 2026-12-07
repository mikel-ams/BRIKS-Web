import { validGhostCollection } from '../game/ghost-codec.js';
// Bounded save contracts for the expansion, including monthly and ghost records.
export const MODE_SAVE_KEYS = Object.freeze([
  'bossrushBest', 'bossrushBestBoss', 'bossrushStats',
  'daily', 'dailyHistory', 'dailyMonths', 'dailyStreak', 'timeattackBest', 'timeattackRuns',
  'timeattackStats', 'ghostStats', 'ghostRecords',
]);
const number = v => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1e12;
const count = v => number(v) && Number.isInteger(v);
const object = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const date = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) &&
  Number.isFinite(Date.parse(v + 'T00:00:00Z')) && new Date(v + 'T00:00:00Z').toISOString().slice(0,10) === v;
const stats = v => object(v) && Object.keys(v).length <= 100 && Object.entries(v).every(([k,x]) => /^[a-zA-Z][\w.:-]{0,59}$/.test(k) && !['constructor','prototype'].includes(k) && number(x));
export function validModeSave(key, v) {
  switch (key) {
    case 'bossrushBest': return number(v);
    case 'bossrushBestBoss': return count(v) && v <= 10;
    case 'timeattackBest':
    case 'timeattackRuns': return count(v);
    case 'bossrushStats':
    case 'timeattackStats':
    case 'ghostStats': return stats(v);
    case 'ghostRecords': return validGhostCollection(v);
    case 'dailyMonths': return object(v) && Object.keys(v).length <= 1200 && Object.entries(v).every(([k,x]) => /^\d{4}-(0[1-9]|1[0-2])$/.test(k) && count(x) && x < 2**new Date(Date.UTC(Number(k.slice(0,4)),Number(k.slice(5)),0)).getUTCDate());
    case 'dailyHistory':
      return object(v) && Object.keys(v).length <= 366 && Object.entries(v).every(([k,r]) => date(k) && r?.date === k && validModeSave('daily', r));
    case 'daily':
      return object(v) && date(v.date) && typeof v.played === 'boolean' &&
        Object.entries(v).every(([k,x]) => {
          if (k === 'date' || k === 'played') return true;
          if (k === 'archive') return typeof x === 'boolean';
          if (k === 'status') return ['started','clear','over','abandoned'].includes(x);
          if (k === 'stars') return count(x) && x <= 3;
          if (k === 'seed') return count(x) && x <= 0xffffffff;
          if (k === 'lost' || k === 'score' || k === 'blocks') return count(x);
          if (k === 'time') return number(x);
          if (k === 'share') return typeof x === 'string' && x.length <= 280;
          return false;
        });
    case 'dailyStreak':
      return object(v) && count(v.current) && count(v.best) && v.current <= v.best &&
        (v.lastDate === null || date(v.lastDate)) &&
        Object.entries(v).every(([k,x]) => ['current','best','lastDate'].includes(k) || (['completed','threeStars'].includes(k) && count(x)));
    default: return false;
  }
}
