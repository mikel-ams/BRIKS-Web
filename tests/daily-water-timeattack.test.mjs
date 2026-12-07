import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../js/engine/physics.js';
import { getMode } from '../js/modes/index.js';
import { dailyLevel, dailySeed, dailyDate, dailyAvailable, reserveDaily, formatResult, finishDaily, updateStreak, currentStreak, readDailyResult } from '../js/game/daily.js';
import { validate } from '../js/ai/validator.js';
import { createPersistence } from '../js/app/persistence.js';
import { normalizeSettings } from '../js/core/settings-schema.js';
import { localityFor, waterPose, refreshAmbient } from '../js/render/skyline.js';
import { timeAttackLevel, formatClock } from '../js/game/timeattack.js';
const store = (initial = {}, accept = () => true) => {
  const data = new Map(Object.entries(initial));
  return { data, p: createPersistence({read: (k,v) => data.has(k) ? data.get(k) : v, write: (k,v) => { if (!accept(k,v)) return false; data.set(k,structuredClone(v)); return true; }}) };
};
const init = (date='2026-11-30', initial={}) => {
  const {p,data} = store(initial), mode = getMode('daily'), level = dailyLevel(date), run = mode.createRun(), game = new Game();
  assert.equal(reserveDaily(p,level,date),true);
  game.load(level,true,mode.enginePolicy({level})); game.sessionRun = run;
  return {game,run,persistence:p,data,mode};
};
test('daily UTC cutoff, stable map, validated calendar year', () => {
  assert.equal(dailySeed('2026-12-01T00:30:00+02:00'),20261130);
  assert.equal(dailyDate('2026-11-30T19:01:00-05:00'),'2026-12-01');
  assert.deepEqual(dailyLevel('2026-11-30'),dailyLevel('2026-11-30T22:00:00Z'));
  assert.notDeepEqual(dailyLevel('2026-11-30').map,dailyLevel('2026-12-01').map);
  const maps = new Set();
  for (let i=0;i<366;i++) { const l=dailyLevel(new Date(Date.UTC(2028,0,1+i))); assert.ok(validate(l.map).ok); assert.equal(l.d,.55); maps.add(l.map.join('|')); }
  assert.ok(maps.size > 340);
});
test('daily reserves once, rejects rollback and failed save; next UTC day allowed', () => {
  const {p} = store(); const level=dailyLevel('2026-11-30');
  assert.equal(reserveDaily(p,level,'2026-11-29'),false);
  assert.equal(reserveDaily(p,level,'2026-11-30'),true);
  assert.equal(reserveDaily(p,level,'2026-11-30'),false);
  assert.equal(dailyAvailable(p.readMode('daily',null),'2026-11-29'),false);
  assert.equal(reserveDaily(p,dailyLevel('2026-12-01'),'2026-12-01'),true);
  assert.equal(reserveDaily(store({},()=>false).p,level,'2026-11-30'),false);
});
test('daily uses reproducible launches and drops and disables skip', () => {
  const a=init(), b=init(); a.game.launch(); b.game.launch();
  assert.deepEqual(a.game.balls,b.game.balls); assert.equal(a.game.dropRandom(),b.game.dropRandom());
  a.game.power('skip'); assert.equal(a.game.state,'play'); assert.equal(a.mode.canRestart(),false);
});
test('daily completion persists once, counts stars and streak without campaign writes', () => {
  const a=init('2026-11-30',{progress:22,records:{1:3}}); a.game.score=900; a.game.time=35; a.game.blocks[0].alive=false; a.game.state='clear';
  a.mode.record(a); a.mode.record(a); a.mode.onClear(a);
  assert.equal(a.run.result.status,'clear'); assert.equal(a.run.result.stars,3); assert.equal(a.run.result.blocks,1);
  assert.equal(a.persistence.readMode('dailyStreak',{}).completed,1); assert.equal(a.persistence.readMode('dailyStreak',{}).current,1);
  assert.equal(a.data.get('progress'),22); assert.deepEqual(a.data.get('records'),{1:3});
  const b=init('2026-12-01',{daily:a.run.result,dailyStreak:a.data.get('dailyStreak')}); b.game.state='clear'; b.mode.record(b); assert.equal(b.data.get('dailyStreak').current,2);
  assert.equal(updateStreak(b.data.get('dailyStreak'),{date:'2026-12-04',status:'clear',stars:2}).current,1);
  assert.equal(currentStreak(b.data.get('dailyStreak'),'2026-12-02'),2); assert.equal(currentStreak(b.data.get('dailyStreak'),'2026-12-04'),0);
});
test('daily defeat, abandon, interrupted reload and older run cannot overwrite tomorrow', () => {
  const a=init(); a.game.state='over'; a.mode.record(a); assert.equal(a.run.result.stars,0); assert.equal(a.run.result.status,'over'); assert.equal(a.data.has('dailyStreak'),false);
  const b=init(); b.game.state='paused'; b.mode.onAbandon(b); assert.equal(b.data.get('daily').status,'abandoned'); assert.equal(dailyAvailable(b.data.get('daily'),'2026-11-30'),false);
  const c=init(); assert.equal(readDailyResult(c.data.get('daily')).status,'abandoned');
  reserveDaily(c.persistence,dailyLevel('2026-12-01'),'2026-12-01'); c.game.state='clear'; c.mode.record(c); assert.equal(c.data.get('daily').date,'2026-12-01'); assert.equal(c.run.result.date,'2026-11-30');
});
test('shared result is compact and never splits emoji surrogate pairs', () => {
  const r=formatResult({date:'2026-11-30',stars:3,score:123456,lost:3,blocks:120,status:'clear'},Array(120).fill(2));
  assert.ok(r.length<=280); assert.match(r,/🟩/); assert.match(r,/⬜/); assert.equal(r, r.toWellFormed());
});
test('daily automatic player reaches terminal or bounded time with finite state', () => {
  const a=init(); let steps=0;
  while(steps++<120*180 && !['clear','over'].includes(a.game.state)){ const g=a.game, b=g.balls.find(b=>!b.stuck); if(b)g.move(b.x); if(g.state==='ready')g.launch(); g.update(1/120); assert.ok(Number.isFinite(g.score)&&g.balls.every(b=>Number.isFinite(b.x)&&Number.isFinite(b.y))); }
  assert.ok(steps>100); if(['clear','over'].includes(a.game.state)){a.mode.record(a);assert.ok(a.run.result);}
});
test('timeattack waits for launch, keeps countdown after loss, pauses, and terminates once', () => {
  const {p}=store(), mode=getMode('timeattack'), run=mode.createRun(), events=[], game=new Game(e=>events.push(e));
  const level=timeAttackLevel(5);game.load(level,true,mode.enginePolicy({level}));game.sessionRun=run;mode.onStart({game,run,persistence:p,reset:true});
  const tick = stateBefore=>mode.onTick({game,run,stateBefore,cinematicBefore:false},1/120);
  for(let i=0;i<600;i++)tick('ready'); assert.equal(run.timeLeft,120); assert.equal(mode.hud({game,run}).rightValue,'2:00');
  game.launch();tick('play');const before=run.timeLeft; game.balls=[];game.update(1/120); assert.ok(Math.abs(run.timeLeft-before+5)<1e-8); const after=run.timeLeft; tick('ready'); assert.ok(run.timeLeft<after);const pause=run.timeLeft;tick('paused');assert.equal(run.timeLeft,pause);
  for(let i=0;i<120*120 && game.state!=='over';i++)tick('ready'); assert.equal(game.state,'over');assert.equal(run.timeLeft,0);assert.equal(events.filter(x=>x==='over').length,1); assert.equal(game.lives,3);assert.match(mode.summary({game,run}),/Combo ×\d+ · Semilla 5/);
});
test('timeattack and daily select real seeded Atlas locations, previous campaign unaffected', () => {
  assert.equal(localityFor({level:timeAttackLevel(3)}),3); assert.equal(localityFor({level:timeAttackLevel(19)}),19); assert.equal(localityFor({level:dailyLevel('2026-11-30')}),20261130%30);assert.equal(localityFor({level:{ch:0,n:1}}),0);
  assert.equal(formatClock(119.999),'2:00'); assert.equal(formatClock(.001),'0:01'); assert.equal(formatClock(0),'0:00');
});
test('water reflections stay localized, move horizontally, respect shore mask, stop at rest', () => {
  const wave={x:30,y:244,w:8,h:1,right:144,color:'#a08070',kind:'light',phase:2};const origin=waterPose(wave,0,false);assert.deepEqual(origin,{x:30,y:244,w:8,h:1,alpha:1});
  const all=Array.from({length:100},(_,i)=>waterPose(wave,i*83,true));assert.ok(new Set(all.map(p=>p.x)).size>2);assert.ok(all.every(p=>Math.abs(p.x-30)<=4&&p.y===244&&p.x+p.w<=144));
  for(let i=0;i<100;i++){const p=waterPose({...wave,x:8,w:6,right:10,kind:'coast'},i*83);assert.ok(p.x+p.w<=10);}
});
test('legacy trail setting normalizes to long without changing other preferences',()=>{const s=normalizeSettings({trail:'off',sound:false,skin:'ice'});assert.equal(s.trail,'classic');assert.equal(s.sound,false);assert.equal(s.skin,'ice');});

test('mode-specific achievements unlock exactly once without altering legacy counters', async () => {
 const {normalize,evaluateExpansion,ACHIEVEMENTS}=await import('../js/game/arcade.js');const a=normalize({}); const read=(key,fallback)=>key==='dailyStreak'?{completed:10,best:7,threeStars:10}:key==='timeattackStats'?{runs:1,bestBlocks:31,bestFastClear:1}:fallback;
 assert.equal(ACHIEVEMENTS.length,63);assert.equal(evaluateExpansion(a,read).length,6);assert.equal(evaluateExpansion(a,read).length,0);assert.equal(a.runs,0);assert.equal(a.blocks,0);assert.equal(Object.keys(normalize(a).unlocked).length,6);
});
