import { archivedDate } from '../game/daily-calendar.js';
import { dailyLevel, dailySummary, reserveDaily, finishDaily } from '../game/daily.js';
export const daily = {
  id: 'daily', label: 'Reto diario',
  createRun: () => ({ result: null }),
  buildLevel(ctx) {
    const archive = typeof ctx.level === 'string';
    const level = dailyLevel(archive ? ctx.level : new Date(), ctx.getCampaignLevel(1).map);
    return archive ? {...level, archive: true} : level;
  },
  beforeStart({ persistence, next }) { return next.archive ? archivedDate(next.date) : reserveDaily(persistence, next); },
  enginePolicy({ level }) { return { deterministicSeed: level.seed, excludedPowers: ['skip'] }; },
  onStart() {},
  onClear(ctx) { finishDaily(ctx, 'clear'); },
  onOver(ctx) { finishDaily(ctx, 'over'); },
  onAbandon(ctx) { if (['ready','play','paused'].includes(ctx.game.state)) finishDaily(ctx, 'abandoned'); },
  record(ctx) { if (['clear','over'].includes(ctx.game.state)) finishDaily(ctx, ctx.game.state); },
  hud({ game }) { return { modeLabel: game.level?.archive ? 'RETO HISTÓRICO' : 'RETO DIARIO', levelLabel: game.level?.date?.slice(5) || 'UTC' }; },
  result({ phase, game, run }) { return { done: true, title: phase === 'over' ? 'RETO NO COMPLETADO' : 'RETO COMPLETADO', subtitle: game.level.date, summarySuffix: run?.result ? dailySummary(run.result) : '' }; },
  pauseDescription({ game }) { return `${game.level.date} UTC · ${game.level.archive ? 'Reto histórico · sin efecto en la racha.' : 'Abandonar consume el intento diario.'}`; },
  canRestart: () => false,
  restart: () => true,
  countsElapsedTime: false,
  recordDuringPlay: false,
};
