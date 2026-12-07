import { t } from '../i18n/t.js';
import { SHOTS, shotSpec } from '../game/boss-shots.js';
import { sprite } from '../render/spritefactory.js';
import { blockColor, blockDetails } from '../render/scene.js';
import { blocksFrom } from '../game/blocks.js';
import { dialog } from './menus.js';
import { POWERUP_GUIDE, BLOCK_GUIDE } from './guide-data.js';

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};

// Render the same face and full-health pips used by the game, not concept art.
export function blockPreview(item, palette, colorIndex = 0) {
  const b = blocksFrom([item.id + '........'])[0];
  b.x = b.y = 0;
  b.color = colorIndex;
  const color = blockColor(b, palette);
  const canvas = document.createElement('canvas');
  const scale = 3;
  canvas.width = Math.round(b.w * scale);
  canvas.height = Math.round(b.h * scale);
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sprite(color, b.type), 0, 0, canvas.width, canvas.height);
  blockDetails(
    (x, y, w, h, z, c, k, angle, alpha = 1) => {
      ctx.fillStyle = c;
      ctx.globalAlpha = alpha;
      ctx.fillRect(
        Math.round(x) * scale,
        Math.round(y) * scale,
        Math.round(w * scale),
        Math.round(h * scale),
      );
    },
    b,
    color,
  );
  ctx.globalAlpha = 1;
  canvas.className = 'guide-block-sprite';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', item.label + ' · bloque real del juego');
  return canvas;
}

function attachPreview(kind, item, preview) {
  const visual = el('div', 'guide-visual single');
  const stage = el('figure', 'guide-hero');
  if (kind === 'block') stage.append(preview);
  else {
    const img = new Image();
    img.loading = 'lazy';
    img.decoding = 'async';
    img.src = item.capsule;
    img.alt = `${item.label} icono del juego`;
    img.className = 'guide-hero-asset icon';
    img.onerror = () => {
      stage.classList.add('is-missing');
      img.remove();
      stage.append(el('figcaption', 'guide-fallback', 'Recurso no disponible'));
    };
    stage.append(img);
  }
  const badge = el(
    'span',
    'guide-visual-badge',
    kind === 'powerup' ? t('s0366') : t('s0367'),
  );
  stage.append(badge);
  visual.append(stage);
  return visual;
}

function card(item, kind = 'powerup', palette, colorIndex = 0) {
  const preview =
    kind === 'block' ? blockPreview(item, palette, colorIndex) : null;
  const article = el('article', 'guide-card ' + kind);
  const accent =
    kind === 'powerup'
      ? item.group === t('s0220')
        ? '#ff8ea5'
        : item.group === t('s0185')
          ? '#ffd48b'
          : '#8de9c0'
      : item.group === 'Resistencia'
        ? '#ffd48b'
        : item.group === 'Recompensa'
          ? '#aef984'
          : item.group === t('s0246')
            ? '#d2a1ff'
            : '#8bcfff';
  article.style.setProperty('--guide-accent', accent);

  const header = el('div', 'guide-card-head');
  header.append(
    el(
      'span',
      'guide-tag',
      kind === 'powerup' ? item.group : `${t('s0368')}${item.group}`,
    ),
    el('strong', 'guide-card-title', item.label),
  );

  const body = el('div', 'guide-body');
  const meta = el('div', 'guide-meta');
  meta.append(
    el(
      'span',
      'guide-pill',
      kind === 'powerup'
        ? `${t('s0304')}${item.duration}`
        : `${t('s0372')}${item.hits}`,
    ),
  );

  const desc = el('p', 'guide-desc', item.desc);

  const d1 = el('div', 'guide-detail');
  d1.append(
    el('b', '', kind === 'powerup' ? t('s0249') : t('s0250')),
    el('p', '', item.meaning),
  );
  const downloads = el('div', 'guide-downloads');
  if (kind === 'block') {
    const a = el('a', '', t('s0369'));
    a.href = preview.toDataURL('image/png');
    a.download = `block_${item.id.toLowerCase()}.png`;
    downloads.append(a);
    body.append(meta, desc, d1, downloads);
  } else {
    const d2 = el('div', 'guide-detail');
    d2.append(el('b', '', t('s0251')), el('p', '', item.proposal));
    const a1 = el('a', '', t('s0370'));
    a1.href = item.image;
    a1.download = `${item.id}.webp`;
    const a2 = el('a', '', t('s0371'));
    a2.href = item.capsule;
    a2.download = `${item.id}_capsule.svg`;
    downloads.append(a1, a2);
    body.append(meta, desc, d1, d2, downloads);
  }
  article.append(header, attachPreview(kind, item, preview), body);
  return article;
}

export function openGuide(back, getPalette) {
  function showHub() {
    const d = dialog(t('s0252'), t('s0253'), [
      ['POWER-UPS', () => showList('powerup'), true],
      ['BLOQUES', () => showList('block')],
      ['ARSENAL DE JEFES', () => showArsenal(0)],
      ['VOLVER', back],
    ]);
    const summary = el('div', 'guide-summary');
    const left = el('div', 'guide-summary-card');
    left.append(
      el('strong', '', 'Power-ups con lectura directa'),
      el(
        'p',
        '',
        'Los power-ups ahora muestran el icono real del juego para que coincida con lo que ves al jugar y no duplique la vista con un render aparte.',
      ),
    );
    const right = el('div', 'guide-summary-card');
    right.append(
      el('strong', '', 'Bloques con arte visible'),
      el(
        'p',
        '',
        'Los bloques se dibujan con las texturas reales del motor y la paleta activa.',
      ),
    );
    summary.append(left, right);
    d.insertBefore(summary, d.lastChild);
    return d;
  }

  function showArsenal(page = 0) {
    const d = dialog('ARSENAL DE JEFES', t('s0254'), []);
    const grid = el('div', 'guide-grid');
    for (const a of SHOTS) {
      const article = el('article', 'guide-card');
      const body = el('div', 'guide-body');
      body.append(el('strong', 'guide-card-title', a.name));
      const stage = el('div', 'boss-guide-shot');
      for (const enhanced of [false, true]) {
        const v = shotSpec(a.id, enhanced),
          box = el('div', 'guide-stage');
        box.append(
          sprite(v.color, 'bossShot:' + v.key),
          el('span', 'guide-stage-label', enhanced ? '×2' : 'NORMAL'),
        );
        stage.append(box);
      }
      body.append(
        stage,
        el('p', 'guide-desc', a.desc),
        el(
          'p',
          'guide-desc',
          {
            jam: 'Reduce barra',
            invert: 'Invierte controles',
            freeze: 'Bloquea barra',
          }[a.effect] +
            ': ' +
            a.duration +
            ' s / ' +
            a.duration * 2 +
            ' s (×2).',
        ),
        el(
          'p',
          'guide-desc',
          'Velocidad: ' +
            Math.round(a.speed * 100) +
            ' % / ' +
            Number((a.speed * 130).toFixed(1)) +
            ' %.',
        ),
      );
      article.append(body);
      grid.append(article);
    }
    d.append(grid);
    const back = el('button', 'primary', 'VOLVER');
    back.onclick = showHub;
    d.append(back);
    return d;
  }

  function showList(kind) {
    const list = kind === 'powerup' ? POWERUP_GUIDE : BLOCK_GUIDE;
    const title = kind === 'powerup' ? 'POWER-UPS' : 'BLOQUES';
    const description =
      kind === 'powerup'
        ? t('s0255')
        : '8 tipos de bloques con su comportamiento y lectura visual.';
    const d = dialog(title, description, []);
    const grid = el('div', 'guide-grid');
    const palette = kind === 'block' ? getPalette() : null;
    list.forEach((item, i) => grid.append(card(item, kind, palette, i)));
    d.append(grid);

    const actions = el('div', 'guide-actions');
    const switchBtn = el(
      'button',
      '',
      kind === 'powerup' ? 'VER BLOQUES' : 'VER POWER-UPS',
    );
    switchBtn.onclick = () =>
      showList(kind === 'powerup' ? 'block' : 'powerup');
    const backBtn = el('button', 'primary', 'VOLVER');
    backBtn.onclick = showHub;
    actions.append(switchBtn, backBtn);
    d.append(actions);
    return d;
  }

  return showHub();
}
