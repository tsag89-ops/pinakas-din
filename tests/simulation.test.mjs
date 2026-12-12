import test from 'node:test';
import assert from 'node:assert/strict';
import {run} from '../docs/sim.mjs';
function circuit(type, over=false) {
 const devices=[{id:'v',type:'SIM SRC'},{id:'b',type:'SIM BR'},{id:'q',type:'SIM SW'},{id:'k',type:'SIM REL'},{id:'x',type:over?'SIM LOAD':'SIM LAMP'}];
 const inputs=over?[['v','+','b','A'],['b','B','x','A'],['x','B','v','-']]:[['v','+','b','A'],['b','B','q','A'],['q','B','k','A1'],['k','A2','v','-'],['b','B','k','COM'],['k','NO','x','A'],['x','B','v','-']];
 return {devices,links:inputs.map(([a,portA,b,portB])=>({a,b,portA,portB}))};
}
test('relay responds to switch and lamp follows electrically',()=>{const p=circuit();const a=run(p),b=run(p,{switches:{q:true}});assert.equal(a.states.k.status,'released');assert.equal(a.states.x.status,'unlit');assert.equal(b.states.k.status,'engaged');assert.equal(b.states.x.status,'lit');assert.ok(Math.abs(b.states.x.reading.current-.05)<.001);});
test('protection trips, latches, and resets only when load allows',()=>{const p=circuit('',true);const a=run(p,{loads:{x:20}});assert.deepEqual(a.newTrips,['b']);assert.equal(a.states.x.reading.current,0);assert.equal(run(p,{loads:{x:100},tripped:a.tripped}).states.b.status,'tripped');assert.equal(run(p,{loads:{x:100}}).states.b.status,'closed');});
test('fails closed on direct short rather than computing physical current',()=>{const p=circuit();p.links.push({a:'v',b:'v',portA:'+',portB:'-'});assert.equal(run(p).code,'short');});
test('non-simulatable part, unknown terminals, mains labels not silently ignored',()=>{const p=circuit();p.links[0].roleA='L1';assert.equal(run(p).code,'mains');delete p.links[0].roleA;p.links[0].portA='bad';assert.equal(run(p).code,'terminal');p.devices[1].type='MCB';assert.equal(run(p).code,'unsupported');});
test('there is no automatic continuity through an open contact or released relay',()=>{const p=circuit();assert.equal(run(p).states.x.reading.current,0);assert.equal(run(p,{switches:{q:true},volts:5}).states.k.status,'released');});
