// Cosmetic Easter egg. The original typographic dot travels across the home screen.
// Temporary inline glyph wrappers preserve layout and are restored on exit.
export function initTitleGame() {
  const dot = document.getElementById('titleDot'),
    menu = document.getElementById('menu');
  if (!dot || !menu) return;
  const screen = document.getElementById('screen'),
    settings = document.getElementById('settings');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0,
    layer = null,
    fly = null,
    ctx = null,
    parts = [],
    targets = [],
    wrappers = [],
    t0 = 0,
    last = 0,
    x = 0,
    y = 0,
    vx = 0,
    vy = 0,
    rx = 5,
    ry = 5,
    ox = 0,
    oy = 0;
  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    layer?.remove();
    layer = fly = null;
    ctx = null;
    dot.classList.remove('title-playing');
    menu.classList.remove('title-game-active');
    for (const target of targets) target.el.classList.remove('title-broken');
    for (const { wrapper, node } of wrappers)
      if (wrapper.isConnected) wrapper.replaceWith(node);
    wrappers = [];
    targets = [];
    parts = [];
  }
  function prepareGlyphs() {
    // The pre-existing title glyphs already have separate boxes. Other text nodes
    // are wrapped temporarily, without changing button handlers or accessible names.
    const glyphs = [...menu.querySelectorAll('.hero-letters i')];
    const walker = document.createTreeWalker(menu, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const p = node.parentElement;
        return !node.nodeValue.trim() ||
          p.closest('#titleDot,.hero-letters,[aria-hidden="true"],script,style')
          ? NodeFilter.FILTER_REJECT
          : NodeFilter.FILTER_ACCEPT;
      },
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    const segment = globalThis.Intl?.Segmenter
      ? new Intl.Segmenter('es', { granularity: 'grapheme' })
      : null;
    for (const node of nodes) {
      const wrapper = document.createElement('briks-text');
      const chars = segment
        ? [...segment.segment(node.nodeValue)].map((g) => g.segment)
        : Array.from(node.nodeValue);
      for (const ch of chars) {
        if (/\s/u.test(ch)) {
          wrapper.append(document.createTextNode(ch));
          continue;
        }
        const glyph = document.createElement('briks-glyph');
        glyph.textContent = ch;
        wrapper.append(glyph);
        glyphs.push(glyph);
      }
      node.replaceWith(wrapper);
      wrappers.push({ wrapper, node });
    }
    const view = screen.getBoundingClientRect();
    return glyphs.flatMap((el) => {
      const b = el.getBoundingClientRect();
      if (
        b.width < 0.5 ||
        b.height < 0.5 ||
        b.right <= Math.max(0, view.left) ||
        b.left >= Math.min(innerWidth, view.right) ||
        b.bottom <= Math.max(0, view.top) ||
        b.top >= Math.min(innerHeight, view.bottom)
      )
        return [];
      const color = getComputedStyle(el).color;
      return [
        {
          el,
          left: b.left,
          right: b.right,
          top: b.top,
          bottom: b.bottom,
          cx: b.left + b.width / 2,
          cy: b.top + b.height / 2,
          color,
          hit: false,
        },
      ];
    });
  }
  function makeDot() {
    const b = dot.getBoundingClientRect(),
      style = getComputedStyle(dot);
    // Match the original punctuation glyph, including its font, dimensions and shadow.
    fly = document.createElement('span');
    fly.className = 'title-easter-dot';
    fly.textContent = dot.textContent;
    for (const key of [
      'fontFamily',
      'fontSize',
      'fontWeight',
      'fontStyle',
      'fontStretch',
      'fontVariant',
      'letterSpacing',
      'lineHeight',
      'color',
      'textShadow',
      'textAlign',
    ])
      fly.style[key] = style[key];
    fly.style.width = b.width + 'px';
    fly.style.height = b.height + 'px';
    layer.append(fly);
    const size = parseFloat(style.fontSize) || 72;
    ctx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const metrics = ctx.measureText(dot.textContent);
    const ascent = metrics.actualBoundingBoxAscent || size * 0.13,
      descent = Math.max(0, metrics.actualBoundingBoxDescent || 0);
    const fa = metrics.fontBoundingBoxAscent || size * 0.8,
      fd = metrics.fontBoundingBoxDescent || size * 0.2;
    ox = b.width / 2;
    oy = (b.height - fa - fd) / 2 + fa + (descent - ascent) / 2;
    rx = Math.max(
      3,
      ((metrics.actualBoundingBoxLeft || 0) +
        (metrics.actualBoundingBoxRight || size * 0.12)) /
        2,
    );
    ry = Math.max(3, (ascent + descent) / 2);
    x = b.left + ox;
    y = b.top + oy;
    fly.style.transform = `translate3d(${b.left}px,${b.top}px,0)`;
  }
  function breakGlyph(target) {
    target.hit = true;
    target.el.classList.add('title-broken');
    const w = target.right - target.left,
      h = target.bottom - target.top,
      count = Math.max(4, Math.min(18, Math.round((w * h) / 180)));
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2,
        s = 30 + Math.random() * 135;
      parts.push({
        x: target.left + Math.random() * w,
        y: target.top + Math.random() * h,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        size: 1 + Math.random() * 2.2,
        life: 0.27 + Math.random() * 0.48,
        color: target.color,
      });
    }
    if (parts.length > 500) parts.splice(0, parts.length - 500);
  }
  function run(t) {
    if (
      !layer ||
      menu.hidden ||
      screen.hidden ||
      document.hidden ||
      settings.open ||
      reduce.matches ||
      t - t0 > 45000
    ) {
      stop();
      return;
    }
    const W = innerWidth,
      H = innerHeight,
      dt = Math.min(0.045, Math.max(0, (t - last) / 1000));
    last = t;
    if (layer.firstChild.width !== W || layer.firstChild.height !== H) {
      stop();
      return;
    }
    ctx.clearRect(0, 0, W, H);
    // Constant speed, specular rebounds within the visible menu viewport.
    const bounds = screen.getBoundingClientRect(),
      left = Math.max(0, bounds.left) + rx,
      right = Math.min(W, bounds.right) - rx,
      top = Math.max(0, bounds.top) + ry,
      bottom = Math.min(H, bounds.bottom) - ry;
    if (right <= left || bottom <= top) {
      stop();
      return;
    }
    const steps = Math.max(1, Math.ceil((Math.hypot(vx, vy) * dt) / 3));
    for (let i = 0; i < steps; i++) {
      const px = x,
        py = y;
      x += (vx * dt) / steps;
      y += (vy * dt) / steps;
      if (x < left || x > right) {
        x = Math.max(left, Math.min(right, x));
        vx = x === left ? Math.abs(vx) : -Math.abs(vx);
      }
      if (y < top || y > bottom) {
        y = Math.max(top, Math.min(bottom, y));
        vy = y === top ? Math.abs(vy) : -Math.abs(vy);
      }
      for (const g of targets)
        if (
          !g.hit &&
          x + rx >= g.left &&
          x - rx <= g.right &&
          y + ry >= g.top &&
          y - ry <= g.bottom
        ) {
          breakGlyph(g);
          if (px + rx <= g.left || px - rx >= g.right) vx *= -1;
          else if (py + ry <= g.top || py - ry >= g.bottom) vy *= -1;
          // Already overlapping at launch: break the glyph but do not trap the dot.
          break;
        }
    }
    fly.style.transform = `translate3d(${x - ox}px,${y - oy}px,0)`;
    for (const p of parts) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 210 * dt;
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 3));
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.size, p.size);
    }
    ctx.globalAlpha = 1;
    parts = parts.filter((p) => p.life > 0);
    if (targets.every((g) => g.hit) && parts.length === 0) {
      stop();
      return;
    }
    frame = requestAnimationFrame(run);
  }
  dot.addEventListener('click', () => {
    if (frame) {
      stop();
      return;
    }
    if (reduce.matches || menu.hidden) return;
    menu.classList.add('title-game-active');
    targets = prepareGlyphs();
    layer = document.createElement('div');
    layer.className = 'title-easter-layer';
    layer.setAttribute('aria-hidden', 'true');
    const canvas = document.createElement('canvas');
    canvas.className = 'title-easter-canvas';
    canvas.width = innerWidth;
    canvas.height = innerHeight;
    layer.append(canvas);
    (document.fullscreenElement || document.body).append(layer);
    ctx = canvas.getContext('2d');
    if (!ctx) {
      stop();
      return;
    }
    makeDot();
    dot.classList.add('title-playing');
    const speed = Math.max(115, Math.min(190, screen.clientWidth * 0.35)),
      angle = Math.PI * (0.18 + Math.random() * 0.16);
    vx = -Math.cos(angle) * speed;
    vy = -Math.sin(angle) * speed;
    t0 = last = performance.now();
    frame = requestAnimationFrame(run);
  });
  // Any menu action, scroll, resize or visibility change restores the exact DOM.
  menu.querySelector('.home-actions')?.addEventListener('click', stop, true);
  screen.addEventListener(
    'scroll',
    () => {
      if (frame) stop();
    },
    { passive: true },
  );
  window.addEventListener('resize', () => {
    if (frame) stop();
  });
  window.addEventListener('pagehide', stop);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
  });
}
