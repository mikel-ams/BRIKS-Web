import { t } from '../i18n/t.js';
import { powerWeights } from '../game/powerups.js';
import { patternMap, PATTERNS } from './patterns.js';
import { rng } from './level-gen.js';
import { validate, repair } from './validator.js';
import { probe } from './trajectory.js';
import { Director } from './director.js';
import { mutator } from './mutators.js';
export const RHYTHM = {
  recovery: t('s0001'),
  build: t('s0002'),
  peak: t('s0003'),
  boss: 'JEFE',
};
export const MUTATORS = {
  none: 'NORMAL',
  fast: t('s0004'),
  moving: t('s0005'),
  fog: 'NIEBLA',
};
export function endlessLevel(n, seed, skill = 0.4, { simulate = true } = {}) {
  n = Math.max(1, Math.floor(n));
  seed = Number(seed) >>> 0;
  const plan = new Director(skill).plan(n),
    d = plan.difficulty,
    s = (seed + Math.imul(n, 2654435761)) >>> 0,
    r = rng(s ^ 0xa52b),
    boss = n % 10 === 0;
  // Rotate the twelve families in seed-defined order, with no adjacent repeat.
  const pattern = ((seed % 12) + (n - 1) * 5) % 12;
  let { map } = patternMap(s, d, pattern);
  map = repair(map);
  let validation = null,
    repaired = false;
  if (boss) {
    map = map.slice(0, 3).map((row) => row.replaceAll('X', 'N'));
    if (!validate(map).ok) map = ['NNN...NNN', '..R...R..', 'NNN...NNN'];
  } else if (simulate) {
    validation = probe(map, s, d);
    if (
      validation.hit < Math.min(6, validation.total) ||
      validation.coverage < 0.18
    ) {
      repaired = true;
      map = repair(map.map((row) => row.replace(/[XG]/g, 'N')));
      validation = probe(map, s ^ 0x55aa, d);
      if (validation.hit < Math.min(4, validation.total)) {
        map = ['NNN...NNN', 'NRN...NRN', 'NNP...PNN'];
        validation = probe(map, s, d);
      }
    }
  }
  map = repair(map);
  let mod = plan.phase === 'recovery' || boss ? 'none' : mutator(s, d);
  if (mod === 'fast' && d < 0.45) mod = 'none';
  // First cycle remains recognizable; subsequent bosses are seeded encounters.
  let ch = Math.floor((n - 1) / 10) % 10;
  if (boss && n > 100) ch = Math.floor(r() * 10);
  return {
    n,
    ch,
    d,
    seed: s,
    map,
    boss,
    mutator: mod,
    endless: true,
    pattern: PATTERNS[pattern],
    rhythm: plan.phase,
    dropRate: plan.dropRate,
    aid: plan.aid,
    validation,
    repaired,
  };
}
export function pickEndlessPower(random, aid, lives) {
  const weights = Object.entries(powerWeights(aid, lives));
  let v = random() * weights.reduce((s, x) => s + x[1], 0);
  for (const [name, w] of weights) {
    v -= w;
    if (v < 0) return name;
  }
  return 'shield';
}
