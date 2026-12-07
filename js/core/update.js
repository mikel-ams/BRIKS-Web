import { t } from '../i18n/t.js';
// Never clear localStorage, unregister the worker or reload a running game.
const error = (code, message) => Object.assign(new Error(message), { code });
const aborted = () => error('CANCELLED', t('s0024'));
const timeout = () => error('TIMEOUT', t('s0025'));
export function bounded(operation, ms, signal) {
  if (signal?.aborted) return Promise.reject(aborted());
  return new Promise((resolve, reject) => {
    const finish = (fn, value) => {
      clearTimeout(timer);
      signal?.removeEventListener('abort', cancel);
      fn(value);
    };
    const cancel = () => finish(reject, aborted());
    const timer = setTimeout(() => finish(reject, timeout()), ms);
    signal?.addEventListener('abort', cancel, { once: true });
    // The browser's update() cannot itself be aborted. Late settlements have no UI side effects.
    Promise.resolve()
      .then(() => {
        if (signal?.aborted) throw aborted();
        return operation();
      })
      .then(
        (value) => finish(resolve, value),
        (e) => finish(reject, e),
      );
  });
}
function waitForInstallation(reg, ms, signal) {
  const deadline = Date.now() + ms;
  return new Promise((resolve, reject) => {
    let timer;
    const finish = (fn, value) => {
      clearTimeout(timer);
      signal?.removeEventListener('abort', cancel);
      fn(value);
    };
    const cancel = () => finish(reject, aborted());
    function poll() {
      if (signal?.aborted) return cancel();
      if (!reg.installing && reg.active?.state !== 'activating')
        return finish(resolve);
      if (Date.now() >= deadline) return finish(reject, timeout());
      timer = setTimeout(
        poll,
        Math.min(150, Math.max(1, deadline - Date.now())),
      );
    }
    signal?.addEventListener('abort', cancel, { once: true });
    poll();
  });
}
function renew(worker, ms, signal) {
  if (signal?.aborted) return Promise.reject(aborted());
  return new Promise((resolve, reject) => {
    const channel = new MessageChannel();
    const finish = (fn, value) => {
      clearTimeout(timer);
      signal?.removeEventListener('abort', cancel);
      channel.port1.onmessage = null;
      channel.port1.close();
      channel.port2.close();
      fn(value);
    };
    const cancel = () => finish(reject, aborted());
    const timer = setTimeout(() => finish(reject, timeout()), ms);
    signal?.addEventListener('abort', cancel, { once: true });
    channel.port1.onmessage = (e) =>
      e.data?.ok === true
        ? finish(resolve)
        : finish(reject, error('REPAIR_FAILED', t('s0026')));
    channel.port1.onmessageerror = () =>
      finish(reject, error('REPAIR_FAILED', t('s0027')));
    try {
      worker.postMessage({ type: 'BRIKS_REFRESH' }, [channel.port2]);
    } catch (e) {
      finish(reject, e);
    }
  });
}
export async function refreshApp(
  nav = navigator,
  loc = location,
  {
    signal,
    onStage = () => {},
    registrationMs = 8000,
    checkMs = 20000,
    installMs = 105000,
    repairMs = 105000,
  } = {},
) {
  if (signal?.aborted) throw aborted();
  if (nav.onLine === false) throw error('OFFLINE', t('s0028'));
  const sw = nav.serviceWorker;
  if (!sw) throw error('UNAVAILABLE', t('s0029'));
  onStage('checking');
  const reg = await bounded(
    () => sw.getRegistration(loc.href),
    registrationMs,
    signal,
  );
  if (!reg) throw error('UNAVAILABLE', t('s0030'));
  // A prepared update needs no additional network activity.
  const waiting = () => error('WAITING_VERSION', t('s0031'));
  if (reg.waiting) throw waiting();
  let candidate = reg.installing;
  const found = () => {
    candidate = reg.installing || candidate;
  };
  reg.addEventListener?.('updatefound', found);
  try {
    // Join an installation already started by the automatic monitor.
    if (!reg.installing && reg.active?.state !== 'activating')
      await bounded(() => reg.update(), checkMs, signal);
    found();
    if (reg.installing || reg.active?.state === 'activating') {
      onStage('installing');
      await waitForInstallation(reg, installMs, signal);
    }
    if (candidate?.state === 'redundant' && !reg.waiting)
      throw error('INSTALL_FAILED', t('s0032'));
  } finally {
    reg.removeEventListener?.('updatefound', found);
  }
  if (signal?.aborted) throw aborted();
  if (reg.waiting) throw waiting();
  if (!reg.active) throw error('UNAVAILABLE', t('s0033'));
  // The worker may have changed during the check. Never repair a different release while this page is running.
  if (sw.controller && sw.controller !== reg.active) throw waiting();
  onStage('repairing');
  await renew(reg.active, repairMs, signal);
  return { status: 'current' };
}
