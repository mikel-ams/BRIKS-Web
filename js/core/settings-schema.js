export const defaults = Object.freeze({
  palette: 'nes',
  attractMode: true,
  impactTypography: 'normal',
  lighting: true,
  layerParallax: true,
  musicStyle: 'auto',
  scenery: 'skyline',
  skylineCRT: 'auto',
  theme: 'dark',
  quality: 'auto',
  bloom: true,
  crt: true,
  motion: true,
  depthIntensity: 'medium',
  diagnostics: false,
  control: 'relative',
  sound: true,
  haptic: true,
  showGhost: false,
  skin: 'classic',
  trail: 'classic',
  musicVolume: 0.65,
  sfxVolume: 0.8,
});
const choices = {
  impactTypography: ['off', 'subtle', 'normal', 'always'],
  palette: ['nes', 'neon', 'amber', 'frost'],
  musicStyle: ['auto', 'pulse', 'horizon', 'orbit'],
  scenery: ['skyline', 'arcade'],
  skylineCRT: ['auto', 'on', 'off'],
  theme: ['dark', 'light'],
  quality: ['auto', 'high', 'medium', 'low', 'off'],
  control: ['relative', 'absolute'],
  depthIntensity: ['off', 'low', 'medium', 'high'],
  trail: ['classic', 'short', 'off'],
  skin: [
    'classic',
    'cyber',
    'ice',
    'inferno',
    'toxic',
    'gold',
    'ghost',
    'glitch',
    'zero',
  ],
};
export function validSetting(key, value) {
  if (!Object.hasOwn(defaults, key)) return false;
  if (Object.hasOwn(choices, key)) return choices[key].includes(value);
  if (typeof defaults[key] === 'boolean') return typeof value === 'boolean';
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= 0 &&
    value <= 1
  );
}
export function settingsPatch(raw) {
  const result = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return result;
  for (const key of Object.keys(defaults))
    if (validSetting(key, raw[key])) result[key] = key === 'trail' ? 'classic' : raw[key];
  return result;
}
export function normalizeSettings(raw) {
  const result = { ...defaults, ...settingsPatch(raw) };
  // Preserve the previous load behavior for finite, out-of-range legacy volumes.
  for (const k of ['musicVolume', 'sfxVolume'])
    if (typeof raw?.[k] === 'number' && Number.isFinite(raw[k]))
      result[k] = Math.max(0, Math.min(1, raw[k]));
  return result;
}
