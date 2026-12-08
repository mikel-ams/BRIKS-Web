import { t } from '../i18n/t.js';

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const normalizeScore = (value) => {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? Math.max(0, Math.round(numeric)) : 0;
};

export function formatHudScore(value) {
  const score = normalizeScore(value);
  return String(score).padStart(6, '0');
}

// Animates only the HUD presentation; the game's score remains authoritative.
export class ScoreCounter {
  constructor(el, options = {}) {
    this.el = el;
    this.now = options.now || (() => globalThis.performance?.now?.() ?? Date.now());
    this.raf = options.raf || ((callback) => globalThis.requestAnimationFrame?.(callback));
    this.cancel = options.cancel || ((id) => globalThis.cancelAnimationFrame?.(id));
    this.reducedMotion = options.reducedMotion ?? !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    this.target = null;
    this.value = 0;
    this.from = 0;
    this.startedAt = 0;
    this.duration = 0;
    this.frame = 0;
    this.tick = this.tick.bind(this);
  }

  update(value) {
    const next = normalizeScore(value);
    const now = this.now();
    if (this.target === null) {
      this.target = this.value = next;
      this.render(next);
      return;
    }
    if (next === this.target) return;

    const current = this.sample(now);
    if (next < this.target || this.reducedMotion || typeof this.raf !== 'function') {
      this.stop();
      this.target = this.value = next;
      this.render(next);
      return;
    }

    this.from = current;
    this.target = next;
    this.startedAt = now;
    const delta = Math.max(1, next - current);
    this.duration = clamp(300 + Math.log10(delta) * 105, 320, 780);
    if (!this.frame) this.frame = this.raf(this.tick) || 0;
    if (!this.frame) {
      this.value = next;
      this.render(next);
    }
  }

  sample(now) {
    if (!this.duration || this.target === null) return this.value;
    const progress = clamp((now - this.startedAt) / this.duration, 0, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    return this.from + (this.target - this.from) * eased;
  }

  tick() {
    this.frame = 0;
    const progress = clamp((this.now() - this.startedAt) / this.duration, 0, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    this.value = progress >= 1 ? this.target : this.from + (this.target - this.from) * eased;
    this.render(this.value);
    if (progress < 1) {
      this.frame = this.raf(this.tick) || 0;
      if (!this.frame) {
        this.value = this.target;
        this.render(this.target);
      }
    } else {
      this.value = this.target;
      this.render(this.target);
      this.duration = 0;
    }
  }

  render(value) {
    if (this.el) this.el.textContent = formatHudScore(value);
  }

  stop() {
    if (this.frame) this.cancel(this.frame);
    this.frame = 0;
    this.duration = 0;
  }

  clear(value = 0) {
    this.stop();
    this.target = this.value = normalizeScore(value);
    this.from = this.value;
    this.render(this.value);
  }
}

const HEART_PIXELS = [
  [1, 1, -5, -8, 0, '#ffe0e8'],
  [5, 0, -1, -11, 24, '#ff577d'],
  [9, 1, 5, -9, 42, '#ff577d'],
  [12, 3, 9, -3, 16, '#741c40'],
  [2, 5, -8, 2, 34, '#ff577d'],
  [6, 5, -2, 8, 8, '#ffe0e8'],
  [10, 6, 5, 8, 28, '#ff577d'],
  [4, 8, -5, 12, 48, '#741c40'],
  [8, 8, 2, 13, 18, '#ff577d'],
];

export class LifeFeedback {
  constructor(layer, options = {}) {
    this.layer = layer;
    this.reducedMotion = options.reducedMotion ?? !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    this.messageTimer = 0;
  }

  loseHeart(heart) {
    if (!this.layer || !heart || this.reducedMotion) return;
    const rect = heart.getBoundingClientRect();
    if (!(rect.width > 0 && rect.height > 0)) return;
    const fx = document.createElement('span');
    fx.className = 'life-heart-fall';
    fx.style.left = `${rect.left}px`;
    fx.style.top = `${rect.top}px`;
    fx.style.width = `${rect.width}px`;
    fx.style.height = `${rect.height}px`;
    const icon = heart.cloneNode(true);
    icon.classList.add('life-heart-fall__icon');
    icon.setAttribute('aria-hidden', 'true');
    fx.append(icon);
    for (const [x, y, dx, dy, delay, color] of HEART_PIXELS) {
      const pixel = document.createElement('i');
      pixel.className = 'life-heart-pixel';
      pixel.style.setProperty('--pixel-x', `${x}px`);
      pixel.style.setProperty('--pixel-y', `${y}px`);
      pixel.style.setProperty('--pixel-dx', `${dx}px`);
      pixel.style.setProperty('--pixel-dy', `${dy}px`);
      pixel.style.setProperty('--pixel-delay', `${delay}ms`);
      pixel.style.setProperty('--pixel-color', color);
      fx.append(pixel);
    }
    fx.addEventListener('animationend', (event) => {
      if (event.target === fx) fx.remove();
    });
    this.layer.append(fx);
    globalThis.setTimeout?.(() => fx.remove(), 900);
  }

  showLost(remaining) {
    if (!this.layer) return;
    this.layer.querySelectorAll('.life-feedback').forEach((node) => node.remove());
    if (this.messageTimer) globalThis.clearTimeout?.(this.messageTimer);
    const stage = document.getElementById('stage')?.getBoundingClientRect();
    const message = document.createElement('div');
    message.className = 'life-feedback life-feedback--loss';
    message.setAttribute('role', 'status');
    message.setAttribute('aria-live', 'polite');
    const title = document.createElement('strong');
    title.className = 'life-feedback__title';
    title.textContent = t('s0374');
    const detail = document.createElement('span');
    detail.className = 'life-feedback__detail';
    detail.textContent = `${t(remaining === 1 ? 's0376' : 's0375')} · ${remaining}`;
    message.append(title, detail);
    if (stage) {
      message.style.left = `${stage.left + stage.width / 2}px`;
      message.style.top = `${stage.top + Math.min(24, stage.height * 0.055)}px`;
    }
    this.layer.append(message);
    this.messageTimer = globalThis.setTimeout?.(() => {
      message.remove();
      this.messageTimer = 0;
    }, this.reducedMotion ? 950 : 1250) || 0;
  }

  clear() {
    if (this.messageTimer) globalThis.clearTimeout?.(this.messageTimer);
    this.messageTimer = 0;
    this.layer?.replaceChildren();
  }
}
