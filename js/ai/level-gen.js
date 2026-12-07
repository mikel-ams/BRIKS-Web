export function rng(seed) {
  let s = Number(seed) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function generate(seed, difficulty = 0.35) {
  const random = rng(seed),
    rows = 5 + Math.floor(difficulty * 5),
    cols = 9,
    pattern = Math.floor(random() * 5);
  let map = [];
  for (let y = 0; y < rows; y++) {
    let row = '';
    for (let x = 0; x < cols; x++) {
      const dx = Math.abs(x - 4),
        dy = Math.abs(y - (rows - 1) / 2);
      let filled =
        pattern === 0
          ? random() < 0.66
          : pattern === 1
            ? dx + dy < 5
            : pattern === 2
              ? (x + y) % 3 !== 0
              : pattern === 3
                ? dx <= y + 1
                : Math.abs(Math.sin(x * 0.75 + seed) * 2 + rows / 2 - y) < 2.5;
      let q = random();
      let type =
        q < 0.07 * difficulty
          ? 'X'
          : q < 0.18 * difficulty
            ? 'H'
            : q < 0.34 * difficulty
              ? 'R'
              : q < 0.43 * difficulty
                ? 'M'
                : q < 0.53 * difficulty
                  ? 'G'
                  : q < 0.62 * difficulty
                    ? 'E'
                    : q < 0.7 * difficulty
                      ? 'P'
                      : 'N';
      row += filled ? type : '.';
    }
    map.push(row);
  } // Open the center lane and ensure the lowest row is reachable.
  map = map.map((r) => r.slice(0, 4) + '.' + r.slice(5));
  map[rows - 1] = map[rows - 1].replaceAll('X', 'N');
  if (!map.some((r) => /[NRHEMGP]/.test(r))) map[0] = 'NNN...NNN';
  return map;
}
