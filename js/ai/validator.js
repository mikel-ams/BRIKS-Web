export function validate(map) {
  if (
    !Array.isArray(map) ||
    map.length < 1 ||
    map.length > 12 ||
    Array.from(map).some(
      (r) => typeof r !== 'string' || r.length !== 9 || /[^.NRHXEMGP]/.test(r),
    )
  )
    return { ok: false, reason: 'format' };
  let n = map.join('').replace(/[.X]/g, '').length;
  if (n < 4) return { ok: false, reason: 'too few' };
  const size = (map.length + 1) * 9,
    open = new Uint8Array(size),
    queue = new Uint8Array(size);
  let head = 0,
    tail = 0;
  function visit(i) {
    if (
      open[i] ||
      (i < map.length * 9 && map[Math.floor(i / 9)][i % 9] === 'X')
    )
      return;
    open[i] = 1;
    queue[tail++] = i;
  }
  for (let c = 0; c < 9; c++) visit(map.length * 9 + c);
  while (head < tail) {
    const i = queue[head++],
      c = i % 9;
    if (i >= 9) visit(i - 9);
    if (i + 9 < size) visit(i + 9);
    if (c > 0) visit(i - 1);
    if (c < 8) visit(i + 1);
  }
  for (let r = 0; r < map.length; r++)
    for (let c = 0; c < 9; c++)
      if (/[NRHEMGP]/.test(map[r][c]) && !open[r * 9 + c])
        return { ok: false, reason: 'sealed' };
  return { ok: true, count: n };
}
export function repair(map) {
  if (validate(map).ok) return map;
  const m =
    Array.isArray(map) &&
    map.length <= 12 &&
    Array.from(map).every((r) => typeof r === 'string')
      ? map.map((r) => r.replaceAll('X', 'N'))
      : null;
  return validate(m).ok ? m : ['NNN...NNN', '..R...R..', 'NNN...NNN'];
}
