import test from 'node:test';
import assert from 'node:assert/strict';
import M from '../docs/model.js';
import WC from '../docs/check.js';
import {estimateConverter} from '../docs/converter.mjs';
import {familyCode,photoIndex} from '../docs/photo-picker.mjs';
import {placement} from '../docs/editor.mjs';
import {faceSpec,faceMarkup} from '../docs/parts-visual.mjs';
const m=(id,type,r,s,w=4)=>({id,type,r,s,w,label:id,note:''});
const link=(id,a,b,p1='T1',p2='T1')=>({id,a,b,portA:p1,portB:p2,color:'gray',autoColor:true,label:''});
const p=(devices=[],links=[])=>({id:'p',name:'test',rows:2,width:12,notes:'',logo:'',devices,links});

test('migrates existing rail bars without changing IDs, wires, or other components',()=>{
 const old=p([m('C','BUS-COM',0,4),m('P','BUS-PE',1,5),m('B','MCB',0,0,1)],[link('l','C','B','T6')]);
 assert(M.valid(old));
 const next=M.migrateBars(old);
 assert(M.valid(next));assert.equal(M.migrateBars(next),next);
 assert.deepEqual(next.devices.map(d=>[d.id,d.r,d.mount]),[['C',-1,'bar'],['P',-1,'bar'],['B',0,undefined]]);
 assert.deepEqual(next.links,old.links);assert.equal(next.links[0].a,'C');
 assert.deepEqual(placement(M,next,4,{r:0,s:4}),{r:0,s:4});
 assert.equal(M.materials(next).find(x=>x.type==='BUS-COM').mount,'bar');
});
test('existing independent bars do not block rails; separate N, PE and COM identities',()=>{
 const x=p([m('a','MCB',0,0,1),{...m('N','BUS-N',-1,0),mount:'bar'},{...m('P','BUS-PE',-1,2),mount:'bar'},{...m('C','BUS-COM',-1,3),mount:'bar'}],
 [link('n','N','a','T6','T2'),link('p','P','a','T6','T3'),link('c','C','a','T6','T4')]);
 assert(M.valid(x));assert.equal(M.barSlot(x),1);
 assert.deepEqual(x.links.map(l=>WC.check(x.devices,x.links).colors.get(l).color),['blue','earth','unassigned']);
 assert.equal(WC.path(x.devices,x.links,'["N","T1"]','["P","T1"]'),false);
 assert.equal(WC.path(x.devices,x.links,'["N","T1"]','["N","T6"]'),true);
 assert.equal(new Set(x.devices.slice(1).map(d=>faceMarkup(faceSpec(d)))).size,3);
});
test('expand up to 12 x 72, protect borders and content during resize',()=>{
 const x={...p([m('big','VFD 3IN3OUT',11,66,6)]),rows:12,width:72};
 assert(M.valid(x));assert(!M.valid({...x,width:60}));assert(!M.valid({...x,rows:6}));assert(!M.valid({...x,rows:13}));
 assert.deepEqual(placement(M,x,5,{r:10,s:60}),{r:10,s:60});assert.equal(placement(M,x,6,{r:11,s:67}),null);
});
test('AC/DC load estimate applies efficiency, PF, balanced 3-phase and hours',()=>{
 const x={phase:1,acV:230,dcV:24,dcA:2,eff:.8,pf:.75,hours:4}, a=estimateConverter(x);
 assert.deepEqual(a,{outputW:48,inputW:60,inputVA:80,inputA:80/230,lossW:12,inputWh:240,outputWh:192});
 assert.equal(estimateConverter({...x,phase:3,acV:400}).inputA,80/(400*Math.sqrt(3)));
 assert.equal(estimateConverter({...x,eff:0}),null);assert.equal(estimateConverter({...x,acV:NaN}),null);
});
test('only approved metadata is indexed, exact SKU first, distinct entries determine default',()=>{
 const art={src:'./photos/p.webp',credit:'Photographer',license:'CC BY-SA',licenseUrl:'https://creativecommons.org/',source:'https://commons.wikimedia.org/'};
 const one={...art,brand:'A',code:'MCB'},b={...art,brand:'B',code:'MCB'},exact={...art,brand:'B',code:'X11',src:'./photos/exact.webp',exact:true};const idx=photoIndex([one,one,b,exact,{...exact,brand:'C',credit:''}]);
 assert.equal(idx.best,'B');assert.equal(idx.lookup({brand:'B',model:'X11',code:'MCB'}),exact);
 assert.equal(idx.lookup({brand:'A',model:'X11',code:'MCB'}),one);
 assert.equal(idx.lookup({brand:'A',model:'X11',code:'MCB',representative:false}),null);
 assert.equal(familyCode('MCB 2P C16 A',2),'MCB 2P');
});
