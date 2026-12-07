export function createSession(getGame = () => null) {
  return {
    active: false,
    mode: 'campaign',
    level: 1,
    run: null,
    get lives() {
      return getGame()?.lives ?? 0;
    },
    get score() {
      return getGame()?.score ?? 0;
    },
    get sessionScore() {
      return getGame()?.score ?? 0;
    },
  };
}

export function startSession(session, { mode, level, reset = true, createRun }) {
  if (reset || !session.active || session.mode !== mode)
    session.run = createRun?.({ mode, level }) ?? null;
  session.active = true;
  session.mode = mode;
  session.level = level;
  // The game engine owns score and lives; expose them without a second copy.
  return session;
}

export function endSession(session) {
  session.active = false;
  return {
    mode: session.mode,
    level: session.level,
    lives: session.lives,
    score: session.score,
    sessionScore: session.sessionScore,
  };
}
