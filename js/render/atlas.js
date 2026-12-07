import { t } from '../i18n/t.js';
// BRIKS World Atlas — approved v4.1 artwork; shared by both renderers.
export const W = 144,
  H = 256;
export const BAYER = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];
const blend = (a, b, t) =>
  '#' +
  [1, 3, 5]
    .map((i) =>
      Math.round(
        parseInt(a.slice(i, i + 2), 16) * (1 - t) +
          parseInt(b.slice(i, i + 2), 16) * t,
      )
        .toString(16)
        .padStart(2, '0'),
    )
    .join('');
export function timeWindow(date = new Date()) {
  const h = date.getHours() + date.getMinutes() / 60;
  const stops = [
    [0, 0.1, '#40517c', '#5f79bc', '#b5dcff', '#ff89c4', 1, '#192b63'],
    [5, 0.12, '#475582', '#637bbd', '#ffe289', '#ff9a6a', 0.9, '#59427f'],
    [8, 0.33, '#627faf', '#8eabd6', '#ffe4a5', '#7df2ff', 0.13, '#f6a881'],
    [13, 0.36, '#668cc1', '#9cb7df', '#fff7cb', '#78dbff', 0.04, '#55b9ed'],
    [17, 0.36, '#6a7ea9', '#8a9ed0', '#ffd56f', '#ff7fa8', 0.12, '#ffc16d'],
    [20, 0.28, '#63578f', '#8c73c3', '#ffd56f', '#ff7fa8', 0.8, '#f477ab'],
    [24, 0.1, '#40517c', '#5f79bc', '#b5dcff', '#ff89c4', 1, '#192b63'],
  ];
  let i = 0;
  while (i < stops.length - 2 && h >= stops[i + 1][0]) i++;
  const a = stops[i],
    b = stops[i + 1],
    t = (h - a[0]) / (b[0] - a[0]),
    f = t * t * (3 - 2 * t);
  return {
    skyMix: a[1] + (b[1] - a[1]) * f,
    city: blend(a[2], b[2], f),
    cityNear: blend(a[3], b[3], f),
    windowA: blend(a[4], b[4], f),
    windowB: blend(a[5], b[5], f),
    starBoost: a[6] + (b[6] - a[6]) * f,
    skyTint: blend(a[7], b[7], f),
  };
}

const LOCALITIES = [
  ['La Habana', 'Cuba', t('s0123'), 'havana', 'water', '#bb9278'],
  [
    'Nueva York',
    'Estados Unidos',
    'Estatua de la Libertad · Manhattan',
    'ny',
    'water',
    '#829bb4',
  ],
  ['San Francisco', 'Estados Unidos', 'Golden Gate', 'sf', 'water', '#b97865'],
  [t('s0066'), 'Brasil', t('s0124'), 'rio', 'water', '#729d83'],
  [
    t('s0125'),
    t('s0126'),
    'Palacio de Bellas Artes · volcanes',
    'mexico',
    'land',
    '#c9ae8b',
  ],
  [
    'Buenos Aires',
    'Argentina',
    'Obelisco · Avenida 9 de Julio',
    'ba',
    'land',
    '#aa9db5',
  ],
  [
    'Toronto',
    t('s0127'),
    'Torre CN · lago Ontario',
    'toronto',
    'water',
    '#7f9aaf',
  ],
  [
    'Chicago',
    'Estados Unidos',
    'Willis Tower · Cloud Gate',
    'chicago',
    'land',
    '#879eae',
  ],
  [
    'Seattle',
    'Estados Unidos',
    'Space Needle · monte Rainier',
    'seattle',
    'water',
    '#829f9b',
  ],
  [
    'Machu Picchu',
    t('s0128'),
    'Terrazas · Huayna Picchu',
    'machu',
    'land',
    '#8b9f67',
  ],
  [t('s0067'), 'Francia', 'Torre Eiffel · Sena', 'paris', 'water', '#b4a18f'],
  [
    'Londres',
    'Reino Unido',
    'Big Ben · Westminster',
    'london',
    'water',
    '#b4a08a',
  ],
  ['Roma', 'Italia', 'Coliseo', 'rome', 'land', '#c3a183'],
  ['Barcelona', t('s0129'), 'Sagrada Familia', 'barcelona', 'land', '#c1a18d'],
  [t('s0130'), t('s0131'), 'Casas del canal', 'amsterdam', 'water', '#b28e79'],
  [
    'Venecia',
    'Italia',
    'Gran Canal · Puente de Rialto',
    'venice',
    'water',
    '#c3a087',
  ],
  ['Atenas', 'Grecia', t('s0132'), 'athens', 'land', '#c5b28d'],
  [
    t('s0133'),
    'Alemania',
    'Puerta de Brandeburgo',
    'berlin',
    'land',
    '#b4a38d',
  ],
  [
    'Praga',
    'Chequia',
    'Puente de Carlos · castillo',
    'prague',
    'water',
    '#b79983',
  ],
  ['Estambul', t('s0134'), t('s0135'), 'istanbul', 'water', '#b9a18e'],
  [
    'Tokio',
    t('s0136'),
    'Torre de Tokio · Monte Fuji',
    'tokyo',
    'land',
    '#bb858f',
  ],
  [t('s0137'), 'China', 'Templo del Cielo', 'beijing', 'land', '#ba8b69'],
  ['Hong Kong', 'China (RAE)', 'Victoria Harbour', 'hk', 'water', '#879bb7'],
  ['Singapur', 'Singapur', 'Marina Bay Sands', 'singapore', 'water', '#90b7ac'],
  [
    t('s0138'),
    t('s0139'),
    'Burj Khalifa · Downtown',
    'dubai',
    'land',
    '#c3aa92',
  ],
  ['Guiza', 'Egipto', t('s0140'), 'giza', 'sand', '#d0ad79'],
  ['Ciudad del Cabo', t('s0141'), t('s0142'), 'cape', 'water', '#8ca68e'],
  [t('s0068'), 'Australia', t('s0143'), 'sydney', 'water', '#bac4ba'],
  [
    'Bangkok',
    'Tailandia',
    'Wat Arun · Chao Phraya',
    'bangkok',
    'water',
    '#c6a56d',
  ],
  [
    'Kioto',
    t('s0136'),
    'Pagoda Yasaka · Higashiyama',
    'kyoto',
    'land',
    '#b79487',
  ],
].map(([name, country, landmark, id, terrain, color]) => ({
  name,
  country,
  landmark,
  id,
  terrain,
  color,
}));

const mix = (a, b, t) => {
  t = Math.max(0, Math.min(1, t));
  return (
    '#' +
    [1, 3, 5]
      .map((i) =>
        Math.round(
          parseInt(a.slice(i, i + 2), 16) * (1 - t) +
            parseInt(b.slice(i, i + 2), 16) * t,
        )
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
};
const rng = (seed) => () => {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
  return seed / 4294967296;
};
const skyFrames = [
  [0, ['#11182e', '#1b2444', '#2a3559', '#3b4168', '#514a70', '#695777']],
  [5, ['#1c2444', '#30365a', '#555078', '#876184', '#bc7c8b', '#f3b295']],
  [6.5, ['#303d6d', '#505b92', '#8579af', '#b68fae', '#e6a5a0', '#ffd3a2']],
  [10, ['#315d8b', '#447ca8', '#6098ba', '#83b4cc', '#b1cbd7', '#e2ddd2']],
  [13, ['#32648e', '#4587b0', '#6da5c4', '#91bacf', '#bbd3db', '#e4ded0']],
  [17, ['#343d75', '#535794', '#8474aa', '#b68da8', '#e5a49c', '#ffc695']],
  [18.5, ['#171b46', '#303369', '#66528d', '#ae729c', '#eea394', '#ffd195']],
  [20, ['#1b2147', '#33315f', '#59416f', '#895277', '#be6e83', '#ee987e']],
  [22, ['#11182f', '#1c2447', '#2d355b', '#41436a', '#59476b', '#79566c']],
  [24, ['#11182e', '#1b2444', '#2a3559', '#3b4168', '#514a70', '#695777']],
];
function skyAt(date) {
  const h = date.getHours() + date.getMinutes() / 60;
  let i = 0;
  while (i < skyFrames.length - 2 && h >= skyFrames[i + 1][0]) i++;
  const a = skyFrames[i],
    b = skyFrames[i + 1],
    v = (h - a[0]) / (b[0] - a[0]),
    t = v * v * (3 - 2 * v);
  return a[1].map((col, k) => mix(col, b[1][k], t));
}

function makeLocality(p, index = 0, date = new Date()) {
  const i =
      ((Math.trunc(index) % LOCALITIES.length) + LOCALITIES.length) %
      LOCALITIES.length,
    loc = LOCALITIES[i],
    random = rng(341 + i * 971),
    layers = [];
  const clock = timeWindow(date),
    hours = date.getHours() + date.getMinutes() / 60,
    night = clock.starBoost,
    dusk = Math.max(0, 1 - Math.abs(hours - 18.5) / 3.5),
    shade = Math.max(night * 0.9, dusk * 0.88, 0.17),
    lamps = Math.max(night * 0.95, dusk * 0.95, 0.1);
  const sky = skyAt(date).map((v, k) =>
      mix(v, p.scenery.sky[Math.min(6, k + 1)], 0.065),
    ),
    top = sky[0],
    bottom = sky[5];
  const ink = '#10132d',
    fog = mix(sky[3], '#494e80', 0.49),
    far = mix(loc.color, '#384371', 0.67 + shade * 0.15),
    body = mix(loc.color, '#35315c', 0.25 + shade * 0.42),
    light = mix(loc.color, '#ffd2a0', 0.46),
    hi = mix(light, '#b196cd', shade * 0.24),
    dark = mix(body, ink, 0.63),
    green = mix('#487b65', '#232b50', shade * 0.59),
    leaf = mix(green, '#b1ba80', 0.42),
    water = mix(top, '#3f5787', 0.46),
    gold = mix('#c49b68', '#fff1b8', lamps * 0.96),
    windowCol = mix(dark, '#ffce85', 0.2 + lamps * 0.79),
    shadow = '#22233f';
  const S = 4 / 3,
    lights = [];
  let c;
  function layer(z) {
    const canvas = document.createElement('canvas');
    canvas.width = 144;
    canvas.height = 256;
    c = canvas.getContext('2d', { alpha: true });
    c.imageSmoothingEnabled = false;
    layers.push({ z, canvas });
  }
  // Capture moving artwork once, outside the static atlas and its reflection pass.
  function moving(z, kind, draw, extra = {}) {
    const original = c,
      canvas = document.createElement('canvas'),
      pad = 64;
    canvas.width = W + pad * 2;
    canvas.height = H;
    c = canvas.getContext('2d');
    c.translate(pad, 0);
    try {
      draw();
    } finally {
      c = original;
    }
    const g = canvas.getContext('2d'),
      im = g.getImageData(0, 0, canvas.width, H),
      d = im.data;
    let left = canvas.width,
      right = -1,
      top = H,
      bottom = -1;
    for (let y = 0; y < H; y++)
      for (let x = 0; x < canvas.width; x++)
        if (d[(y * canvas.width + x) * 4 + 3]) {
          left = Math.min(left, x);
          right = Math.max(right, x);
          top = Math.min(top, y);
          bottom = Math.max(bottom, y);
        }
    if (right < left) return;
    const sprite = document.createElement('canvas');
    sprite.width = right - left + 1;
    sprite.height = bottom - top + 1;
    sprite
      .getContext('2d')
      .putImageData(
        g.getImageData(left, top, sprite.width, sprite.height),
        0,
        0,
      );
    const target = layers.find((l) => l.z === z);
    (target.ambient ??= []).push({
      kind,
      canvas: sprite,
      x: left - pad,
      y: top,
      ...extra,
    });
  }
  const px = (v) => Math.round(v * S);
  function waterSegment(x, y, w, h, color, kind = 'ripple', right = W) {
    const X = px(x), Y = px(y);
    const target = layers.find(l => l.canvas === c.canvas);
    (target.waterMotion ??= []).push({ x: X, y: Y,
      w: Math.max(1, px(x + w) - X), h: Math.max(1, px(y + h) - Y),
      color, kind, right, phase: hash(X, Y, 134) * Math.PI * 2 });
  }

  function dot(x, y, col) {
    c.fillStyle = col;
    c.fillRect(x, y, 1, 1);
  }
  function r(x, y, w, h, col) {
    if (w <= 0 || h <= 0) return;
    const X = px(x),
      Y = px(y);
    c.fillStyle = col;
    c.fillRect(X, Y, Math.max(1, px(x + w) - X), Math.max(1, px(y + h) - Y));
  }
  function poly(points, col) {
    const a = points.map(([x, y]) => [x * S, y * S]);
    const ys = a.map((pt) => pt[1]);
    c.fillStyle = col;
    for (
      let y = Math.max(0, Math.floor(Math.min(...ys)));
      y < Math.min(256, Math.ceil(Math.max(...ys)));
      y++
    ) {
      const xs = [];
      for (let k = 0; k < a.length; k++) {
        const u = a[k],
          v = a[(k + 1) % a.length];
        if (
          (u[1] <= y + 0.5 && v[1] > y + 0.5) ||
          (v[1] <= y + 0.5 && u[1] > y + 0.5)
        )
          xs.push(u[0] + ((y + 0.5 - u[1]) * (v[0] - u[0])) / (v[1] - u[1]));
      }
      xs.sort((u, v) => u - v);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const l = Math.ceil(xs[k] - 0.5),
          rr = Math.ceil(xs[k + 1] - 0.5);
        if (rr > l) c.fillRect(l, y, rr - l, 1);
      }
    }
  }
  function line(x, y, X, Y, col, w = 1) {
    let ax = px(x),
      ay = px(y),
      bx = px(X),
      by = px(Y),
      dx = Math.abs(bx - ax),
      dy = -Math.abs(by - ay),
      sx = ax < bx ? 1 : -1,
      sy = ay < by ? 1 : -1,
      err = dx + dy,
      pw = Math.max(1, px(w));
    c.fillStyle = col;
    for (;;) {
      c.fillRect(ax, ay, pw, pw);
      if (ax === bx && ay === by) break;
      const e = 2 * err;
      if (e >= dy) {
        err += dy;
        ax += sx;
      }
      if (e <= dx) {
        err += dx;
        ay += sy;
      }
    }
  }
  function glowPool(cx, cy, rx, ry, col, strength = 0.55) {
    if (lamps < 0.18) return;
    const x0 = Math.max(0, Math.floor(px(cx - rx))),
      x1 = Math.min(144, Math.ceil(px(cx + rx)));
    const y0 = Math.max(0, Math.floor(px(cy - ry))),
      y1 = Math.min(256, Math.ceil(px(cy + ry)));
    for (let y = y0; y < y1; y++)
      for (let x = x0; x < x1; x++) {
        const dx = (x / S - cx) / rx,
          dy = (y / S - cy) / ry,
          d = 1 - dx * dx - dy * dy;
        if (d <= 0) continue;
        const pat = (BAYER[y & 3][x & 3] + 0.5) / 16;
        if (d * strength * lamps > pat * 0.78)
          dot(x, y, d > 0.55 ? mix(col, '#fff3c4', 0.35) : col);
      }
  }
  function lamp(x, y, h = 10, pool = true) {
    const pole = mix(dark, ink, 0.35);
    r(x - 0.7, y - 1, 1.5, 1.2, pole);
    line(x, y, x, y - h, pole, 0.65);
    r(x - 0.3, y - h, 0.4, h, mix(pole, hi, 0.25));
    r(x - 1.2, y - h - 1.8, 2.5, 1.8, lamps > 0.25 ? gold : hi);
    if (lamps > 0.25) {
      r(x - 0.5, y - h - 1.4, 1, 1, '#fff6d1');
      glowPool(x, y - h - 1, 3.2, 2.6, gold, 0.42);
    }
    if (pool && lamps > 0.25) {
      glowPool(x, y + 1.2, 4.8, 1.8, mix(body, '#ffbd78', 0.68), 0.55);
      r(x - 1.4, y + 1, 2.8, 0.55, mix(body, gold, 0.6));
    }
    lights.push({ x, power: 0.75 });
  }
  function arch(x, y, w, h, col = dark, edge = hi, lit = false) {
    if (h < 2 || w < 1.2) return;
    r(x, y + h * 0.4, w, h * 0.6, col);
    for (let j = 0; j < px(h * 0.42); j++) {
      let v = 1 - (j + 0.5) / px(h * 0.42),
        ww = w * Math.sqrt(Math.max(0, 1 - v * v));
      r(x + (w - ww) / 2, y + j / S, ww, 1 / S, col);
    }
    line(x - 0.4, y + h * 0.45, x - 0.4, y + h, edge, 0.55);
    r(x, y + h, w, 0.8, mix(edge, col, 0.4));
    if (lit) {
      r(x + w * 0.18, y + h * 0.48, w * 0.54, h * 0.43, windowCol);
      r(x + w * 0.22, y + h * 0.48, 0.65, 0.65, gold);
    }
  }
  function dome(x, y, w, h, col = body) {
    const center = x + w / 2;
    for (let j = 0; j < px(h); j++) {
      const v = (j + 0.5) / px(h),
        dx = (Math.sqrt(Math.max(0, 1 - (1 - v) ** 2)) * w) / 2;
      const left = center - dx;
      for (let X = px(left); X < px(center + dx); X++) {
        let u = (X / S - left) / (dx * 2 || 1),
          rib = Math.abs(Math.sin(u * Math.PI * 7)),
          f = u < 0.18 ? 0.28 : u < 0.48 ? 0.48 : u < 0.67 ? 0.12 : -0.28;
        let cc = f >= 0 ? mix(col, hi, f) : mix(col, dark, -f);
        if (rib < 0.13) cc = mix(cc, dark, 0.38);
        else if (rib > 0.93 && u < 0.7) cc = mix(cc, hi, 0.26);
        if (j % 5 === 0 && v > 0.18) cc = mix(cc, dark, 0.27);
        if (j % 5 === 1 && v > 0.2 && u < 0.6) cc = mix(cc, hi, 0.19);
        dot(X, px(y) + j, cc);
      }
    }
    r(x - 1, y + h - 1, w + 2, 2, dark);
    r(x - 2, y + h - 2, w + 3, 0.7, hi);
    r(center - 1, y - 3, 2, 3, gold);
  }
  function floorOnSafe(seed) {
    return seed % 5 !== 0;
  }
  function building(x, y, w, h, col = body, style = 'flat') {
    const depth = Math.min(4, Math.max(1.5, w * 0.23)),
      front = w - depth,
      side = mix(col, ink, 0.48),
      edge = mix(col, hi, 0.52),
      roof = mix(col, hi, 0.32),
      glass = mix(col, ink, 0.55),
      colonial =
        style === 'colonial' || style === 'gable' || style === 'stepgable';
    poly(
      [
        [x, y],
        [x + depth, y - 2],
        [x + w, y - 2],
        [x + front, y],
      ],
      roof,
    );
    r(x, y, front, h, col);
    poly(
      [
        [x + front, y],
        [x + w, y - 2],
        [x + w, y + h - 1],
        [x + front, y + h],
      ],
      side,
    );
    r(x, y, 0.65, h, edge);
    r(x + front - 0.65, y, 0.65, h, mix(col, ink, 0.36));
    r(x, y, front, 1, edge);
    if (colonial) {
      for (let yy = y + 2; yy < y + h - 2; yy += 3.4) {
        const x0 = x + (Math.round((yy - y) / 3.4) % 2) * 1.8;
        for (let xx = x0; xx < x + front - 1; xx += 4) {
          r(xx, yy, Math.min(2.5, x + front - xx), 0.45, mix(col, edge, 0.26));
          if (xx + 2.5 < x + front)
            r(xx + 2.5, yy + 0.6, 0.45, 1, mix(col, side, 0.3));
        }
      }
    } else {
      for (let xx = x + 2; xx < x + front - 1; xx += 4)
        r(xx, y + 1, 0.5, h - 1, mix(col, edge, 0.16));
    }
    if (style === 'gable') {
      poly(
        [
          [x - 0.7, y],
          [x + front * 0.5, y - 7],
          [x + front + 0.7, y],
        ],
        mix(col, dark, 0.4),
      );
      poly(
        [
          [x + front * 0.5, y - 7],
          [x + w, y - 2],
          [x + front, y],
        ],
        side,
      );
      line(x - 0.7, y, x + front * 0.5, y - 7, edge);
      r(x + front * 0.43, y - 3, 1.5, 2, glass);
    }
    if (style === 'stepgable') {
      r(x + 0.5, y - 2, front - 1, 2, col);
      r(x + 2, y - 4.5, Math.max(2, front - 4), 2.5, col);
      r(x + front * 0.5 - 1.5, y - 6.5, 3, 2, col);
      r(x + 0.5, y - 2, front - 1, 0.6, edge);
      r(x + 2, y - 4.5, Math.max(2, front - 4), 0.6, edge);
      r(x + front * 0.5 - 1.5, y - 6.5, 3, 0.6, edge);
      r(x + front * 0.45, y - 4, 1.2, 1.8, glass);
    }
    if (style === 'step' && front > 4) {
      r(x + 1, y - 3, front - 2, 3, col);
      r(x + 2, y - 5, Math.max(1, front - 4), 2, roof);
    }
    // Ambient bounce at street level, masonry or glass mullions kept inside facade.
    for (let yy = y + 1; yy < y + h - 1; yy += 2) {
      const q = (yy - y) / h;
      for (let xx = x + 1; xx < x + front - 1; xx += 2) {
        const a = hash(px(xx), px(yy), 17);
        if (a < 0.34)
          r(
            xx,
            yy,
            1.2,
            0.75,
            mix(col, q > 0.65 ? sky[4] : dark, q > 0.65 ? 0.16 : 0.17),
          );
      }
    }
    if (front > 6) {
      r(x + 0.7, y + h - 1.5, front - 1, 0.75, mix(col, sky[4], 0.26));
      r(x + front * 0.48, y + 1, 0.7, h - 3, mix(col, edge, 0.23));
    }
    const step = colonial ? 5.6 : 4.5,
      cols = Math.max(1, Math.floor((front - 1) / 3.35)),
      gap = front / (cols + 1),
      rows = Math.max(1, Math.floor((h - 5) / step)),
      seed = Math.floor(random() * 1000);
    for (let row = 0; row < rows; row++) {
      const yy = y + 3 + row * step;
      if (yy + 3 > y + h - 1) break;
      const floorOn = (seed + row * 7) % 13 < (lamps > 0.5 ? 8 : 3);
      if (colonial)
        r(x + 0.4, yy - 1.2, front - 0.6, 0.65, mix(col, edge, 0.48));
      for (let j = 0; j < cols; j++) {
        const xx = x + gap * (j + 1) - 0.8,
          lit = floorOn && (seed + j * 5 + row) % 9 !== 0;
        if (colonial) {
          arch(xx, yy, 1.9, 3.5, glass, mix(col, edge, 0.6), lit);
          r(xx - 0.45, yy + 3.5, 2.8, 0.6, edge);
          if (row % 2 === 1) {
            r(xx - 0.65, yy + 2.8, 3, 0.55, side);
            r(xx - 0.65, yy + 3.3, 0.6, 0.65, edge);
            r(xx + 1.8, yy + 3.3, 0.6, 0.65, edge);
          }
        } else {
          r(xx, yy, 1.9, 2.7, glass);
          if (lit) {
            r(xx + 0.4, yy + 0.4, 1.3, 1.65, windowCol);
            r(xx + 0.4, yy + 0.4, 0.65, 0.65, gold);
          }
          r(xx - 0.35, yy + 2.8, 2.5, 0.6, mix(col, edge, 0.45));
        }
      }
      if (depth > 2)
        r(x + front + 0.8, yy - 0.4, 1, 2.3, mix(side, glass, 0.6));
    }
    if (colonial) {
      r(x - 0.5, y + h - 6, front + 1, 1, edge);
      for (let a = x + 1; a < x + front - 1; a += 4) {
        r(a, y + h - 5, 0.9, 5, edge);
        r(a + 0.9, y + h - 5, 0.6, 5, side);
      }
      r(x, y + h - 1, front, 1, side);
    }
    if (floorOnSafe(seed))
      lights.push({ x: x + front * 0.5, power: 0.5 + (seed % 4) * 0.13 });
  }
  function tower(x, y, w, h) {
    building(x, y, w, h, body, 'step');
    line(x + w * 0.42, y - 12, x + w * 0.42, y - 3, hi, 0.75);
    r(x + w * 0.42, y - 12, 0.75, 0.75, gold);
  }
  function temple(x, y, w, h) {
    const side = Math.max(3, w * 0.12);
    poly(
      [
        [x, y + 4],
        [x + w / 2, y - 6],
        [x + w, y + 4],
        [x + w + side, y + 1],
        [x + w / 2 + side, y - 8],
      ],
      mix(body, dark, 0.36),
    );
    poly(
      [
        [x - 2, y + 4],
        [x + w / 2, y - 6],
        [x + w + 2, y + 4],
      ],
      body,
    );
    line(x - 2, y + 4, x + w / 2, y - 6, hi);
    line(x + w / 2, y - 6, x + w + 2, y + 4, mix(hi, body, 0.6));
    r(x, y + 4, w, h - 4, dark);
    poly(
      [
        [x + w, y + 4],
        [x + w + side, y + 1],
        [x + w + side, y + h - 3],
        [x + w, y + h],
      ],
      shadow,
    );
    r(x - 2, y + 4, w + 4, 2, hi);
    r(x - 1, y + 6, w + 2, 1, body);
    for (let a = x + 2; a < x + w - 1; a += 5) {
      r(a, y + 8, 3, h - 10, body);
      r(a, y + 8, 0.8, h - 10, hi);
      r(a + 2.3, y + 8, 0.7, h - 10, shadow);
      r(a - 0.5, y + 7, 4, 1.5, hi);
      r(a - 0.4, y + h - 3, 4, 1.5, hi);
    }
    r(x - 3, y + h - 2, w + 6, 2, body);
    r(x - 5, y + h, w + 10, 1.4, hi);
    r(x - 6, y + h + 1.4, w + 12, 2, dark);
  }
  function palm(x, y, h) {
    const tx = x - 3,
      ty = y - h;
    for (let j = 0; j < h; j++) {
      const xx = x - 3 * (j / h) ** 1.4;
      r(xx, y - j, 1.6, 1.1, dark);
      if (j % 4 === 0) r(xx, y - j, 0.8, 0.65, mix(body, hi, 0.5));
    }
    for (const [dx, dy] of [
      [-12, 5],
      [-11, -3],
      [-5, -9],
      [4, -9],
      [11, -4],
      [12, 4],
      [6, 8],
    ]) {
      const pts = [
        [tx, ty],
        [tx + dx * 0.42, ty + dy * 0.55 - 2],
        [tx + dx * 0.78, ty + dy * 0.72 - 1],
        [tx + dx, ty + dy + 3],
        [tx + dx * 0.6, ty + dy * 0.65 + 2],
        [tx + dx * 0.28, ty + 2],
      ];
      poly(pts, green);
      line(tx, ty, tx + dx * 0.55, ty + dy * 0.55 - 1, leaf, 0.65);
      for (let j = 1; j < 5; j++) {
        const q = j / 5;
        line(
          tx + dx * q * 0.8,
          ty + dy * q,
          tx + dx * q,
          ty + dy * q + 2,
          dark,
          0.55,
        );
      }
    }
    r(tx - 1, ty, 2, 2, body);
  }
  function tree(x, y, h = 12, foliage = null) {
    const g = foliage ? mix(foliage, dark, 0.25) : green,
      l = foliage ? mix(foliage, hi, 0.35) : leaf;
    r(x - 1, y - h * 0.45, 2, h * 0.45 + 1, dark);
    const yy = y - h * 0.6;
    for (let j = 0; j < 8; j++) {
      const a = j * 2.399,
        rad = h * (j ? 0.24 : 0.05),
        cx = x + Math.cos(a) * rad,
        cy = yy + Math.sin(a) * rad * 0.8,
        rx = h * (0.19 + (j % 3) * 0.02),
        ry = rx * 0.75;
      for (let k = -Math.ceil(ry); k <= ry; k += 0.75) {
        const w = rx * Math.sqrt(Math.max(0, 1 - (k / ry) ** 2));
        r(cx - w, cy + k, w * 2, 0.75, k < -0.5 ? l : k < ry * 0.35 ? g : dark);
      }
    }
  }
  function pine(x, y, h = 18) {
    r(x - 0.8, y - h * 0.25, 1.6, h * 0.28, dark);
    for (let j = 0; j < 5; j++) {
      const yy = y - h * 0.22 - j * (h * 0.16),
        w = h * 0.46 * (1 - j * 0.16);
      poly(
        [
          [x, yy - h * 0.22],
          [x - w, yy],
          [x + w, yy],
        ],
        j % 2 ? green : mix(green, dark, 0.25),
      );
      poly(
        [
          [x, yy - h * 0.22],
          [x - w, yy],
          [x - w * 0.1, yy],
        ],
        leaf,
      );
    }
  }
  function pagoda(x, y, w, h, n = 5) {
    for (let j = 0; j < n; j++) {
      const ww = w - j * 3.6,
        yy = y - j * (h / n),
        hh = h / n;
      const coreW = ww * 0.52,
        redWood = mix('#9e4e4a', dark, shade * 0.45);
      r(
        x - coreW / 2,
        yy - hh + 2.5,
        coreW,
        hh - 1.5,
        mix(body, redWood, 0.55),
      );
      r(
        x - coreW / 2,
        yy - hh + 2.5,
        coreW * 0.25,
        hh - 1.5,
        mix(redWood, hi, 0.25),
      );
      // Wooden balcony railing
      r(x - coreW * 0.58, yy - 2.5, coreW * 1.16, 1.2, redWood);
      r(x - coreW * 0.58, yy - 2.5, coreW * 1.16, 0.5, hi);
      if (lamps > 0.3 && j < 2) {
        r(x - 1.2, yy - hh + 4, 2.4, 2, windowCol);
      }
      // Upturned curved eaves
      poly(
        [
          [x - ww * 0.54, yy - 2.2],
          [x - ww * 0.4, yy - 3.6],
          [x - ww * 0.22, yy - 6.5],
          [x + ww * 0.22, yy - 6.5],
          [x + ww * 0.4, yy - 3.6],
          [x + ww * 0.54, yy - 2.2],
          [x + ww * 0.46, yy - 0.4],
          [x - ww * 0.46, yy - 0.4],
        ],
        dark,
      );
      line(x - ww * 0.54, yy - 2.2, x - ww * 0.22, yy - 6.5, hi, 0.7);
      line(
        x + ww * 0.22,
        yy - 6.5,
        x + ww * 0.54,
        yy - 2.2,
        mix(hi, dark, 0.4),
        0.6,
      );
      r(x - ww * 0.45, yy - 0.6, ww * 0.9, 0.7, mix(gold, hi, 0.3));
    }
    // Bronze sorin finial
    line(x, y - h - 10, x, y - h - 1, gold, 0.85);
    for (let k = 0; k < 4; k++) r(x - 1.2, y - h - 3 - k * 1.6, 2.4, 0.6, gold);
    r(x - 0.7, y - h - 11, 1.4, 1.4, '#fff0b8');
  }
  function bridge(x1, x2, y, t1, t2, th = 35, col = body) {
    const cable = mix(col, hi, 0.6);
    r(x1, y, x2 - x1, 4, dark);
    r(x1, y, x2 - x1, 1.1, hi);
    for (const x of [t1, t2]) {
      r(x - 4, y - th, 3, th + 15, col);
      r(x + 3, y - th, 3, th + 15, col);
      r(x - 4, y - th, 0.8, th + 15, hi);
      r(x + 5, y - th, 0.8, th + 15, dark);
      for (let j = 0; j < 4; j++) {
        r(x - 4, y - th + j * 9, 10, 2, col);
        r(x - 3, y - th + j * 9, 8, 0.65, hi);
      }
    }
    for (let x = x1; x < x2; x++) {
      let q =
          x < t1
            ? (t1 - x) / (t1 - x1)
            : x > t2
              ? (x - t2) / (x2 - t2)
              : (x - t1) / (t2 - t1),
        yy = y - th + (x < t1 || x > t2 ? q * q : 4 * q * (1 - q)) * th * 0.78;
      r(x, yy, 1, 0.8, cable);
      if (x % 3 === 0) r(x, yy + 1, 0.65, y - yy - 1, mix(col, dark, 0.36));
      if (x % 7 === 0) {
        r(x, y - 1, 1, 1, gold);
        lights.push({ x, power: 0.4 });
      }
    }
  }
  // Stable, spatially coherent noise: no coupling to time or other draw calls.
  function hash(x, y, seed = 0) {
    let n =
      Math.imul(x | 0, 374761393) ^
      Math.imul(y | 0, 668265263) ^
      Math.imul(seed + i * 101, 1274126177);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  function noise(x, y, scale, seed = 0) {
    const a = Math.floor(x / scale),
      b = Math.floor(y / scale),
      u = x / scale - a,
      v = y / scale - b,
      fx = u * u * (3 - 2 * u),
      fy = v * v * (3 - 2 * v);
    return (
      (hash(a, b, seed) * (1 - fx) + hash(a + 1, b, seed) * fx) * (1 - fy) +
      (hash(a, b + 1, seed) * (1 - fx) + hash(a + 1, b + 1, seed) * fx) * fy
    );
  }
  function mountain(points, col = fog) {
    // Rasterize a continuous ridgeline, with erosion channels confined to the silhouette.
    const ramp = [
      mix(col, dark, 0.43),
      mix(col, dark, 0.21),
      col,
      mix(col, hi, 0.22),
      mix(col, hi, 0.4),
    ];
    const ridge = points.slice().sort((a, b) => a[0] - b[0]);
    let k = 0;
    for (let x = 0; x < W; x++) {
      const u = x / S;
      while (k < ridge.length - 2 && u > ridge[k + 1][0]) k++;
      const a = ridge[k],
        b = ridge[k + 1],
        q = Math.max(0, Math.min(1, (u - a[0]) / (b[0] - a[0] || 1)));
      const crest = a[1] + (b[1] - a[1]) * q;
      const y0 = Math.round(crest * S + (noise(x, 0, 5, 32) - 0.5) * 3);
      for (let y = Math.max(0, y0); y < H; y++) {
        const d = y - y0,
          channel = noise(x + y * 0.27, y * 0.24, 9, 34),
          rock = noise(x, y, 4, 35),
          fold = noise(x - y * 0.43, y * 0.6, 15, 36);
        const t =
          1.65 +
          (channel - 0.5) * 2.5 +
          (rock - 0.5) * 1.3 +
          (fold - 0.5) * 1.7 +
          (b[1] > a[1] ? -0.35 : 0.28) +
          (d < 3 ? 0.48 : 0) -
          Math.min(0.44, d * 0.005);
        const lo = Math.max(0, Math.min(4, Math.floor(t))),
          hiIdx = Math.min(4, lo + 1);
        dot(x, y, ramp[t - lo > (BAYER[y & 3][x & 3] + 0.5) / 16 ? hiIdx : lo]);
      }
    }
  }
  // Compact ellipse-based vegetation and coarse clusters avoid single-pixel confetti.
  function grove(x, y, w, h, col = green, seed = 0) {
    const tones = [
      mix(col, dark, 0.42),
      mix(col, dark, 0.19),
      col,
      mix(col, leaf, 0.42),
      mix(col, hi, 0.28),
    ];
    for (let yy = px(y - h); yy < px(y); yy++)
      for (let xx = px(x - w / 2); xx < px(x + w / 2); xx++) {
        const u = (xx / S - x) / (w / 2),
          v = (yy / S - (y - h * 0.48)) / (h * 0.52),
          n = noise(xx, yy, 4, seed);
        if (u * u + v * v > 0.94 + (n - 0.5) * 0.6) continue;
        const t = Math.max(
          0,
          Math.min(4, Math.floor(2.1 + (n - 0.5) * 4 - v * 0.9 - u * 0.55)),
        );
        dot(xx, yy, tones[t]);
      }
  }
  function boat(x, y, w = 13, style = 'ferry') {
    moving(-36, 'boat', () => {
      const hull = mix('#887f92', dark, 0.6);
      poly(
        [
          [x, y],
          [x + w, y],
          [x + w - 2, y + 2],
          [x + 2, y + 2],
        ],
        hull,
      );
      r(x + 1, y - 1, w - 2, 1, hi);
      if (style === 'sail') {
        line(x + w * 0.45, y, x + w * 0.45, y - 12, hi, 0.6);
        poly(
          [
            [x + w * 0.45, y - 11],
            [x + w * 0.45, y - 2],
            [x + 1, y - 2],
          ],
          mix('#f4c8a7', body, 0.5),
        );
      } else {
        r(x + w * 0.2, y - 3, w * 0.6, 2, body);
        for (let j = x + w * 0.22; j < x + w * 0.72; j += 2)
          r(j, y - 2.5, 1, 0.75, windowCol);
      }
      r(x - 3, y + 3, w + 5, 0.65, mix(water, hi, 0.26));
    });
  }
  function stonework(x, y, w, h, col = body, seed = 0) {
    for (let yy = y; yy < y + h; yy += 3) {
      for (
        let xx = x + (Math.round((yy - y) / 3) & 1 ? 2 : 0);
        xx < x + w - 1;
        xx += 4
      ) {
        const a = hash(px(xx), px(yy), seed);
        r(xx, yy, Math.min(w + x - xx, 3), 0.65, mix(col, hi, 0.13 + a * 0.24));
        r(xx + 2.5, yy + 1, 0.65, 1, mix(col, dark, 0.24));
      }
    }
  }

  // Structured, realistic perspective road/boulevard for land cities
  function drawAvenue(yStart = 153, topW = 14, botW = 84, opts = {}) {
    const cx = 54,
      xTL = cx - topW / 2,
      xTR = cx + topW / 2,
      xBL = cx - botW / 2,
      xBR = cx + botW / 2;
    const swL = opts.sidewalk || mix(body, dark, 0.38),
      swTop = mix(swL, hi, 0.22),
      asphalt = mix(ink, dark, 0.52),
      asphaltSheen = mix(asphalt, sky[4], 0.18);
    // Sidewalks filling left & right from horizon seamlessly
    r(0, yStart, 108, 192 - yStart, swL);
    // Subtle perspective sidewalk flagstones
    for (let k = 1; k <= 7; k++) {
      const q = (k / 7) ** 1.45,
        yy = yStart + q * (192 - yStart);
      const xl = xTL + (xBL - xTL) * q,
        xr = xTR + (xBR - xTR) * q;
      r(0, yy, Math.max(0, xl - 1), 0.55, mix(swL, dark, 0.38));
      r(xr + 1, yy, Math.max(0, 108 - xr - 1), 0.55, mix(swL, dark, 0.38));
      r(0, yy - 0.55, Math.max(0, xl - 1), 0.45, mix(swL, hi, 0.14));
      r(xr + 1, yy - 0.55, Math.max(0, 108 - xr - 1), 0.45, mix(swL, hi, 0.14));
    }
    // Asphalt roadway
    poly(
      [
        [xTL, yStart],
        [xTR, yStart],
        [xBR, 192],
        [xBL, 192],
      ],
      asphalt,
    );
    // Subtle twilight sky sheen along road center
    poly(
      [
        [cx - topW * 0.28, yStart],
        [cx + topW * 0.28, yStart],
        [cx + botW * 0.34, 192],
        [cx - botW * 0.34, 192],
      ],
      asphaltSheen,
    );
    // Crisp raised curbs (lit top + dark drop shadow)
    line(xTL - 1.2, yStart, xBL - 2.5, 192, swTop, 1.1);
    line(xTL, yStart, xBL, 192, ink, 0.8);
    line(xTR + 1.2, yStart, xBR + 2.5, 192, swTop, 1.1);
    line(xTR, yStart, xBR, 192, ink, 0.8);
    // Center dashed lane dividers (or double median)
    if (opts.median) {
      poly(
        [
          [cx - 1, yStart],
          [cx + 1, yStart],
          [cx + 3.5, 192],
          [cx - 3.5, 192],
        ],
        mix(swL, green, 0.35),
      );
      line(cx - 1, yStart, cx - 3.5, 192, swTop, 0.65);
      line(cx + 1, yStart, cx + 3.5, 192, swTop, 0.65);
    } else {
      for (let j = 0; j < 6; j++) {
        const q1 = (j / 6) ** 1.35,
          q2 = ((j + 0.52) / 6) ** 1.35;
        const y1 = yStart + 2 + q1 * (189 - yStart),
          y2 = yStart + 2 + q2 * (189 - yStart);
        const w1 = 0.5 + q1 * 1.4;
        poly(
          [
            [cx - w1 * 0.5, y1],
            [cx + w1 * 0.5, y1],
            [cx + w1 * 0.7, y2],
            [cx - w1 * 0.7, y2],
          ],
          mix(hi, gold, 0.45),
        );
      }
    }
    // Crosswalk stripes near foreground
    if (opts.crosswalk) {
      const cy = 181;
      const q = (cy - yStart) / (192 - yStart),
        xl = xTL + (xBL - xTL) * q + 3,
        xr = xTR + (xBR - xTR) * q - 3;
      for (let sx = xl; sx < xr - 3; sx += 6)
        poly(
          [
            [sx, cy],
            [sx + 3.2, cy],
            [sx + 3.8, cy + 3.5],
            [sx - 0.6, cy + 3.5],
          ],
          mix(hi, asphalt, 0.32),
        );
    }
    // Distant traffic light streaks on wet dusk asphalt
    if (lamps > 0.3 && !opts.noCars) {
      const tlCol = mix('#ff5964', gold, 0.18),
        hlCol = '#ffe9b0';
      r(cx - 8, yStart + 8, 1.5, 0.8, hlCol);
      r(cx - 5.5, yStart + 8, 1.5, 0.8, hlCol);
      glowPool(cx - 6.7, yStart + 10, 3.2, 1.6, hlCol, 0.42);
      r(cx + 5.5, yStart + 12, 1.6, 0.8, tlCol);
      r(cx + 8.5, yStart + 12, 1.6, 0.8, tlCol);
      glowPool(cx + 7, yStart + 14, 3.4, 1.6, tlCol, 0.45);
    }
    // Perspective streetlamps lining both sidewalks
    const lampStops = opts.lamps || [
      [0.18, 7],
      [0.52, 11],
      [0.86, 15],
    ];
    for (const [q, lh] of lampStops) {
      const yy = yStart + q * (192 - yStart);
      const xl = xTL + (xBL - xTL) * q - 2.5 - q * 2,
        xr = xTR + (xBR - xTR) * q + 2.5 + q * 2;
      if (xl > 2) lamp(xl, yy, lh, true);
      if (xr < 106) lamp(xr, yy, lh, true);
    }
  }

  // Structured perspective stone plaza for historic monuments
  function drawPlaza(yStart = 153, opts = {}) {
    const baseCol = opts.col || mix(body, dark, 0.42),
      litCol = mix(baseCol, hi, 0.24),
      grout = mix(baseCol, ink, 0.48);
    for (let y = yStart; y < 192; y += 1) {
      const q = (y - yStart) / (192 - yStart);
      r(0, y, 108, 1, mix(baseCol, mix(baseCol, ink, 0.35), q * 0.45));
    }
    // Horizon step / curb anchoring the monument
    r(0, yStart, 108, 1.4, grout);
    r(0, yStart + 1.4, 108, 0.7, litCol);
    // Perspective horizontal stone courses (expanding toward foreground)
    const rows = [0, 0.06, 0.14, 0.25, 0.4, 0.58, 0.79, 1];
    for (let k = 1; k < rows.length - 1; k++) {
      const yy = yStart + rows[k] * (192 - yStart);
      r(0, yy, 108, 0.6, grout);
      r(0, yy + 0.6, 108, 0.45, mix(baseCol, hi, 0.13));
    }
    // Perspective radial stone joints converging toward center vanishing point
    for (let j = -6; j <= 6; j++) {
      const xTop = 54 + j * 9,
        xBot = 54 + j * 24;
      line(xTop, yStart + 1, xBot, 192, mix(baseCol, grout, 0.6), 0.55);
    }
    // Subtle central walkway or carpet band
    if (opts.walkway) {
      poly(
        [
          [44, yStart + 1],
          [64, yStart + 1],
          [78, 192],
          [30, 192],
        ],
        mix(baseCol, hi, 0.16),
      );
      line(44, yStart + 1, 30, 192, litCol, 0.7);
      line(64, yStart + 1, 78, 192, litCol, 0.7);
    }
    // Warm plaza lamps
    const lpos = opts.lamps || [
      [14, 167, 10],
      [94, 167, 10],
      [7, 183, 14],
      [101, 183, 14],
    ];
    for (const [lx, ly, lh] of lpos) lamp(lx, ly, lh, true);
    // Foreground low stone parapet / curb framing
    if (opts.parapet) {
      r(0, 187, 108, 5, mix(body, dark, 0.55));
      r(0, 187, 108, 1.2, hi);
      for (let x = 6; x < 108; x += 14) r(x, 188, 1, 4, grout);
    }
  }

  // LAYER -70: SKY (6-stop Bayer 4x4 dithering + sculpted clouds + stars)
  layer(-70);
  const stops = [0, 60, 103, 143, 177, 208];
  for (let y = 0; y < 256; y++) {
    let k = 0;
    while (k < 4 && y >= stops[k + 1]) k++;
    const q = (y - stops[k]) / (stops[k + 1] - stops[k]),
      t = Math.max(0, Math.min(1, q));
    for (let x = 0; x < 144; x++)
      dot(x, y, sky[k + (t > (BAYER[y & 3][x & 3] + 0.5) / 16 ? 1 : 0)]);
  }
  function cloud(cx, cy, w, h, seed) {
    const lobes = [];
    for (let j = 0; j < 9; j++) {
      const q = j / 8,
        ox = (q - 0.5) * 1.18,
        oy = 0.16 - Math.sin(q * Math.PI) * (0.4 + hash(j, seed, 12) * 0.3);
      lobes.push([
        ox,
        oy,
        0.13 + hash(j, seed, 13) * 0.13,
        0.36 + Math.sin(q * Math.PI) * 0.51,
      ]);
    }
    const x0 = Math.floor(cx - w * 0.85),
      x1 = Math.ceil(cx + w * 0.85),
      y0 = Math.max(75, Math.floor(cy - h * 1.5)),
      y1 = Math.min(193, Math.ceil(cy + h));
    const base = sky[Math.min(5, Math.max(2, Math.floor(cy / 39)))],
      rim = mix(base, '#ffd9a8', 0.79 * (1 - night * 0.91)),
      lit = mix(base, '#edaba9', 0.72 * (1 - night * 0.79)),
      mid = mix(base, '#ad739f', 0.58),
      under = mix(base, '#55406e', 0.65),
      deep = mix(under, top, 0.28),
      tones = [deep, under, mid, lit, rim];
    for (let y = y0; y < y1; y++)
      for (let x = x0; x < x1; x++) {
        let field = -10,
          ly = 0,
          lx = 0;
        for (const [ox, oy, rx, ry] of lobes) {
          const u = (x - cx - w * ox) / (w * rx),
            v = (y - cy - h * oy) / (h * ry),
            d = 1 - u * u - v * v;
          if (d > field) {
            field = d;
            ly = v;
            lx = u;
          }
        }
        const n = noise(x, y, 3, seed + 99),
          q = (y - cy) / h,
          pat = (BAYER[y & 3][x & 3] + 0.5) / 16;
        field += (n - 0.5) * 0.28;
        if (field < 0) continue;
        let level = 2.0 - ly * 0.96 - q * 0.5 + (n - 0.5) * 1.35 - lx * 0.25;
        if (ly < -0.38 && field < 0.34) level += 0.95;
        if (q > 0.25) level -= 0.48;
        if (field < 0.12 && q > 0.08 && pat > 0.48) continue;
        const j = Math.max(0, Math.min(4, Math.floor(level)));
        dot(x, y, tones[Math.min(4, j + (level - j > pat ? 1 : 0))]);
      }
  }
  // One broad bank and smaller broken clouds; seed changes composition, not geometry by time.
  for (let j = 0; j < 7; j++) {
    const x = 4 + random() * 136,
      y = 96 + random() * 76,
      w = j < 2 ? 39 + random() * 25 : 15 + random() * 24,
      h = j < 2 ? 9 + random() * 5 : 4 + random() * 7;
    moving(-70, 'cloud', () => cloud(x, y, w, h, 181 + j), {
      index: j,
      seed: i,
    });
  }
  for (let j = 0; j < 36; j++) {
    const x = Math.floor(random() * 144),
      y = Math.floor(random() * 115),
      q = random();
    if (y > 72 && night > 0.66 && q < night * 0.52)
      dot(x, y, mix(top, '#c6d5ee', night * 0.43));
  }

  // LAYER -52: DISTANT HORIZON / MOUNTAINS
  layer(-52);
  const ridges = [];
  for (let x = 0; x <= 108; x += 3)
    ridges.push([
      x,
      135 +
        Math.sin(x * 0.085 + i) * 5 +
        Math.sin(x * 0.21 + i * 2) * 3 +
        Math.sin(x * 0.53) * 1.3,
    ]);
  const lowland = new Set([
    'havana',
    'ny',
    'ba',
    'toronto',
    'chicago',
    'paris',
    'london',
    'rome',
    'amsterdam',
    'venice',
    'berlin',
    'beijing',
    'singapore',
    'bangkok',
  ]);
  if (lowland.has(loc.id)) {
    // Low, hazy banks and distant rooftops instead of fictitious mountains.
    const low = ridges.map(([x, y]) => [x, 148 + (y - 135) * 0.15]);
    mountain(low, mix(sky[4], fog, 0.5));
  } else if (loc.id === 'dubai')
    mountain(
      [
        [0, 146],
        [15, 143],
        [29, 145],
        [43, 141],
        [60, 143],
        [75, 140],
        [91, 144],
        [108, 145],
      ],
      mix(fog, '#aa8b7f', 0.22),
    );
  else mountain(ridges, fog);
  if (['mexico', 'seattle', 'tokyo'].includes(loc.id)) {
    const ridge =
      loc.id === 'seattle'
        ? [
            [0, 143],
            [13, 137],
            [25, 124],
            [33, 115],
            [38, 101],
            [45, 94],
            [50, 86],
            [57, 88],
            [63, 86],
            [70, 101],
            [75, 109],
            [88, 127],
            [108, 140],
          ]
        : loc.id === 'mexico'
          ? [
              [0, 142],
              [13, 134],
              [24, 118],
              [30, 106],
              [38, 100],
              [45, 109],
              [52, 122],
              [62, 116],
              [74, 106],
              [82, 118],
              [94, 131],
              [108, 141],
            ]
          : [
              [0, 143],
              [12, 138],
              [24, 126],
              [33, 115],
              [43, 99],
              [50, 83],
              [57, 85],
              [64, 96],
              [76, 117],
              [88, 132],
              [108, 140],
            ];
    mountain(ridge, mix(fog, top, 0.25));
    // Snow tongues follow the actual local ridgeline (no floating triangular cap).
    const snow = mix('#f3d8d3', fog, 0.26 + shade * 0.27),
      ice = mix('#b8bddb', fog, 0.36 + shade * 0.26);
    for (let j = 0; j < ridge.length - 1; j++) {
      const [a, b] = ridge[j],
        [d, e] = ridge[j + 1];
      if (Math.min(b, e) > 109) continue;
      for (let x = px(a); x < px(d); x++) {
        const q = (x / S - a) / (d - a),
          y0 = Math.round(
            (b + (e - b) * q) * S + (noise(x, 0, 5, 32) - 0.5) * 3,
          ),
          depth =
            Math.max(0, px(116) - y0) * (0.35 + noise(x, 0, 6, 62) * 0.65);
        for (let y = y0; y < y0 + depth; y++) {
          if (y < 0 || y >= H) continue;
          const t = noise(x, y, 4, 63);
          dot(x, y, t > 0.55 ? snow : ice);
        }
      }
    }
  }
  // Rio: Sugarloaf (Pan de Azúcar) on the left in the distance; Corcovado sits on -22 with the statue so they never drift apart
  if (loc.id === 'rio') {
    mountain(
      [
        [0, 146],
        [8, 141],
        [12, 130],
        [15, 116],
        [18, 107],
        [23, 102],
        [27, 104],
        [30, 112],
        [32, 124],
        [38, 138],
        [46, 142],
        [64, 140],
        [85, 134],
        [108, 142],
      ],
      mix(green, fog, 0.32),
    );
    poly(
      [
        [18, 107],
        [23, 102],
        [26, 105],
        [27, 119],
        [24, 133],
        [19, 138],
        [21, 116],
      ],
      mix('#b2a18e', fog, 0.48),
    );
  }
  if (loc.id === 'machu') {
    mountain(
      [
        [0, 151],
        [8, 142],
        [18, 131],
        [23, 114],
        [28, 98],
        [33, 80],
        [39, 73],
        [44, 74],
        [48, 81],
        [52, 96],
        [58, 106],
        [63, 105],
        [69, 112],
        [75, 108],
        [82, 114],
        [89, 122],
        [98, 132],
        [108, 138],
      ],
      green,
    );
    // Subtle valley mist band around Huayna Picchu base
    poly(
      [
        [0, 138],
        [28, 132],
        [55, 136],
        [86, 129],
        [108, 135],
        [108, 146],
        [0, 146],
      ],
      mix(sky[4], fog, 0.55),
    );
  }
  if (loc.id === 'cape') {
    // Table Mountain sheer flat-topped massif + Lion's Head on left
    mountain(
      [
        [0, 146],
        [6, 134],
        [11, 120],
        [16, 124],
        [22, 135],
        [27, 122],
        [30, 105],
        [34, 99],
        [46, 98],
        [59, 98],
        [63, 97],
        [76, 98],
        [79, 99],
        [84, 106],
        [88, 117],
        [96, 128],
        [108, 142],
      ],
      mix(green, fog, 0.28),
    );
    // Vertical sandstone cliff striations
    for (let cx = 35; cx < 78; cx += 6)
      line(cx, 98, cx + (cx > 54 ? 2 : -2), 126, mix(fog, dark, 0.32), 0.65);
    // Subtle "tablecloth" mist hugging the flat top
    poly(
      [
        [32, 96],
        [48, 94],
        [66, 94],
        [79, 96],
        [76, 99],
        [35, 99],
      ],
      mix(sky[5], '#e8dce4', 0.45 * (1 - night * 0.7)),
    );
  }
  if (loc.terrain === 'sand') {
    mountain(
      [
        [0, 146],
        [18, 136],
        [38, 142],
        [64, 131],
        [86, 138],
        [108, 143],
      ],
      mix(body, fog, 0.48),
    );
  }

  // LAYER -36: MIDGROUND SKYLINE + WATER/LAND BASE
  layer(-36);
  const shore = loc.terrain === 'water',
    base = 153;
  const heritage = new Set([
    'havana',
    'mexico',
    'ba',
    'paris',
    'london',
    'rome',
    'barcelona',
    'amsterdam',
    'berlin',
    'prague',
    'istanbul',
    'beijing',
    'kyoto',
    'bangkok',
    'cape',
  ]);
  if (!['giza', 'machu', 'athens', 'venice', 'rio'].includes(loc.id)) {
    for (let x = -3, j = 0; x < 108; j++) {
      const a = random(),
        b = random(),
        q = random(),
        historic = heritage.has(loc.id),
        w = (historic ? 8 : 6) + Math.floor(a * (historic ? 7 : 10)),
        h =
          (historic ? 6 : 9) +
          Math.floor(b * (historic ? 12 : 26)) *
            (['ny', 'hk', 'chicago', 'dubai', 'toronto'].includes(loc.id)
              ? 1.6
              : 1);
      const col = mix(
          far,
          j % 3 === 0 ? sky[3] : dark,
          j % 3 === 0 ? 0.16 : 0.1,
        ),
        style = historic
          ? q < 0.42
            ? 'gable'
            : q < 0.75
              ? 'colonial'
              : 'flat'
          : q < 0.3
            ? 'step'
            : 'flat';
      building(x, base - h, w, h + 1, col, style);
      if (historic && j % 5 === 2) {
        r(x + w * 0.25, base - h - 5, 2, 5, col);
        r(x + w * 0.25, base - h - 5, 2, 0.6, hi);
      }
      x += w - 1;
    }
  }

  if (loc.id === 'rio') {
    // Distant Rio bay hillside neighborhoods (Botafogo / Flamengo)
    for (let x = -2; x < 64;) {
      const w = 5 + Math.floor(random() * 7),
        h = 6 + Math.floor(random() * 12);
      building(x, base - h, w, h + 1, far, 'flat');
      x += w;
    }
  }
  // Base ground or water surface
  for (let y = 153; y < 192; y += 0.75) {
    const q = (y - 153) / 39;
    const havanaLand = loc.id === 'havana';
    r(
      0,
      y,
      108,
      0.75,
      shore && !havanaLand
        ? mix(mix(water, sky[3], 0.25), ink, q * 0.38)
        : mix(body, dark, 0.45 + q * 0.28),
    );
  }
  if (shore && loc.id !== 'havana') {
    const waves = rng(8701 + i * 371);
    for (let y = 155; y < 192; y += 0.9) {
      const q = (y - 155) / 37;
      for (let x = -2; x < 110;) {
        const len = 1.2 + waves() * (3 + q * 8),
          gap = 1 + waves() * (3 + q * 5),
          n = noise(px(x), px(y), 7, 84);
        const c0 = mix(water, sky[3], 0.1 + n * 0.17),
          c1 = mix(water, ink, 0.22 + n * 0.15);
        waterSegment(x, y, len, 0.6, n > 0.52 ? c0 : c1);
        x += len + gap;
      }
    }
    r(0, 152.8, 108, 1.5, dark);
    r(0, 154.5, 108, 0.65, mix(fog, hi, 0.45));
  }

  const mid = c;

  // LAYER -22: HERO LANDMARKS & INTEGRATED SURROUNDINGS
  layer(-22);

  // Pre-draw structured land/road/plaza base BEFORE landmarks that sit on top of it
  const avenueCities = ['ba', 'tokyo', 'dubai'];
  const plazaCities = [
    'rome',
    'barcelona',
    'berlin',
    'beijing',
    'kyoto',
    'mexico',
    'chicago',
  ];
  if (avenueCities.includes(loc.id)) {
    if (loc.id === 'ba')
      drawAvenue(153, 22, 94, {
        median: true,
        crosswalk: true,
        lamps: [
          [0.16, 7],
          [0.48, 11],
          [0.82, 15],
        ],
      });
    else if (loc.id === 'dubai')
      drawAvenue(153, 18, 86, {
        median: true,
        lamps: [
          [0.2, 8],
          [0.55, 12],
          [0.86, 15],
        ],
      });
    else if (loc.id === 'tokyo')
      drawAvenue(153, 16, 84, {
        crosswalk: true,
        lamps: [
          [0.18, 7],
          [0.52, 11],
          [0.85, 15],
        ],
      });
  } else if (plazaCities.includes(loc.id)) {
    if (loc.id === 'kyoto')
      drawPlaza(153, {
        walkway: true,
        col: mix('#6a5d62', dark, 0.38),
        lamps: [
          [16, 166, 9],
          [92, 166, 9],
          [8, 182, 13],
          [100, 182, 13],
        ],
      });
    else if (loc.id === 'beijing')
      drawPlaza(153, {
        walkway: true,
        parapet: true,
        col: mix('#9c8a7a', dark, 0.35),
      });
    else if (loc.id === 'mexico')
      drawPlaza(153, {
        walkway: true,
        parapet: true,
        col: mix('#c4b2a2', dark, 0.38),
      });
    else if (loc.id === 'chicago')
      drawPlaza(153, {
        walkway: false,
        parapet: true,
        col: mix('#8c96a6', dark, 0.42),
      });
    else
      drawPlaza(153, {
        walkway: loc.id === 'berlin',
        parapet: loc.id === 'rome',
      });
  }

  switch (loc.id) {
    case 'havana': {
      // Colonial Vedado / Centro Habana arcade facades
      // Habana Vieja and the Capitolio sit inland from the waterfront; the sea is kept to the Malecón edge only.
      const colors = ['#bd7467', '#669a9c', '#c1a071', '#a58ab0'];
      for (let x = -4, j = 0; x < 46; x += 13, j++) {
        const y = 125 - (j % 3) * 5;
        building(x, y, 14, 157 - y, mix(body, colors[j % 4], 0.65), 'colonial');
        r(x - 1, y - 1, 13, 1.3, hi);
        r(x + 1, y - 3, 8, 2, body);
        r(x + 1, y - 3, 8, 0.65, hi);
        for (let a = x + 2; a < x + 10; a += 4) {
          r(a, y + 16, 3, 0.7, dark);
          r(a, y + 17, 3, 0.65, hi);
        }
      }
      // El Capitolio Nacional
      const capStone = mix('#d6c9ac', body, 0.4),
        capShade = mix(capStone, dark, 0.43);
      r(44, 133, 48, 21, capStone);
      r(83, 133, 9, 21, capShade);
      for (const wx of [45, 88]) {
        r(wx, 136, 3, 16, capShade);
        r(wx, 136, 0.8, 16, hi);
      }
      r(48, 128, 38, 27, capShade);
      r(48, 128, 38, 3, capStone);
      r(47, 127, 40, 1.2, hi);
      for (let k = 0; k < 6; k++) {
        const x = 50 + k * 6.1;
        r(x, 134, 3.2, 18, capStone);
        r(x, 134, 0.8, 18, hi);
        r(x + 2.5, 134, 0.65, 18, capShade);
        r(x - 0.6, 132.6, 4.4, 1.6, hi);
        r(x - 0.5, 151.4, 4.2, 1.3, capStone);
      }
      r(47, 129.8, 40, 1.7, capStone);
      r(49, 130, 36, 0.6, hi);
      for (let k = 0; k < 5; k++) {
        const x = 47 - k * 0.6;
        r(x, 153 + k * 0.9, 40 + k * 1.2, 0.9, k % 2 ? capShade : capStone);
      }
      for (const x of [46, 86]) {
        r(x, 150, 2.6, 3.2, capShade);
        r(x + 0.5, 147, 1.6, 3, green);
        r(x + 0.8, 145.7, 1.2, 1.3, green);
      }
      r(52, 123, 31, 6, body);
      for (let x = 54; x < 83; x += 4) r(x, 124, 2, 2, mix(body, dark, 0.45));
      r(50, 122, 35, 1.3, hi);
      r(58, 112, 19, 13, dark);
      for (let x = 59; x < 77; x += 4) {
        r(x, 113, 2.3, 10, body);
        r(x, 113, 0.75, 10, hi);
        arch(x + 2.1, 115, 1.5, 7, dark, body, lamps > 0.4);
      }
      r(56, 111, 24, 2, hi);
      dome(56, 90, 24, 21, mix('#bca276', body, 0.45));
      r(66, 83, 4, 6, body);
      r(65, 82, 6, 1.2, hi);
      r(67, 77, 1, 5, gold);
      r(51, 156, 38, 2, hi);
      r(47, 158, 46, 1.2, body);
      r(43, 160, 53, 1.2, dark);
      for (let x = 53; x < 85; x += 5) {
        r(x, 143, 2, 8, mix(dark, '#b77f59', lamps * 0.38));
        r(x, 148, 1, 3, windowCol);
      }
      // Dry Capitolio plaza, separated from the narrow stylized Malecón edge.
      const road = mix(ink, dark, 0.55),
        seawall = mix(body, dark, 0.16);
      r(0, 162, 108, 30, road);
      r(43, 162, 53, 2, mix(capStone, dark, 0.3));
      for (let j = 0; j < 6; j++) {
        const yy = 164 + j * 4;
        line(45, yy, 96, yy, mix(road, hi, 0.16), 0.55);
      }
      // Coast at the extreme left; draw the water and waves through a strict pixel mask.
      const coastX = (y) => 4 + Math.max(0, y - 158) * 0.38;
      const malecWaves = rng(4217);
      for (let y = 158; y < 192; y += 0.75) {
        const edge = coastX(y);
        r(0, y, edge, 0.75, mix(water, ink, 0.18));
        for (let x = 0; x < edge;) {
          const len = 1 + malecWaves() * 3,
            gap = 1 + malecWaves() * 3,
            n = noise(px(x), px(y), 7, 214);
          waterSegment(x, y, Math.min(len, edge - x), 0.55,
            n > 0.5 ? mix(water, sky[3], 0.26) : mix(water, ink, 0.32),
            'coast', px(edge));
          x += len + gap;
        }
        if (Math.floor(y) % 3 === 0)
          waterSegment(Math.max(0, edge - 2), y, 1.3, 0.65, mix(water, '#e2d8cc', 0.48), 'foam', px(edge));
        r(edge, y, 2.5, 0.75, seawall);
        r(edge + 2.5, y, 0.65, 0.75, hi);
      }
      // Road markings and trees on land, not on the seawall or water.
      for (let j = 0; j < 4; j++)
        r(37 + j * 15, 184, 8, 0.65, mix(hi, dark, 0.4));
      palm(13, 162, 29);
      palm(99, 159, 29);
      for (const [lx, ly] of [
        [24, 161],
        [46, 163],
        [91, 170],
      ])
        lamp(lx, ly, 10, true);
      // Authentic 1950s Havana Classic Car (Almendrón - Bel Air / Cadillac style)
      const cx = 30,
        cy = 169;
      const teal = mix('#4aa8a4', body, 0.22),
        tealDk = mix(teal, ink, 0.48),
        tealHi = mix(teal, '#b9f0ea', 0.42),
        cream = mix('#efe4d2', hi, 0.25),
        chrome = '#dce7f2';
      // Ground shadow under car
      poly(
        [
          [cx - 1, cy + 11],
          [cx + 32, cy + 11],
          [cx + 34, cy + 13.5],
          [cx - 2, cy + 13.5],
        ],
        ink,
      );
      // Rear tailfin + long classic body + rounded hood
      poly(
        [
          [cx, cy + 4],
          [cx + 2, cy + 3],
          [cx + 9, cy + 4.5],
          [cx + 22, cy + 4.5],
          [cx + 29, cy + 5],
          [cx + 31, cy + 6.5],
          [cx + 31, cy + 10.5],
          [cx, cy + 10.5],
        ],
        teal,
      );
      // Lower body shadow & rocker panel
      r(cx + 1, cy + 8.5, 29, 2, tealDk);
      // Classic two-tone cream roof & cabin
      poly(
        [
          [cx + 7, cy + 4.8],
          [cx + 10, cy + 1.2],
          [cx + 20, cy + 1.2],
          [cx + 24, cy + 4.8],
        ],
        cream,
      );
      r(cx + 10, cy + 1.2, 10, 0.8, '#fff8eb');
      // Wrap-around windshield & side glass
      poly(
        [
          [cx + 9, cy + 4.6],
          [cx + 11, cy + 2],
          [cx + 19.5, cy + 2],
          [cx + 22.5, cy + 4.6],
        ],
        mix('#8fb4cc', ink, 0.42),
      );
      line(cx + 11.5, cy + 2.2, cx + 13, cy + 4.4, chrome, 0.55); // glass highlight
      r(cx + 15.2, cy + 2, 1, 2.6, cream); // B-pillar
      // Iconic 50s chrome side spear & trim
      line(cx + 1, cy + 6.2, cx + 29, cy + 6.8, chrome, 0.75);
      r(cx + 1, cy + 4.2, 3, 0.8, tealHi); // tailfin top highlight
      // Chrome grille & bumpers front & rear
      r(cx + 29.5, cy + 7.6, 1.6, 1.2, mix(chrome, ink, 0.35));
      r(cx - 1.4, cy + 8.6, 2.2, 1.9, chrome);
      r(cx + 30.2, cy + 8.6, 2.4, 1.9, chrome);
      // Parked car: unlit lenses remain visible; front and rear hazard lamps pulse together.
      r(cx - 0.5, cy + 4.8, 1.4, 1.8, '#783c38');
      r(cx + 30.2, cy + 6.3, 1.5, 1.8, '#aa8254');
      moving(-22, 'hazard', () => {
        r(cx - 0.5, cy + 4.8, 1.4, 1.8, '#ff8952');
        r(cx + 30.2, cy + 6.3, 1.5, 1.8, '#ffd078');
        if (lamps > 0.25) {
          glowPool(cx + 32.5, cy + 8, 2.8, 2, '#ffb55e', 0.45);
          glowPool(cx - 1.5, cy + 6, 2.2, 1.8, '#ff8b53', 0.34);
        }
      });
      // Whitewall tires (rear & front)
      for (const wx of [cx + 5.5, cx + 23.5]) {
        r(wx - 0.6, cy + 8.4, 5.4, 3.4, ink); // wheel arch
        r(wx, cy + 8.8, 4.2, 3.6, '#111520'); // tire
        r(wx + 0.8, cy + 9.5, 2.6, 2.2, '#e5e7ee'); // whitewall ring
        r(wx + 1.4, cy + 10.1, 1.4, 1.1, chrome); // hubcap
      }
      lights.push({ x: 68, power: 1 });
      break;
    }

    case 'ny': {
      building(48, 119, 16, 35, body, 'step');
      // One World Trade Center (tapered chamfered glass spire)
      poly(
        [
          [69, 153],
          [71, 92],
          [81, 92],
          [83, 153],
        ],
        mix(body, '#7393b8', 0.32),
      );
      poly(
        [
          [76, 92],
          [81, 92],
          [83, 153],
          [76, 153],
        ],
        mix(body, dark, 0.42),
      );
      line(71, 92, 76, 153, hi, 0.55);
      line(81, 92, 76, 153, dark, 0.55);
      for (let y = 96; y < 150; y += 5) {
        r(71, y, 10, 0.5, mix(hi, dark, 0.45));
        if (lamps > 0.3 && y % 10 === 0) r(72, y + 1, 3, 1.2, windowCol);
      }
      r(73, 88, 6, 4, hi);
      line(76, 72, 76, 88, hi, 0.8);
      r(75.5, 71, 1.2, 1.2, '#ff6b7a');
      building(85, 106, 13, 47, mix(body, '#677d9c', 0.22), 'step');
      building(97, 124, 13, 29, body);
      // Liberty Island stone star-fort pedestal
      poly(
        [
          [14, 153],
          [18, 144],
          [40, 144],
          [44, 153],
          [41, 157],
          [16, 157],
        ],
        dark,
      );
      r(18, 150, 22, 1.3, hi);
      r(22, 133, 15, 13, body);
      r(20, 132, 19, 2, hi);
      for (let ax = 24; ax <= 34; ax += 5)
        arch(ax, 136, 2.8, 7, dark, hi, false);
      // Statue of Liberty
      const copper = mix('#6faca0', green, 0.52);
      poly(
        [
          [25, 133],
          [27, 123],
          [25, 115],
          [27, 106],
          [31, 101],
          [35, 105],
          [38, 116],
          [36, 126],
          [39, 133],
        ],
        copper,
      );
      poly(
        [
          [31, 105],
          [35, 105],
          [38, 116],
          [34, 122],
          [39, 133],
          [34, 133],
          [30, 123],
        ],
        green,
      );
      line(28, 113, 31, 127, leaf, 0.7);
      line(31, 119, 28, 133, green, 0.7);
      line(33, 108, 34, 116, mix(copper, leaf, 0.4), 0.65);
      line(29, 124, 26, 132, leaf, 0.65);
      line(34, 122, 37, 132, mix(green, dark, 0.25), 0.65);
      r(29, 97, 6, 6.5, copper);
      r(30, 98, 1, 3, leaf);
      for (let j = -3; j <= 3; j++)
        line(32, 97, 32 + j * 2.4, 91 + Math.abs(j) * 1.3, leaf, 0.65);
      line(28, 109, 23, 100, copper, 2);
      line(23, 100, 20, 91, copper, 1.8);
      r(18.5, 87, 3.2, 4, gold);
      r(19.3, 85, 1.5, 2, '#fff3c2');
      glowPool(20, 87, 4.5, 4.5, gold, 0.5);
      poly(
        [
          [35, 108],
          [40, 111],
          [38, 118],
          [34, 116],
        ],
        dark,
      );
      lights.push({ x: 29, power: 0.95 });
      lights.push({ x: 76, power: 0.85 });
      break;
    }

    case 'sf': {
      const red = mix('#c34c32', body, 0.26);
      bridge(-7, 113, 143, 26, 83, 48, red);
      for (let x = 0; x < 108; x += 5) {
        line(x, 144, x + 5, 147, mix(red, dark, 0.38), 0.55);
        line(x, 147, x + 5, 144, red, 0.55);
      }
      r(0, 147, 108, 0.7, mix(red, dark, 0.24));
      for (const x of [26, 83]) {
        r(x - 4, 94, 10, 2, hi);
        r(x - 4, 94, 1, 4, mix(red, hi, 0.4));
      }
      // Marin Headlands cliffs
      poly(
        [
          [0, 150],
          [13, 146],
          [24, 153],
          [32, 163],
          [25, 171],
          [0, 184],
        ],
        green,
      );
      poly(
        [
          [0, 152],
          [12, 148],
          [19, 156],
          [11, 168],
          [0, 172],
        ],
        mix(green, hi, 0.18),
      );
      for (let j = 0; j < 9; j++) {
        const x = 2 + j * 2,
          y = 151 + j * 0.65;
        line(x, y, x - 5, y + 9, mix(green, dark, 0.5), 0.7);
      }
      line(0, 180, 25, 170, mix(water, hi, 0.45), 0.8);
      break;
    }

    case 'rio': {
      // Corcovado mountain summit integrated on layer -22 so Cristo NEVER drifts during parallax!
      poly(
        [
          [46, 153],
          [54, 139],
          [63, 124],
          [71, 115],
          [80, 114],
          [89, 122],
          [98, 136],
          [108, 147],
          [108, 153],
        ],
        green,
      );
      // Lit tropical forest slope (left) & shaded cliff (right)
      poly(
        [
          [54, 139],
          [63, 124],
          [71, 115],
          [76, 115],
          [72, 131],
          [64, 148],
          [46, 153],
        ],
        mix(green, leaf, 0.32),
      );
      poly(
        [
          [80, 114],
          [89, 122],
          [98, 136],
          [108, 147],
          [108, 153],
          [84, 153],
          [78, 131],
        ],
        mix(green, dark, 0.42),
      );
      // Granite rock face right below pedestal
      poly(
        [
          [67, 120],
          [71, 115],
          [80, 114],
          [84, 121],
          [79, 133],
          [68, 148],
          [62, 151],
          [67, 136],
        ],
        mix('#a6a09a', green, 0.55),
      );
      for (let k = 0; k < 4; k++)
        line(
          72 + k * 2,
          120 + k,
          64 + k * 2,
          147 - k * 3,
          mix(body, green, 0.55),
          0.75,
        );
      // Tiered Art Deco stone pedestal
      const stone = mix('#d8d0c8', hi, 0.35),
        stoneSh = mix(stone, dark, 0.45);
      r(69, 112, 13, 3.5, stoneSh);
      r(69, 112, 13, 0.8, stone);
      r(71, 106.5, 9, 5.5, stoneSh);
      r(71, 106.5, 5, 5.5, stone);
      r(70.5, 106, 10, 1, hi);
      // Warm uplighting glow on pedestal & statue at dusk
      if (lamps > 0.3) glowPool(75.5, 106, 6.5, 3.5, gold, 0.45);
      // Sculpted Cristo Redentor (head, flowing Art Deco robe, iconic hanging draped sleeves & hands — NOT a cross!)
      const cx = 75.5;
      // Flowing robe body (wider at shoulders, pleated vertical drapery)
      poly(
        [
          [cx - 3.2, 106.5],
          [cx - 2.4, 95],
          [cx - 3.0, 88.5],
          [cx + 3.0, 88.5],
          [cx + 2.4, 95],
          [cx + 3.2, 106.5],
        ],
        stone,
      );
      // Shaded right half of robe + vertical Art Deco folds
      poly(
        [
          [cx + 0.4, 88.5],
          [cx + 3.0, 88.5],
          [cx + 2.4, 95],
          [cx + 3.2, 106.5],
          [cx + 0.2, 106.5],
        ],
        stoneSh,
      );
      line(cx - 1.2, 90, cx - 1.6, 106, mix(stone, hi, 0.45), 0.55);
      line(cx + 0.8, 90, cx + 1.2, 106, dark, 0.5);
      // Outstretched arms (real 1:1 proportion) with unmistakable Art Deco draped sleeves & open hands!
      // Left arm + sweeping sleeve drape
      poly(
        [
          [cx - 2.6, 88.0],
          [cx - 9.5, 88.4],
          [cx - 11.8, 89.0],
          [cx - 11.6, 90.3],
          [cx - 9.2, 90.6],
          [cx - 6.2, 93.2],
          [cx - 2.6, 95.2],
        ],
        stone,
      );
      poly(
        [
          [cx - 9.2, 90.6],
          [cx - 6.2, 93.2],
          [cx - 2.6, 95.2],
          [cx - 2.6, 91.4],
        ],
        stoneSh,
      );
      // Right arm + sweeping sleeve drape
      poly(
        [
          [cx + 2.6, 88.0],
          [cx + 9.5, 88.4],
          [cx + 11.8, 89.0],
          [cx + 11.6, 90.3],
          [cx + 9.2, 90.6],
          [cx + 6.2, 93.2],
          [cx + 2.6, 95.2],
        ],
        stone,
      );
      poly(
        [
          [cx + 9.2, 90.6],
          [cx + 6.2, 93.2],
          [cx + 2.6, 95.2],
          [cx + 2.6, 90.0],
          [cx + 11.0, 89.8],
        ],
        stoneSh,
      );
      // Subtle shoulder/collar curve & slightly inclined head
      r(cx - 1.6, 86.8, 3.2, 2.0, stone);
      poly(
        [
          [cx - 1.8, 84.0],
          [cx + 1.5, 84.0],
          [cx + 2.0, 86.8],
          [cx - 1.5, 87.2],
        ],
        stone,
      );
      r(cx + 0.4, 84.2, 1.4, 2.6, stoneSh);
      // Copacabana / Botafogo coastal skyline & promenade along the bay
      for (let x = 0; x < 62; x += 10)
        building(
          x,
          138 - (x % 3) * 3,
          9,
          15 + (x % 3) * 3,
          mix(body, '#d4c8be', 0.25),
          'flat',
        );
      // Curved bay promenade wall + warm streetlamps + palms
      r(0, 152, 108, 2.2, hi);
      r(0, 154, 108, 1.5, dark);
      for (let lx = 8; lx < 102; lx += 16) lamp(lx, 153, 6, false);
      // Keep the bay clear: the old palms overlapped the water silhouette in Rio.
      palm(14, 156, 19);
      palm(94, 156, 20);
      lights.push({ x: 75.5, power: 0.85 });
      break;
    }

    case 'mexico': {
      // Palacio de Bellas Artes (white marble Beaux-Arts facade + ornate golden Art Nouveau dome)
      const marble = mix('#e8dfd5', hi, 0.35),
        mSh = mix(marble, dark, 0.45),
        domeGold = mix('#d98e3e', gold, 0.55);
      // Base grand esplanade steps
      r(17, 151, 74, 2.5, marble);
      r(14, 153, 80, 2, mSh);
      // Main marble body & flanking wings
      r(20, 130, 68, 21, marble);
      r(76, 130, 12, 21, mSh);
      r(19, 129, 70, 1.6, hi);
      r(20, 139, 68, 1.2, mSh);
      // Central monumental arched portico
      r(37, 124, 34, 27, marble);
      // Broad sculpted semicircular portal with concentric carved archivolts.
      for (let j = 0; j < 15; j++) {
        const ang = (Math.PI * j) / 14,
          x = 54 - Math.cos(ang) * 16,
          y = 132 - Math.sin(ang) * 10;
        r(x - 1, y, 2.6, 2.2, mix(marble, hi, 0.4));
      }
      arch(43, 125, 22, 25, mSh, hi, false);
      arch(46, 128, 16, 21, dark, marble, lamps > 0.35);
      for (const x of [40, 65]) {
        r(x, 134, 2, 16, marble);
        r(x, 134, 0.65, 16, hi);
        r(x - 0.6, 133, 3.2, 1.6, hi);
      }
      r(44, 141, 20, 1.2, marble);
      for (let k = 0; k < 4; k++) r(46 + k * 4.6, 143, 0.9, 7, marble);
      // Upper colonnade & pediments
      for (let ax = 23; ax <= 82; ax += 5.5) {
        if (ax > 36 && ax < 70) continue;
        arch(ax, 132, 3.2, 6, dark, hi, lamps > 0.4);
        arch(ax, 142, 3.2, 7, dark, hi, lamps > 0.35);
      }
      // Ornate central drum & gleaming golden-amber dome + bronze eagle finial
      r(42, 115, 24, 10, marble);
      for (let cx = 44; cx < 65; cx += 4) r(cx, 116, 1.6, 8, dark);
      dome(41, 97, 26, 18, domeGold);
      r(52.5, 91, 3, 6, gold);
      r(51, 90, 6, 1.4, gold); // eagle finial silhouette
      // Flanking secondary cupolas
      dome(22, 123, 15, 6, mix(domeGold, body, 0.25));
      dome(71, 123, 15, 6, mix(domeGold, body, 0.25));
      // Alameda Central lush trees framing both sides
      tree(6, 158, 19);
      tree(16, 161, 15);
      tree(92, 161, 16);
      tree(102, 158, 20);
      lights.push({ x: 54, power: 0.9 });
      break;
    }

    case 'ba': {
      // Porteño mansard-roof buildings flanking Av. 9 de Julio
      for (let x = -2; x < 34; x += 11) {
        const h = 30 - (x % 4) * 2;
        building(x, 153 - h, 10, h, mix(body, '#bfb6c7', 0.25), 'colonial');
        poly(
          [
            [x, 153 - h],
            [x + 2, 153 - h - 4],
            [x + 8, 153 - h - 4],
            [x + 10, 153 - h],
          ],
          dark,
        );
      }
      for (let x = 75; x < 108; x += 11) {
        const h = 28 + (x % 3) * 3;
        building(x, 153 - h, 10, h, mix(body, '#bfb6c7', 0.25), 'colonial');
        poly(
          [
            [x, 153 - h],
            [x + 2, 153 - h - 4],
            [x + 8, 153 - h - 4],
            [x + 10, 153 - h],
          ],
          dark,
        );
      }
      // Plaza de la República base + Obelisco de Buenos Aires (faceted white limestone)
      const obLit = mix('#ece7e1', hi, 0.3),
        obSh = mix('#9c95ad', dark, 0.45);
      poly(
        [
          [41, 156],
          [45, 152],
          [63, 152],
          [67, 156],
          [62, 158],
          [46, 158],
        ],
        mix(green, dark, 0.35),
      );
      line(41, 156, 45, 152, hi, 0.7);
      line(63, 152, 67, 156, hi, 0.7);
      r(47, 151.5, 14, 3.5, dark);
      r(48, 150.5, 12, 1.4, obLit);
      poly(
        [
          [49.5, 151],
          [51.2, 93],
          [54, 86],
          [56.8, 93],
          [58.5, 151],
        ],
        obLit,
      );
      poly(
        [
          [54, 86],
          [56.8, 93],
          [58.5, 151],
          [54.3, 151],
        ],
        obSh,
      );
      // Tiny apex windows
      r(53.2, 94, 1.4, 1.6, dark);
      for (let k = 0; k < 4; k++) {
        r(
          46 - k * 0.65,
          153 + k * 0.75,
          16 + k * 1.3,
          0.65,
          mix(body, obLit, 0.38),
        );
      }
      // Iconic blooming Jacaranda trees (violet-lavender foliage!) lining Av. 9 de Julio
      const jacaranda = mix('#9f6fd4', sky[3], 0.25);
      tree(12, 163, 15, jacaranda);
      tree(26, 159, 12, jacaranda);
      tree(82, 159, 12, jacaranda);
      tree(96, 163, 15, jacaranda);
      break;
    }

    case 'toronto': {
      // CN Tower (tapered concrete shaft, glowing SkyPod observation ring, Space Deck, needle)
      const shaft = mix('#cfd5de', body, 0.38);
      poly(
        [
          [50.5, 153],
          [52.5, 82],
          [55.5, 82],
          [57.5, 153],
        ],
        shaft,
      );
      poly(
        [
          [54.2, 82],
          [55.5, 82],
          [57.5, 153],
          [54.5, 153],
        ],
        mix(shaft, dark, 0.45),
      );
      line(54, 60, 54, 82, hi, 0.8);
      r(53.5, 59, 1.2, 1.2, '#ff6678');
      // Main SkyPod (curved saucer + lit glass observation band + lower restaurant bulge)
      poly(
        [
          [44, 104],
          [48, 100],
          [60, 100],
          [64, 104],
          [61, 109],
          [47, 109],
        ],
        shaft,
      );
      r(44, 103.5, 20, 2.2, lamps > 0.25 ? gold : hi);
      r(47, 108, 14, 1.8, dark);
      // Upper Space Deck pod
      r(51.5, 89, 5, 3.5, hi);
      r(51.5, 91.5, 5, 1, dark);
      // Rogers Centre (ribbed white dome)
      const roof = mix('#d8dde6', hi, 0.35);
      r(14, 147, 36, 6, mix(roof, body, 0.45));
      for (let y = 134; y < 149; y++) {
        const q = (y - 134) / 15,
          w = 36 * Math.sqrt(Math.max(0, 1 - (1 - q) ** 2));
        r(32 - w / 2, y, w, 1, roof);
        r(32 + w * 0.16, y, w * 0.34, 1, mix(roof, body, 0.38));
      }
      for (let k = 0; k < 5; k++)
        line(30 + k * 0.6, 135, 15 + k * 8.3, 148, mix(roof, body, 0.3), 0.65);
      r(14, 148, 36, 1, hi);
      building(73, 110, 15, 43, body, 'step');
      building(89, 121, 14, 32, mix(body, '#768fa8', 0.25));
      lights.push({ x: 54, power: 0.95 });
      break;
    }

    case 'chicago': {
      // Willis Tower (authentic 9-tube asymmetric setbacks + twin white broadcast antennas)
      const wCol = mix('#232b42', dark, 0.35),
        wLit = mix(wCol, hi, 0.3);
      building(44, 114, 24, 39, wCol, 'flat');
      building(44, 98, 17, 17, wCol, 'flat');
      building(52, 86, 12, 13, wCol, 'flat');
      r(48.5, 70, 1.1, 16, hi);
      r(59.5, 67, 1.1, 19, hi);
      r(48.5, 69.5, 1.1, 1, '#ff6470');
      r(59.5, 66.5, 1.1, 1, '#ff6470');
      building(18, 116, 18, 37, body, 'step');
      building(75, 110, 16, 43, body, 'step');
      // Cloud Gate ("The Bean") — sculpted chrome-mirrored bean reflecting sky & city lights!
      const bx = 54,
        by = 156;
      for (let yy = -11; yy <= 9; yy++) {
        const w = 21 * Math.sqrt(Math.max(0, 1 - (yy / 11.5) ** 2)),
          tone =
            yy < -4
              ? mix(sky[3], hi, 0.43)
              : yy < 1
                ? mix(sky[4], '#cad9e7', 0.48)
                : mix('#7e91a9', dark, 0.4);
        r(bx - w, by + yy, w * 2, 1, tone);
        if (yy > 0) {
          const hw = 6 * Math.sqrt(Math.max(0, 1 - ((yy - 6) / 7) ** 2));
          if (hw > 0) r(bx - hw, by + yy, hw * 2, 1, ink);
        }
      }
      for (let k = 0; k < 10; k++) {
        const xx = bx - 16 + k * 3.5,
          hh = 2 + hash(k, 4, 76) * 4;
        r(xx, by + 1 - hh, 2, hh, mix(body, ink, 0.32));
      }
      // Sky reflection band across upper curve
      poly(
        [
          [bx - 15, by - 4],
          [bx - 8, by - 8],
          [bx + 7, by - 8],
          [bx + 15, by - 4],
          [bx + 12, by - 1],
          [bx - 12, by - 1],
        ],
        mix(sky[4], '#f2dce6', 0.45),
      );
      // Specular highlight arc
      line(bx - 11, by - 6, bx + 8, by - 6.5, '#ffffff', 1);
      // Grounded dark reflection & under-arch shadow
      poly(
        [
          [bx - 9, by + 5],
          [bx - 5, by + 1],
          [bx + 5, by + 1],
          [bx + 9, by + 5],
        ],
        ink,
      );
      for (let lx = bx - 13; lx <= bx + 12; lx += 5)
        r(lx, by - 1, 1.4, 0.9, gold);
      tree(8, 159, 15);
      tree(100, 159, 15);
      break;
    }

    case 'seattle': {
      // Space Needle (curved hourglass tripod waist, double-deck saucer, elevator core, spire)
      const spCol = mix('#d4d8e2', hi, 0.32);
      // Central elevator shaft
      r(50.5, 112, 3, 41, dark);
      r(51, 112, 1, 41, spCol);
      // Curved tripod legs (hourglass waist at y=128)
      for (let y = 112; y <= 153; y++) {
        const q = (y - 128) / 25,
          spread = 2.2 + q * q * 6.5;
        r(52 - spread, y, 1.4, 1, spCol);
        r(52 + spread - 1.4, y, 1.4, 1, mix(spCol, dark, 0.4));
      }
      // Double-deck observation saucer
      poly(
        [
          [35, 109],
          [41, 104],
          [63, 104],
          [69, 109],
          [63, 113],
          [41, 113],
        ],
        spCol,
      );
      r(37, 108, 30, 2, lamps > 0.25 ? gold : hi);
      for (let x = 39; x < 65; x += 3)
        r(x, 108, 0.65, 2, mix(spCol, dark, 0.5));
      r(41, 103.5, 22, 1.2, hi);
      r(43, 112.5, 18, 1.5, dark);
      // Spire
      line(52, 92, 52, 104, hi, 0.85);
      r(51.5, 91, 1.2, 1.2, gold);
      // Pacific Northwest evergreens & waterfront
      for (const [tx, th] of [
        [6, 22],
        [17, 18],
        [28, 15],
        [82, 16],
        [93, 20],
        [103, 23],
      ])
        pine(tx, 158, th);
      lights.push({ x: 52, power: 0.85 });
      break;
    }

    case 'machu': {
      // Layered Inca agricultural terraces descending all the way to y=192
      for (let j = 0; j < 9; j++) {
        const x = -6 + j * 3.5,
          y = 128 + j * 7.2,
          w = 86 - j * 4.2;
        // Lush emerald terrace top
        poly(
          [
            [x, y],
            [x + w, y - 7.5],
            [108, y - 0.5],
            [108, y + 5.5],
            [x, y + 7.5],
          ],
          green,
        );
        line(x, y, x + w, y - 7.5, leaf, 0.9);
        // Dry-stone masonry retaining wall
        poly(
          [
            [x, y + 4.8],
            [x + w, y - 2.5],
            [108, y + 3.5],
            [108, y + 7.2],
            [x, y + 9.5],
          ],
          mix(body, dark, 0.38),
        );
        for (let a = x + 2; a < 108; a += 4.5) {
          const yy = y + 6.2 - (a - x) * 0.06;
          r(a, yy, 2.6, 0.75, mix(body, hi, 0.24));
          r(a + 2.2, yy + 0.8, 0.7, 1.8, dark);
        }
      }
      // Stone stairways & Inca gabled ruins
      for (let j = 0; j < 6; j++) {
        const x = 16 + j * 13,
          y = 131 + (j % 2) * 6.5;
        const st = mix('#aba58c', body, 0.45);
        r(x, y + 2, 11, 6, st);
        r(x + 2, y + 3, 7, 4, dark);
        r(x, y + 1, 2, 7, st);
        r(x + 9, y + 1, 2, 7, mix(st, dark, 0.25));
        if (j % 2 === 0) {
          poly(
            [
              [x, y + 2],
              [x + 5, y - 4],
              [x + 10, y + 2],
            ],
            st,
          );
          poly(
            [
              [x + 2, y + 2],
              [x + 5, y - 1],
              [x + 8, y + 2],
            ],
            dark,
          );
        }
        stonework(x, y + 5, 11, 3, st, 27 + j);
        r(x + 4, y + 4, 2, 4, dark);
      }
      break;
    }

    case 'paris': {
      // True Eiffel Tower (curved legs, grand bottom arch, lattice trusswork, 1st & 2nd decks, beacon)
      const iron = mix('#6e5d5b', body, 0.42),
        ironHi = mix(iron, hi, 0.45),
        ironDk = mix(iron, ink, 0.5);
      const profile = (y) => 1.2 + Math.pow((y - 74) / 79, 2.15) * 22;
      for (let y = 74; y < 153; y++) {
        const q = (y - 74) / 79,
          w = profile(y),
          left = 54 - w,
          right = 54 + w,
          rail = 1 + q * 1.7;
        r(left, y, rail, 1, ironHi);
        r(right - rail, y, rail, 1, ironDk);
        if (y < 134) {
          const inner = Math.max(0.3, w * 0.22);
          r(54 - inner, y, Math.min(2.5, inner * 2), 1, iron);
          if (y % 5 === 0) {
            const end = Math.min(134, y + 5),
              w2 = profile(end);
            line(left + rail, y, 54 + w2 - rail, end, iron, 0.55);
            line(right - rail, y, 54 - w2 + rail, end, ironHi, 0.55);
            r(left, y, w * 2, 0.65, ironDk);
          }
        } else {
          r(left + rail, y, 1 + q * 1.2, 1, iron);
          r(right - rail - 1, y, 1.1, 1, iron);
          if (y % 4 === 0) {
            r(left, y, rail + 2, 0.65, ironDk);
            r(right - rail - 2, y, rail + 2, 0.65, ironHi);
          }
        }
      }
      // Grand semicircular arch under 1st platform
      for (let a = 0; a <= 18; a++) {
        const ang = Math.PI * (a / 18);
        r(54 - Math.cos(ang) * 11, 148 - Math.sin(ang) * 9, 1.5, 1.2, ironHi);
      }
      // 1st, 2nd & Summit observation platforms
      r(39, 134, 30, 3.2, iron);
      r(38, 134, 32, 1, ironHi);
      r(45, 115, 18, 2.6, iron);
      r(44, 115, 20, 0.9, ironHi);
      r(51.5, 73, 5, 3, ironHi);
      line(54, 65, 54, 73, hi, 0.75);
      if (lamps > 0.25) {
        r(53.2, 73.5, 1.6, 1.6, '#fff4c2');
        glowPool(54, 74, 5, 5, gold, 0.5);
        r(41, 135, 26, 1, gold);
        r(47, 116, 14, 0.9, gold);
      }
      // Seine stone embankment & Parisian streetlamps
      r(0, 152, 108, 2.5, body);
      r(0, 152, 108, 0.9, hi);
      for (const [tx, th] of [
        [8, 16],
        [20, 14],
        [88, 14],
        [100, 16],
      ])
        tree(tx, 154, th);
      lamp(28, 153, 8, false);
      lamp(80, 153, 8, false);
      lights.push({ x: 54, power: 1 });
      break;
    }

    case 'london': {
      // Palace of Westminster & Gothic turrets
      building(12, 129, 76, 24, body, 'colonial');
      for (let x = 14; x < 56; x += 9) {
        r(x, 122, 2.2, 8, body);
        r(x, 122, 0.7, 8, hi);
        r(x + 0.5, 119, 1.2, 3, gold);
      }
      // Elizabeth Tower (Big Ben)
      const bx = 64;
      building(bx, 101, 15, 52, body, 'flat');
      // Ornate Gothic spire & belfry
      poly(
        [
          [bx - 1, 101],
          [bx + 7.5, 79],
          [bx + 16, 101],
        ],
        dark,
      );
      line(bx - 1, 101, bx + 7.5, 79, hi, 0.75);
      r(bx + 7, 74, 1.2, 6, gold);
      r(bx + 1, 98, 13, 3, body);
      for (let k = 0; k < 4; k++) r(bx + 2 + k * 3.2, 98.5, 1.4, 2, dark);
      // Glowing golden clock face with crisp clock hands
      r(bx + 2.2, 104, 10.6, 10.6, dark);
      for (let yy = -4; yy <= 4; yy++) {
        const w = Math.sqrt(20 - yy * yy);
        r(bx + 7.5 - w, 109.2 + yy, 2 * w, 1, lamps > 0.2 ? gold : '#e8e0cd');
      }
      for (let k = 0; k < 12; k++) {
        const a = (k * Math.PI) / 6;
        r(
          bx + 7.5 + Math.sin(a) * 3.5,
          109.2 - Math.cos(a) * 3.5,
          0.55,
          0.55,
          ink,
        );
      }
      line(
        bx + 7.5,
        109.2,
        bx + 7.5 + Math.sin((hours * Math.PI) / 6) * 2.4,
        109.2 - Math.cos((hours * Math.PI) / 6) * 2.4,
        ink,
        0.7,
      );
      line(
        bx + 7.5,
        109.2,
        bx + 7.5 + Math.sin((date.getMinutes() * Math.PI) / 30) * 3.1,
        109.2 - Math.cos((date.getMinutes() * Math.PI) / 30) * 3.1,
        ink,
        0.65,
      );
      // Westminster Bridge arches over Thames
      const ironGreen = mix('#6c9680', body, 0.45);
      r(0, 150, 108, 4, ironGreen);
      r(0, 150, 108, 0.9, hi);
      r(0, 154, 108, 8, ironGreen);
      for (let ax = 6; ax < 102; ax += 22) {
        arch(ax, 154, 17, 8, ink, ironGreen, false);
        r(ax - 2, 152, 2, 10, mix(ironGreen, body, 0.35));
      }
      for (let x = 1; x < 108; x += 3) r(x, 148.8, 0.55, 1.6, ironGreen);
      lamp(24, 151, 7, false);
      lamp(52, 151, 7, false);
      lamp(86, 151, 7, false);
      lights.push({ x: bx + 7.5, power: 1 });
      break;
    }

    case 'rome': {
      // Colosseum (curved travertine facade, 3 tiers of arcades + attic, warm interior uplighting)
      const outline = [
        [8, 132],
        [15, 124],
        [26, 118],
        [43, 116],
        [43, 122],
        [55, 122],
        [55, 110],
        [69, 111],
        [81, 115],
        [93, 122],
        [99, 134],
        [99, 153],
        [86, 156],
        [63, 157],
        [32, 156],
        [12, 153],
      ];
      poly(outline, body);
      poly(
        [
          [68, 111],
          [81, 115],
          [93, 122],
          [99, 134],
          [99, 153],
          [86, 156],
          [79, 156],
          [84, 133],
          [79, 121],
        ],
        mix(body, dark, 0.45),
      );
      poly(
        [
          [8, 132],
          [15, 124],
          [26, 118],
          [43, 116],
          [43, 122],
          [24, 127],
          [12, 137],
        ],
        hi,
      );
      for (let row = 0; row < 3; row++) {
        for (let j = 0; j < 11; j++) {
          const x = 13 + j * 7.4,
            y = 122 + row * 10.2 + Math.pow((j - 5) / 5, 2) * 4.5,
            w = 5.2;
          if (row === 0 && j >= 4 && j <= 5) continue;
          arch(
            x,
            y,
            w,
            7.6,
            dark,
            mix(hi, body, j / 14),
            row === 2 && lamps > 0.3 && j % 2 === 0,
          );
          r(x - 0.8, y + 2, 0.8, 5.6, hi);
          r(x + w, y + 2, 1, 5.6, mix(body, dark, 0.5));
        }
      }
      for (let j = 0; j < 4; j++) {
        const y = 122 + j * 10.2;
        line(10, y + 4, 32, y, hi, 0.7);
        line(32, y, 71, y, hi, 0.7);
        line(71, y, 97, y + 4.5, mix(hi, body, 0.5), 0.7);
      }
      // Surviving high attic: solid wall and small rectangular openings, not a fourth arcade.
      poly(
        [
          [55, 110],
          [69, 111],
          [81, 115],
          [93, 122],
          [96, 127],
          [82, 120],
          [69, 116],
          [55, 116],
        ],
        mix(body, hi, 0.26),
      );
      for (let x = 59; x < 91; x += 5.5) {
        const y = 112 + (x - 59) * 0.28;
        r(x, y, 1.8, 2.4, mix(body, dark, 0.65));
        r(x - 0.3, y + 2.5, 2.4, 0.55, hi);
      }
      for (let k = 0; k < 24; k++) {
        const x = 14 + hash(k, 1, 201) * 79,
          y = 129 + hash(k, 2, 201) * 21;
        if (hash(k, 3, 201) > 0.3) r(x, y, 0.55, 0.65, mix(body, dark, 0.42));
      }
      // Mediterranean umbrella pines framing the piazza
      tree(6, 158, 18);
      tree(102, 158, 18);
      break;
    }

    case 'barcelona': {
      // Sagrada Familia (Nativity facade + 4 parabolic perforated bell towers + tall central spire)
      const sand = mix('#d1a886', body, 0.42);
      building(24, 128, 60, 25, sand, 'colonial');
      // Taller central Tower of Jesus Christ behind
      poly(
        [
          [49, 128],
          [51, 76],
          [54, 68],
          [57, 76],
          [59, 128],
        ],
        mix(sand, dark, 0.22),
      );
      r(53.2, 63, 1.6, 5, gold);
      r(51.5, 65, 5, 1.2, gold); // glowing cross finial
      // 4 iconic tapered parabolic Nativity towers with perforated slits & mosaic pinnacles
      const towers = [
        [29, 40],
        [39, 50],
        [69, 50],
        [79, 40],
      ];
      for (const [tx, th] of towers) {
        poly(
          [
            [tx - 3.8, 130],
            [tx - 2.2, 130 - th],
            [tx, 124 - th],
            [tx + 2.2, 130 - th],
            [tx + 3.8, 130],
          ],
          sand,
        );
        poly(
          [
            [tx, 124 - th],
            [tx + 2.2, 130 - th],
            [tx + 3.8, 130],
            [tx + 0.4, 130],
          ],
          mix(sand, dark, 0.42),
        );
        // Colorful mosaic pinnacle cap
        r(tx - 1.4, 122 - th, 2.8, 3.2, gold);
        r(tx - 0.6, 120 - th, 1.2, 2, '#ff8c6b');
        for (let y = 134 - th; y < 127; y += 4.2)
          r(tx - 0.6, y, 1.2, 2.2, dark);
      }
      for (const [tx, th] of towers) {
        for (let y = 139 - th; y < 128; y += 3.4) {
          r(tx - 1.65, y, 0.65, 2, hi);
          r(tx + 1.2, y, 0.55, 1.6, mix(sand, dark, 0.4));
        }
        r(tx - 2.2, 122 - th, 4.4, 1.4, mix(gold, hi, 0.35));
      }
      for (const [cx, h, w] of [
        [54, 16, 10],
        [37, 10, 7],
        [70, 10, 7],
      ]) {
        poly(
          [
            [cx - w, 143],
            [cx - w * 0.56, 143 - h * 0.65],
            [cx, 143 - h],
            [cx + w * 0.55, 143 - h * 0.65],
            [cx + w, 143],
          ],
          mix(sand, hi, 0.24),
        );
        for (let k = 0; k < 6; k++) {
          const y = 143 - h + (k * h) / 6;
          r(
            cx + (k % 2 ? -1 : 1) * (1 + k * 0.6),
            y,
            1.2,
            1.5,
            mix(sand, dark, 0.45),
          );
        }
      }
      // Ornate triple Gothic portals
      arch(49, 137, 10, 16, dark, hi, lamps > 0.4);
      arch(34, 141, 7, 12, dark, hi, false);
      arch(67, 141, 7, 12, dark, hi, false);
      tree(8, 158, 15);
      tree(100, 158, 15);
      break;
    }

    case 'amsterdam': {
      // Iconic Dutch narrow canal houses with stepped & bell gables
      const houseCols = ['#a65e53', '#4c6966', '#8f7a65', '#626b82', '#b58367'];
      for (let j = 0; j < 8; j++) {
        const x = -2 + j * 14,
          y = [119, 113, 103, 117, 121, 110, 116, 122][j],
          col = mix(body, houseCols[j % 5], 0.53),
          trim = mix('#e3d6c3', hi, 0.32);
        building(x, y, 12.5, 153 - y, col, j % 3 === 0 ? 'stepgable' : 'gable');
        if (j % 3 === 2) {
          poly(
            [
              [x, y],
              [x + 1, y - 3],
              [x + 3, y - 4],
              [x + 3.7, y - 7],
              [x + 7, y - 7],
              [x + 7.6, y - 4],
              [x + 9, y - 3],
              [x + 10, y],
            ],
            col,
          );
          line(x + 1, y - 3, x + 3.7, y - 7, trim, 0.6);
          r(x + 3.4, y - 7, 4, 0.8, trim);
        }
        for (let yy = y + 4; yy < 148; yy += 6) {
          for (const xx of [x + 1.4, x + 5.7]) {
            r(xx, yy, 2.8, 4.4, trim);
            r(
              xx + 0.55,
              yy + 0.55,
              1.7,
              3.2,
              lamps > 0.35 && (j + Math.floor(yy / 6)) % 3 !== 0
                ? windowCol
                : dark,
            );
            r(xx + 0.3, yy + 2.1, 2.2, 0.55, trim);
          }
          r(x + 0.2, yy + 4.5, 9.7, 0.55, mix(col, trim, 0.5));
        }
        r(x + 4.8, y - 5, 1.5, 0.7, hi);
      }
      // Brick canal quay wall + low arched bridge + warm lamps
      r(0, 152, 108, 3.5, mix('#7a4b47', dark, 0.45));
      r(0, 152, 108, 0.9, hi);
      arch(40, 154, 28, 9, ink, hi, false);
      lamp(16, 153, 9, false);
      lamp(92, 153, 9, false);
      tree(6, 156, 14);
      tree(102, 156, 14);
      break;
    }

    case 'venice': {
      // Integrated Grand Canal Venetian Palazzi flanking BOTH banks in perspective!
      const venCols = ['#c98c72', '#d6b384', '#b56f66', '#c4a48f'];
      // Left bank palazzi (stepping forward toward camera)
      building(-3, 115, 15, 41, mix(body, venCols[0], 0.55), 'colonial');
      building(10, 120, 14, 35, mix(body, venCols[1], 0.52), 'colonial');
      building(22, 126, 11, 28, mix(body, venCols[2], 0.48), 'colonial');
      // Right bank palazzi
      building(75, 126, 11, 28, mix(body, venCols[3], 0.48), 'colonial');
      building(84, 120, 14, 35, mix(body, venCols[0], 0.52), 'colonial');
      building(96, 115, 15, 41, mix(body, venCols[1], 0.55), 'colonial');
      // Stone canal embankments & dark waterlines anchoring buildings
      r(0, 152, 33, 3.5, dark);
      r(0, 152, 33, 0.9, hi);
      r(75, 152, 33, 3.5, dark);
      r(75, 152, 33, 0.9, hi);
      // Iconic Rialto Bridge — properly anchored into both embankments (x=24..84)!
      const st = mix('#e2d6c8', hi, 0.35),
        stSh = mix(st, dark, 0.45);
      // Heavy stone abutments rooted in the canal water
      r(23, 146, 11, 9, stSh);
      r(23, 146, 4, 9, st);
      r(74, 146, 11, 9, stSh);
      r(74, 146, 4, 9, st);
      // Main bridge arch body & shaded underside vault (intrados)
      poly(
        [
          [24, 147],
          [46, 133],
          [62, 133],
          [84, 147],
          [84, 154],
          [75, 154],
          [66, 144],
          [54, 141],
          [42, 144],
          [33, 154],
          [24, 154],
        ],
        st,
      );
      poly(
        [
          [33, 154],
          [42, 144],
          [54, 141],
          [66, 144],
          [75, 154],
          [71, 154],
          [63, 146],
          [54, 144],
          [45, 146],
          [37, 154],
        ],
        stSh,
      );
      // Dark shadow cast by the bridge arch onto the Grand Canal water
      poly(
        [
          [35, 154],
          [73, 154],
          [69, 159],
          [39, 159],
        ],
        ink,
      );
      // Sloped covered arcade galleries sitting cleanly ON TOP of the stone arch
      poly(
        [
          [26, 146],
          [47, 133],
          [47, 127],
          [26, 140],
        ],
        st,
      );
      poly(
        [
          [61, 133],
          [82, 146],
          [82, 140],
          [61, 127],
        ],
        stSh,
      );
      // Sloped gallery roofs & cornice
      line(25, 140, 47, 126.5, mix('#9e594d', dark, 0.35), 1.2);
      line(61, 126.5, 83, 140, mix('#9e594d', dark, 0.55), 1.2);
      line(26, 146, 47, 133, hi, 0.8);
      line(61, 133, 82, 146, hi, 0.8);
      // 4 crisp ascending arcade arches tucked neatly inside each gallery wall
      for (let k = 0; k < 4; k++) {
        const lx = 28.5 + k * 4.4,
          ly = 141.2 - k * 2.75;
        arch(lx, ly, 2.5, 3.8, dark, hi, lamps > 0.35 && k % 2 === 1);
        const rx = 77.2 - k * 4.4,
          ry = 141.2 - k * 2.75;
        arch(rx, ry, 2.5, 3.8, dark, hi, lamps > 0.35 && k % 2 === 0);
      }
      // Iconic central triumphal portico pavilion with triangular pediment
      r(47, 123, 14, 11, st);
      r(57, 123, 4, 11, stSh);
      poly(
        [
          [45, 124],
          [54, 118],
          [63, 124],
        ],
        st,
      );
      line(45, 124, 54, 118, hi, 0.8);
      line(54, 118, 63, 124, stSh, 0.8);
      arch(51, 125, 6, 8.5, dark, hi, lamps > 0.3);
      // Marble balustrade follows the actual stepped approaches.
      for (let k = 0; k < 9; k++) {
        const x = 26 + k * 2.5,
          y = 146 - (x - 26) * 0.6;
        r(x, y, 0.65, 2.2, hi);
        r(82 - k * 2.5, y, 0.65, 2.2, hi);
      }
      // Striped wooden Venetian mooring poles (pali da casada)
      for (const [px0, py0] of [
        [18, 159],
        [22, 162],
        [88, 160],
        [92, 163],
      ]) {
        r(px0, py0 - 7, 1.4, 9, mix('#8f3d44', dark, 0.3));
        r(px0, py0 - 5, 1.4, 1.5, hi);
        r(px0, py0 - 2, 1.4, 1.5, hi);
      }
      // Detailed Venetian Gondola gliding in the Grand Canal
      moving(-36, 'boat', () => {
        const gx = 44,
          gy = 174;
        poly(
          [
            [gx, gy - 1.5],
            [gx + 5, gy + 1.5],
            [gx + 24, gy + 1.5],
            [gx + 30, gy - 2],
            [gx + 26, gy + 3.5],
            [gx + 4, gy + 3.5],
          ],
          ink,
        );
        line(gx + 2, gy, gx + 27, gy, mix(hi, dark, 0.4), 0.55);
        r(gx - 0.8, gy - 4, 1.4, 3, hi); // metallic ferro prow
        r(gx + 11, gy - 1, 6, 2, mix('#9e3844', dark, 0.2)); // velvet cabin seat
        r(gx + 25, gy - 4.5, 1.8, 4, dark);
        r(gx + 25.2, gy - 6, 1.4, 1.4, hi); // gondolier
        line(gx + 26, gy - 3, gx + 33, gy + 5, body, 0.65); // oar
        r(gx + 4, gy - 1.5, 1.2, 1.2, gold); // bow lantern
      });
      lamp(10, 153, 8, false);
      lamp(98, 153, 8, false);
      lights.push({ x: 54, power: 0.9 });
      break;
    }

    case 'athens': {
      // Sculpted rocky Acropolis limestone cliff descending into foreground
      poly(
        [
          [0, 155],
          [15, 138],
          [27, 135],
          [81, 135],
          [96, 144],
          [108, 156],
          [108, 192],
          [0, 192],
        ],
        mix(body, dark, 0.45),
      );
      poly(
        [
          [0, 155],
          [15, 138],
          [27, 135],
          [54, 135],
          [48, 158],
          [18, 175],
          [0, 178],
        ],
        mix(body, green, 0.28),
      );
      // Layered limestone cliff ledges & sunlit rock facets
      for (let j = 0; j < 6; j++) {
        const y = 144 + j * 7.5;
        line(4 + j * 4, y, 98 - j * 3, y + 2.5, mix(body, hi, 0.22), 0.8);
        line(6 + j * 4, y + 1.4, 96 - j * 3, y + 3.8, dark, 0.8);
      }
      // Ancient retaining wall on Acropolis crest
      r(22, 135, 64, 4, mix(body, dark, 0.3));
      r(22, 135, 64, 1, hi);
      // The Parthenon (fluted Doric columns, triglyph entablature, weathered pediment)
      const mar = mix('#e2d6c4', body, 0.35);
      r(26, 132, 56, 3, mar);
      r(24, 134, 60, 2, dark); // crepidoma steps
      // 8 fluted Doric columns
      for (let cx = 28; cx <= 76; cx += 6.8) {
        r(cx, 116, 3.2, 16, mar);
        r(cx, 116, 0.9, 16, hi);
        r(cx + 2.4, 116, 0.8, 16, dark);
        r(cx - 0.5, 115, 4.2, 1.4, hi);
      }
      // Entablature + weathered broken pediment
      r(26, 112, 56, 3.5, mar);
      r(26, 112, 56, 0.9, hi);
      for (let tx = 28; tx < 80; tx += 5) r(tx, 113, 1.5, 1.5, dark);
      poly(
        [
          [26, 112],
          [37, 106],
          [42, 106],
          [44, 109],
          [50, 109],
          [55, 108],
          [61, 109],
          [66, 106],
          [72, 106],
          [82, 112],
        ],
        mar,
      );
      line(26, 112, 37, 106, hi, 0.8);
      poly(
        [
          [82, 112],
          [90, 116],
          [90, 133],
          [82, 132],
        ],
        mix(mar, dark, 0.35),
      );
      for (let y = 117; y < 133; y += 4) r(83, y, 5, 0.7, mix(mar, dark, 0.5));
      for (let k = 0; k < 17; k++) {
        const x = 4 + hash(k, 5, 181) * 100,
          y = 143 + hash(k, 6, 181) * 34;
        poly(
          [
            [x, y],
            [x + 2, y - 2],
            [x + 5, y],
            [x + 3, y + 2],
          ],
          mix(body, hi, 0.12 + hash(k, 7, 181) * 0.23),
        );
      }
      // Olive & cypress trees clinging to the rocky slope
      tree(12, 166, 15);
      pine(88, 168, 20);
      pine(98, 174, 22);
      tree(24, 179, 14);
      break;
    }

    case 'berlin': {
      // Brandenburg Gate (6 paired Doric columns, 5 passageways, entablature & Quadriga chariot!)
      const gate = mix('#d4c7b4', body, 0.38),
        gSh = mix(gate, dark, 0.45);
      r(16, 120, 76, 4, gate);
      r(15, 119, 78, 1.3, hi);
      r(17, 124, 74, 2, gSh);
      // 6 paired Doric columns forming 5 grand passageways
      for (let j = 0; j < 6; j++) {
        const cx = 20 + j * 12.8;
        r(cx, 125, 4.2, 28, gate);
        r(cx, 125, 1.1, 28, hi);
        r(cx + 3.2, 125, 1, 28, gSh);
        r(cx - 0.6, 124, 5.4, 1.4, hi);
        r(cx - 0.6, 151.5, 5.4, 1.6, gSh);
      }
      // Attic pedestal + bronze Quadriga (chariot + 4 horses + Victoria with staff!)
      r(40, 113, 28, 6.5, gate);
      r(39, 112.5, 30, 1, hi);
      const bronze = mix('#4e7a6d', green, 0.4);
      for (const hx of [43, 48, 57, 62]) {
        poly(
          [
            [hx, 111],
            [hx - 0.5, 107],
            [hx + 0.5, 104],
            [hx + 2.2, 103],
            [hx + 3, 105],
            [hx + 2.1, 107],
            [hx + 3.4, 110],
            [hx + 2, 112],
          ],
          bronze,
        );
        r(hx + 0.2, 104, 1.7, 1.2, leaf);
        line(hx + 0.4, 109, hx, 112, bronze, 0.65);
        line(hx + 2.2, 109, hx + 3, 112, bronze, 0.65);
      }
      r(51.5, 107, 5, 5.5, bronze);
      r(53, 101, 2, 5, leaf);
      poly(
        [
          [53, 103],
          [49, 100],
          [50, 104],
          [53, 106],
        ],
        bronze,
      );
      poly(
        [
          [55, 103],
          [59, 100],
          [58, 104],
          [55, 106],
        ],
        bronze,
      );
      line(54, 97, 54, 102, leaf, 0.7);
      r(53, 96, 2.2, 1.3, leaf);
      tree(6, 156, 17);
      tree(102, 156, 17);
      break;
    }

    case 'prague': {
      // Prague Castle & St. Vitus Cathedral gothic spires on Hradčany hill
      poly(
        [
          [32, 148],
          [44, 126],
          [96, 122],
          [108, 136],
          [108, 153],
          [32, 153],
        ],
        mix(green, dark, 0.35),
      );
      building(40, 116, 67, 15, mix(body, '#cfc2b6', 0.35), 'flat');
      poly(
        [
          [39, 116],
          [44, 111],
          [103, 111],
          [108, 116],
        ],
        mix('#a35b45', body, 0.3),
      );
      line(44, 111, 103, 111, mix('#d18b64', hi, 0.5), 0.7);
      r(39, 116, 69, 0.7, mix(body, hi, 0.3));
      // Twin St. Vitus Cathedral gothic spires
      for (const sx of [58, 74]) {
        r(sx, 96, 6, 26, body);
        r(sx, 96, 1.2, 26, hi);
        arch(sx + 1.5, 102, 3, 7, dark, hi, lamps > 0.35);
        poly(
          [
            [sx - 1.5, 96],
            [sx + 3, 80],
            [sx + 7.5, 96],
          ],
          dark,
        );
        line(sx - 1.5, 96, sx + 3, 80, hi, 0.7);
      }
      // Old Town gabled rooftops on left
      for (let x = 0; x < 38; x += 13)
        building(
          x,
          128 - (x % 4) * 2,
          12,
          25 + (x % 4) * 2,
          mix(body, '#c48870', 0.32),
          'gable',
        );
      // Charles Bridge (Karlův most) spanning the Vltava with Baroque parapet statues
      r(0, 150, 108, 3.5, body);
      r(0, 150, 108, 0.9, hi);
      for (let ax = 4; ax < 108; ax += 18) {
        r(ax - 2, 153, 4, 16, body);
        r(ax - 2, 153, 1, 16, hi);
        arch(ax + 2, 153, 14, 10, ink, hi, false);
        // Baroque statue silhouette on each pier
        r(ax - 1, 145, 2.2, 5, dark);
        r(ax - 0.5, 143.5, 1.2, 1.6, hi);
      }
      lamp(13, 150, 7, false);
      lamp(49, 150, 7, false);
      lamp(85, 150, 7, false);
      break;
    }

    case 'istanbul': {
      // Hagia Sophia (massive central dome on windowed drum, cascading half-domes, 4 Ottoman pencil minarets)
      const hag = mix('#d49e82', body, 0.42),
        hagSh = mix(hag, dark, 0.45);
      r(24, 127, 60, 26, hag);
      r(70, 127, 14, 26, hagSh);
      // Buttresses & arched windows
      for (let ax = 28; ax <= 76; ax += 10)
        arch(ax, 134, 5, 10, dark, hi, lamps > 0.35);
      // Cascading half-domes
      dome(23, 118, 19, 11, mix(hag, dark, 0.18));
      dome(66, 118, 19, 11, mix(hag, dark, 0.18));
      // Windowed central drum + massive dome + golden crescent finial
      r(37, 114, 34, 9, hag);
      for (let wx = 39; wx < 69; wx += 4) r(wx, 116, 1.8, 4, dark);
      dome(36, 96, 36, 19, mix(hag, '#8e8c9c', 0.28));
      line(54, 88, 54, 96, gold, 0.8);
      r(53, 87, 2.2, 1.5, gold);
      // 4 slender Ottoman pencil minarets with balconies (serefe)
      for (const [mx, mh] of [
        [17, 50],
        [31, 58],
        [77, 58],
        [91, 50],
      ]) {
        const my = 153 - mh;
        r(mx, my, 3.2, mh, hi);
        r(mx + 2, my, 1.2, mh, hagSh);
        r(mx - 1, my + 10, 5.2, 1.6, hag);
        r(mx - 1, my + 24, 5.2, 1.6, hag);
        poly(
          [
            [mx - 0.5, my],
            [mx + 1.6, my - 11],
            [mx + 3.7, my],
          ],
          dark,
        );
        line(mx + 1.6, my - 14, mx + 1.6, my - 11, gold, 0.65);
      }
      for (const [x, h] of [
        [3, 11],
        [10, 15],
        [95, 12],
        [103, 16],
      ])
        tree(x, 154, h);
      r(0, 152, 108, 1.1, mix(body, hi, 0.35));
      lights.push({ x: 54, power: 0.9 });
      break;
    }

    case 'tokyo': {
      // Tokyo Tower (iconic red-and-white A-frame lattice steel structure)
      const tRed = mix('#d94b43', body, 0.25),
        tWht = mix('#f0ece6', hi, 0.25);
      const profile = (y) => 1.3 + Math.pow((y - 75) / 78, 1.95) * 20;
      for (let y = 75; y < 153; y++) {
        const q = (y - 75) / 78,
          w = profile(y),
          left = 54 - w,
          right = 54 + w,
          band = Math.floor((y - 75) / 12) % 2 === 0 ? tRed : tWht,
          side = mix(band, dark, 0.42),
          rail = 1 + q * 1.8;
        r(left, y, rail, 1, band);
        r(right - rail, y, rail, 1, side);
        if (y < 137 && y % 5 === 0) {
          const end = Math.min(137, y + 5),
            w2 = profile(end);
          line(left + rail, y, 54 + w2 - rail, end, band, 0.65);
          line(right - rail, y, 54 - w2 + rail, end, side, 0.65);
          r(left, y, w * 2, 0.65, side);
        }
        if (y >= 137) {
          r(left + rail, y, 1.5, 1, side);
          r(right - rail - 1.5, y, 1.5, 1, band);
        }
      }
      // Main Deck & Top Deck + orange dusk illumination
      r(43, 115, 22, 4.5, tWht);
      r(43, 116.5, 22, 2, lamps > 0.25 ? gold : dark);
      r(49.5, 91, 9, 3.5, tWht);
      r(49.5, 92, 9, 1.4, lamps > 0.25 ? gold : dark);
      line(54, 65, 54, 75, tWht, 0.85);
      r(53.4, 64, 1.4, 1.4, '#ff6060');
      // Blooming Sakura (cherry blossom) trees framing the Tokyo avenue
      const sakura = mix('#eba3b8', sky[4], 0.25);
      tree(10, 161, 19, sakura);
      tree(22, 157, 14, sakura);
      tree(86, 157, 14, sakura);
      tree(98, 161, 19, sakura);
      break;
    }

    case 'beijing': {
      // Temple of Heaven (Qiniandian — 3-tier white marble circular altar + triple cobalt-blue conical roofs)
      const mar = mix('#ece6dd', hi, 0.3),
        cobalt = mix('#345da8', dark, shade * 0.45),
        redW = mix('#a6423d', dark, shade * 0.42);
      // Three-tiered circular marble terrace with balustrades
      for (let t = 0; t < 3; t++) {
        const w = 66 - t * 10,
          y = 149 - t * 4.5;
        r(54 - w / 2, y, w, 4.5, mar);
        r(54 - w / 2, y, w, 0.9, hi);
        r(54 + w * 0.18, y, w * 0.32, 4.5, mix(mar, dark, 0.35));
        for (let bx = 54 - w / 2 + 2; bx < 54 + w / 2 - 2; bx += 4)
          r(bx, y + 1, 1, 2.5, dark);
      }
      // Central staircase (Danbi)
      r(49, 137, 10, 16, hi);
      for (let sy = 139; sy < 153; sy += 2.2) r(50, sy, 8, 0.6, dark);
      // Triple cobalt-blue conical glazed roofs
      for (let j = 0; j < 3; j++) {
        const w = 48 - j * 11,
          y = 136 - j * 11.5;
        r(54 - w * 0.34, y - 5, w * 0.68, 7.5, redW);
        r(54 - w * 0.34, y - 4, w * 0.68, 1.3, mix('#438d8b', hi, 0.25));
        for (let x = 54 - w * 0.3; x < 54 + w * 0.3; x += 3) {
          r(x, y - 2, 0.65, 4, hi);
          if (j === 0)
            r(x + 0.65, y - 1, 1.2, 3, lamps > 0.3 ? windowCol : dark);
        }
        for (let yy = 0; yy <= 8; yy++) {
          const q = yy / 8,
            ww = w * (0.24 + 0.76 * q * q),
            x = 54 - ww / 2;
          r(x, y - 13 + yy, ww, 1, cobalt);
          r(x, y - 13 + yy, ww * 0.32, 1, mix(cobalt, hi, 0.31));
          r(x + ww * 0.73, y - 13 + yy, ww * 0.27, 1, mix(cobalt, dark, 0.3));
        }
        for (let k = -4; k <= 4; k++)
          line(
            54 + k * w * 0.025,
            y - 13,
            54 + k * w * 0.11,
            y - 5,
            mix(cobalt, dark, 0.2),
            0.55,
          );
        r(54 - w / 2, y - 5, w, 1, mix(cobalt, hi, 0.3));
        r(54 - w * 0.47, y - 4, w * 0.94, 0.65, dark);
      }
      // Golden finial
      r(52.5, 95, 3, 6, gold);
      r(53.3, 91, 1.4, 4, '#fff3be');
      tree(8, 157, 16);
      tree(100, 157, 16);
      break;
    }

    case 'hk': {
      // Victoria Harbour skyline: Bank of China Tower (iconic triangular X-truss!) + IFC Two
      building(8, 113, 15, 40, body, 'flat');
      tower(28, 99, 16, 54);
      // Bank of China Tower (faceted triangular glass prisms + bright X-bracing)
      const boc = mix('#6e8fb5', body, 0.35);
      poly(
        [
          [52, 153],
          [52, 89],
          [61, 80],
          [70, 94],
          [70, 153],
        ],
        boc,
      );
      poly(
        [
          [61, 80],
          [70, 94],
          [70, 153],
          [61, 153],
        ],
        mix(boc, dark, 0.45),
      );
      for (let y = 92; y < 148; y += 12) {
        line(52, y, 70, y + 12, hi, 0.75);
        line(70, y, 52, y + 12, hi, 0.75);
        r(52, y, 18, 0.6, hi);
      }
      line(58, 68, 58, 84, hi, 0.75);
      line(64, 68, 64, 84, hi, 0.75);
      // IFC Two
      building(78, 86, 16, 67, mix(body, '#88a4c2', 0.25), 'step');
      poly(
        [
          [78, 87],
          [80, 83],
          [83, 81],
          [89, 81],
          [92, 83],
          [94, 87],
        ],
        mix(body, hi, 0.38),
      );
      r(82, 82, 8, 0.7, hi);
      // Traditional red-sailed Hong Kong junk boat on Victoria Harbour!
      moving(-36, 'boat', () => {
        const jx = 24,
          jy = 172;
        poly(
          [
            [jx, jy],
            [jx + 18, jy],
            [jx + 15, jy + 3.5],
            [jx + 3, jy + 3.5],
          ],
          ink,
        );
        poly(
          [
            [jx + 4, jy - 1],
            [jx + 5, jy - 14],
            [jx + 15, jy - 12],
            [jx + 14, jy - 1],
          ],
          mix('#b53d44', dark, 0.2),
        );
        for (let ry = jy - 12; ry < jy - 1; ry += 3)
          line(jx + 4.5, ry, jx + 14.5, ry + 1, dark, 0.55);
      });
      lights.push({ x: 61, power: 1 });
      lights.push({ x: 86, power: 0.9 });
      break;
    }

    case 'singapore': {
      // Marina Bay Sands (3 iconic twin-leg sloping towers + cantilevered SkyPark boat deck!)
      const mbs = mix('#89a8ba', body, 0.38);
      for (const tx of [24, 45, 66]) {
        poly(
          [
            [tx, 153],
            [tx + 3, 103],
            [tx + 15, 103],
            [tx + 14, 153],
          ],
          mbs,
        );
        poly(
          [
            [tx + 9, 103],
            [tx + 15, 103],
            [tx + 14, 153],
            [tx + 9, 153],
          ],
          mix(mbs, dark, 0.42),
        );
        for (let y = 108; y < 150; y += 4.5) {
          r(tx + 3.5, y, 5, 0.7, lamps > 0.3 ? windowCol : dark);
          r(tx + 9.5, y, 3.5, 0.7, dark);
        }
      }
      // Cantilevered SkyPark boat-shaped deck with infinity pool glow & tiny palm silhouettes
      poly(
        [
          [16, 102],
          [20, 99],
          [26, 97],
          [84, 97],
          [92, 98],
          [96, 100],
          [94, 103],
          [88, 106],
          [24, 106],
          [19, 105],
        ],
        hi,
      );
      r(22, 105.5, 66, 1.6, dark);
      if (lamps > 0.25) r(24, 99, 62, 1.6, mix('#6ae8ff', gold, 0.35));
      for (const px0 of [28, 44, 62, 78]) r(px0, 94.5, 1.5, 2.5, green);
      // Glowing futuristic Supertrees (Gardens by the Bay) on both flanks
      const neonPurp = mix('#c86ef2', sky[4], 0.35);
      for (const sx of [9, 99]) {
        line(sx, 154, sx, 126, dark, 2);
        for (let k = -4; k <= 4; k++) {
          const dx = k * 2;
          line(
            sx,
            136,
            sx + dx,
            125 + Math.abs(k) * 0.3,
            mix(green, neonPurp, 0.55),
            0.65,
          );
        }
        for (let k = -7; k < 7; k += 2)
          r(sx + k, 124 + k * k * 0.035, 1.7, 0.65, mix(neonPurp, leaf, 0.36));
        line(sx - 8, 125, sx + 8, 125, lamps > 0.25 ? neonPurp : leaf, 0.9);
        if (lamps > 0.25) glowPool(sx, 126, 5, 3, neonPurp, 0.45);
      }
      lights.push({ x: 54, power: 1 });
      break;
    }

    case 'dubai': {
      // Downtown Dubai sleek flanking skyscrapers
      building(6, 118, 13, 35, mix(body, '#7e95b5', 0.35), 'step');
      building(21, 126, 11, 27, mix(body, '#98a6bd', 0.3), 'flat');
      building(77, 122, 12, 31, mix(body, '#7e95b5', 0.35), 'step');
      building(91, 115, 14, 38, mix(body, '#98a6bd', 0.3), 'flat');
      // BURJ KHALIFA — Authentic ultra-slender, Y-shaped asymmetric bundled-tube setbacks!
      const cx = 54;
      const glass = mix('#9ebbd4', body, 0.32),
        glassHi = mix('#e4f0ff', hi, 0.35),
        glassDk = mix('#35446b', dark, 0.45);
      // Podium base
      r(cx - 15, 148, 30, 5, glassDk);
      r(cx - 15, 148, 18, 5, glass);
      r(cx - 15, 148, 30, 0.8, glassHi);
      // Asymmetric staggered bundled-tube tiers (left wing, right wing, center core stepping up)
      const tiers = [
        // [xOffset, width, topY, botY]
        [-11.5, 23, 137, 148],
        [-9.5, 19, 126, 138],
        [-8.5, 16, 115, 127],
        [-6.5, 14, 105, 116],
        [-6.0, 11.5, 95, 106],
        [-4.2, 9.2, 86, 96],
        [-3.6, 7.0, 77, 87],
        [-2.2, 4.8, 69, 78],
        [-1.4, 2.8, 61, 70],
      ];
      for (let t = 0; t < tiers.length; t++) {
        const [ox, tw, ty, by] = tiers[t],
          x0 = cx + ox;
        // Main glass curtain wall
        r(x0, ty, tw, by - ty, glass);
        // Shaded right facet of the Y-wing
        r(x0 + tw * 0.56, ty, tw * 0.44, by - ty, glassDk);
        // Crisp left specular rim highlight
        r(x0, ty, 0.9, by - ty, glassHi);
        // Top setback terrace bevel
        r(x0, ty, tw, 0.8, glassHi);
        // Fine vertical metallic mullions & horizontal mechanical-floor bands
        for (let vx = x0 + 2; vx < x0 + tw - 1; vx += 2.4)
          r(
            vx,
            ty + 1,
            0.5,
            by - ty - 1,
            vx < x0 + tw * 0.56
              ? mix(glass, glassHi, 0.3)
              : mix(glassDk, ink, 0.35),
          );
        r(x0, ty + Math.floor((by - ty) * 0.55), tw, 0.65, ink);
        // Sparkling dusk LED facade accents
        if (lamps > 0.3) {
          r(x0 + tw * 0.22, ty + 2, 0.8, 0.8, '#fff4cc');
          r(x0 + tw * 0.45, ty + 5, 0.8, 0.8, gold);
        }
      }
      // Telescopic needle spire & aviation beacon
      line(cx, 53, cx, 61, glassHi, 0.85);
      r(cx - 0.5, 52, 1.2, 1.2, '#ff5a6e');
      if (lamps > 0.3) glowPool(cx, 52.5, 3, 3, '#ff7a8a', 0.45);
      // Dubai Fountain reflecting basin & illuminated water jets at Burj Khalifa base
      poly(
        [
          [cx - 21, 151],
          [cx + 21, 151],
          [cx + 27, 157],
          [cx - 27, 157],
        ],
        mix(water, '#5fc9e8', 0.38),
      );
      r(cx - 20, 151, 40, 0.65, hi);
      for (const [fx, fh] of [
        [cx - 12, 5],
        [cx - 6, 7.5],
        [cx, 9],
        [cx + 6, 7.5],
        [cx + 12, 5],
      ]) {
        line(fx, 152, fx, 152 - fh, lamps > 0.25 ? '#ffeec4' : hi, 0.65);
        r(fx - 0.6, 152 - fh, 1.2, 1, '#ffffff');
      }
      // Palm-lined Downtown Dubai boulevard in foreground
      palm(8, 164, 20);
      palm(100, 164, 20);
      break;
    }

    case 'giza': {
      // Three Great Pyramids (Khufu with limestone cap, Khafre, Menkaure) with crisp sunlit/shaded faces
      const pyrLit = mix('#e3be88', hi, 0.35),
        pyrSh = mix('#876355', dark, 0.48);
      const pyrs = [
        [2, 153, 51, 49, false],
        [40, 154, 48, 46, true],
        [79, 157, 28, 25, false],
      ];
      for (const [x, y, w, h, cap] of pyrs) {
        const apexX = x + w * 0.46,
          apexY = y - h;
        poly(
          [
            [x, y],
            [apexX, apexY],
            [x + w * 0.52, y],
          ],
          pyrLit,
        );
        poly(
          [
            [apexX, apexY],
            [x + w, y],
            [x + w * 0.52, y],
          ],
          pyrSh,
        );
        // Stepped limestone masonry courses
        for (let k = 4; k < h; k += 4.5) {
          const q = k / h,
            xl = apexX - (apexX - x) * q,
            xr = apexX + (x + w - apexX) * q;
          line(
            xl,
            apexY + k,
            apexX + (x + w * 0.52 - apexX) * q,
            apexY + k,
            mix(pyrLit, pyrSh, 0.3),
            0.55,
          );
          line(
            apexX + (x + w * 0.52 - apexX) * q,
            apexY + k,
            xr,
            apexY + k,
            mix(pyrSh, ink, 0.25),
            0.55,
          );
        }
        if (cap) {
          poly(
            [
              [apexX - w * 0.12, apexY + h * 0.26],
              [apexX, apexY],
              [apexX + w * 0.13, apexY + h * 0.26],
            ],
            mix('#f5e4c8', hi, 0.3),
          );
          poly(
            [
              [apexX, apexY],
              [apexX + w * 0.13, apexY + h * 0.26],
              [apexX + w * 0.015, apexY + h * 0.26],
            ],
            mix('#b79b84', pyrSh, 0.35),
          );
        }
      }
      // Sculpted Great Sphinx (recumbent lion body, outstretched paws, Nemes headdress)
      const sx = 14,
        sy = 164;
      poly(
        [
          [sx, sy],
          [sx + 3, sy - 6],
          [sx + 21, sy - 6],
          [sx + 26, sy - 1],
          [sx + 32, sy - 1],
          [sx + 33, sy + 2],
          [sx, sy + 2],
        ],
        pyrLit,
      );
      poly(
        [
          [sx + 12, sy - 6],
          [sx + 21, sy - 6],
          [sx + 26, sy - 1],
          [sx + 32, sy - 1],
          [sx + 33, sy + 2],
          [sx + 14, sy + 2],
        ],
        pyrSh,
      );
      // Head & iconic Nemes headdress
      poly(
        [
          [sx + 21, sy - 13],
          [sx + 27, sy - 13],
          [sx + 29, sy - 6],
          [sx + 19, sy - 6],
        ],
        pyrLit,
      );
      r(sx + 22, sy - 12, 3.5, 4, mix(pyrLit, hi, 0.3));
      r(sx + 26, sy - 12, 2.5, 5, pyrSh);
      r(sx + 27, sy - 1, 6, 2.2, pyrLit); // outstretched paws
      // Sweeping wind-rippled Sahara sand dunes filling y=166..192
      poly(
        [
          [0, 168],
          [28, 164],
          [62, 170],
          [90, 165],
          [108, 169],
          [108, 192],
          [0, 192],
        ],
        mix('#d6a874', body, 0.32),
      );
      poly(
        [
          [28, 164],
          [62, 170],
          [42, 182],
          [0, 178],
          [0, 168],
        ],
        mix('#9c7258', dark, 0.35),
      );
      poly(
        [
          [0, 179],
          [38, 174],
          [76, 181],
          [108, 176],
          [108, 192],
          [0, 192],
        ],
        mix('#c79868', body, 0.35),
      );
      poly(
        [
          [38, 174],
          [76, 181],
          [60, 192],
          [20, 192],
        ],
        mix('#8a624f', dark, 0.42),
      );
      line(0, 168, 28, 164, hi, 0.75);
      line(28, 164, 62, 170, hi, 0.65);
      line(0, 179, 38, 174, hi, 0.8);
      line(38, 174, 76, 181, hi, 0.65);
      break;
    }

    case 'cape': {
      // Colorful Bo-Kaap & V&A Waterfront harbourfront houses
      const bkCols = ['#d4736c', '#5aa89e', '#e0b863', '#9c78bd', '#6794c4'];
      for (let j = 0; j < 9; j++) {
        const x = j * 12,
          y = 137 - (j % 3) * 4;
        building(x, y, 11, 153 - y, mix(body, bkCols[j % 5], 0.52), 'gable');
      }
      r(0, 152, 108, 2.5, body);
      r(0, 152, 108, 0.9, hi);
      const crane = mix('#7d8b96', body, 0.45);
      line(87, 152, 87, 121, crane, 1.2);
      line(87, 122, 101, 111, crane, 1);
      line(101, 111, 104, 131, crane, 0.65);
      for (let y = 124; y < 150; y += 4)
        line(85, y, 89, y + 3, mix(crane, dark, 0.4), 0.55);
      palm(11, 161, 20);
      palm(97, 161, 18);
      lamp(30, 153, 7, false);
      lamp(78, 153, 7, false);
      break;
    }

    case 'sydney': {
      // Sydney Harbour Bridge (steel arch + twin granite pylons)
      const steel = mix('#8795ac', body, 0.45),
        steelShadow = mix(steel, dark, 0.5);
      r(0, 143, 108, 3, steelShadow);
      r(0, 143, 108, 0.75, hi);
      for (const px0 of [14, 94]) {
        r(px0 - 3, 126, 6, 27, body);
        r(px0 - 3, 126, 1.5, 27, hi);
        r(px0 - 4, 125, 8, 2, body);
      }
      for (let x = 17; x < 92; x++) {
        const y = 141 - 34 * Math.sin((Math.PI * (x - 17)) / 75);
        r(x, y, 1.1, 2.1, steel);
        r(x, y + 4, 1.1, 1.3, steelShadow);
        if (x % 5 === 0) {
          const end = Math.min(91, x + 5),
            ey = 141 - 34 * Math.sin((Math.PI * (end - 17)) / 75);
          line(x, y + 1, end, ey + 4, steelShadow, 0.55);
          r(x, y + 4, 0.7, Math.max(0, 143 - y - 4), steelShadow);
        }
      }
      for (let x = 4; x < 105; x += 7) r(x, 142, 1, 0.8, gold);
      // Sydney Opera House podium + overlapping ribbed ceramic white sails
      const sail = mix('#f2ece4', hi, 0.3),
        sailSh = mix(sail, dark, 0.42);
      r(22, 150, 66, 4, body);
      r(22, 150, 66, 1, hi);
      const shells = [
        [22, 24, 24],
        [39, 29, 26],
        [55, 22, 25],
        [69, 18, 21],
      ];
      for (const [sx, sh, sw] of shells) {
        const peak = sx + sw * 0.53;
        for (let yy = 150 - sh; yy < 150; yy += 0.75) {
          const q = (yy - (150 - sh)) / sh,
            left = peak - sw * 0.53 * Math.pow(q, 0.68),
            right = peak + sw * 0.47 * Math.pow(q, 1.65),
            fold = left + (right - left) * 0.62;
          r(
            left,
            yy,
            Math.max(0.65, fold - left),
            0.75,
            mix(sail, hi, 0.12 + q * 0.17),
          );
          r(fold, yy, Math.max(0.65, right - fold), 0.75, sailSh);
          if (Math.round(yy) % 4 === 0)
            r(
              left + 0.5,
              yy,
              Math.max(0.7, fold - left - 0.5),
              0.55,
              mix(sail, body, 0.28),
            );
        }
        poly(
          [
            [sx + 3, 150],
            [sx + sw * 0.46, 150 - sh * 0.34],
            [sx + sw * 0.61, 150],
          ],
          ink,
        );
        if (lamps > 0.3) r(sx + sw * 0.37, 147, 2.8, 2, windowCol);
        line(
          sx + sw * 0.53,
          150 - sh,
          sx + sw * 0.61,
          147,
          mix(sail, hi, 0.45),
          0.65,
        );
      }
      lights.push({ x: 54, power: 0.9 });
      break;
    }

    case 'bangkok': {
      // Wat Arun (tall central Khmer prang + 4 flanking corner prangs, ornate stepped porcelain tiers)
      const prang = (cx, h, wBase) => {
        for (let y = 153 - h; y < 153; y++) {
          const q = (y - (153 - h)) / h,
            w = 2.1 + Math.pow(q, 1.65) * wBase,
            stone = mix('#d9ccaf', body, 0.43);
          const band = Math.floor(y) % 5 === 0,
            ledge = band && q > 0.3 ? 1.3 : 0;
          r(
            cx - w / 2 - ledge,
            y,
            w + 2 * ledge,
            1,
            band ? mix(stone, hi, 0.36) : stone,
          );
          r(cx + w * 0.12, y, w * 0.38 + ledge, 1, mix(stone, dark, 0.45));
          if (band) {
            for (let x = cx - w * 0.4; x < cx + w * 0.4; x += 2.2)
              r(x, y, 0.65, 0.65, mix('#b39467', stone, 0.4));
          } else if (q > 0.4 && Math.floor(y) % 3 === 0)
            r(cx - 0.5, y, 1, 1, mix(stone, dark, 0.42));
        }
        line(cx, 146 - h, cx, 153 - h, gold, 0.8);
        r(cx - 0.6, 145 - h, 1.2, 1.2, '#fff3be');
      };
      prang(26, 30, 16);
      prang(82, 30, 16);
      prang(39, 36, 18);
      prang(69, 36, 18);
      prang(54, 54, 24);
      // Chao Phraya riverfront terrace & warm golden temple lights
      r(16, 151, 76, 3, hi);
      r(14, 153, 80, 2, dark);
      lamp(20, 152, 7, false);
      lamp(88, 152, 7, false);
      lights.push({ x: 54, power: 1 });
      break;
    }

    case 'kyoto': {
      // Traditional Higashiyama wooden machiya townhouses framing the stone lane
      const wood = mix('#5e433d', dark, 0.35);
      building(-2, 131, 26, 23, wood, 'gable');
      building(84, 131, 26, 23, wood, 'gable');
      for (const side of [-1, 1]) {
        const x = side < 0 ? 0 : 88;
        poly(
          [
            [x, 153],
            [x + 20, 153],
            [x + 20, 175],
            [x, 184],
          ],
          wood,
        );
        poly(
          [
            [x - 2, 152],
            [x + 10, 145],
            [x + 22, 151],
            [x + 21, 155],
            [x - 1, 155],
          ],
          mix(wood, dark, 0.4),
        );
        for (let xx = x + 1; xx < x + 19; xx += 2.5)
          r(xx, 157, 0.7, 16, mix(wood, hi, 0.35));
        r(x, 171, 20, 1.1, dark);
      }
      // Warm glowing red-paper lanterns under machiya eaves
      for (const [lx, ly] of [
        [12, 143],
        [20, 143],
        [88, 143],
        [96, 143],
      ]) {
        r(lx, ly, 2, 3, lamps > 0.25 ? '#ff785a' : body);
        if (lamps > 0.25) r(lx + 0.4, ly + 0.6, 1.2, 1.6, '#ffe8a3');
      }
      // Iconic 5-story Yasaka Pagoda (Hokan-ji)
      pagoda(54, 149, 40, 52, 5);
      r(37, 149, 34, 5, wood);
      r(37, 149, 34, 0.9, hi);
      // Autumn crimson maple & cherry foliage framing the lane
      const maple = mix('#c95b53', body, 0.25);
      tree(7, 161, 20, maple);
      tree(101, 161, 20, maple);
      break;
    }
  }

  // Site-specific foreground detailing, anchored to the landmark layer.
  // Low-profile props preserve the brick area, with no generic overlay on every city.
  switch (loc.id) {
    case 'havana':
      for (let j = 0; j < 5; j++) {
        let x = 48 + j * 9;
        r(x, 162, 5, 0.65, mix(body, hi, 0.22));
      }
      break;
    case 'ny':
      boat(55, 176, 16);
      break;
    case 'sf':
      grove(7, 169, 21, 14, green, 2);
      grove(15, 161, 15, 10, green, 3);
      boat(63, 180, 12, 'sail');
      break;
    case 'rio':
      for (let j = 0; j < 7; j++)
        grove(54 + j * 7, 150 - (j % 3) * 5, 10, 8, green, 11 + j);
      boat(37, 180, 11, 'sail');
      break;
    case 'mexico':
      for (let j = 0; j < 4; j++) {
        r(25 + j * 19, 154, 5, 1.1, hi);
        r(26 + j * 19, 155, 3, 2, dark);
      }
      break;
    case 'ba':
      for (const [x, y, col] of [
        [29, 177, '#b66866'],
        [72, 166, '#6293a8'],
      ]) {
        poly(
          [
            [x, y],
            [x + 2, y - 3],
            [x + 6, y - 3],
            [x + 8, y],
            [x + 8, y + 2],
            [x, y + 2],
          ],
          mix(col, dark, 0.33),
        );
        r(x + 1, y - 1, 6, 1, mix(col, hi, 0.4));
        r(x + 0.5, y + 1, 1.5, 1, gold);
        r(x + 6, y + 1, 1.5, 1, gold);
      }
      break;
    case 'toronto':
      boat(22, 177, 17);
      break;
    case 'chicago':
      r(31, 161, 46, 1.2, mix(body, sky[4], 0.28));
      break;
    case 'seattle':
      boat(72, 179, 20);
      for (let j = 0; j < 4; j++) pine(4 + j * 5, 167 - j, 11 + j);
      break;
    case 'machu':
      for (let j = 0; j < 6; j++) {
        const y = 145 + j * 8;
        for (let x = 0; x < 108; x += 7) {
          if (hash(x, j, 72) > 0.45) {
            r(
              x,
              y + (hash(x, j, 73) - 0.5) * 4,
              3,
              0.65,
              mix(green, leaf, 0.38),
            );
            r(x + 1, y + 2, 2, 0.65, mix(green, dark, 0.28));
          }
        }
      }
      break;
    case 'paris':
      boat(67, 178, 18);
      break;
    case 'london':
      boat(31, 176, 19);
      break;
    case 'rome':
      for (let j = 0; j < 7; j++) {
        const x = 14 + j * 13;
        stonework(x, 155, 7, 3, body, 4 + j);
      }
      break;
    case 'barcelona':
      for (let j = 0; j < 4; j++) {
        const x = 37 + j * 10;
        r(x, 155, 5, 1.5, mix(hi, body, 0.3));
        r(x + 1, 156.5, 3, 1.2, dark);
      }
      break;
    case 'amsterdam':
      boat(19, 179, 17);
      boat(77, 166, 12);
      break;
    case 'venice':
      for (let j = 0; j < 5; j++) {
        let x = 39 + j * 7;
        r(x, 159 + j * 0.5, 4, 0.65, mix(water, hi, 0.27));
      }
      break;
    case 'athens':
      for (let j = 0; j < 9; j++) {
        let x = 4 + j * 12,
          y = 159 + (j % 3) * 9;
        grove(x, y, 8, 5, green, 50 + j);
      }
      break;
    case 'berlin':
      for (let j = 0; j < 5; j++) {
        let x = 22 + j * 16;
        r(x, 154, 4, 1, hi);
        r(x + 1, 155, 2, 2, dark);
      }
      break;
    case 'prague':
      boat(57, 177, 13);
      break;
    case 'istanbul':
      boat(26, 178, 19);
      break;
    case 'tokyo':
      for (const [x, y] of [
        [12, 172],
        [95, 177],
      ]) {
        for (let j = 0; j < 7; j++)
          r(
            x + (hash(j, x, 91) - 0.5) * 10,
            y + j * 0.75,
            1,
            0.65,
            mix('#d88faf', body, 0.28),
          );
      }
      break;
    case 'beijing':
      r(46, 157, 16, 1.3, hi);
      r(44, 159, 20, 1.3, mix(body, hi, 0.4));
      break;
    case 'hk':
      boat(78, 181, 17);
      break;
    case 'singapore':
      boat(31, 179, 14);
      break;
    case 'dubai':
      r(37, 154, 34, 0.8, mix('#70a8c8', water, 0.3));
      break;
    case 'giza':
      for (let j = 0; j < 11; j++) {
        const y = 168 + j * 2.2,
          x = hash(j, 2, 64) * 91;
        line(
          x,
          y,
          x + 9 + hash(j, 2, 65) * 10,
          y + 0.4,
          mix(body, hi, 0.26),
          0.55,
        );
      }
      break;
    case 'cape':
      boat(63, 179, 14, 'sail');
      break;
    case 'sydney':
      boat(11, 176, 13, 'sail');
      break;
    case 'bangkok':
      boat(69, 176, 20);
      break;
    case 'kyoto':
      for (let j = 0; j < 7; j++) {
        const x = 11 + j * 13,
          y = 169 + (j % 3) * 6;
        r(x, y, 1.2, 0.75, mix('#d88770', body, 0.32));
      }
      break;
  }
  // Water light reflections & animated shimmer on layer -36
  const foreground = c;
  if (shore && loc.id !== 'havana') {
    c = mid;
    const reflectionRandom = rng(7831 + i * 1297);
    const midImage = mid.getImageData(0, 0, W, H).data,
      frontImage = foreground.getImageData(0, 0, W, H).data;
    const rgb = (d, k) =>
      '#' +
      [d[k], d[k + 1], d[k + 2]]
        .map((v) => v.toString(16).padStart(2, '0'))
        .join('');
    // Compressed mirrored skyline, broken by deterministic horizontal wave clusters.
    for (let y = 207; y < H; y++) {
      const q = (y - 207) / 49,
        srcY = Math.round(203 - (y - 207) * 1.44);
      for (let x = 0; x < W;) {
        const span = 1 + Math.floor(1 + reflectionRandom() * (2 + q * 7)),
          drift = Math.round(Math.sin(y * 0.47 + x * 0.07) * (1 + q * 4)),
          sx = Math.max(0, Math.min(W - 1, x + drift)),
          k = (srcY * W + sx) * 4;
        const source = frontImage[k + 3] > 128 ? frontImage : midImage;
        const a = reflectionRandom();
        if (source[k + 3] > 128 && a < 0.66) {
          const col = rgb(source, k);
          const bright = source[k] > source[k + 2] * 1.2 && source[k] > 140;
          const f = bright ? 0.42 + lamps * 0.32 : 0.28;
          const tone = mix(water, col, f * (1 - q * 0.54));
          const target = layers.find(l => l.z === -36);
          (target.waterMotion ??= []).push({ x, y, w: span, h: 1, right: W,
            kind: bright ? 'light' : 'reflection', color: tone,
            phase: hash(x, y, 98) * Math.PI * 2 });
        }
        x += span + 1 + Math.floor(reflectionRandom() * 3);
      }
    }
    for (const a of lights) {
      for (let j = 0; j < 12; j++) {
        const y = 155 + j * 2.8 + (reflectionRandom() - 0.5) * 2,
          x = a.x + (reflectionRandom() - 0.5) * (1 + j * 0.75),
          w = (0.7 + reflectionRandom() * 2.4) * (1 + j * 0.11),
          phase = reflectionRandom() * 6.283,
          intensity = a.power * lamps * (1 - j * 0.043);
        if (intensity < 0.12) continue;
        const col = mix(
          water,
          '#ffbd80',
          Math.min(0.88, 0.15 + intensity * 0.76),
        );
        waterSegment(x, y, w, 0.65, col, 'light');
      }
    }

    c = foreground;
    if (loc.id !== 'havana') {
      for (let k = 0; k < 18; k++) {
        const x = random() * 108,
          y = 185 + random() * 6;
        waterSegment(x, y, 2 + random() * 4, 0.65, mix(water, hi, 0.32));
      }
    }
  }

  // Final material pass: clustered shade steps only inside uniform surfaces; preserve outlines and emissive pixels.
  function finishMaterial(layer) {
    const g = layer.canvas.getContext('2d'),
      im = g.getImageData(0, 0, W, H),
      d = im.data,
      src = new Uint8ClampedArray(d),
      z = layer.z;
    for (let y = 79; y < H - 1; y++)
      for (let x = 1; x < W - 1; x++) {
        const k = (y * W + x) * 4;
        if (src[k + 3] !== 255) continue;
        if (z === -36 && shore && y >= 206) continue;
        const rr = src[k],
          gg = src[k + 1],
          bb = src[k + 2],
          lum = (rr * 3 + gg * 6 + bb) / 10;
        if (lum < 30 || lum > 187 || (rr > 170 && rr - bb > 45)) continue;
        let similar = 0;
        for (const n of [k - 4, k + 4, k - W * 4, k + W * 4])
          if (
            src[n + 3] === 255 &&
            Math.abs(src[n] - rr) +
              Math.abs(src[n + 1] - gg) +
              Math.abs(src[n + 2] - bb) <
              13
          )
            similar++;
        if (similar < 3) continue;
        const n =
            noise(x, y, 5, 100 + z) + 0.48 * (noise(x, y, 13, 101 + z) - 0.5),
          a = n < 0.3 ? -12 : n < 0.43 ? -5 : n > 0.72 ? 10 : n > 0.57 ? 4 : 0;
        const grain = (BAYER[y & 3][x & 3] + 0.5) / 16;
        if (a === 0 || grain > 0.8) continue;
        const f = z === -52 ? 0.7 : 1.22;
        d[k] = rr + a * f;
        d[k + 1] = gg + a * f * 0.78;
        d[k + 2] = bb + a * f * 0.54 + (a < 0 ? 2 : 0);
      }
    g.putImageData(im, 0, 0);
  }
  for (const l of layers) if (l.z !== -70) finishMaterial(l);
  // LAYER -6: SUBTLE GAMEPLAY FLOOR GRID & UPPER BRICK READABILITY BAND
  layer(-6);
  c.fillStyle = p.scenery.floor;
  c.globalAlpha = 0.1;
  c.fillRect(0, 0, 144, 256);
  c.globalAlpha = 0.12;
  for (let x = 8; x < 144; x += 16)
    for (let y = 8; y < 256; y += 16) dot(x, y, p.scenery.grid);
  c.globalAlpha = 1;
  for (let y = 16; y < 85; y++) {
    const a = y < 20 ? (y - 16) / 4 : y <= 70 ? 1 : (85 - y) / 15;
    c.globalAlpha = 0.26 * a;
    c.fillStyle = '#10152d';
    c.fillRect(0, y, 144, 1);
  }
  c.globalAlpha = 1;
  for (const l of layers)
    l.ambient?.forEach((a, j) => {
      a.index ??= j;
      a.seed ??= i;
    });
  return layers;
}

export { LOCALITIES, makeLocality };
