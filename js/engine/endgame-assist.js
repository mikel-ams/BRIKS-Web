// Small, bounded correction for near misses at the end of a level.
export const ASSIST_SECONDS = 60,
  ASSIST_ANGLE = (12 * Math.PI) / 180,
  ASSIST_RANGE = Math.hypot(144, 256);
function rayEntry(x, y, dx, dy, r, padding) {
  let lo = 0,
    hi = Infinity;
  for (const [origin, dir, min, max] of [
    [x, dx, r.x - padding, r.x + r.w + padding],
    [y, dy, r.y - padding, r.y + r.h + padding],
  ]) {
    if (Math.abs(dir) < 1e-9) {
      if (origin < min || origin > max) return Infinity;
      continue;
    }
    const a = (min - origin) / dir,
      b = (max - origin) / dir;
    lo = Math.max(lo, Math.min(a, b));
    hi = Math.min(hi, Math.max(a, b));
    if (hi < lo) return Infinity;
  }
  return lo;
}
export const MIN_HORIZONTAL = 0.15,
  MIN_ANGLE = Math.asin(MIN_HORIZONTAL),
  STALL_SECONDS = 40;
export function minimumBounceAngle(angle, incomingX, x) {
  if (Math.abs(angle) >= MIN_ANGLE) return angle;
  const sign = Math.sign(angle) || Math.sign(incomingX) || (x <= 72 ? 1 : -1);
  return sign * MIN_ANGLE;
}
export function assistLastBlocks(ball, remaining, all, minHorizontal = 0) {
  if (ball.stuck || ball.assistUsed || ball.vy >= 0) return false;
  const targets = remaining.filter((r) => r.alive && r.type !== 'X');
  if (!targets.length || targets.length > 3) return false;
  const speed = Math.hypot(ball.vx, ball.vy);
  if (!speed) return false;
  const vx = ball.vx / speed,
    vy = ball.vy / speed;
  // Never change a trajectory already on course for a target.
  if (
    targets.some(
      (r) => rayEntry(ball.x, ball.y, vx, vy, r, ball.r) <= ASSIST_RANGE,
    )
  )
    return false;
  const candidates = [];
  for (const r of targets) {
    const dx = r.x + r.w / 2 - ball.x,
      dy = r.y + r.h / 2 - ball.y,
      d = Math.hypot(dx, dy);
    if (d <= ball.r || d > ASSIST_RANGE) continue;
    const ux = dx / d,
      uy = dy / d;
    if (
      vx * ux + vy * uy < Math.cos(ASSIST_ANGLE) ||
      Math.abs(uy) < 0.17 ||
      Math.abs(ux) < minHorizontal
    )
      continue;
    const entry = rayEntry(ball.x, ball.y, ux, uy, r, ball.r);
    if (
      all.some(
        (o) =>
          o.alive &&
          o !== r &&
          rayEntry(ball.x, ball.y, ux, uy, o, ball.r) < entry,
      )
    )
      continue;
    candidates.push({ d, ux, uy });
  }
  candidates.sort((a, b) => a.d - b.d);
  const t = candidates[0];
  if (!t) return false;
  ball.vx = t.ux * speed;
  ball.vy = t.uy * speed;
  ball.assistUsed = true;
  return true;
}

// Only intervene after repeated paddle returns with no damage. Never teleport or change speed.
export function assistRepeatedPath(ball, idle, targets, obstacles) {
  const angle = Math.atan2(ball.vx, -ball.vy);
  const history = (ball.stallHistory ||= []);
  const matches = history.filter(
    (h) => Math.abs(h.x - ball.x) <= 4 && Math.abs(h.angle - angle) <= 0.09,
  ).length;
  history.push({ x: ball.x, angle });
  if (history.length > 12) history.shift();
  if (
    idle < STALL_SECONDS ||
    matches < 2 ||
    !targets.length ||
    ball.stuck ||
    ball.vy >= 0
  )
    return false;
  const speed = Math.hypot(ball.vx, ball.vy);
  if (!speed) return false;
  const aims = targets.map((r) =>
    Math.atan2(r.x + r.w / 2 - ball.x, ball.y - r.y - r.h / 2),
  );
  const candidates = [];
  for (const a of [
    ...aims,
    ...[-12, -8, -4, 4, 8, 12].map((deg) => angle + (deg * Math.PI) / 180),
  ]) {
    if (
      Math.abs(a - angle) > ASSIST_ANGLE + 1e-9 ||
      Math.abs(a) < MIN_ANGLE - 1e-9 ||
      Math.abs(a) > 1.24 ||
      Math.abs(a - angle) < 0.035
    )
      continue;
    const dx = Math.sin(a),
      dy = -Math.cos(a);
    const direct = targets.some((r) => {
      const entry = rayEntry(ball.x, ball.y, dx, dy, r, ball.r);
      return (
        entry <= ASSIST_RANGE &&
        !obstacles.some(
          (o) => o !== r && rayEntry(ball.x, ball.y, dx, dy, o, ball.r) < entry,
        )
      );
    });
    // Prefer a clear new path; otherwise change the repeated angle toward a target.
    const gap = Math.min(...aims.map((t) => Math.abs(t - a)));
    candidates.push({ a, rank: (direct ? 0 : 10) + gap });
  }
  candidates.sort(
    (a, b) => a.rank - b.rank || Math.abs(b.a - angle) - Math.abs(a.a - angle),
  );
  if (!candidates.length) return false;
  const a = candidates[0].a;
  ball.vx = Math.sin(a) * speed;
  ball.vy = -Math.cos(a) * speed;
  ball.assistUsed = true;
  ball.stallHistory = [];
  return true;
}
