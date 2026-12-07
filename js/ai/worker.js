import { endlessLevel } from './endless.js';
self.onmessage = ({ data }) => {
  try {
    self.postMessage({
      id: data.id,
      level: endlessLevel(data.n, data.seed, data.skill),
    });
  } catch (e) {
    self.postMessage({ id: data.id, error: String(e) });
  }
};
