import { t } from '../i18n/t.js';
import { projectField, activeTilt } from '../render/foreground-tilt.js';
export const IMPACTS = {
  explosion: {
    words: ['BANG!!', 'BOOM!', 'KABOOM!', 'BLAM!', 'POW!', 'KRA-BOOM!'],
    color: '#ffcc55',
    shadow: '#fc5489',
    chance: 0.3,
    delay: 350,
  },
  laser: {
    words: ['PEW!', 'PEW! PEW!', t('s0258'), 'ZZZAP!', 'PZZT!', 'VZZZT!'],
    color: '#65eaff',
    shadow: '#697eff',
    chance: 0.08,
    delay: 600,
  },
  magnet: {
    words: ['CLACK!', 'SNAP!', 'CLING!', 'CLICK!', 'KLIK!', 'CATCH!'],
    color: '#cf9aff',
    shadow: '#fc5489',
    chance: 0.25,
    delay: 450,
  },
  thunder: {
    words: ['ZAP!!', 'KRAK!', 'ZZZT!', 'CRACK!', 'KRRRT!', 'BZZZ!'],
    color: '#f9ff85',
    shadow: '#65eaff',
    chance: 0.35,
    delay: 350,
  },
  fire: {
    words: ['FWOOSH!', 'WHOOSH!', 'FLARE!', 'BURN!', 'FSHHH!', 'FWASH!'],
    color: '#ff9b4a',
    shadow: '#e94656',
    chance: 0.12,
    delay: 450,
  },
  boss: {
    words: ['BAM!', 'THUMP!', 'WHAM!', 'SMASH!', 'CRUNCH!', 'KRAK!'],
    color: '#ffcc55',
    shadow: '#f34856',
    chance: 0.25,
    delay: 350,
  },
  blocked: {
    words: ['BLOCK!', 'CLANG!', 'PING!', 'TINK!', 'CLINK!', 'DENIED!'],
    color: '#79eaff',
    shadow: '#6178d9',
    chance: 0.22,
    delay: 350,
  },
  menu: {
    words: ['CLICK!', 'POP!', 'GO!', 'TAP!', 'SNAP!', 'BLIP!'],
    color: '#b9ff54',
    shadow: '#fc5489',
    chance: 0.15,
    delay: 180,
  },
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function eventKind(event, detail) {
  return event === 'boss' || event === 'bossPhase'
    ? 'boss'
    : event === 'bossGuard'
      ? 'blocked'
      : event === 'explosion' || event === 'bossDefeat'
        ? 'explosion'
        : event === 'laserShot'
          ? 'laser'
          : event === 'bounce' && detail === 'sticky'
            ? 'magnet'
            : event === 'thunder'
              ? 'thunder'
              : event === 'fireHit'
                ? 'fire'
                : null;
}
export function menuAnchor(rect, x, y, keyboard = false, tilt = 0) {
  const px = keyboard
      ? rect.left + rect.width / 2
      : clamp(x, rect.left, rect.left + rect.width),
    py = keyboard
      ? rect.top + rect.height / 2
      : clamp(y, rect.top, rect.top + rect.height);
  const rx = (px - rect.left) / Math.max(1, rect.width),
    ry = (py - rect.top) / Math.max(1, rect.height);
  return {
    x: px,
    y: py,
    angle: clamp((rx - 0.5) * 24 + (ry - 0.5) * 6 + tilt * 3, -17, 17),
  };
}
export function chooseImpact(kind, mode, random = Math.random) {
  const p = IMPACTS[kind];
  if (
    !p ||
    mode === 'off' ||
    (mode !== 'always' &&
      random() >= Math.min(1, p.chance * (mode === 'subtle' ? 0.6 : 1.25)))
  )
    return null;
  const variant = Math.min(
    p.words.length - 1,
    Math.floor(random() * p.words.length),
  );
  return { ...p, word: p.words[variant], variant };
}
export class ImpactTypography {
  constructor(layer, settings, random = Math.random) {
    this.layer = layer;
    this.settings = settings;
    this.random = random;
    this.last = new Map();
    this.lastAny = -Infinity;
    this.motion = matchMedia('(prefers-reduced-motion: reduce)');
    this.pending = 0;
    this.words = new Map();
  }
  clear() {
    this.pending++;
    this.layer.replaceChildren();
    if (this.layer.hidePopover && this.layer.matches(':popover-open'))
      this.layer.hidePopover();
  }
  game(event, detail, pos, canvas) {
    const kind = eventKind(event, detail);
    if (!kind || !pos) return;
    const r = canvas.getBoundingClientRect();
    const p = activeTilt(canvas.briksTilt)
      ? projectField(pos.x, pos.y, 5, canvas.briksTilt)
      : pos;
    this.show(
      kind,
      {
        x: r.left + (p.x / 144) * r.width,
        y: r.top + (p.y / 256) * r.height,
        angle: (this.random() - 0.5) * 20,
      },
      r,
      false,
    );
  }
  menu(event, button, tilt = 0) {
    const r = button.getBoundingClientRect(),
      a = menuAnchor(r, event.clientX, event.clientY, event.detail === 0, tilt);
    this.show(
      'menu',
      a,
      { left: 0, top: 0, width: innerWidth, height: innerHeight },
      true,
    );
  }
  show(kind, anchor, bounds, menu) {
    const mode = this.settings.impactTypography;
    if (this.motion.matches || mode === 'off' || document.hidden) return;
    const now = performance.now(),
      config = IMPACTS[kind];
    if (
      !config ||
      (mode !== 'always' &&
        (now - this.lastAny < 160 ||
          now - (this.last.get(kind) ?? -Infinity) < config.delay ||
          this.layer.childElementCount >= 3))
    )
      return;
    const p = chooseImpact(kind, mode, this.random);
    if (!p) return;
    if (this.words.get(kind) === p.word) {
      p.variant = (p.variant + 1) % p.words.length;
      p.word = p.words[p.variant];
    }
    this.words.set(kind, p.word);
    this.last.set(kind, now);
    this.lastAny = now;
    const ticket = this.pending;
    // Capture the original button coordinates before its navigation callback; paint afterwards above the next panel.
    requestAnimationFrame(() => {
      if (
        ticket !== this.pending ||
        this.settings.impactTypography !== mode ||
        document.hidden
      )
        return;
      // Always displays every eligible event, replacing the oldest text rather
      // than queuing behind a crowded effect layer.
      if (mode === 'always') {
        while (this.layer.childElementCount >= 3)
          this.layer.firstElementChild.remove();
      } else if (this.layer.childElementCount >= 3) return;
      const modal = document.getElementById('settings');
      if (this.layer.showPopover) {
        try {
          if (modal?.open && menu && this.layer.matches(':popover-open'))
            this.layer.hidePopover();
          if (!this.layer.matches(':popover-open')) this.layer.showPopover();
        } catch {}
      } else if (modal?.open && menu) modal.append(this.layer);
      else if (this.layer.parentElement !== document.body)
        document.body.append(this.layer);
      const el = document.createElement('span');
      el.className =
        'impact-sfx impact-' +
        (p.variant % 3) +
        (menu ? ' impact-menu' : '') +
        (mode === 'subtle' ? ' impact-subtle' : '');
      el.textContent = p.word;
      el.style.setProperty('--impact-fg', p.color);
      el.style.setProperty('--impact-shadow', p.shadow);
      const prior = [...this.layer.children].filter((x) => x !== el);
      const angles = [-18, -12, -6, 6, 12, 18].filter((a) =>
        prior.every((x) => Math.abs(a - Number(x.dataset.angle)) >= 6),
      );
      const angle = (angles.length ? angles : [-18, 18])[
        Math.floor(this.random() * (angles.length || 2))
      ];
      el.dataset.angle = angle;
      el.style.setProperty('--impact-angle', `${angle}deg`);
      el.style.animationDuration = 750 + Math.floor(this.random() * 301) + 'ms';
      el.style.setProperty('--impact-dir', anchor.angle < 0 ? '-1' : '1');
      if (!menu)
        el.style.fontSize =
          Math.min(
            mode === 'subtle' ? 29 : 46,
            Math.max(15, bounds.width * (mode === 'subtle' ? 0.064 : 0.085)),
          ) + 'px';
      el.style.left = anchor.x + 'px';
      el.style.top = anchor.y + 'px';
      this.layer.append(el);
      const w = el.offsetWidth,
        h = el.offsetHeight,
        margin = 8,
        halfW = Math.min(bounds.width / 2 - margin, w * 0.59 + h * 0.17 + 8),
        halfH = Math.min(bounds.height / 2 - margin, h * 0.65 + w * 0.14 + 18);
      const occupied = prior.map((x) => ({
        x: parseFloat(x.style.left),
        y: parseFloat(x.style.top),
        w: x.offsetWidth,
        h: x.offsetHeight,
      }));
      const candidates = [
        [0, 0],
        [0, -h * 1.5],
        [w * 0.8, 0],
        [-w * 0.8, 0],
        [0, h * 1.5],
        [w * 0.7, -h * 1.5],
        [-w * 0.7, h * 1.5],
        [-w * 0.7, -h * 1.5],
        [w * 0.7, h * 1.5],
      ];
      let best = null;
      for (const [dx, dy] of candidates) {
        const x = clamp(
            anchor.x + dx,
            bounds.left + halfW + margin,
            bounds.left + bounds.width - halfW - margin,
          ),
          y = clamp(
            anchor.y + dy,
            bounds.top + halfH + margin,
            bounds.top + bounds.height - halfH - margin,
          );
        const overlap = occupied.reduce(
          (n, o) =>
            n +
            Math.max(0, (o.w + w) * 0.56 - Math.abs(x - o.x)) *
              Math.max(0, (o.h + h) * 0.75 - Math.abs(y - o.y)),
          0,
        );
        if (!best || overlap < best.overlap) best = { x, y, overlap };
        if (!overlap) break;
      }
      if (best.overlap > 0 && prior.length) prior[0].remove();
      el.style.left = best.x + 'px';
      el.style.top = best.y + 'px';
      const remove = () => {
        el.remove();
        if (
          !this.layer.childElementCount &&
          this.layer.hidePopover &&
          this.layer.matches(':popover-open')
        )
          this.layer.hidePopover();
      };
      el.addEventListener('animationend', remove, { once: true });
      setTimeout(remove, 1100);
    });
  }
}
