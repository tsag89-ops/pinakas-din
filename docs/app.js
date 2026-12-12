'use strict';
const $=id=>document.getElementById(id), M=Model, key='pinakas-din-v1:'+location.pathname.replace(/index\.html$/,'').replace(/\/+$/,'');
const clone=x=>JSON.parse(JSON.stringify(x));
function node(tag,val,cls){const n=document.createElement(tag);if(val!==undefined)n.textContent=val;if(cls)n.className=cls;return n}
const history=DINEditor.editHistory();
const smallLayout=matchMedia('(max-width: 899px)');
let libraryOpen=false,libraryTrigger='openLibrary';
function showLibrary(open,focus=true){
 libraryOpen=open;document.body.classList.toggle('libraryOpen',open);
 for(const id of ['openLibrary','openBars'])$(id).setAttribute('aria-expanded',String(!smallLayout.matches||open));
 if(focus){const n=open?$('partSearch'):$(libraryTrigger);n.focus({preventScroll:true});n.scrollIntoView({block:'nearest'});}
}
$('openLibrary').onclick=()=>{libraryTrigger='openLibrary';showLibrary(true);};
$('closeLibrary').onclick=()=>showLibrary(false);
smallLayout.addEventListener('change',()=>showLibrary(libraryOpen,false));showLibrary(false,false);
const store=DINOpenLocalSave({key,storage:()=>window.localStorage,locks:navigator.locks,validProject:M.valid,
 empty:M.empty,migrate:M.migrateBars,archiveId:()=>Date.now()+'-'+M.id()});
let state=store.initial, selected='', slotTarget=null, move=false, zoom=44, installEvent;
let pendingSaves=0, lastSavedDraft=JSON.stringify(state), allowReload=false;
const project=()=>state.projects.find(p=>p.id===state.active)??state.projects[0];
function message(s){$('message').textContent=s;}
const storageLabels={
 ready:'Αποθήκευση στον browser', saved:'Αποθηκεύτηκε σε αυτόν τον browser', saving:'Αποθήκευση…',
 conflict:'Πρόχειρο μόνο σε αυτή την καρτέλα', recovery:'Προστασία παλιών δεδομένων',
 unsupported:'Μόνο εξαγωγή αρχείου σε αυτόν τον browser', error:'Η αποθήκευση δεν ολοκληρώθηκε'
};
function storageStatus(mode){
 const el=$('saveState');el.dataset.state=['saved','ready','saving'].includes(mode)?mode:'error';el.textContent=storageLabels[mode];
}
function showStorage(mode,repairFailed=false){
 storageStatus(mode);
 const notice=$('storageNotice'), orig=store.raw()!==null, recovery=store.status()==='recovery';
 const text={
  conflict:['Άλλη καρτέλα αποθήκευσε νεότερη έκδοση','Δεν αντικαταστάθηκαν τα αποθηκευμένα έργα. Εξήγαγε πρώτα το πρόχειρο αυτής της καρτέλας και μετά φόρτωσε τα αποθηκευμένα έργα.'],
  recovery:['Παλιά δεδομένα χρειάζονται ανάκτηση',(store.recovered?'Άνοιξαν '+store.recovered+' έγκυρα έργα. ':'Δεν βρέθηκε έγκυρο έργο. ')+(repairFailed?'Η ανάκτηση δεν αποθηκεύτηκε. ':'Η αυτόματη αποθήκευση σταμάτησε. ')+'Τα αρχικά δεδομένα παραμένουν στο πρόγραμμα περιήγησης.'],
  unsupported:['Η ασφαλής αυτόματη αποθήκευση δεν είναι διαθέσιμη','Εξήγαγε το πρόχειρο ως JSON. Άνοιξε τον πίνακα μέσω HTTPS σε ενημερωμένο πρόγραμμα περιήγησης για αυτόματη αποθήκευση.'],
  error:['Η αποθήκευση δεν ολοκληρώθηκε','Το πρόχειρο μένει μόνο σε αυτή την καρτέλα. Εξήγαγέ το πριν την κλείσεις.']
 }[mode];
 notice.hidden=!text;
 if(text){$('storageTitle').textContent=text[0];$('storageDetail').textContent=text[1];}
 $('backupRawFile').hidden=!orig;$('backupRaw').hidden=!orig;
 $('reloadSaved').hidden=mode!=='conflict';
 $('recoverSaved').hidden=mode!=='recovery'||!navigator.locks?.request;
 $('recoverSaved').disabled=pendingSaves>0;
}
async function save({repair=false}={}){
 const snapshot=JSON.stringify(state);
 pendingSaves++;
 if(repair)$('recoverSaved').disabled=true;
 else if(store.status()==='ready')storageStatus('saving');
 const result=await (repair?store.repair(snapshot):store.save(snapshot));
 pendingSaves--;
 if(result==='saved')lastSavedDraft=snapshot;
 if(result==='saved'&&pendingSaves)storageStatus('saving');
 else if(repair&&result==='error'&&store.status()==='recovery')showStorage('recovery',true);
 else showStorage(result);
 return result==='saved';
}
function change(fn,{quiet=false}={}){
 const p=project(), before=clone(p);fn(p);history.push(before);const done=save();render();
 if(!quiet)done.then(ok=>{if(ok&&JSON.stringify(state)===lastSavedDraft)message('Αποθηκεύτηκε σε αυτή τη συσκευή.');});
 return done;
}
window.addEventListener('beforeunload',event=>{
 if(allowReload||(!pendingSaves&&JSON.stringify(state)===lastSavedDraft))return;
 event.preventDefault();event.returnValue='';
});
function create(p){p=M.migrateBars(p);slotTarget=null;state.projects.push(p);state.active=p.id;history.reset();selected='';move=false;save();render();}
function option(label,value){const n=node('option',label);n.value=value;return n;}
function typeName(d){return DINBus.get(d.type)?.name??DINSimulation.types[d.type]?.name??[...AdditionalPhotoParts,...ExpandedParts,...Profiles].find(x=>x.code===d.type)?.name??M.catalog.find(x=>x[0]===d.type)?.[1]??d.type}
function selectFill(id,items,prev){const n=$(id);n.replaceChildren(...items.map(([a,b])=>option(a,b)));if(items.some(x=>x[1]===prev))n.value=prev;}
selectFill('width',M.railWidths.map(x=>[x,String(x)]));
selectFill('rows',Array.from({length:M.maxRows},(_,i)=>[i+1,String(i+1)]));
const devicePosition=d=>M.isOffRail(d)?'Εκτός ράγας · θέση '+(d.s+1):'Ράγα '+(d.r+1)+', θέση '+(d.s+1);
const slotLabel=({r,s})=>'Ράγα '+(r+1)+' · Θέση '+(s+1);
function renderSlotStatus(p){
 if(slotTarget&&(slotTarget.project!==p.id||slotTarget.r>=p.rows||slotTarget.s>=p.width))slotTarget=null;
 $('slotStatus').hidden=$('catalogTarget').hidden=!slotTarget;
 $('slotInfo').textContent=slotTarget?'Επιλεγμένη θέση: '+slotLabel(slotTarget):'';
 $('catalogTarget').textContent=slotTarget?'Τοποθέτηση: '+slotLabel(slotTarget):'';
}
function paintSlotButtons(){
 for(const n of $('rails').querySelectorAll('button[data-slot]')){
  const active=n.dataset.slot===(slotTarget?slotTarget.r+':'+slotTarget.s:'');
  n.setAttribute('aria-pressed',String(active));n.classList.toggle('slotPicked',active);
 }
}
$('clearSlot').onclick=()=>{slotTarget=null;renderSlotStatus(project());paintSlotButtons();$('openLibrary').focus();};
function addPart(type,label,w,where,note='',meta={}){
 const p=project();
 if(p.devices.length>=M.maxDevices){message('Μέγιστο: '+M.maxDevices+' εξαρτήματα ανά έργο.');return;}
 if(DINBus.get(type)){
  const s=M.barSlot(p),id=M.id();selected=id;move=false;
  change(p=>p.devices.push({id,type,label,w,note,r:-1,s,mount:'bar'}));
  message('Η μπάρα προστέθηκε στη ζώνη εκτός ράγας.');return id;
 }
 const target=where??slotTarget,place=DINEditor.placement(M,p,w,target);
 if(!place){
  const msg=target?slotLabel(target)+': δεν χωράει εκεί. Διάλεξε άλλη θέση ή μικρότερο εξάρτημα.':'Δεν υπάρχει αρκετός χώρος στη ράγα.';
  message(msg);if(slotTarget)$('catalogTarget').textContent=msg;return;
 }
 const id=M.id();selected=id;move=false;slotTarget=null;change(p=>p.devices.push({id,type,label,w,note,...place,...meta}));
 if(target)message('Τοποθετήθηκε: '+slotLabel(place)+'.');return id;
}
function relocate(id,r,s){const d=project().devices.find(d=>d.id===id);if(!d||M.isOffRail(d)||!M.fits(project(),r,s,d.w,id)){message('Η θέση δεν χωράει το εξάρτημα.');return;}move=false;change(p=>{d.r=r;d.s=s});}
function slotDrag(target,r,s){target.addEventListener('dragover',e=>e.preventDefault());target.addEventListener('drop',e=>{e.preventDefault();const dev=e.dataTransfer.getData('application/x-din-device'),c=e.dataTransfer.getData('application/x-din-part'),part=partByCode.get(c);if(dev)relocate(dev,r,s);else if(part)placeCatalogPart(part,{r,s});});}
const allParts=[...Object.entries(DINBus.bars).map(([code,x])=>({code,name:x.name,width:x.w,family:'terminal'})),...M.catalog.map(([code,name,width],i)=>({code,name,width,family:i<8||i===14?'protection':i===8?'terminal':i===9?'meter':'control'})),...Profiles,...AdditionalPhotoParts,...ExpandedParts,...Object.entries(DINSimulation.types).filter(([code])=>!DINBus.get(code)).map(([code,x])=>({code,name:x.name,width:x.w,family:'virtual'}))];
const modelParts=DINEnergy.catalog.map(PartsVisual.modelPart).filter(Boolean).sort((a,b)=>a.name.localeCompare(b.name,'el',{numeric:true}));
const partByCode=new Map([...allParts,...modelParts].map(p=>[p.code,p]));
Families.virtual='Προσομοίωση AC/DC';
const readyPhotos=DINPhotoCutouts.readyPhotoAssets(typeof PartPhotos==='undefined'?[]:PartPhotos),photos=DINPhotoPicker.photoIndex(readyPhotos);
const brands=[...new Set([...photos.brands.map(([b])=>b),...modelParts.map(p=>p.brand)])];
const displayBrand=(p=project())=>p.photoBrand??photos.best;
const photoOptions=()=>[['Χωρίς φωτογραφίες μάρκας',''],...brands.map(b=>{const n=photos.brands.find(([name])=>name===b)?.[1];return [b+(n?' · '+n+(n===1?' φωτογραφία':' φωτογραφίες'):''),b];})];
const modelByLabel=new Map(modelParts.map(p=>[p.name,p]));
function compatibleRefs(d,p){
 const family=DINPhotoPicker.familyCode(d.type,d.w),brand=p.brandUniform?displayBrand(p):d.photoBrand;
 return modelParts.filter(x=>(!brand||x.brand===brand)&&x.width===d.w&&DINPhotoPicker.familyCode(x.type,x.width)===family);
}
function displayReference(d){
 const ref=[d.catalogBrand,d.catalogModel].filter(Boolean).join(' ');
 return ref&&d.note&&d.note!==ref?ref+' · '+d.note:ref||d.note||'';
}
function choosePhoto(d,p=project()){
 const old=d.note&&modelByLabel.get(d.note),factoryBrand=d.catalogBrand??old?.brand,factoryModel=d.catalogModel??old?.model;
 const preferred=displayBrand(p);
 const brand=p.brandUniform?preferred:(d.photoBrand??factoryBrand??preferred);
 if(factoryBrand&&brand&&brand!==factoryBrand)return null;
 return photos.lookup({brand,code:DINPhotoPicker.familyCode(d.type,d.w),model:factoryModel,representative:!factoryModel,fallback:!p.brandUniform&&!factoryBrand&&d.photoBrand===undefined});
}
const photoLinks=new Set();
for(const p of readyPhotos){
 if(photoLinks.has(p.src))continue;photoLinks.add(p.src);
 const li=node('li'),source=node('a',p.brand+' · '+p.credit),license=node('a',p.license);
 source.href=p.source;license.href=p.licenseUrl;
 for(const a of [source,license]){a.target='_blank';a.rel='noopener noreferrer';}
 li.append(source,' · ',license,p.notes?' · '+p.notes:'');$('photoCredits').append(li);
}
if(!photoLinks.size)$('photoCredits').closest('details').hidden=true;
const faceCache=new Map();
function partFace(d,board=false,p=project()){
 const photo=choosePhoto(d,p);
 if(photo){
  const n=node('span',undefined,'partFace photoCutout'), img=node('img'),mask=DINPhotoCutouts.cutoutFor(photo.src);
  img.style.clipPath=mask.path;img.style.setProperty('--straighten',mask.rotate+'deg');
  img.alt='';img.src=photo.src;img.loading='lazy';img.decoding='async';n.title=(photo.exact?'Φωτογραφία μοντέλου':'Ενδεικτική φωτογραφία σειράς')+' · '+photo.brand;
  img.onerror=()=>n.replaceWith(partIllustration(d,board));n.append(img);return n;
 }
 return partIllustration(d,board);
}
function partIllustration(d,board=false){
 const spec=PartsVisual.faceSpec(d),k=JSON.stringify(spec), n=node('span',undefined,'partFace');
 if(!faceCache.has(k))faceCache.set(k,PartsVisual.faceMarkup(spec));
 n.innerHTML=faceCache.get(k);if(board)n.firstElementChild.setAttribute('preserveAspectRatio','none');return n;
}
function placeCatalogPart(part,where){
 const label=part.name.slice(0,80), note='';
 const id=addPart(part.type??part.code,label,part.width,where,note,part.brand?{catalogBrand:part.brand,catalogModel:part.model}:{});
 if(id&&part.brand&&!where)message('Το μοντέλο τοποθετήθηκε. Επιβεβαίωσε το πραγματικό πλάτος DIN.');
 return id;
}
let catalogMode='template',partLimit=32;
function fillCatalogFilters(){
 const models=catalogMode==='model';
 $('templateParts').setAttribute('aria-pressed',String(!models));$('modelParts').setAttribute('aria-pressed',String(models));
 $('brandFilter').hidden=!models;
 $('partSearch').placeholder=models?'π.χ. Hager ή A9F73106':'π.χ. RCBO, PLC ή μπάρα';
 const available=new Set((models?modelParts:allParts).map(x=>x.family));
 selectFill('partGroup',[['Όλες οι κατηγορίες',''],...Object.entries(Families).filter(([v])=>available.has(v)).map(([v,k])=>[k,v])],$('partGroup').value);
 const modelBrands=[...new Set(modelParts.map(p=>p.brand))].sort(),preferred=displayBrand();
 const limit=project().brandUniform&&preferred;
 $('partBrand').disabled=!!limit;
 selectFill('partBrand',[['Όλες οι μάρκες',''],...modelBrands.map(b=>[b,b])],limit||$('partBrand').value);
}
function catalogTile(part){
 const {code,name,width,brand,model,kind}=part,n=node('button',undefined,'part visualTile'),label=node('span',undefined,'visualTileLabel'), size=DINBus.get(code)?'εκτός ράγας':width+' θέσ.';
 n.type='button';n.setAttribute('aria-label',name+' · '+size);n.title=name;
 label.append(node('strong',brand?model:name),node('small',(brand?brand+' · ':'')+size));
 if(kind)label.append(node('small',kind));
 const d={type:part.type??code,w:width,catalogBrand:brand,catalogModel:model},p=choosePhoto(d);
 if(p)label.append(node('span',(p.exact?'Φωτογραφία':'Ενδεικτική φωτογραφία')+' · '+p.brand,'catalogPhotoBadge'));
 n.append(partFace(d),label);n.draggable=!DINBus.get(code);
 n.onclick=()=>{if(placeCatalogPart(part)&&smallLayout.matches){showLibrary(false,false);$('boardTitle').focus();}};
 n.ondragstart=e=>e.dataTransfer.setData('application/x-din-part',code);
 return n;
}
function renderCatalog(keep=false){
 const models=catalogMode==='model', items=models?modelParts:allParts;
 const matches=PartsVisual.filterParts(items,{query:$('partSearch').value,family:$('partGroup').value,brand:models?(project().brandUniform&&displayBrand()||$('partBrand').value):''});
 const found=$('photosOnly').checked?matches.filter(a=>choosePhoto({type:a.type??a.code,w:a.width,catalogBrand:a.brand,catalogModel:a.model})):matches;
 $('noParts').hidden=found.length!==0;
 $('partCount').textContent=found.length+' από '+items.length+(models?' μοντέλα ράγας':' πρότυπα')+(found.length>partLimit?' · '+partLimit+' εμφανίζονται':'');
 const visible=found.slice(0,partLimit), area=$('catalog');
 if(keep){
   const first=area.childElementCount;
   area.append(...visible.slice(first).map(catalogTile));
   area.children[first]?.focus({preventScroll:true});area.children[first]?.scrollIntoView({block:'nearest'});
 }else{area.replaceChildren(...visible.map(catalogTile));$('catalogScroll').scrollTop=0;}
 $('moreParts').hidden=found.length<=partLimit;
}
function resetResults(){partLimit=32;renderCatalog();}
function setCatalogMode(mode){catalogMode=mode;fillCatalogFilters();if(mode==='model'&&!$('partBrand').value&&displayBrand()&&Array.from($('partBrand').options).some(o=>o.value===displayBrand()))$('partBrand').value=displayBrand();resetResults();}
let photoSettingsKey='';
function refreshPhotoSettings(){
 const p=project(),brand=displayBrand(p),sig=JSON.stringify([p.id,brand,p.brandUniform]);
 if(sig===photoSettingsKey)return;photoSettingsKey=sig;
 selectFill('photoBrand',photoOptions(),brand);$('brandUniform').checked=!!p.brandUniform;$('brandUniform').disabled=!brand;
 if(catalogMode==='model'&&!p.brandUniform)$('partBrand').value='';
 setCatalogMode(catalogMode);
}
$('photoBrand').onchange=e=>change(p=>{p.photoBrand=e.target.value;if(!p.photoBrand)p.brandUniform=false;});
$('brandUniform').onchange=e=>change(p=>{p.brandUniform=e.target.checked;});
$('devicePhotoBrand').onchange=e=>change(p=>{
 const d=p.devices.find(d=>d.id===selected);if(!d)return;
 if(e.target.value==='default')delete d.photoBrand;else d.photoBrand=e.target.value;
});
$('templateParts').onclick=()=>setCatalogMode('template');$('modelParts').onclick=()=>setCatalogMode('model');
$('moreParts').onclick=()=>{partLimit+=32;renderCatalog(true);};
$('clearParts').onclick=()=>{$('partSearch').value='';$('partGroup').value='';$('partBrand').value='';$('photosOnly').checked=false;resetResults();$('partSearch').focus();};
$('partSearch').oninput=resetResults;$('photosOnly').onchange=resetResults;$('partGroup').onchange=resetResults;$('partBrand').onchange=resetResults;
$('partsLibrary').addEventListener('keydown',e=>{if(e.key==='Escape'&&smallLayout.matches){e.preventDefault();showLibrary(false);}});
$('deviceModel').onchange=e=>{
 const p=project(),d=p.devices.find(d=>d.id===selected);if(!d)return;
 const part=compatibleRefs(d,p).find(x=>x.code===e.target.value);
 change(()=>{
  const original=d.catalogBrand&&d.catalogModel?d.catalogBrand+' '+d.catalogModel:'';
  if(original&&d.note===original)d.note='';
  if(part){if(original&&d.label===original)d.label=part.name.slice(0,80);d.catalogBrand=part.brand;d.catalogModel=part.model;delete d.photoBrand;}
  else{if(original&&d.label===original)d.label=typeName(d);delete d.catalogBrand;delete d.catalogModel;}
 });
};
setCatalogMode('template');
let showWires=true;let wiring=false,wireStart=null;const simBlank=()=>({switches:{},limits:{},loads:{},caps:{},inds:{},coils:{},tripped:[]});const simKeys=['limits','loads','caps','inds','coils'];let simCtl=simBlank(),simActive=false,previousProject='',latestSim=null;
$('wires').onclick=()=>{showWires=!showWires;$('wires').setAttribute('aria-pressed',String(showWires));renderRails(project());};
$('tapWire').onclick=()=>{wiring=!wiring;wireStart=null;move=false;showWireNotice('wireNotice');render();};
for(const n of ['roleA','roleB'])selectFill(n,WireCheck.roles.map(x=>[x||'Άγνωστο',x]));
for(const [title,lines] of Guides){const d=node('details',undefined,'guide'),list=node('ol');for(const line of lines)list.append(node('li',line));d.append(node('summary',title),list);$('guideList').append(d);}
$('access').onclick=()=>$('accessDialog').showModal();
$('files').onclick=()=>$('projectFiles').showModal();
for(const id of ['sampleFile','backup','backupRawFile','restore','oneBackup','duplicateProject','deleteProject'])$(id).addEventListener('click',()=>$('projectFiles').close(),true);
function deviceButton(d){
 const n=node('button',undefined,'device visualDevice'+(d.id===selected?' selected':''));
 n.dataset.id=d.id;n.dataset.family=partByCode.get(d.type)?.family??'';
 n.setAttribute('aria-label',d.label+' · '+devicePosition(d));
 const ref=displayReference(d);n.title=d.label+(ref&&ref!==d.label?' · '+ref:'');
 const offRail=M.isOffRail(d),face=partFace(d,true);
 if(offRail){
  n.classList.add('mountedBar');
  const svg=face.querySelector('svg'),vb=svg?.getAttribute('viewBox')?.split(' ');
  if(vb)svg.setAttribute('viewBox','0 18 '+vb[2]+' 46');
  n.append(face);
 }else n.append(face,node('strong',d.label,'deviceCaption'));
 n.draggable=!offRail;
 n.ondragstart=e=>{if(n.draggable)e.dataTransfer.setData('application/x-din-device',d.id);};
 n.setAttribute('aria-haspopup','dialog');
 n.onclick=()=>{if(wiring)return;selected=d.id;move=false;render();$('deviceDialog').showModal();};return n;
}
$('openBars').onclick=()=>{
 libraryTrigger='openBars';
 setCatalogMode('template');$('photosOnly').checked=false;
 $('partGroup').value='terminal';$('partSearch').value='μπαρα';
 resetResults();showLibrary(true);
};
function renderRails(p){
 const rails=$('rails');rails.replaceChildren();
 const offRail=p.devices.filter(M.isOffRail).sort((a,b)=>a.s-b.s);
 if(offRail.length){
  const supports=node('div',undefined,'mountedBars');
  supports.setAttribute('role','group');supports.setAttribute('aria-label','Μπάρες εκτός ράγας');
  for(const d of offRail)supports.append(deviceButton(d));
  rails.append(supports);
 }
 for(let r=0;r<p.rows;r++){const rail=node('section',undefined,'rail'),grid=node('div',undefined,'railgrid');rail.append(node('strong','Ράγα '+(r+1)),grid);grid.style.gridTemplateColumns='repeat('+p.width+','+zoom+'px)';
 for(let s=0;s<p.width;s++){const n=node('button',String(s+1),'slot');n.style.gridColumn=s+1;n.style.gridRow='2';n.setAttribute('aria-label','Ράγα '+(r+1)+', θέση '+(s+1));n.dataset.slot=r+':'+s;n.onclick=()=>{
  if(move&&selected){relocate(selected,r,s);return;}
  slotTarget={r,s,project:p.id};renderSlotStatus(p);paintSlotButtons();
  message(M.fits(p,r,s,1)?'Επέλεξε «+ Εξάρτημα» για τη συγκεκριμένη θέση.':'Η θέση είναι κατειλημμένη. Διάλεξε άλλη θέση.');
 };
 slotDrag(n,r,s);grid.append(n);if(M.fits(p,r,s,1)){const t=node('div',undefined,'slot');t.style.gridColumn=s+1;t.style.gridRow='1';slotDrag(t,r,s);grid.append(t);}}
 for(const d of p.devices.filter(d=>!M.isOffRail(d)&&d.r===r)){const n=deviceButton(d);n.style.gridColumn=(d.s+1)+' / span '+d.w;grid.append(n);}
 rails.append(rail);} renderSlotStatus(p);paintSlotButtons();if(showWires&&p.links.length){const over=boardWires(p,rails);rails.append(over);}if(wiring)rails.append(terminalButtons(p,rails));
}
function materialRows(p){return M.materials(p).map(d=>{const tr=node('tr');for(const s of [d.n,typeName(d),d.mount==='bar'?'Εκτός ράγας':d.w,displayReference(d)||'—'])tr.append(node('td',s));return tr;});}
const svgNS='http://www.w3.org/2000/svg';
function sv(tag,attr,content){const a=document.createElementNS(svgNS,tag);for(const [k,v] of Object.entries(attr))a.setAttribute(k,v);if(content)a.textContent=content;return a}
const colorChoice=()=>{const v=$('color').value;return v==='auto'?{color:'gray',autoColor:true}:{color:v};};
const visualWire=(l,colors)=>({...l,color:colors.get(l)?.color??l.color});
function wireStroke(parent,d,l,extra={}){
 const shade=M.color[l.color],dash=l.color==='unassigned'?{'stroke-dasharray':'5 5'}:{};
 parent.append(sv('path',{d,fill:'none',stroke:'#60728e',opacity:.36,'stroke-width':5,'stroke-linejoin':'round',...dash,...extra}),
 sv('path',{d,fill:'none',stroke:shade,'stroke-width':3,'stroke-linejoin':'round','data-wire-color':l.color,...dash,...extra}));
 if(l.color==='earth')parent.append(sv('path',{d,fill:'none',stroke:'#f9d633','stroke-width':2,'stroke-dasharray':'7 7',...extra}));
}

function portSpec(d){
 const bar=DINBus.get(d.type);if(bar)return {ports:bar.ports,virtual:true};
 const virtual=DINSimulation.types[d.type];if(virtual)return {ports:virtual.ports,virtual:true};
 const part=partByCode.get(d.type);if(!part)return {};
 // Labels are authoritative for the drawing, not for the real product.
 const poleType=/^(MCB|RCD|MAIN|ISW|FUSE|RCBO)(?: |$)/.exec(d.type);
 const poles=Number(/\b([1-4])P\b/.exec(d.type)?.[1]??(['RCD','MAIN','RCBO'].includes(poleType?.[1])?2:1));
 const names=part.ports??(poleType?Array.from({length:poles*2},(_,i)=>'T'+(i+1)):null);
 return {ports:names,roles:Object.fromEntries((part.ports??[]).map(WireCheck.norm).filter(t=>['N','PE','L1','L2','L3'].includes(t)).map(t=>[t,t]))};
}
function ports(d,p){const spec=portSpec(d);if(spec.ports)return spec.ports;const names=new Set(['T1','T2']);for(const l of p.links){if(l.a===d.id&&l.portA)names.add(l.portA);if(l.b===d.id&&l.portB)names.add(l.portB);}return [...names].slice(0,24);}
function anchors(p,rails){
 const root=rails.getBoundingClientRect(), map=new Map(),elements=new Map(Array.from(rails.querySelectorAll('.device'),x=>[x.dataset.id,x]));
 for(const d of p.devices){const e=elements.get(d.id);if(!e)continue;const r=e.getBoundingClientRect(), names=ports(d,p);
  for(const [i,t] of names.entries()){
   const bar=DINBus.get(d.type);if(bar){
    const x=r.left-root.x+(i+1)*r.width/(names.length+1),y=r.top-root.y+r.height*(M.isOffRail(d)?0.5:41/86);
    map.set(JSON.stringify([d.id,WireCheck.norm(t)]),{x,y,id:d.id,t,d,top:false});continue;
   }
   const top=i%2===0,column=Math.floor(i/2),n=Math.ceil((names.length-(top?0:1))/2), x=r.left-root.x+(column+1)*r.width/(n+1),y=(top?r.top+13:r.bottom-14)-root.y;
   map.set(JSON.stringify([d.id,WireCheck.norm(t)]),{x,y,id:d.id,t,d,top});
  }
  map.set(JSON.stringify([d.id,'']),{x:r.x-root.x+r.width/2,y:r.bottom-root.y-2,id:d.id,t:'',top:false});
 }return {root,map};
}
const physicalPair=(a,pa,b,pb)=>JSON.stringify([JSON.stringify([a,WireCheck.norm(pa)]),JSON.stringify([b,WireCheck.norm(pb)])].sort());
function duplicateWire(w,l){return w.color===l.color&&!!w.autoColor===!!l.autoColor&&w.label===l.label&&physicalPair(w.a,w.portA,w.b,w.portB)===physicalPair(l.a,l.portA,l.b,l.portB);}
function showWireNotice(id,text='',level='info'){
 const n=$(id);n.hidden=!text;n.dataset.level=level;n.textContent=text;
}
const isModelOnly=(p,l)=>[l.a,l.b].every(id=>portSpec(p.devices.find(d=>d.id===id)).virtual);
function reportSavedWire(id,p,l,saved){
 if(!saved){showWireNotice(id,'Η σύνδεση έμεινε στο πρόχειρο. Κλείσε το παράθυρο για τις επιλογές αποθήκευσης και εξαγωγής.','error');return;}
 const virtual=isModelOnly(p,l);showWireNotice(id,virtual?'Η σύνδεση αποθηκεύτηκε.':'Αποθηκεύτηκε στο σχέδιο. Σήμανση κατασκευαστή: μη επαληθευμένη.',virtual?'info':'review');
}
async function clickTerminal(id,t){
 const p=project(),d=p.devices.find(d=>d.id===id);if(!d)return;
 if(!wireStart){wireStart={id,t};showWireNotice('wireNotice','Επιλέχθηκε '+d.label+' / '+t+'. Πάτησε τον δεύτερο ακροδέκτη.');renderRails(p);return;}
 const a=wireStart;wireStart=null;
 if(a.id===id&&WireCheck.norm(a.t)===WireCheck.norm(t)){renderRails(p);showWireNotice('wireNotice','Ακυρώθηκε η επιλογή ακροδέκτη.');return;}
 const l={id:M.id(),a:a.id,b:id,portA:a.t,portB:t,roleA:'',roleB:'',color:'gray',autoColor:true,label:''};
 const denied=WireCheck.validateLink(p.devices,p.links,l,portSpec);
 if(denied){renderRails(p);showWireNotice('wireNotice','Δεν προστέθηκε. '+denied.text,'error');return;}
 if(p.links.some(w=>duplicateWire(w,l))){renderRails(p);showWireNotice('wireNotice','Αυτό το καλώδιο υπάρχει ήδη.','review');return;}
 if(!M.valid({...p,links:[...p.links,l]})){renderRails(p);showWireNotice('wireNotice','Η σύνδεση δεν χωράει στο τρέχον έργο.','error');return;}
 const saved=await change(p=>p.links.push(l),{quiet:true});if(project().id===p.id)reportSavedWire('wireNotice',p,l,saved);
}
function terminalButtons(p,rails){
 const {map}=anchors(p,rails), overlay=node('div',undefined,'terminalLayer');
 for(const {x,y,id,t,d} of map.values()){if(!t)continue;if((partByCode.get(d.type)?.ports?.length??0)>8)continue;const n=node('button',t,'terminalButton');n.style.left=x+'px';n.style.top=y+'px';n.dataset.port=t;if(DINBus.get(d.type))n.classList.add('busTerminal');n.setAttribute('aria-label',d.label+' / '+t);n.setAttribute('aria-pressed',String(wireStart?.id===id&&wireStart.t===t));n.onclick=()=>clickTerminal(id,t);overlay.append(n);}
 return overlay;
}
function boardWires(p,rails){
 const {root,map}=anchors(p,rails),width=Math.ceil(root.width),height=Math.ceil(root.height), layer=sv('svg',{width,height,viewBox:'0 0 '+width+' '+height,class:'wireOverlay','aria-hidden':'true'});
 const colors=WireCheck.check(p.devices,p.links,portSpec).colors;
 const at=(d,t)=>map.get(JSON.stringify([d,WireCheck.norm(t)]))??map.get(JSON.stringify([d,'']));
 p.links.forEach((l,i)=>{const a=at(l.a,l.portA),b=at(l.b,l.portB);if(!a||!b)return;const lane=Math.min(height-8,Math.max(a.y,b.y)+7+(i%5)*3);
  const same=l.a===l.b||Math.abs(a.x-b.x)<2, offset=13+(i%4)*4, right=Math.max(a.x,b.x)+offset,jog=right<width-3?right:Math.max(3,Math.min(a.x,b.x)-offset);
  const path=same?'M'+a.x+' '+a.y+' H'+jog+' V'+(Math.abs(a.y-b.y)<2?lane:b.y)+(Math.abs(a.y-b.y)<2?' H'+b.x+' V'+b.y:' H'+b.x):'M'+a.x+' '+a.y+' V'+lane+' H'+b.x+' V'+b.y;
  wireStroke(layer,path,visualWire(l,colors),same?{'data-jumper':'true'}:{});
 });
 return layer;
}
function diagram(p){
 const layout=DINEditor.layoutSchematic(p.devices,p.links),cw=200,rh=93,nw=132,nh=36,w=Math.max(280,layout.depth*cw+40),h=Math.max(85,layout.rows*rh+40);
 const svg=sv('svg',{viewBox:'0 0 '+w+' '+h,width:w,height:h,role:'img','aria-label':'Αυτόματο σχηματικό συνδέσεων',class:'diagram'});
 svg.append(sv('title',{},p.name||'Πίνακας DIN'),sv('rect',{x:0,y:0,width:w,height:h,fill:'#fff'}));
 if(!layout.ordered.length){svg.append(sv('text',{x:14,y:30},'Δεν υπάρχουν εξαρτήματα.'));return svg;}
 const ctx=new Map(layout.ordered.map(d=>{const x=layout.pos.get(d.id);return [d.id,{x:20+x.depth*cw,y:18+x.row*rh,d}];}));
 const color={power:'#036c79',protection:'#4359a6',control:'#274779',terminal:'#60728e'};
 const offsets=new Map(),colors=WireCheck.check(p.devices,p.links,portSpec).colors;
 function anchor(id,t,which){const n=ctx.get(id),key=JSON.stringify([id,which,WireCheck.norm(t)]);if(!offsets.has(key)){const used=[...offsets.keys()].filter(k=>k.startsWith(JSON.stringify([id,which]).slice(0,-1)+',')).length;offsets.set(key,Math.min(used,3)*5);}return {x:n.x+(which==='out'?nw:0),y:n.y+10+offsets.get(key)};}
 layout.edges.forEach((l,i)=>{const a=ctx.get(l.a),b=ctx.get(l.b);if(l.a===l.b){const x=a.x+31,y=a.y+nh,lane=y+17+((i%3)*5);wireStroke(svg,'M'+x+' '+y+' V'+lane+' H'+(x+45)+' V'+y,visualWire(l,colors),{'data-jumper':'true'});return;}
  const forward=a.x<=b.x, u=anchor(l.a,l.portA,forward?'out':'in'),v=anchor(l.b,l.portB,forward?'in':'out');
  const mid=a.x===b.x?Math.max(a.x,b.x)+nw+17+(i%6)*4:(u.x+v.x)/2+(i%7-3)*3;
  const d=a.x===b.x?'M'+(a.x+nw)+' '+u.y+' H'+mid+' V'+v.y+' H'+(b.x+nw):'M'+u.x+' '+u.y+' H'+mid+' V'+v.y+' H'+v.x;
  wireStroke(svg,d,visualWire(l,colors));
 });
 for(const {x,y,d} of ctx.values()){
  const family=DINSimulation.types[d.type]&&d.type.match(/^SIM (SRC|AC|3PH)$/)?'power':allParts.find(p=>p.code===d.type)?.family;
  const c=color[family]??'#274779',g=sv('g',{'data-device':d.id});g.append(sv('title',{},d.label+' · '+typeName(d)),sv('rect',{x,y,width:nw,height:nh,rx:5,fill:'#fff',stroke:c,'stroke-width':1.4}),sv('rect',{x:x+2,y:y+3,width:4,height:nh-6,rx:2,fill:c}),sv('text',{x:x+10,y:y+14,fill:'#102540','font-size':11,'font-weight':700,'font-family':'sans-serif'},d.label.slice(0,21)),sv('text',{x:x+10,y:y+28,fill:c,'font-size':9,'font-family':'sans-serif'},d.type.slice(0,22)));svg.append(g);
 }
 return svg;
}
function linkText(p,l,colors){const a=p.devices.find(d=>d.id===l.a),b=p.devices.find(d=>d.id===l.b),end=(d,port,role)=>d.label+(port?' / '+port:'')+(role?' ['+role+']':'');return end(a,l.portA,l.roleA)+' ↔ '+end(b,l.portB,l.roleB)+(l.label?' · '+l.label:'')+(l.autoColor?' · '+(colors?.get(l)?.conflict?'σύγκρουση ρόλων':colors?.get(l)?.role??'άγνωστος ρόλος'):'');}
function renderWireCheck(){const p=project(),res=WireCheck.check(p.devices,p.links,portSpec),div=$('checkResult');const faults=res.findings.filter(f=>f.level==='error').length;const summary=!res.linkCount?'Δεν υπάρχουν αγωγοί προς έλεγχο.':faults?faults+' σφάλματα στο σχέδιο.':res.findings.length?'Δεν βρέθηκε σύγκρουση στους γνωστούς ρόλους. Υπάρχουν ανεπιβεβαίωτα σημεία.':'Δεν εντοπίστηκαν συγκρούσεις στο καταχωρισμένο μοντέλο.';
 div.replaceChildren(node('h3',summary));if(res.findings.length){const list=node('ul');for(const f of res.findings){const li=node('li',f.text);li.dataset.level=f.level;list.append(li);}div.append(list);}}
$('checkWires').onclick=$('quickCheckWires').onclick=()=>{renderWireCheck();$('wireCheckDialog').showModal();};
$('openBoardSettings').onclick=()=>$('boardDialog').showModal();
$('openWireFromTab').onclick=$('openWireDialog').onclick=()=>{resetWireForm();$('wireDialog').showModal();};
$('deviceDialog').addEventListener('close',()=>{if(move){$('viewport').focus({preventScroll:true});return;}
 if(!document.activeElement?.closest?.('dialog'))([...$('rails').querySelectorAll('.device')].find(n=>n.dataset.id===selected)??$('boardTitle')).focus({preventScroll:true});});
function refreshPaths(p){
 const map=new Map(p.devices.flatMap(d=>ports(d,p).map(t=>[JSON.stringify([d.id,WireCheck.norm(t)]),d.label+' / '+t])));
 for(const l of p.links)for(const [id,port] of [[l.a,l.portA],[l.b,l.portB]]){const t=WireCheck.norm(port);if(t){const d=p.devices.find(d=>d.id===id);map.set(JSON.stringify([id,t]),d.label+' / '+t);}}
 const values=[...map].map(([id,label])=>[label,id]);
 for(const f of ['pathA','pathB'])selectFill(f,[['Διάλεξε ακροδέκτη',''],...values],$(f).value);
 $('pathCheck').disabled=values.length<2;$('pathResult').textContent='';
}
$('pathCheck').onclick=()=>{const p=project(),r=WireCheck.path(p.devices,p.links,$('pathA').value,$('pathB').value);$('pathResult').textContent=r===null?'Επίλεξε δύο διαφορετικούς καταχωρισμένους ακροδέκτες.':r?'Υπάρχει διαδρομή μέσω αγωγών ή κοινής μπάρας.':'Δεν υπάρχει καταχωρισμένη διαδρομή. Αν την περίμενες, έλεγξε τις συνδέσεις ή τη σήμανση.';};
$('pathA').onchange=$('pathB').onchange=()=>{$('pathResult').textContent='';};
function renderEndpointPickers(p){
 const choices=p.devices.flatMap(d=>ports(d,p).map(t=>[d.label+' · '+devicePosition(d)+' / '+t,JSON.stringify([d.id,t])]));
 for(const f of ['tapFrom','tapTo'])selectFill(f,[['Διάλεξε ακροδέκτη',''],...choices],$(f).value);
 $('terminalPicker').hidden=!wiring;$('wirePick').disabled=choices.length<2;
 for(const [sel,list] of [['from','knownPortsA'],['to','knownPortsB']]){
  const update=()=>{const d=p.devices.find(x=>x.id===$(sel).value);$(list).replaceChildren(...(d?ports(d,p).map(t=>option(t,t)):[]));};
  $(sel).onchange=update;update();
 }
}
$('wirePick').onclick=()=>{
 const a=$('tapFrom').value,b=$('tapTo').value;
 if(!a||!b||a===b){showWireNotice('wireNotice','Διάλεξε δύο διαφορετικούς ακροδέκτες.','error');return;}
 wireStart=null;clickTerminal(...JSON.parse(a));clickTerminal(...JSON.parse(b));
};
function render(){
 const p=project(), d=p.devices.find(d=>d.id===selected);if(previousProject!==p.id){previousProject=p.id;if($('wireDialog').open)$('wireDialog').close();showWireNotice('wireNotice');resetWireForm();simActive=false;simCtl=simBlank();for(const k of simKeys)simCtl[k]={...p.simSettings?.[k]};$('simVolts').value=p.simSettings?.volts??12;$('simHz').value=p.simSettings?.hz??50;$('simHours').value=p.simSettings?.hours??4;wireStart=null;wiring=false;} $('tapWire').setAttribute('aria-pressed',String(wiring)); selectFill('projects',state.projects.map(p=>[p.name||'Χωρίς όνομα',p.id]),p.id);
 $('name').value=p.name;$('width').value=p.width;$('rows').value=p.rows;$('projectNotes').value=p.notes;$('undo').disabled=!history.canUndo;$('redo').disabled=!history.canRedo;
 $('summary').textContent=p.devices.length+' εξαρτήματα · '+(p.width*p.rows-p.devices.reduce((s,d)=>s+(M.isOffRail(d)?0:d.w),0))+' ελεύθερες θέσεις · '+p.links.length+' συνδέσεις';
 $('emptyBoard').hidden=p.devices.length>0||p.links.length>0;
 refreshPhotoSettings();
 $('deviceEditor').hidden=!d;$('hint').textContent=wiring?'Πάτησε δύο ακροδέκτες ή χρησιμοποίησε τα πεδία επιλογής, ειδικά για εξαρτήματα με πολλές επαφές.':move?'Διάλεξε τη νέα θέση έναρξης.':'Πάτησε αριθμό θέσης και μετά «+ Εξάρτημα». Πάτησε υπάρχον εξάρτημα για επεξεργασία.';
 if(d){$('deviceLabel').value=d.label;
  const isLocked=!!(p.brandUniform||d.catalogBrand||(d.note&&modelByLabel.has(d.note)));
  $('devicePhotoBrandLabel').hidden=isLocked||!!DINBus.get(d.type);
  const refs=compatibleRefs(d,p),current=refs.find(x=>x.brand===d.catalogBrand&&x.model===d.catalogModel);
  const lockedReference=!!(d.catalogBrand&&p.brandUniform&&d.catalogBrand!==displayBrand(p));
  $('deviceModelLabel').hidden=(!refs.length&&!d.catalogBrand)||lockedReference;
  selectFill('deviceModel',[['Χωρίς νέα αναφορά',''],...refs.map(x=>[x.name,x.code])],current?.code??'');
  selectFill('devicePhotoBrand',[['Προεπιλογή πίνακα','default'],...photoOptions()],d.photoBrand??'default');$('deviceNote').value=d.note;$('deviceWidth').value=d.w;$('deviceWidth').closest('label').hidden=M.isOffRail(d);$('move').hidden=M.isOffRail(d);$('move').textContent=move?'Ακύρωση μετακίνησης':'Μετακίνηση';}
 renderRails(p);refreshPaths(p);renderSimControls(p);displaySimulation();
 const opts=p.devices.map(d=>[d.label+' · '+devicePosition(d),d.id]);const prevTo=$('to').value;selectFill('from',opts,$('from').value);selectFill('to',opts,prevTo||opts[1]?.[1]);$('saveWire').disabled=!p.devices.length;renderEndpointPickers(p);
 $('linkCount').textContent=p.links.length+' συνδέσεις';
 const colors=WireCheck.check(p.devices,p.links,portSpec).colors;
 const list=$('linkList');list.replaceChildren();if(!p.links.length)list.append(node('li','Δεν έχεις προσθέσει συνδέσεις.'));
 for(const l of p.links){const a=p.devices.find(d=>d.id===l.a), b=p.devices.find(d=>d.id===l.b), n=node('li'), sw=node('span',undefined,'swatch');const resolved=colors.get(l)?.color??l.color;sw.dataset.color=resolved;sw.style.setProperty('--swatch',M.color[resolved]);const del=node('button','Αφαίρεση'), edit=node('button','Επεξεργασία');edit.onclick=()=>beginWireEdit(l);del.onclick=()=>change(p=>{p.links=p.links.filter(x=>x.id!==l.id)});n.append(sw,document.createTextNode(linkText(p,l,colors)),edit,del);list.append(n);}
 $('graph').replaceChildren(diagram(p));$('exportDiagram').disabled=!p.devices.length;$('items').replaceChildren(...materialRows(p));
 $('logoPreview').hidden=!p.logo;$('clearLogo').hidden=!p.logo;if(p.logo)$('logoPreview').src=p.logo;else $('logoPreview').removeAttribute('src');
 energyUI.render();
}
$('new').onclick=()=>create(M.empty());$('projects').onchange=e=>{state.active=e.target.value;selected='';move=false;history.reset();save();render();};
$('deleteProject').onclick=()=>{if(!confirm('Διαγραφή του έργου «'+project().name+'»;'))return;state.projects=state.projects.filter(p=>p.id!==project().id);if(!state.projects.length)state.projects.push(M.empty());state.active=state.projects[0].id;history.reset();selected='';move=false;save();render();};
$('demo').onclick=()=>{const p=M.empty('Δείγμα διάταξης');p.notes='Δοκιμαστική διάταξη για εξοικείωση. Δεν αποτελεί οδηγία καλωδίωσης.';p.devices=[{id:M.id(),type:'MAIN',label:'Q0',r:0,s:0,w:2,note:''},{id:M.id(),type:'RCD',label:'F1',r:0,s:3,w:2,note:''},{id:M.id(),type:'MCB',label:'F2',r:0,s:7,w:1,note:''},{id:M.id(),type:'TB',label:'X1',r:1,s:0,w:1,note:''}];create(p);$('boardTitle').focus();message('Το δείγμα άνοιξε ως νέο έργο.');};
$('industrialDemo').onclick=()=>{$('boardDialog').close();
 const p={...M.empty('Βιομηχανικό δείγμα'),rows:6,width:48,notes:'Δείγμα διάταξης, χωρίς καλωδίωση. Δεν αποτελεί οδηγία εγκατάστασης.'};
 const place=(type,r,s)=>{const a=partByCode.get(type);p.devices.push({id:M.id(),type,label:a.name,note:'',w:a.width,r,s});};
 place('MCB 3P',0,0);place('ACDC DIN 24V',0,4);place('SMART-REL 4CH',0,8);place('VFD 3IN3OUT',0,13);place('SAFETY-REL 2CH',0,20);place('IND-IO 4DI',1,0);place('ETH-SW 5PORT',1,4);
 for(const [s,[type,bar]] of Object.entries(DINBus.bars).entries())p.devices.push({id:M.id(),type,label:bar.name,note:'',w:bar.w,r:-1,s,mount:'bar'});
 if(M.valid(p)){create(p);$('boardTitle').focus();message('Το βιομηχανικό δείγμα άνοιξε ως νέο έργο.');}
};
$('sampleFile').onclick=()=>$('demo').click();
$('custom').onclick=()=>{const t=prompt('Όνομα προσαρμοσμένου εξαρτήματος (έως 40 χαρακτήρες)');if(!t?.trim())return;const w=Number(prompt('Πόσες θέσεις DIN καταλαμβάνει;', '1'));if(!Number.isInteger(w)||w<1){message('Χρειάζεται θετικός ακέραιος αριθμός θέσεων.');return;}const name=t.trim().slice(0,40);if(addPart(DINBus.get(name)?'CUSTOM':name,name,w)&&smallLayout.matches){showLibrary(false,false);$('boardTitle').focus();}};
function applyHistory(dir){const current=project(),p=history[dir](current);if(!p)return;if(current.energy)p.energy=current.energy;wireStart=null;move=false;
 state.projects[state.projects.findIndex(x=>x.id===p.id)]=p;previousProject='';save();render();message(dir==='undo'?'Η αλλαγή αναιρέθηκε.':'Η αλλαγή επανήλθε.');
}
$('undo').onclick=()=>applyHistory('undo');$('redo').onclick=()=>applyHistory('redo');
document.addEventListener('keydown',e=>{if(!(e.ctrlKey||e.metaKey)||e.altKey||e.defaultPrevented||e.target.closest?.('input, textarea, select, [contenteditable], dialog'))return;const k=e.key.toLowerCase();if(k!=='z'&&k!=='y')return;const redo=k==='y'||e.shiftKey;if(redo?!history.canRedo:!history.canUndo)return;e.preventDefault();applyHistory(redo?'redo':'undo');});
$('duplicateProject').onclick=()=>{const p=M.copyWithNewId(clone(project()));p.name=p.name.slice(0,87)+' (αντίγραφο)';create(p);message('Δημιουργήθηκε ανεξάρτητο αντίγραφο του έργου.');};
$('plus').onclick=()=>{zoom=Math.min(80,zoom+8);renderRails(project());displaySimulation()};$('minus').onclick=()=>{zoom=Math.max(30,zoom-8);renderRails(project());displaySimulation()};
$('name').onchange=e=>change(p=>{p.name=e.target.value});$('projectNotes').onchange=e=>change(p=>{p.notes=e.target.value});
$('cabinetPreset').onchange=e=>{
 if(!e.target.value)return;const [width,rows]=e.target.value.split(':').map(Number);e.target.value='';const p=project();
 if(!M.valid({...p,width,rows})){message('Η διάταξη είναι μικρότερη από τις θέσεις που χρησιμοποιείς. Δεν άλλαξε τίποτα.');return;}
 change(p=>{p.width=width;p.rows=rows;});
};
for(const f of ['width','rows'])$(f).onchange=e=>{const p=project(),n=Number(e.target.value);if(!M.valid({...p,[f]:n})){e.target.value=p[f];message('Μετακίνησε πρώτα τα εξαρτήματα που δεν χωρούν.');return;}change(p=>{p[f]=n});};
$('deviceLabel').onchange=e=>change(p=>{const d=p.devices.find(d=>d.id===selected);if(d)d.label=e.target.value;});
$('deviceNote').onchange=e=>change(p=>{const d=p.devices.find(d=>d.id===selected);if(d)d.note=e.target.value;});
$('deviceWidth').onchange=e=>{const d=project().devices.find(d=>d.id===selected),w=Number(e.target.value);if(d&&DINBus.get(d.type)&&w<3){e.target.value=d.w;message('Η μπάρα χρειάζεται τουλάχιστον 3 θέσεις στο σχέδιο.');return;}if(!d||!M.fits(project(),d.r,d.s,w,d.id)){if(d)e.target.value=d.w;message('Το νέο πλάτος δεν χωράει.');return;}change(()=>{d.w=w});};
$('move').onclick=()=>{move=true;$('deviceDialog').close();render();};$('remove').onclick=()=>{if(project().links.some(l=>l.a===selected||l.b===selected)&&!confirm('Θα αφαιρεθούν και οι συνδέσεις του εξαρτήματος. Συνέχεια;'))return;const id=selected;selected='';move=false;$('deviceDialog').close();change(p=>{p.devices=p.devices.filter(d=>d.id!==id);if(p.simSettings){for(const k of simKeys)if(p.simSettings[k])delete p.simSettings[k][id];}for(const k of simKeys)delete simCtl[k][id];p.links=p.links.filter(l=>l.a!==id&&l.b!==id);});};
let wireEdit=null;
function resetWireForm(){
 wireEdit=null;$('saveWire').textContent='Προσθήκη';$('cancelWireEdit').hidden=true;
 for(const f of ['wireLabel','portA','portB','roleA','roleB'])$(f).value='';
 $('color').value='auto';showWireNotice('wireFeedback');
}
$('cancelWireEdit').onclick=()=>{resetWireForm();$('from').focus({preventScroll:true});};
function beginWireEdit(l){wireEdit={project:project().id,id:l.id};for(const [f,v] of Object.entries({from:l.a,to:l.b,color:l.autoColor?'auto':l.color,wireLabel:l.label,portA:l.portA,portB:l.portB,roleA:l.roleA,roleB:l.roleB}))$(f).value=v??'';renderEndpointPickers(project());$('saveWire').textContent='Αποθήκευση σύνδεσης';$('cancelWireEdit').hidden=false;showWireNotice('wireFeedback','Επεξεργασία υπάρχοντος καλωδίου.');$('from').focus();}
$('simDcLoad').onclick=()=>{
 const p=M.empty('Εικονικό DC · 24 V με φορτίο'),v=M.id(),d=M.id();
 p.devices=[{id:v,type:'SIM SRC',label:'V1',note:'',r:0,s:0,w:2},{id:d,type:'SIM LOAD',label:'R1',note:'',r:0,s:4,w:2}];
 p.links=[{id:M.id(),a:v,b:d,portA:'+',portB:'A',label:'',color:'red'},{id:M.id(),a:d,b:v,portA:'B',portB:'−',label:'',color:'black'}];
 p.simSettings={volts:24,loads:{[d]:12},limits:{},hours:4};create(p);message('Πάτησε Εκτέλεση για 48 W και 192 Wh/ημέρα.');
};
function simDemo(over){
 const p=M.empty(over?'Εικονικό DC · υπερένταση':'Εικονικό DC · ρελέ'),refs={};p.notes='Εκπαιδευτικό εικονικό κύκλωμα DC. Δεν είναι οδηγία εγκατάστασης.';
 const add=(name,type,r,s)=>{const d={id:M.id(),type,label:name,note:'',w:DINSimulation.types[type].w,r,s};refs[name]=d;p.devices.push(d)};
 const wire=(a,pa,b,pb,color)=>p.links.push({id:M.id(),a:refs[a].id,b:refs[b].id,portA:pa,portB:pb,label:'',color,roleA:'',roleB:''});
 add('V1','SIM SRC',0,0);add('Q1','SIM BR',0,3);
 wire('V1','+','Q1','A','red');
 if(over){add('R1','SIM LOAD',0,6);wire('Q1','B','R1','A','red');wire('R1','B','V1','−','black');}
 else {add('S1','SIM SW',0,6);add('K1','SIM REL',1,0);add('H1','SIM LAMP',1,5);
 wire('Q1','B','S1','A','red');wire('S1','B','K1','A1','red');wire('K1','A2','V1','−','black');wire('Q1','B','K1','COM','red');wire('K1','NO','H1','A','red');wire('H1','B','V1','−','black');}
 p.simSettings={volts:12,loads:over?{[refs.R1.id]:20}:{},limits:{}};create(p);message('Πάτησε Εκτέλεση. '+(over?'Η τιμή στο δοκιμαστικό φορτίο ενεργοποιεί την εικονική προστασία.':'Άνοιξε ή κλείσε τον S1 και παρατήρησε K1 και H1.'));
}
$('simDemo').onclick=()=>simDemo(false);$('simTripDemo').onclick=()=>simDemo(true);
const simLabels={source:'Πηγή',closed:'Κλειστό',open:'Ανοιχτό',tripped:'Έπεσε',engaged:'Ενεργό πηνίο / κλειστή NO',released:'Ανενεργό πηνίο / ανοιχτή NO',lit:'Αναμμένη',unlit:'Σβηστή',load:'Φορτίο'};
function powerKind(p){return p.devices.some(d=>d.type==='SIM 3PH')?'ac3':p.devices.some(d=>d.type==='SIM AC')?'ac1':'dc';}
function acDemo(three,variant=''){
 const p=M.empty(variant==='uneven'?'Εικονικό AC · άνισο φορτίο 3φ':variant==='reactive'?'Εικονικό AC · πυκνωτής 230 V':three?'Εικονικό AC · 400 V τριφασικό':'Εικονικό AC · 230 V μονοφασικό');p.notes='Εικονικό εκπαιδευτικό κύκλωμα. Δεν αποτελεί οδηγία εγκατάστασης.';
 const add=(name,type,r,s)=>{const d={id:M.id(),type,label:name,note:'',w:DINSimulation.types[type].w,r,s};p.devices.push(d);return d;};
 const wire=(a,pa,b,pb,color)=>p.links.push({id:M.id(),a:a.id,b:b.id,portA:pa,portB:pb,label:'',color,roleA:'',roleB:''});
 if(variant==='reactive'){
  const src=add('V1','SIM AC',0,0),cap=add('C1','SIM CAP',0,4);
  wire(src,'L',cap,'A','brown');wire(cap,'B',src,'N','blue');
  p.simSettings={volts:230,hz:50,loads:{},limits:{},caps:{[cap.id]:10}};create(p);return;
 }
 const src=add('V1',three?'SIM 3PH':'SIM AC',0,0),q=add('Q1',three?'SIM 3BR':'SIM BR',0,5),loads={};
 for(let i=1;i<=(three?3:1);i++){const d=add('R'+i,'SIM LOAD',1,(i-1)*3), c=['brown','black','gray'][i-1];loads[d.id]=variant==='uneven'?[1000,2500,10000][i-1]:1000;
  wire(src,three?'L'+i:'L',q,three?'L'+i:'A',c);wire(q,three?'T'+i:'B',d,'A',c);wire(d,'B',src,'N','blue');
 }
 p.simSettings={volts:three?400:230,hz:50,loads,limits:{[q.id]:1}};create(p);message('Πάτησε Εκτέλεση. Οι ενδείξεις AC είναι RMS.');}
$('simSingle').onclick=()=>acDemo(false);$('simThree').onclick=()=>acDemo(true);$('simUnbalanced').onclick=()=>acDemo(true,'uneven');$('simReactive').onclick=()=>acDemo(false,'reactive');
function renderSimControls(p){
 const wrap=$('simControls'),mode=powerKind(p);wrap.replaceChildren();
 $('simVoltageLabel').textContent=mode==='ac3'?'Φάση–φάση (V RMS)':mode==='ac1'?'Φάση–ουδέτερος (V RMS)':'Εικονική πηγή (V DC)';
 $('simVolts').min=mode==='dc'?0:1;$('simHzLabel').hidden=mode==='dc';
 const pars={
  'SIM BR':['limits','Εικονικό όριο (A)',.01,100,.2],
  'SIM 3BR':['limits','Όριο ανά πόλο (A RMS)',.01,100,.2],
  'SIM LOAD':['loads','Αντίσταση (Ω)',1,1000000,100],
  'SIM CAP':['caps','Χωρητικότητα (μF)',.01,10000,10],
  'SIM IND':['inds','Αυτεπαγωγή (mH)',.01,100000,100],
  'SIM REL':['coils','Ονομαστική τάση εικονικού πηνίου '+(mode==='dc'?'(V DC)':'(V RMS)'),1,600,12]
 };
 for(const d of p.devices.filter(d=>d.type==='SIM SW'||Object.hasOwn(pars,d.type))){const box=node('div',undefined,'simControl');box.append(node('strong',d.label));
 if(d.type==='SIM SW'){const b=node('button',simCtl.switches[d.id]?'Άνοιγμα S':'Κλείσιμο S');b.setAttribute('aria-label',d.label+' · '+b.textContent);b.onclick=()=>{simCtl.switches[d.id]=!simCtl.switches[d.id];renderSimControls(p);displaySimulation();};box.append(b);}
 else {const [k,label,min,max,base]=pars[d.type],values=simCtl[k],l=node('label',label),n=node('input');n.type='number';n.min=min;n.max=max;n.step='any';n.value=values[d.id]??base;n.onchange=()=>{if(!n.checkValidity()||n.value===''){n.value=values[d.id]??base;return;}values[d.id]=Number(n.value);saveSimSettings(p);displaySimulation();};l.append(n);box.append(l);}
 wrap.append(box);
 }
 const all=p.devices.flatMap(d=>Object.hasOwn(DINSimulation.types,d.type)?DINSimulation.types[d.type].ports.map(t=>[d.label+' / '+t,JSON.stringify([d.id,t])]):[]);
 for(const k of ['simProbeA','simProbeB'])selectFill(k,[['Διάλεξε ακροδέκτη',''],...all],$(k).value);
}
function displaySimulation(){
 const p=project(),box=$('simResult'),kind=powerKind(p);latestSim=null;$('simUseEnergy').disabled=true;$('simProbeResult').textContent='';box.replaceChildren();for(const n of $('rails').querySelectorAll('.simState'))n.remove();$('simRun').textContent=simActive?'Διακοπή':'Εκτέλεση';$('simRun').setAttribute('aria-pressed',String(simActive));if(!simActive)return;
 const volts=$('simVolts'),hz=$('simHz');if(!volts.checkValidity()||!volts.value||(kind!=='dc'&&(!hz.checkValidity()||!hz.value))){box.append(node('p','Έλεγξε τα όρια εικονικής τάσης και συχνότητας πριν την εκτέλεση.'));return;}
 const res=DINSimulation.run(p,{...simCtl,volts:Number(volts.value),hz:Number(hz.value)});if(!res.ok){const el=node('p',res.message);el.dataset.error='true';box.append(el);return;}latestSim=res;simCtl.tripped=res.tripped;
 const ac=res.mode!=='dc',reading=r=>Math.abs(r.voltage).toFixed(2)+(ac?' V RMS':' V DC')+' / '+(Math.abs(r.current)*1000).toFixed(1)+(ac?' mA RMS':' mA');
 const title=res.mode==='ac3'?res.volts+' V RMS φάση–φάση · '+res.ln.toFixed(2)+' V RMS φάση–ουδέτερος · '+res.hz+' Hz':res.volts+(ac?' V RMS · '+res.hz+' Hz':' V DC');
 box.append(node('p',title));
 const h=$('simHours');if(h.checkValidity()&&h.value!==''&&res.phaseCurrents?.length){
  const m=DINEnergy.measureCircuit(res,h.valueAsNumber), value=x=>(Math.abs(x)<.00001?0:x).toFixed(2);
  box.append(node('h3',value(m.p)+' W · '+value(m.wh)+' Wh/ημέρα'),node('p',ac?value(m.va)+' VA · '+value(m.q)+' var · PF '+(m.pf===null?'—':value(m.pf)):'DC · '+value(m.wh/1000)+' kWh/ημέρα'),DINEnergy.measurementView(m));
  $('simUseEnergy').disabled=!DINEnergy.canTransfer(res,h.valueAsNumber);
 }
 if(res.tripped.length){const el=node('p','Η εικονική προστασία άνοιξε: '+p.devices.filter(d=>res.tripped.includes(d.id)).map(d=>d.label).join(', ')+'. Παραμένει ανοιχτή μέχρι επαναφορά.');el.dataset.error='true';box.append(el);}
 const list=node('ul');for(const d of p.devices){const out=res.states[d.id];if(!out)continue;const label=simLabels[out.status], r=out.reading;
 list.append(node('li',d.label+' · '+label+(r&&out.status!=='source'?' · '+reading(r):out.poles?.some(Boolean)?' · '+out.poles.map((v,i)=>'L'+(i+1)+': '+(v?(v.current*1000).toFixed(1)+' mA RMS':'—')).join(' / '):'')));
 const btn=[...$('rails').querySelectorAll('.device')].find(n=>n.dataset.id===d.id);if(btn){const b=node('span',label,'simState');b.dataset.state=out.status;btn.append(b);}}
 box.append(list);
}
$('simMeasure').onclick=()=>{const v=DINSimulation.voltageBetween(latestSim,$('simProbeA').value,$('simProbeB').value);$('simProbeResult').textContent=v===null?'Εκτέλεσε έγκυρο μοντέλο και διάλεξε δύο διαφορετικά σημεία με αναφορά.':v.toFixed(2)+(latestSim.mode==='dc'?' V DC (Α−Β)':' V RMS (Α–Β)');};
$('simProbeA').onchange=$('simProbeB').onchange=()=>{$('simProbeResult').textContent='';};
$('simRun').onclick=()=>{simActive=!simActive;if(!simActive)simCtl.tripped=[];displaySimulation();};
$('simReset').onclick=()=>{simCtl.tripped=[];displaySimulation();};
function saveSimSettings(p){const v=$('simVolts'),f=$('simHz');if(!v.checkValidity()||!v.value||!f.checkValidity()||!f.value)return;const ok=new Set(p.devices.map(d=>d.id));const active=o=>Object.fromEntries(Object.entries(o).filter(([id])=>ok.has(id)));p.simSettings={volts:Number(v.value),hz:Number(f.value),hours:$('simHours').value!==''&&$('simHours').checkValidity()?$('simHours').valueAsNumber:(p.simSettings?.hours??4)};for(const k of simKeys)p.simSettings[k]=active(simCtl[k]);save();}
$('simHours').onchange=$('simVolts').onchange=$('simHz').onchange=()=>{saveSimSettings(project());displaySimulation();};
$('linkForm').onsubmit=async e=>{
 e.preventDefault();const p=project(),a=$('from').value,b=$('to').value,label=$('wireLabel').value,portA=$('portA').value.trim(),portB=$('portB').value.trim(),roleA=$('roleA').value,roleB=$('roleB').value,edit=wireEdit?.project===p.id?wireEdit.id:null,n={id:edit??M.id(),a,b,...colorChoice(),label,portA,portB,roleA,roleB};

 const showError=s=>showWireNotice('wireFeedback',s,'error');
 const others=p.links.filter(l=>l.id!==edit), denied=WireCheck.validateLink(p.devices,others,n,portSpec);
 if(denied){showError('Δεν αποθηκεύτηκε. '+denied.text);return;}
 if(!M.valid({...p,links:[...others,n]})){showError(p.links.length>=M.maxLinks?'Μέγιστο: '+M.maxLinks+' συνδέσεις ανά έργο.':'Διάλεξε δύο καταχωρισμένους ακροδέκτες.');return;}
 if(others.some(l=>duplicateWire(l,n))){showError('Αυτή η σύνδεση υπάρχει ήδη.');return;}
 resetWireForm();const saved=await change(p=>{p.links=edit?p.links.map(l=>l.id===edit?n:l):[...p.links,n];},{quiet:true});if(project().id===p.id)reportSavedWire('wireFeedback',p,n,saved);
};
for(const n of document.querySelectorAll('[data-view]'))n.onclick=()=>{for(const t of document.querySelectorAll('[data-view]')){const show=t===n;t.setAttribute('aria-pressed',String(show));$(t.dataset.view).hidden=!show;}};
$('logo').onchange=e=>{const f=e.target.files[0];if(!f)return;if(f.size>524288||!['image/png','image/jpeg','image/webp'].includes(f.type)){message('Διάλεξε PNG, JPEG ή WebP έως 512 KB.');return;}const id=project().id, fr=new FileReader();fr.onload=()=>{if(project().id!==id)return;const temp={...project(),logo:fr.result};if(M.valid(temp))change(p=>{p.logo=fr.result});};fr.onerror=()=>message('Δεν μπόρεσα να ανοίξω το αρχείο.');fr.readAsDataURL(f);e.target.value='';};
$('clearLogo').onclick=()=>change(p=>{p.logo='';});
function downloadFile(data,mime,file){const u=URL.createObjectURL(new Blob([data],{type:mime})),a=node('a');a.href=u;a.download=file;a.click();setTimeout(()=>URL.revokeObjectURL(u),8000);}
$('oneBackup').onclick=()=>downloadFile(JSON.stringify({format:'pinakas-din',version:1,projects:[project()]},null,2),'application/json','pinakas-ena-ergo.json');
$('exportDiagram').onclick=()=>{const svg=new XMLSerializer().serializeToString(diagram(project()));downloadFile(svg,'image/svg+xml;charset=utf-8','pinakas-monogrammiko.svg');};
function exportAll(){downloadFile(JSON.stringify({format:'pinakas-din',version:1,projects:state.projects},null,2),'application/json','pinakas-din-'+new Date().toISOString().slice(0,10)+'.json');}
$('backup').onclick=$('backupDraft').onclick=exportAll;
$('backupRaw').onclick=$('backupRawFile').onclick=()=>{const raw=store.raw();if(raw!==null)downloadFile(raw,'application/octet-stream','pinakas-din-original-recovery.txt');};
$('reloadSaved').onclick=()=>{
 if(JSON.stringify(state)!==lastSavedDraft&&!confirm('Η επαναφόρτωση θα κλείσει το πρόχειρο αυτής της καρτέλας. Έχεις κρατήσει αντίγραφο;'))return;
 allowReload=true;location.reload();
};
$('recoverSaved').onclick=async()=>{
 if(!confirm('Θα κρατηθεί το αρχικό αρχείο ανάκτησης και θα αποθηκευτούν τα έργα που βλέπεις. Συνέχεια;'))return;
 if(await save({repair:true}))message('Η ανάκτηση αποθηκεύτηκε. Το αρχικό αρχείο είναι στα «Αρχεία έργων».');
};
$('restore').onclick=()=>$('upload').click();
$('upload').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{if(f.size>6*1024*1024)throw Error();const x=JSON.parse(await f.text());if(x.format!=='pinakas-din'||x.version!==1||!Array.isArray(x.projects)||!x.projects.length||!x.projects.every(M.valid))throw Error();const copies=x.projects.map(p=>M.copyWithNewId(M.migrateBars(p)));state.projects.push(...copies);state.active=copies[0].id;selected='';move=false;history.reset();render();const saved=await save();message(saved?'Εισήχθησαν '+copies.length+' έργα χωρίς αντικατάσταση.':'Τα έργα εισήχθησαν στο πρόχειρο. Εξήγαγε αντίγραφο.');}catch{message('Μη έγκυρο αντίγραφο. Τα έργα σου δεν άλλαξαν.');}};
$('print').onclick=()=>{const p=project(), page=$('printPage'),top=node('div',undefined,'printHeader');top.append(node('h1',p.name||'Πίνακας DIN'));if(p.logo){const im=node('img');im.src=p.logo;im.alt='Λογότυπο';top.append(im);}page.replaceChildren(top,node('p','Σχέδιο τεκμηρίωσης · Δεν αποτελεί οδηγία εγκατάστασης.'),node('h2','Διάταξη ραγών'));
 const bars=p.devices.filter(M.isOffRail);if(bars.length){const ul=node('ul');for(const d of bars)ul.append(node('li',d.label+' · '+typeName(d)));page.append(node('h3','Μπάρες εκτός ράγας'),ul);}
 for(let r=0;r<p.rows;r++){const box=node('div',undefined,'printRails'),g=node('div',undefined,'printRail');g.style.gridTemplateColumns='repeat('+p.width+',minmax(0,1fr))';for(const d of p.devices.filter(d=>d.r===r)){const n=node('div',d.type+' · '+d.label,'printPart');n.style.gridColumn=(d.s+1)+' / span '+d.w;n.style.gridRow='1';g.append(n);}box.append(node('strong','Ράγα '+(r+1)+' · '+p.width+' θέσεις'),g);page.append(box);}
 page.append(node('h2','Απλοποιημένο μονογραμμικό'),...(p.devices.length<=42?[diagram(p)]:[node('p','Ο πλήρης πίνακας συνδέσεων ακολουθεί· το μεγάλο διάγραμμα προβάλλεται στο έργο.')]),node('h2','Συνδέσεις / ακροδέκτες'));const lc=node('ol'),colors=WireCheck.check(p.devices,p.links,portSpec).colors;for(const l of p.links)lc.append(node('li',linkText(p,l,colors)));page.append(lc,node('h2','Κατάλογος υλικών'));const t=node('table'),h=node('tr');for(const s of ['Ποσ.','Είδος','Θέσεις','Κωδικός / σημείωση'])h.append(node('th',s));t.append(h,...materialRows(p));page.append(t,node('h2','Σημειώσεις'),node('p',p.notes||'—','printNotes'));const report=energyUI.report();if(report)page.append(report);window.print();};
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e;$('install').hidden=false;});
$('install').onclick=async()=>{if(!installEvent)return;await installEvent.prompt();installEvent=null;$('install').hidden=true;};
const energyUI=DINEnergy.attachEnergy(project,save,downloadFile,c=>{
 const part=PartsVisual.modelPart(c);if(part)placeCatalogPart(part);
});
$('simUseEnergy').onclick=()=>{if(!latestSim?.ok||!$('simHours').checkValidity()||$('simHours').value==='')return;if(energyUI.fromCircuit(latestSim,$('simHours').valueAsNumber)){document.querySelector('[data-view="energy"]').click();$('energy').scrollIntoView({block:'start'});}else message('Η ένδειξη δεν μπορεί να μεταφερθεί. Έλεγξε το φορτίο και το όριο 50 καταχωρίσεων.');};
render();showStorage(store.status());
