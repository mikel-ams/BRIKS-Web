import { updateMonthly } from './daily-trophies.js';
const dailyDate = (date = new Date()) => new Date(date).toISOString().slice(0,10);
export const ARCHIVE_DAYS = 365;
const DAY = 86400000;
export const shiftDate = (date, days) => new Date(Date.parse(date + 'T00:00:00Z') + days * DAY).toISOString().slice(0,10);
export function archivedDate(date, today = dailyDate()) {
  return typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(date)) && dailyDate(date) === date && date >= shiftDate(today, -ARCHIVE_DAYS) && date < today;
}
export function archiveResult(persistence, result) {
  if (!result?.date || !result.played) return false;
  const history = persistence.readMode('dailyHistory', {}) || {};
  const old = history[result.date];
  const rank = r => [Number(r.status === 'clear'), r.stars || 0, r.score || 0, -(r.time || 0)];
  const a = rank(result), b = old ? rank(old) : [];
  const first = a.findIndex((v,i) => v !== b[i]);
  if (!old || (first >= 0 && a[first] > b[first])) history[result.date] = result;
  const entries = Object.entries(history).sort(([a],[b]) => b.localeCompare(a));
  const newest = entries[0]?.[0] || result.date;
  const saved=persistence.saveMode('dailyHistory', Object.fromEntries(entries.filter(([d]) => d >= shiftDate(newest, -ARCHIVE_DAYS)).slice(0, ARCHIVE_DAYS+1)));
  if (!saved) return false;
  const results = [...Object.values(history), result];
  const masks = updateMonthly(persistence, results);
  return results.every(r => r.status !== 'clear' ||
    Boolean((masks[r.date.slice(0,7)] || 0) & (1 << (Number(r.date.slice(8))-1))));
}
export function calendarRecord(persistence, date, history = persistence.readMode('dailyHistory', {}), last = persistence.readMode('daily', null)) {
  const archived = history?.[date];
  return archived || (last?.date === date ? (last.status === 'started' ? {...last, status: 'abandoned'} : last) : null);
}
export function monthCells(month, today = dailyDate()) {
  const first = new Date(month + '-01T00:00:00Z');
  const start = (first.getUTCDay()+6)%7;
  const days = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth()+1,0)).getUTCDate();
  return Array.from({length:start+days},(_,i)=> i<start ? null : {date: shiftDate(month+'-01',i-start), day:i-start+1, available: archivedDate(shiftDate(month+'-01',i-start),today)});
}
export function shiftMonth(month, amount) {
  const d = new Date(month+'-01T00:00:00Z');
  d.setUTCMonth(d.getUTCMonth()+amount);
  return d.toISOString().slice(0,7);
}

// Continue backwards from the just-played date, then wrap to newer pending dates.
export function nextPendingDaily(persistence, played, today = dailyDate()) {
  const history=persistence.readMode('dailyHistory',{})||{}, last=persistence.readMode('daily',null);
  const dates=Array.from({length:ARCHIVE_DAYS},(_,i)=>shiftDate(today,-i-1));
  const start=dates.indexOf(played), order=start<0?dates:[...dates.slice(start+1),...dates.slice(0,start)];
  return order.find(d=>calendarRecord(persistence,d,history,last)?.status!=='clear')||null;
}
