import {solveLinear} from './vendor/ocl-solver.mjs';

export const acTypes={
 'SIM AC':{name:'Εικονική πηγή AC 1φ',ports:['L','N'],w:2},
 'SIM 3PH':{name:'Εικονική πηγή AC 3φ',ports:['L1','L2','L3','N'],w:4},
 'SIM CAP':{name:'Εικονικός πυκνωτής AC',ports:['A','B'],w:2},
 'SIM IND':{name:'Εικονικό πηνίο AC',ports:['A','B'],w:2},
 'SIM 3BR':{name:'Εικονική προστασία AC 3 πόλων',ports:['L1','T1','L2','T2','L3','T3'],w:4}
};
const polar=(r,a)=>[r*Math.cos(a),r*Math.sin(a)];
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]];
const mul=(a,b)=>[a[0]*b[0]-a[1]*b[1],a[0]*b[1]+a[1]*b[0]];
const conj=a=>[a[0],-a[1]];
export const mag=a=>Math.hypot(...a);
const z=()=>[0,0], rad=a=>a*Math.PI/180;
const bounded=(x,d,a,b)=>Number.isFinite(Number(x))&&x!==''&&Number(x)>=a&&Number(x)<=b?Number(x):d;
const fail=(code,message)=>({ok:false,code,message,states:{},tripped:[]});
const canon=s=>String(s??'').trim().normalize('NFC').toUpperCase();
export const key=(id,t)=>JSON.stringify([id,canon(t)]);
export function runAC(project,ctl,types,bus){
 const ds=project.devices.filter(d=>Object.hasOwn(types,d.type)), ids=new Map(ds.map(d=>[d.id,d]));
 const srcs=ds.filter(d=>['SIM AC','SIM 3PH','SIM SRC'].includes(d.type));
 if(srcs.length!==1||srcs[0].type==='SIM SRC')return fail('sources','Χρειάζεται μία μόνο εικονική πηγή AC. Μην αναμειγνύεις πηγές AC και DC.');
 if(ds.length>24)return fail('size','Μέχρι 24 εικονικά εξαρτήματα ανά προσομοίωση.');
 const source=srcs[0], three=source.type==='SIM 3PH', hz=bounded(ctl.hz,ctl.hz===undefined?50:NaN,1,400);
 const volts=bounded(ctl.volts,ctl.volts===undefined?(three?400:230):NaN,1,600);
 if(!Number.isFinite(volts)||!Number.isFinite(hz))return fail('range','Η προσομοίωση AC δέχεται 1–600 V RMS και 1–400 Hz.');
 const ln=three?volts/Math.sqrt(3):volts, w=2*Math.PI*hz;
 const parent=new Map();for(const d of ds)for(const t of types[d.type].ports){const k=key(d.id,t);parent.set(k,k);}
 function find(k){const a=parent.get(k);if(a!==k)parent.set(k,find(a));return parent.get(k);}
 bus?.connect(ds,key,(x,y)=>parent.set(find(x),find(y)));
 for(const l of project.links){
  const a=ids.has(l.a),b=ids.has(l.b);if(!a&&!b)continue;
  if(!a||!b)return fail('unsupported','Εικονικό εξάρτημα συνδέθηκε με μη προσομοιώσιμο εξάρτημα.');
  const x=key(l.a,l.portA),y=key(l.b,l.portB);
  if(!parent.has(x)||!parent.has(y))return fail('terminal','Μία σύνδεση έχει άγνωστο ακροδέκτη. Χρησιμοποίησε τους ακροδέκτες στην επάνω προβολή.');
  parent.set(find(x),find(y));
 }
 const root=(d,t)=>find(key(d.id,t)), sourceTerminals=three?[['L1',0],['L2',-120],['L3',120],['N',null]]:[['L',0],['N',null]];
 const fixed=new Map();
 for(const [t,p] of sourceTerminals){const n=root(source,t);if(fixed.has(n))return fail('short','Άμεσο βραχυκύκλωμα μεταξύ ακροδεκτών της εικονικής πηγής. Δεν υπολογίζεται πραγματικό ρεύμα σφάλματος.');fixed.set(n,p===null?z():polar(ln,rad(p)));}
 const floating=[...new Set([...parent.keys()].map(find))].filter(k=>!fixed.has(k)), index=new Map(floating.map((k,i)=>[k,i]));
 const relay=new Set(), trip=new Set((ctl.tripped??[]).filter(id=>['SIM BR','SIM 3BR'].includes(ids.get(id)?.type))), fresh=new Set();
 for(let pass=0;pass<20;pass++){
  const branches=[];
  const branch=(d,part,a,b,y)=>branches.push({id:d.id,part,a:root(d,a),b:root(d,b),y});
  const res=(d,part,a,b,r)=>branch(d,part,a,b,[1/r,0]);
  for(const d of ds){
   if(d.type==='SIM SW'&&ctl.switches?.[d.id])res(d,'contact','A','B',.05);
   if(d.type==='SIM BR'&&!trip.has(d.id))res(d,'contact','A','B',.05);
   if(d.type==='SIM 3BR'&&!trip.has(d.id))for(let j=1;j<=3;j++)res(d,'pole'+j,'L'+j,'T'+j,.05);
   if(d.type==='SIM REL'){
    const rated=bounded(ctl.coils?.[d.id],12,1,600);
    res(d,'coil','A1','A2',rated*rated/.36);
    if(relay.has(d.id))res(d,'contact','COM','NO',.05);
   }
   if(d.type==='SIM LOAD')res(d,'load','A','B',bounded(ctl.loads?.[d.id],100,1,1000000));
   if(d.type==='SIM LAMP')res(d,'lamp','A','B',240);
   if(d.type==='SIM CAP')branch(d,'load','A','B',[0,w*bounded(ctl.caps?.[d.id],10,.01,10000)*1e-6]);
   if(d.type==='SIM IND')branch(d,'load','A','B',[0,-1/(w*bounded(ctl.inds?.[d.id],100,.01,100000)*1e-3)]);
  }
  const n=floating.length,Y=Array.from({length:n},()=>Array.from({length:n},z)),rhs=Array.from({length:n},z);
  // Tiny reference conductance prevents an isolated island making the entire solve singular.
  // Such islands are never displayed as valid voltages; the branch-connectivity walk below checks that separately.
  for(let i=0;i<n;i++)Y[i][i]=[1e-9,0];
  const stamp=(a,b,y)=>{
   if(!index.has(a))return;const i=index.get(a);Y[i][i]=add(Y[i][i],y);
   if(index.has(b)){const j=index.get(b);Y[i][j]=sub(Y[i][j],y);}
   else rhs[i]=add(rhs[i],mul(y,fixed.get(b)));
  };
  for(const b of branches){stamp(b.a,b.b,b.y);stamp(b.b,b.a,b.y);}
  const matrix=Array.from({length:2*n},(_,i)=>Array.from({length:2*n},(_,j)=>{
   const [r,t]=Y[i%n][j%n];return i<n?(j<n?r:-t):(j<n?t:r);
  }));
  let x;try{x=solveLinear(matrix,[...rhs.map(v=>v[0]),...rhs.map(v=>v[1])]);}catch{return fail('unsolved','Το μοντέλο AC δεν έχει αξιόπιστη αριθμητική λύση.');}
  if(x.some(v=>!Number.isFinite(v)||Math.abs(v)>1e8))return fail('unsolved','Το μοντέλο AC έχει πολύ μεγάλες ιδανικές τιμές ή συντονισμό. Δεν εμφανίζονται ενδείξεις.');
  const voltage=a=>fixed.get(a)??[x[index.get(a)],x[n+index.get(a)]];
  const referenced=new Set(fixed.keys());for(let i=0;i<branches.length;i++)for(const b of branches){if(referenced.has(b.a)||referenced.has(b.b)){referenced.add(b.a);referenced.add(b.b);}}
  const reading=b=>{if(!referenced.has(b.a)||!referenced.has(b.b))return null;const v=sub(voltage(b.a),voltage(b.b)),i=mul(b.y,v),p=mul(v,conj(i));return {voltage:mag(v),current:mag(i),power:p[0],reactive:p[1]};};
  const calc=new Map(branches.map(b=>[key(b.id,b.part),reading(b)]));
  const at=(d,k)=>calc.get(key(d.id,k))??null;
  let changed=false;
  for(const d of ds.filter(d=>['SIM BR','SIM 3BR'].includes(d.type)&&!trip.has(d.id))){
   const vals=d.type==='SIM BR'?[at(d,'contact')]:[1,2,3].map(i=>at(d,'pole'+i));
   const lim=bounded(ctl.limits?.[d.id],.2,.01,100);
   if(vals.some(r=>r?.current>lim+1e-8)){trip.add(d.id);fresh.add(d.id);changed=true;}
  }
  if(changed)continue;
  for(const d of ds.filter(d=>d.type==='SIM REL')){
   const coil=at(d,'coil')?.voltage??0, on=relay.has(d.id), rated=bounded(ctl.coils?.[d.id],12,1,600), want=coil>=rated*(on?.35:.67);
   if(want!==on){if(want)relay.add(d.id);else relay.delete(d.id);changed=true;}
  }
  if(changed)continue;
  const states=Object.create(null), nodes=Object.create(null);
  for(const k of parent.keys()){const root=find(k);if(referenced.has(root))nodes[k]=voltage(root);}
  for(const d of ds){
   const t=d.type,status=d===source?'source':t==='SIM SW'?(ctl.switches?.[d.id]?'closed':'open'):['SIM BR','SIM 3BR'].includes(t)?(trip.has(d.id)?'tripped':'closed'):t==='SIM REL'?(relay.has(d.id)?'engaged':'released'):t==='SIM LAMP'?((at(d,'lamp')?.current??0)>=.01?'lit':'unlit'):'load';
   states[d.id]={status,reading:at(d,'coil')??at(d,'lamp')??at(d,'load')??at(d,'contact'),poles:t==='SIM 3BR'?[1,2,3].map(i=>at(d,'pole'+i)):null};
  }
  const phaseCurrents=sourceTerminals.map(([terminal])=>{
   const net=root(source,terminal), v=voltage(net);let i=z();
   for(const b of branches){if(b.a===net)i=add(i,mul(b.y,sub(v,voltage(b.b))));if(b.b===net)i=add(i,mul(b.y,sub(v,voltage(b.a))));}
   const [power,reactive]=mul(v,conj(i));return {terminal,voltage:mag(v),current:mag(i),power,reactive};
  });
  return {ok:true,mode:three?'ac3':'ac1',hz,volts,ln,states,nodes,phaseCurrents,tripped:[...trip],newTrips:[...fresh]};
 }
 return fail('unstable','Οι επαφές δεν σταθεροποιήθηκαν. Δεν εμφανίζονται τελικές ενδείξεις.');
}
