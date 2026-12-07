import { generate } from '../ai/level-gen.js';
import { repair } from '../ai/validator.js';

export const TIMEATTACK_SECONDS = 120;
export const TIMEATTACK_LOSS_PENALTY = 5;

const BREAKABLE = /[NRHEMGP]/;

export function countMapBlocks(map = []) {
  return Array.from(map).reduce(
    (count, row) =>
      count +
      Array.from(String(row)).reduce(
        (sum, cell) => sum + (BREAKABLE.test(cell) ? 1 : 0),
        0,
      ),
    0,
  );
}

export function countAliveBlocks(game) {
  return (game?.blocks || []).filter((block) => block.alive && block.type !== 'X')
    .length;
}

export function destroyedBlocks(game, run) {
  return Math.max(0, (run?.totalBlocks || 0) - countAliveBlocks(game));
}

export function formatClock(seconds) {
  const value = Math.max(0, Number(seconds) || 0);
  const minutes = Math.floor(Math.ceil(value) / 60);
  const secs = Math.ceil(value) % 60;
  return `${minutes}:${String(secs).padStart(2, '0')}`;
}

export function timeAttackLevel(seed = Date.now() >>> 0) {
  const baseSeed = seed >>> 0;
  let attempt = 0,
    map = ['NNN...NNN'],
    total = 0,
    difficulty = 0.64,
    mutator = 'none';
  while (attempt < 8) {
    const candidate = repair(generate((baseSeed + Math.imul(attempt + 1, 2654435761)) >>> 0, difficulty));
    total = countMapBlocks(candidate);
    if (total >= 28) {
      map = candidate;
      break;
    }
    map = candidate;
    difficulty = Math.min(0.9, difficulty + 0.04);
    attempt++;
  }
  const roll = (baseSeed >>> 4) % 5;
  if (roll === 1) mutator = 'moving';
  else if (roll === 2) mutator = 'fast';
  return {
    n: 1,
    ch: baseSeed % 10,
    d: difficulty,
    seed: baseSeed,
    map,
    boss: false,
    mutator,
    pattern: 'TIME ATTACK',
    rhythm: 'burst',
    timeattack: true,
    totalBlocks: total,
  };
}
