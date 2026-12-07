import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { characterize } from './characterize.mjs';
test('1.14.4: deterministic parity excluding approved score bonuses (test-only projection)', () => {
  const expected = JSON.parse(
    readFileSync(new URL('./baseline-1.14.4.json', import.meta.url)),
  );
  const actual = characterize(true);
  assert.equal(actual.length, expected.length);
  for (let i = 0; i < actual.length; i++)
    assert.deepEqual(
      actual[i],
      expected[i],
      `Scenario ${i + 1}: ${actual[i].mode} / ${actual[i].n} / ${actual[i].profile}`,
    );
});

test('148 actual scoring scenarios: only approved bonuses increase totals, all other measured outcomes unchanged', () => {
  const expected = JSON.parse(readFileSync(new URL('./baseline-1.14.4.json', import.meta.url)));
  const actual = characterize();
  let awarded = 0, events = 0;
  assert.equal(actual.length, expected.length);
  for (let i = 0; i < actual.length; i++) {
    const a = actual[i], b = expected[i];
    for (const key of ['mode','n','profile','seed','seconds','steps','result','lives','hits','bossHP','randomCalls','levelHash']) assert.deepEqual(a[key], b[key], `Scenario ${i+1}: ${key}`);
    assert.equal(a.score, b.score + a.bonusTotal, `Scenario ${i+1}: score`);
    assert.equal(a.eventCount, b.eventCount + a.bonusCount);
    awarded += a.bonusTotal; events += a.bonusCount;
  }
  assert.ok(awarded > 0 && events > 0);
  console.log(`148 actual scenarios: ${events} bonus events, ${awarded} additional points.`);
});
