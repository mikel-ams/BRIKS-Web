import { finishGame } from '../engine/policy.js';
import {
  TIMEATTACK_SECONDS,
  TIMEATTACK_LOSS_PENALTY,
  countAliveBlocks,
  destroyedBlocks,
  formatClock,
  timeAttackLevel,
} from '../game/timeattack.js';

function ensureRun(run) {
  if (!run)
    return {
      seed: 0,
      started: false,
      timeLimit: TIMEATTACK_SECONDS,
      timeLeft: TIMEATTACK_SECONDS,
      totalBlocks: 0,
      blocksDestroyed: 0,
      timedOut: false,
      finished: false,
      counted: false,
      recorded: false,
    };
  return run;
}

function summary({ game, run }) {
  const state = ensureRun(run);
  return (
    'Puntuación: ' +
    game.score +
    ' · Bloques destruidos: ' +
    state.blocksDestroyed +
    ' / ' +
    state.totalBlocks +
    ' · Tiempo restante: ' +
    formatClock(state.timeLeft) + ' · Combo ×' + (game.maxCombo || 0) + ' · Semilla ' + (state.seed >>> 0)
  );
}

export const timeattack = {
  id: 'timeattack',
  label: 'Contrarreloj',
  createRun() {
    return ensureRun(null);
  },
  createSeed() { return Math.floor(Math.random() * 4294967296) >>> 0; },
  buildLevel(ctx) {
    return timeAttackLevel(ctx.seed);
  },
  onStart({ game, run, persistence, reset }) {
    const state = ensureRun(run);
    state.seed = game.level?.seed ?? state.seed;
    state.started = false;
    state.timeLimit = TIMEATTACK_SECONDS;
    state.timeLeft = TIMEATTACK_SECONDS;
    state.totalBlocks = Math.max(
      Number(game.level?.totalBlocks) || 0,
      countAliveBlocks(game),
    );
    state.blocksDestroyed = 0;
    state.timedOut = false;
    state.finished = false;
    state.recorded = false;
    state.penalized = 0;
    if (reset && !state.counted) {
      state.counted = true;
      persistence.saveMode(
        'timeattackRuns',
        (Number(persistence.readMode('timeattackRuns', 0)) || 0) + 1,
      );
    }
  },
  onTick({ game, run, stateBefore, cinematicBefore }, dt) {
    const state = ensureRun(run);
    state.blocksDestroyed = Math.max(state.blocksDestroyed || 0, destroyedBlocks(game, state));
    if (state.finished || cinematicBefore) return;
    if (stateBefore === 'play') state.started = true;
    if (!state.started || !['ready', 'play'].includes(stateBefore)) return;
    state.timeLeft = state.timeLeft <= dt + 1e-8 ? 0 : state.timeLeft - dt;
    if (state.timeLeft > 0 || game.state === 'clear' || game.state === 'over') return;
    state.timedOut = true;
    state.finished = true;
    finishGame(game);
  },
  onClear({ game, run }) {
    const state = ensureRun(run);
    state.blocksDestroyed = Math.max(state.blocksDestroyed || 0, destroyedBlocks(game, state));
    state.finished = true;
  },
  onOver({ game, run }) {
    const state = ensureRun(run);
    state.blocksDestroyed = Math.max(state.blocksDestroyed || 0, destroyedBlocks(game, state));
    state.finished = true;
  },
  hud({ game, run }) {
    const state = ensureRun(run);
    return {
      modeLabel: 'CONTRARRELOJ',
      rightLabel: 'TIEMPO RESTANTE',
      rightValue: formatClock(state.timeLeft),
      urgent: state.timeLeft <= 15,
      levelLabel:
        'BLOQUES ' +
        String(state.blocksDestroyed).padStart(2, '0') +
        ' / ' +
        String(state.totalBlocks || Math.max(1, game.blocks?.length || 0)).padStart(2, '0'),
    };
  },
  result({ phase, run }) {
    const state = ensureRun(run);
    if (phase === 'over')
      return {
        done: true,
        title: state.timedOut ? 'TIEMPO AGOTADO' : 'FIN DE PARTIDA',
        subtitle: 'CONTRARRELOJ · SEMILLA ' + state.seed,
      };
    return {
      done: true,
      title: 'MAPA COMPLETADO',
      subtitle: 'CONTRARRELOJ · SEMILLA ' + state.seed,
    };
  },
  summary,
  record({ game, run, persistence }) {
    const state = ensureRun(run);
    if (state.recorded || !run || !['clear','over'].includes(game.state)) return;
    state.blocksDestroyed = Math.max(state.blocksDestroyed || 0, destroyedBlocks(game, state));
    const best = Math.max(
      Number(persistence.readMode('timeattackBest', 0)) || 0,
      state.blocksDestroyed,
    );
    persistence.saveMode('timeattackBest', best);
    const stats = persistence.readMode('timeattackStats', {}) || {};
    const next = {
      runs: Number(stats.runs) || 0,
      clear: Number(stats.clear) || 0,
      over: Number(stats.over) || 0,
      blocks: Number(stats.blocks) || 0,
      bestScore: Number(stats.bestScore) || 0,
      bestBlocks: Number(stats.bestBlocks) || 0,
      lastSeed: Number(stats.lastSeed) || 0,
      penalized: Number(stats.penalized) || 0,
      bestFastClear: Number(stats.bestFastClear) || 0,
    };
    // Among completed maps, prefer more blocks, then lower effective time.
    // Keep old records valid: the new tie-break fields are optional.
    if (Number.isFinite(stats.bestClearTime) && Number.isFinite(stats.bestClearBlocks)) {
      next.bestClearTime = stats.bestClearTime;
      next.bestClearBlocks = stats.bestClearBlocks;
    }
    if (game.state === 'clear') {
      const elapsed = Math.max(0, TIMEATTACK_SECONDS - state.timeLeft);
      if (next.bestClearTime === undefined || state.blocksDestroyed > next.bestClearBlocks ||
          (state.blocksDestroyed === next.bestClearBlocks && elapsed < next.bestClearTime)) {
        next.bestClearTime = elapsed;
        next.bestClearBlocks = state.blocksDestroyed;
      }
    }
    next.runs += 1;
    if (state.timedOut || game.state === 'over') next.over += 1;
    else next.clear += 1;
    next.blocks += state.blocksDestroyed;
    next.bestScore = Math.max(next.bestScore, game.score || 0);
    next.bestBlocks = Math.max(next.bestBlocks, state.blocksDestroyed);
    next.lastSeed = state.seed >>> 0;
    next.penalized += state.penalized || 0;
    if (game.state === 'clear' && TIMEATTACK_SECONDS - state.timeLeft < 60) next.bestFastClear = 1;
    state.recorded = persistence.saveMode('timeattackStats', next);
  },
  pauseDescription({ run, persistence }) {
    const state = ensureRun(run);
    return (
      'Tiempo restante: ' +
      formatClock(state.timeLeft) +
      ' · Bloques: ' +
      state.blocksDestroyed +
      ' / ' +
      state.totalBlocks +
      ' · Mejor marca: ' +
      (Number(persistence.readMode('timeattackBest', 0)) || 0)
    );
  },
  retryLevel() {
    return 1;
  },
  retryLabel() {
    return 'JUGAR DE NUEVO';
  },
  nextAction({ begin }) {
    return { label: 'JUGAR DE NUEVO', action: () => begin(1, 'timeattack') };
  },
  restart({ begin }) {
    begin(1, 'timeattack');
    return true;
  },
  enginePolicy() {
    return {
      lifeCost: 0,
      excludedPowers: ['life', 'skip'],
      onLoss(game) {
        const run = game?.sessionRun;
        if (!run || run.finished) return;
        run.timeLeft = Math.max(0, run.timeLeft - TIMEATTACK_LOSS_PENALTY);
        run.penalized = (run.penalized || 0) + TIMEATTACK_LOSS_PENALTY;
        run.blocksDestroyed = destroyedBlocks(game, run);
        if (run.timeLeft <= 0) {
          run.timedOut = true;
          run.finished = true;
          finishGame(game);
        }
      },
    };
  },
  countsElapsedTime: false,
  recordDuringPlay: false,
};
