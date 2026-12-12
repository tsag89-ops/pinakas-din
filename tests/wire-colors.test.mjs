import test from 'node:test';
import assert from 'node:assert/strict';
import WC from '../docs/check.js';
import M from '../docs/model.js';
const part=(id,type='MCB')=>({id,type,label:id});
const wire=(a,b,extra={})=>({a,b,portA:'T1',portB:'T1',roleA:'',roleB:'',color:'gray',autoColor:true,...extra});
const resolve=(devices,links)=>WC.check(devices,links).colors;
test('auto drawing palette derives all five AC colors from declarations, not wire names',()=>{
 const devices=[part('A'),part('B')];
 for(const [role,color] of Object.entries({L1:'brown',L2:'black',L3:'gray',N:'blue',PE:'earth'})){
  const l=wire('A','B',{roleB:role});assert.equal(resolve(devices,[l]).get(l).color,color);
 }
 const unknown=wire('A','B',{portA:'N',label:'L1'});
 assert.equal(resolve(devices,[unknown]).get(unknown).color,'unassigned');
});
test('color follows a declared net through separate bar terminals, but not another bar',()=>{
 const devices=[part('A'),part('B'),part('COM','BUS-COM'),part('PE','BUS-PE')];
 const feed=wire('A','COM',{roleA:'N'}), branch=wire('COM','B',{portA:'T4'}), earth=wire('PE','B',{portA:'T2',portB:'T3'});
 const got=resolve(devices,[feed,branch,earth]);
 assert.deepEqual([got.get(feed).color,got.get(branch).color,got.get(earth).color],['blue','blue','earth']);
 assert.equal(resolve(devices,[branch,earth]).get(branch).color,'unassigned');
});
test('mixed roles give no automatic phase color; manually saved swatches are not rewritten',()=>{
 const devices=[part('A'),part('B'),part('C')];
 const feed=wire('A','B',{roleA:'L1',roleB:'L2'}), branch=wire('B','C'), manual=wire('B','C',{color:'white',autoColor:undefined});
 const got=resolve(devices,[feed,branch,manual]);
 assert.deepEqual(got.get(feed),{color:'unassigned',role:null,conflict:true});
 assert.equal(got.get(branch).color,'unassigned');
 assert.equal(got.get(manual).color,'white');
 const mismatch=wire('A','B',{roleB:'N',color:'brown',autoColor:false});
 assert(WC.check(devices,[mismatch]).findings.some(x=>x.text.includes('Χειροκίνητο χρώμα')));
});
test('only known virtual DC source terminals receive the red/black display convention',()=>{
 const devices=[part('A','SIM SRC'),part('B')];
 const plus=wire('A','B',{portA:'+',portB:'T2'}), minus=wire('A','B',{portA:'-',portB:'T3'});
 const got=resolve(devices,[plus,minus]);
 assert.equal(got.get(plus).color,'red');
 assert.equal(got.get(minus).color,'black');
 assert.equal(resolve([part('A'),part('B')],[plus]).get(plus).color,'unassigned');
});
test('auto mode survives the same backup format; invalid flags are rejected',()=>{
 const device=(id,s)=>({...part(id),r:0,s,w:1,note:''});
 const p={id:'p',name:'Design',width:12,rows:1,logo:'',notes:'',devices:[device('A',0),device('B',1)],links:[{id:'l',label:'',...wire('A','B')}]};
 assert.equal(M.valid(JSON.parse(JSON.stringify(p))),true);
 delete p.links[0].autoColor;assert.equal(M.valid(p),true);
 p.links[0].autoColor='true';assert.equal(M.valid(p),false);
});
