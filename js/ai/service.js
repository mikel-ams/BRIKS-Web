import { endlessLevel } from './endless.js';
let serial = 0;
export async function prepareEndless(n, seed, skill, { signal } = {}) {
  signal?.throwIfAborted();
  let worker;
  try {
    if (typeof Worker === 'undefined') throw Error('Worker no disponible');
    worker = new Worker(new URL('./worker.js', import.meta.url), {
      type: 'module',
    });
    const id = ++serial;
    return await new Promise((resolve, reject) => {
      const cleanup = () => {
        clearTimeout(timer);
        worker.removeEventListener('message', message);
        worker.removeEventListener('error', error);
        signal?.removeEventListener('abort', abort);
      };
      const finish = (fn, value) => {
        cleanup();
        fn(value);
      };
      const message = (e) => {
        if (e.data?.id !== id) return;
        e.data.error
          ? finish(reject, Error(e.data.error))
          : finish(resolve, e.data.level);
      };
      const error = (e) => finish(reject, Error(e.message || 'Worker'));
      const abort = () => finish(reject, signal.reason);
      const timer = setTimeout(
        () => finish(reject, Error('Worker timeout')),
        2500,
      );
      worker.addEventListener('message', message);
      worker.addEventListener('error', error);
      signal?.addEventListener('abort', abort, { once: true });
      if (signal?.aborted) {
        abort();
        return;
      }
      try {
        worker.postMessage({ id, n, seed, skill });
      } catch (e) {
        finish(reject, e);
      }
    });
  } catch (e) {
    worker?.terminate();
    worker = null;
    signal?.throwIfAborted();
    await new Promise((resolve) => setTimeout(resolve, 0));
    signal?.throwIfAborted();
    return endlessLevel(n, seed, skill);
  } finally {
    worker?.terminate();
  }
}
