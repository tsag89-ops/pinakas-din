import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {run} from '../docs/sim.mjs';
import * as E from '../docs/energy.mjs';
const require=createRequire(import.meta.url), W=require('../docs/check.js');
const near=(x,y,n=1e-6)=>assert.ok(Number.isFinite(x)&&Math.abs(x-y)<n,`expected ${y}, got ${x}`);
const options={bankV:48,days:1,storageShare:0,margin:0,panelW:400,unitWh:1000,tariff:0};
const ideal={label:'ideal',psh:4,pv:100,inv:100,dc:100,charge:100,discharge:100,dod:100};
const dc={name:'DC',mode:'dc',basis:'w',value:100,volts:24,pf:1,qty:1,start:8,hours:10,surge:1};
const circuit=(src,connections,ctl={})=>{const devices=[{id:'src',type:src},...connections.flatMap(x=>x[3]?[{id:x[0],type:x[3]}]:[])];const links=connections.flatMap(([id,lo,hi,type])=>type?[{a:'src',portA:lo,b:id,portB:'A'},{a:id,portA:'B',b:'src',portB:hi}]:[{a:'src',portA:lo,b:'src',portB:hi}]);return {devices,links,result:run({devices,links},ctl)};};
test('no backup and no storage: no phantom battery watts or amps',()=>{
 const s=E.sizeEnergy([dc],[ideal],{...options,days:0}).scenarios[0];near(s.batteryWh,0);near(s.batteryW,0);near(s.batteryPeakA,0);near(s.solarW,250);
});
test('simulated unbalanced circuit transfers phase loads without averaging',()=>{
 const {result}=circuit('SIM 3PH',[['r','L1','N','SIM LOAD']],{volts:400,loads:{r:1000}});
 const row=E.circuitLoad(result,'test',4);
 const p=E.sizeEnergy([row],[ideal],options).scenarios[0];near(p.invPhaseVA[0],53.3333333333);near(p.invPhaseVA[1],0);near(p.invPhaseVA[2],0);
});
test('phase-to-phase single resistor: active power is not under- or overcounted',()=>{
 const {result}=circuit('SIM 3PH',[['r','L1','L2','SIM LOAD']],{volts:400,loads:{r:1000}});
 const m=E.summarizeCircuit(result.mode,result.phaseCurrents,2);near(m.p,160);near(m.q,0);near(m.wh,320);
 near(result.phaseCurrents[0].current,.4);near(result.phaseCurrents[1].current,.4);near(result.phaseCurrents[3].current,0);
});
test('all-reactive load has zero Wh but nonzero inverter VA and can be transferred',()=>{
 const {result}=circuit('SIM AC',[['r','L','N','SIM CAP']],{volts:230,hz:50,caps:{r:10}});
 const row=E.circuitLoad(result,'reactive',4);
 const s=E.sizeEnergy([row],[ideal],options).scenarios[0];near(s.invW,0);near(s.invVA,230**2*2*Math.PI*50*10e-6);
});
test('checker recognizes virtual source shorts even when wires are not labelled manually',()=>{
 for(const [src,a,b] of [['SIM SRC','+','-'],['SIM AC','L','N'],['SIM 3PH','L1','L2']]){
  const p=circuit(src,[['',a,b]]);assert.equal(p.result.code,'short');assert.ok(W.check(p.devices,p.links).findings.some(f=>f.level==='error'),src);
 }
});
test('unbalanced circuit amperage is maximum measured line current, not average',()=>{
 const {result}=circuit('SIM 3PH',[['r','L1','N','SIM LOAD']],{volts:400,loads:{r:1000}});
 const row=E.circuitLoad(result,'test',4);near(E.loadReading(row).amps,400/Math.sqrt(3)/1000);
});
test('power near the exact panel-count boundary rounds only at numerical noise scale',()=>{
 const r=E.sizeEnergy([{...dc,value:0.1+0.2,hours:10}],[{...ideal,psh:3}],{...options,panelW:1});
 assert.equal(r.scenarios[0].panels,1);
});
test('same-component distinct terminals form a valid jumper and a continuity path',()=>{
 const M=require('../docs/model.js'), part={id:'Q0',type:'MAIN',label:'Q0',note:'',r:0,s:0,w:2};
 const p={id:'demo',name:'test',width:12,rows:2,devices:[part],links:[],notes:'',logo:''};
 const a=JSON.stringify(['Q0','T1']),b=JSON.stringify(['Q0','T2']);
 assert.equal(W.path(p.devices,p.links,a,b),false);
 p.links.push({id:'j',a:'Q0',b:'Q0',portA:'T1',portB:'T2',color:'brown',label:''});
 assert.ok(M.valid(p));assert.equal(W.path(p.devices,p.links,a,b),true);
 assert.equal(W.path(p.devices,p.links,a,a),null);
 p.links[0].portA='-';p.links[0].portB='−';assert.equal(M.valid(p),false);
});
test('new measured load is valid in a saved project and keeps all three phase values after JSON round trip',()=>{
 const M=require('../docs/model.js'),p={id:'demo',name:'test',width:12,rows:2,devices:[],links:[],notes:'',logo:''};
 const using=circuit('SIM 3PH',[['r','L1','N','SIM LOAD']],{volts:400,loads:{r:1000}});
 const row={...E.circuitLoad(using.result,'load',4),snapshot:p.id};
 p.energy={loads:[row],scenarios:E.defaultScenarios,settings:options,products:{}};
 const stored=JSON.parse(JSON.stringify(p));
 assert.ok(M.valid(stored));near(E.sizeEnergy(stored.energy.loads,[ideal],options).scenarios[0].invPhaseVA[0],160/3);
});
