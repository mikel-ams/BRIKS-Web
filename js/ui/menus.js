import { closeDropdown } from './controls.js';
import { $ } from './hud.js';
const slides = new WeakMap();
let direction = 1,
  directionTimer;
// Capture synchronous navigation direction before button callbacks rebuild the panel.
globalThis.document?.addEventListener?.(
  'click',
  (e) => {
    const button = e.target.closest?.('button');
    if (!button || !button.closest('#screen')) return;
    direction =
      /^(?:←|VOLVER|MEN\u00da PRINCIPAL|CAP\u00cdTULOS$|ANTERIOR)/i.test(
        button.textContent.trim(),
      )
        ? -1
        : 1;
    clearTimeout(directionTimer);
    directionTimer = setTimeout(() => {
      direction = 1;
    }, 0);
  },
  true,
);
export function slidePanel(panel, dir = direction) {
  slides.get(panel)?.cancel();
  if (
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ||
    !panel.animate
  )
    return;
  const anim = panel.animate(
    [
      { transform: `translateX(${dir * 30}px)`, opacity: 0.45 },
      { transform: 'translateX(0)', opacity: 1 },
    ],
    { duration: 210, easing: 'cubic-bezier(.2,.75,.25,1)' },
  );
  slides.set(panel, anim);
  anim.onfinish = () => {
    if (slides.get(panel) === anim) slides.delete(panel);
  };
}

export function showHome() {
  closeDropdown();
  const screen = $('screen'),
    menu = $('menu');
  const returning = screen.hidden || menu.hidden;
  screen.hidden = false;
  menu.hidden = false;
  $('homeVersion').hidden = false;
  $('dialog').hidden = true;
  screen.scrollTop = 0;
  if (returning) {
    slidePanel(menu, -1);
    // Keep focus on the menu itself, not its primary action, until the user navigates.
    menu.tabIndex = -1;
    menu.focus({ preventScroll: true });
  }
}
export function hide() {
  closeDropdown();
  $('screen').hidden = true;
  $('homeVersion').hidden = true;
}
export function dialog(title, description, buttons) {
  closeDropdown();
  $('screen').hidden = false;
  $('menu').hidden = true;
  $('homeVersion').hidden = true;
  let d = $('dialog');
  d.hidden = false;
  d.classList.remove('victory-panel');
  d.replaceChildren();
  let h = document.createElement('h2');
  h.textContent = title;
  h.id = 'panelTitle';
  h.tabIndex = -1;
  d.setAttribute('role', 'region');
  d.setAttribute('aria-labelledby', h.id);
  let p = document.createElement('p');
  p.textContent = description;
  d.append(h, p);
  for (const [label, fn, primary] of buttons) {
    const b = document.createElement('button');
    b.textContent = label;
    if (primary) b.className = 'primary';
    b.onclick = fn;
    d.append(b);
  }
  $('screen').scrollTop = 0;
  h.focus({ preventScroll: true });
  slidePanel(d);
  return d;
}
// One entrance per document load; never blur the active game canvas.
let bootRevealed = false;
export function revealOnBoot() {
  if (bootRevealed) return;
  bootRevealed = true;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const app = $('app');
  app.classList.add('boot-reveal');
  setTimeout(() => app.classList.remove('boot-reveal'), 760);
}
