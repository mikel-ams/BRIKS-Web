import { unprojectPaddleX } from '../render/foreground-tilt.js';
export function activeModal(doc = document) {
  const dialogs = [...doc.querySelectorAll('dialog[open]')];
  const focused = doc.activeElement?.closest?.('dialog[open]');
  // Native modal focus follows the top layer; explicit fallback covers focus loss.
  return focused || dialogs.at(-1) || null;
}
export function input(canvas, game, settings, actions) {
  const abort = new AbortController();
  const listen = (target, name, fn) =>
    target.addEventListener(name, fn, { signal: abort.signal });
  let id = null,
    last = 0,
    start = 0,
    moved = false;
  const keys = new Set();
  const mark = (method) => {
    if (game.inputMethod !== method) {
      game.inputMethod = method;
      game.inputTipUntil = game.time + 6;
    }
  };
  if (!game.inputMethod)
    mark(
      globalThis.matchMedia?.('(pointer: coarse)').matches
        ? 'touch'
        : 'keyboard',
    );
  let gamepadFire = false,
    gamepadPause = false,
    menuBack = false,
    navDir = 0,
    navClock = 0;
  const visible = (el) => !el.disabled && el.getClientRects().length > 0;
  const navigate = (dir) => {
    const root = activeModal() || document.getElementById('screen');
    const openList = root?.querySelector('.neo-options:not([hidden])');
    const list = [
      ...(openList || root || document).querySelectorAll(
        'button,input:not([type=hidden]),a[href]',
      ),
    ].filter(visible);
    if (!list.length) return;
    const i = list.indexOf(document.activeElement);
    list[
      i < 0
        ? dir > 0
          ? 0
          : list.length - 1
        : (i + dir + list.length) % list.length
    ].focus();
  };
  const confirm = () => {
    const el = document.activeElement;
    const modal = activeModal();
    if (el?.matches('button,input[type=checkbox]') && visible(el) && (!modal || modal.contains(el))) el.click();
    else navigate(1);
  };
  const adjustRange = (dir) => {
    const el = document.activeElement;
    const modal = activeModal();
    if (!el?.matches('input[type=range]') || !dir || (modal && !modal.contains(el))) return false;
    dir > 0 ? el.stepUp() : el.stepDown();
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  };
  const clampX = (v) => Math.max(0, Math.min(game.w, v));
  const mapAbsolute = (p) => (game.effects.invert ? game.w - p : p);
  const logical = (p) => unprojectPaddleX(p, game.paddle.y, canvas.briksTilt);
  const mapDelta = (d) => (game.effects.invert ? -d : d);
  function x(e) {
    return (
      ((e.clientX - canvas.getBoundingClientRect().left) / canvas.clientWidth) *
      game.w
    );
  }
  listen(canvas, 'pointerdown', (e) => {
    if (id !== null || !actions.canPlay()) return;
    mark(
      e.pointerType === 'touch' || e.pointerType === 'pen' ? 'touch' : 'mouse',
    );
    id = e.pointerId;
    last = start = x(e);
    moved = false;
    canvas.setPointerCapture(id);
    if (settings.control === 'absolute' && !game.effects.freeze)
      game.move(clampX(mapAbsolute(logical(last))));
    e.preventDefault();
  });
  listen(canvas, 'pointermove', (e) => {
    if (e.pointerId !== id || !actions.canPlay()) return;
    const p = x(e);
    if (Math.abs(p - start) > 2) moved = true;
    if (!game.effects.freeze) {
      if (settings.control === 'absolute')
        game.move(clampX(mapAbsolute(logical(p))));
      else game.move(game.paddle.x + mapDelta(logical(p) - logical(last)));
    }
    last = p;
    e.preventDefault();
  });
  function end(e) {
    if (e.pointerId !== id) return;
    id = null;
    if (e.type === 'pointerup' && !moved) actions.launch();
  }
  listen(canvas, 'pointerup', end);
  listen(canvas, 'pointercancel', end);
  listen(canvas, 'lostpointercapture', end);
  listen(window, 'keydown', (e) => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (!actions.canPlay()) {
      if (e.target.closest?.('input,select,textarea,.neo-select')) return;
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        e.preventDefault();
        navigate(k === 'arrowup' || k === 'arrowleft' ? -1 : 1);
      } else if (
        (k === 'enter' || k === ' ') &&
        !e.target.closest?.('button')
      ) {
        e.preventDefault();
        confirm();
      }
      return;
    }
    if (e.target.closest?.('dialog,input,select')) return;
    if (['arrowleft', 'arrowright', ' ', 'a', 'd', 'enter'].includes(k)) {
      e.preventDefault();
      mark('keyboard');
      keys.add(k);
      if ((k === ' ' || k === 'enter') && !e.repeat) actions.launch();
    }
  });
  listen(window, 'keyup', (e) => keys.delete(e.key.toLowerCase()));
  listen(window, 'blur', () => {
    keys.clear();
    id = null;
  });
  for (const name of [
    'contextmenu',
    'selectstart',
    'dragstart',
    'gesturestart',
  ])
    listen(canvas, name, (e) => e.preventDefault());
  const update = (dt) => {
    let pads = [];
    try {
      pads = navigator.getGamepads?.() || [];
    } catch {}
    const pad = [...pads].find((p) => p && p.connected);
    let dir = 0;
    if (pad) {
      const axis = Math.abs(pad.axes?.[0] || 0) > 0.18 ? pad.axes[0] || 0 : 0;
      const dpad =
        (pad.buttons?.[15]?.pressed ? 1 : 0) -
        (pad.buttons?.[14]?.pressed ? 1 : 0);
      dir = axis || dpad;
      const fire =
        pad.buttons?.[0]?.pressed ||
        pad.buttons?.[7]?.pressed ||
        pad.buttons?.[5]?.pressed;
      if (
        actions.canPlay() &&
        ((fire && !gamepadFire) ||
          (dir &&
            !keys.has('arrowleft') &&
            !keys.has('arrowright') &&
            !keys.has('a') &&
            !keys.has('d')))
      )
        mark('gamepad');
      if (fire && !gamepadFire) {
        if (actions.canPlay()) actions.launch();
        else confirm();
      }
      gamepadFire = !!fire;
      const pausePressed =
        pad.buttons?.[9]?.pressed || pad.buttons?.[8]?.pressed;
      if (pausePressed && !gamepadPause && actions.pause) actions.pause();
      gamepadPause = !!pausePressed;
      const back = !!pad.buttons?.[1]?.pressed;
      if (back && !menuBack && !actions.canPlay()) actions.back?.();
      menuBack = back;
      if (!actions.canPlay()) {
        const vertical =
          (pad.buttons?.[13]?.pressed ? 1 : 0) -
            (pad.buttons?.[12]?.pressed ? 1 : 0) ||
          (Math.abs(pad.axes?.[1] || 0) > 0.55 ? Math.sign(pad.axes[1]) : 0);
        const nav = vertical || Math.sign(dir);
        navClock -= dt;
        if (nav && (nav !== navDir || navClock <= 0)) {
          if (vertical || !adjustRange(nav)) navigate(nav);
          navClock = nav === navDir ? 0.16 : 0.36;
        }
        navDir = nav;
      }
    } else {
      gamepadFire = gamepadPause = menuBack = false;
      navDir = 0;
    }
    if (!actions.canPlay()) {
      keys.clear();
      return;
    }
    if (game.effects.freeze) return;
    const left = keys.has('arrowleft') || keys.has('a');
    const right = keys.has('arrowright') || keys.has('d');
    const keyDir = (left ? -1 : 0) + (right ? 1 : 0);
    dir = keyDir || dir;
    if (!dir) return;
    const actual = game.effects.invert ? -dir : dir;
    game.move(game.paddle.x + actual * 270 * dt);
  };
  update.destroy = () => abort.abort();
  return update;
}
