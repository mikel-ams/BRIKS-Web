import { t } from '../i18n/t.js';
import { shade } from './layers.js';
// Original 1980s-inspired arcade backdrops. Native 144×256 pixel art; no external assets.
export const BIOMES = [
  [t('s0117'), 'city', 0],
  ['MAINFRAME', 'circuit', 0],
  ['REACTOR OMEGA', 'reactor', 2],
  [t('s0118'), 'fort', 3],
  [t('s0119'), 'orbit', 3],
  ['MAR DE SILICIO', 'dunes', 1],
  [t('s0120'), 'crypt', 4],
  ['MEMORIA CORRUPTA', 'glitch', 4],
  [t('s0121'), 'core', 2],
  [t('s0122'), 'zero', 5],
];
export function chapterArt(p, ch = 0) {
  const [name, kind, index] = BIOMES[((ch % 10) + 10) % 10],
    accent = p.colors[index];
  return {
    name,
    kind,
    accent,
    dim: shade(accent, 0.2),
    mid: shade(accent, 0.32),
    deep: shade(accent, 0.11),
  };
}
const W = 144,
  H = 256;
const mix = (a, b, t) => {
  const A = parseInt(a.slice(1), 16),
    B = parseInt(b.slice(1), 16);
  return (
    '#' +
    [16, 8, 0]
      .map((s) =>
        Math.round(((A >> s) & 255) * (1 - t) + ((B >> s) & 255) * t)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
};
const THEMES = [
  ['#182640', '#385771', '#b76765'],
  ['#112b29', '#347068', '#a78a43'],
  ['#271e33', '#60475b', '#db7650'],
  ['#202b3c', '#627c92', '#d1a669'],
  ['#172340', '#475c92', '#9aaacf'],
  ['#342338', '#89566a', '#e8a36e'],
  ['#25223c', '#62527e', '#9c83b7'],
  ['#182a34', '#3e7180', '#bd6494'],
  ['#30232a', '#805247', '#e89c56'],
  ['#1c2037', '#4b477a', '#a2b8eb'],
];
export function makeArcade(p, chapter = 0) {
  const id = (((Math.floor(chapter) || 0) % 10) + 10) % 10,
    theme = THEMES[id],
    accent = chapterArt(p, id).accent,
    base = mix(theme[0], p.bg, 0.3),
    mid = mix(theme[1], accent, 0.12),
    hi = mix(theme[2], accent, 0.14),
    ink = mix(base, '#080d19', 0.65),
    rim = mix(mid, hi, 0.28),
    layers = [];
  let c;
  let state = 0x1986 + id * 937;
  const rnd = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const layer = (z) => {
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    c = canvas.getContext('2d');
    c.imageSmoothingEnabled = false;
    layers.push({ z, canvas });
  };
  const r = (x, y, w, h, col) => {
    if (w <= 0 || h <= 0) return;
    c.fillStyle = col;
    c.fillRect(
      Math.round(x),
      Math.round(y),
      Math.max(1, Math.round(w)),
      Math.max(1, Math.round(h)),
    );
  };
  const poly = (pts, col) => {
    const min = Math.max(0, Math.floor(Math.min(...pts.map((p) => p[1])))),
      max = Math.min(H, Math.ceil(Math.max(...pts.map((p) => p[1]))));
    for (let y = min; y < max; y++) {
      const xs = [];
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i],
          b = pts[(i + 1) % pts.length];
        if (
          (a[1] <= y + 0.5 && b[1] > y + 0.5) ||
          (b[1] <= y + 0.5 && a[1] > y + 0.5)
        )
          xs.push(a[0] + ((y + 0.5 - a[1]) * (b[0] - a[0])) / (b[1] - a[1]));
      }
      xs.sort((a, b) => a - b);
      for (let j = 0; j + 1 < xs.length; j += 2)
        r(
          Math.ceil(xs[j] - 0.5),
          y,
          Math.ceil(xs[j + 1] - 0.5) - Math.ceil(xs[j] - 0.5),
          1,
          col,
        );
    }
  };
  const line = (x, y, X, Y, col, w = 1) => {
    x = Math.round(x);
    y = Math.round(y);
    X = Math.round(X);
    Y = Math.round(Y);
    let dx = Math.abs(X - x),
      dy = -Math.abs(Y - y),
      sx = x < X ? 1 : -1,
      sy = y < Y ? 1 : -1,
      e = dx + dy;
    for (;;) {
      r(x, y, w, w, col);
      if (x === X && y === Y) break;
      const a = 2 * e;
      if (a >= dy) {
        e += dy;
        x += sx;
      }
      if (a <= dx) {
        e += dx;
        y += sy;
      }
    }
  };
  const disk = (x, y, rx, ry, col) => {
    for (let j = -ry; j <= ry; j++) {
      const w = Math.floor(
        rx * Math.sqrt(Math.max(0, 1 - (j * j) / (ry * ry))),
      );
      r(x - w, y + j, 2 * w + 1, 1, col);
    }
  };
  const panel = (x, y, w, h, col = mid) => {
    r(x, y, w, h, ink);
    r(x + 1, y + 1, w - 2, h - 2, col);
    r(x + 1, y + 1, w - 2, 1, rim);
    r(x + w - 2, y + 2, 1, h - 3, base);
    r(x + 2, y + h - 2, w - 3, 1, ink);
  };
  const windows = (x, y, w, h) => {
    for (let yy = y + 4; yy < y + h - 3; yy += 5)
      for (let xx = x + 3; xx < x + w - 2; xx += 4)
        if (rnd() > 0.35)
          r(xx, yy, 1 + (rnd() > 0.8 ? 1 : 0), 2, mix(mid, hi, rnd() * 0.43));
  };
  const tower = (x, y, w, h) => {
    r(x, y, w, h, base);
    r(x, y, 1, h, mid);
    r(x + w - 2, y, 2, h, ink);
    r(x + 2, y - 3, w - 4, 3, mid);
    windows(x, y, w, h);
  };
  const pipe = (x, y, w, h) => {
    panel(x, y, w, h, mix(mid, base, 0.4));
    r(x + 2, y + 2, 1, h - 4, rim);
    for (let yy = y + 8; yy < y + h; yy += 13) r(x, yy, w, 2, ink);
  };
  const floor = (y = 195) => {
    poly(
      [
        [0, y],
        [144, y],
        [144, 256],
        [0, 256],
      ],
      ink,
    );
    for (let j = 0; j < 8; j++) {
      const yy = y + Math.round(j * j * 0.99);
      if (yy < 256) r(0, yy, 144, 1, mix(mid, base, 0.5));
    }
    for (let x = -150; x <= 300; x += 30)
      line(72 + (x - 72) * 0.12, y, x, 255, mix(mid, base, 0.54));
  };
  // Dark, dithered sky, intentionally low contrast through the entire brick area.
  layer(-70);
  const bayer = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5],
  ];
  const stops = Array.from({ length: 7 }, (_, i) => mix(ink, base, i / 6));
  for (let y = 0; y < H; y++) {
    const v = Math.min(6, y / 30),
      k = Math.floor(v),
      f = v - k;
    for (let x = 0; x < W; x++)
      r(
        x,
        y,
        1,
        1,
        stops[Math.min(6, k + (f > (bayer[y % 4][x % 4] + 0.5) / 16 ? 1 : 0))],
      );
  }
  for (let i = 0; i < 65; i++) {
    const x = Math.floor(rnd() * 144),
      y = Math.floor(rnd() * 149);
    if (id === 4 || id === 9 || id === 0 || id === 5)
      r(x, y, 1, 1, mix(base, mid, 0.25 + rnd() * 0.32));
  }
  layer(-52);
  switch (id) {
    case 0:
      disk(100, 148, 36, 36, mix(base, hi, 0.26));
      for (let y = 119; y < 184; y += 5) r(64, y, 72, 2, base);
      for (let x = -5; x < W;) {
        const w = 8 + Math.floor(rnd() * 14),
          h = 22 + rnd() * 42;
        tower(x, 188 - h, w, h);
        x += w + 2;
      }
      break;
    case 1:
      for (let i = 0; i < 22; i++) {
        const x = 3 + i * 7,
          y = 115 + rnd() * 42;
        line(x, 95, x, y, mix(base, mid, 0.5));
        line(x, y, 72 + (x - 72) * 0.3, y + 36, mix(base, mid, 0.5));
        disk(x, y, 2, 2, rim);
      }
      break;
    case 2:
      for (let x = -4; x < 144; x += 19) pipe(x, 113 + (x % 3) * 8, 11, 92);
      break;
    case 3:
      for (let x = -8; x < 144; x += 24) {
        panel(x, 119 + (x % 3) * 5, 21, 83, base);
        r(x + 4, 130, 13, 4, mid);
      }
      break;
    case 4:
      disk(100, 143, 42, 42, mid);
      disk(96, 138, 38, 36, mix(mid, base, 0.34));
      for (let y = 121; y < 179; y += 7) r(65, y, 70, 2, mix(mid, base, 0.5));
      line(48, 162, 145, 126, rim);
      break;
    case 5:
      disk(72, 137, 30, 30, mix(base, hi, 0.45));
      for (let y = 137; y < 168; y += 4) r(42, y, 61, 2, base);
      poly(
        [
          [0, 170],
          [21, 140],
          [42, 154],
          [68, 180],
          [96, 147],
          [121, 132],
          [144, 160],
          [144, 207],
          [0, 207],
        ],
        mix(mid, base, 0.43),
      );
      break;
    case 6:
      for (let x = 0; x < 144; x += 26) {
        poly(
          [
            [x, 180],
            [x, 133],
            [x + 11, 115],
            [x + 22, 133],
            [x + 22, 180],
          ],
          mix(mid, base, 0.42),
        );
        poly(
          [
            [x + 4, 180],
            [x + 4, 138],
            [x + 11, 125],
            [x + 18, 138],
            [x + 18, 180],
          ],
          ink,
        );
      }
      break;
    case 7:
      for (let j = 0; j < 40; j++) {
        const x = rnd() * 140,
          y = 110 + rnd() * 88;
        r(
          x,
          y,
          2 + rnd() * 16,
          1 + rnd() * 4,
          mix(base, j % 3 ? mid : hi, 0.25),
        );
      }
      break;
    case 8:
      for (let x = 0; x < 144; x += 23) {
        pipe(x, 126, 13, 65);
        r(x + 2, 120, 9, 7, mid);
      }
      break;
    case 9:
      disk(72, 149, 43, 43, mix(mid, base, 0.4));
      disk(72, 149, 31, 31, ink);
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        line(
          72 + Math.cos(a) * 32,
          149 + Math.sin(a) * 32,
          72 + Math.cos(a) * 45,
          149 + Math.sin(a) * 45,
          rim,
          2,
        );
      }
      break;
  }
  layer(-36);
  // Distinct silhouettes, set below the primary playfield brick zone.
  switch (id) {
    case 0:
      for (let x = -5; x < 144;) {
        const w = 14 + Math.floor(rnd() * 15),
          h = 30 + Math.floor(rnd() * 38);
        tower(x, 207 - h, w, h);
        if (x % 2 === 0) {
          r(x + w / 2, 203 - h, 1, 7, hi);
          r(x + w / 2, 203 - h, 2, 1, hi);
        }
        x += w + 3;
      }
      poly(
        [
          [45, 198],
          [98, 198],
          [119, 256],
          [21, 256],
        ],
        ink,
      );
      for (let y = 200; y < 256; y += 12) r(71, y, 2, 5, hi);
      break;
    case 1:
      panel(32, 145, 80, 58, mid);
      panel(41, 153, 62, 42, ink);
      r(48, 160, 48, 28, mix(base, mid, 0.5));
      for (let j = 0; j < 8; j++) {
        const y = 152 + j * 6;
        r(24, y, 8, 2, rim);
        r(112, y, 8, 2, rim);
        line(24, y, 7, y - 11, mid);
        line(120, y, 137, y + 11, mid);
      }
      for (let j = 0; j < 6; j++) {
        r(53 + j * 6, 170, 3, 9, hi);
      }
      break;
    case 2:
      panel(35, 140, 74, 67, mid);
      disk(72, 170, 30, 27, ink);
      disk(72, 170, 25, 22, rim);
      disk(72, 170, 20, 17, mix(base, hi, 0.58));
      disk(72, 170, 10, 9, hi);
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        line(
          72 + Math.cos(a) * 24,
          170 + Math.sin(a) * 22,
          72 + Math.cos(a) * 32,
          170 + Math.sin(a) * 28,
          ink,
          3,
        );
      }
      break;
    case 3:
      panel(18, 144, 108, 65, mid);
      for (let i = 0; i < 4; i++) {
        panel(23 + i * 25, 151, 23, 52, mix(base, mid, 0.7));
        r(27 + i * 25, 155, 14, 2, rim);
        for (let y = 170; y < 199; y += 9) r(29 + i * 25, y, 10, 3, ink);
      }
      panel(4, 131, 14, 78);
      panel(126, 131, 14, 78);
      break;
    case 4:
      poly(
        [
          [14, 184],
          [43, 158],
          [101, 158],
          [130, 184],
          [113, 198],
          [31, 198],
        ],
        mid,
      );
      poly(
        [
          [25, 181],
          [48, 165],
          [96, 165],
          [119, 181],
        ],
        rim,
      );
      panel(49, 166, 46, 15, ink);
      for (let i = 0; i < 7; i++) r(53 + i * 6, 170, 3, 4, mix(mid, hi, 0.65));
      r(46, 198, 52, 4, hi);
      break;
    case 5:
      poly(
        [
          [0, 199],
          [23, 168],
          [48, 178],
          [70, 202],
          [93, 175],
          [121, 159],
          [144, 188],
          [144, 215],
          [0, 215],
        ],
        mid,
      );
      poly(
        [
          [0, 205],
          [25, 180],
          [43, 187],
          [75, 215],
          [0, 230],
        ],
        base,
      );
      poly(
        [
          [144, 187],
          [121, 170],
          [94, 185],
          [77, 218],
          [144, 232],
        ],
        base,
      );
      panel(62, 183, 20, 20, ink);
      r(66, 186, 12, 2, hi);
      break;
    case 6:
      for (const x of [12, 110]) {
        panel(x, 146, 22, 68, mid);
        poly(
          [
            [x + 2, 159],
            [x + 11, 142],
            [x + 20, 159],
            [x + 20, 191],
            [x + 2, 191],
          ],
          ink,
        );
        r(x + 8, 162, 6, 18, hi);
      }
      poly(
        [
          [48, 209],
          [48, 165],
          [72, 137],
          [96, 165],
          [96, 209],
        ],
        mid,
      );
      poly(
        [
          [55, 209],
          [55, 168],
          [72, 148],
          [89, 168],
          [89, 209],
        ],
        ink,
      );
      r(69, 171, 6, 25, rim);
      break;
    case 7:
      for (let i = 0; i < 5; i++) {
        const x = 19 + i * 22,
          y = 146 + (i % 2) * 9;
        panel(x, y, 20, 56, mid);
        for (let j = 0; j < 8; j++)
          r(x + 2, y + 3 + j * 6, 3 + rnd() * 14, 2, j % 3 === 0 ? hi : base);
      }
      for (let i = 0; i < 20; i++) {
        const x = rnd() * 137,
          y = 133 + rnd() * 80;
        r(x, y, 4 + rnd() * 14, 1, mix(base, hi, 0.55));
      }
      break;
    case 8:
      for (const x of [7, 104]) {
        pipe(x, 140, 31, 73);
        for (let j = 0; j < 5; j++) r(x + 5, 150 + j * 9, 19, 2, hi);
      }
      panel(46, 149, 52, 56, mid);
      for (let y = 158; y < 199; y += 7) {
        r(53, y, 38, 4, ink);
        r(56, y + 1, 32, 1, hi);
      }
      break;
    case 9:
      poly(
        [
          [17, 199],
          [29, 153],
          [53, 131],
          [91, 131],
          [115, 153],
          [127, 199],
          [107, 217],
          [37, 217],
        ],
        mid,
      );
      poly(
        [
          [27, 197],
          [39, 159],
          [58, 141],
          [86, 141],
          [105, 159],
          [117, 197],
          [100, 208],
          [44, 208],
        ],
        ink,
      );
      poly(
        [
          [72, 146],
          [92, 173],
          [72, 202],
          [52, 173],
        ],
        rim,
      );
      poly(
        [
          [72, 154],
          [84, 173],
          [72, 194],
          [60, 173],
        ],
        hi,
      );
      break;
  }
  layer(-22);
  floor(id === 0 ? 210 : 211);
  for (const x of [2, 130]) {
    panel(x, 203, 12, 25, mix(base, mid, 0.6));
    r(x + 3, 207, 6, 2, hi);
    r(x + 3, 212, 6, 1, rim);
  }
  // Subtle contrast veil (alpha only). No bars, thick outlines or decorative borders in the playfield.
  layer(-6);
  for (let y = 0; y < 256; y++) {
    const alpha =
      y < 112
        ? 0.4
        : y < 148
          ? (0.4 * (148 - y)) / 36
          : y > 227
            ? (0.18 * (y - 227)) / 29
            : 0;
    if (alpha) {
      c.globalAlpha = alpha;
      r(0, y, W, 1, ink);
    }
  }
  c.globalAlpha = 1;
  return layers;
}
