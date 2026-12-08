import test from 'node:test';
import assert from 'node:assert/strict';
import { awardScore, awardBonus } from '../js/game/scoring.js';
import { formatScoreAmount, scoreTone } from '../js/ui/score-popups.js';

test('score awards emit presentation details without changing the awarded amount', () => {
  const events = [];
  const game = { score: 25, combo: 5, emit: (...args) => events.push(args) };
  const pos = { x: 32, y: 48 };
  assert.equal(awardScore(game, 175, 'block', pos, { blockType: 'N' }), 175);
  assert.equal(game.score, 200);
  assert.deepEqual(events, [[
    'score',
    { amount: 175, kind: 'block', combo: 5, total: 200, blockType: 'N' },
    pos,
  ]]);
  assert.equal(awardScore(game, 0, 'block', pos), 0);
  assert.equal(awardScore(game, Number.NaN, 'block', pos), 0);
  assert.equal(events.length, 1);
});

test('bonus score events preserve the existing bonus event contract and order', () => {
  const events = [];
  const game = { score: 0, combo: 2, time: 1, emit: (...args) => events.push(args) };
  const pos = { x: 70, y: 90 };
  awardBonus(game, 'penalty', 'drain', 300, pos);
  assert.equal(game.score, 300);
  assert.deepEqual(events.map(([event]) => event), ['score', 'bonus']);
  assert.deepEqual(events[0], [
    'score',
    { amount: 300, kind: 'bonus', combo: 2, total: 300, bonusKind: 'penalty', type: 'drain' },
    pos,
  ]);
  assert.deepEqual(events[1], ['bonus', { kind: 'penalty', type: 'drain', amount: 300 }, pos]);
  assert.deepEqual(game.bonusTip, { kind: 'penalty', amount: 300, until: 4 });
});

test('score pop-up formatting and tone distinguish base, combo, bonus and boss awards', () => {
  assert.equal(formatScoreAmount(1500), '+1500');
  assert.equal(formatScoreAmount(0), '');
  assert.equal(scoreTone({ kind: 'block', combo: 1 }), 'base');
  assert.equal(scoreTone({ kind: 'block', combo: 4 }), 'combo');
  assert.equal(scoreTone({ kind: 'bonus' }), 'bonus');
  assert.equal(scoreTone({ kind: 'bossReward' }), 'boss');
});
