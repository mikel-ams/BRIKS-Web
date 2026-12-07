import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Game } from '../js/engine/physics.js';
import { finishGame, normalizePolicy } from '../js/engine/policy.js';
import { PowerDeck } from '../js/game/powerups.js';
import { getLevel } from '../js/game/levels.js';
import { Director } from '../js/ai/director.js';
import { createSession, startSession, endSession } from '../js/app/session.js';
import { createPersistence } from '../js/app/persistence.js';
import { createRouter } from '../js/app/router.js';
import { MODES, getMode } from '../js/modes/index.js';
import { EXPANSION_MODE_IDS } from '../js/config/modes.js';
import { normalizeTelemetry, Telemetry } from '../js/game/telemetry.js';
import { normalize, track } from '../js/game/arcade.js';
import { makeBackup, validateBackup, restoreBackup, recoveryBackup } from '../js/core/backup.js';
import { resetData } from '../js/core/storage.js';
import { startRuntime } from '../js/app/runtime.js';

import { TIMEATTACK_SECONDS, TIMEATTACK_LOSS_PENALTY, timeAttackLevel } from '../js/game/timeattack.js';
const hand = JSON.parse(readFileSync(new URL('../data/levels.json', import.meta.url)));
const level = n => getLevel(n, 'campaign', hand, new Director(.4));
const dt = 1/120;
function store(initial = {}) {
  const data = new Map(Object.entries(initial).map(([k,v]) => ['briks.'+k, JSON.stringify(v)]));
  return { get length(){return data.size;}, key:i=>[...data.keys()][i]??null,
    getItem:k=>data.get(k)??null, setItem:(k,v)=>data.set(k,String(v)), removeItem:k=>data.delete(k) };
}
test('all seven modes are active, and invalid/prototype IDs are rejected', () => {
  assert.deepEqual(Object.keys(MODES), ['campaign','endless','marathon','timeattack','daily','bossrush','ghost']);
  assert.equal(getMode('timeattack').id, 'timeattack');
  for (const id of EXPANSION_MODE_IDS) assert.equal(getMode(id).id,id);
  for (const id of ['constructor','__proto__','toString']) assert.throws(()=>getMode(id));
});
test('run state belongs to session and is retained across levels but reset on new run', () => {
  const game = {score:25,lives:2}; const s = createSession(()=>game);
  const createRun = () => ({elapsed:0});
  startSession(s,{mode:'bossrush',level:1,createRun}); const run = s.run; run.elapsed=9;
  startSession(s,{mode:'bossrush',level:2,reset:false,createRun});
  assert.equal(s.run,run); assert.equal(s.run.elapsed,9); assert.equal(s.score,25);
  endSession(s); startSession(s,{mode:'bossrush',level:1,createRun}); assert.notEqual(s.run,run);
  startSession(s,{mode:'campaign',level:1}); assert.equal(s.run,null);
});
test('loss policy substitutes cost on ball and drain without reducing lives; shield protects drain', () => {
  const events=[], losses=[]; const g=new Game(e=>events.push(e));
  g.load(level(1),true,{lifeCost:0,onLoss:(_,cause)=>losses.push(cause)});
  g.launch(); g.balls=[]; g.update(dt);
  assert.equal(g.lives,3); assert.equal(g.state,'ready'); assert.equal(g.balls.length,1); assert.equal(g.lost,1);
  g.shield=true; g.power('drain'); assert.equal(g.lost,1); assert.equal(g.shield,false);
  g.power('drain'); assert.equal(g.lives,3); assert.equal(g.lost,2); assert.deepEqual(losses,['ball','drain']);
  assert.equal(events.filter(e=>e==='lost').length,2);
});
test('loss callback can terminate immediately without respawn or repeated terminal events', () => {
  const events=[]; const g=new Game(e=>events.push(e));
  g.load(level(1),true,{lifeCost:0,onLoss:finishGame}); g.launch(); g.balls=[]; g.update(dt);
  assert.equal(g.state,'over'); assert.equal(g.balls.length,0); assert.equal(finishGame(g),false);
  g.update(dt); assert.equal(events.filter(e=>e==='over').length,1);
});
test('boss victory policy gives fixed reward, no life, waits cinematic, then clears with auxiliary blocks', () => {
  const events=[]; const g=new Game(e=>events.push(e));
  g.load(level(10),true,{bossReward:1000,bossLifeReward:0,clearOnBossDefeat:true});
  g.lives=2; g.launch(); g.boss.open=true; g.boss.hp=1; g.boss.armor?.fill(0);
  const b=g.boss;
  assert.equal(g.bossHit(b,b.x+b.w/2,100,{nx:1,ny:0}),'defeat');
  assert.equal(g.lives,2); assert.equal(b.reward,1000); assert.equal(g.score,1100); assert.ok(g.bossDeath);
  assert.ok(g.blocks.some(b=>b.alive&&b.type!=='X')); assert.equal(g.state,'play');
  for(let i=0;i<400&&g.state==='play';i++) g.update(dt);
  assert.equal(g.state,'clear'); assert.equal(events.filter(e=>e==='clear').length,1);
  g.load(level(10),true); assert.equal(g.policy.bossReward,undefined); assert.equal(g.policy.bossLifeReward,1);
});
test('seeded mode streams are reproducible and restart retains policy; default load clears it', () => {
  const a=new Game(), b=new Game();
  a.load(level(1),true,{deterministicSeed:20261130,excludedPowers:['life','skip']});
  b.load(level(1),true,{deterministicSeed:20261130,excludedPowers:['life','skip']});
  assert.deepEqual(Array.from({length:40},()=>a.dropRandom()),Array.from({length:40},()=>b.dropRandom()));
  a.launch(); b.launch(); assert.deepEqual(a.balls,b.balls);
  a.restartLevel(); assert.equal(a.policy.deterministicSeed,20261130); assert.deepEqual(a.policy.excludedPowers,['life','skip']);
  a.load(level(1),true); assert.equal(a.policy.deterministicSeed,undefined); assert.deepEqual(a.policy.excludedPowers,[]);
  assert.throws(()=>normalizePolicy({lifeCost:-1})); assert.throws(()=>normalizePolicy({deterministicSeed:NaN}));
});
test('excluded powerups cannot be drawn or applied', () => {
  let state=123; const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  const deck=new PowerDeck(rand,['life','skip']);
  for(let i=0;i<3000;i++) assert.ok(!['life','skip'].includes(deck.pickDrop(.55,1,{},false,false)));
  const g=new Game(); g.load(level(1),true,{excludedPowers:['life','skip']});
  g.power('life'); g.power('skip'); assert.equal(g.lives,3); assert.equal(g.state,'ready');
});
test('telemetry recognizes all future modes without mutating legacy counters or creating unused buckets', () => {
  const t=new Telemetry({}), a=normalize({}); const prior=JSON.stringify(a);
  assert.deepEqual(Object.keys(t.data.modes),['campaign','endless','marathon']);
  const g=new Game(); g.load(level(1),true);
  for(const mode of EXPANSION_MODE_IDS){
    t.start(g,mode,'adaptive'); t.event('break','N',g); t.finish('clear',g);
    for(const e of ['start','break','clear','bossDefeat','power']) track(a,e,g,mode,'adaptive','cannon');
  }
  assert.equal(JSON.stringify(a),prior); assert.deepEqual(t.data.levels,{});
  const restored=normalizeTelemetry(t.data);
  for(const mode of EXPANSION_MODE_IDS) assert.equal(restored.modes[mode].clear,1);
  assert.equal(restored.history.length,4);
});

test('timeattack mode runs a logical countdown, penalizes losses by five seconds, and records best blocks', () => {
  const mode = getMode('timeattack');
  const writes = new Map();
  const persistence = createPersistence({
    read: (k, fallback) => writes.has('briks.' + k) ? writes.get('briks.' + k) : fallback,
    write: (k, v) => { writes.set('briks.' + k, v); return true; },
  });
  const run = mode.createRun();
  const g = new Game();
  g.load(timeAttackLevel(20261130), true, mode.enginePolicy({ game: g, session: {}, run }));
  g.sessionRun = run;
  mode.onStart({ game: g, run, persistence, reset: true });
  assert.equal(run.timeLeft, TIMEATTACK_SECONDS);
  assert.equal(persistence.readMode('timeattackRuns', 0), 1);
  g.launch();
  mode.onTick({ game: g, run, stateBefore: 'play', cinematicBefore: false }, 10);
  assert.equal(Math.round(run.timeLeft), TIMEATTACK_SECONDS - 10);
  g.balls = [];
  g.update(dt);
  assert.equal(Math.round(run.timeLeft), TIMEATTACK_SECONDS - 10 - TIMEATTACK_LOSS_PENALTY);
  run.timeLeft = 0.01;
  mode.onTick({ game: g, run, stateBefore: 'ready', cinematicBefore: false }, 0.02);
  assert.equal(g.state, 'over');
  assert.equal(run.timedOut, true);
  run.blocksDestroyed = 17;
  mode.record({ game: g, run, persistence });
  assert.equal(persistence.readMode('timeattackBest', 0), 17);
  assert.equal(persistence.readMode('timeattackStats', {}).bestBlocks, 17);
});

test('timeattack summary and next-action hooks expose the single-run UX', () => {
  const mode = getMode('timeattack');
  const run = { seed: 77, timeLeft: 38, totalBlocks: 45, blocksDestroyed: 21 };
  const labels = mode.hud({ game: { blocks: [] }, run });
  assert.equal(labels.modeLabel, 'CONTRARRELOJ');
  assert.equal(labels.rightValue, '0:38');
  assert.match(labels.levelLabel, /21/);
  const summary = mode.summary({ game: { score: 2500 }, run });
  assert.match(summary, /Bloques destruidos: 21 \/ 45/);
  assert.match(summary, /Tiempo restante: 0:38/);
  const next = mode.nextAction({ begin: () => 'ok' });
  assert.equal(next.label, 'JUGAR DE NUEVO');
  assert.equal(mode.retryLabel(), 'JUGAR DE NUEVO');
});

test('validated mode persistence preserves write return and blocks writes during restore', () => {
  const calls=[]; const p=createPersistence({read:(_,fallback)=>fallback,write:(k,v)=>{calls.push([k,v]);return v!==7;}});
  assert.equal(p.saveMode('bossrushBestBoss',11),false); assert.equal(p.saveMode('progress',10),false);
  assert.equal(p.saveMode('bossrushBestBoss',7),false); assert.equal(p.saveMode('bossrushBestBoss',8),true);
  p.setRestoring(true); assert.equal(p.saveMode('timeattackRuns',3),false); assert.equal(calls.length,2);
  assert.equal(p.readMode('daily',null),null);
});
test('backup/recovery include new scalar and structured records; invalid daily dates rejected', () => {
  const data={bossrushBest:125.5,bossrushBestBoss:8,bossrushStats:{runs:4},daily:{date:'2026-11-30',played:true,status:'clear',stars:3,lost:0,score:2500},dailyStreak:{current:1,best:1,lastDate:'2026-11-30'},timeattackBest:30,timeattackRuns:4,timeattackStats:{score:1000},ghostStats:{wins:1}};
  const source=store(data), dest=store({timeattackBest:9,progress:15});
  assert.deepEqual(validateBackup(makeBackup(source)),data);
  restoreBackup(makeBackup(source),dest); assert.equal(JSON.parse(dest.getItem('briks.progress')),15);
  assert.equal(JSON.parse(dest.getItem('briks.timeattackBest')),30);
  assert.equal(recoveryBackup(dest).data.timeattackBest,9);
  const bad=makeBackup(source); bad.data.daily.date='2026-02-30'; assert.throws(()=>validateBackup(bad));
  resetData('game',dest); assert.equal(dest.getItem('briks.daily'),null); assert.equal(dest.getItem('briks.timeattackBest'),null);
});
test('router classifies future boss transition as game screen', () => {
  const body={dataset:{}}; const r=createRouter({body}); r.go('transition'); assert.equal(body.dataset.mode,'game');
});
test('runtime fixed-step hook receives prior state and runs before terminal dispatch; pause freezes it', () => {
  const prior = {document:globalThis.document,requestAnimationFrame:globalThis.requestAnimationFrame,cancelAnimationFrame:globalThis.cancelAnimationFrame};
  const frames = new Map(); let id=0;
  const renderFrame=t=>{const work=[...frames.values()];frames.clear();work.forEach(fn=>fn(t));};
  globalThis.requestAnimationFrame=fn=>{frames.set(++id,fn);return id;};
  globalThis.cancelAnimationFrame=n=>frames.delete(n);
  globalThis.document={hidden:false,body:{classList:{toggle(){}}},getElementById:()=>({open:false})};
  const calls=[]; let pending=null, stop;
  const g={state:'ready',paddle:{x:72},update(){calls.push('update');}};
  const session={mode:'timeattack',run:{ticks:0}}, router={screen:'game'};
  try {
    stop=startRuntime({g,session,router,settings:{motion:false,palette:'nes'},reducedMotion:{matches:false},
      telemetry:{tick(){calls.push('telemetry');}},persistence:{markDirty(){}},updateInput(){calls.push('input');},
      getArcade:()=>({}),noteAchievements(){},saveArcade(){},record(){},
      takePending(){const e=pending;pending=null;return e;},end:e=>calls.push(e),attractActive:()=>false,demo:{},
      gyro:{update:()=>({}),hasSignal:false},renderController:{},getRenderer:()=>({draw(){}}),getCanvas:()=>({}),
      palettes:{nes:{}},audio:{music(){}},getToastQueue:()=>[],resolveMode:()=>({onTick(ctx,step){
        assert.equal(step,dt);assert.equal(ctx.stateBefore,'ready');assert.equal(ctx.run,session.run);ctx.run.ticks++;calls.push('hook');pending='over';
      }})});
    renderFrame(0);renderFrame(10);
    assert.deepEqual(calls,['input','telemetry','update','hook','over']);assert.equal(session.run.ticks,1);
    router.screen='paused';renderFrame(20);assert.equal(session.run.ticks,1);
    router.screen='game';stop.resetClock();renderFrame(5000);assert.equal(session.run.ticks,1);
    renderFrame(5010);assert.equal(session.run.ticks,2);
  } finally {stop?.();Object.assign(globalThis,prior);}
});
