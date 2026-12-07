import { t } from '../i18n/t.js';
import { monitorUpdates, applyWaiting } from '../core/auto-update.js';
// The update affordance lives inside Home, never over a running match.
export function initAutoUpdate({
  beforeApply = () => true,
  reload = () => location.reload(),
} = {}) {
  const banner = document.getElementById('homeUpdate');
  const button = document.getElementById('applyUpdate');
  const summary = document.getElementById('updateSummary');
  const modal = document.getElementById('applyUpdateDialog');
  const status = document.getElementById('applyUpdateStatus');
  const close = document.getElementById('closeApplyUpdate');
  if (!navigator.serviceWorker || !window.isSecureContext) return;
  let state = { waiting: null, changed: false },
    applying = false;
  const monitor = monitorUpdates({
    onState: (next) => {
      state = next;
      banner.hidden = !next.waiting && !next.changed;
      button.textContent = next.changed ? 'RECARGAR BRIKS' : t('s0177');
      summary.textContent = next.changed ? t('s0178') : t('s0179');
    },
  });
  modal.addEventListener('cancel', (e) => {
    if (applying) e.preventDefault();
  });
  close.onclick = () => {
    if (!applying) modal.close();
  };
  button.onclick = async () => {
    if (
      applying ||
      banner.hidden ||
      document.getElementById('menu').hidden ||
      document.getElementById('screen').hidden ||
      document.getElementById('settings').open ||
      document.body.dataset.mode !== 'menu'
    )
      return;
    const target = state.waiting;
    applying = true;
    close.hidden = true;
    status.textContent = t('s0180');
    modal.showModal();
    try {
      if (!beforeApply())
        throw new Error(
          'No se pudo guardar el progreso. Libera espacio de almacenamiento y vuelve a intentarlo.',
        );
      if (!state.changed) await applyWaiting(target);
      // Only this explicit Home action can reload the document.
      reload();
    } catch (e) {
      applying = false;
      status.textContent =
        e.message || 'No se pudo activar. Cierra BRIKS y vuelve a abrirlo.';
      close.hidden = false;
      close.focus();
      void monitor.check();
    }
  };
  return monitor;
}
