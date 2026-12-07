import { t } from '../i18n/t.js';
// Shared attack catalogue: simulation, rendering, guide and HUD.
export const SHOTS = [
  {
    id: 'A',
    name: t('s0052'),
    speed: 1.0,
    warning: 0.85,
    effect: 'jam',
    desc: t('s0053'),
    boss: 'Bit Guard · Iron Wall',
    motion: 'straight',
    colors: {
      d: '#441b35',
      r: '#f34856',
      o: '#ff9c39',
      w: '#fff3bd',
      m: '#9bafca',
    },
    mask: [
      '...o...',
      '..owo..',
      '...w...',
      '..mom..',
      '..mwm..',
      '.mrrrm.',
      '.drrrd.',
      'dmrrrmd',
      'd.rrr.d',
      '..ddd..',
      '...r...',
    ],
    duration: 3,
    bright: '#ff526f',
    hot: '#ffffb2',
    w: 4.55,
    h: 7.15,
  },
  {
    id: 'B',
    name: t('s0054'),
    speed: 1.35,
    warning: 1.0,
    effect: 'jam',
    desc: t('s0055'),
    boss: 'Crusher · Glitch',
    motion: 'straight',
    colors: {
      d: '#153955',
      r: '#29d8eb',
      o: '#79f9ff',
      w: '#ffffff',
      m: '#3779bc',
    },
    mask: [
      '..m..',
      '..r..',
      '..o..',
      '.ror.',
      '.rwr.',
      '.rwr.',
      'orwro',
      '.rwr.',
      '.ror.',
      '..o..',
      '..w..',
    ],
    duration: 2,
    bright: '#00f5ff',
    hot: '#e5ffff',
    w: 3.25,
    h: 7.15,
  },
  {
    id: 'C',
    name: 'Pulso inversor',
    speed: 0.85,
    warning: 1.05,
    effect: 'invert',
    desc: t('s0056'),
    boss: 'Mirage · Glitch',
    motion: 'straight',
    colors: {
      d: '#341653',
      r: '#ae5cff',
      o: '#ff91e3',
      w: '#fff5ff',
      m: '#7044bc',
    },
    mask: [
      '...ooo...',
      '..rrrrr..',
      '.rdddddr.',
      'rrwdwddrr',
      'rdwwwwddr',
      'rdwddwwdr',
      'rrddwdwrr',
      '.rdddddr.',
      '..rrrrr..',
      '...r.r...',
    ],
    duration: 4,
    bright: '#ce57ff',
    hot: '#ffc5ff',
    w: 5.8500000000000005,
    h: 6.5,
  },
  {
    id: 'D',
    name: 'Esfera de plasma',
    speed: 0.92,
    warning: 0.9,
    effect: 'jam',
    desc: t('s0057'),
    boss: 'Reactor X · Orbit King',
    motion: 'wave',
    colors: {
      d: '#542d29',
      r: '#f27e31',
      o: '#ffd65a',
      w: '#fff9db',
      m: '#a64a24',
    },
    mask: [
      '....o....',
      '..mrrrm..',
      '.mrroorr.',
      '.roowoor.',
      'mrowwworm',
      'mrowwworm',
      '.roowoor.',
      '.mrroorr.',
      '..mrrrm..',
      '....o....',
    ],
    duration: 3,
    bright: '#ffb800',
    hot: '#ffffa0',
    w: 5.8500000000000005,
    h: 6.5,
  },
  {
    id: 'E',
    name: 'Fragmento vectorial',
    speed: 1.05,
    warning: 0.95,
    effect: 'jam',
    desc: t('s0058'),
    boss: 'Orbit King · Overlord',
    motion: 'zigzag',
    colors: {
      d: '#123d3f',
      r: '#30bd84',
      o: '#8af6a3',
      w: '#efffe1',
      m: '#21946e',
    },
    mask: [
      '....m....',
      '...mr....',
      '..mrr....',
      '.mrror...',
      'mrrwor...',
      '.rrworrm.',
      '..rwoorm.',
      '...ror...',
      '....om...',
      '....m....',
    ],
    duration: 2.5,
    bright: '#49ff86',
    hot: '#dbffb5',
    w: 5.8500000000000005,
    h: 6.5,
  },
  {
    id: 'F',
    name: t('s0059'),
    speed: 0.8,
    warning: 1.1,
    effect: 'freeze',
    desc: t('s0060'),
    boss: 'Ghost Core · Zero Prime',
    motion: 'straight',
    colors: {
      d: '#163b73',
      r: '#4294e8',
      o: '#a7e9ff',
      w: '#fff',
      m: '#6794cf',
    },
    mask: [
      '...o.o...',
      '..ororo..',
      '.rrooorr.',
      'rrdwdwdrr',
      'ordwdwdro',
      'ordwdwdro',
      'rrdwdwdrr',
      '.rrooorr.',
      '..ororo..',
      '...o.o...',
    ],
    duration: 0.8,
    bright: '#55baff',
    hot: '#ecffff',
    w: 5.8500000000000005,
    h: 6.5,
  },
];
export const ARSENALS = [
  'A',
  'AB',
  'DA',
  'AE',
  'DE',
  'CD',
  'DF',
  'BCE',
  'EAF',
  'ABCDEF',
];
const specs = new Map();
export function shotSpec(id, enhanced = false) {
  const key = (id || 'A') + (enhanced ? '2' : '');
  if (specs.has(key)) return specs.get(key);
  const a = SHOTS.find((s) => s.id === id) || SHOTS[0];
  const spec = {
    ...a,
    enhanced,
    key: a.id + (enhanced ? '2' : ''),
    color: enhanced ? a.bright : a.colors.r,
    speed: a.speed * (enhanced ? 1.3 : 1),
    warning: a.warning * (enhanced ? 0.65 : 1),
    duration: a.duration * (enhanced ? 2 : 1),
  };
  specs.set(key, spec);
  return spec;
}
export function chooseShot(b, index) {
  const arsenal = ARSENALS[b.id],
    id =
      arsenal[
        b.enhancedAllowed && b.phase === 3
          ? Math.floor(index / (b.id === 9 ? 3 : 2)) % arsenal.length
          : index % arsenal.length
      ];
  return shotSpec(
    id,
    b.enhancedAllowed &&
      b.phase === 3 &&
      (b.id === 9 ? index % 3 !== 0 : index % 2 === 0),
  );
}
export function applyBossShot(g, s) {
  if (g.shield) {
    g.shield = false;
    g.emit('guard');
    return;
  }
  const a = shotSpec(s.type, !!s.enhanced);
  if (a.effect === 'jam') g.jam = Math.max(g.jam || 0, a.duration);
  else {
    delete g.effects[a.effect === 'invert' ? 'freeze' : 'invert'];
    g.effects[a.effect] = Math.max(g.effects[a.effect] || 0, a.duration);
  }
  g.bossTip = {
    text:
      a.name +
      (a.enhanced ? ' ×2' : '') +
      ': ' +
      {
        jam: 'barra reducida',
        invert: 'controles invertidos',
        freeze: 'barra bloqueada',
      }[a.effect] +
      '.',
    until: g.time + 5,
  };
  g.emit('jam', a.effect);
}
