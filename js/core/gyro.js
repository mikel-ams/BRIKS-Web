const wrap = (v) => ((((v + 180) % 360) + 360) % 360) - 180;
const dead = (v) => {
  v = Math.max(-1, Math.min(1, v / 25));
  return Math.abs(v) <= 0.04 ? 0 : (v - Math.sign(v) * 0.04) / 0.96;
};
export class Gyro {
  constructor() {
    this.target = { x: 0, y: 0 };
    this.value = { x: 0, y: 0 };
    this.base = null;
    this.active = false;
    this.last = 0;
    this.stableSince = null;
    this.previous = null;
    this.listener = (e) => {
      if (!Number.isFinite(e.gamma) || !Number.isFinite(e.beta)) return;
      const now = performance.now(),
        x = e.gamma,
        y = e.beta;
      if (!this.base) this.base = { x, y };
      const dt = this.previous ? Math.min(0.1, (now - this.last) / 1000) : 0;
      if (
        this.previous &&
        Math.abs(x - this.previous.x) < 0.4 &&
        Math.abs(wrap(y - this.previous.y)) < 0.4
      ) {
        this.stableSince ??= now;
        if (now - this.stableSince >= 1500) {
          let k = 1 - Math.exp(-dt * 1.2);
          this.base.x += (x - this.base.x) * k;
          this.base.y += wrap(y - this.base.y) * k;
        }
      } else this.stableSince = null;
      this.previous = { x, y };
      this.last = now;
      this.target = {
        x: dead(x - this.base.x),
        y: dead(wrap(y - this.base.y)),
      };
    };
  }
  get hasSignal() {
    return (
      this.active &&
      this.previous !== null &&
      performance.now() - this.last < 1500
    );
  }
  async enable() {
    if (this.active) return true;
    try {
      if (!window.DeviceOrientationEvent) return false;
      if (
        typeof DeviceOrientationEvent.requestPermission === 'function' &&
        (await DeviceOrientationEvent.requestPermission()) !== 'granted'
      )
        return false;
      window.addEventListener('deviceorientation', this.listener);
      this.active = true;
      this.calibrate();
      return true;
    } catch {
      return false;
    }
  }
  calibrate() {
    this.base = null;
    this.target = { x: 0, y: 0 };
    this.value = { x: 0, y: 0 };
    this.previous = null;
    this.last = 0;
    this.stableSince = null;
  }
  update(dt, enabled, fallback) {
    const t = enabled
      ? this.hasSignal
        ? this.target
        : fallback
      : { x: 0, y: 0 };
    const a = 1 - Math.exp(-dt * 8);
    this.value.x += (t.x - this.value.x) * a;
    this.value.y += (t.y - this.value.y) * a;
    return this.value;
  }
}
