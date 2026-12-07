import { t } from '../i18n/t.js';
import { RHYTHM, MUTATORS } from '../ai/endless.js';
import { BOSSES, createBoss } from '../game/bosses.js';
import { CHAPTERS, levelName } from '../game/levels.js';
import { localityFor } from '../render/skyline.js';
import { LOCALITIES } from '../render/atlas.js';
let timer;
export function announce(level, mode, phase = 0) {
  const el = document.getElementById('chapterIntro');
  clearTimeout(timer);
  el.hidden = false;
  el.classList.remove('show');
  el.classList.toggle('phase-intro', !!phase);
  el.classList.toggle('boss-intro', level.boss && !phase);
  if (mode === 'timeattack' || mode === 'daily') {
    const place = LOCALITIES[localityFor({ level })]?.name || '';
    el.querySelector('small').textContent = mode === 'daily' ? (level.archive ? 'RETO HISTÓRICO · ' : 'RETO DIARIO · ') + level.date : 'CONTRARRELOJ';
    el.querySelector('strong').textContent = place.toUpperCase();
    el.querySelector('span').textContent = mode === 'daily' ? (level.archive ? 'ARCHIVO · UTC' : 'UNA OPORTUNIDAD · UTC') : '120 SEGUNDOS · SEMILLA ' + level.seed;
    void el.offsetWidth; el.classList.add('show');
    timer = setTimeout(() => { el.hidden = true; }, 1900);
    return;
  }
  el.querySelector('small').textContent =
    (mode === 'ghost' ? 'FANTASMA' : mode === 'bossrush' ? 'BOSS RUSH' : mode === 'marathon'
      ? 'MODO MARATHON'
      : mode === 'endless'
        ? 'INFINITO'
        : t('s0107') + String(level.ch + 1).padStart(2, '0')) +
    (mode === 'bossrush' ? ' / JEFE ' + String(level.ch+1).padStart(2,'0') + ' / 10' : ' / NIVEL ' + String(level.n).padStart(2, '0'));
  el.querySelector('strong').textContent = level.boss
    ? phase
      ? 'FASE ' + phase
      : BOSSES[level.ch].name
    : mode === 'marathon'
      ? 'RESISTENCIA SIN FIN'
      : mode === 'endless'
        ? level.pattern.toUpperCase()
        : levelName(level.n).toUpperCase();
  el.querySelector('span').textContent = level.boss
    ? phase
      ? t('s0181')
      : BOSSES[level.ch].rule +
        ' · ' +
        createBoss(level.ch, level.n).max +
        ' HP'
    : mode === 'marathon'
      ? 'LAS FILAS SE RECONSTRUYEN'
      : mode === 'endless'
        ? RHYTHM[level.rhythm] + ' · ' + MUTATORS[level.mutator]
        : CHAPTERS[level.ch].toUpperCase();
  const place = LOCALITIES[localityFor({ level })]?.name;
  if (place && (mode !== 'campaign' || level.boss))
    el.querySelector('span').textContent =
      (mode === 'campaign' ? levelName(level.n) : place).toUpperCase() +
      ' · ' +
      el.querySelector('span').textContent;
  void el.offsetWidth;
  el.classList.add('show');
  timer = setTimeout(
    () => {
      el.hidden = true;
    },
    phase ? 1100 : level.boss ? 3200 : 1900,
  );
}
export function dismissIntro() {
  clearTimeout(timer);
  document.getElementById('chapterIntro').hidden = true;
}
