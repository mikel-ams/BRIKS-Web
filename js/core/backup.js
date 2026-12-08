import { RESET_KEY, newGeneration } from './storage.js';
import { MODE_SAVE_KEYS, validModeSave } from './mode-data.js';
import { t } from '../i18n/t.js';
import { normalizeTelemetry } from '../game/telemetry.js';
import { settingsPatch } from './settings-schema.js';
import { normalize } from '../game/arcade.js';
const keys = [
  'settings',
  'progress',
  'records',
  'best',
  'skill',
  'endlessProfile',
  'endlessBest',
  'marathonBest',
  'endlessSeedMode',
  'lastEndlessSeed',
  'arcade',
  'telemetry',
  ...MODE_SAVE_KEYS,
];
const object = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const finite = (v, min = 0, max = 1e12) =>
  typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
export function makeBackup(store = localStorage) {
  const data = {};
  for (const k of keys) {
    const v = store.getItem('briks.' + k);
    if (v !== null) {
      try {
        data[k] = JSON.parse(v);
      } catch (e) {
        console.warn(t('s0016'), k, e);
      }
    }
  }
  return { format: 'briks-save', version: 1, data };
}
export function validateBackup(b) {
  if (
    !object(b) ||
    b.format !== 'briks-save' ||
    b.version !== 1 ||
    !object(b.data) ||
    !Object.keys(b.data).length
  )
    throw Error(t('s0017'));
  const d = b.data,
    out = {};
  for (const [k, v] of Object.entries(d)) {
    if (!keys.includes(k)) continue;
    let ok = false;
    switch (k) {
      case 'settings':
        ok = object(v);
        if (ok) {
          out[k] = settingsPatch(v);
          ok = Object.keys(out[k]).length > 0;
        }
        break;
      case 'progress':
        ok = Number.isInteger(v) && finite(v, 1, 100);
        break;
      case 'records':
        ok =
          object(v) &&
          Object.entries(v).every(
            ([n, r]) =>
              /^\d+$/.test(n) &&
              Number.isInteger(+n) &&
              finite(+n, 1, 100) &&
              Number.isInteger(r) &&
              finite(r, 0, 3),
          );
        break;
      case 'best':
      case 'endlessBest':
      case 'marathonBest':
        ok = finite(v);
        break;
      case 'skill':
        ok = finite(v, 0, 1);
        break;
      case 'lastEndlessSeed':
        ok = Number.isInteger(v) && finite(v, 0, 4294967295);
        break;
      case 'endlessSeedMode':
        ok = ['adaptive', 'fixed'].includes(v);
        break;
      case 'endlessProfile':
        ok =
          object(v) &&
          Object.entries(v).every(
            ([m, o]) =>
              ['fixed', 'adaptive'].includes(m) &&
              object(o) &&
              Object.values(o).every((x) => finite(x)),
          );
        break;
      case 'telemetry':
        ok = object(v);
        if (ok) out[k] = normalizeTelemetry(v);
        break;
      case 'arcade':
        ok = object(v);
        if (ok) out[k] = normalize(v);
        break;
      default:
        ok = validModeSave(k, v);
        break;
    }
    if (!ok) throw Error(t('s0018') + k);
    if (!(k in out)) out[k] = v;
  }
  if (!Object.keys(out).length) throw Error(t('s0019'));
  return out;
}
export const RECOVERY_KEY = 'briks.recovery';
export function recoveryBackup(store = localStorage) {
  const raw = store.getItem(RECOVERY_KEY);
  if (raw === null) return null;
  const snapshot = JSON.parse(raw),
    data = {};
  if (!object(snapshot)) throw Error(t('s0020'));
  for (const k of keys) {
    if (typeof snapshot[k] === 'string') {
      try {
        data[k] = JSON.parse(snapshot[k]);
      } catch (e) {
        console.warn('BRIKS: dato anterior ilegible', k, e);
      }
    }
  }
  return Object.keys(data).length
    ? { format: 'briks-save', version: 1, data }
    : null;
}
export function restoreBackup(b, store = localStorage) {
  const data = validateBackup(b);
  const previous = new Map(
    Object.keys(data).map((k) => [k, store.getItem('briks.' + k)]),
  );
  const snapshot = Object.fromEntries(
    keys.map((k) => [k, store.getItem('briks.' + k)]),
  );
  // Persist a recovery snapshot before modifying any live data. Abort on quota errors.
  try {
    store.setItem(RECOVERY_KEY, JSON.stringify(snapshot));
  } catch (e) {
    throw Error(t('s0021'), { cause: e });
  }
  const previousGeneration = store.getItem(RESET_KEY);
  try {
    for (const [k, v] of Object.entries(data)) {
      let value = v;
      if (k === 'settings') {
        let saved = {};
        try {
          saved = JSON.parse(previous.get(k) || '{}');
        } catch (e) {
          console.warn('BRIKS: ajustes anteriores ilegibles', e);
        }
        value = { ...settingsPatch(saved), ...v };
      }
      store.setItem('briks.' + k, JSON.stringify(value));
    }
    // Invalidate all live sessions only after the restored data is complete.
    store.setItem(RESET_KEY, newGeneration());
  } catch (e) {
    let rollbackFailed = false;
    for (const [k, v] of previous) {
      try {
        if (v === null) store.removeItem('briks.' + k);
        else store.setItem('briks.' + k, v);
      } catch (err) {
        rollbackFailed = true;
        console.error('BRIKS: error recuperando', k, err);
      }
    }
    try {
      if (store.getItem(RESET_KEY) !== previousGeneration) {
        if (previousGeneration === null) store.removeItem(RESET_KEY);
        else store.setItem(RESET_KEY, previousGeneration);
      }
    } catch { rollbackFailed = true; }
    throw Error(
      rollbackFailed
        ? t('s0022')
        : 'No se pudo guardar la copia. Se conservaron los datos anteriores.',
      { cause: e },
    );
  }
  return data;
}
