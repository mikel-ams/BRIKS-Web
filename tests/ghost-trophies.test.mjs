import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {recorder,playback,decodeGhost,insertGhost,validGhostCollection,GHOST_MAX_BYTES,GHOST_TOTAL_BYTES} from '../js/game/ghost-codec.js';
import {monthProgress,updateMonthly,syncMonthly,trophyArt} from '../js/game/daily-trophies.js';
import {archiveResult,nextPendingDaily,shiftDate} from '../js/game/daily-calendar.js';
import {validModeSave} from '../js/core/mode-data.js';
import {createPersistence} from '../js/app/persistence.js';
import {Game} from '../js/engine/physics.js';
import {getMode} from '../js/modes/index.js';
import {normalize,evaluateExpansion} from '../js/game/arcade.js';
import {makeBackup,validateBackup,restoreBackup} from '../js/core/backup.js';
import {resetData} from '../js/core/storage.js';
const memory=(initial={})=>{const data=structuredClone(initial);return {data,p:createPersistence({read:(k,f)=>Object.hasOwn(data,k)?structuredClone(data[k]):f,write:(k,v)=>(data[k]=structuredClone(v),true)})}};
const result=(date,status='clear')=>({date,status,played:true,stars:status==='clear'?3:0,lost:0,score:1500,time:20});
const level=n=>({n,ch:Math.floor((n-1)/10),d:.3,boss:false,map:['NNNNNNNNN','.........','NNNNNNNNN'],mutator:'none'});
const tick=(mode,g,run,stateBefore='play',cinematicBefore=false)=>mode.onTick({game:g,run,stateBefore,cinematicBefore},1/120);
test('ghost interpolation reconstructs every 120 Hz position and width within 0.5 logical units',()=>{
 const rec=recorder(),samples=[];for(let i=0;i<=36000;i++){const w=i%700<350?30:45;const x=72+Math.sin(i*.009)*44+(i%113===0?4:0);samples.push({x,w});rec.sample(x,w);}
 const record=rec.finish(3,12000,1234);assert.ok(record);assert.ok(JSON.stringify(record).length<GHOST_MAX_BYTES);const decoded=decodeGhost(record);let err=0;
 for(let i=0;i<samples.length;i++){const p=playback(decoded,i);err=Math.max(err,Math.abs(p.x-samples[i].x),Math.abs(p.w-samples[i].w));}assert.ok(err<=.5);assert.equal(playback(decoded,36001),null);console.log('Ghost maximum interpolation error',err,'bytes',JSON.stringify(record).length,'samples',decoded.length);
});
test('ghost overflow fails safely, corrupted records rejected, global storage bounded with oldest eviction',()=>{
 const huge=recorder();for(let i=0;i<30000;i++)huge.sample(i%2?120:24,30);assert.equal(huge.finish(1,20),null);assert.equal(huge.overflow,true);
 let collection={};for(let n=1;n<=12;n++){const rec=recorder();for(let i=0;i<13000;i++)rec.sample(i%2?120:24,30);const r=rec.finish(n,n*100,n);assert.ok(r);collection=insertGhost(collection,r);assert.ok(collection);assert.ok(JSON.stringify(collection).length<=GHOST_TOTAL_BYTES);}
 assert.ok(collection[12]);assert.equal(collection[1],undefined);assert.ok(validGhostCollection(collection));assert.equal(validGhostCollection({12:{...collection[12],data:'not a recording'}}),false);assert.equal(insertGhost(collection,{...collection[12],score:1}),null);
});
test('campaign records completed level delta only, ghost playback does not modify progression or best recording',()=>{
 const {p,data}=memory({progress:10,records:{1:3}}),campaign=getMode('campaign'),ghost=getMode('ghost'),g=new Game(),run=campaign.createRun();g.score=4500;g.load(level(2),false);campaign.onStart({game:g,run,persistence:p});tick(campaign,g,run,'ready');assert.equal(run.ghost.started,false);g.launch();
 for(let i=0;i<200;i++){g.move(72+Math.sin(i/10)*20);g.update(1/120);tick(campaign,g,run);}const before=run.ghost.tick;tick(campaign,g,run,'paused');tick(campaign,g,run,'play',true);assert.equal(run.ghost.tick,before);
 g.score=6500;g.state='clear';campaign.record({game:g,run,persistence:p,recordBest(){}});assert.equal(data.ghostRecords[2].score,2000);assert.equal(data.ghostStats.recordings,1);
 const saved=structuredClone(data.ghostRecords),r=ghost.createRun();g.load(ghost.buildLevel({level:2,getCampaignLevel:level}),true);assert.equal(ghost.beforeStart({persistence:p,next:g.level}),true);assert.equal(ghost.beforeStart({persistence:p,next:level(3)}),false);ghost.onStart({game:g,run:r,persistence:p});g.launch();tick(ghost,g,r);assert.ok(g.ghostPose);assert.equal(g.paddle.x,72);g.score=2100;g.state='clear';ghost.record({game:g,run:r,persistence:p});ghost.record({game:g,run:r,persistence:p});assert.equal(data.ghostStats.wins,1);assert.equal(data.ghostStats.runs,1);assert.deepEqual(data.ghostRecords,saved);assert.deepEqual(data.records,{1:3});assert.equal(data.progress,10);assert.equal(ghost.result({phase:'clear',run:r}).title,'FANTASMA SUPERADO');g.load(level(1),true);assert.equal(g.ghostPose,null);assert.deepEqual(evaluateExpansion(normalize({}),p.readMode).map(x=>x.id),['ghostFirst','ghostWin']);
});
test('monthly trophies: leap year, three phases, no duplicate credit, alternating art, retained beyond history',()=>{
 const {p,data}=memory();const month='2028-02';for(let i=1;i<=29;i++){const day=`${month}-${String(i).padStart(2,'0')}`;archiveResult(p,result(day));const pr=monthProgress(month,data.dailyMonths);assert.equal(pr.completed,i);assert.equal(pr.phase,i<10?0:i<20?1:i<29?2:3);}
 archiveResult(p,result('2028-02-01'));archiveResult(p,result('2028-02-01','over'));assert.equal(monthProgress(month,data.dailyMonths).completed,29);assert.equal(monthProgress(month,data.dailyMonths).earned,true);assert.equal(monthProgress('2027-02',{}).total,28);assert.equal(monthProgress('2028-02',{}).variant,'a');assert.equal(monthProgress('2029-02',{}).variant,'b');
 for(let i=1;i<=12;i++)for(const year of [2028,2029])assert.ok(readFileSync(trophyArt(`${year}-${String(i).padStart(2,'0')}`),'utf8').includes('<svg'));
 for(let i=0;i<370;i++)archiveResult(p,result(shiftDate('2028-03-01',i),'over'));assert.equal(data.dailyHistory['2028-02-01'],undefined);assert.equal(monthProgress(month,data.dailyMonths).earned,true);assert.ok(validModeSave('dailyMonths',data.dailyMonths));assert.equal(validModeSave('dailyMonths',{'2027-02':2**28}),false);
});
test('next pending challenge uses distinct past date, skips clears, preserves official attempt, stops if archive complete',()=>{
 const today='2028-03-01',last=shiftDate(today,-1),{p,data}=memory({daily:result(today),dailyHistory:{[last]:result(last)}});const saved=structuredClone(data.daily);assert.equal(nextPendingDaily(p,today,today),shiftDate(today,-2));assert.equal(nextPendingDaily(p,shiftDate(today,-2),today),shiftDate(today,-3));assert.deepEqual(data.daily,saved);
 data.dailyHistory=Object.fromEntries(Array.from({length:365},(_,i)=>{const d=shiftDate(today,-i-1);return [d,result(d)]}));assert.equal(nextPendingDaily(p,today,today),null);
});
test('migration reads existing daily history and monthly and ghost records survive backup and reset',()=>{
 const rec=recorder();rec.sample(72,30);rec.sample(73,30);const record=rec.finish(1,100,1);
 const {p,data}=memory({dailyHistory:{'2028-02-01':result('2028-02-01')},daily:result('2028-02-02'),ghostRecords:{1:record}});assert.equal(monthProgress('2028-02',syncMonthly(p)).completed,2);
 const map=new Map(Object.entries(data).map(([k,v])=>['briks.'+k,JSON.stringify(v)]));const storage={get length(){return map.size},key:i=>[...map.keys()][i]??null,getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k)};
 const backup=makeBackup(storage);assert.deepEqual(validateBackup(backup).ghostRecords,data.ghostRecords);assert.deepEqual(validateBackup(backup).dailyMonths,data.dailyMonths);resetData('game',storage);assert.equal(storage.getItem('briks.dailyMonths'),null);assert.equal(storage.getItem('briks.ghostRecords'),null);restoreBackup(backup,storage);assert.deepEqual(JSON.parse(storage.getItem('briks.ghostRecords')),data.ghostRecords);
});
