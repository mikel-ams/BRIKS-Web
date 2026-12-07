// Optional per-level policies. No default changes to legacy Game behavior.
export const DEFAULT_POLICY = Object.freeze({});
export function normalizePolicy(policy = DEFAULT_POLICY) {
  if (policy == null) return DEFAULT_POLICY;
  const { lifeCost = 1, bossLifeReward = 1, bossReward, clearOnBossDefeat = false,
    deterministicSeed, excludedPowers = [], onLoss } = policy;
  if (![lifeCost, bossLifeReward].every(n => Number.isInteger(n) && n >= 0 && n <= 9))
    throw new RangeError('Invalid life policy');
  if (bossReward !== undefined && (!Number.isFinite(bossReward) || bossReward < 0))
    throw new RangeError('Invalid boss reward');
  if (deterministicSeed !== undefined && (!Number.isInteger(deterministicSeed) || deterministicSeed < 0 || deterministicSeed > 0xffffffff))
    throw new RangeError('Invalid deterministic seed');
  if (!Array.isArray(excludedPowers) || excludedPowers.some(k => !['life','skip'].includes(k)))
    throw new RangeError('Invalid excluded powers');
  if (onLoss !== undefined && typeof onLoss !== 'function') throw new TypeError('Invalid loss callback');
  return Object.freeze({lifeCost, bossLifeReward, bossReward, clearOnBossDefeat: !!clearOnBossDefeat,
    deterministicSeed, excludedPowers: Object.freeze([...new Set(excludedPowers)]), onLoss});
}
// All terminal defeat requests converge on one event, even during a penalty.
export function finishGame(game) {
  if (game.state === 'over' || game.state === 'clear') return false;
  game.state = 'over';
  game.emit('over');
  return true;
}
