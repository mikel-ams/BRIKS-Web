import { currentStreak } from '../game/daily.js';
import { EXPANSION_MODE_IDS } from '../config/modes.js';
import { t } from '../i18n/t.js';
import { dropdown } from './controls.js';
import { ACHIEVEMENTS, SKINS } from '../game/arcade.js';
import {
  makeBackup,
  restoreBackup,
  validateBackup,
  recoveryBackup,
} from '../core/backup.js';
import { createBadge } from './achievement-badges.js';
import { dialog } from './menus.js';
const el = (tag, cls, text) => {
  let e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};
export function arcadeUI({
  data,
  telemetry = () => ({
    modes: {},
    bosses: {},
    levels: {},
    days: {},
    history: [],
  }),
  settings,
  set,
  save,
  home,
  playMenu = home,
  readMode = (_, fallback) => fallback,
  beforeReload,
  dailyTrophies,
}) {
  function hub() {
    dialog('ARCADE', t('s0145'), [
      ['LOGROS', () => achievements(0), true],
      ...(dailyTrophies ? [['TROFEOS · RETO DIARIO', () => dailyTrophies(hub)]] : []),
      [t('s0146'), statsMenu],
      ['COPIA DE SEGURIDAD', backup],
      [
        t('s0147'),
        () => dialog('BRIKS / AMS', t('s0148'), [['VOLVER', hub, true]]),
      ],
      ['VOLVER', home],
    ]);
  }
  function page(title, desc, list, index, size, render, again, backTo = hub) {
    const d = dialog(title, desc, []),
      group = el('div', 'arcade-list continuous-list');
    for (const item of list) group.append(render(item));
    d.append(group);
    let back = el('button', '', 'VOLVER');
    back.onclick = backTo;
    d.append(back);
    return d;
  }
  function skins(i, backTo = hub) {
    let a = data(),
      d = page(
        'SKINS',
        `${SKINS.filter((s) => !s.unlock || a.unlocked[s.unlock]).length}/9 ${t('s0303')}`,
        SKINS,
        i,
        3,
        (s) => {
          let unlocked = !s.unlock || a.unlocked[s.unlock],
            row = el('button', 'skin-row');
          row.disabled = !unlocked;
          let art = el('span', 'skin-preview');
          art.style.setProperty('--skin-color', s.paddle || '#ffcc55');
          art.style.setProperty('--ball-color', s.ball || '#fff7d1');
          art.append(el('i'), el('b'));
          let text = el('span', 'skin-copy');
          text.append(
            el('strong', '', s.name),
            el(
              'small',
              '',
              unlocked
                ? settings.skin === s.id
                  ? 'EQUIPADA'
                  : 'DISPONIBLE'
                : ACHIEVEMENTS.find((x) => x.id === s.unlock).desc,
            ),
          );
          row.append(art, text);
          row.onclick = () => {
            set('skin', s.id);
            skins(i, backTo);
          };
          return row;
        },
        skins,
        backTo,
      );
  }
  function achievements(i) {
    let a = data();
    page(
      'LOGROS',
      `${Object.keys(a.unlocked).length}/${ACHIEVEMENTS.length} · logros desbloqueados`,
      ACHIEVEMENTS,
      i,
      5,
      (x) => {
        let row = el(
          'div',
          'achievement-row achievement-card' +
            (a.unlocked[x.id] ? ' unlocked' : ' locked'),
        );
        row.append(createBadge(x.id, !!a.unlocked[x.id], 52));
        let copy = el('span', 'achievement-copy');
        copy.append(el('strong', '', x.name), el('small', '', x.desc));
        row.append(copy);
        let state = el('span', 'achievement-state');
        state.setAttribute('role', 'img');
        state.setAttribute(
          'aria-label',
          a.unlocked[x.id] ? 'Desbloqueado' : 'Bloqueado',
        );
        state.innerHTML = a.unlocked[x.id]
          ? '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="m5 12 4 4 10-10" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>'
          : `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M7 10V8a5 5 0 0 1 10 0v2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><rect x="5" y="10" width="14" height="11" rx="2.4" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="12" cy="15.5" r="1.3" fill="currentColor"/></svg>`;
        row.append(state);
        return row;
      },
      achievements,
    );
  }
  function statsMenu() {
    dialog(t('s0146'), t('s0150'), [
      ['NORMALES', () => normalStats(), true],
      ['GEEKS', () => geekStats()],
      ['VOLVER', hub],
    ]);
  }
  function stats() {
    statsMenu();
  }
  const MODE_OPTIONS = [
    ['global', 'Global'],
    ['campaign', t('s0113')],
    ['endless', 'Infinito'],
    ['marathon', 'Modo Marathon'],
    ['timeattack', 'Contrarreloj'],
    ['daily', 'Reto diario'],
    ['bossrush', 'Boss Rush'],
    ['ghost','Fantasma'],
  ];
  const modeOptions = () => [...MODE_OPTIONS, ...EXPANSION_MODE_IDS.flatMap(id => !MODE_OPTIONS.some(([k]) => k === id) && Object.hasOwn(telemetry().modes || {}, id) ? [[id, t('mode.' + id)]] : [])];
  const BOSS_NAMES = [
    'Bit Guard',
    'Crusher',
    'Reactor X',
    'Iron Wall',
    'Orbit King',
    'Mirage',
    'Ghost Core',
    'Glitch',
    'Overlord',
    'Zero Prime',
  ];
  const GEEK_LABELS = {
    seconds: 'Tiempo activo (min)',
    attempts: 'Intentos de nivel',
    clear: 'Completados',
    over: 'Derrotas',
    restart: 'Reinicios',
    abandoned: 'Abandonos',
    points: 'Puntos acumulados',
    'bonus.points': 'Bonificaciones · puntos',
    'bonus.block': 'Bonificaciones · blindados',
    'bonus.penalty': 'Bonificaciones · penalizaciones',
    record: t('s0151'),
    survival: 'Supervivencia (s)',
    launch: 'Lanzamientos',
    bounce: 'Rebotes',
    hit: 'Impactos',
    break: 'Bloques destruidos',
    lost: 'Vidas perdidas',
    power: 'Power-ups',
    powerMiss: 'Power-ups perdidos',
    damage: t('s0152'),
    bossDefeat: 'Jefes derrotados',
    enemyShot: 'Disparos enemigos',
    enemyHit: 'Recibidos',
    enemyBlocked: 'Bloqueados',
    enemyDodged: 'Esquivados',
    combo: t('s0153'),
    balls: t('s0154'),
    speed: t('s0155'),
    distance: 'Distancia (u)',
    waves: t('s0156'),
  };
  const SUM_KEYS = new Set([
    'seconds',
    'attempts',
    'clear',
    'over',
    'restart',
    'abandoned',
    'points',
    'launch',
    'bounce',
    'hit',
    'break',
    'lost',
    'power',
    'powerMiss',
    'damage',
    'bossDefeat',
    'enemyShot',
    'enemyHit',
    'enemyBlocked',
    'enemyDodged',
    'distance',
    'combo.samples',
    'combo.sum',
    'cannonHit',
    'laserHit',
    'cannonShot',
    'tracerShot',
    'tracerBreak',
    'laserShot',
    'explosion',
    'thunder',
    'fireHit',
    'marathonRebuild',
    'guard',
    'powerStrike',
    'bossGuard',
    'bossPhase',
  ]);
  const MAX_KEYS = new Set([
    'record',
    'survival',
    'combo',
    'balls',
    'speed',
    'waves',
  ]);
  function modeSelect(d, onChange) {
    const select = el('select', 'seedfield');
    for (const [id, name] of modeOptions()) {
      const o = el('option', '', name);
      o.value = id;
      select.append(o);
    }
    select.onchange = onChange;
    d.append(select);
    dropdown(select);
    return select;
  }
  function modeData(t, mode) {
    return mode === 'global'
      ? Object.values(t.modes || {})
      : [t.modes?.[mode] || {}];
  }
  function sumMetric(all, key) {
    return all.reduce((n, x) => n + (Number(x?.[key]) || 0), 0);
  }
  function maxMetric(all, key) {
    return Math.max(0, ...all.map((x) => Number(x?.[key]) || 0));
  }
  function statRow(group, label, value) {
    const r = el('div', 'achievement-row stat-row');
    r.append(el('span', '', label), el('strong', '', String(value)));
    group.append(r);
    return r;
  }
  function statHeading(group, text) {
    const h = el('h3', '', text);
    group.append(h);
    return h;
  }
  function fmtNum(v, digits = 0) {
    return Number(v).toLocaleString('es', {
      maximumFractionDigits: digits,
      minimumFractionDigits: digits,
    });
  }
  function fmtDuration(sec) {
    sec = Math.max(0, Number(sec) || 0);
    if (!sec) return '0 min';
    if (sec < 60) return `${Math.round(sec)} s`;
    const min = Math.floor(sec / 60),
      rem = Math.floor(sec % 60);
    return rem ? `${min} min ${rem} s` : `${min} min`;
  }
  function fmtPct(num, den) {
    return den ? `${Math.round((num * 100) / den)} %` : '0 %';
  }
  function humanLabel(key) {
    return (GEEK_LABELS[key] || key)
      .replace(/^power\./, 'Recogido · ')
      .replace(/^powerMiss\./, 'Perdido · ')
      .replace(/^caught\./, t('s0157'))
      .replace(/^break\./, 'Bloque · ')
      .replace(/^hit\./, 'Impacto · ')
      .replace(/^direction\./, t('s0158'))
      .replace(/^surface\./, 'Superficie · ')
      .replace(/^input\./, 'Control (s) · ')
      .replace(/^enemyShot\./, 'Disparo · ')
      .replace(/^enemyHit\./, 'Recibido · ')
      .replace(/^enemyBlocked\./, 'Escudo · ')
      .replace(/^enemyDodged\./, 'Esquivado · ')
      .replace(/^seconds\./, 'Tiempo efecto · ')
      .replace(/^attempts\./, 'Intentos · ')
      .replace(/^bestLevel\./, 'Mejor nivel · ')
      .replace(/^pattern\./, t('s0159'))
      .replace(/^combo\.band\./, 'Banda de combo · ');
  }
  function normalStats() {
    const t = telemetry();
    const d = dialog(
      t('s0160'),
      'Resumen claro del progreso y del rendimiento general.',
      [],
    );
    const select = modeSelect(d, render);
    const group = el('div', 'arcade-list continuous-list');
    d.append(group);
    function render() {
      group.replaceChildren();
      const mode = select.value || 'global';
      const all = modeData(t, mode);
      const seconds = sumMetric(all, 'seconds');
      const attempts = sumMetric(all, 'attempts');
      const clears = sumMetric(all, 'clear');
      const overs = sumMetric(all, 'over');
      const restarts = sumMetric(all, 'restart');
      const abandoned = sumMetric(all, 'abandoned');
      const points = sumMetric(all, 'points');
      const blocks = sumMetric(all, 'break');
      const hits = sumMetric(all, 'hit');
      const bounces = sumMetric(all, 'bounce');
      const powers = sumMetric(all, 'power');
      const powerMiss = sumMetric(all, 'powerMiss');
      const bosses = sumMetric(all, 'bossDefeat');
      const damage = sumMetric(all, 'damage');
      const enemyShots = sumMetric(all, 'enemyShot');
      const enemyHits = sumMetric(all, 'enemyHit');
      const balls = maxMetric(all, 'balls');
      const speed = maxMetric(all, 'speed');
      const combo = maxMetric(all, 'combo');
      const record = maxMetric(all, 'record');
      const survival = maxMetric(all, 'survival');
      const attemptsDone = attempts || clears + overs + restarts + abandoned;
      statHeading(group, 'RESUMEN');
      statRow(group, 'Tiempo activo', fmtDuration(seconds));
      statRow(group, 'Partidas / intentos', fmtNum(attemptsDone));
      statRow(group, 'Completados', fmtNum(clears));
      statRow(group, 'Derrotas', fmtNum(overs));
      statRow(group, 'Abandonos y reinicios', fmtNum(abandoned + restarts));
      statRow(
        group,
        'Efectividad de victoria',
        fmtPct(clears, Math.max(1, attemptsDone)),
      );
      statHeading(group, 'MARCADORES');
      statRow(group, 'Puntos acumulados', fmtNum(points));
      statRow(group, 'Puntos de bonificación', fmtNum(sumMetric(all, 'bonus.points')));
      statRow(group, t('s0151'), fmtNum(record));
      statRow(
        group,
        'Puntos por minuto',
        seconds ? fmtNum(Math.round((points * 60) / seconds)) : '0',
      );
      statRow(group, t('s0161'), fmtDuration(survival));
      statHeading(group, t('s0162'));
      statRow(group, 'Bloques destruidos', fmtNum(blocks));
      statRow(
        group,
        'Impactos / rebotes',
        `${fmtNum(hits)} / ${fmtNum(bounces)}`,
      );
      statRow(group, 'Power-ups recogidos', fmtNum(powers));
      statRow(group, 'Power-ups perdidos', fmtNum(powerMiss));
      statRow(group, 'Jefes derrotados', fmtNum(bosses));
      statRow(group, t('s0163'), fmtNum(damage));
      statRow(
        group,
        'Disparos enemigos / recibidos',
        `${fmtNum(enemyShots)} / ${fmtNum(enemyHits)}`,
      );
      statHeading(group, t('s0164'));
      statRow(group, t('s0153'), fmtNum(combo));
      statRow(group, t('s0154'), fmtNum(balls));
      statRow(group, t('s0155'), fmtNum(speed, 2));
      if (mode === 'daily') {
        const streak = readMode('dailyStreak', {}) || {}, daily = readMode('daily', {}) || {};
        statHeading(group, 'RETO DIARIO · UTC');
        statRow(group, 'Racha actual', currentStreak(streak));
        statRow(group, 'Mejor racha', streak.best || 0);
        statRow(group, 'Retos completados', streak.completed || 0);
        statRow(group, 'Retos de tres estrellas', streak.threeStars || 0);
        statRow(group, 'Último reto', daily.date || '—');
        statRow(group, 'Retos registrados en el calendario', Object.keys(readMode('dailyHistory', {}) || {}).length);
      }
      if (mode === 'bossrush') {
        const r = readMode('bossrushStats', {}) || {};
        statHeading(group, 'BOSS RUSH');
        statRow(group, 'Jefe máximo alcanzado', readMode('bossrushBestBoss',0));
        statRow(group, 'Mejor recorrido', (r.bestDefeated||0) + '/10');
        statRow(group, 'Victorias', r.wins||0);
        statRow(group, 'Intentos', r.runs||0);
        statRow(group, 'Mejor tiempo', readMode('bossrushBest',0) ? fmtDuration(readMode('bossrushBest',0)) : '—');
        statRow(group, 'Mejor puntuación', r.bestScore||0);
        statRow(group, 'Vidas perdidas', r.losses||0);
      }
      if (mode === 'ghost') {
        const r=readMode('ghostStats',{})||{};
        statHeading(group,'FANTASMA');
        statRow(group,'Recorridos guardados',Object.keys(readMode('ghostRecords',{})||{}).length);
        statRow(group,'Partidas',r.runs||0);
        statRow(group,'Récords superados',r.wins||0);
        statRow(group,'Mejor puntuación',r.bestScore||0);
        statRow(group,'Última diferencia de puntuación',(r.lastScore||0)-(r.lastTarget||0));
        statRow(group,'Última grabación (bytes)',r.lastBytes||0);
        statRow(group,'Últimas muestras',r.lastSamples||0);
      }
      if (mode === 'timeattack') {
        statHeading(group, 'CONTRARRELOJ');
        statRow(group, 'Récord de bloques', readMode('timeattackBest', 0));
        statRow(group, 'Partidas iniciadas', readMode('timeattackRuns', 0));
        statRow(group, 'Mejor puntuación', readMode('timeattackStats', {})?.bestScore || 0);
        const mark = readMode('timeattackStats', {}) || {};
        statRow(group, 'Mapa completo · mejor marca', mark.bestClearTime === undefined ? '—' : mark.bestClearBlocks + ' bloques · ' + mark.bestClearTime.toFixed(2) + ' s');
      }
      if (mode === 'global') {
        const a = data();
        statHeading(group, t('s0165'));
        statRow(group, 'Tiempo activo anterior', fmtDuration(a.seconds || 0));
        statRow(group, 'Partidas iniciadas', fmtNum(a.runs || 0));
        statRow(
          group,
          t('s0166'),
          `${fmtNum(a.campaignRuns || 0)} / ${fmtNum(a.endlessRuns || 0)}`,
        );
        statRow(group, 'Bloques destruidos', fmtNum(a.blocks || 0));
        statRow(group, 'Mejoras recogidas', fmtNum(a.powers || 0));
        statRow(group, 'Vidas perdidas', fmtNum(a.lost || 0));
        statRow(group, 'Racha sin perder vidas', fmtNum(a.bestStreak || 0));
        statHeading(group, 'ACTIVIDAD');
        statRow(group, t('s0167'), fmtNum(Object.keys(t.days || {}).length));
        const options = modeOptions().slice(1);
        const modes = options.map(([id]) => id);
        const names = options.map(([,name]) => name);
        const times = modes.map((k) => t.modes?.[k]?.seconds || 0);
        const total = times.reduce((n, x) => n + x, 0);
        for (let i = 0; i < times.length; i++)
          statRow(
            group,
            names[i],
            total ? `${fmtPct(times[i], total)} del tiempo` : '—',
          );
      }
    }
    render();
    const geekBtn = el('button', '', 'VER GEEKS');
    geekBtn.onclick = geekStats;
    const back = el('button', 'primary', 'VOLVER');
    back.onclick = statsMenu;
    d.append(geekBtn, back);
  }
  function geekStats() {
    const t = telemetry(),
      d = dialog(
        t('s0168'),
        'Datos nuevos desde ' +
          (t.since || '1.12.1') +
          ' · Solo en este dispositivo.',
        [],
      );
    const select = modeSelect(d, render);
    const group = el('div', 'arcade-list continuous-list');
    d.append(group);
    function render() {
      group.replaceChildren();
      const mode = select.value || 'global';
      const all = modeData(t, mode);
      const keys = new Set([
        ...Object.keys(GEEK_LABELS),
        ...all.flatMap((x) => Object.keys(x || {})),
      ]);
      if (mode === 'daily') {
        const r = readMode('daily', {}) || {}, streak = readMode('dailyStreak', {}) || {};
        statHeading(group, 'RETO DIARIO · ÚLTIMO INTENTO');
        statRow(group, 'Semilla UTC', r.seed ?? '—');
        statRow(group, 'Fecha', r.date || '—');
        statRow(group, 'Bloques destruidos', r.blocks || 0);
        statRow(group, 'Tiempo activo', fmtDuration(r.time || 0));
        statRow(group, 'Retos de tres estrellas', streak.threeStars || 0);
      }
      if (mode === 'bossrush') {
        const r = readMode('bossrushStats', {}) || {};
        statHeading(group, 'BOSS RUSH · ÚLTIMOS TIEMPOS POR JEFE');
        for(let i=1;i<=10;i++) if(r['bossTime'+i] !== undefined) statRow(group, 'Jefe '+i, fmtDuration(r['bossTime'+i]));
      }
      if (mode === 'ghost') {
        const r=readMode('ghostStats',{})||{};
        statHeading(group,'FANTASMA');
        statRow(group,'Recorridos guardados',Object.keys(readMode('ghostRecords',{})||{}).length);
        statRow(group,'Partidas',r.runs||0);
        statRow(group,'Récords superados',r.wins||0);
        statRow(group,'Mejor puntuación',r.bestScore||0);
        statRow(group,'Última diferencia de puntuación',(r.lastScore||0)-(r.lastTarget||0));
        statRow(group,'Última grabación (bytes)',r.lastBytes||0);
        statRow(group,'Últimas muestras',r.lastSamples||0);
      }
      if (mode === 'timeattack') {
        const r = readMode('timeattackStats', {}) || {};
        statHeading(group, 'CONTRARRELOJ');
        statRow(group, 'Tiempo penalizado', fmtDuration(r.penalized || 0));
        statRow(group, 'Última semilla', r.lastSeed ?? '—');
        statRow(group, 'Bloques por segundo activo', fmtNum(sumMetric(all, 'break') / Math.max(1, sumMetric(all, 'seconds')), 2));
      }
      statHeading(group, t('s0169'));
      const ordered = [...keys]
        .filter((k) => k !== 'combo.sum' && k !== 'combo.samples')
        .sort((a, b) => humanLabel(a).localeCompare(humanLabel(b), 'es'));
      for (const k of ordered) {
        const isMax = MAX_KEYS.has(k) || /^bestLevel\./.test(k);
        const v = isMax ? maxMetric(all, k) : sumMetric(all, k);
        const out =
          k === 'seconds'
            ? (v / 60).toFixed(1)
            : Number(v.toFixed ? v.toFixed(2) : v).toLocaleString('es');
        statRow(group, humanLabel(k), out);
      }
      const sec = sumMetric(all, 'seconds'),
        pts = sumMetric(all, 'points'),
        csum = sumMetric(all, 'combo.sum'),
        csamples = sumMetric(all, 'combo.samples');
      statHeading(group, 'DERIVADOS');
      statRow(
        group,
        'Puntos por minuto',
        sec ? fmtNum(Math.round((pts * 60) / sec)) : '0',
      );
      statRow(
        group,
        'Combo medio por bloque',
        csamples ? (csum / csamples).toFixed(2) : '0',
      );
      if (mode === 'global') {
        let a = data(),
          time =
            Math.floor((a.seconds || 0) / 60) +
            ' min ' +
            Math.floor((a.seconds || 0) % 60) +
            ' s';
        const entries = [
          ['Tiempo activo', time],
          ['Partidas iniciadas', a.runs],
          [t('s0166'), `${a.campaignRuns} / ${a.endlessRuns}`],
          ['Bloques destruidos', a.blocks],
          ['Impactos / rebotes', `${a.hits} / ${a.returns}`],
          ['Mejoras recogidas', a.powers],
          ['Vidas perdidas', a.lost],
          ['Niveles completados', a.clears],
          ['Jefes derrotados', a.bosses],
          [t('s0153'), a.combo],
          [t('s0170'), a.records.campaign],
          [t('s0171'), a.records.adaptive],
          [t('s0172'), a.records.fixed],
          [t('s0095'), a.score],
          ['Mejor racha sin perder vidas', a.bestStreak],
          [t('s0173'), a.skillHistory],
        ];
        statHeading(group, 'REGISTROS ANTERIORES');
        for (const [label, value] of entries)
          statRow(
            group,
            label,
            !Array.isArray(value)
              ? value
              : value.map((v) => Math.round(v * 100) + '%').join(' · ') || '—',
          );
        statRow(group, t('s0167'), Object.keys(t.days).length);
        const options = modeOptions().slice(1);
        const times = options.map(([id]) => t.modes[id]?.seconds || 0),
          total = times.reduce((a, b) => a + b, 0);
        statHeading(group, 'TIEMPO POR MODO');
        const distribution = el('div', 'telemetry-distribution');
        for (let i = 0; i < times.length; i++) {
          const seg = el('i');
          seg.style.flex = String(times[i] || 0);
          seg.style.background = ['var(--accent)', '#7d9def', '#59edc1', '#ff577d', '#62ccaf', '#e2ad54', '#ad80ff'][i];
          distribution.append(seg);
          statRow(
            group,
            options[i][1],
            total ? Math.round((times[i] * 100) / total) + '%' : '—',
          );
        }
        if (total) group.append(distribution);
        statHeading(group, t('s0174'));
        const graph = el('div', 'telemetry-chart');
        const days = Array.from({ length: 7 }, (_, i) => {
          const dt = new Date();
          dt.setDate(dt.getDate() - 6 + i);
          const k =
            dt.getFullYear() +
            '-' +
            String(dt.getMonth() + 1).padStart(2, '0') +
            '-' +
            String(dt.getDate()).padStart(2, '0');
          return [k, Object.values(t.days[k] || {}).reduce((a, b) => a + b, 0)];
        });
        const peak = Math.max(1, ...days.map((x) => x[1]));
        for (const [date, v] of days) {
          const c = el('div', 'telemetry-day'),
            bar = el('i');
          bar.style.height = Math.max(2, (v / peak) * 70) + 'px';
          c.append(bar, el('small', '', date.slice(-5)));
          graph.append(c);
        }
        group.append(graph);
        statHeading(group, 'JEFES');
        for (const [id, b] of Object.entries(t.bosses)) {
          statRow(
            group,
            BOSS_NAMES[id] || 'Jefe ' + id,
            `${b.wins || 0}/${b.attempts || 0} victorias · ${b.bestTime ? Math.round(b.bestTime) + ' s' : '—'}`,
          );
          for (const [k, v] of Object.entries(b))
            if (!['wins', 'attempts', 'bestTime'].includes(k))
              statRow(group, '  ' + k, Number(v.toFixed(2)));
        }
        statHeading(group, 'NIVELES');
        for (const [n, l] of Object.entries(t.levels))
          statRow(
            group,
            'Nivel ' + n,
            `${l.clear || 0}/${l.attempts || 0} · ${l.bestTime ? Math.round(l.bestTime) + ' s' : '—'}`,
          );
        statHeading(group, 'HISTORIAL');
        for (const h of [...t.history].reverse())
          statRow(
            group,
            h.date + ' · ' + h.mode + ' ' + h.n,
            `${h.result} · ${h.score} pts · ${h.time}s`,
          );
      }
    }
    render();
    const normalBtn = el('button', '', 'VER NORMALES');
    normalBtn.onclick = normalStats;
    const back = el('button', 'primary', 'VOLVER');
    back.onclick = statsMenu;
    d.append(normalBtn, back);
  }
  function downloadBackup(value, prefix) {
    const blob = new Blob([JSON.stringify(value, null, 2)], {
        type: 'application/json',
      }),
      url = URL.createObjectURL(blob),
      a = el('a');
    a.href = url;
    a.download = prefix + '-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  function backup() {
    let d = dialog('COPIA DE SEGURIDAD', t('s0175'), [
        [
          'EXPORTAR JSON',
          () => {
            save();
            try {
              downloadBackup(makeBackup(), 'briks-progreso');
            } catch (e) {
              message.textContent = 'No se pudo exportar: ' + e.message;
            }
          },
          true,
        ],
        ['IMPORTAR JSON', () => file.click()],
        [
          'EXPORTAR COPIA ANTERIOR',
          () => {
            try {
              const previous = recoveryBackup();
              if (!previous) throw Error('No hay copia anterior disponible');
              downloadBackup(previous, 'briks-recuperacion');
            } catch (e) {
              message.textContent = e.message;
            }
          },
        ],
        ['VOLVER', hub],
      ]),
      message = el('p', ''),
      file = el('input');
    file.type = 'file';
    file.accept = '.json,application/json';
    file.hidden = true;
    d.append(message, file);
    file.onchange = async () => {
      let f = file.files?.[0];
      if (!f) return;
      try {
        if (f.size > 3*1024*1024) throw Error('Archivo demasiado grande');
        let value = JSON.parse(await f.text());
        validateBackup(value);
        dialog('RESTAURAR COPIA', t('s0176'), [
          [
            'REEMPLAZAR Y RECARGAR',
            () => {
              try {
                save();
                restoreBackup(value);
                beforeReload();
                location.reload();
              } catch (e) {
                backup();
                document.querySelector('#dialog p').textContent = e.message;
              }
            },
            true,
          ],
          ['CANCELAR', backup],
        ]);
      } catch (e) {
        message.textContent = e.message;
        file.value = '';
      }
    };
  }
  hub.skins = skins;
  return hub;
}
