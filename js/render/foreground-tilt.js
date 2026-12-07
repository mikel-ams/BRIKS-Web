// Shared perspective for the playable plane. Sensor only; no lateral roll.
import { CAMERA_FOV_DEGREES } from '../config/constants.js';
export const FIELD_DISTANCE =
  128 / Math.tan((CAMERA_FOV_DEGREES * Math.PI) / 180);
const clamp = (v) => Math.max(-1, Math.min(1, Number(v) || 0));
export const NEUTRAL = { yaw: 0, pitch: 0 };
export function foregroundTilt(previous, m, s, dt) {
  const strength =
    s.motion && m.enabled !== false && m.sensor
      ? ({ off: 0, low: 0.4, medium: 0.75, high: 1 }[s.depthIntensity] ?? 0.75)
      : 0;
  const k = 1 - Math.exp(-Math.max(0, dt) * 10);
  const yaw = previous.yaw + (clamp(m.x) * 0.16 * strength - previous.yaw) * k;
  const pitch =
    previous.pitch + (clamp(m.y) * 0.13 * strength - previous.pitch) * k;
  return {
    yaw: Math.abs(yaw) < 1e-5 ? 0 : yaw,
    pitch: Math.abs(pitch) < 1e-5 ? 0 : pitch,
  };
}
export function activeTilt(p) {
  return !!(p?.yaw || p?.pitch);
}
export function fieldZoom(p) {
  return 1 / (1 + 0.2 * Math.abs(p.yaw) + 0.22 * Math.abs(p.pitch));
}
export function cameraXYZ({ yaw, pitch }) {
  const d = FIELD_DISTANCE;
  return [
    d * Math.sin(yaw) * Math.cos(pitch),
    d * Math.sin(pitch),
    d * Math.cos(yaw) * Math.cos(pitch),
  ];
}
// Projection matches PerspectiveCamera(26,144/256) looking at the origin.
export function projectField(x, y, z, p = NEUTRAL) {
  const X = x - 72,
    Y = 128 - y,
    cy = Math.cos(p.yaw),
    sy = Math.sin(p.yaw),
    cp = Math.cos(p.pitch),
    sp = Math.sin(p.pitch);
  const right = cy * X - sy * z,
    up = -sy * sp * X + cp * Y - cy * sp * z,
    depth = sy * cp * X + sp * Y + cy * cp * z;
  const scale = (fieldZoom(p) * FIELD_DISTANCE) / (FIELD_DISTANCE - depth);
  return { x: 72 + right * scale, y: 128 - up * scale };
}
// Canvas retains the existing flat pixel-art projection at rest. Use a local
// affine approximation of the same perspective for each rectangular sprite.
export function canvasTransform(ctx, x, y, w, h, z, p) {
  if (!activeTilt(p)) return;
  const a = projectField(x, y, z, p),
    b = projectField(x + w, y, z, p),
    c = projectField(x, y + h, z, p);
  const A = (b.x - a.x) / w,
    B = (b.y - a.y) / w,
    C = (c.x - a.x) / h,
    D = (c.y - a.y) / h;
  ctx.transform(A, B, C, D, a.x - A * x - C * y, a.y - B * x - D * y);
}
// Invert the visible paddle plane along X, keeping controls independent of tilt.
export function unprojectPaddleX(screenX, y, p) {
  if (!activeTilt(p)) return screenX;
  let lo = -144,
    hi = 288;
  for (let i = 0; i < 22; i++) {
    let mid = (lo + hi) / 2;
    if (projectField(mid, y, 2, p).x < screenX) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}
