import { t } from '../i18n/t.js';
// Lightweight lifecycle monitor. Never repairs caches or reloads automatically.
import { bounded } from './update.js';
export const UPDATE_INTERVAL = 10 * 60 * 1000;
export const RESUME_INTERVAL = 60 * 1000;
export function monitorUpdates({
  nav = navigator,
  loc = location,
  doc = document,
  win = window,
  onState = () => {},
  now = Date.now,
  checkMs = 20000,
  resumeMs = RESUME_INTERVAL,
  intervalMs = UPDATE_INTERVAL,
} = {}) {
  const sw = nav.serviceWorker;
  if (!sw) return { check: async () => {}, dispose() {} };
  let reg,
    candidate,
    inFlight,
    last = -Infinity,
    disposed = false;
  let controller = sw.controller,
    changed = false;
  const publish = () => {
    if (!disposed)
      onState({
        waiting: sw.controller ? reg?.waiting || null : null,
        changed,
      });
  };
  const observeCandidate = () => {
    const next = reg?.installing;
    if (next !== candidate) {
      candidate?.removeEventListener?.('statechange', publish);
      candidate = next;
      candidate?.addEventListener?.('statechange', publish);
    }
    publish();
  };
  const observe = (next) => {
    if (next !== reg) {
      reg?.removeEventListener?.('updatefound', observeCandidate);
      reg = next;
      reg?.addEventListener?.('updatefound', observeCandidate);
    }
    observeCandidate();
  };
  function check(force = false) {
    if (disposed || doc.hidden || nav.onLine === false)
      return Promise.resolve();
    if (inFlight) return inFlight;
    if (!force && now() - last < resumeMs) {
      publish();
      return Promise.resolve();
    }
    last = now();
    inFlight = (async () => {
      try {
        const current = await bounded(
          () => sw.getRegistration(loc.href),
          checkMs,
        );
        if (disposed) return;
        observe(current);
        // A downloaded release or ongoing install needs no extra request.
        if (
          reg &&
          !reg.waiting &&
          !reg.installing &&
          reg.active?.state !== 'activating'
        ) {
          await bounded(() => reg.update(), checkMs);
          if (!disposed) observeCandidate();
        }
      } catch (e) {
        if (!disposed) console.debug(t('s0011'), e?.code || e?.name);
      } finally {
        inFlight = null;
      }
    })();
    return inFlight;
  }
  const resume = () => {
    if (!doc.hidden) void check();
  };
  const online = () => {
    last = -Infinity;
    void check(true);
  };
  const control = () => {
    if (controller && sw.controller && controller !== sw.controller)
      changed = true;
    const first = !controller && sw.controller;
    controller = sw.controller;
    publish();
    if (first) void check(true);
  };
  doc.addEventListener('visibilitychange', resume);
  win.addEventListener('focus', resume);
  win.addEventListener('pageshow', resume);
  win.addEventListener('online', online);
  sw.addEventListener('controllerchange', control);
  const timer = setInterval(resume, intervalMs);
  void check(true);
  return {
    check,
    dispose() {
      disposed = true;
      clearInterval(timer);
      doc.removeEventListener('visibilitychange', resume);
      win.removeEventListener('focus', resume);
      win.removeEventListener('pageshow', resume);
      win.removeEventListener('online', online);
      sw.removeEventListener('controllerchange', control);
      reg?.removeEventListener?.('updatefound', observeCandidate);
      candidate?.removeEventListener?.('statechange', publish);
    },
  };
}

// Explicit user request, from a safe menu only. Resolve only after the requested worker controls this page.
export function applyWaiting(worker, sw = navigator.serviceWorker, ms = 20000) {
  if (!worker)
    return Promise.reject(
      Object.assign(new Error(t('s0012')), { code: 'NO_UPDATE' }),
    );
  if (sw.controller === worker) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const channel = new MessageChannel();
    let finished = false,
      timer;
    const finish = (err) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      sw.removeEventListener('controllerchange', control);
      channel.port1.onmessage = null;
      channel.port1.close();
      channel.port2.close();
      err ? reject(err) : resolve();
    };
    const fail = (code, message) =>
      finish(Object.assign(new Error(message), { code }));
    const control = () => {
      if (sw.controller === worker) finish();
    };
    sw.addEventListener('controllerchange', control);
    channel.port1.onmessage = (e) => {
      if (e.data?.ok === false)
        fail(
          e.data.code || 'ACTIVATION_FAILED',
          e.data.code === 'OTHER_WINDOWS' ? t('s0013') : t('s0014'),
        );
      else control();
    };
    timer = setTimeout(() => fail('TIMEOUT', t('s0015')), ms);
    try {
      worker.postMessage(
        { type: 'BRIKS_ACTIVATE', expiresAt: Date.now() + ms },
        [channel.port2],
      );
      control();
    } catch (e) {
      finish(e);
    }
  });
}
