// Optional actual Canvas rendering check, using locally available skia-canvas.
// Usage from QA root: BRIKS_SKIA=/absolute/path/to/skia-canvas/lib/index.js node water-render.mjs ./briks
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
const root = resolve(process.argv[2] || './briks');
const { Canvas } = await import(process.env.BRIKS_SKIA ? pathToFileURL(process.env.BRIKS_SKIA).href : 'skia-canvas');
globalThis.document = { createElement: () => new Canvas(144,256) };
const { LOCALITIES } = await import(pathToFileURL(resolve(root,'js/render/atlas.js')));
const { prepareSky, canvasSkyline, waterPose } = await import(pathToFileURL(resolve(root,'js/render/skyline.js')));
const palettes = JSON.parse(readFileSync(resolve(root,'data/palettes.json')));
const results=[];
for (let i=0;i<LOCALITIES.length;i++) {
 const loc=LOCALITIES[i]; if(loc.terrain!=='water')continue;
 const layers=prepareSky(palettes.nes,i,new Date('2026-11-30T20:00:00'));
 const marks=layers.flatMap(l=>l.waterMotion||[]);assert.ok(marks.length>0);
 for (const w of marks) for(const t of [0,83,1000,3500,12000]) {
   const p=waterPose(w,t,true);assert.equal(p.y,w.y);assert.ok(p.x>=0&&p.w>=0&&p.alpha>=0&&p.alpha<=1);if(p.w)assert.ok(p.x+p.w<=(w.right??144));
 }
 const c=new Canvas(144,256), ctx=c.getContext('2d');const sig=()=>createHash('sha256').update(ctx.getImageData(0,0,144,256).data).digest('hex');
 canvasSkyline(ctx,layers,{yaw:0,pitch:0},0,true);const a=sig();canvasSkyline(ctx,layers,{yaw:0,pitch:0},3500,true);const b=sig();assert.notEqual(a,b);
 canvasSkyline(ctx,layers,{yaw:0,pitch:0},0,false);const off=sig();canvasSkyline(ctx,layers,{yaw:0,pitch:0},3500,false);assert.equal(sig(),off);
 results.push({locality:loc.id,waterMarks:marks.length,animated:true,stableWhenDisabled:true});
}
assert.equal(results.length,17);console.log(JSON.stringify(results,null,2));
