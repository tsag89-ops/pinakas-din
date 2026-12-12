(function(root,factory){const m=factory(typeof module==='object'?require('./bus.js'):root.DINBus);if(typeof module==='object')module.exports=m;else root.Model=m})(globalThis,(bus)=>{
 const catalog=[['MCB','Μικροαυτόματος',1],['MCB 2P','Μικροαυτόματος 2P',2],['MCB 3P','Μικροαυτόματος 3P',3],['RCD','Ρελέ διαρροής',2],['RCBO','RCBO',2],['MAIN','Γενικός διακόπτης',2],['CT','Ρελέ ισχύος',3],['SPD','Απαγωγός υπέρτασης',2],['TB','Κλέμμα',1],['MTR','Όργανο μέτρησης',3],['PLC','PLC',4],['PSU','Τροφοδοτικό',3],['RELAY','Ρελέ',1],['TIMER','Χρονικό',2],['FUSE','Ασφαλειοθήκη',1]];
 const color={brown:'#864d30',black:'#19191b',gray:'#82909d',blue:'#2873ea',green:'#16954e',red:'#c22e43',earth:'#167342',white:'#ffffff',unassigned:'#657c92'};
 const id=()=>crypto.randomUUID?.()??'id-'+Array.from(crypto.getRandomValues(new Uint32Array(4)),x=>x.toString(36)).join('-');
 const empty=(name='Νέος πίνακας')=>({id:id(),name,width:12,rows:2,devices:[],links:[],notes:'',logo:''});
 const railWidths=Object.freeze([8,12,18,24,36,48,54,60,72]), maxRows=12, maxDevices=300, maxLinks=750;
 const isOffRail=d=>d.mount==='bar';
 const barSlot=p=>{const occupied=new Set(p.devices.filter(isOffRail).map(d=>d.s));for(let s=0;s<maxDevices;s++)if(!occupied.has(s))return s;return null;};
 function migrateBars(p){
  if(!p.devices.some(d=>bus.get(d.type)&&!isOffRail(d)))return p;
  const occupied=new Set(p.devices.filter(isOffRail).map(d=>d.s));let next=0;
  return {...p,devices:p.devices.map(d=>{
   if(!bus.get(d.type)||isOffRail(d))return d;
   while(occupied.has(next))next++;
   occupied.add(next);return {...d,mount:'bar',r:-1,s:next};
  })};
 }
 const fits=(p,r,s,w,skip)=>Number.isInteger(r)&&Number.isInteger(s)&&Number.isInteger(w)&&r>=0&&r<p.rows&&s>=0&&w>=1&&s+w<=p.width&&!p.devices.some(d=>!isOffRail(d)&&d.id!==skip&&d.r===r&&s<d.s+d.w&&d.s<s+w);
 function first(p,w){for(let r=0;r<p.rows;r++)for(let s=0;s<p.width;s++)if(fits(p,r,s,w))return {r,s};return null}
 const portKey=x=>typeof x==='string'?x.trim().normalize('NFC').toUpperCase().replace(/^[-–]$/,'−'):'';
 const text=(x,len)=>typeof x==='string'&&x.length<=len;
 function valid(p){
  if(!p||!text(p.id,100)||!p.id||!text(p.name,100)||!railWidths.includes(p.width)||!Number.isInteger(p.rows)||p.rows<1||p.rows>maxRows||!text(p.notes,1200)||!text(p.logo,750000)||(p.logo&&!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(p.logo))||!Array.isArray(p.devices)||p.devices.length>maxDevices||!Array.isArray(p.links)||p.links.length>maxLinks)return false;
  const ids=new Set(),temp={...p,devices:[]};for(const d of p.devices){if(!d||!d.id||!text(d.id,100)||ids.has(d.id)||!text(d.type,40)||!text(d.label,80)||!text(d.note,100)||[d.photoBrand,d.catalogBrand,d.catalogModel].some(v=>v!==undefined&&!text(v,100))||!(isOffRail(d)?bus.get(d.type)&&d.r===-1&&Number.isInteger(d.s)&&d.s>=0&&d.s<maxDevices&&Number.isInteger(d.w)&&d.w>=1&&d.w<=72&&!temp.devices.some(x=>isOffRail(x)&&x.s===d.s):(d.mount===undefined&&fits(temp,d.r,d.s,d.w))))return false;ids.add(d.id);temp.devices.push(d)}
  if(p.photoBrand!==undefined&&!text(p.photoBrand,100)||p.brandUniform!==undefined&&typeof p.brandUniform!=='boolean')return false;
  if(p.simSettings!==undefined){const c=p.simSettings;if(!c||typeof c!=='object'||Array.isArray(c)||!Number.isFinite(c.volts)||c.volts<0||c.volts>600||(c.hz!==undefined&&(!Number.isFinite(c.hz)||c.hz<1||c.hz>400))||(c.hours!==undefined&&(!Number.isFinite(c.hours)||c.hours<0||c.hours>24)))return false;
    for(const [key,min,max] of [['limits',.01,100],['loads',1,1000000],['caps',.01,10000],['inds',.01,100000],['coils',1,600]]){const obj=c[key];if(obj===undefined&&["caps","inds","coils"].includes(key))continue;if(!obj||typeof obj!=='object'||Array.isArray(obj)||Object.keys(obj).length>144||Object.entries(obj).some(([id,x])=>!ids.has(id)||!Number.isFinite(x)||x<min||x>max))return false;}
  }
  if(p.energy!==undefined&&!validEnergy(p.energy))return false;
  const ls=new Set();for(const l of p.links){if(!l||!text(l.id,100)||ls.has(l.id)||!ids.has(l.a)||!ids.has(l.b)||(l.a===l.b&&(!portKey(l.portA)||!portKey(l.portB)||portKey(l.portA)===portKey(l.portB)))||!Object.hasOwn(color,l.color)||(l.autoColor!==undefined&&typeof l.autoColor!=='boolean')||!text(l.label,80)||(l.portA!==undefined&&!text(l.portA,32))||(l.portB!==undefined&&!text(l.portB,32))||[l.roleA,l.roleB].some(x=>x!==undefined&&!["","L1","L2","L3","N","PE"].includes(x)))return false;ls.add(l.id)}return true
 }
 const bound=(x,min,max)=>typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max;
 function validEnergy(e){
  const map=(v,r)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.entries(r).every(([k,[lo,hi]])=>bound(v[k],lo,hi));
  if(!e||!Array.isArray(e.loads)||e.loads.length>50||!Array.isArray(e.scenarios)||e.scenarios.length!==3||!map(e.settings,{bankV:[1,1000],days:[0,30],storageShare:[0,100],margin:[0,100],panelW:[1,10000],unitWh:[0,1e6],tariff:[0,10]}))return false;
  if(!e.scenarios.every(s=>text(s?.label,80)&&map(s,{psh:[.05,12],pv:[1,100],inv:[1,100],dc:[1,100],charge:[1,100],discharge:[1,100],dod:[1,100]})))return false;
  if((e.settings.unitBasis!==undefined&&!['nominal','usable'].includes(e.settings.unitBasis))||(e.settings.rechargeDays!==undefined&&!bound(e.settings.rechargeDays,0,30)))return false;
  if(!e.products||typeof e.products!=='object'||Array.isArray(e.products)||Object.keys(e.products).length>20||!Object.values(e.products).every(v=>text(v,280)))return false;
  return e.loads.every(r=>r&&text(r.name,80)&&['ac1','ac3','dc'].includes(r.mode)&&['w','a'].includes(r.basis)&&Number.isInteger(r.qty)&&(r.phase===undefined||[1,2,3].includes(r.phase))&&(r.snapshot===undefined||text(r.snapshot,100))&&
   (r.meter===undefined||(!!r.snapshot&&r.basis==='w'&&map(r.meter,{va:[0,1e9],w:[0,1e7],amps:[0,1e9]})&&r.meter.w<=r.meter.va&&Array.isArray(r.meter.phaseVA)&&r.meter.phaseVA.length===3&&r.meter.phaseVA.every(x=>bound(x,0,1e9))&&Math.abs(r.meter.phaseVA.reduce((a,b)=>a+b,0)-(r.mode==='ac3'?r.meter.va:0))<=1e-5))&&map(r,{value:[0,1e7],volts:[.0001,600],pf:[r.meter?0:.00001,1],qty:[1,1000],start:[0,23.99],hours:[0,24],surge:[1,30]}));
 }
 function materials(p){const m=new Map();for(const d of p.devices){const k=JSON.stringify([d.type,d.w,d.note,d.mount,d.catalogBrand,d.catalogModel]);const row=m.get(k)??{type:d.type,w:d.w,note:d.note,n:0,catalogBrand:d.catalogBrand,catalogModel:d.catalogModel,...(isOffRail(d)?{mount:'bar'}:{})};row.n++;m.set(k,row)}return [...m.values()]}
 function copyWithNewId(p){
  const k=id(),energy=p.energy?{...p.energy,loads:p.energy.loads.map(r=>r.snapshot===p.id?{...r,snapshot:k}:r)}:null;
  return {...p,id:k,...(energy?{energy}:{})};
 }
 return{catalog,color,id,empty,fits,first,valid,materials,copyWithNewId,railWidths,maxRows,maxDevices,maxLinks,migrateBars,barSlot,isOffRail};
});
