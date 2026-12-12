import {test} from 'node:test';
import assert from 'node:assert/strict';
import {openLocalSave} from '../docs/local-save.mjs';
import M from '../docs/model.js';
const key='pinakas-din-v1:/fixture';
const fixture=()=> {
 const data=new Map(), failures=new Set();let serial=Promise.resolve(), ids=0;
 const disk={getItem:k=>data.get(k)??null,setItem(k,v){if(failures.has(k))throw Error('quota');data.set(k,v)},get length(){return data.size},key:i=>[...data.keys()][i]??null};
 const locks={request(name,opts,fn){assert.equal(name,'DIN write '+key);assert.equal(opts.mode,'exclusive');const job=serial.then(fn);serial=job.catch(()=>{});return job;}};
 return {disk,failures,open:(options={})=>openLocalSave({key,storage:()=>disk,locks,validProject:M.valid,empty:M.empty,migrate:M.migrateBars,archiveId:()=>String(++ids),...options})};
};
const p=name=>M.empty(name);
const snapshot=(...projects)=>JSON.stringify({projects,active:projects.at(-1)?.id});
test('a stale tab cannot replace another tab’s new or changed projects',async()=>{
 const {disk,open}=fixture(), base=p('Base'), a=p('A'), b=p('B');disk.setItem(key,snapshot(base));
 const tabA=open(),tabB=open(),aBytes=snapshot(base,a);
 assert.equal(await tabA.save(aBytes),'saved');assert.equal(await tabB.save(snapshot(base,b)),'conflict');
 assert.equal(disk.getItem(key),aBytes);
 assert.equal(await tabB.save(snapshot(base,b,p('still a draft'))),'conflict');
 assert.deepEqual(open().initial.projects.map(p=>p.name),['Base','A']);
 const refreshed=open(), combined=snapshot(...refreshed.initial.projects,b);
 assert.equal(await refreshed.save(combined),'saved');assert.equal(disk.getItem(key),combined);
});
test('simultaneous initial writes produce exactly one committed snapshot',async()=>{
 const {disk,open}=fixture(), a=open(),b=open();
 const av=snapshot(p('A')),bv=snapshot(p('B'));
 assert.deepEqual(await Promise.all([a.save(av),b.save(bv)]),['saved','conflict']);
 assert.equal(disk.getItem(key),av);
});
test('rapid saves from one current tab are serialized and preserve the most recent draft',async()=>{
 const {disk,open}=fixture(), a=open(), av=snapshot(p('A')),bv=snapshot(p('B'));
 assert.deepEqual(await Promise.all([a.save(av),a.save(bv)]),['saved','saved']);
 assert.equal(disk.getItem(key),bv);
});
test('malformed project collection salvages valid data, stops autosave and archives original on explicit repair',async()=>{
 const {disk,open}=fixture(), a=p('A'),b={...p('B'),width:999},bad=snapshot(a,b);disk.setItem(key,bad);
 const tab=open();assert.equal(tab.status(),'recovery');assert.equal(tab.recovered,1);
 assert.equal(tab.initial.active,a.id);assert.deepEqual(tab.initial.projects,[a]);
 const repaired=snapshot(a,p('New'));
 assert.equal(await tab.save(repaired),'recovery');assert.equal(disk.getItem(key),bad);
 assert.equal(tab.raw(),bad);assert.equal(await tab.repair(repaired),'saved');
 const fresh=open();assert.equal(fresh.status(),'ready');assert.equal(disk.getItem(key),repaired);assert.equal(fresh.raw(),bad);
});
test('invalid JSON is kept and quota failure never replaces stored raw bytes',async()=>{
 const {disk,open,failures}=fixture();disk.setItem(key,'{broken');
 const a=open();assert.equal(a.recovered,0); assert.equal(await a.save(snapshot(p('N'))),'recovery');
 failures.add(key+':recovery:1');assert.equal(await a.repair(snapshot(p('N'))),'error');
 assert.equal(disk.getItem(key),'{broken');assert.equal(a.raw(),'{broken');
});
test('recovery cannot overwrite a new snapshot or bypass missing locks',async()=>{
 const {disk,open}=fixture();disk.setItem(key,'{broken');
 const a=open(), b=open({locks:null}),bytes=snapshot(p('N'));
 assert.equal(await b.repair(bytes),'unsupported');assert.equal(disk.getItem(key),'{broken');
 disk.setItem(key,bytes);assert.equal(await a.repair(snapshot(p('A'))),'conflict');assert.equal(disk.getItem(key),bytes);
 const c=open({locks:null});assert.equal(c.status(),'unsupported');assert.equal(await c.save(snapshot(p('Other'))),'unsupported');assert.equal(disk.getItem(key),bytes);
});
test('blocked browser storage cannot replace unseen projects if access later returns',async()=>{
 const {disk,open}=fixture(), bytes=snapshot(p('Existing'));disk.setItem(key,bytes);let allow=false;
 const a=open({storage:()=>{if(!allow)throw Error('denied');return disk;}});allow=true;
 assert.equal(await a.save(snapshot(p('Draft'))),'conflict');assert.equal(disk.getItem(key),bytes);
});
test('failed final write leaves original and reuses the already archived original on retry',async()=>{
 const {disk,open,failures}=fixture();disk.setItem(key,'{broken');
 const a=open(),bytes=snapshot(p('Recovered'));failures.add(key);
 assert.equal(await a.repair(bytes),'error');assert.equal(disk.getItem(key),'{broken');assert.equal(disk.length,2);
 failures.delete(key);assert.equal(await a.repair(bytes),'saved');assert.equal(disk.getItem(key),bytes);assert.equal(disk.length,2);
});
