import { t } from '../i18n/t.js';
import { refreshApp } from '../core/update.js';
const messages = {
  checking: t('s0296'),
  installing: t('s0297'),
  repairing: t('s0298'),
};
export function bindUpdateUI({
  button,
  cancel,
  status,
  progress,
  modal,
  before = () => {},
  refresh = refreshApp,
}) {
  let active = null;
  const idle = () => {
    button.disabled = false;
    cancel.hidden = true;
    progress.hidden = true;
  };
  const stop = () => {
    if (!active) return;
    const operation = active;
    active = null;
    operation.abort();
    idle();
    status.textContent = t('s0299');
  };
  button.onclick = async () => {
    if (active) return;
    const operation = new AbortController();
    active = operation;
    button.disabled = true;
    cancel.hidden = false;
    progress.hidden = false;
    status.textContent = messages.checking;
    try {
      before();
      await refresh(undefined, undefined, {
        signal: operation.signal,
        onStage: (stage) => {
          if (active === operation)
            status.textContent = messages[stage] || messages.checking;
        },
      });
      if (active === operation) status.textContent = t('s0300');
    } catch (e) {
      if (active === operation) {
        if (!e?.code) console.warn(t('s0301'), e);
        status.textContent = [
          'WAITING_VERSION',
          'TIMEOUT',
          'OFFLINE',
          'UNAVAILABLE',
          'INSTALL_FAILED',
          'REPAIR_FAILED',
          'CANCELLED',
        ].includes(e?.code)
          ? e.message
          : t('s0302');
      }
    } finally {
      if (active === operation) {
        active = null;
        idle();
      }
    }
  };
  cancel.onclick = () => {
    stop();
    button.focus?.({ preventScroll: true });
  };
  modal.addEventListener('close', stop);
  return { cancel: stop };
}
