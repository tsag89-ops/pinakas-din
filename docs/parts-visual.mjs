// Original, generic faceplates. These are not wiring diagrams or manufacturer images.
const groupNames={breaker:'Μικροαυτόματος',rcd:'Ρελέ διαρροής',rcbo:'RCBO',contactor:'Ρελέ ισχύος',psu:'Τροφοδοτικό',din:'Εξάρτημα DIN'};
const defaults={breaker:['MCB',1,'protection'],rcd:['RCD',2,'protection'],rcbo:['RCBO',2,'protection'],contactor:['CT',3,'control'],psu:['PSU',3,'control'],din:['CUSTOM',1,'control']};
const groupStyles={
 MCB:'breaker',TARIFF:'breaker',RCD:'rcd',RCBO:'rcd',MAIN:'isolator',ISW:'isolator',FUSE:'fuse',SPD:'spd',TB:'terminal',
 DIST:'distribution',CT:'contactor',RELAY:'relay',TIMER:'timer',PLC:'plc',HMI:'hmi',MTR:'meter',PSU:'psu',LAMP:'lamp'
};
const newArt=Object.freeze({
 ACDC:['AC → DC','#08798a'],DCDC:['DC → DC','#08798a'],DCAC:['DC → AC','#08798a'],ACAC:['AC → AC','#08798a'],
 UPS:['UPS','#08798a'],MPPT:['MPPT','#08798a'],
 'SMART-REL':['RELAY','#7652b8'],'SMART-DIM':['DIM','#7652b8'],'SMART-SHUT':['UP / DOWN','#7652b8'],'SMART-IO':['SMART I/O','#7652b8'],'SMART-GW':['GATEWAY','#7652b8'],'SMART-KNX':['KNX','#7652b8'],'SMART-THERM':['HVAC','#7652b8'],'SMART-MTR':['METER','#7652b8'],
 VFD:['VFD','#2d4260'],SOFTSTART:['SOFT START','#2d4260'],'MOTOR-PROT':['MOTOR PROT','#2d4260'],'MOTOR-STARTER':['MOTOR START','#2d4260'],'MOTOR-CONTACTOR':['CONTACTOR','#2d4260'],'SAFETY-REL':['SAFETY RELAY','#aa4b22'],'IND-IO':['I/O','#2d4260'],'ETH-SW':['ETHERNET','#2d4260'],'SIGNAL-ISO':['ISOLATOR','#2d4260'],'PHASE-MON':['PHASE MON','#2d4260'],SSR:['SSR','#2d4260'],BRAKE:['BRAKE','#2d4260'],PID:['PID','#2d4260'],ENCODER:['ENCODER','#2d4260'],
});
export const searchKey=(s)=>String(s).toLowerCase().normalize('NFD').replace(/\p{M}/gu,'');
export const modelPart=c=>{
 if(!Object.hasOwn(defaults,c.type))return null;
 const [base,w0,family]=defaults[c.type], width=c.type==='breaker'&&[1,2,3,4].includes(c.poles)?c.poles:w0;
 return {code:'model:'+JSON.stringify([c.type,c.brand,c.model]),type:c.type==='breaker'&&width>1?'MCB '+width+'P':base,width,family,
   name:c.brand+' '+c.model, brand:c.brand, model:c.model, kind:groupNames[c.type]};
};
export function filterParts(parts,{query='',family='',brand=''}={}){
 const words=searchKey(query.trim()).split(/\s+/).filter(Boolean);
 return parts.filter(p=>(!family||p.family===family)&&(!brand||p.brand===brand)&&(!words.length||words.every(w=>searchKey([p.code,p.name,p.kind??''].join(' ')).includes(w))));
}
export function faceSpec(d){
 const words=d.type.split(' '), lead=words[0], roles=words[1];
 const style=lead==='BUS-N'?'bus-n':lead==='BUS-COM'?'bus-com':lead==='BUS-PE'?'bus-pe':lead==='SIM'?'virtual-'+(roles??''):(Object.hasOwn(groupStyles,lead)?groupStyles[lead]:Object.hasOwn(newArt,lead)?'added-'+lead:'generic');
 const declared=/^([1-4])P(\+N)?$/.exec(roles??'');
 const poles=declared?Number(declared[1])+(declared[2]?1:0):Math.max(1,Math.min(4,Number(d.w)||1));
 return {style,poles,width:Math.max(1,Math.min(6,Number(d.w)||1))};
}
export function faceMarkup({style,poles,width}){
 // Only internal geometry and fixed labels enter this markup. No user or catalog text.
 const U=26, w=width*U, metal='#b3bbc4', shadow='#657381', ink='#182a3f', ivory='#f7f8f6';
 const rect=(x,y,a,b,fill,r=2,s='none')=>`<rect x="${x}" y="${y}" width="${a}" height="${b}" rx="${r}" fill="${fill}" stroke="${s}"/>`;
 const line=(d,s,sw=1)=>`<path d="${d}" stroke="${s}" fill="none" stroke-width="${sw}" stroke-linecap="round"/>`;
 const dot=(x,y,r,f,s='none')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${s}"/>`;
 const txt=(v,x,y,f=ink)=>`<text x="${x}" y="${y}" fill="${f}" font-family="system-ui,sans-serif" font-weight="800" text-anchor="middle" font-size="5">${v}</text>`;
 const screw=(x,y)=>dot(x,y,4.2,'#303b47',shadow)+dot(x,y,2.7,'#c7ab73')+line(`M${x-1.6} ${y-1.6}l3.2 3.2m0-3.2l-3.2 3.2`,'#594e3c',0.8);
 const pos=Array.from({length:poles},(_,i)=>(i+.5)*w/poles), center=w/2;
 if(['bus-com','bus-pe','bus-n'].includes(style)){
  const pe=style==='bus-pe', terminals=Array.from({length:6},(_,i)=>(i+1)*w/7);
  const plate=rect(1,23,w-2,39,pe?'#266043':style==='bus-n'?'#215dad':'#50647f',4,ink)+rect(4,31,w-8,20,'#cea754',3,'#765b35');
  return `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" viewBox="0 0 ${w} 86">${plate+terminals.map(x=>screw(x,41)).join('')}</svg>`;
 }
 const virtual=style.startsWith('virtual-'),added=style.startsWith('added-')&&Object.hasOwn(newArt,style.slice(6))?newArt[style.slice(6)]:null;
 const dark=style==='spd'||style==='contactor'||style==='hmi'||style==='plc';
 let b=rect(.65,1.5,w-1.3,83,'#d3d9df',3,shadow)+rect(2,2,w-4,78,dark?'#445369':ivory,2)+rect(2,17,w-4,52,dark?'#324254':'#e9edf0',2)+rect(2,21,w-4,44,dark?'#52657c':'#f9faf9',2)+line(`M3 19H${w-3}M3 67H${w-3}`,metal);
 if(!virtual)for(const x of pos)b+=screw(x,10)+screw(x,75);
 const switches={breaker:'#bd302d',rcd:'#304c6f',isolator:'#252f3c'};
 if(added){
   b+=rect(3,23,w-6,9,added[1],1)+txt(added[0],center,29,'#fff')+rect(4,36,w-8,20,'#203044',2);
   if(added[1]==='#08798a'){
    b+=line(`M${w*.22} 45 Q${w*.29} 38 ${w*.36} 45 T${w*.50} 45 M${w*.60} 42H${w*.80} M${w*.60} 48H${w*.80}`,'#8fe0dc',1.8);
   }else{
    for(let i=0;i<4;i++)b+=rect(w*.18+i*w*.17,41,w*.10,8,'#9cc8c2',1);
   }
   b+=dot(w-7,61,1.8,'#48a674');
 }else if(Object.hasOwn(switches,style)){
   b+=rect(3,25,w-6,5,switches[style],1);
   for(const x of pos)b+=rect(x-6,38,12,23,ink,2)+rect(x-4.9,42,9.8,14,switches[style],1)+line(`M${x-3.5} 43H${x+3.5}`,'#ffecdf',.9);
   if(poles>1)b+=rect(pos[0]-5,52,pos.at(-1)-pos[0]+10,4,switches[style],.8);
   if(style==='rcd')b+=rect(w-10,32,6,5,'#ecc45b',1)+txt('T',w-7,36);
 }else if(style==='fuse'){
   for(const x of pos)b+=rect(x-8,28,16,34,'#bfc9d3',2,shadow)+rect(x-5,33,10,19,'#ea8940',2)+rect(x-2.6,36,5.2,13,'#fff0cd',1)+line(`M${x-2} 57H${x+2}`,shadow,2);
 }else if(style==='spd'){
   for(const x of pos)b+=rect(x-7,28,14,32,'#d75242',1)+rect(x-4,33,8,7,'#102537',1)+dot(x,36.5,2,'#a5e0a9')+txt('SPD',x,53,'#fff');
 }else if(style==='terminal'||style==='distribution'){
   b+=rect(4,23,w-8,40,'#d6a957',2,'#97733a')+rect(7,29,w-14,28,ink,2);
   for(const x of pos)b+=screw(x,36)+screw(x,49);
   if(style==='distribution')b+=line(`M7 43H${w-7}`,'#d7b678',2);
 }else if(style==='meter'||style==='hmi'||style==='timer'){
   b+=rect(4,26,w-8,26,ink,3)+rect(7,29,w-14,20,'#b8e4de',1)+txt(style==='timer'?'00:00':style==='hmi'?'HMI':'000.0',center,42);
   for(const dx of [-5,5])b+=dot(center+dx,58,2.1,'#426282');
 }else if(style==='psu'||style==='plc'||style==='contactor'){
   for(let j=0;j<4;j++)b+=line(`M${w*.2} ${29+4*j}H${w*.8}`,dark?'#182a3f':metal,2);
   b+=rect(6,48,w-12,11,dark?'#14263a':'#d7e5ed')+dot(w-11,53.5,2.6,'#49ae67')+
     txt(style==='psu'?'DC':style==='plc'?'PLC':'CONTACT',center-2,56,dark?'#fff':ink);
 }else if(style==='relay'||style==='lamp'){
   b+=rect(4,28,w-8,34,style==='relay'?'#9ebedc':'#e6e9e9',3,shadow);
   b+=style==='lamp'?dot(center,44,7,'#93c69a','#456e4e')+dot(center-2,42,2,'#d4f4ce'):rect(center-5,34,10,14,'#536782')+dot(center,55,2,'#dc7949');
 }else{
   const symbols={'virtual-AC':'AC 1φ','virtual-3PH':'AC 3φ','virtual-SRC':'DC','virtual-SW':'SW','virtual-PROT':'PROT','virtual-RELAY':'NO','virtual-LOAD':'Ω','virtual-LAMP':'LAMP','virtual-CAP':'CAP','virtual-IND':'IND'};
   const label=Object.hasOwn(symbols,style)?symbols[style]:(virtual?'SIM':'DIN');
   b+=rect(4,31,w-8,24,virtual?'#d4edf4':'#e2e8ee',3,virtual?'#398398':metal)+txt(label,center,45,virtual?'#135269':ink);
 }
 return `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" viewBox="0 0 ${w} 86">${b}</svg>`;
}
