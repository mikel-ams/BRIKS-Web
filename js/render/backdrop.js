// The environment now reacts as perspective depth, not as a side roll.
export const maxDepth = 0.9;
export function backdropDepth(
  previous,
  paddleX,
  dt,
  enabled = true,
  intensity = 'medium',
) {
  const target = enabled
    ? Math.max(-1, Math.min(1, (paddleX - 72) / 57)) *
      maxDepth *
      ({ off: 0, low: 0.4, medium: 0.75, high: 1 }[intensity] ?? 0.75)
    : 0;
  return previous + (target - previous) * (1 - Math.exp(-Math.max(0, dt) * 8));
}
