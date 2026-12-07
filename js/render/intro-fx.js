// Keep approved CRT look in play; suppress only the initial static/grain.
export function introNoise(g) {
  if (g.state === 'menu') return 0.18;
  const t = Math.max(0, Math.min(1, (g.time || 0) / 0.65));
  return 0.18 + 0.82 * t * t * (3 - 2 * t);
}
