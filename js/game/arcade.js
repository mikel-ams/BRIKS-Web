import { t } from '../i18n/t.js';
import { POWERS } from './powerups.js';
export const SKINS = [
  ['classic', 'Classic NES', null, null, ''],
  ['cyber', 'Cyberpunk', '#fc54ea', '#48eaff', 'blocks100'],
  ['ice', 'Ice Crystal', '#a3e9ff', '#d7faff', 'clear5'],
  ['inferno', 'Inferno', '#ff642f', '#ffcc55', 'combo10'],
  ['toxic', 'Toxic', '#b9ff54', '#75ffbd', 'powers25'],
  ['gold', 'Golden', '#ffdc76', '#fff0b0', 'score10000'],
  ['ghost', 'Ghost', '#adcbc4', '#e1f8fa', 'boss1'],
  ['glitch', 'Glitch', '#ad80ff', '#fc54ea', 'endless10'],
  ['zero', 'Zero Prime', '#e1eaff', '#ffffff', 'zero'],
].map(([id, name, paddle, ball, unlock]) => ({
  id,
  name,
  paddle,
  ball,
  unlock,
}));
export const counters = [
  'runs',
  'campaignRuns',
  'endlessRuns',
  'blocks',
  'hits',
  'returns',
  'powers',
  'lost',
  'seconds',
  'clears',
  'endlessClears',
  'bosses',
  'combo',
  'score',
  'endlessLevel',
  'fixedLevel',
  'campaignLevel',
  'perfect',
  'streak',
  'bestStreak',
  'marathonWave',
  'cannonPickups',
  'cannonShots',
  'tracerBreaks',
];
const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
const num = (x) =>
  typeof x === 'number' && Number.isFinite(x)
    ? Math.min(1e12, Math.max(0, x))
    : 0;
export function normalize(raw = {}) {
  raw = obj(raw);
  const a = {};
  for (const k of counters) a[k] = num(raw[k]);
  a.bossIds = Array.isArray(raw.bossIds)
    ? [
        ...new Set(
          raw.bossIds.filter((n) => Number.isInteger(n) && n >= 0 && n < 10),
        ),
      ]
    : [];
  a.powerIds = Array.isArray(raw.powerIds)
    ? [...new Set(raw.powerIds.filter((n) => POWERS.includes(n)))]
    : [];
  a.unlocked = obj(raw.unlocked);
  a.unlocked = Object.fromEntries(
    Object.entries(a.unlocked).filter(
      ([k, v]) => ACHIEVEMENTS.some((a) => a.id === k) && v === true,
    ),
  );
  a.skillHistory = Array.isArray(raw.skillHistory)
    ? raw.skillHistory
        .filter(
          (v) =>
            typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1,
        )
        .slice(-30)
    : [];
  a.records = {
    campaign: num(raw.records?.campaign),
    adaptive: num(raw.records?.adaptive),
    fixed: num(raw.records?.fixed),
  };
  return a;
}
const goal = (id, name, desc, key, value) => ({
  id,
  name,
  desc,
  test: (a) => a[key] >= value,
});
export const ACHIEVEMENTS = [
  goal('first', 'Primer impacto', 'Destruye 1 bloque.', 'blocks', 1),
  goal('blocks100', t('s0034'), 'Destruye 100 bloques.', 'blocks', 100),
  goal('blocks500', 'Demoledor', 'Destruye 500 bloques.', 'blocks', 500),
  goal('blocks2000', 'Destructor', 'Destruye 2.000 bloques.', 'blocks', 2000),
  goal('hits500', t('s0035'), 'Consigue 500 impactos.', 'hits', 500),
  goal('returns100', 'Muro humano', 'Devuelve 100 bolas.', 'returns', 100),
  goal('clear1', 'Primer paso', 'Completa 1 nivel.', 'clears', 1),
  goal('clear5', 'Explorador', 'Completa 5 niveles.', 'clears', 5),
  goal('clear25', 'Veterano', 'Completa 25 niveles.', 'clears', 25),
  goal(
    'clear100',
    'Centenario',
    'Completa 100 niveles (acumulados).',
    'clears',
    100,
  ),
  goal(
    'perfect1',
    'Intacto',
    'Completa 1 nivel sin perder vidas.',
    'perfect',
    1,
  ),
  goal(
    'streak10',
    'Imparable',
    'Completa 10 niveles consecutivos sin perder vidas.',
    'bestStreak',
    10,
  ),
  goal('combo10', 'Cadena', 'Consigue un combo de 10.', 'combo', 10),
  goal(
    'combo25',
    'Maestro del rebote',
    'Consigue un combo de 25.',
    'combo',
    25,
  ),
  goal('combo50', 'Tormenta', 'Consigue un combo de 50.', 'combo', 50),
  goal('powers1', 'Equipado', 'Recoge 1 mejora.', 'powers', 1),
  goal('powers25', 'Sobrecarga', 'Recoge 25 mejoras.', 'powers', 25),
  {
    id: 'powersAll',
    name: 'Arsenal',
    desc: 'Recoge los 16 tipos de mejoras.',
    test: (a) => a.powerIds.length === POWERS.length,
  },
  goal('runs10', 'Otra moneda', 'Inicia 10 partidas.', 'runs', 10),
  goal('time30', t('s0036'), 'Juega 30 minutos activos.', 'seconds', 1800),
  goal(
    'score10000',
    'Cinco cifras',
    'Alcanza 10.000 puntos en una partida.',
    'score',
    10000,
  ),
  goal(
    'score50000',
    t('s0037'),
    'Alcanza 50.000 puntos en una partida.',
    'score',
    50000,
  ),
  {
    id: 'boss1',
    name: 'Sin miedo',
    desc: t('s0038'),
    test: (a) => a.bossIds.includes(0),
  },
  goal('boss5', 'Cazador', 'Derrota a 5 jefes.', 'bosses', 5),
  {
    id: 'bossAll',
    name: 'Conquistador',
    desc: t('s0039'),
    test: (a) => a.bossIds.length === 10,
  },
  {
    id: 'zero',
    name: 'Zero Legend',
    desc: t('s0040'),
    test: (a) => a.bossIds.includes(9),
  },
  goal(
    'endless10',
    'Sin fin',
    'Completa el nivel 10 del modo infinito.',
    'endlessLevel',
    10,
  ),
  goal(
    'endless50',
    'Infinito',
    'Completa el nivel 50 del modo infinito.',
    'endlessLevel',
    50,
  ),
  goal(
    'fixed10',
    'Semilla maestra',
    'Completa el nivel 10 con semilla fija.',
    'fixedLevel',
    10,
  ),
  {
    id: 'collector',
    name: 'Coleccionista',
    desc: 'Desbloquea las 9 skins.',
    test: (a) => SKINS.every((s) => !s.unlock || a.unlocked[s.unlock]),
  },
  goal('blocks5000', 'Cantera', 'Destruye 5.000 bloques.', 'blocks', 5000),
  goal(
    'blocks10000',
    'Cataclismo',
    'Destruye 10.000 bloques.',
    'blocks',
    10000,
  ),
  goal('hits2500', 'Resonancia', 'Consigue 2.500 impactos.', 'hits', 2500),
  goal('returns500', t('s0041'), 'Devuelve 500 bolas.', 'returns', 500),
  goal(
    'clear50',
    'Medio siglo',
    'Completa 50 niveles acumulados.',
    'clears',
    50,
  ),
  goal('campaign50', 'Horizonte lejano', t('s0042'), 'campaignLevel', 50),
  goal('campaign100', 'Fin del viaje', t('s0043'), 'campaignLevel', 100),
  goal(
    'perfect10',
    t('s0044'),
    'Completa 10 niveles sin perder vidas.',
    'perfect',
    10,
  ),
  goal(
    'streak20',
    'Invencible',
    'Completa 20 niveles seguidos sin perder vidas.',
    'bestStreak',
    20,
  ),
  goal('combo75', t('s0045'), 'Consigue un combo de 75.', 'combo', 75),
  goal('powers100', 'Suministros', 'Recoge 100 mejoras.', 'powers', 100),
  goal('runs50', 'Fiebre arcade', t('s0046'), 'runs', 50),
  goal('time120', 'Turno doble', 'Juega 120 minutos activos.', 'seconds', 7200),
  goal(
    'score100000',
    'Seis cifras',
    'Alcanza 100.000 puntos en una partida.',
    'score',
    100000,
  ),
  goal(
    'endless100',
    t('s0047'),
    'Completa el nivel 100 de infinito.',
    'endlessLevel',
    100,
  ),
  goal(
    'marathon10',
    'Resistencia',
    'Reconstruye 10 filas en una partida del Modo Marathon.',
    'marathonWave',
    10,
  ),
  goal(
    'marathon50',
    'Ultramarathon',
    'Reconstruye 50 filas en una partida del Modo Marathon.',
    'marathonWave',
    50,
  ),
  goal('cannon1', 'Artillero', t('s0048'), 'cannonPickups', 1),
  goal('cannon100', t('s0049'), t('s0050'), 'cannonShots', 100),
  goal(
    'tracer25',
    'Corte limpio',
    'Parte 25 bloques con proyectiles trazadores.',
    'tracerBreaks',
    25,
  ),
  ...[
    ['ghostFirst', 'Ecos del pasado', 'Genera tu primera grabación válida.'],
    ['ghostWin', 'Mejor que ayer', 'Supera la puntuación de tu fantasma.'],
    ['ghostTen', 'Tu mayor rival', 'Supera diez recorridos fantasma.'],
    ['rushFive', 'Cazador de titanes', 'Derrota a cinco jefes en un recorrido.'],
    ['rushAll', 'El último titán', 'Completa Boss Rush.'],
    ['rushIntact', 'Intocable', 'Completa Boss Rush sin perder vidas.'],
    ['dailyFirst', 'El primer día', 'Completa tu primer reto diario.'],
    ['dailyWeek', 'Semana perfecta', 'Completa siete retos diarios consecutivos.'],
    ['dailyStars', 'Constelación diaria', 'Consigue tres estrellas en diez retos diarios.'],
    ['timeFirst', 'Contra el tiempo', 'Finaliza tu primera partida de Contrarreloj.'],
    ['timeBlocks30', 'Velocidad terminal', 'Destruye 30 bloques en una partida de Contrarreloj.'],
    ['timeFast', 'Cada segundo cuenta', 'Completa un mapa de Contrarreloj antes de 60 segundos.'],
  ].map(([id, name, desc]) => ({ id, name, desc, expansion: true, test: () => false })),
  {
    id: 'master',
    name: 'BRIKS Master',
    desc: t('s0051'),
    test: (a) =>
      ACHIEVEMENTS.filter((x) => x.id !== 'master' && !x.expansion).every(
        (x) => a.unlocked[x.id],
      ),
  },
];
export function evaluate(a) {
  const fresh = [];
  for (const x of ACHIEVEMENTS)
    if (!a.unlocked[x.id] && x.test(a)) {
      a.unlocked[x.id] = true;
      fresh.push(x);
    }
  return fresh;
}
// Expansion awards read only confirmed mode-specific records; legacy counters stay intact.
export function evaluateExpansion(a, readMode) {
  const daily = readMode('dailyStreak', {}) || {}, time = readMode('timeattackStats', {}) || {};
  const rush = readMode('bossrushStats', {}) || {}, ghost = readMode('ghostStats', {}) || {}; 
  const earned = new Set([
    ...(ghost.recordings >= 1 ? ['ghostFirst'] : []),
    ...(ghost.wins >= 1 ? ['ghostWin'] : []),
    ...(ghost.wins >= 10 ? ['ghostTen'] : []),
    ...(rush.bestDefeated >= 5 ? ['rushFive'] : []),
    ...(rush.wins >= 1 ? ['rushAll'] : []),
    ...(rush.intact >= 1 ? ['rushIntact'] : []),
    ...(daily.completed >= 1 ? ['dailyFirst'] : []),
    ...(daily.best >= 7 ? ['dailyWeek'] : []),
    ...(daily.threeStars >= 10 ? ['dailyStars'] : []),
    ...(time.runs >= 1 ? ['timeFirst'] : []),
    ...(time.bestBlocks >= 30 ? ['timeBlocks30'] : []),
    ...(time.bestFastClear >= 1 ? ['timeFast'] : []),
  ]);
  const fresh = [];
  for (const x of ACHIEVEMENTS) if (earned.has(x.id) && !a.unlocked[x.id]) {
    a.unlocked[x.id] = true; fresh.push(x);
  }
  return fresh;
}
export function skinFor(id, a) {
  return (
    SKINS.find((s) => s.id === id && (!s.unlock || a.unlocked[s.unlock])) ||
    SKINS[0]
  );
}
export function seedLegacy(a, records, profile, best) {
  const levels = Object.keys(obj(records))
    .filter(
      (k) => Number.isInteger(+k) && +k >= 1 && +k <= 100 && records[k] > 0,
    )
    .map(Number);
  a.campaignLevel = Math.max(a.campaignLevel, ...levels);
  a.bossIds = [
    ...new Set([
      ...a.bossIds,
      ...levels.filter((n) => n % 10 === 0).map((n) => n / 10 - 1),
    ]),
  ];
  a.endlessLevel = Math.max(
    a.endlessLevel,
    num(profile?.adaptive?.bestLevel),
    num(profile?.fixed?.bestLevel),
  );
  a.fixedLevel = Math.max(a.fixedLevel, num(profile?.fixed?.bestLevel));
  a.combo = Math.max(
    a.combo,
    num(profile?.adaptive?.bestCombo),
    num(profile?.fixed?.bestCombo),
  );
  a.score = Math.max(a.score, num(best));
  evaluate(a);
  return a;
}
export function track(a, e, g, mode, seedMode = 'adaptive', detail) {
  // New modes use their own records and telemetry, not the legacy campaign/endless buckets.
  if (!['campaign', 'endless', 'marathon'].includes(mode)) return [];
  if (e === 'power' && detail === 'cannon') a.cannonPickups++;
  if (e === 'cannonShot') a.cannonShots++;
  if (e === 'tracerBreak') a.tracerBreaks++;
  if (mode === 'marathon') {
    if (e === 'marathonRebuild')
      a.marathonWave = Math.max(a.marathonWave, Number(detail) || 0);
    else if (
      !['cannonShot', 'tracerBreak'].includes(e) &&
      !(e === 'power' && detail === 'cannon')
    )
      return [];
    return evaluate(a);
  }
  const bucket =
    mode === 'campaign'
      ? 'campaign'
      : seedMode === 'fixed'
        ? 'fixed'
        : 'adaptive';
  switch (e) {
    case 'start':
      a.runs++;
      a[mode === 'campaign' ? 'campaignRuns' : 'endlessRuns']++;
      a.streak = 0;
      break;
    case 'restart':
      a.streak = 0;
      break;
    case 'hit':
      a.hits++;
      break;
    case 'break':
      a.blocks++;
      a.combo = Math.max(a.combo, g.maxCombo);
      break;
    case 'bounce':
      a.returns++;
      break;
    case 'lost':
      a.lost++;
      a.streak = 0;
      break;
    case 'power':
      a.powers++;
      if (POWERS.includes(detail) && !a.powerIds.includes(detail))
        a.powerIds.push(detail);
      break;
    case 'bossDefeat':
      a.bosses++;
      if (mode === 'campaign' && !a.bossIds.includes(g.boss.id))
        a.bossIds.push(g.boss.id);
      break;
    case 'clear':
      a.clears++;
      if (!g.lost) {
        a.perfect++;
        a.streak++;
        a.bestStreak = Math.max(a.bestStreak, a.streak);
      } else a.streak = 0;
      if (mode === 'campaign')
        a.campaignLevel = Math.max(a.campaignLevel, g.level.n);
      else {
        a.endlessClears++;
        a.endlessLevel = Math.max(a.endlessLevel, g.level.n);
        if (seedMode === 'fixed')
          a.fixedLevel = Math.max(a.fixedLevel, g.level.n);
      }
      break;
    case 'over':
      a.streak = 0;
      break;
  }
  a.score = Math.max(a.score, g.score || 0);
  a.records[bucket] = Math.max(a.records[bucket], g.score || 0);
  return evaluate(a);
}
