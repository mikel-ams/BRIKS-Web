import {ghostRecord,startGhost,tickGhost,recordGhost,levelScore} from '../game/ghost.js';
export const ghost={id:'ghost',label:'Fantasma',createRun:()=>({}),
 buildLevel:ctx=>({...ctx.getCampaignLevel(ctx.level),ghost:true}),
 beforeStart:({persistence,next})=>!!ghostRecord(persistence,next.n),
 onStart:startGhost,onTick:tickGhost,record:recordGhost,onAbandon:ctx=>recordGhost(ctx,true),
 onClear(){},onOver(){},
 hud({game,run}){return {modeLabel:'FANTASMA',levelLabel:`NIVEL ${String(game.level?.n||1).padStart(2,'0')} · RÉCORD ${run?.ghost?.target?.score||0}`};},
 result({phase,run}){return {title:phase==='clear'&&run?.ghost?.won?'FANTASMA SUPERADO':phase==='clear'?'RECORRIDO COMPLETADO':'FIN DEL RECORRIDO',done:true,subtitle:'FANTASMA'};},
 summary({game,run}){const target=run?.ghost?.target?.score||0;return `Nivel ${game.level.n} · Tu puntuación: ${levelScore(game)} · Récord: ${target} · Diferencia: ${levelScore(game)-target} · ${Math.floor(game.time)} s`;},
 pauseDescription({game,run}){return `Nivel ${game.level.n} · Récord a superar: ${run?.ghost?.target?.score||0}`;},
 retryLevel:({level})=>level,restart({begin,session}){begin(session.level,'ghost');return true;},countsElapsedTime:false,recordDuringPlay:false,customResults:true};
