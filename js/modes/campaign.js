import { startGhost,tickGhost,saveCampaignGhost } from '../game/ghost.js';
import { t } from '../i18n/t.js';
export const campaign = {
  id: 'campaign',
  label: t('s0113'),
  createRun:()=>({}),
  onStart:ctx=>startGhost(ctx,true),
  onTick:tickGhost,
  buildLevel(ctx) {
    return ctx.getCampaignLevel(ctx.level);
  },
  onClear(ctx) {
    ctx.saveCampaignClear();
  },
  onOver() {},
  hud({ game }) {
    return {
      modeLabel:
        t('s0107') + String((game.level?.ch || 0) + 1).padStart(2, '0'),
      levelLabel: String(game.level?.n || 1).padStart(2, '0') + ' / 100',
    };
  },
  result({ level, game, levelName, phase }) {
    if (phase === 'over')
      return { title: 'FIN DE PARTIDA', summarySuffix: ' · Nivel ' + level };
    const done = level === 100;
    return {
      done,
      title: done ? t('s0114') : 'NIVEL COMPLETADO',
      subtitle:
        t('s0107') +
        String((game.level?.ch || 0) + 1).padStart(2, '0') +
        ' · NIVEL ' +
        String(level).padStart(2, '0') +
        ' · ' +
        levelName(level).toUpperCase(),
    };
  },
  record(ctx) {
    ctx.recordBest();
    saveCampaignGhost(ctx);
  },
  pauseDescription() {
    return t('s0115');
  },
  retryLevel({ level }) {
    return level;
  },
  onRetry() {},
  restart(ctx) {
    return false;
  },
  countsElapsedTime: true,
  recordDuringPlay: false,
};
