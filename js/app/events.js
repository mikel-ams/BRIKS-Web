import { t } from '../i18n/t.js';
export function createEventHub() {
  const listeners = [];
  return {
    on(event, handler) {
      if (typeof handler !== 'function') throw new TypeError(t('s0009'));
      const subscription = { event, handler };
      listeners.push(subscription);
      return () => {
        const index = listeners.indexOf(subscription);
        if (index !== -1) listeners.splice(index, 1);
      };
    },
    emit(event, detail, pos) {
      for (const { event: subscribed, handler } of [...listeners]) {
        if (subscribed === event || subscribed === '*')
          handler(detail, pos, event);
      }
    },
  };
}
