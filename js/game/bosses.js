import { t } from '../i18n/t.js';
import { chooseShot, shotSpec } from './boss-shots.js';
import {
  WIDTH,
  INITIAL_BOSS_HP,
  BOSS_VERTICAL_AMPLITUDE,
  BOSS_TIMING,
  SCORING,
} from '../config/constants.js';
// All combat timing is simulation time, never wall-clock time.
export const BOSSES = [
  {
    name: 'BIT GUARD',
    rule: 'Escudo intermitente: golpea cuando se abra.',
    kind: 'shield',
    w: 46,
  },
  { name: 'CRUSHER', rule: t('s0061'), kind: 'barrier', w: 42 },
  { name: 'REACTOR X', rule: t('s0062'), kind: 'core', w: 48 },
  {
    name: 'IRON WALL',
    rule: 'Rompe las placas para abrir el blindaje.',
    kind: 'armor',
    w: 54,
  },
  { name: 'ORBIT KING', rule: t('s0063'), kind: 'orbit', w: 40 },
  { name: 'MIRAGE', rule: t('s0064'), kind: 'clone', w: 34 },
  {
    name: 'GHOST CORE',
    rule: 'Espera a que el fantasma se materialice.',
    kind: 'ghost',
    w: 40,
  },
  {
    name: 'GLITCH',
    rule: 'Esquiva los fragmentos que cambian de carril.',
    kind: 'glitch',
    w: 40,
  },
  {
    name: 'OVERLORD',
    rule: 'Destruye las celdas que regeneran su vida.',
    kind: 'regen',
    w: 48,
  },
  { name: 'ZERO PRIME', rule: t('s0065'), kind: 'zero', w: 48 },
];
export const VERTICAL_AMPLITUDE = [...BOSS_VERTICAL_AMPLITUDE];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export function createBoss(ch, level = (ch + 1) * 10) {
  const id = ((ch % 10) + 10) % 10,
    d = BOSSES[id],
    hp = INITIAL_BOSS_HP[id];
  const b = {
    id,
    enhancedAllowed: level >= 40,
    name: d.name,
    rule: d.rule,
    kind: d.kind,
    hp,
    max: hp,
    x: (WIDTH - d.w) / 2,
    y: 76,
    w: d.w,
    h: 16,
    phase: 1,
    alive: true,
    t: 0,
    phaseTime: 0,
    attackClock: 0,
    attackIndex: 0,
    warning: null,
    shots: [],
    parts: [],
    armor: [2, 2, 2],
    cells: [2, 2],
    regenBudget: 4,
    regenClock: 0,
    open: true,
    mode: d.kind,
    reward: 0,
  };
  layout(b, WIDTH);
  return b;
}
function part(b, id, x, y, w, h, kind, hp = Infinity) {
  return { id, x: clamp(x, 2, 142 - w), y, w, h, kind, hp, color: b.id % 6 };
}
function layout(b, w) {
  const t = b.t,
    pt = b.phaseTime,
    phase = b.phase,
    span = (w - b.w) / 2 - 6;
  let x = (w - b.w) / 2,
    y = 76;
  switch (b.kind) {
    case 'shield':
      x += Math.sin(t * 0.95) * span * 0.55;
      break;
    case 'barrier':
      x += Math.sin(t * 1.15) * span * 0.72;
      break;
    case 'core':
      x += Math.sin(t * 0.65) * span * 0.58;

      break;
    case 'armor':
      x += Math.sin(t * 0.55) * span * 0.38;
      break;
    case 'orbit':
      x += Math.sin(t * 0.9) * span * 0.65;

      break;
    case 'clone':
      x += Math.sin(t * 1.05) * span * 0.83;
      break;
    case 'ghost':
      x += Math.sin(t * 0.8) * span * 0.8;

      break;
    case 'glitch': {
      const k = Math.floor(t / (phase === 3 ? 2.4 : 3.4));
      x = [8, (w - b.w) / 2, w - b.w - 8][k % 3] + Math.sin(t * 2) * 3;
      break;
    }
    case 'regen':
      x += Math.sin(t * 0.7) * span * 0.55;
      break;
    case 'zero':
      x += Math.sin(t * (0.6 + phase * 0.22)) * span * 0.7;

      break;
  }
  b.x = clamp(x, 4, w - b.w - 4);
  const amp = VERTICAL_AMPLITUDE[b.id] * (0.65 + 0.175 * (phase - 1));
  y = clamp(76 + Math.sin(t * (0.8 + b.id * 0.06)) * amp, b.minY ?? 48, 120);
  b.y = y;
  b.parts = [];
  b.mode = b.kind === 'zero' ? ['shield', 'core', 'orbit'][phase - 1] : b.kind;
  b.open = true;
  const cx = b.x + b.w / 2,
    by = b.y + b.h;
  switch (b.mode) {
    case 'shield':
      b.open = pt % BOSS_TIMING.shieldCycle < BOSS_TIMING.shieldOpenDuration;
      break;
    case 'barrier': {
      let gap = 24 - phase * 3,
        offset = Math.sin(t * 1.6) * 23,
        mid = clamp(cx + offset, 30, 114);
      b.parts.push(
        part(b, 'left', mid - gap / 2 - 27, by + 8, 27, 5, 'barrier'),
        part(b, 'right', mid + gap / 2, by + 8, 27, 5, 'barrier'),
      );
      break;
    }
    case 'armor':
      b.open = !b.armor.some((v) => v > 0);
      for (let i = 0; i < 3; i++)
        if (b.armor[i] > 0)
          b.parts.push(
            part(
              b,
              'a' + i,
              b.x + (i * b.w) / 3,
              by + 3,
              b.w / 3 - 1,
              5,
              'armor',
              b.armor[i],
            ),
          );
      break;
    case 'orbit':
      for (let i = 0; i < (phase === 1 ? 2 : 3); i++) {
        let a =
          t * (1.3 + phase * 0.35) + (i * Math.PI * 2) / (phase === 1 ? 2 : 3);
        b.parts.push(
          part(
            b,
            'o' + i,
            cx + Math.cos(a) * (b.w / 2 + 10) - 4,
            by + 11 + Math.sin(a) * 8,
            8,
            6,
            'satellite',
          ),
        );
      }
      break;
    case 'clone':
      for (const [i, pos] of [8, 104].entries()) {
        let xx = pos + Math.sin(t * 1.3 + i) * 5;
        if (Math.abs(xx - b.x) > b.w + 2)
          b.parts.push(part(b, 'c' + i, xx, y, 32, 14, 'clone'));
      }
      break;
    case 'ghost':
      b.open = pt % BOSS_TIMING.ghostCycle < BOSS_TIMING.ghostOpenDuration;
      break;
    case 'glitch':
      for (let i = 0; i < phase; i++)
        b.parts.push(
          part(
            b,
            'g' + i,
            clamp(cx - 5 + Math.sin(t * 2.4 + i * 2) * 36, 5, 129),
            by + 10 + i * 5,
            10,
            4,
            'glitch',
          ),
        );
      break;
    case 'regen':
      for (let i = 0; i < 2; i++)
        if (b.cells[i] > 0)
          b.parts.push(
            part(
              b,
              'r' + i,
              b.x + (i ? b.w - 10 : 0),
              by + 5,
              10,
              8,
              'cell',
              b.cells[i],
            ),
          );
      break;
  }
}
export function syncPhase(b) {
  const next = b.hp > (b.max * 2) / 3 ? 1 : b.hp > b.max / 3 ? 2 : 3;
  if (next <= b.phase) return false;
  b.phase = next;
  b.phaseTime = 0;
  b.attackClock = 0;
  b.warning = null;
  b.shots = [];
  layout(b, WIDTH);
  return true;
}
function attack(b, paddleX) {
  const cx = b.x + b.w / 2,
    idx = b.attackIndex++,
    p = b.phase;
  let targets;
  switch (b.id) {
    case 0:
      targets = [paddleX];
      break;
    case 1:
      targets = [24 + (idx % 3) * 32, 120 - (idx % 3) * 32];
      break;
    case 2:
      targets = [paddleX - 18, paddleX + 18];
      break;
    case 3:
      targets = [24, 72, 120].filter((_, i) => i !== idx % 3);
      break;
    case 4:
      targets = [36 + Math.sin(idx) * 18, 108 - Math.sin(idx) * 18];
      break;
    case 5:
      targets = [paddleX, idx % 2 ? 24 : 120];
      break;
    case 6:
      targets = [paddleX + (idx % 2 ? 16 : -16)];
      break;
    case 7:
      targets = [16 + ((idx * 37) % 112), 16 + ((idx * 37 + 54) % 112)];
      break;
    case 8:
      targets = [cx - 22, cx + 22];
      break;
    default:
      targets =
        p === 1
          ? [paddleX]
          : p === 2
            ? [paddleX - 20, paddleX + 20]
            : [24, 72, 120].filter((_, i) => i !== idx % 3);
  }
  if (p === 3 && targets.length === 1) targets.push(WIDTH - targets[0]);
  const patterns = [
    'classic',
    'sweep',
    'fan',
    'zigzag',
    'cross',
    'burst',
    'paired',
    'drift',
    'gate',
    'cascade',
  ];
  const count = Math.min(patterns.length, 1 + b.id + p - 1),
    kind = patterns[idx % count];
  if (kind === 'sweep')
    targets = [16 + ((idx * 23) % 112), 16 + ((idx * 23 + 36) % 112)];
  if (kind === 'fan') targets = [paddleX - 27, paddleX, paddleX + 27];
  if (kind === 'zigzag')
    targets = [28, 72, 116].filter((_, i) => i !== idx % 3);
  if (kind === 'cross') targets = [22, 122];
  if (kind === 'burst')
    targets = [20, 52, 92, 124].filter((_, i) => i !== idx % 4);
  if (kind === 'paired')
    targets = [paddleX - 32, paddleX - 15, paddleX + 15, paddleX + 32];
  if (kind === 'drift') targets = [36, 108];
  if (kind === 'gate')
    targets = [12, 36, 60, 84, 108, 132].filter(
      (_, i) => i !== idx % 6 && i !== (idx + 1) % 6,
    );
  if (kind === 'cascade')
    targets = [18 + (idx % 3) * 8, 53, 91, 126 - (idx % 3) * 8];
  const lanes = [...new Set(targets.map((x) => Math.round(clamp(x, 8, 136))))];
  const spec = chooseShot(b, idx);
  return {
    time: spec.warning,
    lanes,
    kind,
    type: spec.id,
    enhanced: spec.enhanced,
  };
}
export function updateBoss(
  b,
  dt,
  w,
  paddleX = WIDTH / 2,
  minY = 48,
  onMiss = () => {},
) {
  if (!b.alive) return;
  b.t += dt;
  b.hitFlash = Math.max(0, (b.hitFlash || 0) - dt);
  b.guardFlash = Math.max(0, (b.guardFlash || 0) - dt);
  b.phaseTime += dt;
  b.minY = minY;
  layout(b, w);
  if (b.mode === 'regen' && b.cells.some((x) => x > 0) && b.regenBudget > 0) {
    b.regenClock += dt;
    if (b.regenClock >= BOSS_TIMING.regenInterval) {
      b.regenClock = 0;
      const ceiling =
        b.phase === 1
          ? b.max
          : b.phase === 2
            ? Math.floor((b.max * 2) / 3)
            : Math.floor(b.max / 3);
      if (b.hp < ceiling) {
        b.hp++;
        b.regenBudget--;
      }
    }
  }
  if (b.warning) {
    b.warning.time -= dt;
    if (b.warning.time <= 0) {
      const spec = shotSpec(b.warning.type, b.warning.enhanced);
      for (const x of b.warning.lanes)
        if (b.shots.length < BOSS_TIMING.maxShots)
          b.shots.push({
            x,
            y: b.y + b.h + 12,
            w: spec.w,
            h: spec.h,
            vy:
              (BOSS_TIMING.shotBaseSpeed +
                b.id * BOSS_TIMING.shotBossSpeed +
                b.phase * BOSS_TIMING.shotPhaseSpeed) *
              spec.speed,
            type: spec.id,
            enhanced: spec.enhanced,
            motion: spec.motion,
            kind: b.warning.kind,
            baseX: x,
            t: 0,
            vx: b.warning.kind === 'cross' ? (x < WIDTH / 2 ? 23 : -23) : 0,
          });
      b.warning = null;
      b.attackClock = 0;
    }
  } else if (b.phaseTime > BOSS_TIMING.attackDelay) {
    b.attackClock += dt;
    if (
      b.attackClock >=
      Math.max(
        BOSS_TIMING.attackMinInterval,
        BOSS_TIMING.attackBaseInterval -
          b.id * BOSS_TIMING.attackBossScale -
          b.phase * BOSS_TIMING.attackPhaseScale,
      )
    )
      b.warning = attack(b, paddleX);
  }
  for (const s of b.shots) {
    s.t = (s.t || 0) + dt;
    s.y += s.vy * dt;
    if (s.motion === 'zigzag')
      s.x = clamp(s.baseX + Math.sin(s.t * 6) * 12, 5, w - 5);
    else if (s.motion === 'wave')
      s.x = clamp(s.baseX + Math.sin(s.t * 4) * 9, 5, w - 5);
    else if (s.kind === 'zigzag')
      s.x = clamp(s.baseX + Math.sin(s.t * 5) * 12, 5, w - 5);
    else if (s.kind === 'cross') {
      s.x += s.vx * dt;
      if (s.x < 5 || s.x > w - 5) {
        s.x = clamp(s.x, 5, w - 5);
        s.vx *= -1;
      }
    } else if (s.kind === 'burst') s.y += s.vy * 0.22 * dt;
    else if (s.kind === 'drift')
      s.x = clamp(s.baseX + Math.sin(s.t * 2.1) * 23, 5, w - 5);
    else if (s.kind === 'cascade')
      s.y += s.vy * 0.25 * Math.sin(s.t * 5 + s.baseX * 0.1) * dt;
  }
  for (const shot of b.shots)
    if (shot.y >= BOSS_TIMING.shotOffscreenY) onMiss(shot);
  b.shots = b.shots.filter((s) => s.y < BOSS_TIMING.shotOffscreenY);
}
export function bossTargets(b) {
  return b?.alive ? [...b.parts, b] : [];
}
export function weakRange(b) {
  const half = b.mode === 'core' ? (b.phase === 3 ? 9 : 12) : b.w / 2;
  return [b.x + b.w / 2 - half, b.x + b.w / 2 + half];
}
export function hitTarget(b, target, x, power = 1, normal = null) {
  if (!b.alive) return 'none';
  if (target !== b) {
    if (target.kind === 'armor' || target.kind === 'cell') {
      let list = target.kind === 'armor' ? b.armor : b.cells,
        index = Number(target.id[1]);
      if (list[index] > 0) {
        list[index]--;
        layout(b, WIDTH);
        return 'part';
      }
    }
    return 'guard';
  }
  if (!b.open || (b.mode === 'armor' && b.armor.some((v) => v > 0)))
    return 'guard';
  const [left, right] = weakRange(b);
  const lateral = normal && Math.abs(normal.nx) > Math.abs(normal.ny);
  if (!lateral && (x < left || x > right)) return 'guard';
  const factor = lateral
    ? SCORING.sideDamage
    : normal?.ny < 0
      ? SCORING.rearDamage
      : 1;
  b.hp = Math.max(0, b.hp - Math.max(0, power) * factor);
  if (!b.hp) {
    b.alive = false;
    b.parts = [];
    b.shots = [];
    b.warning = null;
    return 'defeat';
  }
  return syncPhase(b) ? 'phase' : 'hit';
}
export function clearThreats(b) {
  if (b) {
    b.shots = [];
    b.warning = null;
    b.attackClock = 0;
  }
}
