import { t } from '../i18n/t.js';
// A reset generation prevents an older open tab from saving stale progress.
export const RESET_KEY = 'briks.resetGeneration';
export const newGeneration = () => JSON.stringify(Date.now() + ':' + Math.random());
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
    store.setItem(RESET_KEY, newGeneration());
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
const failures = new Set();
export const storageFailures = () => [...failures];
function notify() {
  if (typeof globalThis.dispatchEvent === 'function')
    globalThis.dispatchEvent(new Event('briks:storage'));
}
function fail(operation, key, error) {
  const id = operation + ':' + key;
  if (!failures.has(id)) { failures.add(id); notify(); }
  report(operation, key, error);
}
function recovered(operation, key) {
  const id = operation + ':' + key;
  reported.delete(id);
  if (failures.delete(id)) notify();
}
function report(operation, key, error) {
  const id = operation + ':' + key;
  if (reported.has(id)) return;
  reported.add(id);
  console.warn('BRIKS: error de almacenamiento', operation, key, error);
}
export function read(key, fallback) {
  try {
    const v = localStorage.getItem('briks.' + key);
    const value = v === null ? fallback : JSON.parse(v);
    recovered('read', key);
    return value;
  } catch (e) {
    fail('read', key, e);
    return fallback;
  }
}
export function write(key, value) {
  try {
    if (generation(localStorage) !== initialGeneration) {
      fail('write', key, new Error('Sesión invalidada'));
      return false;
    }
    const encoded = JSON.stringify(value);
    // One immediate retry of the same serialized value, never a delayed stale write.
    try { localStorage.setItem('briks.' + key, encoded); }
    catch (error) {
      if (generation(localStorage) !== initialGeneration) throw error;
      localStorage.setItem('briks.' + key, encoded);
    }
    recovered('write', key);
    recovered('read', key);
    return true;
  } catch (e) {
    fail('write', key, e);
    return false;
  }
}
