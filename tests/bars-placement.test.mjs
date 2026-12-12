import test from 'node:test';
import assert from 'node:assert/strict';
import M from '../docs/model.js';
import bus from '../docs/bus.js';
import WC from '../docs/check.js';
import {placement} from '../docs/editor.mjs';
import {run} from '../docs/sim.mjs';
import {faceSpec,faceMarkup} from '../docs/parts-visual.mjs';

const common={id:'common',type:'BUS-COM',label:'COM',w:4,r:0,s:3,note:''};
const earth={id:'earth',type:'BUS-PE',label:'PE',w:4,r:1,s:2,note:''};
const link=(a,portA,b,portB,roleA='')=>({a,b,portA,portB,roleA});
const k=(d,t)=>JSON.stringify([d,t]);

test('selected slot and rail are exact even when earlier slots are available',()=>{
 const p={width:12,rows:2,devices:[common,earth]};
 assert.deepEqual(placement(M,p,2,{r:1,s:8,project:'x'}),{r:1,s:8});
 assert.deepEqual(placement(M,p,2,null),{r:0,s:0});
 assert.equal(placement(M,p,2,{r:0,s:2}),null);
 assert.equal(placement(M,p,2,{r:0,s:4}),null);
 assert.equal(placement(M,p,2,{r:1,s:11}),null);
 assert.equal(placement(M,p,2,{r:2,s:0}),null);
});
test('common and earth bars each join their own six screws and never each other',()=>{
 const load={id:'load',type:'MCB',label:'L'};
 assert.equal(WC.path([common,earth,load],[link('common','T6','load','T2')],k('common','T1'),k('load','T2')),true);
 assert.equal(WC.path([common,earth],[],k('earth','T1'),k('earth','T6')),true);
 assert.equal(WC.path([common,earth],[],k('earth','T1'),k('common','T5')),false);
 assert.equal(WC.path([common,earth],[],k('earth','T1'),k('earth','T7')),null);
 assert.equal(bus.get('BUS-COM').role,'');
 assert.notEqual(faceMarkup(faceSpec(common)),faceMarkup(faceSpec(earth)));
});
test('wire check finds phase collisions across a bar and flags unknown screws',()=>{
 const devices=[common,earth,{id:'a',label:'A'},{id:'b',label:'B'}];
 const split=[link('a','T1','common','T1','L1'),link('b','T1','common','T6','L2')];
 const res=WC.check(devices,split);
 assert.equal(res.netCount,1);assert(res.findings.some(f=>f.level==='error'&&f.text.includes('L1 ↔ L2')));
 assert(WC.check(devices,[link('a','T1','earth','T2','L1')]).findings.some(f=>f.level==='error'&&f.text.includes('L1 ↔ PE')));
 assert(WC.check(devices,[link('a','T1','earth','T7')]).findings.some(f=>f.level==='error'&&f.text.includes('ακροδέκτης')));
});
test('DC and AC use a bar as a passive node; PE is not automatically grounded by the solver',()=>{
 for(const [type,mode,negative,positive] of [['SIM SRC','dc','−','+'],['SIM AC','ac1','N','L'],['SIM 3PH','ac3','N','L1']]){
  const devices=[common,earth,{id:'v',type},{id:'r',type:'SIM LOAD'}];
  const links=[link('v',negative,'common','T1'),link('common','T6','r','B'),link('v',positive,'r','A')];
  const result=run({devices,links},{volts:24,loads:{r:12}});
  assert.equal(result.ok,true,mode+': '+result.message);assert.equal(result.mode,mode);
  assert(result.phaseCurrents.some(x=>x.current>0));
  const short=run({devices,links:[...links,link('v',positive,'common','T3')]},{volts:24,loads:{r:12}});
  assert.equal(short.code,'short');
 }
});
