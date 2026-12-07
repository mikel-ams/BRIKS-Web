export const GHOST_MAX_BYTES=200_000, GHOST_TOTAL_BYTES=1024*1024, GHOST_HZ=120, GHOST_SAMPLE_STEP=4;
const SCALE=32, SAMPLE_BYTES=8, MAX_TICK=120*60*60*6;
const size=v=>JSON.stringify(v).length; // ASCII-only encoded records.
const validInt=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max;
function bytesFrom(s){try{return Uint8Array.from(atob(s),c=>c.charCodeAt(0));}catch{return null;}}
function encode(samples){const bytes=new Uint8Array(samples.length*SAMPLE_BYTES),view=new DataView(bytes.buffer);samples.forEach(([tick,x,w],i)=>{const off=i*SAMPLE_BYTES;view.setUint32(off,tick,true);view.setUint16(off+4,Math.round(x*SCALE),true);view.setUint16(off+6,Math.round(w*SCALE),true);});let out='';for(let i=0;i<bytes.length;i+=8192)out+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(out);}
export function decodeGhost(record){
 if(!record||record.v!==1||!validInt(record.level,100)||record.level<1||!validInt(record.score,1e12)||!validInt(record.ticks,MAX_TICK)||record.ticks<1||!validInt(record.savedAt,1e13)||typeof record.data!=='string'||record.data.length>GHOST_MAX_BYTES||size(record)>GHOST_MAX_BYTES||!/^[-A-Za-z0-9+/]*={0,2}$/.test(record.data))return null;
 if(Object.keys(record).some(k=>!['v','level','score','ticks','savedAt','data'].includes(k)))return null;
 const bytes=bytesFrom(record.data);if(!bytes?.length||bytes.length%SAMPLE_BYTES)return null;
 const view=new DataView(bytes.buffer),out=[];let previous=-1;
 for(let i=0;i<bytes.length;i+=SAMPLE_BYTES){const tick=view.getUint32(i,true),x=view.getUint16(i+4,true)/SCALE,w=view.getUint16(i+6,true)/SCALE;
 if(tick<=previous||tick>record.ticks||w<=0||w>144||x<w/2-.05||x>144-w/2+.05)return null;
 out.push([tick,x,w]);previous=tick;}
 return out[0][0]===0&&previous===record.ticks?out:null;
}
export function validGhostCollection(v){return !!v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length<=100&&size(v)<=GHOST_TOTAL_BYTES&&Object.entries(v).every(([k,r])=>/^(?:[1-9]|[1-9]\d|100)$/.test(k)&&r?.level===Number(k)&&!!decodeGhost(r));}
export function recorder(){
 let samples=[],pending=[],overflow=false,tick=-1;
 const add=s=>{samples.push(s);if(Math.ceil(samples.length*SAMPLE_BYTES/3)*4+256>GHOST_MAX_BYTES){overflow=true;samples=[];pending=[];}};
 function flush(){if(overflow||!pending.length)return;const a=samples.at(-1),b=pending.at(-1);let exact=true;
 for(const c of pending){const f=(c[0]-a[0])/(b[0]-a[0]);if(Math.abs(c[1]-(a[1]+(b[1]-a[1])*f))>.46||Math.abs(c[2]-(a[2]+(b[2]-a[2])*f))>.46){exact=false;break;}}
 const group=pending;pending=[];for(const c of exact?[b]:group){if(overflow)break;add(c);}}
 return {sample(x,w){if(overflow)return;tick++;if(tick>MAX_TICK||!Number.isFinite(x)||!Number.isFinite(w)||w<=0||w>144||x<w/2-.01||x>144-w/2+.01){overflow=true;return;}const s=[tick,x,w];if(!samples.length)add(s);else{pending.push(s);if(pending.length>=GHOST_SAMPLE_STEP)flush();}},
 finish(level,score,savedAt=Date.now()){flush();if(overflow||tick<1)return null;const record={v:1,level,score,ticks:tick,savedAt,data:encode(samples)};return decodeGhost(record)?record:null;},get overflow(){return overflow;}};
}
export function playback(samples,tick){if(!samples?.length||!Number.isFinite(tick)||tick<0||tick>samples.at(-1)[0])return null;let lo=0,hi=samples.length-1;while(lo<hi){const m=Math.floor((lo+hi)/2);if(samples[m][0]<tick)lo=m+1;else hi=m;}const b=samples[lo],a=samples[Math.max(0,lo-1)],f=b[0]===a[0]?0:(tick-a[0])/(b[0]-a[0]);return {x:a[1]+(b[1]-a[1])*f,w:a[2]+(b[2]-a[2])*f};}
export function insertGhost(collection,record){if(!decodeGhost(record))return null;const old=collection[record.level];if(old&&old.score>=record.score)return null;const next={...collection,[record.level]:record};for(const [key] of Object.entries(next).filter(([k])=>Number(k)!==record.level).sort((a,b)=>a[1].savedAt-b[1].savedAt)){if(size(next)<=GHOST_TOTAL_BYTES)break;delete next[key];}return validGhostCollection(next)?next:null;}
