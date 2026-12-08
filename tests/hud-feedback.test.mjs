import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ScoreCounter, formatHudScore } from '../js/ui/hud-feedback.js';

function scheduler() {
  let time = 0, next = 0;
  const callbacks = new Map();
  return {
    now: () => time,
    raf: (callback) => { const id = ++next; callbacks.set(id, callback); return id; },
    cancel: (id) => callbacks.delete(id),
    step(ms) {
      time += ms;
      const pending = [...callbacks.values()];
      callbacks.clear();
      for (const callback of pending) callback(time);
    },
    get pending() { return callbacks.size; },
  };
}

test('HUD score formatting is padded, integer-only and finite', () => {
  assert.equal(formatHudScore(0), '000000');
  assert.equal(formatHudScore(75.6), '000076');
  assert.equal(formatHudScore(1234567), '1234567');
  assert.equal(formatHudScore(Number.NaN), '000000');
  assert.equal(formatHudScore(Number.POSITIVE_INFINITY), '000000');
});

test('HUD score counter animates upward, retargets safely and snaps on reset', () => {
  const clock = scheduler();
  const el = { textContent: '' };
  const counter = new ScoreCounter(el, {
    now: clock.now, raf: clock.raf, cancel: clock.cancel, reducedMotion: false,
  });
  counter.update(0);
  assert.equal(el.textContent, '000000');
  counter.update(1000);
  assert.equal(clock.pending, 1);
  clock.step(160);
  const middle = Number(el.textContent);
  assert.ok(middle > 0 && middle < 1000);
  counter.update(1500);
  clock.step(1000);
  assert.equal(el.textContent, '001500');
  counter.update(0);
  assert.equal(el.textContent, '000000');
  assert.equal(clock.pending, 0);
});

test('HUD score counter respects reduced motion', () => {
  const clock = scheduler();
  const el = { textContent: '' };
  const counter = new ScoreCounter(el, {
    now: clock.now, raf: clock.raf, cancel: clock.cancel, reducedMotion: true,
  });
  counter.update(250);
  counter.update(900);
  assert.equal(el.textContent, '000900');
  assert.equal(clock.pending, 0);
});

test('life feedback layer and pixel heart animations are connected to the HUD', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const hud = readFileSync(new URL('../js/ui/hud.js', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../css/styles.css', import.meta.url), 'utf8');
  assert.match(html, /id="lifeFeedbackLayer"/);
  assert.match(hud, /feedback\?\.loseHeart/);
  assert.match(hud, /feedback\?\.showLost/);
  assert.match(css, /@keyframes life-heart-drop/);
  assert.match(css, /@keyframes life-heart-pixel-break/);
  assert.match(css, /@keyframes life-heart-pop-in/);
});
