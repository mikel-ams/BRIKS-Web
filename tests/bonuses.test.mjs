import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../js/engine/physics.js';
import { blockBonus, penaltyBonus, points } from '../js/game/scoring.js';
import { Telemetry } from '../js/game/telemetry.js';
import { BLOCK_GUIDE, POWERUP_GUIDE } from '../js/ui/guide-data.js';
const dt=1/120;
const level={n:1,ch:0,d:.4,map:['HNN','NNN'],boss:false};
function fixture(policy){const events=[];const g=new Game((e,d)=>events.push([e,d]));g.load(level,true,policy);g.launch();return {g,events};}
function catchDrop(g,type){g.drops.push({type,x:g.paddle.x,y:g.paddle.y-3});g.update(dt);}
function bonuses(events){return events.filter(([e])=>e==='bonus').map(([,d])=>d);}
test('armor H awards +200 only on destruction, independent of combo; other block types unchanged',()=>{
 const {g,events}=fixture();g.combo=7;const h=g.blocks[0];for(let i=0;i<3;i++){g.damage(h);assert.equal(g.score,0);}
 g.damage(h);assert.equal(g.score,points(8)+200);g.damage(h);assert.equal(g.score,points(8)+200);assert.deepEqual(bonuses(events),[{kind:'block',type:'H',amount:200}]);
 const prior=g.score;g.damage(g.blocks[1]);assert.equal(g.score,prior+points(9));assert.equal(blockBonus('R'),0);assert.equal(blockBonus('X'),0);
});
test('armor bonus also works with fire and forced destruction, one event per block',()=>{
 for(const fire of [true,false]){const {g,events}=fixture();if(fire)g.effects.fire=10;g.damage(g.blocks[0],false,!fire);assert.equal(g.score,300);assert.equal(bonuses(events).length,1);}
});
test('actual penalty pickups award points once, retain effect and do not increase combo',()=>{
 for(const [type,amount] of Object.entries({drain:300,invert:150,freeze:200})){
  const {g,events}=fixture();catchDrop(g,type);assert.equal(g.score,amount);assert.equal(g.combo,0);assert.equal(g.drops.length,0);assert.deepEqual(bonuses(events),[{kind:'penalty',type,amount}]);
  if(type==='drain')assert.equal(g.lives,2);else assert.ok(g.effects[type]>0);g.update(dt);assert.equal(g.score,amount);
 }
});
test('shield protects effect but pickup still earns bonus; direct penalties, missed capsules and positive powers do not',()=>{
 const {g,events}=fixture();g.shield=true;catchDrop(g,'drain');assert.equal(g.lives,3);assert.equal(g.shield,false);assert.equal(g.score,300);
 g.applyPenalty('invert');g.power('freeze');assert.equal(g.score,300);g.drops.push({type:'drain',x:0,y:g.h+6});g.update(dt);assert.equal(g.score,300);catchDrop(g,'wide');assert.equal(g.score,300);assert.equal(bonuses(events).length,1);
});
test('fatal drain grants points before over, timeattack loss callback retains penalty and score',()=>{
 const {g,events}=fixture();g.lives=1;catchDrop(g,'drain');assert.equal(g.state,'over');assert.equal(g.score,300);assert.ok(events.findIndex(([e])=>e==='bonus')<events.findIndex(([e])=>e==='over'));
 let losses=0;const ta=fixture({lifeCost:0,onLoss:()=>losses++}).g;catchDrop(ta,'drain');assert.equal(ta.lives,3);assert.equal(ta.score,300);assert.equal(losses,1);
});
test('bonus telemetry and guide match awarded points, restart clears temporary bonus',()=>{
 const {g}=fixture();const t=new Telemetry({});t.start(g,'campaign','fixed');t.event('bonus',{kind:'block',type:'H',amount:200},g);t.event('bonus',{kind:'penalty',type:'drain',amount:300},g);assert.equal(t.data.modes.campaign['bonus.points'],500);assert.equal(t.data.modes.campaign['bonus.block'],200);assert.equal(t.data.modes.campaign['bonus.penalty'],300);
 assert.match(BLOCK_GUIDE.find(x=>x.id==='H').desc,/\+200/);for(const id of ['drain','invert','freeze'])assert.ok(POWERUP_GUIDE.find(x=>x.id===id).desc.includes('+'+penaltyBonus(id)));catchDrop(g,'drain');assert.equal(g.bonusTip.amount,300);g.restartLevel();assert.equal(g.bonusTip,null);assert.equal(g.score,0);
});
