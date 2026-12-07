export function circleAABB(b, r) {
  const y = Math.max(r.y, Math.min(b.y, r.y + r.h));
  const dy = b.y - y,
    dy2 = dy * dy,
    radius2 = b.r * b.r;
  if (dy2 >= radius2) return null;
  const x = Math.max(r.x, Math.min(b.x, r.x + r.w));
  const dx = b.x - x,
    d2 = dx * dx + dy2;
  if (d2 >= radius2) return null;
  if (d2 > 1e-9) {
    const d = Math.sqrt(d2);
    return { nx: dx / d, ny: dy / d, depth: b.r - d };
  }
  // Preserve the original left/right/top/bottom tie order without sorting.
  let depth = b.x - r.x,
    nx = -1,
    ny = 0;
  const right = r.x + r.w - b.x,
    top = b.y - r.y,
    bottom = r.y + r.h - b.y;
  if (right < depth) {
    depth = right;
    nx = 1;
  }
  if (top < depth) {
    depth = top;
    nx = 0;
    ny = -1;
  }
  if (bottom < depth) {
    depth = bottom;
    nx = 0;
    ny = 1;
  }
  return { nx, ny, depth: b.r + depth };
}
export function reflect(b, c) {
  b.x += c.nx * (c.depth + 0.02);
  b.y += c.ny * (c.depth + 0.02);
  const dot = b.vx * c.nx + b.vy * c.ny;
  if (dot < 0) {
    b.vx -= 2 * dot * c.nx;
    b.vy -= 2 * dot * c.ny;
  }
  return dot < 0;
}
