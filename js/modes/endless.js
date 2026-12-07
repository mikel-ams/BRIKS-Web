export const endless = {
  id: 'endless',
  label: 'Infinito',
  asyncBuild: true,
  buildLevel(ctx) {
    return ctx.prepareEndless(ctx.level, ctx.seed, ctx.runSkill, {
      signal: ctx.signal,
    });
  },
  onClear(ctx) {
    ctx.observeEndless(true);
  },
  onOver(ctx) {
    ctx.observeEndless(false);
  },
  hud({ game }) {
    return {
      modeLabel: 'INFINITO',
      levelLabel: String(game.level?.n || 1).padStart(2, '0') + ' / ∞',
    };
  },
  result({ level, phase }) {
    if (phase === 'over')
      return { title: 'FIN DE PARTIDA', summarySuffix: ' · Nivel ' + level };
    return {
      done: false,
      title: 'NIVEL COMPLETADO',
      subtitle: 'MODO INFINITO · NIVEL ' + String(level).padStart(2, '0'),
    };
  },
  record(ctx) {
    ctx.recordBest();
  },
  pauseDescription({ seed, seedMode, game, rhythm, mutators }) {
    return (
      'Semilla ' +
      seed +
      ' · ' +
      (seedMode === 'fixed' ? 'FIJA' : 'ADAPTATIVA') +
      ' · ' +
      game.level.pattern +
      ' · ' +
      rhythm[game.level.rhythm] +
      ' · ' +
      mutators[game.level.mutator]
    );
  },
  retryLevel(ctx) {
    ctx.resetSkill();
    return 1;
  },
  onRetry() {},
  restart() {
    return false;
  },
  countsElapsedTime: true,
  recordDuringPlay: false,
};
