import { decodeGhost, recorder, playback, insertGhost } from './ghost-codec.js';
export function ghostRecord(persistence,level){return persistence.readMode('ghostRecords',{})?.[level]||null;}
export const levelScore=game=>Math.max(0,Math.floor(game.score-(game.levelStart?.score||0)));
export function startGhost({game,run,persistence},record=false){
 if(!run)return;const prior=ghostRecord(persistence,game.level.n);
 run.ghost={target:prior,samples:decodeGhost(prior),recorder:record?recorder():null,tick:0,started:false,saved:false};
 game.ghostPose=null;
}
export function tickGhost({game,run,stateBefore,cinematicBefore}){
 const state=run?.ghost;if(!state||cinematicBefore)return;
 if(!state.started){if(stateBefore!=='play')return;state.started=true;state.tick=-1;}
 if(!['play','ready'].includes(stateBefore))return;
 state.tick++;state.recorder?.sample(game.paddle.x,game.paddle.w);game.ghostPose=playback(state.samples,state.tick);
}
export function saveCampaignGhost({game,run,persistence}){
 const state=run?.ghost;if(!state||state.saved||game.state!=='clear'||!state.recorder)return false;
 state.saved=true;const score=levelScore(game),record=state.recorder.finish(game.level.n,score);if(!record)return false;
 const next=insertGhost(persistence.readMode('ghostRecords',{})||{},record);if(!next||!persistence.saveMode('ghostRecords',next))return false;
 const stats=persistence.readMode('ghostStats',{})||{};persistence.saveMode('ghostStats',{...stats,recordings:(stats.recordings||0)+1});return true;
}
export function recordGhost({game,run,persistence},abandoned=false){
 const state=run?.ghost;if(!state||state.saved||!state.target||(!abandoned&&!['clear','over'].includes(game.state)))return;
 const score=levelScore(game),won=!abandoned&&game.state==='clear'&&score>state.target.score;
 const stats=persistence.readMode('ghostStats',{})||{};
 const next={...stats,runs:(stats.runs||0)+1,wins:(stats.wins||0)+Number(won),bestScore:Math.max(stats.bestScore||0,score),lastScore:score,lastTarget:state.target.score,lastSamples:state.samples.length,lastBytes:JSON.stringify(state.target).length,lastTicks:state.tick};
 state.won=won;state.saved=persistence.saveMode('ghostStats',next);
}
