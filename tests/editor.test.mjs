import test from 'node:test';
import assert from 'node:assert/strict';
import {editHistory,layoutSchematic} from '../docs/editor.mjs';
test('redo restores the whole graph, fresh edits invalidate redo, reset isolates projects',()=>{
 const h=editHistory(), base={devices:[{id:'one'}],links:[]}, wired={...base,links:[{a:'one',b:'one',portA:'T1',portB:'T2'}]};
 h.push(base);assert.deepEqual(h.undo(wired),base);assert.equal(h.canUndo,false);assert.equal(h.canRedo,true);const back=h.redo(base);assert.deepEqual(back,wired);assert.notEqual(back.links,wired.links);
 h.undo(wired);h.push(base);assert.equal(h.canRedo,false);h.reset();assert.equal(h.canUndo,false);
});
test('topology order honors source then breaker then loads regardless of rail position',()=>{
 const ds=[{id:'r',type:'SIM LOAD',r:0,s:0},{id:'r2',type:'SIM LOAD',r:0,s:1},{id:'q',type:'SIM BR',r:0,s:2},{id:'v',type:'SIM AC',r:1,s:2}];
 const l=[{a:'q',b:'v'},{a:'r',b:'q'},{a:'r2',b:'q'},{a:'r',b:'r'}], g=layoutSchematic(ds,l);
 assert.equal(g.pos.get('v').depth,0);assert.equal(g.pos.get('q').depth,1);assert.equal(g.pos.get('r').depth,2);assert.equal(g.pos.get('r2').depth,2);assert.equal(g.edges.length,4);assert.equal(g.islands,1);
});
test('layout keeps unconnected sections, ignores invalid edges and terminates on cycles',()=>{
 const ds=['a','b','c','d'].map((id,s)=>({id,r:0,s,type:'PLC'}));
 const l=[{a:'a',b:'b'},{a:'b',b:'c'},{a:'c',b:'a'},{a:'d',b:'missing'}];
 const g=layoutSchematic(ds,l);assert.equal(g.islands,2);assert.equal(g.pos.get('d').island,1);assert.equal(g.edges.length,3); assert.equal(g.pos.size,4);
});
