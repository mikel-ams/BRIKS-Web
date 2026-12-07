import { t } from '../i18n/t.js';
import { settings, set } from '../core/settings.js';
import { bindUpdateUI } from './update.js';
import { initControls, refreshControls, closeDropdown } from './controls.js';
import { $ } from './hud.js';
import { slidePanel } from './menus.js';
// Owns the settings dialog, theme, controls and refresh UI; the game provides state callbacks.
export function initSettingsUI({
  getUI,
  getArcade,
  pause,
  resume,
  gyro,
  audio,
  saveArcade,
  record,
  reset,
}) {
  let settingsResume = false;
  function theme(p) {
    set('palette', p);
    document.body.dataset.palette = p;
    document.querySelectorAll('.palette').forEach((b) => {
      b.classList.toggle('selected', b.dataset.palette === p);
      b.setAttribute('aria-pressed', String(b.dataset.palette === p));
    });
    $('setPalette').value = p;
    refreshControls($('settings'));
  }
  function applyUiTheme(v) {
    set('theme', v);
    document.body.dataset.uiTheme = v;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta)
      meta.setAttribute('content', v === 'light' ? '#f6f8fe' : '#101321');
    let el = $('uiTheme');
    if (el) el.value = v;
    refreshControls($('settings'));
  }
  function updateFullscreen() {
    const b = $('fullscreenBtn');
    b.textContent = document.fullscreenElement
      ? 'SALIR DE PANTALLA COMPLETA'
      : 'PANTALLA COMPLETA';
    b.disabled = !document.fullscreenEnabled && !document.fullscreenElement;
    if (b.disabled) $('fullscreenStatus').textContent = t('s0259');
  }
  $('fullscreenBtn').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
      $('fullscreenStatus').textContent = '';
    } catch {
      $('fullscreenStatus').textContent =
        'Pantalla completa no disponible en este navegador.';
    }
    updateFullscreen();
  };
  document.addEventListener('fullscreenchange', updateFullscreen);
  updateFullscreen();
  function openSettings(fromPause = false) {
    showCategory(null);
    settingsResume = getUI() === 'game';
    if (settingsResume) pause();
    if (fromPause) settingsResume = false;
    for (const k of [
      'attractMode',
      'impactTypography',
      'uiTheme',
      'scenery',
      'skylineCRT',
      'quality',
      'lighting',
      'layerParallax',
      'musicStyle',
      'bloom',
      'crt',
      'motion',
      'depthIntensity',
      'diagnostics',
      'control',
      'sound',
      'haptic',
      'showGhost',
      'musicVolume',
      'sfxVolume',
    ]) {
      let e = $(k);
      if (e.type === 'checkbox') e.checked = settings[k];
      else e.value = settings[k === 'uiTheme' ? 'theme' : k];
    }
    refreshControls($('settings'));
    $('settings').showModal();
    slidePanel($('settings').querySelector('form'), 1);
  }
  $('settingsBtn').onclick = () => openSettings();
  $('homeSettings').onclick = () => openSettings();
  const categoryButtons = [...document.querySelectorAll('[data-category]')];
  function showCategory(id) {
    closeDropdown();
    const modal = $('settings');
    modal.dataset.category = id || '';
    for (const btn of document.querySelectorAll('[data-category]'))
      btn.setAttribute('aria-pressed', String(btn.dataset.category === id));
    for (const panel of modal.querySelectorAll('.settings-panel'))
      panel.hidden = panel.id !== 'settings-' + id;
    $('settingsOverview').hidden = !!id;
    modal.scrollTop = 0;
    if (modal.open) {
      const target = id
        ? $('settings-' + id)
        : modal.querySelector('.settings-categories');
      slidePanel(target, id ? 1 : -1);
    }
  }
  for (const btn of categoryButtons)
    btn.onclick = () => {
      showCategory(btn.dataset.category);
      $('heading-' + btn.dataset.category).focus({ preventScroll: true });
    };
  for (const btn of document.querySelectorAll('.settings-back'))
    btn.onclick = () => {
      const old = $('settings').dataset.category;
      showCategory(null);
      categoryButtons.find((b) => b.dataset.category === old)?.focus();
    };
  $('settings').addEventListener('close', () => {
    if (settingsResume && getUI() === 'paused') resume();
    settingsResume = false;
    if (!$('screen').hidden)
      slidePanel($('menu').hidden ? $('dialog') : $('menu'), -1);
  });
  $('setPalette').onchange = (e) => theme(e.target.value);
  $('uiTheme').onchange = (e) => applyUiTheme(e.target.value);
  for (const k of [
    'attractMode',
    'impactTypography',
    'scenery',
    'skylineCRT',
    'quality',
    'lighting',
    'layerParallax',
    'musicStyle',
    'bloom',
    'crt',
    'motion',
    'depthIntensity',
    'diagnostics',
    'control',
    'sound',
    'haptic',
      'showGhost',
    'musicVolume',
    'sfxVolume',
  ])
    $(k).onchange = (e) => {
      set(
        k,
        e.target.type === 'checkbox'
          ? e.target.checked
          : e.target.type === 'range'
            ? Number(e.target.value)
            : e.target.value,
      );
      if (k === 'sound') {
        if (settings.sound) audio.unlock();
        else audio.silence();
      }
      if (k === 'musicVolume' && !settings.musicVolume) audio.silence('music');
      if (k === 'sfxVolume' && !settings.sfxVolume) audio.silence('sfx');
    };
  $('gyroBtn').onclick = async () => {
    let ok = await gyro.enable();
    $('gyroBtn').textContent = ok ? 'SENSOR ACTIVADO' : 'SENSOR NO DISPONIBLE';
    if (ok) {
      set('motion', true);
      $('motion').checked = true;
    }
  };
  bindUpdateUI({
    button: $('refreshApp'),
    cancel: $('cancelRefresh'),
    status: $('refreshStatus'),
    progress: $('refreshProgress'),
    modal: $('settings'),
    before: () => {
      saveArcade();
      record();
    },
  });
  const resetModal = $('resetDialog');
  let resetKind = null,
    resetBusy = false;
  function askReset(kind) {
    if (resetBusy || $('refreshApp').disabled) return;
    closeDropdown();
    resetKind = kind;
    $('resetTitle').textContent =
      kind === 'game' ? 'RESTABLECER JUEGO' : 'RESTABLECIMIENTO GENERAL';
    $('resetDescription').textContent =
      kind === 'game' ? t('s0260') : t('s0261');
    $('resetStatus').hidden = true;
    resetModal.showModal();
    $('cancelReset').focus();
  }
  $('resetGame').onclick = () => askReset('game');
  $('resetAll').onclick = () => askReset('all');
  $('cancelReset').onclick = () => {
    if (!resetBusy) resetModal.close();
  };
  resetModal.addEventListener('cancel', (e) => {
    if (resetBusy) e.preventDefault();
  });
  resetModal.addEventListener('close', () => {
    if (!resetBusy) {
      $(resetKind === 'game' ? 'resetGame' : 'resetAll').focus();
      resetKind = null;
    }
  });
  $('confirmReset').onclick = () => {
    if (!resetKind || resetBusy) return;
    resetBusy = true;
    $('confirmReset').disabled = $('cancelReset').disabled = true;
    try {
      reset(resetKind);
    } catch (e) {
      $('resetStatus').textContent = e.message || 'No se pudo restablecer.';
      $('resetStatus').hidden = false;
      resetBusy = false;
      $('confirmReset').disabled = $('cancelReset').disabled = false;
    }
  };
  initControls();
  applyUiTheme(settings.theme);
  theme(settings.palette);
  return { openSettings, showCategory };
}
