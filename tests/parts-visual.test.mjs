import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {faceSpec,faceMarkup,filterParts,modelPart} from '../docs/parts-visual.mjs';
const catalog=JSON.parse(readFileSync(new URL('../docs/products.json',import.meta.url)));
test('each physical family has distinctive local vector artwork',()=>{
 const types=['MCB','RCD','MAIN','FUSE','SPD','TB','DIST','CT','RELAY','TIMER','PLC','HMI','MTR','PSU','LAMP','CUSTOM','SIM AC','SIM 3PH','SIM SRC'];
 const art=types.map(type=>faceMarkup(faceSpec({type,w:2})));
 assert.equal(new Set(art).size,types.length);
 assert(art.every(x=>x.startsWith('<svg')&&!/<image|https?:[^"]*\.png|<script/.test(x)));
 assert.equal(faceSpec({type:'MCB 3P C16 A',w:3}).poles,3);
 assert.equal(faceSpec({type:'SPD 1P+N',w:2}).poles,2);
});
test('unknown component text does not enter SVG; saved widths still use rail-grid spans',()=>{
 const d={type:'X<img onerror=alert(1)>',w:36,label:'Project private caption'};
 const art=faceMarkup(faceSpec(d));
 assert(!/onerror|Project private caption/.test(art));assert.equal(d.w,36);
});
test('illustrated model list imports only DIN parts and preserves exact model and pole references',()=>{
 const parts=catalog.map(modelPart).filter(Boolean);
 assert.equal(parts.length,165);
 assert.equal(new Set(parts.map(p=>p.code)).size,parts.length);
 assert.equal(catalog.map(modelPart).filter(p=>p===null).length,103);
 for(const x of catalog.filter(x=>x.type==='breaker')){
  assert.equal(modelPart(x).width,x.poles);
  assert.match(faceSpec({type:modelPart(x).type,w:x.poles}).style,/^breaker$/);
 }
 assert.equal(filterParts(parts,{query:'schneider a9f73106',brand:'Schneider Electric',family:'protection'})[0]?.model,'A9F73106');
 assert.equal(filterParts(parts,{query:'schneider a9f73106',brand:'Hager'}).length,0);
 assert.equal(filterParts(parts,{query:'τροφοδοτικο HDR-30',family:'control'}).length,5);
});
