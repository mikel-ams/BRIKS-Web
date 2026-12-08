import { t } from '../i18n/t.js';
import { POWER_ART } from '../render/power-art.js';
import { tipFor } from './tips.js';
import { LABELS } from '../game/powerups.js';
import { ScoreCounter } from './hud-feedback.js';
export const $ = (id) => document.getElementById(id);
const scoreCounters = new WeakMap();

export function hud(g, mode, session, lifeFeedback = null) {
  const labels = mode.hud({ game: g, session, run: session?.run });
  const scoreEl = $('score');
  let counter = scoreCounters.get(scoreEl);
  if (!counter) {
    counter = new ScoreCounter(scoreEl);
    scoreCounters.set(scoreEl, counter);
  }
  counter.update(g.score);
  const right = $('lives'), rightLabel = $('rightHudLabel');
  if (rightLabel) rightLabel.textContent = labels.rightLabel || 'VIDAS';
  if (labels.rightValue !== undefined) {
    delete right.dataset.count;
    right.classList.add('hud-clock');
    right.classList.toggle('urgent', !!labels.urgent);
    right.textContent = labels.rightValue;
    right.setAttribute('aria-label', 'Tiempo restante: ' + labels.rightValue);
  } else {
    right.classList.remove('hud-clock', 'urgent');
    renderLives(right, g.lives, lifeFeedback);
  }
  $('modeLabel').textContent = labels.modeLabel;
  $('levelLabel').textContent = labels.levelLabel;
  $('bossHud').hidden = !g.boss?.alive;
  $('bossName').textContent = g.boss
    ? g.boss.name +
      ' / FASE ' +
      g.boss.phase +
      ' · ' +
      (g.boss.warning
        ? 'ATAQUE'
        : !g.boss.open
          ? 'PROTEGIDO'
          : g.boss.mode === 'core'
            ? t('s0256')
            : 'VULNERABLE')
    : '';
  if (g.boss?.alive) renderBossLife($('bossBar'), $('bossPercent'), g.boss);
  const effects = Object.entries(g.effects)
    .filter(([, v]) => v > 0)
    .map(([k, v]) => [k, (LABELS[k] || k) + ' ' + Math.ceil(v) + 's']);
  if (g.cannon?.ammo) effects.push(['cannon', t('s0257') + g.cannon.ammo]);
  const strike = Math.max(0, ...g.balls.map((b) => b.strike || 0));
  if (strike > 0)
    effects.push(['strike', 'IMPACTO ×2 ' + Math.ceil(strike) + 's']);
  if (g.shield) effects.push(['shield', 'ESCUDO']);
  if (g.jam > 0)
    effects.push(['jam', 'INTERFERENCIA ' + Math.ceil(g.jam) + 's']);
  if (g.combo > 1) effects.push(['combo', 'COMBO ×' + g.combo]);
  renderPowers($('powerHud'), effects);
  const hint = $('hint'),
    tip = tipFor(g, mode.id);
  animateHint(hint, tip);
}
// Retain DOM nodes across timer ticks so the animation doesn't restart every second.
const special = { strike: '✦', jam: '!', combo: '×' };
export function powerIcon(key) {
  const art = POWER_ART[key],
    ns = 'http://www.w3.org/2000/svg';
  if (!art) {
    const b = document.createElement('b');
    b.textContent = special[key] || '·';
    b.setAttribute('aria-hidden', 'true');
    return b;
  }
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 -0.5 8 5.5');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('shape-rendering', 'crispEdges');
  for (const [x, y, w, h, c, a] of art.inner) {
    const r = document.createElementNS(ns, 'rect');
    for (const [k, v] of Object.entries({
      x,
      y,
      width: w,
      height: h,
      fill: c,
      opacity: a,
    }))
      r.setAttribute(k, v);
    svg.append(r);
  }
  return svg;
}
const observed = new WeakSet();
export function fitPowers(row) {
  if (!row.clientWidth) return;
  const items = [...row.children];
  const full =
    items.reduce(
      (sum, item) =>
        sum +
        item.querySelector('.power-label').scrollWidth +
        (item.dataset.power === 'combo' ? 10 : 30),
      0,
    ) +
    Math.max(0, items.length - 1) * 4;
  row.classList.toggle('icons-only', full > row.clientWidth - 2);
}
export function renderPowers(row, effects) {
  if (!observed.has(row)) {
    observed.add(row);
    if (typeof ResizeObserver !== 'undefined')
      new ResizeObserver(() => fitPowers(row)).observe(row);
  }
  const signature = effects.map(([k, v]) => k + ':' + v).join('|');
  if (row.dataset.signature === signature) return;
  row.dataset.signature = signature;
  const existing = new Map([...row.children].map((x) => [x.dataset.power, x]));
  for (const [key, label] of effects) {
    let item = existing.get(key);
    if (!item) {
      item = document.createElement('span');
      item.className = 'power-chip';
      item.dataset.power = key;
      const text = document.createElement('span');
      text.className = 'power-label';
      item.append(powerIcon(key), text);
      row.append(item);
    }
    existing.delete(key);
    item.querySelector('.power-label').textContent = label;
    if (key === 'combo')
      item.querySelector('b').textContent = label.match(/×\d+/)?.[0] || label;
    item.title = label;
    item.setAttribute('aria-label', label);
  }
  for (const item of existing.values()) item.remove();
  fitPowers(row);
}
function createHeart(animate = false) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 9 8');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', 'pixel-heart' + (animate ? ' pixel-heart--enter' : ''));
  svg.setAttribute('shape-rendering', 'crispEdges');
  for (const [d, fill] of [
    ['M1 0h2v1h3V0h2v1h1v4H8v1H7v1H6v1H3V7H2V6H1V5H0V1h1Z', '#741c40'],
    ['M1 1h2v1h3V1h2v4H7v1H6v1H3V6H2V5H1Z', '#ff577d'],
    ['M1 1h2v1H2v1H1Z', '#ffe0e8'],
  ]) {
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', d);
    path.setAttribute('fill', fill);
    svg.append(path);
  }
  if (animate) svg.addEventListener('animationend', () => svg.classList.remove('pixel-heart--enter'), { once: true });
  return svg;
}

export function renderLives(el, count, feedback = null) {
  const n = Math.max(0, Math.trunc(count));
  const previous = Number(el.dataset.count);
  if (el.dataset.count === String(n)) return;
  const oldVisible = Number.isFinite(previous) ? Math.min(5, previous) : 0;
  const visible = Math.min(5, n);
  const existing = [...el.querySelectorAll('.pixel-heart')];

  if (!Number.isFinite(previous)) {
    el.replaceChildren();
    for (let i = 0; i < visible; i++) el.append(createHeart(false));
  } else if (n < previous) {
    const removeCount = Math.max(0, oldVisible - visible);
    for (let i = 0; i < removeCount; i++) {
      const heart = existing.pop();
      if (!heart) break;
      feedback?.loseHeart(heart);
      heart.remove();
    }
    // For reserves above five, animate a representative heart while the +N count changes.
    if (!removeCount && previous > 5 && existing.length) {
      const overflowLoss = Math.min(previous - n, 3);
      for (let i = 0; i < overflowLoss; i++) feedback?.loseHeart(existing.at(-1));
    }
  } else if (n > previous) {
    for (let i = oldVisible; i < visible; i++) el.append(createHeart(!!feedback));
  }

  let more = el.querySelector('.life-overflow');
  if (n > 5) {
    if (!more) {
      more = document.createElement('span');
      more.className = 'life-overflow';
      el.append(more);
    }
    more.textContent = '+' + (n - 5);
    if (feedback && Number.isFinite(previous) && n > previous) {
      more.classList.remove('life-overflow--pop');
      // Restart the short pop without replacing the node.
      void more.offsetWidth;
      more.classList.add('life-overflow--pop');
    }
  } else if (more) more.remove();

  el.dataset.count = String(n);
  el.setAttribute('aria-label', `${n} ${n === 1 ? 'vida' : 'vidas'}`);
  if (Number.isFinite(previous) && n < previous) feedback?.showLost(n);
}

export function renderBossLife(row, label, boss) {
  const hp = Math.max(0, Math.min(boss.max, boss.hp)),
    percent = (hp / boss.max) * 100;
  const signature = hp + '/' + boss.max;
  if (row.dataset.life === signature && row.children.length === boss.max)
    return;
  row.dataset.life = signature;
  label.textContent = Number(percent.toFixed(1)).toLocaleString('es') + ' %';
  row.setAttribute('aria-valuemax', boss.max);
  row.setAttribute('aria-valuenow', hp);
  row.setAttribute('aria-valuetext', hp + ' de ' + boss.max + ' HP');
  if (row.children.length !== boss.max) {
    row.replaceChildren();
    for (let i = 0; i < boss.max; i++) {
      const cell = document.createElement('span');
      cell.append(document.createElement('i'));
      row.append(cell);
    }
  }
  row.style.setProperty(
    '--boss-life-color',
    percent > 200 / 3 ? '#59edc1' : percent > 100 / 3 ? '#ffcc55' : '#ff577d',
  );
  for (let i = 0; i < boss.max; i++)
    row.children[i].firstChild.style.width =
      Math.max(0, Math.min(1, hp - i)) * 100 + '%';
}

const hintStates = new WeakMap();
export function animateHint(hint, tip) {
  const old = hintStates.get(hint);
  if (old?.tip === tip || (!old && hint.textContent === tip)) return;
  old?.anim?.cancel();
  const state = { tip, anim: null };
  hintStates.set(hint, state);
  hint.title = tip;
  if (
    globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ||
    !hint.animate
  ) {
    hint.textContent = tip;
    return;
  }
  const enter = () => {
    if (hintStates.get(hint) !== state) return;
    hint.textContent = tip;
    state.anim = hint.animate(
      [
        { opacity: 0, transform: 'translateY(5px)', filter: 'blur(3px)' },
        { opacity: 1, transform: 'translateY(0)', filter: 'blur(0)' },
      ],
      { duration: 220, easing: 'ease-out' },
    );
  };
  state.anim = hint.animate(
    [
      { opacity: 1, transform: 'translateY(0)' },
      { opacity: 0, transform: 'translateY(-5px)', filter: 'blur(3px)' },
    ],
    { duration: 140, easing: 'ease-in' },
  );
  if (state.anim) state.anim.onfinish = enter;
  else enter();
}
