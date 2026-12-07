// Original, individually illustrated transparent WebP artwork.
export const badgeArt = Object.freeze({
  first: 'assets/achievements/first.webp',
  blocks100: 'assets/achievements/blocks100.webp',
  blocks500: 'assets/achievements/blocks500.webp',
  blocks2000: 'assets/achievements/blocks2000.webp',
  hits500: 'assets/achievements/hits500.webp',
  returns100: 'assets/achievements/returns100.webp',
  clear1: 'assets/achievements/clear1.webp',
  clear5: 'assets/achievements/clear5.webp',
  clear25: 'assets/achievements/clear25.webp',
  clear100: 'assets/achievements/clear100.webp',
  perfect1: 'assets/achievements/perfect1.webp',
  streak10: 'assets/achievements/streak10.webp',
  combo10: 'assets/achievements/combo10.webp',
  combo25: 'assets/achievements/combo25.webp',
  combo50: 'assets/achievements/combo50.webp',
  powers1: 'assets/achievements/powers1.webp',
  powers25: 'assets/achievements/powers25.webp',
  powersAll: 'assets/achievements/powersAll.webp',
  runs10: 'assets/achievements/runs10.webp',
  time30: 'assets/achievements/time30.webp',
  score10000: 'assets/achievements/score10000.webp',
  score50000: 'assets/achievements/score50000.webp',
  boss1: 'assets/achievements/boss1.webp',
  boss5: 'assets/achievements/boss5.webp',
  bossAll: 'assets/achievements/bossAll.webp',
  zero: 'assets/achievements/zero.webp',
  endless10: 'assets/achievements/endless10.webp',
  endless50: 'assets/achievements/endless50.webp',
  fixed10: 'assets/achievements/fixed10.webp',
  collector: 'assets/achievements/collector.webp',
  blocks5000: 'assets/achievements/blocks5000.webp',
  blocks10000: 'assets/achievements/blocks10000.webp',
  hits2500: 'assets/achievements/hits2500.webp',
  returns500: 'assets/achievements/returns500.webp',
  clear50: 'assets/achievements/clear50.webp',
  campaign50: 'assets/achievements/campaign50.webp',
  campaign100: 'assets/achievements/campaign100.webp',
  perfect10: 'assets/achievements/perfect10.webp',
  streak20: 'assets/achievements/streak20.webp',
  combo75: 'assets/achievements/combo75.webp',
  powers100: 'assets/achievements/powers100.webp',
  runs50: 'assets/achievements/runs50.webp',
  time120: 'assets/achievements/time120.webp',
  score100000: 'assets/achievements/score100000.webp',
  endless100: 'assets/achievements/endless100.webp',
  marathon10: 'assets/achievements/marathon10.webp',
  marathon50: 'assets/achievements/marathon50.webp',
  cannon1: 'assets/achievements/cannon1.webp',
  cannon100: 'assets/achievements/cannon100.webp',
  tracer25: 'assets/achievements/tracer25.webp',
  ghostFirst: 'assets/achievements/ghostFirst.webp',
  ghostWin: 'assets/achievements/ghostWin.webp',
  ghostTen: 'assets/achievements/ghostTen.webp',
  rushFive: 'assets/achievements/rushFive.webp',
  rushAll: 'assets/achievements/rushAll.webp',
  rushIntact: 'assets/achievements/rushIntact.webp',
  dailyFirst: 'assets/achievements/dailyFirst.webp',
  dailyWeek: 'assets/achievements/dailyWeek.webp',
  dailyStars: 'assets/achievements/dailyStars.webp',
  timeFirst: 'assets/achievements/timeFirst.webp',
  timeBlocks30: 'assets/achievements/timeBlocks30.webp',
  timeFast: 'assets/achievements/timeFast.webp',
  master: 'assets/achievements/master.webp',
});
export function createBadge(id, unlocked = true, size = 52) {
  const wrap = document.createElement('span'),
    img = document.createElement('img');
  wrap.className = 'achievement-badge' + (unlocked ? '' : ' badge-locked');
  wrap.style.setProperty('--badge-size', size + 'px');
  wrap.setAttribute('aria-hidden', 'true');
  img.src = badgeArt[id] || badgeArt.first;
  img.alt = '';
  img.width = 144;
  img.height = 144;
  img.decoding = 'async';
  img.draggable = false;
  wrap.append(img);
  return wrap;
}
