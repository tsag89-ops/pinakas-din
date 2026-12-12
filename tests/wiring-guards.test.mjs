import test from 'node:test';
import assert from 'node:assert/strict';
import WC from '../docs/check.js';
const part=(id,type='MCB')=>({id,label:id,type});
const devices=[part('n','BUS-N'),part('pe','BUS-PE'),part('com','BUS-COM'),part('q'),part('r','RCD'),part('x','CUSTOM'),part('u','ACDC'),part('ac','SIM 3PH'),part('dc','SIM SRC')];
const wire=(a,portA,b,portB,extra={})=>({a,b,portA,portB,color:'gray',autoColor:true,...extra});
const spec=d=>({
 MCB:{ports:['T1','T2']},RCD:{ports:['T1','T2','T3','T4']},
 'SIM 3PH':{ports:['L1','L2','L3','N'],virtual:true}, 'SIM SRC':{ports:['+','−'],virtual:true},
 ACDC:{ports:['L','N','PE','OUT+','OUT−'],roles:{N:'N',PE:'PE'}}
}[d.type]??{});
const guard=(l,s=[])=>WC.validateLink(devices,s,l,spec);
test('blocks N–PE directly and through any pair of screws on a COM bar',()=>{
 assert.match(guard(wire('n','T1','pe','T6')).text,/N–PE/);
 const nFeed=wire('n','T1','com','T2'), pFeed=wire('com','T4','pe','T1');
 assert.equal(guard(nFeed),null);assert.match(guard(pFeed,[nFeed]).text,/N–PE/);
 assert.equal(WC.check(devices,[nFeed,pFeed],spec).blocked.get(pFeed).level,'error');
});
test('blocks same-device N–PE using either modeled or declared roles',()=>{
 assert.match(guard(wire('u','N','u','PE')).text,/N–PE/);
 assert.match(guard(wire('q','T1','q','T2',{roleA:'N',roleB:'PE'})).text,/N–PE/);
});
test('blocks phase shorts, line-neutral and virtual DC polarity conflicts',()=>{
 assert.match(guard(wire('ac','L1','ac','L2')).text,/L1 ↔ L2/);
 assert.match(guard(wire('ac','L2','n','T1')).text,/L2 ↔ N/);
 assert.match(guard(wire('dc','+','dc','-')).text,/DC \+/);
});
test('accepts distinct schematic pins but blocks invented, unset and self-connected endpoints',()=>{
 assert.equal(guard(wire('q','t1','q','T2')),null);
 assert.match(guard(wire('q','t1','q','T1')).text,/διαφορετικούς/);
 assert.match(guard(wire('q','T99','r','T1')).text,/T99/);
 assert.match(guard(wire('q','','r','T4')).text,/άκρο/);
 assert.match(guard(wire('n','T9','r','T4')).text,/T9/);
 assert.equal(guard(wire('q','T1','r','T4')),null);
});
test('unverified pinouts are reported, even on a net with only one known role',()=>{
 const l=wire('x','C7','n','T6');
 assert.equal(guard(l),null);
 assert(WC.check(devices,[l],spec).findings.some(x=>x.level==='review'&&x.text.includes('Μη επαληθευμένοι')));
});
test('legacy faults stay flagged without blocking unrelated work or repair',()=>{
 const bad=wire('n','T1','pe','T1'), fine=wire('q','T1','r','T2'), fixed=wire('n','T1','com','T1');
 assert.equal(guard(fine,[bad]),null);
 assert.equal(guard(fixed),null);
 assert.equal(WC.check(devices,[bad],spec).blocked.has(bad),true);
 assert.equal(WC.check(devices,[fixed],spec).blocked.has(fixed),false);
});
