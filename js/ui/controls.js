// Custom UI: native form values remain the source of truth; no native select popup.
const controls = new WeakMap();
let serial = 0,
  active = null;
const node = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
};
export function closeDropdown() {
  active?.close(false);
}
export function dropdown(select) {
  if (controls.has(select)) return controls.get(select);
  const label =
    select.getAttribute('aria-label') ||
    select.parentElement?.textContent?.replace(select.textContent, '').trim() ||
    'Seleccionar';
  const root = node('span', 'neo-select'),
    trigger = node('button', 'neo-trigger'),
    value = node('span', 'neo-value'),
    arrow = node('span', 'neo-chevron'),
    list = node('span', 'neo-options');
  trigger.type = 'button';
  arrow.setAttribute('aria-hidden', 'true');
  trigger.append(value, arrow);
  list.id = 'neo-options-' + ++serial;
  list.hidden = true;
  const topLayer =
    typeof list.showPopover === 'function' &&
    typeof list.hidePopover === 'function';
  if (topLayer) list.setAttribute('popover', 'manual');
  list.setAttribute('role', 'listbox');
  list.setAttribute('aria-label', label);
  trigger.setAttribute('aria-haspopup', 'listbox');
  trigger.setAttribute('aria-expanded', 'false');
  trigger.setAttribute('aria-controls', list.id);
  // A custom select contains buttons; avoid nested labelable controls in a label.
  if (select.parentElement?.tagName === 'LABEL') {
    const old = select.parentElement,
      group = node('div', old.className + ' neo-select-label');
    group.append(...old.childNodes);
    old.replaceWith(group);
  }
  select.before(root);
  root.append(trigger, list, select);
  select.hidden = true;
  select.tabIndex = -1;
  select.setAttribute('aria-hidden', 'true');
  let items = [];
  const sync = () => {
    const option = select.selectedOptions[0];
    value.textContent = option?.textContent || 'Seleccionar';
    trigger.setAttribute('aria-label', label + ': ' + value.textContent);
    trigger.disabled = select.disabled;
    items.forEach((b, i) =>
      b.setAttribute('aria-selected', String(select.selectedIndex === i)),
    );
  };
  const close = (focus = false) => {
    if (topLayer && list.matches(':popover-open')) list.hidePopover();
    list.hidden = true;
    if (!root.contains(list)) root.insertBefore(list, select);
    trigger.setAttribute('aria-expanded', 'false');
    if (active === api) active = null;
    if (focus && root.isConnected) trigger.focus({ preventScroll: true });
  };
  const choose = (i) => {
    if (select.options[i]?.disabled) return;
    const changed = select.selectedIndex !== i;
    select.selectedIndex = i;
    sync();
    close(true);
    if (changed) select.dispatchEvent(new Event('change', { bubbles: true }));
  };
  const position = () => {
    const t = trigger.getBoundingClientRect(),
      viewport = window.visualViewport;
    const left = viewport?.offsetLeft || 0,
      top = viewport?.offsetTop || 0;
    const width = viewport?.width || document.documentElement.clientWidth,
      height = viewport?.height || window.innerHeight;
    const pad = 8,
      gap = 6,
      below = top + height - t.bottom - pad - gap,
      above = t.top - top - pad - gap;
    const w = Math.min(Math.max(t.width, 150), width - pad * 2);
    list.style.width = `${w}px`;
    const desired = Math.min(285, Math.max(48, list.scrollHeight + 4));
    const up = below < desired && above > below;
    const available = Math.max(32, up ? above : below);
    list.style.maxHeight = `${Math.min(285, available)}px`;
    const h = list.getBoundingClientRect().height;
    list.style.left = `${Math.max(left + pad, Math.min(t.left, left + width - w - pad))}px`;
    list.style.top = `${Math.max(top + pad, Math.min(up ? t.top - gap - h : t.bottom + gap, top + height - h - pad))}px`;
    // Legacy fixed-position fallback can live inside a transformed dialog.
    if (!topLayer) {
      const bounds = list.getBoundingClientRect();
      list.style.left = `${parseFloat(list.style.left) * 2 - bounds.left}px`;
      list.style.top = `${parseFloat(list.style.top) * 2 - bounds.top}px`;
    }
  };
  const focusItem = (target) => {
    if (!target) return;
    target.focus({ preventScroll: true });
    const a = target.getBoundingClientRect(),
      b = list.getBoundingClientRect();
    if (a.top < b.top) list.scrollTop -= b.top - a.top;
    else if (a.bottom > b.bottom) list.scrollTop += a.bottom - b.bottom;
  };
  const open = (last = false) => {
    if (active && active !== api) active.close(false);
    list.replaceChildren();
    items = Array.from(select.options, (o, i) => {
      const b = node('button', 'neo-option', o.textContent);
      b.type = 'button';
      b.tabIndex = -1;
      b.setAttribute('role', 'option');
      b.setAttribute('aria-label', o.textContent);
      b.disabled = o.disabled;
      b.addEventListener('click', () => choose(i));
      list.append(b);
      return b;
    });
    sync();
    if (!topLayer) (root.closest('dialog[open]') || document.body).append(list);
    list.hidden = false;
    if (topLayer) list.showPopover();
    position();
    trigger.setAttribute('aria-expanded', 'true');
    active = api;
    let target = items[select.selectedIndex];
    if (last || target?.disabled || !target)
      target = (last ? [...items].reverse() : items).find((b) => !b.disabled);
    focusItem(target);
  };
  const api = { sync, close, root, list, position };
  controls.set(select, api);
  sync();
  select.addEventListener('change', sync);
  trigger.addEventListener('click', () => (list.hidden ? open() : close(true)));
  const onKey = (e) => {
    if (e.key === 'Escape' && !list.hidden) {
      e.preventDefault();
      e.stopPropagation();
      close(true);
      return;
    }
    if (e.key === 'Tab') {
      if (!list.hidden) close(true);
      return;
    }
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    e.stopPropagation();
    if (list.hidden) {
      open(e.key === 'End');
      return;
    }
    const enabled = items.filter((b) => !b.disabled);
    if (!enabled.length) return;
    let i = enabled.indexOf(document.activeElement);
    i =
      e.key === 'Home'
        ? 0
        : e.key === 'End'
          ? enabled.length - 1
          : (i + (e.key === 'ArrowDown' ? 1 : -1) + enabled.length) %
            enabled.length;
    focusItem(enabled[i]);
  };
  root.addEventListener('keydown', onKey);
  list.addEventListener('keydown', (e) => {
    if (!root.contains(list)) onKey(e);
  });
  return api;
}
export function refreshControls(scope = document) {
  scope.querySelectorAll('select').forEach((s) => dropdown(s).sync());
  scope.querySelectorAll('input[type=range]').forEach((r) => {
    const pct = Math.round(
      (100 * (Number(r.value) - Number(r.min || 0))) /
        (Number(r.max || 100) - Number(r.min || 0) || 1),
    );
    r.style.setProperty('--range-fill', pct + '%');
    const out = r.parentElement?.querySelector('output');
    if (out) out.value = pct + '%';
  });
}
export function initControls() {
  const settings = document.getElementById('settings');
  refreshControls(settings);
  settings.querySelectorAll('input[type=range]').forEach((r) => {
    const wrapper = node('span', 'neo-range');
    const out = node('output', 'neo-range-value');
    out.htmlFor = r.id;
    r.before(wrapper);
    wrapper.append(r, out);
    r.addEventListener('input', () => refreshControls(settings));
  });
  refreshControls(settings);
  document.addEventListener('click', (e) => {
    if (
      active &&
      !active.root.contains(e.target) &&
      !active.list.contains(e.target)
    )
      closeDropdown();
  });
  document.addEventListener(
    'scroll',
    (e) => {
      if (active && !active.list.contains(e.target)) closeDropdown();
    },
    true,
  );
  window.addEventListener('resize', () => active?.position());
  window.visualViewport?.addEventListener('resize', () => active?.position());
  window.visualViewport?.addEventListener('scroll', () => active?.position());
  settings.addEventListener('close', closeDropdown);
  settings.addEventListener('cancel', (e) => {
    if (active) {
      e.preventDefault();
      closeDropdown();
    }
  });
  settings.addEventListener('click', (e) => {
    if (e.target === settings) {
      const r = settings.getBoundingClientRect();
      if (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      )
        settings.close();
    }
  });
}
