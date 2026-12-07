import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../js/engine/physics.js';
import { getMode } from '../js/modes/index.js';
import { createPersistence } from '../js/app/persistence.js';
import { dailyLevel, reserveDaily, finishDaily } from '../js/game/daily.js';
import { monthProgress, syncMonthly } from '../js/game/daily-trophies.js';
import { timeAttackLevel } from '../js/game/timeattack.js';
import { validate } from '../js/ai/validator.js';
const memory=(initial={},accept=()=>true)=>{const data=structuredClone(initial);return {data,p:createPersistence({read:(k,v)=>structuredClone(data[k]??v),write:(k,v)=>{if(!accept(k,v))return false;data[k]=structuredClone(v);return true;}})}};
const day='2028-02-29';
test('RC: official result remains readable if archive write fails; trophy can recover from official result',()=>{
 const {p,data}=memory({},k=>k!=='dailyHistory');const g=new Game(),run={};const level=dailyLevel(day);assert.equal(reserveDaily(p,level,day),true);g.load(level,true);g.score=3000;g.time=18;g.state='clear';finishDaily({game:g,run,persistence:p},'clear');assert.equal(run.archiveSaved,false);assert.equal(run.result.status,'clear');assert.equal(data.daily.status,'clear');assert.equal(data.dailyStreak.completed,1);assert.equal(monthProgress('2028-02',syncMonthly(p)).completed,1);assert.equal(reserveDaily(p,level,day),false);
});
test('RC: failed historical archive never overwrites official result or streak',()=>{
 const official={date:'2028-03-01',played:true,status:'clear',score:100,stars:3},streak={current:1,best:1,lastDate:official.date,completed:1,threeStars:1};const {p,data}=memory({daily:official,dailyStreak:streak},k=>k!=='dailyHistory');const g=new Game(),run={};g.load({...dailyLevel(day),archive:true},true);g.state='clear';finishDaily({game:g,run,persistence:p},'clear');assert.equal(run.archiveSaved,false);assert.equal(run.result.archive,true);assert.deepEqual(data.daily,official);assert.deepEqual(data.dailyStreak,streak);
});
test('RC: completed Time Attack maps use blocks then effective time as tie-break, preserving earlier scores',()=>{
 const {p,data}=memory({timeattackBest:50,timeattackStats:{bestScore:99999,bestBlocks:50}});const mode=getMode('timeattack');const finish=(n,remaining,terminal='clear')=>{const run=mode.createRun(),g=new Game();g.load(timeAttackLevel(42),true);g.sessionRun=run;mode.onStart({game:g,run,persistence:p,reset:true});g.blocks=[];run.totalBlocks=n;run.timeLeft=remaining;g.state=terminal;mode.record({game:g,run,persistence:p});mode.record({game:g,run,persistence:p});};
 finish(36,70);assert.equal(data.timeattackStats.bestClearTime,50);finish(36,80);assert.equal(data.timeattackStats.bestClearTime,40);finish(35,110);assert.equal(data.timeattackStats.bestClearBlocks,36);finish(40,40);assert.equal(data.timeattackStats.bestClearTime,80);finish(50,1,'over');assert.equal(data.timeattackStats.bestClearBlocks,40);assert.equal(data.timeattackStats.bestClearTime,80);assert.equal(data.timeattackStats.bestScore,99999);assert.equal(data.timeattackBest,50);assert.equal(data.timeattackStats.runs,5);
});
test('RC: 256 generated Time Attack arenas validate, replay their seeds, and have nonzero targets',()=>{
 for(let i=0;i<256;i++){const seed=(Math.imul(i,2654435761))>>>0;const level=timeAttackLevel(seed);assert.ok(validate(level.map).ok,`seed ${seed}`);assert.ok(level.totalBlocks>0);assert.deepEqual(level,timeAttackLevel(seed));}
});
test('RC: Time Attack full fixed-step simulation with automatic paddle, timer/lives and finite state',()=>{
 const mode=getMode('timeattack'),{p,data}=memory(),g=new Game(),run=mode.createRun(),level=timeAttackLevel(20261130);g.load(level,true,mode.enginePolicy({level}));g.sessionRun=run;mode.onStart({game:g,run,persistence:p,reset:true});let ticks=0;const dt=1/120;for(;ticks<14401&&['ready','play'].includes(g.state);ticks++){if(g.state==='ready'||g.balls.some(b=>b.stuck))g.launch();const ball=g.balls.find(b=>!b.stuck&&b.vy>0)||g.balls[0];if(ball)g.move(ball.x);const stateBefore=g.state;g.update(dt);mode.onTick({game:g,run,stateBefore,cinematicBefore:false},dt);assert.ok([g.score,g.lives,run.timeLeft].every(Number.isFinite));assert.equal(g.lives,3);assert.ok(g.balls.every(b=>[b.x,b.y,b.vx,b.vy].every(Number.isFinite)));}assert.ok(['clear','over'].includes(g.state));mode.record({game:g,run,persistence:p});assert.equal(data.timeattackStats.runs,1);console.log('Time Attack automatic:',JSON.stringify({ticks,state:g.state,score:g.score,remaining:run.timeLeft,blocks:run.blocksDestroyed,lost:g.lost}));
});
