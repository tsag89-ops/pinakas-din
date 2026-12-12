const max=(x,a,b,tag)=>{if(typeof x!=='number'||!Number.isFinite(x)||x<a||x>b)throw new RangeError(tag);return x;};
export const defaultScenarios=[
 {label:'Συντηρητικό',psh:2.5,pv:72,inv:88,dc:90,charge:90,discharge:90,dod:70},
 {label:'Βασικό',psh:4,pv:80,inv:93,dc:94,charge:94,discharge:95,dod:80},
 {label:'Ευνοϊκό',psh:5.5,pv:88,inv:96,dc:97,charge:97,discharge:97,dod:85}
];
export const loadsDemo=()=>[
 {name:'Μονοφασικό φορτίο',mode:'ac1',basis:'w',value:900,volts:230,pf:.9,qty:1,start:8,hours:4,surge:1},
 {name:'Τριφασικό φορτίο',mode:'ac3',basis:'w',value:1200,volts:400,pf:.85,qty:1,start:10,hours:2,surge:2},
 {name:'Φορτίο DC',mode:'dc',basis:'w',value:48,volts:24,pf:1,qty:1,start:20,hours:6,surge:1}
];
export function loadReading(row){
 const mode=row.mode, dc=mode==='dc';if(!['dc','ac1','ac3'].includes(mode))throw new RangeError('Λειτουργία φορτίου');
 const v=max(row.volts,dc?.01:1,600,'Τάση'), pf=dc?1:max(row.pf,row.meter?0:.00001,1,'Συντελεστής ισχύος'), q=max(row.qty,1,1000,'Πλήθος'), x=max(row.value,0,1e7,'Ισχύς ή ένταση');
 if(!Number.isInteger(q)||!['w','a'].includes(row.basis))throw new RangeError('Μονάδα ή πλήθος');
 const h=max(row.hours,0,24,'Ώρες ανά ημέρα'), start=max(row.start,0,23.99,'Ώρα έναρξης'), surge=max(row.surge,1,30,'Πολλαπλασιαστής εκκίνησης');
 const gain=v*(mode==='ac3'?Math.sqrt(3):1);
 const sample=row.meter;
 const singleVA=sample?max(sample.va,0,1e9,'Φαινόμενη ισχύς μέτρησης'):(row.basis==='a'?x*gain:x/pf);
 const va=singleVA*q,w=(sample?max(sample.w,0,singleVA,'Ενεργή ισχύς μέτρησης'):singleVA*pf)*q;
 const phase=row.phase??1;if(![1,2,3].includes(phase))throw new RangeError('Φάση φορτίου');
 const perPhase=mode==='ac3'?(sample?sample.phaseVA.map(x=>max(x,0,1e9,'Φαινόμενη ισχύς φάσης')*q):[va/3,va/3,va/3]):[1,2,3].map(p=>mode==='ac1'&&phase===p?va:0);
 const amps=(sample?max(sample.amps,0,1e9,'Ένταση μέτρησης')*q:va/gain);
 return {name:row.name,mode,phase,watts:w,va,amps,perPhase,wh:w*h,hours:h,start,surge};
}
const active=(r,t)=>r.hours>0&&((t-r.start+24)%24)<r.hours;
const add=(a,b)=>a+b;
const unitCount=(value,unit)=>{
 const x=value/unit, integer=Math.round(x);
 return Math.abs(x-integer)<=4*Number.EPSILON*Math.max(1,Math.abs(x))?integer:Math.ceil(x);
};
function snapshots(rows){
 const points=[...new Set([0,24,...rows.flatMap(r=>[r.start,(r.start+r.hours)%24])])].sort((a,b)=>a-b);
 return points.slice(0,-1).map((t,i)=>{
  const on=rows.filter(r=>active(r,(t+points[i+1])/2)), starts=on.filter(r=>r.start===t);
  const sum=(pred,key)=>on.filter(pred).map(r=>r[key]).reduce(add,0), sur=(pred,key)=>starts.filter(pred).map(r=>r[key]*(r.surge-1)).reduce(add,0);
  const ac=r=>r.mode!=='dc',dc=r=>r.mode==='dc';
  const phaseVA=[0,1,2].map(j=>on.map(r=>r.perPhase[j]).reduce(add,0));
  return {acW:sum(ac,'watts'),acVA:sum(ac,'va'),dcW:sum(dc,'watts'),acExtraW:sur(ac,'watts'),acExtraVA:sur(ac,'va'),dcExtraW:sur(dc,'watts'),phaseVA};
 });
}
export function sizeEnergy(input,scenarios,options){
 if(!input.length||input.length>50)throw new RangeError('Χρειάζονται 1–50 φορτία');
 const rows=input.map(loadReading), acWh=rows.filter(r=>r.mode!=='dc').map(r=>r.wh).reduce(add,0),dcWh=rows.filter(r=>r.mode==='dc').map(r=>r.wh).reduce(add,0);
 const peak=snapshots(rows), peakOf=fn=>Math.max(0,...peak.map(fn));
 const bankV=max(options.bankV,1,1000,'Τάση συστοιχίας'), days=max(options.days,0,30,'Ημέρες αυτονομίας'), stored=max(options.storageShare,0,100,'Ποσοστό μέσω μπαταρίας')/100;
 const rechargeDays=max(options.rechargeDays??0,0,30,'Ημέρες ανάκτησης');
 const margin=1+max(options.margin,0,100,'Περιθώριο')/100;
 const panelW=max(options.panelW,1,10000,'Ισχύς πάνελ'), unitWh=max(options.unitWh,0,1e6,'Ονομαστική ενέργεια μονάδας μπαταρίας');
 const tariff=max(options.tariff,0,10,'Τιμή kWh');
 return {rows,acWh,dcWh,wh:acWh+dcWh,peakW:peakOf(b=>b.acW+b.dcW),cost:(acWh+dcWh)/1000*tariff, scenarios:scenarios.map(s=>{
  const ef=k=>max(s[k],1,100,k)/100, inv=ef('inv'), dc=ef('dc'), ch=ef('charge'), dis=ef('discharge'), pv=ef('pv'), dod=ef('dod'), psh=max(s.psh,.05,12,'Ώρες αιχμής ήλιου');
  const busWh=acWh/inv+dcWh/dc, normalPvWh=busWh*((1-stored)+stored/(ch*dis));
  const recoveryWh=rechargeDays>0?busWh*days/(ch*dis*rechargeDays):0, pvWh=normalPvWh+recoveryWh, solarW=pvWh/(psh*pv)*margin;
  const usableWh=Math.max(busWh*days,busWh*stored)/dis*margin, batteryWh=usableWh/dod;
  const storage=days>0||stored>0;
  const busW=peakOf(b=>b.acW/inv+b.dcW/dc)*margin, batteryW=storage?busW/dis:0;
  const batteryPeakW=storage?peakOf(b=>(b.acW+b.acExtraW)/inv+(b.dcW+b.dcExtraW)/dc)*margin/dis:0;
  return {label:s.label,busWh,pvWh,solarW,panels:unitCount(solarW,panelW),panelW,usableWh,batteryWh,ah:batteryWh/bankV,units:unitWh?unitCount(options.unitBasis==='usable'?usableWh:batteryWh,unitWh):null,
   invW:peakOf(b=>b.acW)*margin,invVA:peakOf(b=>b.acVA)*margin,invSurgeVA:peakOf(b=>b.acVA+b.acExtraVA)*margin, invPhaseVA:[0,1,2].map(j=>peakOf(b=>b.phaseVA[j])*margin),
   batteryW,batteryPeakW,batteryA:batteryW/bankV,batteryPeakA:batteryPeakW/bankV};
 })};
}
export function summarizeCircuit(mode,measurements,hours){
 max(hours,0,24,'Ώρες ανά ημέρα');
 const p=measurements.reduce((a,r)=>a+r.power,0), q=measurements.reduce((a,r)=>a+(r.reactive??0),0);
 const va=measurements.reduce((a,r)=>a+Math.hypot(r.power,r.reactive??0),0);
 return {p,q,va,pf:va>1e-8?Math.max(0,Math.min(1,p/va)):null,wh:p*hours,mode,measurements};
}

// Keep the source's measured line currents and phase VA. A reactive-only
// circuit still needs inverter VA even though it has zero real W.
export function circuitLoad(result,name,hours){
 if(!result?.ok||result.volts<(result.mode==='dc'?.01:1))return null;
 const m=summarizeCircuit(result.mode,result.phaseCurrents??[],hours);
 if(!Number.isFinite(m.va)||m.va<=1e-8||m.va>1e9||m.p>1e7)return null;
 const source=m.measurements.filter(x=>x.terminal!=='N'), w=Math.abs(m.p)<1e-8?0:Math.min(m.p,m.va);
 if(w<0)return null;
 const amps=Math.max(0,...source.map(x=>x.current));
 const phaseVA=[1,2,3].map(i=>{const x=source.find(x=>x.terminal==='L'+i);return x?Math.hypot(x.power,x.reactive):0;});
 return {name,mode:result.mode,basis:'w',value:w,pf:w/m.va,volts:result.volts,qty:1,hours,start:0,surge:1,meter:{va:m.va,w,amps,phaseVA}};
}
