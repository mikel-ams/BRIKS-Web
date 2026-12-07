import { rushLevel, RUSH_BOSSES, RUSH_REWARD, RUSH_TRANSITION_SECONDS, rushClock, startRushBoss, recordRush } from '../game/bossrush.js';
import { BOSSES } from '../game/bosses.js';
export const bossrush = {
  id:'bossrush', label:'Boss Rush',
  createRun:()=>({index:0, elapsed:0, stageStart:0, defeated:0, losses:0, started:false, stageRecorded:false, finished:false}),
  buildLevel:ctx=>rushLevel(ctx.level-1,ctx.getCampaignLevel),
  enginePolicy:()=>({bossLifeReward:0,bossReward:RUSH_REWARD,clearOnBossDefeat:true}),
  onStart(ctx){ startRushBoss(ctx);ctx.run.stageStart=ctx.run.elapsed; },
  onTick({run,stateBefore,cinematicBefore},dt){
    if(!run||cinematicBefore||run.finished)return;
    if(stateBefore==='play')run.started=true;
    if(run.started&&['play','ready'].includes(stateBefore))run.elapsed+=dt;
  },
  record:recordRush,
  onAbandon(ctx){recordRush(ctx,true);},
  onClear(){}, onOver(){},
  hud({game,run}){return {modeLabel:'BOSS RUSH',levelLabel:`JEFE ${String((game.level?.ch||0)+1).padStart(2,'0')} / 10 · ${rushClock(run?.elapsed)}`};},
  result({phase,run}){return {done:true,title:phase==='over'?'RUSH FINALIZADO':'RUSH COMPLETADO',subtitle:'BOSS RUSH'};},
  summary({game,run}){return `Jefe alcanzado: ${run.index+1}/10 · Derrotados: ${run.defeated}/10 · Tiempo: ${rushClock(run.elapsed)} · Puntos: ${game.score} · Vidas perdidas: ${run.losses}`;},
  transition({run}){return run.index<RUSH_BOSSES-1 ? {seconds:RUSH_TRANSITION_SECONDS, title:'SIGUIENTE JEFE', description:`${BOSSES[run.index+1].name} · ${run.index+2}/10 · Tiempo: ${rushClock(run.elapsed)}`} : null;},
  pauseDescription({run}){return `Jefe ${run.index+1}/10 · ${rushClock(run.elapsed)} · Reiniciar comienza desde el primer jefe.`;},
  retryLevel:()=>1,
  restart({begin}){begin(1,'bossrush');return true;},
  countsElapsedTime:false, recordDuringPlay:false,
  customResults:true,
};
