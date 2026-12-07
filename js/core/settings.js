import { persistence } from '../app/persistence.js';
import { normalizeSettings, validSetting } from './settings-schema.js';
export const settings = normalizeSettings(persistence.read('settings', {}));
export function set(k, v) {
  if (!validSetting(k, v)) return false;
  settings[k] = k === 'trail' ? 'classic' : v;
  return persistence.saveSettings(settings);
}
