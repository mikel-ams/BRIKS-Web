import { t } from '../i18n/t.js';
export const marathon = {
  id: 'marathon',
  label: 'Marathon',
  buildLevel(ctx) {
    return ctx.getMarathonLevel(ctx.level, ctx.seed);
  },
  onClear(ctx) {
    ctx.observeEndless(true);
  },
  onOver() {},
  hud({ game }) {
    return {
      modeLabel: 'MODO MARATHON',
      levelLabel: String(game.marathon?.wave || 0).padStart(2, '0') + ' / ∞',
    };
  },
  result({ level, game, levelName, phase }) {
    if (phase === 'over')
      return {
        title: 'FIN DE PARTIDA',
        summarySuffix: ' · Reconstrucciones: ' + (game.marathon?.wave || 0),
      };
    return {
      done: false,
      title: 'NIVEL COMPLETADO',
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
    ctx.recordMarathonBest();
  },
  pauseDescription({ game, marathonBest }) {
    return (
      'Reconstrucciones: ' +
      (game.marathon?.wave || 0) +
      t('s0116') +
      marathonBest
    );
  },
  retryLevel() {
    return 1;
  },
  onRetry() {},
  restart(ctx) {
    ctx.begin(1, 'marathon', true);
    return true;
  },
  countsElapsedTime: false,
  recordDuringPlay: true,
};
