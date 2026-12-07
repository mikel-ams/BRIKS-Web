import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dailyLevel, reserveDaily, finishDaily, dailyAvailable, dailyDate} from '../js/game/daily.js';
import {archivedDate, archiveResult, calendarRecord, monthCells, shiftDate, shiftMonth} from '../js/game/daily-calendar.js';
import {createPersistence} from '../js/app/persistence.js';
import {validModeSave} from '../js/core/mode-data.js';
import {getMode} from '../js/modes/index.js';
import {Game} from '../js/engine/physics.js';
import {getLevel} from '../js/game/levels.js';
import {validate} from '../js/ai/validator.js';
import {evaluateExpansion, normalize} from '../js/game/arcade.js';
const hand=JSON.parse(readFileSync(new URL('../data/levels.json',import.meta.url)));
const campaign=n=>getLevel(n,'campaign',hand,{skill:.4});
const memory=(initial={})=>{const data=structuredClone(initial); const p=createPersistence({read:(k,v)=>structuredClone(data[k]??v),write:(k,v)=>{data[k]=structuredClone(v);return true;}});return {p,data};};
const mode=getMode('bossrush');
const dt=1/120;
const day='2028-03-01';
const record=(date,score=1)=>({date,played:true,status:'clear',stars:3,lost:0,score,blocks:4,time:20});
test('calendar: exactly 365 previous UTC dates, boundaries, leap day and month navigation',()=>{
 assert.equal(archivedDate(shiftDate(day,-365),day),true); assert.equal(archivedDate(shiftDate(day,-366),day),false);
 assert.equal(archivedDate(day,day),false);assert.equal(archivedDate('2028-03-02',day),false);assert.equal(archivedDate('2028-02-30',day),false);
 assert.equal(archivedDate('2028-02-29',day),true);assert.equal(monthCells('2028-02',day).filter(x=>x?.available).length,29);assert.equal(shiftMonth('2028-01',-1),'2027-12');
 let n=0;for(let m=day.slice(0,7);m>=shiftDate(day,-365).slice(0,7);m=shiftMonth(m,-1)) n+=monthCells(m,day).filter(x=>x?.available).length;assert.equal(n,365);
});
test('historical play uses original map, allows replay without changing official attempt or streak',()=>{
 const {p,data}=memory({daily:record(day,900),dailyStreak:{current:3,best:3,lastDate:day,completed:3,threeStars:3}});
 const saved=structuredClone(data);const past='2028-02-29';const daily=getMode('daily');
 const level=daily.buildLevel({level:past,getCampaignLevel:campaign});assert.deepEqual(level.map,dailyLevel(past).map);assert.equal(level.archive,true);
 for (const score of [1200,800,1900]) {const g=new Game();g.load(level,true,daily.enginePolicy({level}));g.state='clear';g.score=score;g.time=25;const run=daily.createRun();daily.record({game:g,run,persistence:p});assert.equal(run.result.archive,true);assert.match(run.result.share,/RETO HISTÓRICO/);}
 assert.deepEqual(data.daily,saved.daily);assert.deepEqual(data.dailyStreak,saved.dailyStreak);assert.equal(calendarRecord(p,past).score,1900);assert.equal(dailyAvailable(data.daily,day),false);
});
test('history migrates prior official result on next attempt; retains best and rejects malformed records',()=>{
 const {p,data}=memory({daily:record('2028-02-29',720)});assert.equal(reserveDaily(p,dailyLevel(day),day),true);assert.equal(data.dailyHistory['2028-02-29'].score,720);
 for(let i=0;i<400;i++) archiveResult(p,record(shiftDate(day,i),i));assert.equal(Object.keys(data.dailyHistory).length,366);assert.equal(validModeSave('dailyHistory',data.dailyHistory),true);assert.equal(validModeSave('dailyHistory',{'2028-02-30':record('2028-02-30')}),false);
});
test('archive can only start on historical dates, not today, future or older than 365 days',()=>{
 const {p}=memory();const m=getMode('daily');const today=dailyDate();for(const delta of [-365,-1,0,1,-366]) assert.equal(m.beforeStart({persistence:p,next:{...dailyLevel(shiftDate(today,delta)),archive:true}}),delta<0&&delta>=-365);
});
test('Boss Rush: ten validated campaign arenas, real engine defeat, cumulative score/lives, 3s transition, final result and records',()=>{
 const {p,data}=memory({progress:23,records:{1:3}});const run=mode.createRun();const events=[];const g=new Game(e=>events.push(e));
 for(let i=1;i<=10;i++) {
  const level=mode.buildLevel({level:i,getCampaignLevel:campaign});assert.equal(level.n,i*10);assert.ok(validate(level.map).ok);g.load(level,i===1,mode.enginePolicy());mode.onStart({game:g,run,persistence:p,reset:i===1});assert.equal(g.boss.id,i-1);assert.equal(g.lives,i<=2?3:2);g.launch();
  if(i===2)g.applyPenalty('drain');
  for(let j=0;j<120;j++) mode.onTick({run,stateBefore:'play',cinematicBefore:false},dt);
  const prior=g.score,lives=g.lives;g.boss.open=true;g.boss.armor=[0,0,0];g.boss.hp=1;
  assert.equal(g.bossHit(g.boss,g.boss.x+g.boss.w/2,10),'defeat');assert.equal(g.boss.reward,1000);assert.equal(g.score,prior+1100);assert.equal(g.lives,lives);
  const oldTime=run.elapsed;while(g.bossDeath){g.update(dt);mode.onTick({run,stateBefore:'play',cinematicBefore:true},dt);}assert.equal(run.elapsed,oldTime);assert.equal(g.state,'clear');assert.ok(g.blocks.some(b=>b.alive));mode.record({game:g,run,persistence:p});mode.record({game:g,run,persistence:p});
  assert.equal(run.defeated,i);assert.equal(mode.transition({run})?.seconds,i<10?3:undefined);
 }
 assert.equal(run.losses,1);assert.equal(data.bossrushBestBoss,10);assert.equal(data.bossrushStats.wins,1);assert.equal(data.bossrushStats.runs,1);assert.equal(data.bossrushStats.bestDefeated,10);assert.ok(Math.abs(data.bossrushBest-10)<1e-8);assert.equal(data.progress,23);assert.deepEqual(data.records,{1:3});assert.equal(events.filter(e=>e==='bossDefeat').length,10);assert.equal(mode.result({phase:'clear',run}).title,'RUSH COMPLETADO');
 assert.equal(evaluateExpansion(normalize({}),p.readMode).filter(x=>x.id.startsWith('rush')).length,2);
});
test('Boss Rush: three losses end the run, clock excludes paused and cinematic time, restart starts from boss 1',()=>{
 const {p,data}=memory();const run=mode.createRun();const g=new Game();g.load(mode.buildLevel({level:1,getCampaignLevel:campaign}),true,mode.enginePolicy());mode.onStart({game:g,run,persistence:p,reset:true});
 mode.onTick({run,stateBefore:'ready',cinematicBefore:false},1);assert.equal(run.elapsed,0);mode.onTick({run,stateBefore:'play',cinematicBefore:false},1);mode.onTick({run,stateBefore:'paused',cinematicBefore:false},10);mode.onTick({run,stateBefore:'play',cinematicBefore:true},5);assert.equal(run.elapsed,1);
 g.launch();for(let i=0;i<3;i++)g.applyPenalty('drain');assert.equal(g.state,'over');mode.record({game:g,run,persistence:p});mode.record({game:g,run,persistence:p});assert.equal(data.bossrushStats.losses,3);assert.equal(data.bossrushStats.completedRuns,1);assert.equal(data.bossrushStats.wins,0);assert.equal(data.bossrushBest,undefined);let restart;mode.restart({begin:(...args)=>restart=args});assert.deepEqual(restart,[1,'bossrush']);
});
test('Boss Rush: automatic player exercises all ten arenas for up to 60s each, finite values',()=>{
 const results=[];const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));const old=Math.random;let seed=1234;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 try{for(let i=1;i<=10;i++){const g=new Game();const run=mode.createRun();const {p}=memory();g.load(mode.buildLevel({level:i,getCampaignLevel:campaign}),true,mode.enginePolicy());mode.onStart({game:g,run,persistence:p,reset:true});let ticks=0;
 for(;ticks<7200&&['play','ready'].includes(g.state);ticks++){if(g.state==='ready'||g.balls.some(b=>b.stuck))g.launch();const b=g.balls.find(b=>!b.stuck&&b.vy>0)||g.balls[0];if(b&&!g.effects.freeze){const t=b.vy>0?Math.max(0,(g.paddle.y-b.r-b.y)/b.vy):0,w=144-2*b.r,v=(((b.x+b.vx*t-b.r)%(2*w))+2*w)%(2*w),x=b.r+(v<=w?v:2*w-v);g.move(g.paddle.x+clamp(x-g.paddle.x,-270*dt,270*dt));}const stateBefore=g.state,cinematicBefore=!!g.bossDeath;g.update(dt);mode.onTick({run,stateBefore,cinematicBefore},dt);assert.ok([g.lives,g.score,run.elapsed,g.boss.hp].every(Number.isFinite));assert.ok(g.balls.every(b=>[b.x,b.y,b.vx,b.vy].every(Number.isFinite)));}results.push({boss:i,ticks,state:g.state,hp:g.boss.hp,lives:g.lives});} }finally{Math.random=old;}
 console.log('BOSS RUSH automatic scenarios:',JSON.stringify(results));assert.equal(results.length,10);
});
test('calendar history belongs to backup and reset contracts',async()=>{
 const {makeBackup,validateBackup,applyBackup}=await import('../js/core/backup.js');const {resetData}=await import('../js/core/storage.js');
 const map=new Map([['briks.dailyHistory',JSON.stringify({'2028-02-29':record('2028-02-29',42)})]]);
 const storage={get length(){return map.size;},key:i=>[...map.keys()][i]??null,getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k)};
 const backup=makeBackup(storage);assert.deepEqual(validateBackup(backup).dailyHistory,{'2028-02-29':record('2028-02-29',42)});resetData('game',storage);assert.equal(storage.getItem('briks.dailyHistory'),null);
});
test('Boss Rush keeps life capsules available but no automatic life for a defeated boss',()=>{
 const g=new Game();g.load(mode.buildLevel({level:1,getCampaignLevel:campaign}),true,mode.enginePolicy());g.power('life');assert.equal(g.lives,4);g.launch();g.boss.hp=1;g.boss.open=true;assert.equal(g.bossHit(g.boss,g.boss.x+g.boss.w/2,1),'defeat');assert.equal(g.lives,4);
});
