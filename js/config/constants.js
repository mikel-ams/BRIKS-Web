export const WIDTH = 144;
export const HEIGHT = 256;
export const INITIAL_LIVES = 3;
export const DEFAULT_POWER_AID = 0.4;
export const BALL_LAUNCH_SPEED = 104;
export const LEVEL_SPEED_BASE = 100;
export const LEVEL_SPEED_DIFFICULTY = 55;
export const FAST_MUTATOR_SPEED_BONUS = 22;
export const CAMERA_FOV_DEGREES = 13;

export const POWER_DROP = Object.freeze({
  blockAid: 0.35,
  bossAid: 0.42,
  baseRate: 0.13,
  difficultyRate: 0.1,
  multiplier: 0.75,
  chainMultiplier: 0.75,
  curseChanceMin: 0.035,
  curseChanceMax: 0.1,
  curseChanceBase: 0.09,
  curseAidScale: 0.05,
  curseLowLifeReduction: 0.025,
  curseCooldown: 4,
});

export const POWER_WEIGHTS = Object.freeze({
  wideBase: 8,
  wideAid: 8,
  smallBase: 3,
  multi: 10,
  slowBase: 6,
  slowAid: 7,
  fastBase: 3,
  sticky: 7,
  laser: 9,
  fire: 8,
  blast: 8,
  lifeLast: 4,
  lifeAid: 12,
  life: 2,
  shieldBase: 7,
  shieldAid: 7,
  skip: 1,
  thunder: 7,
  ballBig: 7,
  ballSmall: 5,
  cannon: 6,
});
export const CURSE_WEIGHTS = Object.freeze({
  drain: 0.45,
  invertBase: 0.7,
  invertAid: 0.55,
  freezeBase: 0.55,
  freezeAid: 0.35,
});
export const POWER_PICK = Object.freeze({
  shieldSuppression: 0.35,
  activeSuppression: 0.3,
  maxAgeBoost: 1.5,
  ageBoost: 0.035,
  maxPowerAge: 60,
  maxCurseAgeBoost: 1.2,
  curseAgeBoost: 0.08,
});

export const INITIAL_BOSS_HP = Object.freeze([
  20, 24, 28, 32, 36, 40, 44, 48, 54, 60,
]);
export const BOSS_VERTICAL_AMPLITUDE = Object.freeze([
  0, 0, 3, 6, 10, 12, 15, 18, 22, 28,
]);
export const BOSS_DEATH_SECONDS = Object.freeze([
  1.2, 1.3, 1.6, 1.5, 1.5, 1.4, 1.5, 1.5, 1.8, 2.4,
]);
export const BOSS_PHASE_FX_SECONDS = 0.85;
export const BOSS_TIMING = Object.freeze({
  regenInterval: 7,
  attackDelay: 1.3,
  attackMinInterval: 3.2,
  attackBaseInterval: 6.2,
  attackBossScale: 0.16,
  attackPhaseScale: 0.55,
  maxShots: 8,
  shotBaseSpeed: 58,
  shotBossSpeed: 2,
  shotPhaseSpeed: 7,
  shotOffscreenY: HEIGHT + 6,
  shieldCycle: 4.2,
  shieldOpenDuration: 2.7,
  ghostCycle: 4.6,
  ghostOpenDuration: 3.1,
});

export const SCORING = Object.freeze({
  perfectTime: 100,
  twoStarLostLimit: 2,
  basePoints: 100,
  armoredBonus: 200,
  penaltyBonus: Object.freeze({ drain: 300, invert: 150, freeze: 200 }),
  bossPoints: 250,
  comboStep: 4,
  maxComboMultiplier: 8,
  sideDamage: 0.5,
  rearDamage: 1.25,
});
