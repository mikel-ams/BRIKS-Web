// Bounded local telemetry. Legacy counters remain untouched; this starts at 1.12.1.
import { LEGACY_MODE_IDS, EXPANSION_MODE_IDS, MODE_IDS as modes } from '../config/modes.js';
const num = (v) => (Number.isFinite(v) && v >= 0 ? Math.min(v, 1e12) : 0);
const object = (v) =>
  v && typeof v === 'object' && !Array.isArray(v) ? v : {};
const cleanMap = (v, max = 180) =>
  Object.fromEntries(
    Object.entries(object(v))
      .filter(
        ([k, x]) => /^[\w.:-]{1,60}$/.test(k) && Number.isFinite(x) && x >= 0,
      )
      .slice(0, max)
      .map(([k, x]) => [k, num(x)]),
  );
export function normalizeTelemetry(v) {
  v = object(v);
  return {
    since:
      typeof v.since === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v.since)
        ? v.since
        : new Date().toISOString().slice(0, 10),
    modes: Object.fromEntries(
      [...LEGACY_MODE_IDS, ...EXPANSION_MODE_IDS.filter(k => Object.hasOwn(object(v.modes), k))].map((k) => [k, cleanMap(v.modes?.[k], 300)]),
    ),
    bosses: Object.fromEntries(
      Array.from({ length: 10 }, (_, i) => [i, cleanMap(v.bosses?.[i], 40)]),
    ),
    levels: Object.fromEntries(
      Object.entries(object(v.levels))
        .filter(([k]) => /^(?:[1-9]|[1-9]\d|100)$/.test(k))
        .map(([k, x]) => [k, cleanMap(x, 12)]),
    ),
    days: Object.fromEntries(
      Object.entries(object(v.days))
        .filter(([k]) => /^\d{4}-\d{2}-\d{2}$/.test(k))
        .sort()
        .slice(-365)
        .map(([k, x]) => [k, cleanMap(x, 8)]),
    ),
    history: Array.isArray(v.history)
      ? v.history
          .filter(
            (x) =>
              x &&
              modes.includes(x.mode) &&
              ['clear', 'over', 'restart', 'abandoned'].includes(x.result),
          )
          .slice(-100)
          .map((x) => ({
            mode: x.mode,
            result: x.result,
            n: num(x.n),
            time: num(x.time),
            score: num(x.score),
            date: String(x.date || '').slice(0, 10),
          }))
      : [],
  };
}
const inc = (o, k, n = 1) => {
  if (Number.isFinite(n) && n >= 0) o[k] = num((o[k] || 0) + n);
};
const max = (o, k, n) => {
  o[k] = Math.max(o[k] || 0, num(n));
};
const day = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
export class Telemetry {
  constructor(v) {
    this.data = normalizeTelemetry(v);
    this.active = null;
    this.dayKey = '';
    this.dayClock = 0;
  }
  start(g, mode, seedMode) {
    if (!modes.includes(mode)) { this.active = null; return; }
    this.active = {
      mode,
      n: g.level.n,
      score: g.score,
      seedMode,
      boss: g.boss?.id,
      bossWon: false,
    };
    const m = (this.data.modes[mode] ??= {});
    inc(m, 'attempts');
    if (mode === 'endless') inc(m, 'attempts.' + seedMode);
    if (mode === 'campaign')
      inc((this.data.levels[g.level.n] ??= {}), 'attempts');
    if (g.boss) inc(this.data.bosses[g.boss.id], 'attempts');
  }
  event(e, detail, g) {
    const a = this.active;
    if (!a) return;
    const m = this.data.modes[a.mode],
      b = a.boss === undefined ? null : this.data.bosses[a.boss];
    if (
      [
        'launch',
        'bounce',
        'hit',
        'break',
        'lost',
        'power',
        'powerMiss',
        'penalty',
        'cannonShot',
        'tracerShot',
        'tracerBreak',
        'laserShot',
        'explosion',
        'thunder',
        'fireHit',
        'enemyShot',
        'enemyHit',
        'enemyBlocked',
        'enemyDodged',
        'bossGuard',
        'bossPhase',
        'bossDefeat',
        'marathonRebuild',
        'guard',
        'powerStrike',
      ].includes(e)
    ) {
      inc(m, e);
      if (typeof detail === 'string' && /^[\w:-]{1,30}$/.test(detail))
        inc(m, e + '.' + detail);
    }
    if (e === 'surfaceBounce') inc(m, 'surface.' + detail);
    if (e === 'break') {
      inc(m, 'combo.sum', g.combo);
      inc(m, 'combo.samples');
      inc(m, 'combo.band.' + Math.min(8, g.combo));
    }
    if (e === 'bonus' && ['block', 'penalty'].includes(detail?.kind)) {
      inc(m, 'bonus.points', detail.amount);
      inc(m, 'bonus.' + detail.kind, detail.amount);
    }
    if (e === 'capsuleCaught') inc(m, 'caught.' + detail);
    if (e === 'cannonHit') inc(m, 'cannonHit');
    if (e === 'laserHit') inc(m, 'laserHit');
    if (e === 'bossDamage') {
      inc(m, 'damage', detail.amount);
      inc(m, 'direction.' + detail.side);
      if (b) {
        inc(b, 'damage', detail.amount);
        inc(b, detail.side);
      }
    }
    if (
      b &&
      [
        'enemyShot',
        'enemyHit',
        'enemyBlocked',
        'enemyDodged',
        'bossGuard',
        'bossPhase',
      ].includes(e)
    )
      inc(b, e);
    if (e === 'bossDefeat' && b && !a.bossWon) {
      a.bossWon = true;
      inc(b, 'wins');
      if (!g.lost) inc(b, 'perfect');
      b.bestTime = b.bestTime ? Math.min(b.bestTime, g.boss.t) : g.boss.t;
    }
    max(m, 'combo', g.maxCombo);
  }
  tick(g, dt) {
    const a = this.active;
    if (!a || g.state !== 'play' || g.bossDeath) return;
    const m = this.data.modes[a.mode];
    inc(m, 'seconds', dt);
    this.dayClock -= dt;
    if (!this.dayKey || this.dayClock <= 0) {
      this.dayClock = 1;
      this.dayKey = day();
      const keys = Object.keys(this.data.days).sort();
      for (const k of keys.slice(0, -364))
        if (!this.data.days[this.dayKey]) delete this.data.days[k];
    }
    const d = (this.data.days[this.dayKey] ??= {});
    inc(d, a.mode, dt);
    inc(m, 'input.' + (g.inputMethod || 'keyboard'), dt);
    inc(
      m,
      'distance',
      g.balls.reduce(
        (n, b) => n + (b.stuck ? 0 : Math.hypot(b.vx, b.vy) * dt),
        0,
      ),
    );
    max(m, 'balls', g.balls.length);
    max(m, 'speed', g.speed);
    for (const k of ['invert', 'freeze'])
      if (g.effects[k]) inc(m, 'seconds.' + k, dt);
    if (g.jam > 0) inc(m, 'seconds.jam', dt);
  }
  finish(result, g) {
    const a = this.active;
    if (!a) return;
    this.active = null;
    const m = this.data.modes[a.mode],
      score = Math.max(0, g.score - a.score);
    inc(m, result);
    inc(m, 'points', score);
    max(m, 'record', g.score);
    max(m, 'survival', g.time);
    if (a.mode === 'marathon') max(m, 'waves', g.marathon?.wave || 0);
    if (a.mode === 'endless') {
      inc(m, result + '.' + a.seedMode);
      if (result === 'clear') {
        max(m, 'bestLevel.' + a.seedMode, a.n);
        if (g.level.pattern)
          inc(
            m,
            'pattern.' +
              String(g.level.pattern)
                .normalize('NFD')
                .replace(/[^a-zA-Z0-9]/g, ''),
          );
      }
    }
    if (a.mode === 'campaign') {
      const l = this.data.levels[a.n];
      inc(l, result);
      if (result === 'clear')
        l.bestTime = l.bestTime ? Math.min(l.bestTime, g.time) : g.time;
    }
    if (a.boss !== undefined && !a.bossWon)
      inc(this.data.bosses[a.boss], result === 'over' ? 'losses' : 'abandoned');
    this.data.history.push({
      mode: a.mode,
      n: a.n,
      result,
      time: Math.round(g.time),
      score,
      date: day(),
    });
    this.data.history = this.data.history.slice(-100);
  }
}
