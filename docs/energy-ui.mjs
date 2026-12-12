import {defaultScenarios,loadsDemo,sizeEnergy,summarizeCircuit,circuitLoad} from './energy.mjs';
export const catalog = await fetch(new URL('./products.json?v=photos2',import.meta.url),{credentials:'same-origin'}).then(r=>r.ok?r.json():[]).catch(()=>[]);
const $=id=>document.getElementById(id);
const el=(tag,val)=>{const a=document.createElement(tag);if(val!==undefined)a.textContent=val;return a;};
const nf = new Intl.NumberFormat('el-GR',{maximumFractionDigits:2});
const n=(x,u='')=>x===null?'—':nf.format(Math.abs(x)<.00001?0:x)+(u?' '+u:'');
const modes={dc:'DC',ac1:'AC 1φ',ac3:'AC 3φ'};
const defaults={bankV:48,days:1,storageShare:60,margin:15,panelW:450,unitWh:0,unitBasis:'nominal',rechargeDays:0,tariff:0};
const cfg={bankV:['Τάση συστοιχίας (V)',1,1000],days:['Αυτονομία (ημέρες)',0,30],storageShare:['Ημερήσια ενέργεια μέσω μπαταρίας (%)',0,100],margin:['Περιθώριο sizing (%)',0,100],panelW:['Ονομαστική ισχύς πάνελ (Wp)',1,10000],unitWh:['Μία μονάδα μπαταρίας (Wh, 0 άγνωστο)',0,1e6],rechargeDays:['Επαναφόρτιση μετά από διακοπή (ημέρες, 0 εκτός)',0,30],tariff:['Τιμή ρεύματος (€/kWh, προαιρετικό)',0,10]};
const ef={psh:['Ώρες αιχμής ήλιου / ημέρα',.05,12],pv:['PV προς DC ζυγό (%)',1,100],inv:['Inverter DC→AC (%)',1,100],dc:['Μετατροπή προς φορτίο DC (%)',1,100],charge:['Φόρτιση μπαταρίας (%)',1,100],discharge:['Εκφόρτιση μπαταρίας (%)',1,100],dod:['Μέγιστος χρησιμοποιούμενος κύκλος DoD (%)',1,100]};
const productLabels={pv:'Φωτοβολταϊκό',battery:'Μπαταρία',inverter:'Inverter',breaker:'Μικροαυτόματος',rcd:'Ρελέ διαρροής',rcbo:'RCBO',contactor:'Ρελέ ισχύος',psu:'Τροφοδοτικό',din:'Εξάρτημα DIN'};
const searchKey=x=>String(x).toLowerCase().normalize('NFD').replace(/\p{M}/gu,'');
const copy=x=>JSON.parse(JSON.stringify(x));
function select(entries,value,change){
 const s=el('select');for(const [v,label] of entries){const o=el('option',label);o.value=v;s.append(o);}s.value=value;s.onchange=()=>change(s.value);return s;
}
function numeric(label,value,min,max,change,step='any'){
 const l=el('label',label),a=el('input');a.type='number';a.min=min;a.max=max;a.step=step;a.required=true;a.inputMode='decimal';a.value=value;
 a.onchange=()=>{if(a.reportValidity()){change(a.valueAsNumber);}else a.value=value;};l.append(a);return l;
}
function button(t,f){const b=el('button',t);b.type='button';b.onclick=f;return b;}
function text(label,value,onchange){
 const l=el('label',label),i=el('input');i.maxLength=80;i.value=value;i.onchange=()=>onchange(i.value.trim());l.append(i);return l;
}
function labeled(label,child){const l=el('label',label);l.append(child);return l;}
function table(head,rows,label){const w=el('div'), t=el('table'),h=el('thead'),b=el('tbody'), hr=el('tr');w.className='energyScroll';w.tabIndex=0;w.setAttribute('role','region');w.setAttribute('aria-label',label);
 for(const x of head){const i=el('th',x);i.scope='col';hr.append(i);}h.append(hr);
 for(const row of rows){const tr=el('tr');for(const v of row)tr.append(el('td',v));b.append(tr);}t.append(h,b);w.append(t);return w;}
export function measureCircuit(result,hours){return summarizeCircuit(result.mode,result.phaseCurrents??[],hours);}
export const canTransfer=(r,h)=>!!circuitLoad(r,'',h);
export function measurementView(m){
 return table(['Ακροδέκτης πηγής','Τάση ως προς αναφορά','Ένταση','Ενεργή ισχύς','Άεργη ισχύς'],m.measurements.map(x=>[x.terminal,n(x.voltage,'V'),n(x.current,'A'),n(x.power,'W'),n(x.reactive,'var')]),'Φορτίο ανά ακροδέκτη πηγής');
}
export function attachEnergy(project,save,downloads,addReference){
 let last=null;
 const p0=()=>({loads:[],settings:{...defaults},scenarios:copy(defaultScenarios),products:{}});
 function state(){
  const p=project();if(!p.energy)p.energy=p0();return p.energy;
 }
 const status=(s)=>{$('energyStatus').textContent=s;};
 function mutate(fn,redraw=false){fn(state());save();if(redraw)render();else results();}
 function loads(){
  const entries=state().loads;
  $('energyRows').replaceChildren(...entries.map((r,j)=>{
   const card=el('article'),title=el('h3','Φορτίο '+(j+1)),grid=el('div');card.className='energyLoad';grid.className='energyGrid';
   const f=(k,v,redraw=false)=>mutate(e=>e.loads[j][k]=v,redraw);
   if(r.meter)card.append(el('p','Από προσομοίωση · '+modes[r.mode]+' · '+n(r.volts,'V')+' · '+n(r.meter.w,'W')+' · '+n(r.meter.va,'VA')+' · '+n(r.meter.amps,'A μέγιστο ανά γραμμή')+'. Για αλλαγή ηλεκτρικών τιμών, τρέξε και μετέφερε ξανά την προσομοίωση.'));
   else if(r.snapshot)card.append(el('p','Παλαιό στιγμιότυπο. Μετέφερε ξανά την προσομοίωση για να κρατηθούν οι πραγματικές ενδείξεις ανά φάση.'));
   grid.append(text('Όνομα',r.name,v=>f('name',v)));
   if(!r.meter)grid.append(labeled('Τροφοδοσία',select(Object.entries(modes),r.mode,v=>mutate(e=>{Object.assign(e.loads[j],{mode:v,volts:v==='ac1'?230:v==='ac3'?400:24,pf:v==='dc'?1:.9});},true))),
   labeled('Είσοδος',select([['w','W ανά τεμάχιο'],['a','A ανά γραμμή / τεμάχιο']],r.basis,v=>mutate(e=>{const x=e.loads[j], pf=x.mode==='dc'?1:x.pf, factor=x.volts*(x.mode==='ac3'?Math.sqrt(3):1)*pf; x.value=v==='a'?x.value/factor:x.value*factor;x.basis=v;},true))),
   numeric(r.basis==='a'?'Ένταση (A)':'Ενεργή ισχύς (W)',r.value,0,1e7,v=>f('value',v)),numeric(r.mode==='ac3'?'Τάση φάση–φάση (V RMS)':r.mode==='ac1'?'Τάση φάση–ουδέτερος (V RMS)':'Τάση (V DC)',r.volts,r.mode==='dc'?.01:1,600,v=>f('volts',v)));
   if(r.mode!=='dc'&&!r.meter)grid.append(numeric('Συντελεστής ισχύος (PF)',r.pf,.00001,1,v=>f('pf',v)));
   if(r.mode==='ac1')grid.append(labeled('Φάση (για τριφασικό πίνακα)',select([[1,'L1'],[2,'L2'],[3,'L3']],r.phase??1,v=>f('phase',Number(v)))));
   grid.append(numeric('Πλήθος',r.qty,1,1000,v=>f('qty',v),1),numeric('Ώρα έναρξης (0–23,99)',r.start,0,23.99,v=>f('start',v)),numeric('Ώρες ανά ημέρα',r.hours,0,24,v=>f('hours',v)),numeric('Πολλαπλασιαστής εκκίνησης',r.surge,1,30,v=>f('surge',v)));
   card.prepend(title);card.append(grid,button('Αφαίρεση φορτίου',()=>mutate(e=>e.loads.splice(j,1),true)));return card;
  }));
 }
 function settings(){
  const e=state();$('energySettings').replaceChildren(...Object.entries(cfg).map(([k,[label,lo,hi]])=>numeric(label,e.settings[k]??defaults[k],lo,hi,v=>mutate(e=>e.settings[k]=v))));
  $('energySettings').append(labeled('Τι εκφράζουν τα Wh ανά μονάδα',select([['nominal','Ονομαστική ενέργεια'],['usable','Ωφέλιμη ενέργεια']],e.settings.unitBasis??'nominal',v=>mutate(e=>e.settings.unitBasis=v))));
  $('energyScenarios').replaceChildren(...e.scenarios.map((s,i)=>{const d=el('details'),g=el('div');g.className='energyGrid';d.open=i===1;d.append(el('summary',s.label),g);for(const [k,[label,lo,hi]] of Object.entries(ef))g.append(numeric(label,s[k],lo,hi,v=>mutate(e=>e.scenarios[i][k]=v)));return d;}));
 }
 const resultRows=(r)=>r.scenarios.map(s=>[s.label,n(s.solarW,'Wp'),n(s.panels),n(s.usableWh/1000,'kWh'),n(s.batteryWh/1000,'kWh'),n(s.ah,'Ah'),n(s.units),n(s.batteryW,'W'),n(s.batteryPeakW,'W'),n(s.batteryA,'A'),n(s.batteryPeakA,'A'),n(s.invW,'W'),n(s.invVA,'VA'),n(s.invSurgeVA,'VA')]);
 function results(){
  const e=state(), out=$('energySummary');out.replaceChildren();last=null;
  $('energyExport').disabled=true;
  if(!e.loads.length){out.append(el('p','Πρόσθεσε φορτίο, άνοιξε τα δείγματα ή μετέφερε αποτέλεσμα από την προσομοίωση.'));return;}
  try{
   const r=sizeEnergy(e.loads,e.scenarios,e.settings);last=r;
   const cards=el('div');cards.className='energyGrid';
   for(const s of r.scenarios){const card=el('article');card.className='energyLoad';card.append(el('h3',s.label),el('p',n(s.solarW/1000,'kWp')+' PV · '+n(s.panels)+' πάνελ'),el('p',n(s.batteryWh/1000,'kWh')+' ονομ. μπαταρία · '+n(s.usableWh/1000,'kWh')+' ωφέλιμα'),el('p',n(s.invW,'W')+' / '+n(s.invVA,'VA')+' inverter (AC)'),el('p',n(s.batteryA,'A')+' συνεχές · '+n(s.batteryPeakA,'A')+' αιχμή μπαταρίας'));cards.append(card);}
   const more=el('details');more.append(el('summary','Αναλυτικές τιμές και μονάδες'),table(['Σενάριο','PV','Πάνελ','Ωφέλιμη μπαταρία','Ονομ. μπαταρία','Χωρητικότητα','Μονάδες**','Μπαταρία W','Μπατ. αιχμή W','Μπαταρία A','Μπατ. αιχμή A','Inverter W','Inverter VA','Inverter αιχμή VA'],resultRows(r),'Αποτελέσματα διαστασιολόγησης ανά σενάριο'));
   out.append(el('h3',n(r.wh,'Wh/ημέρα')+' · '+n(r.wh/1000,'kWh/ημέρα')),el('p',n(r.acWh,'Wh AC')+' + '+n(r.dcWh,'Wh DC')+' · '+n(r.peakW,'W ταυτόχρονο φορτίο')+(r.cost?' · '+n(r.cost,'€/ημέρα'):'')),
    table(['Φορτίο','Είδος','Ένταση*','W','VA','Wh/ημέρα'],r.rows.map(x=>[x.name||'—',modes[x.mode],n(x.amps,'A'),n(x.watts,'W'),n(x.va,'VA'),n(x.wh,'Wh')]),'Μετρήσεις φορτίων'),
    el('h3','Σύγκριση σεναρίων'),cards,more,
    el('p','* A ανά γραμμή. Για μετρημένο 3φ φαίνεται η πιο φορτωμένη γραμμή· τα χειροκίνητα φορτία 3φ θεωρούνται ισορροπημένα. ** Πλήθος βάσει ενέργειας, όχι πρόταση σύνδεσης. Οι στιγμιαίες απαιτήσεις εκκίνησης βασίζονται στις δηλωμένες ώρες και πολλαπλασιαστές.'));
   const legacy3=e.loads.some(x=>x.mode==='ac3'&&x.snapshot&&!x.meter);
   if(!legacy3&&e.loads.some(x=>x.mode==='ac3'||(x.mode==='ac1'&&x.phase>1)))out.append(table(['Μέγιστα ανά φάση','L1 (VA)','L2 (VA)','L3 (VA)'],r.scenarios.map(s=>[s.label,...s.invPhaseVA.map(v=>n(v,'VA'))]),'Τριφασικές αιχμές'));
   if(legacy3)out.append(el('p','Ένα παλαιό στιγμιότυπο 3φ δεν έχει ενδείξεις ανά φάση. Μετέφερε ξανά την προσομοίωση για πραγματική κατανομή.'));
   const inv=catalog.find(c=>code(c)===e.products.inverter);
   if(inv?.phases===1&&e.loads.some(x=>x.mode==='ac3')){const note=el('p','Το επιλεγμένο inverter είναι μονοφασικό και η λίστα έχει τριφασικό φορτίο. Μην το θεωρήσεις συμβατό.');note.className='notice';out.append(note);}
   if(inv?.watts>0)out.append(el('p',inv.brand+' '+inv.model+' · καταχωρισμένα '+n(inv.watts,'W')+'. '+(r.scenarios.some(x=>x.invW>inv.watts)?'Κάποιο σενάριο υπερβαίνει αυτά τα W.':'Τα W δεν αποδεικνύουν επάρκεια VA, εκκίνησης, τάσης ή φάσεων.')));
   $('energyExport').disabled=false;
  }catch(err){out.append(el('p','Έλεγξε: '+err.message));}
 }
 const code=c=>c.type+'|'+c.brand+'|'+c.model;
 const sorted=[...catalog].sort((a,b)=>(a.brand+' '+a.model).localeCompare(b.brand+' '+b.model));
 function products(){
  const q=searchKey($('productSearch').value.trim()),type=$('productType').value, e=state(),matches=sorted.filter(x=>(!type||x.type===type)&&searchKey(x.brand+' '+x.model).includes(q));
  const selectBox=$('productModel'),old=selectBox.value;selectBox.replaceChildren(el('option','Διάλεξε μοντέλο'));selectBox.firstChild.value='';
  for(const c of matches){const o=el('option',c.brand+' · '+c.model+' · '+(productLabels[c.type]??c.type));o.value=code(c);selectBox.append(o);}
  if(matches.some(c=>code(c)===old))selectBox.value=old;
  $('productCount').textContent=matches.length+' από '+sorted.length+' μοντέλα';
  $('productApplied').textContent=Object.values(e.products).map(v=>sorted.find(x=>code(x)===v)).filter(Boolean).map(x=>x.brand+' '+x.model).join(' · ');
  selectedProduct();
 }
 function selectedProduct(){
  const c=sorted.find(x=>code(x)===$('productModel').value),box=$('productDetails');box.replaceChildren();
  $('productApply').disabled=!c;$('productAdd').disabled=!c||c.type==='pv'||c.type==='battery'||c.type==='inverter';
  if(!c)return;
  box.append(el('span',[productLabels[c.type]??c.type,c.watts>0?n(c.watts,c.type==='pv'?'Wp':'W'):null,c.capacityWh>0?n(c.capacityWh,'Wh')+(c.capacityBasis==='usable'?' ωφέλιμα':' ονομαστικά'):null,c.phases?'AC '+c.phases+'φ':null].filter(Boolean).join(' · ')+' · '));
  if(/^https:\/\//.test(c.source)){const a=el('a','Πηγή μοντέλου');a.href=c.source;a.target='_blank';a.rel='noopener noreferrer';box.append(a);}
 }
 $('productType').replaceChildren(...[['','Όλες οι κατηγορίες'],...Object.entries(productLabels).filter(([k])=>sorted.some(x=>x.type===k))].map(([v,l])=>{const o=el('option',l);o.value=v;return o;}));
 $('productSearch').oninput=products;$('productType').onchange=products;$('productModel').onchange=selectedProduct;
 $('productApply').onclick=()=>{const c=sorted.find(x=>code(x)===$('productModel').value);if(!c)return;mutate(e=>{
  e.products[c.type]=code(c);if(c.type==='pv'&&c.watts>0)e.settings.panelW=c.watts;if(c.type==='battery'&&c.capacityWh>0){e.settings.unitWh=c.capacityWh;e.settings.unitBasis=c.capacityBasis==='usable'?'usable':'nominal';}
 },true);status('Επιλέχθηκε '+c.brand+' '+c.model+'. Επιβεβαίωσε προδιαγραφές και συμβατότητα στο φύλλο του κατασκευαστή.');};
 $('productAdd').onclick=()=>{const c=sorted.find(x=>code(x)===$('productModel').value);if(c)addReference(c);};
 $('energyAdd').onclick=()=>mutate(e=>{if(e.loads.length<50)e.loads.push({...loadsDemo()[0],name:'Νέο φορτίο',value:100,qty:1,pf:1,hours:1});},true);
 $('energyDemo').onclick=()=>{if(state().loads.length>47){status('Δεν χωρούν άλλα δείγματα (όριο 50).');return;}mutate(e=>e.loads.push(...loadsDemo()),true);status('Προστέθηκαν τρία δείγματα.');};
 $('energyExport').onclick=()=>{
  if(!last)return;const r=last,q=v=>'"'+String(v).replace(/^[\t\r\n]|^\s*[=+@-]/,"'$&").replaceAll('"','""')+'"';
  const e=state();const configRows=Object.entries(cfg).map(([k,[l]])=>[l,e.settings[k]]);
  const rows=[['Είδος','Λειτουργία','W','VA','Wh/ημέρα'],...r.rows.map(l=>[l.name,modes[l.mode],l.watts.toFixed(2),l.va.toFixed(2),l.wh.toFixed(2)]),[],...configRows,['Τύπος χωρητικότητας μονάδας',e.settings.unitBasis??'nominal'],
   [],['Σενάριο',...Object.values(ef).map(([label])=>label)],...e.scenarios.map(s=>[s.label,...Object.keys(ef).map(k=>s[k])]),
   [],['Σενάριο','PV Wp','Πάνελ','Ωφέλιμη μπαταρία kWh','Ονομ. μπαταρία kWh','Ah','Μονάδες','Μπαταρία W','Μπατ. αιχμή W','Μπαταρία A','Μπατ. αιχμή A','Inverter W','Inverter VA','Inverter αιχμή VA'],...resultRows(r)];
  downloads('\ufeff'+rows.map(a=>a.map(q).join(';')).join('\r\n'),'text/csv;charset=utf-8','pinakas-energeia.csv');
 };
 function render(){status('');loads();settings();products();results();}
 function fromCircuit(r,h){
  const p=project(),e=state(),i=e.loads.findIndex(x=>x.snapshot===p.id);
  if(e.loads.length>=50&&i<0){status('Μέγιστο 50 φορτία.');return false;}
  const old=i>=0?e.loads[i]:null, row=circuitLoad(r,old?.name??('Προσομοίωση '+p.name).slice(0,80),h);
  if(!row){status('Δεν υπάρχει έγκυρο φορτίο προς μεταφορά.');return false;}
  row.snapshot=p.id;if(old)Object.assign(row,{start:old.start,surge:old.surge,qty:old.qty,...(row.mode==='ac1'?{phase:old.phase??1}:{})});
  if(i>=0)e.loads[i]=row;else e.loads.push(row);save();render();status(i>=0?'Ενημερώθηκε το στιγμιότυπο.':'Μεταφέρθηκε το φορτίο από την προσομοίωση.');return true;
 }
 function report(){
  if(!last)return null;const p=el('section');p.append(el('h2','Φορτία, φωτοβολταϊκά και μπαταρίες'),el('p',n(last.wh,'Wh/ημέρα')+' · '+n(last.peakW,'W ταυτόχρονο φορτίο')),table(['Φορτίο','Είδος','W','VA','Wh/ημέρα'],last.rows.map(x=>[x.name,modes[x.mode],n(x.watts,'W'),n(x.va,'VA'),n(x.wh,'Wh')]),'Φορτία'),table(['Σενάριο','PV','Πάνελ','Ονομ. μπαταρία','Μπαταρία A','Inverter W'],last.scenarios.map(x=>[x.label,n(x.solarW,'Wp'),n(x.panels),n(x.batteryWh/1000,'kWh'),n(x.batteryA,'A'),n(x.invW,'W')]),'Σενάρια'));
  const chosen=Object.values(state().products).map(v=>sorted.find(x=>code(x)===v)).filter(Boolean);
  if(chosen.length)p.append(el('p','Επιλεγμένα: '+chosen.map(x=>x.brand+' '+x.model).join(' · ')));
  p.append(el('p','Προκαταρκτική εκτίμηση. Οι πλήρεις παραδοχές και αποτελέσματα εξάγονται και σε CSV.'));return p;
 }
 return {render,fromCircuit,report};
}
