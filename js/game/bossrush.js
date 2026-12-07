import { validate } from '../ai/validator.js';
export const RUSH_BOSSES = 10;
export const RUSH_TRANSITION_SECONDS = 3;
export const RUSH_REWARD = 1000;
export function rushLevel(index, getCampaignLevel) {
  if (!Number.isInteger(index) || index < 0 || index >= RUSH_BOSSES) throw new RangeError('Invalid boss index');
  const n = (index + 1) * 10;
  const level = getCampaignLevel(n);
  const map = level.map.slice(0,3).map(row => row.replaceAll('X','N'));
  return {...level, n, ch:index, map: validate(map).ok ? map : ['NNN...NNN','..R...R..','NNN...NNN'], boss:true, bossrush:true};
}
export function rushClock(seconds) {
  const t = Math.floor(Math.max(0,seconds || 0));
  return `${String(Math.floor(t/60)).padStart(2,'0')}:${String(t%60).padStart(2,'0')}`;
}
export function rushStats(persistence) { return persistence.readMode('bossrushStats', {}) || {}; }
export function startRushBoss({game,run,persistence,reset}) {
  run.index = game.level.ch;
  run.stageRecorded = false;
  run.finished = false;
  if (reset) {
    const stats=rushStats(persistence);
    persistence.saveMode('bossrushStats',{...stats,runs:(stats.runs||0)+1});
  }
  persistence.saveMode('bossrushBestBoss', Math.max(persistence.readMode('bossrushBestBoss',0)||0, run.index+1));
}
export function recordRush({game,run,persistence}, abandoned=false) {
  if (!run || !game.level?.bossrush || run.finished) return;
  const terminal = ['clear','over'].includes(game.state);
  if (!terminal && !abandoned) return;
  const clear = game.state === 'clear';
  if (!run.stageRecorded) {
    run.losses += game.lost || 0;
    if (clear) run.defeated++;
    run.stageRecorded = true;
  }
  const won = clear && run.index === RUSH_BOSSES-1;
  const finished = won || game.state === 'over' || abandoned;
  const stats=rushStats(persistence);
  const next={...stats, bestDefeated:Math.max(stats.bestDefeated||0,run.defeated), bestScore:Math.max(stats.bestScore||0,game.score||0), [`bossTime${run.index+1}`]:run.elapsed-run.stageStart};
  if (finished) {
    next.wins=(stats.wins||0)+Number(won);
    next.losses=(stats.losses||0)+run.losses;
    next.abandoned=(stats.abandoned||0)+Number(abandoned && !won);
    next.intact=(stats.intact||0)+Number(won && run.losses===0);
    next.completedRuns=(stats.completedRuns||0)+1;
    if (won) {
      const prior=persistence.readMode('bossrushBest',0);
      if (!prior || run.elapsed < prior) persistence.saveMode('bossrushBest',run.elapsed);
    }
  }
  const saved=persistence.saveMode('bossrushStats',next);
  if (finished && saved) run.finished=true;
}
