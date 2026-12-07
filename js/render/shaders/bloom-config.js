export function qualityScale(q) {
  return q === 'high' ? 3 : q === 'medium' || q === 'auto' ? 2 : 1;
}
export function bloomStrength(p, s, q) {
  return !s.bloom || q === 'off' || q === 'low'
    ? 0
    : p.bloom * (q === 'medium' ? 0.85 : 1);
}
export function bloomProfile(p, s, q) {
  return {
    strength: bloomStrength(p, s, q),
    threshold: p.bloomThreshold ?? 0.55,
    radius: p.bloomRadius ?? 0.16,
  };
}
