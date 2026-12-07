import strings from '../../data/strings.es.json' with { type: 'json' };

export function t(key) {
  return strings[key] ?? key;
}
