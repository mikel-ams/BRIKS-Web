import { validModeSave } from '../core/mode-data.js';
import { read, write } from '../core/storage.js';

// Persistence adapter for application data. Keep the storage keys and codec in
// core/storage.js so existing player saves remain readable.
export function createPersistence(storage = { read, write }) {
  let dirty = true;
  let restoring = false;
  const save = (key, value) => (restoring ? false : storage.write(key, value));
  return {
    read: (...args) => storage.read(...args),
    save,
    readMode(key, fallback) {
      const value = storage.read(key, fallback);
      return validModeSave(key, value) ? value : fallback;
    },
    saveMode(key, value) {
      return validModeSave(key, value) && save(key, value);
    },
    saveProgress: (value) => save('progress', value),
    saveRecords: (value) => save('records', value),
    saveBest: (value) => save('best', value),
    saveMarathonBest: (value) => save('marathonBest', value),
    saveSkill: (value) => save('skill', value),
    saveEndlessProfile: (value) => save('endlessProfile', value),
    saveEndlessBest: (value) => save('endlessBest', value),
    saveEndlessSeedMode: (value) => save('endlessSeedMode', value),
    saveLastEndlessSeed: (value) => save('lastEndlessSeed', value),
    saveSettings: (value) => save('settings', value),
    saveArcade: (value) => save('arcade', value),
    saveTelemetry: (value) => save('telemetry', value),
    markDirty() {
      dirty = true;
    },
    clearDirty() {
      dirty = false;
    },
    setRestoring(value) {
      restoring = !!value;
    },
    get dirty() {
      return dirty;
    },
    get restoring() {
      return restoring;
    },
  };
}

export const persistence = createPersistence();
