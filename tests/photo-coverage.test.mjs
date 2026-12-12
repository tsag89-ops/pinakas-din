import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {photoIndex} from '../docs/photo-picker.mjs';
import {modelPart} from '../docs/parts-visual.mjs';

const read=(path)=>readFileSync(new URL('../'+path,import.meta.url));
const photos=runInNewContext(read('docs/part-photos.js').toString()+'\n JSON.stringify(PartPhotos)');
const entries=JSON.parse(photos), index=photoIndex(entries);
test('all 18 local WebP assets are present and credited; exact alias does not inflate default',()=>{
 const unique=new Set(entries.map(x=>x.src));
 assert.equal(unique.size,18);
 assert.deepEqual(index.brands[0],['Schneider Electric',7]);
 const credits=read('docs/photos/ATTRIBUTION.md').toString();
 for(const x of entries){
  assert.match(x.src,/^\.\/photos\/[\w-]+\.webp$/);
  const bytes=read('docs/'+x.src.slice(2));
  assert.equal(bytes.subarray(8,12).toString(),'WEBP');
  assert.match(x.licenseUrl,/^https:\/\/creativecommons.org\/(licenses\/by-sa\/|publicdomain\/zero\/)/);
  assert(credits.includes(x.source)&&credits.includes(x.credit)&&credits.includes(x.licenseUrl));
 }
});
test('mixed view borrows a labeled family photo, never assigns another model a photo',()=>{
 assert.equal(index.lookup({brand:'Schneider Electric',code:'MCB 2P'}),null);
 assert.equal(index.lookup({brand:'Schneider Electric',code:'MCB 2P',fallback:true}).brand,'Legrand');
 assert.equal(index.lookup({brand:'Schneider Electric',code:'MCB 2P',model:'A9F73216',representative:false,fallback:true}),null);
 const c=JSON.parse(read('docs/products.json')).find(x=>x.model==='A9D31620');
 assert.equal(modelPart(c).type,'RCBO');
 assert.equal(index.lookup({brand:c.brand,code:'RCBO',model:c.model,representative:false}).exact,true);
 assert.equal(index.lookup({brand:c.brand,code:'RCBO',model:'A9D32620',representative:false}),null);
});
