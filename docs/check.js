(function(root,factory){const v=factory();if(typeof module==='object')module.exports=v;else root.WireCheck=v})(globalThis,()=>{
 const roles=['','L1','L2','L3','N','PE'];
 const norm=v=>String(v??'').trim().normalize('NFC').toUpperCase().replace(/^[-–]$/,'−');
 function check(devices,links){
  const ds=new Map(devices.map(d=>[d.id,d.label||d.type])), parent=new Map(), terminal=new Map(), edges=new Set(), findings=[], seen=new Set();let unknown=0;
  const types=new Map(devices.map(d=>[d.id,d.type]));
  function find(k){let s=k;while(parent.get(s)!==s)s=parent.get(s);while(k!==s){const n=parent.get(k);parent.set(k,s);k=n}return s}
  function endpoint(id,port,role,fallback){
   const t=norm(port), k=JSON.stringify(t?[id,t]:[id,null,fallback]);if(!t)unknown++;
   if(!parent.has(k)){parent.set(k,k);terminal.set(k,{name:ds.get(id)+(t?' / '+t:' / ?'),roles:new Set()})}
   if(role&&roles.includes(role))terminal.get(k).roles.add(role);
   const type=types.get(id), inferred=type==='SIM SRC'&&['+','−'].includes(t)?'DC '+t:
    type==='SIM AC'&&['L','N'].includes(t)?(t==='L'?'L1':'N'):
    type==='SIM 3PH'&&['L1','L2','L3','N'].includes(t)?t:null;
   if(inferred)terminal.get(k).roles.add(inferred);
   return k;
  }
  links.forEach((l,i)=>{
   if(!ds.has(l.a)||!ds.has(l.b)){findings.push({level:'error',text:'Σύνδεση '+(i+1)+': λείπει εξάρτημα.'});return}
   seen.add(l.a);seen.add(l.b);
   const a=endpoint(l.a,l.portA,l.roleA,'a'+i),b=endpoint(l.b,l.portB,l.roleB,'b'+i);
   if(a===b)findings.push({level:'review',text:'Σύνδεση '+(i+1)+': ίδιος ακροδέκτης στα δύο άκρα.'});
   const pair=JSON.stringify([a,b].sort());if(edges.has(pair))findings.push({level:'review',text:'Σύνδεση '+(i+1)+': δεύτερος αγωγός στο ίδιο ζεύγος ακροδεκτών.'});edges.add(pair);
   parent.set(find(a),find(b));
  });
  const nets=new Map();for(const [k,t] of terminal){const key=find(k), n=nets.get(key)??{names:[],roles:new Set()};n.names.push(t.name);for(const r of t.roles)n.roles.add(r);nets.set(key,n)}
  let untyped=0;
  for(const n of nets.values()){
   const r=[...n.roles].sort();if(!r.length)untyped++;
   if(r.length>1){
    const bond=r.length===2&&r.includes('N')&&r.includes('PE');
    findings.push({level:bond?'review':'error',text:(bond?'Σύνδεση N–PE προς επιβεβαίωση':'Πιθανό βραχυκύκλωμα στο σχέδιο: '+r.join(' ↔ '))+' · '+n.names.slice(0,8).join(', ')});
   }
  }
  if(unknown)findings.push({level:'review',text:unknown+' άκρα χωρίς ετικέτα ακροδέκτη. Δεν θεωρήθηκαν συνδεδεμένα μεταξύ τους μέσα στο εξάρτημα.'});
  if(untyped)findings.push({level:'review',text:untyped+' δίκτυα χωρίς δηλωμένο L1/L2/L3/N/PE. Δεν αξιολογήθηκαν για σύγκρουση δυναμικού.'});
  const idle=devices.filter(d=>!seen.has(d.id));if(idle.length)findings.push({level:'review',text:idle.length+' εξαρτήματα χωρίς καταχωρισμένο καλώδιο. Μπορεί να είναι σκόπιμο.'});
  return {findings,unknown,untyped,netCount:nets.size,linkCount:links.length};
 }
 function path(devices,links,a,b){
  if(!a||!b||a===b)return null;
  const ids=new Set(devices.map(d=>d.id)),adj=new Map();
  for(const l of links){if(!ids.has(l.a)||!ids.has(l.b)||!norm(l.portA)||!norm(l.portB))continue;
   const x=JSON.stringify([l.a,norm(l.portA)]),y=JSON.stringify([l.b,norm(l.portB)]);
   if(!adj.has(x))adj.set(x,[]);if(!adj.has(y))adj.set(y,[]);adj.get(x).push(y);adj.get(y).push(x);
  }
  const endpoint=k=>{try{const x=JSON.parse(k);return Array.isArray(x)&&x.length===2&&ids.has(x[0])&&!!norm(x[1]);}catch{return false;}};
  if(!endpoint(a)||!endpoint(b))return null;
  if(!adj.has(a)||!adj.has(b))return false;
  const seen=new Set([a]),queue=[a];for(let i=0;i<queue.length;i++){if(queue[i]===b)return true;for(const next of adj.get(queue[i]))if(!seen.has(next)){seen.add(next);queue.push(next)}}
  return false;
 }
 return {check,roles,path,norm};
});
