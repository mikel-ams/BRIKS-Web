// Shared scene selection and pixel-aligned five-plane composition.
import { makeArcade } from './art.js';
import { LOCALITIES, makeLocality, W, H } from './atlas.js';
export const FOV = 25,
  ASPECT = W / H,
  HORIZON_Z = -90;
const TAN_HALF = Math.tan((FOV * Math.PI) / 360);
export const BASE_DIST = (128 / TAN_HALF) * 1.08;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ids = new Map(LOCALITIES.map((loc, i) => [loc.id, i]));
export const CAMPAIGN_ATLAS = Object.freeze([
  'havana',
  'ny',
  'rio',
  'paris',
  'rome',
  'london',
  'tokyo',
  'giza',
  'sydney',
  'machu',
]);
export const EXTRA_ATLAS = Object.freeze(
  LOCALITIES.filter((loc) => !CAMPAIGN_ATLAS.includes(loc.id)).map(
    (loc) => loc.id,
  ),
);
const nonnegative = (n) =>
  Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
export function localityFor(g) {
  const level = g?.level;
  if (level?.timeattack || level?.daily) return (Number(level.seed) >>> 0) % LOCALITIES.length;
  if (level?.marathon) {
    return ids.get(
      EXTRA_ATLAS[(Number(level.seed) >>> 0) % EXTRA_ATLAS.length],
    );
  }
  if (level?.endless) {
    const step = Math.floor(nonnegative(level.n - 1) / 10);
    return ids.get(EXTRA_ATLAS[(step + 10) % EXTRA_ATLAS.length]);
  }
  return ids.get(CAMPAIGN_ATLAS[Math.min(9, nonnegative(level?.ch))]);
}
export function makeSkyline(p, index, date = new Date()) {
  return makeLocality(p, index, date);
}
export const ATLAS_PADDING = 12;
export function layerOffset(z, view) {
  const f = (z + 70) / 64;
  return z === -6
    ? { x: 0, y: 0 }
    : {
        x: Math.round(-Math.sin(view.yaw) * 42 * f) || 0,
        y: Math.round(Math.sin(view.pitch) * 26 * f) || 0,
      };
}
// Native-pixel padding preserves the entire approved image at rest and fills camera edges.
export function paddedLayer(canvas, pad = ATLAS_PADDING) {
  if (!pad) return canvas;
  const out = document.createElement('canvas');
  out.width = W + 2 * pad;
  out.height = H + 2 * pad;
  const c = out.getContext('2d');
  c.imageSmoothingEnabled = false;
  c.drawImage(canvas, pad, pad);
  c.drawImage(canvas, 0, 0, 1, H, 0, pad, pad, H);
  c.drawImage(canvas, W - 1, 0, 1, H, pad + W, pad, pad, H);
  c.drawImage(canvas, 0, 0, W, 1, pad, 0, W, pad);
  c.drawImage(canvas, 0, H - 1, W, 1, pad, H + pad, W, pad);
  for (const x of [0, W - 1])
    for (const y of [0, H - 1])
      c.drawImage(
        canvas,
        x,
        y,
        1,
        1,
        x ? W + pad : 0,
        y ? H + pad : 0,
        pad,
        pad,
      );
  return out;
}
export function prepareArcade(p, chapter) {
  return prepareLayers(makeArcade(p, chapter));
}
export function prepareSky(p, index, date) {
  return prepareLayers(makeSkyline(p, index, date));
}
function prepareLayers(layers) {
  return layers.map((l) => {
    const pad = l.z === -6 ? 0 : ATLAS_PADDING,
      base = paddedLayer(l.canvas, pad);
    if (!l.ambient?.length && !l.shimmer?.length && !l.waterMotion?.length)
      return { ...l, pad, textureCanvas: base };
    const textureCanvas = document.createElement('canvas');
    textureCanvas.width = base.width;
    textureCanvas.height = base.height;
    const layer = { ...l, pad, base, textureCanvas };
    refreshAmbient(layer, 0, false);
    return layer;
  });
}
// A smooth wind oscillator reverses naturally. All motion is native-pixel aligned.
export function ambientPose(a, t, animate = true) {
  if (!animate)
    return { x: a.x, y: a.y, visible: a.kind !== 'hazard', flip: false };
  const sec = Math.max(0, Number(t) || 0) / 1000;
  if (a.kind === 'hazard')
    return { x: a.x, y: a.y, visible: sec % 1.4 < 0.7, flip: false };
  if (a.kind === 'cloud') {
    const phase = a.seed * 1.37 + a.index * 2.399,
      period = 100 + a.index * 19,
      amp = 10 + a.index * 2;
    const dx =
      amp * (Math.sin(phase + (sec * 2 * Math.PI) / period) - Math.sin(phase));
    return { x: a.x + Math.round(dx), y: a.y, visible: true, flip: false };
  }
  // Sail beyond both padded edges, wait out of view, return in the opposite direction.
  const left = -a.canvas.width - ATLAS_PADDING - 2,
    right = W + ATLAS_PADDING + 2,
    span = right - left;
  const speed = 1.45 + (a.index % 3) * 0.31 + (a.seed % 4) * 0.12,
    travel = span / speed,
    wait = 12 + (a.seed % 5) * 3 + a.index * 4,
    leg = travel + wait;
  const reverse = (a.seed + a.index) % 2 === 1,
    initial = reverse ? (right - a.x) / speed : (a.x - left) / speed;
  const clock = sec + initial,
    cycle = Math.floor(clock / leg),
    phase = clock % leg,
    back = reverse !== Boolean(cycle % 2);
  return {
    x: Math.round(back ? right - phase * speed : left + phase * speed),
    y: a.y,
    visible: phase < travel,
    flip: back !== reverse,
  };
}
export function paintAmbient(ctx, items, t, animate, x = 0, y = 0) {
  for (const a of items || []) {
    const pose = ambientPose(a, t, animate);
    if (!pose.visible) continue;
    if (pose.flip) {
      ctx.save();
      ctx.translate(x + pose.x + a.canvas.width, y + pose.y);
      ctx.scale(-1, 1);
      ctx.drawImage(a.canvas, 0, 0);
      ctx.restore();
    } else ctx.drawImage(a.canvas, x + pose.x, y + pose.y);
  }
}
// Shared compositor for Canvas and WebGL. At most 12 texture updates/second, no allocations per frame.
export function refreshAmbient(l, t, animate) {
  if (!l.base) return false;
  const slot = animate ? Math.floor(t / 83) : -1;
  if (slot === l.ambientSlot) return false;
  const c = l.textureCanvas.getContext('2d');
  c.imageSmoothingEnabled = false;
  c.clearRect(0, 0, l.base.width, l.base.height);
  c.drawImage(l.base, 0, 0);
  paintWaterMotion(c, l.waterMotion, t, l.pad, l.pad, animate);
  if (animate) paintShimmer(c, l.shimmer, t, l.pad, l.pad);
  paintAmbient(c, l.ambient, t, animate, l.pad, l.pad);
  l.ambientSlot = slot;
  return true;
}

// Local horizontal refraction: every reflected stripe moves around its own source,
// not as a translated copy of the city. Rows stay on the water and the seawall is never shifted.
export function waterPose(wave, t, animate = true) {
  const depth = Math.max(0, Math.min(1, (wave.y - 207) / 49));
  const coast = wave.kind === 'coast' || wave.kind === 'foam';
  const reflect = wave.kind === 'reflection' || wave.kind === 'light';
  const p = t * 0.0014 + wave.y * 0.21 + wave.x * 0.037;
  const q = t * 0.0023 - wave.y * 0.16 + (wave.phase || 0) * 0.25;
  const dx = animate ? Math.round((Math.sin(p) * 0.75 + Math.sin(q) * 0.25) * (coast ? 1.2 : reflect ? 1.3 + depth * 2.1 : 2.0)) : 0;
  const dw = animate ? Math.round(Math.sin(q) * (reflect ? 1.0 + depth : 1.0)) : 0;
  const start = wave.x + dx;
  const x = Math.max(0, start);
  const end = Math.min(wave.right ?? W, start + Math.max(1, wave.w + dw));
  const alpha = !animate ? 1 : wave.kind === 'light' ? 0.78 + 0.22 * (0.5 + 0.5 * Math.sin(q)) : 0.86 + 0.14 * (0.5 + 0.5 * Math.sin(p));
  return {x, y: wave.y, w: Math.max(0, end - x), h: wave.h || 1, alpha};
}
export function paintWaterMotion(ctx, waves, t, x = 0, y = 0, animate = true) {
  if (!waves?.length) return;
  ctx.save();
  for (const wave of waves) {
    const pose = waterPose(wave, t, animate);
    if (!pose.w) continue;
    ctx.globalAlpha = pose.alpha;
    ctx.fillStyle = wave.color;
    ctx.fillRect(x + pose.x, y + pose.y, pose.w, pose.h);
  }
  ctx.restore();
}
export function paintShimmer(ctx, shimmer, t, x = 0, y = 0) {
  if (!shimmer?.length) return;
  ctx.save();
  for (const a of shimmer) {
    const q = Math.sin(t * 0.003 + a.phase);
    if (q > 0.35) {
      ctx.globalAlpha = (q - 0.35) * 0.68;
      ctx.fillStyle = a.color;
      ctx.fillRect(x + a.x, y + a.y, a.w, 1);
    }
  }
  ctx.restore();
}
export function canvasSkyline(ctx, layers, view, t = 0, animate = true) {
  for (const l of layers) {
    const { x, y } = layerOffset(l.z, view);
    refreshAmbient(l, t, animate);
    ctx.drawImage(l.textureCanvas, x - l.pad, y - l.pad);
  }
}
// At neutral orientation, every world-space plane projects to exactly 144×256.
export function worldUnits(z) {
  return (2 * (BASE_DIST - z) * TAN_HALF) / H;
}
export function orbit(previous, paddle, m, dt, s, t = 0) {
  const k = 1 - Math.exp(-Math.max(0, dt) * 6);
  const strength = s.motion
    ? ({ off: 0, low: 0.4, medium: 0.75, high: 1 }[s.depthIntensity] ?? 0.75)
    : 0;
  const px = clamp((paddle - 72) / 72, -1, 1),
    sensor = m.sensor === true;
  const yaw = clamp(
      (sensor
        ? m.x * 0.12 + px * 0.03
        : px * 0.14 + 0.025 * Math.sin(0.7 * t)) * strength,
      -0.2,
      0.2,
    ),
    pitch = clamp(
      (0.09 + (sensor ? m.y * 0.1 : 0.02 * Math.sin(0.5 * t + 1))) * strength,
      -0.16,
      0.16,
    );
  return {
    yaw: previous.yaw + (yaw - previous.yaw) * k,
    pitch: previous.pitch + (pitch - previous.pitch) * k,
  };
}
export function skylineResolution(p, q, dpr = 1) {
  return clamp(
    dpr *
      p.scenery.resolution *
      ({ high: 1, medium: 0.75, low: 0.5, off: 0.5 }[q] ?? 0.75),
    0.25,
    2,
  );
}
export function skylineCRTEnabled(p, s, q) {
  return (
    q !== 'off' &&
    s.crt &&
    s.skylineCRT !== 'off' &&
    (s.skylineCRT === 'on' || p.crt > 0.2)
  );
}
