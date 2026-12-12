import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {loadReading,sizeEnergy,summarizeCircuit,defaultScenarios,loadsDemo} from '../docs/energy.mjs';
import {run} from '../docs/sim.mjs';
const require=createRequire(import.meta.url), M=require('../docs/model.js');
const near=(x,y,n=1e-6)=>assert.ok(Number.isFinite(x)&&Math.abs(x-y)<n,`expected ${y}, got ${x}`);
const options={bankV:48,days:1,storageShare:0,margin:0,panelW:400,unitWh:625,tariff:.2};
const perfect={label:'ideal',psh:4,pv:100,inv:100,dc:100,charge:100,discharge:100,dod:100};
const dc={name:'DC',mode:'dc',basis:'w',value:100,volts:24,pf:1,qty:1,start:8,hours:10,surge:1};
test('AC1, AC3 and DC distinguish W, VA, line current, daily hours and quantity',()=>{
 near(loadReading({...dc,qty:2}).wh,2000);
 const ac=loadReading({...dc,mode:'ac1',basis:'a',value:2,volts:230,pf:.8});
 near(ac.watts,368);near(ac.va,460);near(ac.wh,3680);
 const tri=loadReading({...dc,mode:'ac3',basis:'a',value:5,volts:400,pf:.85});
 near(tri.watts,Math.sqrt(3)*400*5*.85);near(tri.amps,5);
});
test('ideal baseline: 1 kWh/day, 250 Wp, 1 kWh battery, no inverter for DC',()=>{
 const r=sizeEnergy([dc],[perfect],options),s=r.scenarios[0];near(r.wh,1000);near(s.solarW,250);near(s.batteryWh,1000);near(s.usableWh,1000);near(s.ah,1000/48);near(s.batteryW,100);near(s.batteryA,100/48);near(s.invW,0);assert.equal(s.panels,1);near(r.cost,.2);
});
test('battery energy accounts for out-of-sun autonomy, charge/discharge and DoD once',()=>{
 const s={...perfect,pv:80,dc:80,charge:80,discharge:80,dod:80};
 const op={...options,days:2,storageShare:40,unitWh:2000,rechargeDays:2};
 const r=sizeEnergy([dc],[s],op).scenarios[0];
 near(r.usableWh,3125);near(r.batteryWh,3906.25);
 const normal=1250*(.6+.4/(.8*.8)),recovery=1250/(.8*.8);
 near(r.solarW,(normal+recovery)/(4*.8));assert.equal(r.units,2);
 const u=sizeEnergy([dc],[s],{...op,unitWh:1600,unitBasis:'usable'}).scenarios[0];assert.equal(u.units,2);
 const nominal=sizeEnergy([dc],[s],{...op,unitWh:1600,unitBasis:'nominal'}).scenarios[0];assert.equal(nominal.units,3);
});
test('load timing handles midnight, no-overlap, phase maxima and coincident surge',()=>{
 const ac={...dc,mode:'ac1',pf:.5,volts:230,start:23,hours:3,phase:2,surge:3};
 const other={...dc,mode:'ac1',pf:1,volts:230,start:0,hours:1,phase:1,value:150,surge:2};
 const r=sizeEnergy([ac,other],[perfect],options),s=r.scenarios[0];
 near(r.peakW,250);near(s.invVA,350);near(s.invSurgeVA,600);assert.deepEqual(s.invPhaseVA,[150,200,0]);
 const separate=sizeEnergy([ac,{...other,start:11}],[perfect],options);near(separate.peakW,150);
});
test('scenarios respond directionally; unknown/invalid inputs fail closed',()=>{
 const r=sizeEnergy(loadsDemo(),defaultScenarios,options);
 assert.ok(r.scenarios[0].solarW>r.scenarios[1].solarW&&r.scenarios[1].solarW>r.scenarios[2].solarW);
 assert.throws(()=>sizeEnergy([dc],[{...perfect,psh:0}],options),RangeError);
 assert.throws(()=>loadReading({...dc,mode:'ac3',pf:0}),RangeError);
});
const wire=(a,portA,b,portB)=>({a,b,portA,portB});
test('meter measures unbalanced three phase, including vector neutral current, and actual Wh',()=>{
 const devices=[{id:'src',type:'SIM 3PH'},{id:'r',type:'SIM LOAD'}],
 links=[wire('src','L1','r','A'),wire('r','B','src','N')];
 const v=run({devices,links},{volts:400,loads:{r:1000}});
 const m=summarizeCircuit(v.mode,v.phaseCurrents,5);
 near(m.p,160/3);near(m.wh,800/3);near(m.va,160/3);near(m.pf,1);
 near(m.measurements[0].current,400/Math.sqrt(3)/1000);near(m.measurements[3].current,m.measurements[0].current);
 near(m.measurements[1].current,0);
});
test('DC meter excludes bleeders and matches 48 W, 192 Wh',()=>{
 const devices=[{id:'src',type:'SIM SRC'},{id:'r',type:'SIM LOAD'},{id:'unused',type:'SIM SW'}],
 links=[wire('src','+','r','A'),wire('r','B','src','−')];
 const r=run({devices,links},{volts:24,loads:{r:12}}),m=summarizeCircuit(r.mode,r.phaseCurrents,4);
 near(m.p,48);near(m.wh,192);near(m.measurements[0].current,2);
});
test('legacy save is valid; new project energy survives round-trip and rejects out-of-range data',()=>{
 const p={id:'a',name:'test',width:12,rows:2,devices:[],links:[],notes:'',logo:''};
 assert.ok(M.valid(p));p.energy={loads:loadsDemo(),scenarios:defaultScenarios,settings:options,products:{}};
 assert.ok(M.valid(JSON.parse(JSON.stringify(p))));p.energy.loads[0].hours=25;assert.equal(M.valid(p),false);
});
test('catalog has at least 200 unique pairs, recorded sources, capacity bases and model diversity',()=>{
 const c=JSON.parse(readFileSync(new URL('../docs/products.json',import.meta.url),'utf8'));
 assert.ok(c.length>=200);assert.equal(new Set(c.map(x=>(x.brand+'|'+x.model).toLowerCase())).size,c.length);
 assert.ok(new Set(c.map(x=>x.brand)).size>=15);assert.ok(c.every(x=>x.brand&&x.model&&x.source.startsWith('https://')));
 assert.ok(c.filter(x=>x.type==='pv').every(x=>x.watts>=400&&x.watts<=680));
 assert.ok(c.filter(x=>x.type==='battery').every(x=>x.capacityWh>0&&['nominal','usable'].includes(x.capacityBasis)));
});
