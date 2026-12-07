export const DEPTHS = [0.0, 0.7, 1.4, 2.1];
export function shade(hex, f) {
  f = Math.round(f * 12) / 12;
  let n = parseInt(hex.slice(1), 16);
  return (
    '#' +
    [(n >> 16) & 255, (n >> 8) & 255, n & 255]
      .map((v) =>
        Math.min(255, Math.round(v * f))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}
