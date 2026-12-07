const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const num = (v, f) => (Number.isFinite(Number(v)) ? Number(v) : f);
export class Director {
  constructor(skill = 0.4) {
    this.skill = clamp(num(skill, 0.4));
    this.last = null;
    this.samples = 0;
  }
  observe({
    lost = 0,
    time = 60,
    combo = 1,
    accuracy = 0.5,
    powers = 0,
    cleared = true,
  } = {}) {
    const performance = cleared
      ? clamp(
          0.56 -
            Math.max(0, lost) * 0.16 +
            clamp((75 - time) / 150, -0.3, 0.3) +
            Math.min(12, Math.max(0, combo)) * 0.013 +
            clamp(accuracy) * 0.12 +
            Math.min(6, Math.max(0, powers)) * 0.008,
        )
      : clamp(0.2 - Math.max(0, lost) * 0.035 + clamp(accuracy) * 0.14);
    this.skill = clamp(
      this.skill +
        clamp(
          (performance - this.skill) * (cleared ? 0.18 : 0.24),
          -0.12,
          0.12,
        ),
    );
    this.samples++;
    this.last = performance;
    return this.skill;
  }
  difficulty(level) {
    return this.plan(level).difficulty;
  }
  plan(level) {
    const n = Math.max(1, Math.floor(num(level, 1))),
      slot = (n - 1) % 10,
      phase =
        slot === 9
          ? 'boss'
          : slot === 0 || slot === 5
            ? 'recovery'
            : slot === 4 || slot === 8
              ? 'peak'
              : 'build';
    const rhythm = [
      -0.1, -0.03, 0.01, 0.04, 0.09, -0.09, -0.01, 0.04, 0.12, 0.06,
    ][slot];
    const difficulty = clamp(
      0.22 + this.skill * 0.47 + Math.min(n - 1, 100) * 0.003 + rhythm,
      0.12,
      0.96,
    );
    return {
      difficulty,
      phase,
      dropRate: clamp(
        0.16 + (1 - difficulty) * 0.14 + (phase === 'recovery' ? 0.06 : 0),
        0.17,
        0.36,
      ),
      aid: clamp(1 - this.skill + (phase === 'recovery' ? 0.15 : 0)),
    };
  }
}
