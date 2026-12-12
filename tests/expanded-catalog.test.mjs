import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {filterParts} from '../docs/parts-visual.mjs';

const source=readFileSync(new URL('../docs/catalog.js',import.meta.url),'utf8');
const {Families,Profiles,ExpandedParts}=JSON.parse(runInNewContext(
 source+'\nJSON.stringify({Families,Profiles,ExpandedParts});'
));
const parts=new Map(ExpandedParts.map(p=>[p.code,p]));
const terminals=code=>parts.get(code).ports;

test('expanded parts have stable, noncolliding codes, declared families and normalized terminals',()=>{
 assert.equal(ExpandedParts.length,43);
 assert.deepEqual(Object.fromEntries(['power','smart','industrial'].map(key=>[key,ExpandedParts.filter(p=>p.family===key).length])),{power:13,smart:13,industrial:17});
 assert.equal(parts.size,ExpandedParts.length);
 const profiles=new Set(Profiles.map(p=>p.code));
 for(const p of ExpandedParts){
  assert(!profiles.has(p.code)&&!p.code.startsWith('SIM '));
  assert(Families[p.family]);
  assert(Number.isInteger(p.width)&&p.width>=1&&p.width<=6);
  assert(p.code.length<=32&&p.name.length<=80);
  assert(p.ports.length>=2&&p.ports.length<=14);
  assert.equal(new Set(p.ports.map(s=>s.trim().normalize('NFC').toUpperCase())).size,p.ports.length);
  assert(p.ports.every(s=>s.length>0&&s.length<=32&&!/\s/.test(s)));
 }
});

test('power, smart and industrial layouts distinguish signal, AC and DC terminals',()=>{
 assert.deepEqual(terminals('ACDC 3PH'),['L1','L2','L3','PE','OUT+','OUT−']);
 assert.deepEqual(terminals('DCDC ISO'),['IN+','IN−','OUT+','OUT−']);
 assert.deepEqual(terminals('DCAC 3PH'),['DC+','DC−','L1','L2','L3','N','PE']);
 assert.deepEqual(terminals('SMART-KNX IP'),['BUS+','BUS−','LAN']);
 assert.deepEqual(terminals('SMART-SHUT 1CH'),['L','N','S↑','S↓','UP','DOWN']);
 assert.deepEqual(terminals('VFD 1IN3OUT').slice(0,6),['L','N','PE','U','V','W']);
 assert.deepEqual(terminals('VFD 3IN3OUT').slice(0,7),['L1','L2','L3','PE','U','V','W']);
 assert(terminals('SAFETY-REL 2CH').includes('OUT2-NO'));
});

test('the existing catalog filter can find the added templates in their families',()=>{
 assert.equal(filterParts(ExpandedParts,{query:'ACDC',family:'power'}).length,5);
 assert.deepEqual(filterParts(ExpandedParts,{query:'zigbee',family:'smart'}).map(x=>x.code),['SMART-GW ZIGBEE']);
 assert.equal(filterParts(ExpandedParts,{query:'VFD',family:'industrial'}).length,2);
 assert.equal(filterParts(ExpandedParts,{query:'VFD',family:'smart'}).length,0);
});
