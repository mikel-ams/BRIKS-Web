import { t } from './i18n/t.js';
import { normalizeSettings } from './core/settings-schema.js';
import { read } from './core/storage.js';
const initial = normalizeSettings(read('settings', {}));
document.body.dataset.uiTheme = initial.theme;
document.body.dataset.palette = initial.palette;
document
  .querySelector('meta[name="theme-color"]')
  ?.setAttribute('content', initial.theme === 'light' ? '#f6f8fe' : '#101321');
// Load the requested typography after SW registration so successful online requests can be cached.
function loadFont() {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href =
    'https://fonts.googleapis.com/css2?family=Stack+Sans+Notch:wght@200..700&display=swap';
  link.media = 'print';
  link.onload = () => {
    link.media = 'all';
  };
  document.head.append(link);
}
const text = document.getElementById('loadText'),
  retry = document.getElementById('retry');
retry.onclick = () => location.reload();
async function boot() {
  try {
    if ('serviceWorker' in navigator && window.isSecureContext) {
      try {
        const sw = navigator.serviceWorker;
        const registration = sw.register('./sw.js', { updateViaCache: 'none' });
        // Existing installations need not wait for the network to open the game.
        if (sw.controller) registration.catch((e) => console.warn('PWA', e));
        else {
          let timer, listener;
          try {
            await Promise.race([
              new Promise((resolve, reject) => {
                listener = () => {
                  if (sw.controller) resolve();
                };
                sw.addEventListener('controllerchange', listener);
                registration.then(listener, reject);
                listener();
              }),
              new Promise((resolve) => {
                timer = setTimeout(resolve, 2500);
              }),
            ]);
          } finally {
            clearTimeout(timer);
            if (listener) sw.removeEventListener('controllerchange', listener);
          }
        }
      } catch (e) {
        console.warn('PWA', e);
      }
    }
    loadFont();
    const { start } = await import('./main.js');
    await start();
  } catch (e) {
    console.error(e);
    text.textContent = t('s0010');
    retry.hidden = false;
  }
}
boot();
