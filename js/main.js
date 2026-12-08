import { renderDailyTrophies } from './ui/daily-trophies.js';
import { rushClock } from './game/bossrush.js';
import { renderDailyCalendar } from './ui/daily-calendar.js';
import { archivedDate, calendarRecord, shiftDate, nextPendingDaily } from './game/daily-calendar.js';
import { dailyDate, dailySummary, currentStreak, dailyAvailable, readDailyResult, reconcileDaily, withDailyLock, copyDailyResult } from './game/daily.js';
import { t } from './i18n/t.js';
import { Telemetry } from './game/telemetry.js';
import { initTitleGame } from './ui/title-game.js';
import { AttractMode } from './game/attract.js';
import { ImpactTypography } from './ui/impact.js';
import { ScorePopups } from './ui/score-popups.js';
import { LifeFeedback } from './ui/hud-feedback.js';
import { dropdown } from './ui/controls.js';
import { initSettingsUI } from './ui/settings.js';
import { initAutoUpdate } from './ui/auto-update.js';
import {
  normalize,
  seedLegacy,
  evaluateExpansion,
  track,
  skinFor,
} from './game/arcade.js';
import { arcadeUI } from './ui/arcade.js';
import { openGuide } from './ui/guide.js';
import { prepareEndless } from './ai/service.js';
import { RHYTHM, MUTATORS } from './ai/endless.js';
import { announce, dismissIntro } from './ui/chapter-banner.js';
import { Game } from './engine/physics.js';
import { startRuntime } from './app/runtime.js';
import { settings, set } from './core/settings.js';
import { resetData, RESET_KEY, storageFailures } from './core/storage.js';
import { persistence } from './app/persistence.js';
import { createSession, startSession, endSession } from './app/session.js';
import { getMode } from './modes/index.js';
import { createRouter } from './app/router.js';
import { createEventHub } from './app/events.js';
import { input, activeModal } from './core/input.js';
import { Gyro } from './core/gyro.js';
import { CanvasRenderer } from './render/renderer.js';
import { getLevel, CHAPTERS, levelName } from './game/levels.js';
import { Director } from './ai/director.js';
import { stars } from './game/scoring.js';
import { ratingStars } from './ui/stars.js';
import { Audio } from './audio/chiptune.js';
import { $, hud } from './ui/hud.js';
import { showHome, hide, dialog, revealOnBoot } from './ui/menus.js';
import { VERSION } from './core/version.js';
import { createRenderController } from './render/controller.js';
export async function start() {
  const router = createRouter({ hide });
  const storageNotice = () => {
    const failed = storageFailures();
    for (const el of document.querySelectorAll('[data-storage-notice]')) {
      el.hidden = !failed.length;
      el.textContent = failed.length ? 'No se han podido guardar o leer algunos datos. Comprueba el almacenamiento del navegador y exporta una copia antes de salir.' : '';
    }
  };
  window.addEventListener('briks:storage', storageNotice);
  storageNotice();
  await withDailyLock(() => reconcileDaily(persistence));
  const [palettes, hand] = await Promise.all(
    ['data/palettes.json', 'data/levels.json'].map(async (path) => {
      let r = await fetch(path);
      if (!r.ok) throw new Error(path);
      return r.json();
    }),
  );
  let canvas = $('game'),
    renderer = new CanvasRenderer(canvas);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const gyro = new Gyro(),
    audio = new Audio(settings),
    director = new Director(persistence.read('skill', 0.4));
  let seedMode =
      persistence.read('endlessSeedMode', 'adaptive') === 'fixed'
        ? 'fixed'
        : 'adaptive',
    runSkill = director.skill,
    request = 0,
    profile = persistence.read('endlessProfile', {}) || {};
  if (typeof profile !== 'object' || Array.isArray(profile)) profile = {};
  let progress = Math.max(
      1,
      Math.min(100, Math.floor(Number(persistence.read('progress', 1)) || 1)),
    ),
    records = persistence.read('records', {}) || {},
    best = Number(persistence.read('best', 0)),
    seed = 1837,
    pausedFrom = 'ready',
    pending = null;
  if (typeof records !== 'object' || Array.isArray(records)) records = {};
  records = Object.fromEntries(
    Object.entries(records).filter(
      ([k, v]) =>
        /^(?:[1-9]|[1-9]\d|100)$/.test(k) &&
        Number.isInteger(v) &&
        v >= 0 &&
        v <= 3,
    ),
  );
  best = Number.isFinite(best) ? Math.max(0, best) : 0;
  let arcade = seedLegacy(
      normalize(persistence.read('arcade', {})),
      records,
      profile,
      best,
    ),
    toastQueue = [];
  const telemetry = new Telemetry(persistence.read('telemetry', {}));
  function saveArcade() {
    if (persistence.restoring) return;
    const failed = new Set(storageFailures());
    if (failed.has('write:settings')) persistence.saveSettings(settings);
    // Retry monotonic campaign saves using the latest durable value; never queue old snapshots.
    if (failed.has('write:progress')) {
      progress = Math.max(progress, Number(persistence.read('progress', 1)) || 1);
      persistence.saveProgress(progress);
    }
    if (failed.has('write:best')) {
      best = Math.max(best, Number(persistence.read('best', 0)) || 0);
      persistence.saveBest(best);
    }
    if (failed.has('write:records')) {
      const saved = persistence.read('records', {}) || {};
      for (const [k,v] of Object.entries(saved))
        if (/^(?:[1-9]|[1-9]\d|100)$/.test(k) && Number.isInteger(v) && v >= 0 && v <= 3)
          records[k] = Math.max(records[k] || 0, v);
      persistence.saveRecords(records);
    }
    persistence.saveTelemetry(telemetry.data);
    if (!persistence.restoring && persistence.dirty) {
      if (persistence.saveArcade(arcade)) persistence.clearDirty();
    }
  }
  function noteAchievements(items) {
    if (items.length) {
      toastQueue.push(...items);
      toastQueue = toastQueue.slice(-31);
      audio.event('achievement');
    }
  }
  function trackArcade(e, detail) {
    if (e === 'score') return;
    noteAchievements(track(arcade, e, g, session.mode, seedMode, detail));
    persistence.markDirty();
  }
  if (skinFor(settings.skin, arcade).id !== settings.skin)
    set('skin', 'classic');
  saveArcade();
  const demo = new AttractMode((level) =>
    getLevel(level, 'campaign', hand, director),
  );
  const impact = new ImpactTypography($('impactLayer'), settings);
  const scorePopups = new ScorePopups($('scoreLayer'));
  const lifeFeedback = new LifeFeedback($('lifeFeedbackLayer'), { reducedMotion: reducedMotion.matches });
  const attractActive = () =>
    settings.attractMode &&
    ['home', 'arcade', 'levels', 'seed', 'playMenu', 'info'].includes(
      router.screen,
    ) &&
    document.body.dataset.mode === 'menu';
  let lastHaptic = -Infinity;
  function vibrate(e, detail) {
    const now = performance.now();
    if (e === 'surfaceBounce' && now - lastHaptic < 24) return;
    lastHaptic = now;
    const ms =
      e === 'surfaceBounce'
        ? { wall: 8, paddle: 14, block: 10, boss: 18, shield: 16 }[detail] || 10
        : e === 'lost'
          ? [35, 25, 35]
          : e === 'bossDefeat'
            ? [20, 35, 50]
            : e === 'jam'
              ? 30
              : [18, 20, 28];
    try {
      navigator.vibrate?.(ms);
      const pad = [...(navigator.getGamepads?.() || [])].find(
        (p) => p?.connected,
      );
      const a = pad?.vibrationActuator;
      if (a?.playEffect)
        a.playEffect('dual-rumble', {
          duration: Array.isArray(ms) ? 60 : ms * 2,
          strongMagnitude: 0.22,
          weakMagnitude: 0.36,
        }).catch(() => {});
    } catch {}
  }
  const eventHub = createEventHub();
  eventHub.on('*', (detail, pos, e) => {
    if (router.screen === 'game') impact.game(e, detail, pos, canvas);
  });
  eventHub.on('score', (detail, pos) => {
    if (router.screen === 'game') scorePopups.game(detail, pos, canvas);
  });
  eventHub.on('*', (detail, pos, e) => audio.event(e, detail, pos));
  eventHub.on('*', (detail, pos, e) => telemetry.event(e, detail, g));
  eventHub.on('*', (detail, pos, e) => trackArcade(e, detail));
  eventHub.on('*', (detail, pos, e) => {
    if (e === 'bossDefeat') {
      dismissIntro();
      $('pauseBtn').disabled = true;
    }
    if (e === 'bossPhase' && g.boss?.alive)
      announce(g.level, getMode(session.mode).id, g.boss.phase);
  });
  eventHub.on('*', (detail, pos, e) => {
    if (
      router.screen === 'game' &&
      settings.haptic &&
      ['surfaceBounce', 'lost', 'bossDefeat', 'jam', 'thunder'].includes(e)
    )
      vibrate(e, detail);
  });
  eventHub.on('*', (detail, pos, e) => {
    if (e === 'clear' || e === 'over') pending = e;
  });
  const g = new Game((e, detail, pos) => eventHub.emit(e, detail, pos));
  const session = createSession(() => g);
  function record() {
    if (persistence.restoring) return;
    getMode(session.mode).record({
      game: g, session, run: session.run, persistence,
      recordBest() {
        if (g.score > best) {
          best = g.score;
          persistence.saveBest(best);
        }
      },
      recordMarathonBest() {
        persistence.saveMarathonBest(
          Math.max(Number(persistence.read('marathonBest', 0)) || 0, g.score),
        );
      },
    });
    if (['campaign','timeattack','daily','bossrush','ghost'].includes(session.mode)) {
      const earned = evaluateExpansion(arcade, (...args) => persistence.readMode(...args));
      if (earned.length) { noteAchievements(earned); persistence.markDirty(); }
    }
  }
  let transition = null, dailyAuto = null;
  let generation = null;
  function cancelGeneration() {
    generation?.abort();
    generation = null;
  }
  function abandonMode() {
    if (session.active) getMode(session.mode).onAbandon?.({ game: g, session, run: session.run, persistence });
  }
  function home() {
    transition = null;
    dailyAuto = null;
    abandonMode();
    telemetry.finish('abandoned', g);
    cancelGeneration();
    impact.clear();
    scorePopups.clear();
    lifeFeedback.clear();
    request++;
    pending = null;
    dismissIntro();
    hideLevelOutro();
    record();
    saveArcade();
    endSession(session);
    session.mode = 'campaign';
    session.run = null;
    g.sessionRun = null;
    g.load(getLevel(1, 'campaign', hand, director), true);
    g.state = 'menu';
    router.go('home', () => {
      document.querySelector('.controls').hidden = true;
      showHome();
    });
    $('pauseBtn').disabled = true;
    updateHomeCopy();
  }
  function updateHomeCopy() {
    const footer = document.querySelector('#homeVersion span');
    if (footer) footer.textContent = 'V.' + VERSION;
  }
  function launch() {
    if (router.screen === 'game') {
      dismissIntro();
      g.launch();
    }
  }
  function hideLevelOutro() {
    const panel = $('levelOutro');
    panel.hidden = true;
    panel.classList.remove('show');
    panel.setAttribute('aria-hidden', 'true');
  }
  function enterGame({ lifeAnimations = true } = {}) {
    pending = null;
    router.go('game');
    document.querySelector('.controls').hidden = false;
    hide();
    $('pauseBtn').disabled = false;
    gyro.calibrate();
    document.activeElement?.blur();
    hud(g, getMode(session.mode), session, lifeAnimations ? lifeFeedback : null);
    announce(g.level, getMode(session.mode).id);
  }
  async function begin(level, kind, reset = true) {
    const gameMode = getMode(kind);
    dailyAuto = null;
    if (reset && gameMode.createSeed) seed = gameMode.createSeed();
    impact.clear();
    scorePopups.clear();
    lifeFeedback.clear();
    audio.unlock();
    cancelGeneration();
    const ticket = ++request;
    let next;
    const buildContext = {
      level,
      seed,
      runSkill,
      session,
      run: session.run,
      persistence,
      getCampaignLevel: (levelNumber) =>
        getLevel(levelNumber, 'campaign', hand, director),
      getMarathonLevel: (levelNumber, levelSeed) =>
        getLevel(levelNumber, 'marathon', hand, director, levelSeed),
    };
    if (gameMode.asyncBuild) {
      g.state = 'paused';
      pending = null;
      $('pauseBtn').disabled = true;
      dismissIntro();
      router.go('generating', () =>
        dialog('GENERANDO NIVEL', 'Preparando el nivel ' + level, [
          ['CANCELAR', home],
        ]),
      );
      try {
        generation = new AbortController();
        next = await gameMode.buildLevel({
          ...buildContext,
          prepareEndless,
          signal: generation.signal,
        });
      } catch (e) {
        if (ticket === request)
          dialog(t('s0087'), 'No se pudo preparar el nivel.', [
            ['REINTENTAR', () => begin(level, kind, reset), true],
            [t('s0088'), home],
          ]);
        return;
      }
      if (ticket !== request) return;
      generation = null;
    } else next = gameMode.buildLevel(buildContext);
    if (gameMode.beforeStart?.({ ...buildContext, next, reset }) === false) return false;
    telemetry.finish('abandoned', g);
    startSession(session, { mode: kind, level, reset, createRun: gameMode.createRun });
    g.load(next, reset, gameMode.enginePolicy?.({ game: g, session, run: session.run, level: next }));
    g.sessionRun = session.run;
    gameMode.onStart?.({ game: g, session, run: session.run, persistence, reset });
    telemetry.start(g, session.mode, seedMode);
    if (reset) trackArcade('start');
    enterGame({ lifeAnimations: !reset });
    return true;
  }
  function observeEndless(cleared) {
    const result = {
      lost: g.lost,
      time: g.time,
      combo: g.maxCombo,
      accuracy: g.hits / Math.max(1, g.hits + g.returns),
      powers: g.powerCount,
      cleared,
    };
    if (seedMode === 'adaptive') {
      director.observe(result);
      runSkill = director.skill;
      persistence.saveSkill(director.skill);
      arcade.skillHistory.push(director.skill);
      arcade.skillHistory = arcade.skillHistory.slice(-30);
      persistence.markDirty();
      saveArcade();
    }
    const bucket = seedMode === 'fixed' ? 'fixed' : 'adaptive';
    const old = profile[bucket] || {};
    profile[bucket] = {
      played: (Number(old.played) || 0) + 1,
      cleared: (Number(old.cleared) || 0) + (cleared ? 1 : 0),
      lost: (Number(old.lost) || 0) + g.lost,
      powers: (Number(old.powers) || 0) + g.powerCount,
      bestCombo: Math.max(Number(old.bestCombo) || 0, g.maxCombo),
      bestLevel: Math.max(
        Number(old.bestLevel) || 0,
        cleared ? session.level : 0,
      ),
      lastSeed: seed,
    };
    persistence.saveEndlessProfile(profile);
    if (cleared)
      persistence.saveEndlessBest(
        Math.max(
          session.level,
          Number(persistence.read('endlessBest', 0)) || 0,
        ),
      );
  }
  function profileScreen() {
    let a = profile.adaptive || {},
      f = profile.fixed || {};
    let d;
    router.go('seed', () => {
      d = dialog(
        'PERFIL DEL MODO INFINITO',
        'Habilidad estimada: ' +
          Math.round(director.skill * 100) +
          '% · Solo en este dispositivo. ',
        [['VOLVER', endlessMenu, true]],
      );
    });
    let stats = document.createElement('div');
    stats.className = 'ai-stats';
    for (const [label, value] of [
      ['Adaptativo · niveles completados', a.cleared || 0],
      ['Adaptativo · vidas perdidas', a.lost || 0],
      ['Adaptativo · mejor combo', a.bestCombo || 0],
      ['Semilla fija · niveles completados', f.cleared || 0],
      ['Semilla fija · mejor nivel', f.bestLevel || 0],
      [t('s0089'), a.lastSeed ?? '—'],
      [t('s0090'), f.lastSeed ?? '—'],
    ]) {
      let row = document.createElement('div'),
        l = document.createElement('span'),
        v = document.createElement('strong');
      l.textContent = label;
      v.textContent = value;
      row.append(l, v);
      stats.append(row);
    }
    d.insertBefore(stats, d.lastChild);
  }
  function playMenu() {
    audio.unlock();
    router.go('playMenu', () =>
      dialog('JUGAR', t('s0091'), [
        [
          progress > 1
            ? t('s0092') + String(progress).padStart(2, '0')
            : t('s0093'),
          () => begin(progress, 'campaign'),
          true,
        ],
        ['MODO INFINITO', endlessMenu],
        ['MODO MARATHON', marathonMenu],
        ['CONTRARRELOJ', timeAttackMenu],
        ['RETO DIARIO', dailyMenu],
        ['BOSS RUSH', bossRushMenu],
        ['FANTASMA', ghostMenu],
        ['VOLVER', home],
      ]),
    );
  }
  function ghostMenu() {
    const collection = persistence.readMode('ghostRecords', {}) || {};
    const levels=Object.values(collection).filter(r=>r.level<=progress).sort((a,b)=>a.level-b.level);
    router.go('playMenu',()=>{
      const panel=dialog('FANTASMA',levels.length ? 'Selecciona un nivel y supera tu mejor puntuación. El fantasma es solo visual.' : 'Completa niveles de campaña para grabar tus mejores recorridos. Todavía no tienes fantasmas guardados.', [['VOLVER',playMenu]]);
      if(!levels.length)return;
      const list=document.createElement('div');list.className='arcade-list continuous-list';
      for(const r of levels){const b=document.createElement('button');b.className='neo-option';b.textContent=`NIVEL ${String(r.level).padStart(2,'0')} · ${levelName(r.level)} · ${r.score} PTS`;b.onclick=async()=>{if(!await begin(r.level,'ghost'))ghostMenu();};list.append(b);}
      panel.insertBefore(list,panel.lastChild);
    });
  }
  function bossRushMenu() {
    const bestTime = persistence.readMode('bossrushBest',0);
    const stats = persistence.readMode('bossrushStats',{});
    router.go('playMenu', () => dialog('BOSS RUSH', '10 jefes consecutivos · 3 vidas iniciales · sin reposición. Mejor tiempo: ' + (bestTime ? rushClock(bestTime) : '—') + ' · Jefe alcanzado: ' + (persistence.readMode('bossrushBestBoss',0)||0) + '/10 · Victorias: ' + (stats.wins||0), [
      ['JUGAR BOSS RUSH', () => begin(1,'bossrush'), true], ['VOLVER', playMenu],
    ]));
  }
  function marathonMenu() {
    router.go('playMenu', () =>
      dialog(
        'MODO MARATHON',
        t('s0094') + persistence.read('marathonBest', 0),
        [
          [
            'JUGAR',
            () => {
              seed = Date.now() >>> 0;
              begin(1, 'marathon');
            },
            true,
          ],
          ['VOLVER', playMenu],
        ],
      ),
    );
  }

  function timeAttackMenu() {
    let d;
    router.go('playMenu', () => {
      d = dialog(
        'CONTRARRELOJ',
        'Partidas de 2 minutos. Rompe el mayor número de bloques posible en un único mapa. Si pierdes la bola, vuelves a la barra y pierdes 5 segundos, pero no vidas.',
        [
          [
            'JUGAR',
            () => begin(1, 'timeattack'),
            true,
          ],
          ['VOLVER', playMenu],
        ],
      );
    });
    const stats = document.createElement('div');
    stats.className = 'ai-stats';
    for (const [label, value] of [
      ['Mejor marca (bloques)', persistence.readMode('timeattackBest', 0) || 0],
      ['Partidas jugadas', persistence.readMode('timeattackRuns', 0) || 0],
      ['Mejor puntuación', persistence.readMode('timeattackStats', {})?.bestScore || 0],
      ['Mapa completo · mejor tiempo', persistence.readMode('timeattackStats', {})?.bestClearTime !== undefined ? persistence.readMode('timeattackStats', {}).bestClearBlocks + ' bloques · ' + Number(persistence.readMode('timeattackStats', {}).bestClearTime).toFixed(2) + ' s' : '—'],
    ]) {
      const row = document.createElement('div');
      const l = document.createElement('span');
      const v = document.createElement('strong');
      l.textContent = label;
      v.textContent = value;
      row.append(l, v);
      stats.append(row);
    }
    d.insertBefore(stats, d.lastChild);
  }
  function showDailyResult(result, back = dailyMenu, auto = false, allowNext = auto, warning = '') {
    dailyAuto = null;
    const next = allowNext ? nextPendingDaily(persistence, result.date) : null;
    router.go('playMenu', () => {
      document.querySelector('.controls').hidden = true;
      const d = dialog(result.archive ? 'RESULTADO · RETO HISTÓRICO' : 'RESULTADO · RETO DIARIO', dailySummary(result) + (warning ? ' · ' + warning : ''), [
        ['COPIAR RESULTADO', async () => {
          dailyAuto = null;
          d.querySelector('.daily-auto')?.remove();
          [...d.querySelectorAll('button')].find(b => b.textContent === 'DETENER CONTINUACIÓN')?.remove();
          const button = [...d.querySelectorAll('button')].find(b => b.textContent === 'COPIAR RESULTADO');
          const copied = await copyDailyResult(result);
          // A delayed clipboard response must never overwrite another screen.
          if (!button?.isConnected || router.screen !== 'playMenu') return;
          if (copied) {
            button.textContent = 'RESULTADO COPIADO';
          } else {
            const field = document.createElement('textarea');
            field.className = 'seedfield'; field.readOnly = true; field.rows = 5;
            field.value = result.share || dailySummary(result);
            const panel = dialog('COPIA MANUAL', 'Selecciona y copia este resultado.', [['VOLVER', () => showDailyResult(result, back, false, allowNext, warning), true]]);
            panel.insertBefore(field, panel.lastChild); field.focus(); field.select();
          }
        }, !next],
        ...(next ? [['SIGUIENTE RETO · '+next,()=>begin(next,'daily'),true],...(auto ? [['DETENER CONTINUACIÓN',()=>{dailyAuto=null;showDailyResult(result,back,false,true); }]] : [])] : []),
        ['VOLVER', () => {dailyAuto=null;back();}],
      ]);
      if (next && auto) {
        const notice=document.createElement('p');notice.className='daily-auto';notice.textContent='Siguiente reto histórico en 8 s · '+next;
        d.insertBefore(notice,d.children[2]);dailyAuto={next,remaining:8,notice};
      }
      if (result.share) {
        const text = document.createElement('p'); text.className = 'daily-share'; text.textContent = result.share;
        d.insertBefore(text, d.children[2]);
      }
    });
  }
  function dailyTrophies(year = Number(dailyDate().slice(0,4)), back = dailyMenu) {
    dailyAuto=null;
    const panel=dialog('LOGROS · RETO DIARIO','Completa un tercio, dos tercios y todos los días de un mes UTC. El tercer hito desbloquea el trofeo mensual.',[['VOLVER',back]]);
    renderDailyTrophies(panel,{persistence,year,changeYear:y=>dailyTrophies(y,back)});
  }
  function dailyCalendar(month = shiftDate(dailyDate(),-1).slice(0,7)) {
    router.go('playMenu', () => {
      const panel = dialog('CALENDARIO · RETO DIARIO', 'Últimos 365 días UTC. Juega los retos anteriores sin afectar tu racha oficial.', [['VOLVER', dailyMenu]]);
      renderDailyCalendar(panel, {month, persistence, changeMonth: dailyCalendar, select: date => archivedDailyMenu(date, month)});
    });
  }
  function archivedDailyMenu(date, month = date.slice(0,7)) {
    if (!archivedDate(date)) return dailyCalendar();
    const previous = calendarRecord(persistence,date);
    router.go('playMenu', () => dialog('RETO HISTÓRICO', date + ' UTC · ' + (previous ? dailySummary(previous) : 'Sin registro local. Puedes jugar este mapa tantas veces como quieras.'), [
      ['JUGAR RETO', () => begin(date, 'daily'), true],
      ...(previous ? [['VER RESULTADO', () => showDailyResult(previous, () => archivedDailyMenu(date,month))]] : []),
      ['VOLVER', () => dailyCalendar(month)],
    ]));
  }
  function dailyMenu(message = '') {
    if (typeof message !== 'string') message = '';
    const date = dailyDate(), previous = persistence.readMode('daily', null);
    const streak = persistence.readMode('dailyStreak', {}) || {};
    const available = dailyAvailable(previous, date);
    router.go('playMenu', () => {
      document.querySelector('.controls').hidden = true;
      return dialog('RETO DIARIO',
      (message || 'Un mismo mapa para todos. Una oportunidad por día UTC.') +
      ' · ' + date + ' · Racha: ' + currentStreak(streak, date) +
      ' · Mejor racha: ' + (streak.best || 0), [
      ...(available ? [['JUGAR RETO DIARIO', async () => {
        try {
          const ok = await withDailyLock(async () => {
            if (router.screen !== 'playMenu' || $('panelTitle')?.textContent !== 'RETO DIARIO' || date !== dailyDate()) return false;
            return begin(1, 'daily');
          });
          if (!ok && router.screen === 'playMenu' && $('panelTitle')?.textContent === 'RETO DIARIO') dailyMenu('Intento ya utilizado o almacenamiento no disponible.');
        } catch { dailyMenu('No se pudo iniciar el reto.'); }
      }, true]] : [['VER RESULTADO', () => showDailyResult(readDailyResult(previous)), true]]),
      ['CALENDARIO · RETOS PASADOS', () => dailyCalendar()],
      ['LOGROS · TROFEOS MENSUALES', () => dailyTrophies()],
      ['VOLVER', playMenu],
    ]); });
  }
  function infoMenu() {
    const data = [
      [t('s0095'), best],
      [t('s0096'), persistence.read('marathonBest', 0)],
      ['Nivel desbloqueado', String(progress).padStart(2, '0') + ' / 100'],
      ['Jefes derrotados', arcade.bosses],
      ['Bloques destruidos', arcade.blocks],
      [t('s0097'), VERSION],
    ];
    router.go('info', () => {
      const d = dialog(t('s0098'), t('s0099'), [
        [
          t('s0100'),
          () =>
            router.go('guide', () =>
              openGuide(infoMenu, () => palettes[settings.palette]),
            ),
          true,
        ],
        ['NIVELES / PROGRESO', () => levelsMenu(infoMenu)],
        ['SKINS', () => router.go('arcade', () => openArcade.skins(0, infoMenu))],
        [t('s0101'), () => router.go('arcade', () => openArcade())],
        ['VOLVER', home],
      ]);
      const stats = document.createElement('div');
      stats.className = 'ai-stats';
      for (const [label, value] of data) {
        const row = document.createElement('div'),
          l = document.createElement('span'),
          v = document.createElement('strong');
        l.textContent = label;
        v.textContent = value;
        row.append(l, v);
        stats.append(row);
      }
      d.insertBefore(stats, d.lastChild);
    });
  }
  function endlessMenu() {
    let d;
    router.go('seed', () => {
      d = dialog(
        'MODO INFINITO',
        t('s0102') + persistence.read('endlessBest', 0),
        [
          [
            'JUGAR',
            () => {
              let v = field.value.trim();
              if (!/^\d{1,10}$/.test(v) || Number(v) > 4294967295) {
                field.setAttribute('aria-invalid', 'true');
                error.hidden = false;
                field.focus();
                return;
              }
              seed = Number(v) >>> 0;
              seedMode = style.value;
              persistence.saveEndlessSeedMode(seedMode);
              runSkill = seedMode === 'fixed' ? 0.4 : director.skill;
              persistence.saveLastEndlessSeed(seed);
              begin(1, 'endless');
            },
            true,
          ],
          [t('s0103'), profileScreen],
          ['VOLVER', playMenu],
        ],
      );
    });
    let field = document.createElement('input');
    field.type = 'text';
    field.inputMode = 'numeric';
    field.maxLength = 10;
    field.value = String(persistence.read('lastEndlessSeed', Date.now() >>> 0));
    field.setAttribute('aria-label', 'Semilla');
    field.className = 'seedfield';
    const error = document.createElement('span');
    error.className = 'field-error';
    error.id = 'seedError';
    error.setAttribute('role', 'alert');
    error.textContent = t('s0104');
    error.hidden = true;
    field.setAttribute('aria-describedby', 'seedError');
    const clearError = () => {
      field.removeAttribute('aria-invalid');
      error.hidden = true;
    };
    field.oninput = clearError;
    let label = document.createElement('label');
    label.textContent = 'SEMILLA COMPARTIBLE';
    label.className = 'seedlabel';
    label.append(field, error);
    d.insertBefore(label, d.children[2]);
    let style = document.createElement('select');
    style.className = 'seedfield';
    for (const [value, text] of [
      ['adaptive', 'ADAPTATIVO · aprende de ti'],
      ['fixed', 'SEMILLA FIJA · mismo recorrido'],
    ]) {
      let opt = document.createElement('option');
      opt.value = value;
      opt.textContent = text;
      style.append(opt);
    }
    style.value = seedMode;
    let type = document.createElement('label');
    type.className = 'seedlabel';
    type.textContent = 'TIPO DE PARTIDA';
    type.append(style);
    d.insertBefore(type, d.children[3]);
    dropdown(style);
    let actions = document.createElement('div');
    actions.className = 'seed-actions';
    for (const [text, fn] of [
      [
        'NUEVA',
        () => {
          field.value = String(Date.now() >>> 0);
          clearError();
        },
      ],
      [
        'COPIAR',
        async () => {
          try {
            await navigator.clipboard.writeText(field.value);
            copy.textContent = 'COPIADA';
          } catch {
            field.focus();
            field.select();
          }
        },
      ],
    ]) {
      let b = document.createElement('button');
      b.textContent = text;
      b.onclick = fn;
      actions.append(b);
    }
    const copy = actions.lastChild;
    d.insertBefore(actions, d.children[4]);
  }
  function pause() {
    if (
      router.screen !== 'game' ||
      g.bossDeath ||
      !['ready', 'play'].includes(g.state)
    )
      return;
    dismissIntro();
    impact.clear();
    scorePopups.clear();
    lifeFeedback.clear();
    pausedFrom = g.state;
    g.state = 'paused';
    const gameMode = getMode(session.mode);
    const pauseText = gameMode.pauseDescription({
      seed,
      seedMode,
      game: g,
      session,
      run: session.run,
      persistence,
      rhythm: RHYTHM,
      mutators: MUTATORS,
      marathonBest: persistence.read('marathonBest', 0),
    });
    const canRestart = gameMode.canRestart?.({ game: g, session, run: session.run }) !== false;
    router.go('paused', () =>
      dialog('PAUSA', pauseText, [
        ['CONTINUAR', resume, true],
        [t('s0105'), () => openSettings(true)],
        ...(canRestart ? [['REINICIAR NIVEL', restartLevel]] : []),
        [t('s0088'), home],
      ]),
    );
  }
  function restartLevel() {
    dialog('REINICIAR NIVEL', t('s0106'), [
      ['REINICIAR', confirmRestart, true],
      [
        'CANCELAR',
        () => {
          resume();
          pause();
        },
      ],
    ]);
  }
  function confirmRestart() {
    if (getMode(session.mode).canRestart?.({ game: g, session, run: session.run }) === false) return;
    telemetry.finish('restart', g);
    abandonMode();
    trackArcade('restart');
    if (getMode(session.mode).restart({ begin, session, run:session.run })) return;
    if (!g.restartLevel()) return;
    getMode(session.mode).onStart?.({game:g,session,run:session.run,persistence,reset:false});
    telemetry.start(g, session.mode, seedMode);
    request++;
    enterGame({ lifeAnimations: false });
  }
  function resume() {
    router.go('game');
    g.resetPaddleMotion();
    g.state = pausedFrom;
    gyro.calibrate();
  }
  function levelsMenu(back = home) {
    function chapter(c) {
      let d = dialog(t('s0107') + String(c + 1).padStart(2, '0'), CHAPTERS[c], [
          [t('s0108'), all],
        ]),
        grid = document.createElement('div');
      grid.className = 'levelgrid';
      for (let i = c * 10 + 1; i <= c * 10 + 10; i++) {
        const b = document.createElement('button');
        b.classList.add('level-tile');
        const num = document.createElement('strong');
        num.textContent =
          String(i).padStart(2, '0') + (i % 10 === 0 ? ' · B' : '');
        b.append(num, ratingStars(records[i] || 0));
        const name = document.createElement('small');
        name.className = 'level-place';
        name.textContent = levelName(i);
        b.append(name);
        b.title = levelName(i);
        b.setAttribute(
          'aria-label',
          `Nivel ${i}, ${levelName(i)}, ${records[i] || 0} de 3 estrellas${i % 10 === 0 ? ', jefe' : ''}`,
        );
        b.disabled = i > progress;
        b.classList.toggle('unlocked', !b.disabled);
        b.onclick = () => begin(i, 'campaign');
        grid.append(b);
      }
      d.insertBefore(grid, d.lastChild);
    }
    function all() {
      let d = dialog('NIVELES', `${progress}/100 desbloqueados`, [
          ['VOLVER', back, true],
        ]),
        grid = document.createElement('div');
      grid.className = 'levelgrid';
      for (let c = 0; c < 10; c++) {
        const b = document.createElement('button');
        b.classList.add('chapter-tile');
        const number = document.createElement('strong');
        number.textContent = 'CAP ' + String(c + 1).padStart(2, '0');
        const place = document.createElement('small');
        place.textContent = CHAPTERS[c];
        b.append(number, place);
        b.disabled = c * 10 + 1 > progress;
        b.classList.toggle('unlocked', !b.disabled);
        b.onclick = () => chapter(c);
        grid.append(b);
      }
      d.insertBefore(grid, d.lastChild);
    }
    router.go('levels', all);
  }
  function continueRush() {
    if (router.screen !== 'transition' || !transition || transition.confirming) return;
    const next = transition;
    transition = null; // consume once, whether triggered by the timer or the button
    begin(next.nextLevel, next.mode, false);
  }
  function showRushTransition() {
    if (!transition) return;
    transition.confirming = false;
    router.go('transition', () => dialog(transition.title,
      transition.description + ' · Continúa en ' + Math.ceil(transition.remaining) + ' s', [
        ['CONTINUAR', continueRush, true], ['ABANDONAR RUSH', confirmRushExit],
      ]));
  }
  function confirmRushExit() {
    if (!transition || router.screen !== 'transition') return;
    transition.confirming = true;
    dialog('ABANDONAR BOSS RUSH', 'Perderás el avance de este recorrido. ¿Salir al menú principal?', [
      ['SEGUIR JUGANDO', showRushTransition, true], ['ABANDONAR', home],
    ]);
  }
  function end(e) {
    telemetry.finish(e, g);
    dismissIntro();
    scorePopups.clear();
    record();
    saveArcade();
    $('pauseBtn').disabled = true;
    const gameMode = getMode(session.mode);
    if (session.mode === 'daily') {
      const result = session.run?.result;
      const playedDate = g.level.date;
      endSession(session);
      if (result) {
        const saved = session.run?.archiveSaved !== false;
        showDailyResult(result, g.level.archive ? () => archivedDailyMenu(playedDate) : dailyMenu, saved, saved, saved ? '' : 'No se pudo guardar el resultado en el calendario.');
      }
      else dailyMenu('No se pudo guardar el resultado. El intento no se repite.');
      return;
    }
    if (gameMode.customResults) {
      const next = e === 'clear' ? gameMode.transition?.({game:g,run:session.run}) : null;
      if (next) {
        transition = {remaining:next.seconds, title:next.title, description:next.description, nextLevel:session.level+1, mode:session.mode, confirming:false};
        showRushTransition();
        return;
      }
      const result = gameMode.result({phase:e,game:g,run:session.run});
      endSession(session);
      router.go(e, () => dialog(result.title, gameMode.summary({game:g,run:session.run}), [
        ['JUGAR DE NUEVO',()=>begin(gameMode.retryLevel({level:session.level}),gameMode.id),true], ['VOLVER',home],
      ]));
      return;
    }
    if (e === 'over') {
      hideLevelOutro();
      gameMode.onOver({
        session, run: session.run, persistence,
        observeEndless,
        game: g,
        level: session.level,
        seed,
        seedMode,
      });
      endSession(session);
      const result = gameMode.result({
        phase: 'over',
        game: g, session, run: session.run,
        level: session.level,
      });
      const overSummary =
        gameMode.summary?.({
          phase: 'over',
          game: g,
          session,
          run: session.run,
          level: session.level,
        }) ??
        (
          t('s0109') +
          g.score +
          result.summarySuffix +
          ' · Tiempo: ' +
          Math.floor(g.time / 60) +
          ':' +
          String(Math.floor(g.time % 60)).padStart(2, '0') +
          ' · Combo ×' +
          g.maxCombo
        );
      router.go('over', () =>
        dialog(
          result.title,
          overSummary,
          [
            [
              gameMode.retryLabel?.({ phase: 'over', game: g, session, run: session.run }) ??
                'VOLVER A INTENTAR',
              () => {
                const level = gameMode.retryLevel({
                  level: session.level,
                  resetSkill() {
                    runSkill = seedMode === 'fixed' ? 0.4 : director.skill;
                  },
                });
                begin(level, session.mode);
              },
              true,
            ],
            [t('s0088'), home],
          ],
        ),
      );
      return;
    }
    router.go('clear', () => {
      let rating = stars(g.lost, g.time);
      gameMode.onClear({
        session, run: session.run, persistence,
        game: g,
        level: session.level,
        rating,
        observeEndless,
        saveCampaignClear() {
          progress = Math.max(progress, Math.min(100, session.level + 1));
          persistence.saveProgress(progress);
          records[session.level] = Math.max(
            records[session.level] || 0,
            rating,
          );
          persistence.saveRecords(records);
        },
      });
      const result = gameMode.result({
        session, run: session.run,
        level: session.level,
        game: g,
        levelName,
      });
      const { done, title, subtitle } = result;
      const detail =
        gameMode.summary?.({
          phase: 'clear',
          game: g,
          session,
          run: session.run,
          level: session.level,
        }) ??
        ((g.level.boss ? 'JEFE VENCIDO · ' : '') +
          g.score +
          ' PUNTOS · ' +
          Math.floor(g.time / 60) +
          ':' +
          String(Math.floor(g.time % 60)).padStart(2, '0') +
          ' · Combo ×' +
          g.maxCombo +
          (g.level.boss ? ' · +' + g.boss.reward + t('s0110') : ''));
      const next = gameMode.nextAction?.({
        done,
        begin,
        home,
        game: g,
        session,
        run: session.run,
      });
      const panel = dialog(
        title,
        detail,
        [
          [
            next?.label ?? (done ? t('s0111') : 'SIGUIENTE NIVEL'),
            next?.action ?? (done ? home : () => begin(session.level + 1, session.mode, false)),
            true,
          ],
          [t('s0088'), home],
        ],
      );
      panel.classList.add('victory-panel');
      const kicker = document.createElement('small');
      kicker.className = 'victory-kicker';
      kicker.textContent = subtitle;
      panel.prepend(kicker);
      const starsEl = document.createElement('div');
      starsEl.className = 'victory-stars';
      starsEl.append(ratingStars(rating));
      starsEl.setAttribute('aria-label', rating + ' de 3 estrellas');
      panel.insertBefore(starsEl, panel.querySelector('p'));
    });
  }
  const inputActions = {
    canPlay: () => router.screen === 'game' && !g.bossDeath && !activeModal(),
    launch,
    pause: () => {
      if (activeModal()) return;
      if (router.screen === 'game') pause();
      else if (router.screen === 'paused' && !$('settings').open) resume();
    },
    back: () => {
      if (g.bossDeath || $('applyUpdateDialog').open) return;
      if ($('resetDialog').open) {
        $('cancelReset').click();
        return;
      }
      if ($('settings').open) {
        if ($('settings').dataset.category) showCategory(null);
        else $('settings').close();
      } else if (router.screen === 'paused') resume();
      else if (router.screen === 'transition') {
        if (transition?.confirming) showRushTransition();
        else confirmRushExit();
      }
      else if (router.screen !== 'home') {
        const buttons = [...$('dialog').querySelectorAll('button')];
        const b = buttons.find((b) => b.textContent === 'VOLVER');
        if (b) b.click();
        else home();
      }
    },
  };
  let updateInput = input(canvas, g, settings, inputActions);
  function switchRenderer(next, candidate) {
    updateInput.destroy();
    canvas = next;
    renderer = candidate;
    updateInput = input(canvas, g, settings, inputActions);
  }
  const renderController = createRenderController({
    getCanvas: () => canvas,
    getRenderer: () => renderer,
    switchRenderer,
    pause,
    onStatus: (name) => {
      $('renderStatus').textContent = name;
    },
    onFallback: () => {
      $('retry3d').hidden = false;
    },
  });
  const openArcade = arcadeUI({
    data: () => arcade,
    telemetry: () => telemetry.data,
    settings,
    set,
    save: saveArcade,
    home,
    playMenu,
    readMode: (...args) => persistence.readMode(...args),
    dailyTrophies: back => dailyTrophies(Number(dailyDate().slice(0,4)),back),
    beforeReload: () => {
      persistence.setRestoring(true);
      persistence.clearDirty();
    },
  });
  const { openSettings, showCategory } = initSettingsUI({
    getUI: () => router.screen,
    getArcade: () => arcade,
    pause,
    resume,
    gyro,
    audio,
    saveArcade,
    record,
    reset: (kind) => {
      persistence.setRestoring(true);
      try {
        resetData(kind);
      } catch (error) {
        persistence.setRestoring(false);
        throw error;
      }
      persistence.clearDirty();
      cancelGeneration();
      gameLoop?.();
      audio.silence();
      location.reload();
    },
  });
  initTitleGame();
  $('homePlay').onclick = playMenu;
  $('homeInfo').onclick = infoMenu;
  $('pauseBtn').onclick = pause;
  let gameLoop;
  window.addEventListener('storage', (e) => {
    if (e.key !== RESET_KEY || !e.newValue || e.oldValue === e.newValue) return;
    persistence.setRestoring(true);
    persistence.clearDirty();
    cancelGeneration();
    gameLoop?.();
    audio.silence();
    location.reload();
  });
  document.addEventListener('visibilitychange', () => {
    gameLoop?.resetClock();
    if (document.hidden) {
      impact.clear();
      scorePopups.clear();
      lifeFeedback.clear();
      pause();
      saveArcade();
      audio.silence();
    } else gyro.calibrate();
  });
  window.addEventListener('pagehide', (e) => {
    if (!e.persisted) { abandonMode(); telemetry.finish('abandoned', g); }
    record();
    saveArcade();
  });
  window.addEventListener('blur', () => {
    pause();
    saveArcade();
  });
  document.addEventListener('pointerdown', () => audio.unlock());
  document.addEventListener(
    'click',
    (e) => {
      const b = e.target.closest?.('button');
      if (b && !b.disabled) {
        if (router.screen === 'home' && b.closest('#menu .home-actions'))
          impact.menu(e, b, gyro.hasSignal ? gyro.value.x : 0);
        audio.unlock();
        audio.event(
          b.classList.contains('neo-option') ? 'uiSelect' : 'uiClick',
        );
      }
    },
    true,
  );
  document.addEventListener('change', (e) => {
    if (e.target.matches('input[type=checkbox]')) audio.event('uiToggle');
  });
  window.addEventListener('orientationchange', pause);
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !activeModal()) {
      if (router.screen === 'game') pause();
      else if (router.screen === 'paused' && !$('settings').open) resume();
      else if (router.screen === 'transition') {
        if (transition?.confirming) showRushTransition();
        else confirmRushExit();
      }
    }
  });
  $('retry3d').onclick = () => location.reload();
  home();
  initAutoUpdate({
    beforeApply: () => {
      saveArcade();
      record();
      return !persistence.dirty && !storageFailures().length;
    },
  });
  $('loading').hidden = true;
  revealOnBoot();
  $('renderStatus').textContent = renderer.name;
  gameLoop = startRuntime({
    g, session, router, settings, reducedMotion, telemetry, persistence,
    updateInput: (dt) => updateInput(dt), getArcade: () => arcade,
    noteAchievements, saveArcade, record,
    takePending() { const event = pending; pending = null; return event; },
    end, tickDaily(dt) {
      if (!dailyAuto) return;
      if (router.screen !== 'playMenu' || !dailyAuto.notice.isConnected) {dailyAuto=null;return;}
      if ($('settings').open || document.hidden) return;
      dailyAuto.remaining-=dt;
      if(dailyAuto.remaining<=1e-8){const next=dailyAuto.next;dailyAuto=null;if(archivedDate(next))begin(next,'daily');else dailyMenu();}
      else {const text='Siguiente reto histórico en '+Math.ceil(dailyAuto.remaining)+' s · '+dailyAuto.next;if(dailyAuto.notice.textContent!==text)dailyAuto.notice.textContent=text;}
    }, tickTransition(dt) {
      if (!transition || transition.confirming || $('settings').open || document.hidden) return;
      transition.remaining -= dt;
      if (transition.remaining <= 1e-8) {
        continueRush();
      } else {
        const p = $('dialog').querySelector('p');
        const text = transition.description+' · Continúa en '+Math.ceil(transition.remaining)+' s';
        if (p && p.textContent !== text) p.textContent=text;
      }
    }, attractActive, demo, gyro, renderController,
    getRenderer: () => renderer, getCanvas: () => canvas,
    palettes, audio, getToastQueue: () => toastQueue, lifeFeedback,
  }); // Load Three only after the independent game is usable.
  let candidate;
  try {
    const { WebGLRenderer } = await import('./render/webgl.js');
    let next = canvas.cloneNode();
    candidate = new WebGLRenderer(next);
    candidate.draw(
      g,
      palettes[settings.palette],
      { x: 0, y: 0, depth: 0 },
      settings,
      0,
    );
    renderController.stage(next, candidate);
    candidate = null;
  } catch (e) {
    try {
      candidate?.dispose();
    } catch (disposeError) {
      console.warn('WebGL cleanup', disposeError);
    }
    console.warn('WebGL/CDN fallback', e);
    $('renderStatus').textContent = 'CANVAS / 2.5D';
    let status = $('renderStatus');
    status.setAttribute('aria-label', t('s0112'));
    $('retry3d').hidden = false;
  }
}
