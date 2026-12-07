import { t } from '../i18n/t.js';
import { localityFor } from '../render/skyline.js';
import { LOCALITIES } from '../render/atlas.js';
export const INPUT_TIPS = {
  keyboard: [
    'Espacio para lanzar; ← → para mover la barra.',
    'Usa ← → o A y D para mover la barra.',
  ],
  touch: [
    'Desliza el dedo para mover; toca para lanzar.',
    'Mueve la barra deslizando el dedo.',
  ],
  mouse: ['Arrastra para mover; haz clic para lanzar.', t('s0262')],
  gamepad: [
    'Pulsa A para lanzar; usa el stick o la cruceta.',
    'Mueve la barra con el stick o la cruceta.',
  ],
};
export const POWER_TIPS = {
  wide: t('s0263'),
  small: t('s0264'),
  multi: t('s0265'),
  slow: 'Lenta: reduce la velocidad de la bola.',
  fast: t('s0266'),
  sticky: t('s0267'),
  laser: t('s0268'),
  fire: 'Fuego: la bola atraviesa los bloques.',
  blast: t('s0269'),
  life: t('s0270'),
  shield: 'Escudo: protege frente a una amenaza.',
  skip: 'Salto: avanza de nivel; tiene excepciones.',
  thunder: 'Rayo: alcanza bloques en hasta tres columnas.',
  ballBig: t('s0271'),
  ballSmall: t('s0272'),
  cannon: t('s0273'),
  drain: t('s0274'),
  invert: 'Inverso: intercambia izquierda y derecha.',
  freeze: 'Bloqueo: inmoviliza la barra brevemente.',
};
export const FACTS = {
  havana: t('s0275'),
  ny: t('s0276'),
  sf: 'San Francisco: el Golden Gate es un puente colgante.',
  rio: t('s0277'),
  mexico: t('s0278'),
  ba: 'Buenos Aires: el Obelisco se alza en la avenida 9 de Julio.',
  toronto: 'Toronto: la Torre CN domina su horizonte.',
  chicago: 'Chicago: Cloud Gate refleja los rascacielos.',
  seattle: 'Seattle: la Space Needle tiene un mirador circular.',
  machu: 'Machu Picchu: las terrazas siguen la ladera andina.',
  paris: t('s0279'),
  london: 'Londres: Big Ben es el nombre de la gran campana.',
  rome: 'Roma: el Coliseo era un anfiteatro.',
  barcelona: t('s0280'),
  amsterdam: t('s0281'),
  venice: 'Venecia: el Rialto cruza el Gran Canal.',
  athens: t('s0282'),
  berlin: t('s0283'),
  prague: 'Praga: el puente de Carlos cruza el Moldava.',
  istanbul: t('s0284'),
  tokyo: 'Tokio: la Torre de Tokio tiene estructura reticulada.',
  beijing: t('s0285'),
  hk: t('s0286'),
  singapore: 'Singapur: Marina Bay Sands tiene tres torres.',
  dubai: t('s0287'),
  giza: t('s0288'),
  cape: t('s0289'),
  sydney: t('s0290'),
  bangkok: t('s0291'),
  kyoto: 'Kioto: Higashiyama conserva calles tradicionales.',
};
export const MODES = {
  campaign: t('s0292'),
  endless: 'Infinito: el escenario cambia cada diez niveles.',
  marathon: 'Modo Marathon: resiste mientras aparecen nuevas filas.',
  bossrush: 'Boss Rush: las vidas y la puntuación se conservan entre jefes.',
  daily: 'Reto diario: una oportunidad por fecha UTC.',
  ghost: 'Fantasma: supera tu mejor puntuación; la barra rival no afecta a la bola.',
  timeattack: 'Contrarreloj: rompe tantos bloques como puedas antes de que el reloj llegue a cero.',
};
export const GENERAL = [
  t('s0293'),
  t('s0294'),
  'Los bloques regenerativos recuperan resistencia.',
  t('s0295'),
  'Encadena impactos para aumentar el combo.',
];
// Use simulation time, not wall time; pause/ready cannot advance the tip carousel.
export function tipFor(g, mode) {
  const controls = INPUT_TIPS[g.inputMethod] || INPUT_TIPS.keyboard;
  if (g.state === 'ready') return controls[0];
  if (g.state !== 'play') return mode === 'daily' && g.level?.archive ? 'Reto histórico: puedes repetirlo sin afectar tu racha.' : MODES[mode] || MODES.campaign;
  if (g.balls.some((b) => b.stuck)) return controls[0];
  if (g.bonusTip && g.time < g.bonusTip.until)
    return 'BONUS +' + g.bonusTip.amount + ' PUNTOS · ' + (g.bonusTip.kind === 'block' ? 'Bloque blindado' : 'Penalización recogida');
  if (g.time < (g.inputTipUntil || 0)) return controls[1];
  if (g.bossTip && g.time < g.bossTip.until) return g.bossTip.text;
  if (g.boss?.alive && Math.floor(g.time / 9) % 5 === 4)
    return 'Jefe: espalda +25 %, laterales −50 %.';
  if (g.powerTip && g.time < g.powerTip.until && POWER_TIPS[g.powerTip.type])
    return POWER_TIPS[g.powerTip.type];
  const slot = Math.floor(g.time / 9),
    phase = slot % 5,
    cycle = Math.floor(slot / 5);
  if (phase === 0) return controls[1];
  if (phase === 1) return mode === 'daily' && g.level?.archive ? 'Reto histórico: puedes repetirlo sin afectar tu racha.' : MODES[mode] || MODES.campaign;
  if (phase === 2) return FACTS[LOCALITIES[localityFor(g)]?.id] || GENERAL[0];
  if (phase === 3) {
    const keys = Object.keys(POWER_TIPS);
    return POWER_TIPS[keys[(cycle + (g.level?.n || 1) - 1) % keys.length]];
  }
  return GENERAL[cycle % GENERAL.length];
}
