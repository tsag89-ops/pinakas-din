import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import {readFileSync} from 'node:fs';
const read=(p)=>readFileSync(new URL('../docs/'+p,import.meta.url),'utf8');
test('the public shell provides unique controls and links each view to its panel',()=>{
 const html=read('index.html');
 const ids=[...html.matchAll(/\sid="([^"]+)"/g)].map(x=>x[1]);
 assert.equal(new Set(ids).size,ids.length);
 for(const id of ['partsLibrary','openLibrary','closeLibrary','noParts','emptyBoard','projectFiles','saveState','message','backup','restore'])assert.ok(ids.includes(id),id);
 for(const [_,view,target] of html.matchAll(/data-view="([^"]+)" aria-controls="([^"]+)"/g)){assert.equal(view,target);assert.ok(ids.includes(target));}
});
test('public refresh retains v1 saves and local-only catalog and app resources',()=>{
 const html=read('index.html'), app=read('app.js'), energy=read('energy-ui.mjs');
 assert.match(app,/pinakas-din-v1:/);
 assert.match(app,/format:'pinakas-din',version:1/);
 assert.match(html,/connect-src 'self'/);
 assert.doesNotMatch(html,/<script[^>]+src="https?:/);
 assert.doesNotMatch(app,/fetch\(|sendBeacon|XMLHttpRequest/);
 assert.match(energy,/fetch\(new URL\('\.\/products\.json(?:\?v=[a-z0-9]+)?',import\.meta\.url\)/);
});
test('bar tools are outside the canvas; mounted bars share the canvas overlay',()=>{
 const html=read('index.html'), app=read('app.js'),css=read('style.css');
 const tools=html.indexOf('class="canvashead boardTools"'),add=html.indexOf('id="openBars"'),canvas=html.indexOf('id="viewport"');
 assert(tools>=0&&add>tools&&canvas>add);
 assert.doesNotMatch(app,/barBay|barTop/);
 assert.match(app,/if\(offRail\.length\)\{\s*const supports=node\('div',undefined,'mountedBars'\)/);
 assert.match(app,/if\(wiring\)rails.append\(terminalButtons\(p,rails\)\)/);
 assert.match(app,/height\*\(M.isOffRail\(d\)\?0\.5:41\/86\)/);
 assert.match(css,/\.mountedBars \.mountedBar[^\{]+\{[^}]*background:transparent/);
});
