import { projectField, activeTilt } from '../render/foreground-tilt.js';

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function formatScoreAmount(amount) {
  const value = Math.round(Number(amount));
  return Number.isFinite(value) && value > 0 ? `+${value}` : '';
}

export function scoreTone(detail = {}) {
  if (detail.kind === 'boss' || detail.kind === 'bossReward') return 'boss';
  if (detail.kind === 'bonus') return 'bonus';
  if ((Number(detail.combo) || 0) >= 4) return 'combo';
  return 'base';
}

// DOM overlay shared by Canvas and WebGL. It never participates in simulation.
export class ScorePopups {
  constructor(layer) {
    this.layer = layer;
    this.queue = [];
    this.frame = 0;
    this.generation = 0;
    this.serial = 0;
    this.motionReduced = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  }

  clear() {
    this.generation++;
    this.queue.length = 0;
    if (this.frame) globalThis.cancelAnimationFrame?.(this.frame);
    this.frame = 0;
    this.layer.replaceChildren();
    this.close();
  }

  game(detail, pos, canvas) {
    const amount = Math.round(Number(detail?.amount));
    if (!this.layer || !Number.isFinite(amount) || amount <= 0 || !pos || !canvas || document.hidden) return;
    const rect = canvas.getBoundingClientRect();
    if (!(rect.width > 0 && rect.height > 0)) return;
    const field = activeTilt(canvas.briksTilt)
      ? projectField(pos.x, pos.y, 5, canvas.briksTilt)
      : pos;
    if (!Number.isFinite(field.x) || !Number.isFinite(field.y)) return;
    this.queue.push({
      amount,
      tone: scoreTone(detail),
      x: rect.left + (field.x / 144) * rect.width,
      y: rect.top + (field.y / 256) * rect.height,
      bounds: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom },
    });
    if (this.queue.length > 12) this.queue.shift();
    if (this.frame) return;
    const generation = this.generation;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      if (generation !== this.generation) return;
      for (const item of this.queue.splice(0)) this.show(item);
    });
  }

  show(item) {
    if (this.layer.showPopover && !this.layer.matches(':popover-open')) {
      try { this.layer.showPopover(); } catch {}
    }
    const el = document.createElement('span');
    el.className = 'score-pop score-pop--' + item.tone;
    el.textContent = formatScoreAmount(item.amount);
    el.setAttribute('aria-hidden', 'true');
    this.layer.append(el);

    const width = el.offsetWidth || 52;
    const height = el.offsetHeight || 20;
    const prior = [...this.layer.children].filter(node => node !== el);
    while (prior.length > 4) prior.shift().remove();
    const occupied = prior.map(node => node.getBoundingClientRect());
    const offsets = [
      [0, -16], [15, -30], [-15, -30], [0, -44],
      [22, -12], [-22, -12], [13, -48], [-13, -48], [0, 12],
    ];
    const halfW = width / 2 + 6;
    const halfH = height / 2 + 6;
    let best = null;
    for (const [dx, dy] of offsets) {
      const x = clamp(item.x + dx, item.bounds.left + halfW, item.bounds.right - halfW);
      const y = clamp(item.y + dy, item.bounds.top + halfH, item.bounds.bottom - halfH);
      const overlap = occupied.reduce((sum, rect) => {
        const ox = Math.max(0, (width + rect.width) * 0.52 - Math.abs(x - (rect.left + rect.width / 2)));
        const oy = Math.max(0, (height + rect.height) * 0.68 - Math.abs(y - (rect.top + rect.height / 2)));
        return sum + ox * oy;
      }, 0);
      if (!best || overlap < best.overlap) best = { x, y, overlap };
      if (overlap === 0) break;
    }
    el.style.left = best.x + 'px';
    el.style.top = best.y + 'px';
    // Deterministic visual variation: never consume the gameplay RNG.
    el.style.setProperty('--score-angle', (((this.serial++ % 5) - 2) * 1.8) + 'deg');

    let removed = false;
    const remove = () => {
      if (removed) return;
      removed = true;
      el.remove();
      if (!this.layer.childElementCount) this.close();
    };
    el.addEventListener('animationend', remove, { once: true });
    setTimeout(remove, this.motionReduced ? 520 : 900);
  }

  close() {
    if (this.layer.hidePopover && this.layer.matches(':popover-open')) {
      try { this.layer.hidePopover(); } catch {}
    }
  }
}
