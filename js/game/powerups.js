import { t } from '../i18n/t.js';
import {
  POWER_WEIGHTS,
  CURSE_WEIGHTS,
  POWER_PICK,
  POWER_DROP,
  INITIAL_LIVES,
  DEFAULT_POWER_AID,
} from '../config/constants.js';
export const POWERS = [
  'wide',
  'small',
  'multi',
  'slow',
  'fast',
  'sticky',
  'laser',
  'fire',
  'blast',
  'life',
  'shield',
  'skip',
  'thunder',
  'ballBig',
  'ballSmall',
  'cannon',
];
export const CURSES = ['drain', 'invert', 'freeze'];
export const DROPS = [...POWERS, ...CURSES];
export const LABELS = {
  wide: 'ANCHA',
  small: 'MINI',
  multi: 'MULTI',
  slow: 'LENTA',
  fast: t('s0083'),
  sticky: t('s0084'),
  laser: t('s0085'),
  fire: 'FUEGO',
  blast: 'BOMBA',
  life: 'VIDA',
  shield: 'ESCUDO',
  skip: 'SALTO',
  thunder: 'RAYO',
  ballBig: 'BOLA XL',
  ballSmall: 'BOLA XS',
  cannon: t('s0086'),
  drain: 'VIDA -1',
  invert: 'INVERSO',
  freeze: 'BLOQUEO',
};
export const isNegativePower = (type) => CURSES.includes(type);
export function choosePower(r = Math.random()) {
  return POWERS[Math.min(POWERS.length - 1, Math.floor(r * POWERS.length))];
}
export function powerWeights(aid = DEFAULT_POWER_AID, lives = INITIAL_LIVES) {
  return {
    wide: POWER_WEIGHTS.wideBase + aid * POWER_WEIGHTS.wideAid,
    small: POWER_WEIGHTS.smallBase * (1 - aid),
    multi: POWER_WEIGHTS.multi,
    slow: POWER_WEIGHTS.slowBase + aid * POWER_WEIGHTS.slowAid,
    fast: POWER_WEIGHTS.fastBase * (1 - aid),
    sticky: POWER_WEIGHTS.sticky,
    laser: POWER_WEIGHTS.laser,
    fire: POWER_WEIGHTS.fire,
    blast: POWER_WEIGHTS.blast,
    life:
      lives <= 2
        ? POWER_WEIGHTS.lifeLast + aid * POWER_WEIGHTS.lifeAid
        : POWER_WEIGHTS.life,
    shield: POWER_WEIGHTS.shieldBase + aid * POWER_WEIGHTS.shieldAid,
    skip: POWER_WEIGHTS.skip,
    thunder: POWER_WEIGHTS.thunder,
    ballBig: POWER_WEIGHTS.ballBig,
    ballSmall: POWER_WEIGHTS.ballSmall,
    cannon: POWER_WEIGHTS.cannon,
  };
}
export function curseWeights(
  aid = DEFAULT_POWER_AID,
  lives = INITIAL_LIVES,
  active = {},
) {
  return {
    drain: lives > 1 ? CURSE_WEIGHTS.drain : 0,
    invert: active.invert
      ? 0
      : CURSE_WEIGHTS.invertBase + CURSE_WEIGHTS.invertAid * (1 - aid),
    freeze: active.freeze
      ? 0
      : CURSE_WEIGHTS.freezeBase + CURSE_WEIGHTS.freezeAid * (1 - aid),
  };
}
// Weighted draw with short-term memory and a drought protector. Negative items are deliberately rarer.
export class PowerDeck {
  constructor(random = Math.random, excluded = []) {
    this.random = random;
    this.excluded = new Set(excluded);
    this.recent = [];
    this.curseCooldown = 0;
    this.age = Object.fromEntries(POWERS.map((k) => [k, 0]));
    this.badAge = Object.fromEntries(CURSES.map((k) => [k, 0]));
  }
  pick(aid, lives, active = {}, shield = false, boss = false, balance = null) {
    const weights = powerWeights(aid, lives);
    if (balance) {
      // Keep emergency aid for a player on their last life.
      weights.life *=
        lives <= 1 ? Math.max(0.75, balance.lifeScale) : balance.lifeScale;
      weights.shield *=
        lives <= 1 ? Math.max(0.85, balance.shieldScale) : balance.shieldScale;
      weights.skip *= balance.skipScale;
    }
    if (boss) weights.skip = 0;
    if (lives >= 9) weights.life = 0;
    if (shield) weights.shield *= POWER_PICK.shieldSuppression;
    let total = 0;
    const options = [];
    for (const k of POWERS) {
      let w = this.excluded.has(k) ? 0 : weights[k];
      if (this.recent.includes(k)) w = 0;
      if (active[k]) w *= POWER_PICK.activeSuppression;
      w *=
        1 + Math.min(POWER_PICK.maxAgeBoost, this.age[k] * POWER_PICK.ageBoost);
      if (w > 0) {
        total += w;
        options.push([k, w]);
      }
    }
    let v = this.random() * Math.max(total, 1);
    let picked = options.at(-1)?.[0] || 'wide';
    for (const [k, w] of options) {
      v -= w;
      if (v < 0) {
        picked = k;
        break;
      }
    }
    for (const k of POWERS)
      this.age[k] =
        k === picked ? 0 : Math.min(POWER_PICK.maxPowerAge, this.age[k] + 1);
    this.recent.push(picked);
    if (this.recent.length > 2) this.recent.shift();
    return picked;
  }
  pickCurse(aid, lives, active = {}) {
    const weights = curseWeights(aid, lives, active);
    let total = 0;
    const options = [];
    for (const k of CURSES) {
      let w =
        weights[k] *
        (1 +
          Math.min(
            POWER_PICK.maxCurseAgeBoost,
            this.badAge[k] * POWER_PICK.curseAgeBoost,
          ));
      if (w > 0) {
        total += w;
        options.push([k, w]);
      }
    }
    if (!options.length) return null;
    let v = this.random() * total;
    let picked = options.at(-1)[0];
    for (const [k, w] of options) {
      v -= w;
      if (v < 0) {
        picked = k;
        break;
      }
    }
    for (const k of CURSES)
      this.badAge[k] =
        k === picked ? 0 : Math.min(POWER_PICK.maxPowerAge, this.badAge[k] + 1);
    return picked;
  }
  pickDrop(
    aid,
    lives,
    active = {},
    shield = false,
    boss = false,
    forcePositive = false,
    balance = null,
  ) {
    const badChance =
      forcePositive || this.curseCooldown > 0 || active.invert || active.freeze
        ? 0
        : Math.max(
            POWER_DROP.curseChanceMin,
            Math.min(
              POWER_DROP.curseChanceMax,
              POWER_DROP.curseChanceBase -
                aid * POWER_DROP.curseAidScale -
                (lives <= 2 ? POWER_DROP.curseLowLifeReduction : 0),
            ),
          );
    if (this.curseCooldown > 0) this.curseCooldown--;
    if (this.random() < badChance) {
      const curse = this.pickCurse(aid, lives, active);
      if (curse) {
        this.curseCooldown = POWER_DROP.curseCooldown;
        return curse;
      }
    }
    return this.pick(aid, lives, active, shield, boss, balance);
  }
}
// Select three separated strike columns, with at most two blocks per column.
export function thunderTargets(blocks, random = Math.random) {
  const groups = new Map();
  for (const b of blocks) {
    if (!b.alive || b.type === 'X') continue;
    const key = b.baseX ?? b.x;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(b);
  }
  const columns = [...groups.values()];
  for (let i = columns.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [columns[i], columns[j]] = [columns[j], columns[i]];
  }
  return columns
    .slice(0, 3)
    .map((col) => col.sort((a, b) => a.y - b.y).slice(0, 2));
}
