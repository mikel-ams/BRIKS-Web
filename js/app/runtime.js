import { loop } from '../core/loop.js';
import { backdropDepth } from '../render/backdrop.js';
import { WIDTH } from '../engine/entities.js';
import { evaluate } from '../game/arcade.js';
import { getMode } from '../modes/index.js';
import { $, hud } from '../ui/hud.js';
import { createBadge } from '../ui/achievement-badges.js';

// The runtime owns presentation clocks and dispatches fixed-step mode hooks.
// Mutable renderer/input/arcade references are resolved at use time.
export function startRuntime({ g, session, router, settings, reducedMotion,
  telemetry, persistence, updateInput, getArcade, noteAchievements, saveArcade,
  record, takePending, end, tickDaily, tickTransition, attractActive, demo, gyro, renderController,
  getRenderer, getCanvas, palettes, audio, getToastQueue, lifeFeedback, resolveMode = getMode }) {
  let depthBias = 0, lastFrame = 0, fps = 60, elapsed = 0, saveClock = 0, toastUntil = 0;
  let ambientTime = 0;
  const stop = loop(
    (dt) => {
      updateInput(dt);
      tickDaily?.(dt);
      if (router.screen === 'game') {
        telemetry.tick(g, dt);
        if (g.state === 'play' && !g.bossDeath) {
          if (resolveMode(session.mode).countsElapsedTime) {
            getArcade().seconds += dt;
            persistence.markDirty();
          }
          saveClock += dt;
          if (saveClock >= 5) {
            saveClock = 0;
            noteAchievements(evaluate(getArcade()));
            saveArcade();
            if (resolveMode(session.mode).recordDuringPlay) record();
          }
        }
        const mode = resolveMode(session.mode);
        const stateBefore = g.state;
        const cinematicBefore = !!g.bossDeath;
        g.update(dt);
        // Fixed-step hook runs before pending terminal events are dispatched.
        mode.onTick?.({ game: g, session, run: session.run, stateBefore, cinematicBefore }, dt);
        if (!g.bossDeath && ['play', 'ready'].includes(g.state))
          $('pauseBtn').disabled = false;
      } else if (router.screen === 'transition') tickTransition?.(dt);
      else if (router.screen === 'clear') g.update(dt);
      else if (
        attractActive() &&
        !document.hidden &&
        !$('settings').open &&
        !reducedMotion.matches
      )
        demo.update(dt);
      const event = takePending();
      if (event) end(event);
    },
    (dt, t) => {
      elapsed += dt;
      if (lastFrame && t > lastFrame)
        fps += (1000 / (t - lastFrame) - fps) * 0.08;
      lastFrame = t;
      let motion = gyro.update(dt, settings.motion && !reducedMotion.matches, {
        x: (g.paddle.x / WIDTH - 0.5) * 0.75,
        y: Math.sin(t * 0.0007) * 0.22,
      });
      if (router.screen === 'home' && !$('settings').open)
        renderController.activate();
      const attract = attractActive(),
        viewGame = attract ? demo.game : g;
      document.body.classList.toggle('attract-active', attract);
      depthBias = backdropDepth(
        depthBias,
        viewGame.paddle.x,
        dt,
        settings.motion && !reducedMotion.matches,
        settings.depthIntensity,
      );
      if (
        !document.hidden &&
        !$('settings').open &&
        settings.motion &&
        settings.quality !== 'off' &&
        !reducedMotion.matches &&
        ((router.screen === 'game' && ['play', 'ready'].includes(g.state)) ||
          attract)
      )
        ambientTime += dt * 1000;
      const renderer = getRenderer(), canvas = getCanvas();
      renderer.draw(
        viewGame,
        palettes[settings.palette],
        {
          ...motion,
          ambientTime,
          depth: depthBias,
          sensor: gyro.hasSignal,
          enabled: settings.motion && !reducedMotion.matches,
        },
        settings,
        dt,
      );
      if (!document.hidden && !$('settings').open) {
        if (router.screen === 'game' && g.state === 'play')
          audio.music(t / 1000, g.level.ch, g.boss);
        else if (
          ['home', 'arcade', 'levels', 'seed', 'playMenu', 'info'].includes(
            router.screen,
          )
        )
          audio.music(t / 1000, 0, null, true);
      }
      if (elapsed > 0.1) {
        elapsed = 0;
        hud(g, resolveMode(session.mode), session, router.screen !== 'home' ? lifeFeedback : null);
        if (attract) {
          $('bossHud').hidden = true;
        }
        const diag = $('diagnosticsHud');
        diag.hidden = !settings.diagnostics || router.screen !== 'game';
        if (!diag.hidden)
          diag.textContent = `${renderer.name} · ${Math.round(fps)} FPS\n${canvas.width}×${canvas.height} · ${renderer.q || 'Canvas fija'}\nSensor: ${gyro.hasSignal ? 'activo' : 'parallax'} · Profundidad: ${Math.round((settings.scenery === 'skyline' ? (renderer.view?.yaw || 0) / 0.2 : depthBias) * 100)}%`;
        let toast = $('achievementToast');
        if (router.screen !== 'game') toast.hidden = true;
        if (t >= toastUntil) {
          if (getToastQueue().length && router.screen === 'game') {
            let a = getToastQueue().shift();
            toast.replaceChildren(
              createBadge(a.id, true, 28),
              (() => {
                let span = document.createElement('span');
                span.textContent = 'LOGRO · ' + a.name;
                return span;
              })(),
            );
            toast.hidden = false;
            toastUntil = t + 2600;
          } else toast.hidden = true;
        }
      }
    },
    () => !document.hidden,
  );
  const resetClock = stop.resetClock;
  stop.resetClock = () => { resetClock(); lastFrame = 0; };
  return stop;
}
