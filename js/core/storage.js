import { t } from '../i18n/t.js';
// A reset generation prevents an older open tab from saving stale progress.
export const RESET_KEY = 'briks.resetGeneration';
function generation(store) {
  return store.getItem(RESET_KEY);
}
let initialGeneration;
try {
  initialGeneration = generation(localStorage);
} catch {
  initialGeneration = undefined;
}
export function resetData(kind, store = localStorage) {
  if (kind !== 'game' && kind !== 'all') throw new Error(t('s0023'));
  const snapshot = new Map();
  for (let i = 0; i < store.length; i++) {
    const k = store.key(i);
    if (k?.startsWith('briks.')) snapshot.set(k, store.getItem(k));
  }
  const keep = new Set(
    kind === 'game' ? ['briks.settings', 'briks.endlessSeedMode'] : [],
  );
  try {
    for (const k of snapshot.keys())
      if (!keep.has(k) && k !== RESET_KEY) store.removeItem(k);
    // Locked cosmetics are no longer available after a progress reset.
    if (kind === 'game' && snapshot.has('briks.settings')) {
      try {
        const saved = JSON.parse(snapshot.get('briks.settings'));
        if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
          saved.skin = 'classic';
          store.setItem('briks.settings', JSON.stringify(saved));
        }
      } catch (e) {
        if (!(e instanceof SyntaxError)) throw e;
      }
    }
    store.setItem(RESET_KEY, JSON.stringify(Date.now() + ':' + Math.random()));
  } catch (cause) {
    let failed = false;
    for (const [k, v] of snapshot) {
      try {
        store.setItem(k, v);
      } catch {
        failed = true;
      }
    }
    if (!snapshot.has(RESET_KEY)) {
      try {
        store.removeItem(RESET_KEY);
      } catch {
        failed = true;
      }
    }
    throw new Error(
      failed
        ? 'Restablecimiento incompleto. Comprueba tus datos antes de volver a intentarlo.'
        : 'No se pudo restablecer. Se conservaron los datos anteriores.',
      { cause },
    );
  }
}
const reported = new Set();
function report(operation, key, error) {
  const id = operation + ':' + key;
  if (reported.has(id)) return;
  reported.add(id);
  console.warn('BRIKS: error de almacenamiento', operation, key, error);
}
export function read(key, fallback) {
  try {
    const v = localStorage.getItem('briks.' + key);
    return v === null ? fallback : JSON.parse(v);
  } catch (e) {
    report('read', key, e);
    return fallback;
  }
}
export function write(key, value) {
  try {
    if (generation(localStorage) !== initialGeneration) return false;
    localStorage.setItem('briks.' + key, JSON.stringify(value));
    return true;
  } catch (e) {
    report('write', key, e);
    return false;
  }
}
