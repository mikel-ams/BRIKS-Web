import { SONGS, SONG_IDS, arrange } from './score.js';
// Original, synthesized chiptune motifs. No external audio files.
export const THEMES = [
  [0, 7, 12, 7, 3, 7, 10, 7],
  [0, 3, 7, 10, 12, 10, 7, 3],
  [0, 0, 7, 12, 14, 12, 7, 5],
  [0, 5, 0, 7, 3, 10, 3, 7],
  [0, 7, 14, 12, 7, 5, 9, 12],
  [0, 4, 7, 11, 9, 7, 4, 2],
  [0, 3, 6, 10, 12, 6, 3, 1],
  [0, 12, 1, 7, 3, 14, 5, 10],
  [0, 7, 3, 12, 10, 5, 8, 3],
  [0, 12, 7, 15, 3, 10, 14, 19],
];
const MENU = [0, 4, 7, 12, 9, 7, 4, 7],
  BOSS = [
    [0, 0, 7, 3, 0, 10, 7, 3],
    [0, 7, 0, 10, 3, 12, 3, 10],
    [0, 12, 1, 13, 7, 10, 3, 15],
  ];
// Per-voice envelopes, independent channel levels and a shared peak-control bus.
export const MIX = Object.freeze({
  sfx: 0.14,
  lead: 0.052,
  bass: 0.085,
  maxVoices: 32,
  maxMusic: 10,
  master: 0.85,
});
export class Audio {
  constructor(settings) {
    this.s = settings;
    this.ctx = null;
    this.bus = null;
    this.last = 0;
    this.note = 0;
    this.track = '';
    this.nodes = new Set();
    this.voices = new Map();
    this.lastSfx = new Map();
    this.nextBeat = 0;
    this.menuCycle = 0;
    this.variants = new Map();
    this.sfxKey = '';
    this.sfxPan = 0;
  }
  unlock() {
    if (!this.s.sound) return;
    try {
      if (!this.ctx) {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        this.initBus();
      }
      if (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted')
        this.ctx.resume().catch(() => {});
    } catch {}
  }
  initBus() {
    const c = this.ctx,
      compressor = c.createDynamicsCompressor(),
      master = c.createGain();
    compressor.threshold.value = -12;
    compressor.knee.value = 10;
    compressor.ratio.value = 16;
    compressor.attack.value = 0.003;
    compressor.release.value = 0.12;
    master.gain.value = MIX.master;
    compressor.connect(master).connect(c.destination);
    this.bus = compressor;
  }
  tone(
    f,
    d = 0.08,
    type = 'square',
    volume = MIX.sfx,
    channel = 'sfx',
    pan = 0,
    delay = 0,
    endF = f,
  ) {
    const level =
      channel === 'music'
        ? (this.s.musicVolume ?? 0.65)
        : (this.s.sfxVolume ?? 0.8);
    if (
      !this.ctx ||
      !this.bus ||
      !this.s.sound ||
      !Number.isFinite(level) ||
      level <= 0 ||
      this.ctx.state !== 'running'
    )
      return;
    const musicCount = [...this.voices.values()].filter(
      (v) => v === 'music',
    ).length;
    if (
      this.nodes.size >= MIX.maxVoices ||
      (channel === 'music' && musicCount >= MIX.maxMusic)
    )
      return;
    const c = this.ctx,
      o = c.createOscillator(),
      g = c.createGain(),
      t = c.currentTime + Math.max(0, delay),
      peak = Math.min(MIX.sfx, volume) * Math.min(1, level),
      attack = Math.min(0.006, d * 0.1);
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (endF !== f)
      o.frequency.exponentialRampToValueAtTime(Math.max(20, endF), t + d * 0.9);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    g.gain.setValueAtTime(peak * 0.8, t + d * 0.48);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    const filter = c.createBiquadFilter?.();
    if (filter) {
      filter.type = 'lowpass';
      filter.frequency.value =
        channel === 'music' ? 2600 : Math.min(6500, Math.max(1100, f * 4));
      filter.Q.value = 0.5;
      o.connect(filter).connect(g);
    } else o.connect(g);
    let p = null;
    if (c.createStereoPanner) {
      p = c.createStereoPanner();
      p.pan.value = pan;
      g.connect(p).connect(this.bus);
    } else g.connect(this.bus);
    this.nodes.add(o);
    this.voices.set(o, channel);
    o.onended = () => {
      this.nodes.delete(o);
      this.voices.delete(o);
      o.disconnect();
      filter?.disconnect();
      g.disconnect();
      p?.disconnect();
    };
    o.start(t);
    o.stop(t + d);
  }
  silence(channel) {
    for (const o of this.nodes) {
      if (channel && this.voices.get(o) !== channel) continue;
      try {
        o.stop();
      } catch {}
    }
  }
  // Small deterministic sound motifs. Offsets use the audio clock, not timers.
  motif(notes, scale = 1) {
    if (!notes?.length) return;
    const key = this.sfxKey || 'generic',
      variant = ((this.variants.get(key) ?? -1) + 1) % 3;
    this.variants.set(key, variant);
    const v = [
      { pitch: 1, duration: 1, body: 0.065, texture: 0.018 },
      { pitch: 0.94, duration: 1.18, body: 0.085, texture: 0.028 },
      { pitch: 1.055, duration: 0.86, body: 0.055, texture: 0.038 },
    ][variant];
    for (const [f, d, w, amp, delay = 0, end = f, pan = 0] of notes) {
      const wave = variant === 1 && w === 'square' ? 'triangle' : w;
      this.tone(
        f * v.pitch,
        d * v.duration,
        wave,
        amp * scale * 0.86,
        'sfx',
        Math.max(-1, Math.min(1, pan + this.sfxPan)),
        delay,
        end * v.pitch,
      );
    }
    const [f, d] = notes[0];
    this.tone(
      Math.max(45, f * 0.45),
      Math.min(0.34, d * 1.5 * v.duration),
      'sine',
      v.body * scale,
      'sfx',
      this.sfxPan,
      0,
      Math.max(35, f * 0.26),
    );
    this.noise(
      Math.min(0.18, d * (variant === 1 ? 1.4 : 0.75)),
      v.texture * scale,
      variant,
      this.sfxPan,
    );
  }
  noise(d, volume, variant, pan) {
    const c = this.ctx,
      level = this.s.sfxVolume ?? 0.8;
    if (
      !c ||
      !this.bus ||
      !this.s.sound ||
      !level ||
      c.state !== 'running' ||
      !c.createBuffer ||
      this.nodes.size >= MIX.maxVoices
    )
      return;
    const length = Math.max(1, Math.ceil(c.sampleRate * d)),
      buf = c.createBuffer(1, length, c.sampleRate),
      samples = buf.getChannelData(0);
    let low = 0;
    for (let i = 0; i < length; i++) {
      const w = Math.random() * 2 - 1;
      low = low * 0.72 + w * 0.28;
      samples[i] =
        variant === 0 ? w * 0.6 + low * 0.4 : variant === 1 ? low : w - low;
    }
    const src = c.createBufferSource(),
      f = c.createBiquadFilter(),
      g = c.createGain(),
      t = c.currentTime;
    src.buffer = buf;
    f.type = 'lowpass';
    f.frequency.value = [3600, 1800, 5200][variant];
    g.gain.setValueAtTime(Math.max(0.0001, volume * level), t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    src.connect(f).connect(g);
    let p = null;
    if (c.createStereoPanner) {
      p = c.createStereoPanner();
      p.pan.value = pan;
      g.connect(p).connect(this.bus);
    } else g.connect(this.bus);
    this.nodes.add(src);
    this.voices.set(src, 'sfx');
    src.onended = () => {
      this.nodes.delete(src);
      this.voices.delete(src);
      src.disconnect();
      f.disconnect();
      g.disconnect();
      p?.disconnect();
    };
    src.start(t);
    src.stop(t + d);
  }
  event(e, detail, pos) {
    this.sfxKey =
      e +
      ':' +
      (typeof detail === 'string' || typeof detail === 'number' ? detail : '');
    this.sfxPan = pos
      ? Math.max(-0.6, Math.min(0.6, (pos.x / 144 - 0.5) * 1.2))
      : 0;
    if (e === 'enemyShot') {
      const f =
        [170, 480, 280, 120, 320, 610]['ABCDEF'.indexOf(String(detail)[0])] ||
        210;
      this.motif(
        [
          [f, 0.13, 'triangle', 0.1, 0, f * 0.52],
          [f * 1.6, 0.08, 'sine', 0.045],
        ],
        String(detail).endsWith('2') ? 1.15 : 1,
      );
      return;
    }
    if (e === 'bossDefeat' && Number.isInteger(detail)) {
      const f = 110 + detail * 16;
      this.motif(
        [
          [f, 0.35, 'triangle', 0.13, 0, 45],
          [f * 2, 0.24, 'sawtooth', 0.07, 0.12, 60],
          [392 + detail * 13, 0.22, 'sine', 0.1, 0.32],
        ],
        1,
      );
      return;
    }
    if (e === 'bossGuard') {
      this.motif([
        [360, 0.09, 'triangle', 0.08, 0, 210],
        [730, 0.045, 'sine', 0.035],
      ]);
      return;
    }
    if (e === 'surfaceBounce' && ['wall', 'shield'].includes(detail)) {
      this.motif([
        [detail === 'wall' ? 160 : 420, 0.055, 'triangle', 0.045, 0, 120],
      ]);
      return;
    }
    if (e === 'powerStrike') {
      this.motif([
        [130, 0.12, 'triangle', 0.1, 0, 370],
        [660, 0.08, 'sine', 0.06],
      ]);
      return;
    }

    const now = this.ctx?.currentTime ?? 0;
    if (
      [
        'laserShot',
        'fireHit',
        'explosion',
        'uiClick',
        'uiSelect',
        'uiToggle',
      ].includes(e)
    ) {
      const min = e === 'fireHit' ? 0.085 : e === 'laserShot' ? 0.12 : 0.045;
      if (now - (this.lastSfx.get(e) ?? -Infinity) < min) return;
      this.lastSfx.set(e, now);
    }
    if (e === 'power') {
      this.motif(POWER_AUDIO[detail] || POWER_AUDIO.life);
      return;
    }
    if (e === 'jam' && (detail === 'invert' || detail === 'freeze')) {
      this.motif(PENALTY_AUDIO[detail]);
      return;
    }
    if (e === 'penalty') {
      this.motif(PENALTY_AUDIO[detail] || PENALTY_AUDIO.freeze);
      return;
    }
    if (e === 'bounce' && detail === 'sticky') {
      this.motif([
        [440, 0.12, 'sine', 0.1, 0, 155],
        [740, 0.08, 'triangle', 0.045, 0.055],
      ]);
      return;
    }
    if (SFX[e]) {
      this.motif(SFX[e]);
      return;
    }
    const tones = {
      launch: 440,
      bounce: 220,
      hit: 330,
      break: 660,
      lost: 165,
      boss: 220,
      guard: 190,
      jam: 180,
      bossPhase: 392,
      bossDefeat: 784,
      clear: 1046,
      over: 123,
      achievement: 1174,
    };
    if (tones[e])
      this.motif([
        [
          tones[e],
          e === 'lost' ? 0.24 : 0.105,
          e === 'boss' ? 'triangle' : 'square',
          MIX.sfx,
          0,
          tones[e] * 0.72,
        ],
      ]);
  }
  music(t, ch, boss, menu = false) {
    if (!this.s.sound || !this.s.musicVolume || this.ctx?.state !== 'running')
      return;
    const phase = boss?.alive ? Math.max(1, Math.min(3, boss.phase)) : 0;
    const pref = SONGS[this.s.musicStyle] ? this.s.musicStyle : 'auto';
    let track =
      (menu ? 'menu' : phase ? 'boss' + phase : 'ch' + ch) + ':' + pref;
    if (track !== this.track) {
      this.silence('music');
      this.track = track;
      this.note = 0;
      this.nextBeat = t;
      this.menuCycle = 0;
    }
    if (t + 0.035 < this.nextBeat) return;
    const id =
        pref !== 'auto'
          ? pref
          : SONG_IDS[menu ? Math.floor(this.note / 128) % 3 : ch % 3],
      song = SONGS[id];
    const interval = song.step * (phase ? [0.88, 0.78, 0.7][phase - 1] : 1);
    const i = this.note++;
    // Avoid bursts after suspension; each step schedules only its own voices.
    const delay = Math.max(0, this.nextBeat - t);
    this.nextBeat = Math.max(this.nextBeat + interval, t + 0.025);
    this.last = t;
    const notes = arrange(song, i, menu ? 0 : ch % 5, phase);
    if (!menu && i % 64 >= 48 && i % 2 === 0) {
      const motif = phase ? BOSS[phase - 1] : THEMES[ch % 10];
      notes.push({
        f:
          261.62 * 2 ** ((motif[((i / 2) | 0) % motif.length] + (ch % 5)) / 12),
        d: interval * 0.8,
        w: 'triangle',
        g: 0.032,
        pan: -0.32,
      });
    }
    for (const n of notes)
      this.tone(
        n.f,
        n.d,
        n.w === 'square' ? 'triangle' : n.w,
        n.g,
        'music',
        n.pan,
        delay,
      );
    if (i % 4 === 0 && notes.length)
      this.tone(
        Math.max(45, notes[0].f / 2),
        interval * 0.8,
        'sine',
        0.035,
        'music',
        0,
        delay,
      );
  }
}
const POWER_AUDIO = {
  cannon: [
    [110, 0.14, 'square', 0.1, 0, 75],
    [550, 0.1, 'triangle', 0.09, 0.08],
    [880, 0.12, 'square', 0.07, 0.16],
  ],
  ballBig: [
    [175, 0.22, 'triangle', 0.12, 0, 520],
    [784, 0.11, 'sine', 0.08, 0.12],
  ],
  ballSmall: [
    [880, 0.18, 'triangle', 0.1, 0, 330],
    [260, 0.11, 'sine', 0.07, 0.1],
  ],
  wide: [
    [220, 0.19, 'triangle', 0.12, 0, 440],
    [660, 0.1, 'square', 0.07, 0.09],
  ],
  small: [
    [660, 0.16, 'triangle', 0.12, 0, 220],
    [165, 0.08, 'square', 0.06, 0.08],
  ],
  multi: [
    [440, 0.11, 'triangle', 0.1],
    [660, 0.11, 'triangle', 0.09, 0.055],
    [880, 0.17, 'square', 0.09, 0.11],
  ],
  slow: [[523, 0.25, 'sine', 0.12, 0, 220]],
  fast: [[220, 0.2, 'sawtooth', 0.09, 0, 880]],
  sticky: [
    [180, 0.19, 'triangle', 0.11, 0, 460],
    [784, 0.09, 'sine', 0.07, 0.1],
  ],
  laser: [
    [220, 0.22, 'sawtooth', 0.08, 0, 720],
    [1040, 0.1, 'square', 0.08, 0.14],
  ],
  fire: [
    [165, 0.27, 'sawtooth', 0.1, 0, 490],
    [880, 0.12, 'triangle', 0.065, 0.06, 350],
  ],
  blast: [
    [130, 0.3, 'triangle', 0.13, 0, 45],
    [520, 0.13, 'square', 0.08, 0, 125],
  ],
  life: [
    [523, 0.13, 'triangle', 0.12],
    [659, 0.13, 'triangle', 0.1, 0.08],
    [784, 0.23, 'square', 0.1, 0.16],
  ],
  shield: [
    [392, 0.19, 'sine', 0.1],
    [587, 0.22, 'triangle', 0.1, 0.06],
    [784, 0.19, 'sine', 0.07, 0.12],
  ],
  skip: [
    [392, 0.1, 'square', 0.08],
    [784, 0.1, 'square', 0.1, 0.07],
    [1174, 0.22, 'triangle', 0.1, 0.14],
  ],
  thunder: [
    [180, 0.12, 'triangle', 0.1, 0, 420],
    [960, 0.15, 'sine', 0.08, 0.04],
  ],
};
const PENALTY_AUDIO = {
  drain: [[330, 0.25, 'triangle', 0.12, 0, 90]],
  invert: [
    [660, 0.17, 'square', 0.08, 0, 165],
    [165, 0.17, 'square', 0.08, 0.13, 660],
  ],
  freeze: [
    [990, 0.22, 'sine', 0.08, 0, 660],
    [220, 0.25, 'triangle', 0.1, 0.12, 110],
  ],
};
const SFX = {
  cannonShot: [[160, 0.055, 'square', 0.075, 0, 80]],
  tracerShot: [
    [960, 0.15, 'sawtooth', 0.085, 0, 260],
    [160, 0.1, 'triangle', 0.09],
  ],
  tracerBreak: [
    [210, 0.12, 'triangle', 0.12, 0, 65],
    [780, 0.08, 'square', 0.06],
  ],
  uiClick: [[660, 0.035, 'triangle', 0.065, 0, 520]],
  uiSelect: [
    [523, 0.05, 'sine', 0.07],
    [784, 0.075, 'triangle', 0.06, 0.04],
  ],
  uiToggle: [[440, 0.06, 'triangle', 0.06, 0, 600]],
  laserShot: [
    [1500, 0.07, 'square', 0.075, 0, 360, -0.25],
    [960, 0.065, 'triangle', 0.06, 0, 280, 0.25],
  ],
  fireHit: [[290, 0.11, 'sawtooth', 0.055, 0, 110]],
  explosion: [
    [135, 0.28, 'triangle', 0.13, 0, 35],
    [430, 0.15, 'sawtooth', 0.09, 0, 70],
  ],
  thunder: [
    [94, 0.27, 'sawtooth', 0.12, 0, 40],
    [1240, 0.1, 'triangle', 0.11, 0, 170],
    [420, 0.14, 'square', 0.075, 0.07, 80],
  ],
  launch: [[330, 0.12, 'triangle', 0.11, 0, 780]],
  bounce: [[240, 0.075, 'triangle', 0.13, 0, 180]],
  break: [
    [660, 0.085, 'square', 0.1, 0, 440],
    [1040, 0.05, 'triangle', 0.055],
  ],
  guard: [
    [280, 0.16, 'triangle', 0.13, 0, 140],
    [740, 0.1, 'sine', 0.05],
  ],
  bossPhase: [
    [220, 0.24, 'sawtooth', 0.1, 0, 440],
    [440, 0.25, 'triangle', 0.08, 0.12, 660],
  ],
  bossDefeat: [
    [392, 0.13, 'triangle', 0.11],
    [523, 0.13, 'square', 0.09, 0.09],
    [784, 0.3, 'triangle', 0.12, 0.18],
  ],
  clear: [
    [523, 0.13, 'triangle', 0.1],
    [659, 0.13, 'triangle', 0.09, 0.09],
    [784, 0.13, 'square', 0.08, 0.18],
    [1046, 0.3, 'triangle', 0.12, 0.27],
  ],
  achievement: [
    [784, 0.12, 'triangle', 0.09],
    [1046, 0.12, 'triangle', 0.1, 0.08],
    [1318, 0.24, 'sine', 0.12, 0.16],
  ],
  over: [
    [330, 0.18, 'triangle', 0.11, 0, 220],
    [196, 0.28, 'triangle', 0.1, 0.16, 98],
  ],
};
export { POWER_AUDIO, PENALTY_AUDIO, SFX };
