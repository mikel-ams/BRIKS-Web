const GAME_SCREENS = new Set(['game', 'paused', 'clear', 'over', 'transition']);

export function createRouter({ body = document.body, hide = () => {} } = {}) {
  let screen = 'boot';
  return {
    get screen() {
      return screen;
    },
    go(next, payload) {
      hide();
      screen = next;
      if (next !== 'generating')
        body.dataset.mode = GAME_SCREENS.has(next) ? 'game' : 'menu';
      return typeof payload === 'function' ? payload(screen) : payload;
    },
  };
}
