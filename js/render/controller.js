import { t } from '../i18n/t.js';
import { CanvasRenderer } from './renderer.js';
// All canvas swaps follow a single path. A lost context on an obsolete canvas is ignored.
export function createRenderController({
  getCanvas,
  getRenderer,
  switchRenderer,
  pause,
  onStatus,
  onFallback,
}) {
  let staged = null;
  function swap(next, candidate) {
    const oldCanvas = getCanvas(),
      oldRenderer = getRenderer();
    oldCanvas.replaceWith(next);
    switchRenderer(next, candidate);
    try {
      oldRenderer.dispose?.();
    } catch (e) {
      console.warn(t('s0144'), e);
    }
    onStatus(candidate.name);
  }
  function activate() {
    if (!staged) return false;
    const { next, candidate } = staged;
    staged = null;
    swap(next, candidate);
    next.addEventListener(
      'webglcontextlost',
      (event) => {
        if (getCanvas() !== next) return;
        event.preventDefault();
        pause();
        const fallback = next.cloneNode(),
          renderer = new CanvasRenderer(fallback);
        swap(fallback, renderer);
        onFallback();
      },
      { once: true },
    );
    return true;
  }
  return {
    stage(next, candidate) {
      if (staged) staged.candidate.dispose?.();
      staged = { next, candidate };
    },
    activate,
  };
}
