import { bossTargets } from '../game/bosses.js';
// Stable first match at the lowest bottom edge, matching the old stable sort.
export function lowestTarget(
  blocks,
  boss,
  x,
  top = -Infinity,
  bottom = Infinity,
  swept = false,
) {
  let best;
  function consider(b) {
    if (x < b.x || x > b.x + b.w || bottom < b.y || top > b.y + b.h) return;
    if (
      !best ||
      (swept ? best.y + best.h - b.y - b.h : best.y + best.h - (b.y + b.h)) < 0
    )
      best = b;
  }
  for (const b of blocks)
    if (b.alive && (!swept || !(b.rebuild > 0.25))) consider(b);
  for (const b of bossTargets(boss)) consider(b);
  return best;
}
