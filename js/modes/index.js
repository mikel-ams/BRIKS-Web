import { bossrush } from './bossrush.js';
import { campaign } from './campaign.js';
import { endless } from './endless.js';
import { marathon } from './marathon.js';
import { timeattack } from './timeattack.js';

import { ghost } from './ghost.js';
import { daily } from './daily.js';
export const MODES = Object.freeze({ campaign, endless, marathon, timeattack, daily, bossrush, ghost });
export function getMode(id) {
  const mode = Object.hasOwn(MODES, id) ? MODES[id] : null;
  if (!mode) throw new Error('Modo de juego desconocido: ' + id);
  return mode;
}
