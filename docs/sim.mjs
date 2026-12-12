import * as busModule from './bus.js?v=panel1';
const bus=busModule.default??globalThis.DINBus;
import {analyzeCircuit} from './vendor/ocl-solver.mjs';
import {acTypes,runAC,mag} from './ac.mjs?v=bars1';

export const types={...acTypes,...bus.bars,
 'SIM SRC':{name:'Εικονική πηγή DC',ports:['+','−'],w:2},
 'SIM SW':{name:'Εικονικός διακόπτης',ports:['A','B'],w:2},
 'SIM BR':{name:'Εικονική προστασία',ports:['A','B'],w:2},
 'SIM REL':{name:'Εικονικό ρελέ ΝΟ',ports:['A1','A2','COM','NO'],w:3},
 'SIM LOAD':{name:'Εικονικό ωμικό φορτίο',ports:['A','B'],w:2},
 'SIM LAMP':{name:'Εικονική λυχνία',ports:['A','B'],w:2}
};
const canon=s=>String(s??'').trim().normalize('NFC').toUpperCase().replace(/^[-–]$/,'−');
const nkey=(id,p)=>JSON.stringify([id,canon(p)]);
const fail=(code,message)=>({ok:false,code,message,states:{},tripped:[]});
function limit(value,fallback,min,max){const n=Number(value);return Number.isFinite(n)&&n>=min&&n<=max?n:fallback;}
export function voltageBetween(result,a,b){if(!result?.ok||!result.nodes||!Object.hasOwn(result.nodes,a)||!Object.hasOwn(result.nodes,b)||a===b)return null;const x=result.nodes[a],y=result.nodes[b];return result.mode==='dc'?x[0]-y[0]:mag([x[0]-y[0],x[1]-y[1]]);}
export function run(p,controls={}){
 if(p.devices.some(d=>['SIM AC','SIM 3PH'].includes(d.type)))return runAC(p,controls,types,bus);
 if(p.devices.some(d=>['SIM CAP','SIM IND','SIM 3BR'].includes(d.type)))return fail('unsupported','Τα εικονικά εξαρτήματα AC χρειάζονται κύκλωμα AC.');
 const ds=p.devices.filter(d=>Object.hasOwn(types,d.type)), byId=new Map(ds.map(d=>[d.id,d])), parent=new Map();
 if(!ds.length)return fail('empty','Πρόσθεσε τα εξαρτήματα από την κατηγορία «Προσομοίωση DC».');
 if(ds.length>24)return fail('size','Μέχρι 24 εικονικά εξαρτήματα ανά προσομοίωση.');
 const source=ds.filter(d=>d.type==='SIM SRC');
 if(source.length!==1)return fail('sources','Χρειάζεται ακριβώς μία εικονική πηγή DC.');
 const src=source[0], volts=limit(controls.volts,controls.volts===undefined?12:NaN,0,600);if(!Number.isFinite(volts))return fail('range','Η εικονική τάση DC πρέπει να είναι 0–600 V.');
 const plus=nkey(src.id,'+'),minus=nkey(src.id,'−');
 for(const d of ds)for(const p of types[d.type].ports){const k=nkey(d.id,p);parent.set(k,k);}
 function find(k){const a=parent.get(k);if(a!==k)parent.set(k,find(a));return parent.get(k);}
 bus.connect(ds,nkey,(x,y)=>parent.set(find(x),find(y)));
 for(const l of p.links){
  const a=byId.has(l.a),b=byId.has(l.b);if(!a&&!b)continue;
  if(!a||!b)return fail('unsupported','Εικονικό εξάρτημα συνδέθηκε με μη προσομοιώσιμο εξάρτημα. Χρησιμοποίησε μόνο εικονικά εξαρτήματα στο κύκλωμα DC.');
  if(l.roleA||l.roleB)return fail('mains','Η προσομοίωση DC δεν χρησιμοποιεί δηλώσεις δικτύου L1/L2/L3/N/PE. Χρησιμοποίησε το ξεχωριστό εργαλείο ελέγχου καλωδίων για αυτές.');
  const x=nkey(l.a,l.portA),y=nkey(l.b,l.portB);
  if(!parent.has(x)||!parent.has(y))return fail('terminal','Μία σύνδεση έχει άγνωστο ακροδέκτη. Χρησιμοποίησε τους ακροδέκτες στην επάνω προβολή.');
  parent.set(find(x),find(y));
 }
 if(find(plus)===find(minus))return fail('short','Άμεσο βραχυκύκλωμα στους πόλους της εικονικής πηγής. Δεν υπολογίζεται ρεύμα.');
 const relay=new Set(),tripped=new Set((controls.tripped??[]).filter(s=>byId.get(s)?.type==='SIM BR')),newTrips=new Set();
 const allRoots=[...new Set([...parent.keys()].map(find))], ground=find(minus);
 for(let pass=0;pass<20;pass++){
  const specs=[];const add=(d,part,kind,value,a,b)=>{const s={id:'s'+specs.length,type:kind,value,d:d.id,part,a:find(nkey(d.id,a)),b:find(nkey(d.id,b))};specs.push(s)};
  for(const d of ds){
   if(d.type==='SIM SRC')add(d,'source','voltage',volts,'+','−');
   if(d.type==='SIM SW'&&controls.switches?.[d.id]===true)add(d,'contact','resistor',.05,'A','B');
   if(d.type==='SIM BR'&&!tripped.has(d.id))add(d,'contact','resistor',.05,'A','B');
   if(d.type==='SIM REL'){const rated=limit(controls.coils?.[d.id],12,1,600);add(d,'coil','resistor',rated*rated/.36,'A1','A2');if(relay.has(d.id))add(d,'contact','resistor',.05,'COM','NO')}
   if(d.type==='SIM LOAD')add(d,'load','resistor',limit(controls.loads?.[d.id],100,1,1000000),'A','B');
   if(d.type==='SIM LAMP')add(d,'lamp','resistor',240,'A','B');
  }
  // Stabilize floating DC islands for the upstream idealized solver. These numerical ties
  // are not user wires and are excluded from the visible current/status.
  for(const root of allRoots)if(root!==ground)specs.push({id:'s'+specs.length,type:'resistor',value:1e8,part:'numeric',a:root,b:ground});
  const ends=new Map(),wires=[];for(const c of specs)for(const [terminal,k] of [[0,c.a],[1,c.b]]){const pin={id:c.id,terminal};if(ends.has(k))wires.push({from:ends.get(k),to:pin});else ends.set(k,pin);}
  const solved=analyzeCircuit(specs,wires);
  if(!Object.keys(solved.components??{}).length)return fail('unsolved','Το μοντέλο δεν έχει αριθμητική λύση. Έλεγξε πηγή και συνδέσεις.');
  const parts=new Map(),num=x=>Math.abs(x)<.000001?0:x;
  for(const s of specs)if(s.part!=='numeric'){const r=solved.components[s.id];parts.set(JSON.stringify([s.d,s.part]),{voltage:num(r.voltage),current:num(r.current),power:num(r.power)});}
  const at=(d,k)=>parts.get(JSON.stringify([d.id,k]))??null;
  let changed=false,signalChanged=false;
  for(const d of ds.filter(d=>d.type==='SIM BR'&&!tripped.has(d.id))){const amps=Math.abs(at(d,'contact')?.current??0);const threshold=limit(controls.limits?.[d.id],.2,.01,100);if(amps>threshold+1e-8){tripped.add(d.id);newTrips.add(d.id);changed=true}}
  // Re-solve after protection opens before evaluating coil pickup.
  if(changed)continue;
  for(const d of ds.filter(d=>d.type==='SIM REL')){const abs=Math.abs(at(d,'coil')?.voltage??0),on=relay.has(d.id),rated=limit(controls.coils?.[d.id],12,1,600),next=abs>=rated*(on?.35:.67);if(on!==next){if(next)relay.add(d.id);else relay.delete(d.id);signalChanged=true}}
  if(signalChanged)continue;
  const states=Object.create(null);for(const d of ds){
   const kind=d.type,status=kind==='SIM SRC'?'source':kind==='SIM SW'?(at(d,'contact')?'closed':'open'):kind==='SIM BR'?(tripped.has(d.id)?'tripped':'closed'):kind==='SIM REL'?(relay.has(d.id)?'engaged':'released'):kind==='SIM LAMP'?(Math.abs(at(d,'lamp')?.current??0)>=.01?'lit':'unlit'):'load';
   states[d.id]={status,reading:at(d,'coil')??at(d,'lamp')??at(d,'load')??at(d,'contact')??at(d,'source')};
  }
  const reachable=new Set([ground,find(plus)]), nodes=Object.create(null), values=new Map([[ground,0]]);
  for(let i=0;i<specs.length;i++)for(const b of specs){if(b.part!=='numeric'&&(reachable.has(b.a)||reachable.has(b.b))){reachable.add(b.a);reachable.add(b.b);}}
  for(const spec of specs)if(spec.part==='numeric')values.set(spec.a,solved.components[spec.id].voltage);
  for(const k of parent.keys())if(reachable.has(find(k)))nodes[k]=[values.get(find(k)),0];
  // Sum physical branches at the source terminal; exclude numerical bleeders.
  const sourceNet=find(plus);
  let current=0;for(const b of specs){if(b.part==='source'||b.part==='numeric')continue;const i=(values.get(b.a)-values.get(b.b))/b.value;if(b.a===sourceNet)current+=i;if(b.b===sourceNet)current-=i;}
  const phaseCurrents=[{terminal:'+',voltage:volts,current,power:volts*current,reactive:0}];
  return {ok:true,mode:'dc',volts,states,nodes,phaseCurrents,tripped:[...tripped],newTrips:[...newTrips]};
 }
 return fail('unstable','Η εικονική κατάσταση δεν σταθεροποιήθηκε. Το μοντέλο δεν εμφανίζει τελικές ενδείξεις.');
}
