import { SCORING } from '../config/constants.js';
export function blockBonus(type) {
  return type === 'H' ? SCORING.armoredBonus : 0;
}
export function penaltyBonus(type) {
  return Object.hasOwn(SCORING.penaltyBonus, type) ? SCORING.penaltyBonus[type] : 0;
}
export function awardBonus(game, kind, type, amount, pos) {
  if (!amount) return;
  game.score += amount;
  game.bonusTip = { kind, amount, until: game.time + 3 };
  game.emit('bonus', { kind, type, amount }, pos);
}
export function stars(lost, time) {
  return lost === 0 && time < SCORING.perfectTime
    ? 3
    : lost < SCORING.twoStarLostLimit
      ? 2
      : 1;
}
export function points(combo, boss = false) {
  return (
    (boss ? SCORING.bossPoints : SCORING.basePoints) *
    Math.min(
      SCORING.maxComboMultiplier,
      1 + Math.floor(combo / SCORING.comboStep),
    )
  );
}
