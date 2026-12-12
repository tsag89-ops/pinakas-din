(function(root,factory){const v=factory(typeof module==='object'?require('./bus.js'):root.DINBus);if(typeof module==='object')module.exports=v;else root.WireCheck=v})(globalThis,(bus)=>{
 const roles=['','L1','L2','L3','N','PE'];
 const palette=Object.freeze({L1:'brown',L2:'black',L3:'gray',N:'blue',PE:'earth','DC +':'red','DC −':'black'});
 const norm=v=>String(v??'').trim().normalize('NFC').toUpperCase().replace(/^[-–]$/,'−');
 function check(devices,links,portPolicy){
  const ds=new Map(devices.map(d=>[d.id,d.label||d.type])), parent=new Map(), terminal=new Map(), edges=new Set(), findings=[], seen=new Set();let unknown=0;
  const types=new Map(devices.map(d=>[d.id,d.type])), parts=new Map(devices.map(d=>[d.id,d]));
  const unverified=new Set(), conflicts=new Map(), terminalIssues=new Map();
  function find(k){let s=k;while(parent.get(s)!==s)s=parent.get(s);while(k!==s){const n=parent.get(k);parent.set(k,s);k=n}return s}
  function endpoint(id,port,role,fallback){
   const t=norm(port), k=JSON.stringify(t?[id,t]:[id,null,fallback]);if(!t)unknown++;
   if(!parent.has(k)){parent.set(k,k);terminal.set(k,{name:ds.get(id)+(t?' / '+t:' / ?'),roles:new Set()})}
   if(role&&roles.includes(role))terminal.get(k).roles.add(role);
   const type=types.get(id), inferred=bus.get(type)?.role||(type==='SIM SRC'&&['+','−'].includes(t)?'DC '+t:
    type==='SIM AC'&&['L','N'].includes(t)?(t==='L'?'L1':'N'):
    type==='SIM 3PH'&&['L1','L2','L3','N'].includes(t)?t:portPolicy?.(parts.get(id))?.roles?.[t]);
   if(inferred)terminal.get(k).roles.add(inferred);
   return k;
  }
  const firstBarEndpoint=new Map(),linkEnds=new Map();
  links.forEach((l,i)=>{
   if(!ds.has(l.a)||!ds.has(l.b)){findings.push({level:'error',text:'Σύνδεση '+(i+1)+': λείπει εξάρτημα.'});return}
   for(const [id,port] of [[l.a,l.portA],[l.b,l.portB]]){
    const d=parts.get(id), bar=bus.get(d.type), spec=portPolicy?.(d), t=norm(port);
    const allowed=bar?.ports??spec?.ports;
    if(allowed&&!allowed.some(x=>norm(x)===t)){
     const issue={level:'error',text:'Άγνωστος ακροδέκτης στο σχέδιο: '+(d.label||d.type)+' / '+(t||'(κενό)')+'.'};
     if(!terminalIssues.has(l))terminalIssues.set(l,issue);
     findings.push(issue);
     if(bar)continue;
    }
    if(!bar&&!spec?.virtual)unverified.add(ds.get(id));
   }
   if([[l.a,l.portA],[l.b,l.portB]].some(([id,t])=>{const b=bus.get(types.get(id));return b&&!b.ports.includes(norm(t));}))return;
   seen.add(l.a);seen.add(l.b);
   const a=endpoint(l.a,l.portA,l.roleA,'a'+i),b=endpoint(l.b,l.portB,l.roleB,'b'+i);
   if(a===b)findings.push({level:'review',text:'Σύνδεση '+(i+1)+': ίδιος ακροδέκτης στα δύο άκρα.'});
   const pair=JSON.stringify([a,b].sort());if(edges.has(pair))findings.push({level:'review',text:'Σύνδεση '+(i+1)+': δεύτερος αγωγός στο ίδιο ζεύγος ακροδεκτών.'});edges.add(pair);
   linkEnds.set(l,a);parent.set(find(a),find(b));
   for(const [id,k] of [[l.a,a],[l.b,b]])if(bus.get(types.get(id))){
    const old=firstBarEndpoint.get(id);if(old!==undefined)parent.set(find(k),find(old));else firstBarEndpoint.set(id,k);
   }
  });
  const nets=new Map();for(const [k,t] of terminal){const key=find(k), n=nets.get(key)??{names:[],roles:new Set()};n.names.push(t.name);for(const r of t.roles)n.roles.add(r);nets.set(key,n)}
  let untyped=0;
  for(const [key,n] of nets){
   const r=[...n.roles].sort();if(!r.length)untyped++;
   if(r.length>1){
    const bond=r.length===2&&r.includes('N')&&r.includes('PE');
    const issue={level:'error',text:(bond?'Απαγορευμένη γέφυρα N–PE στο σχέδιο':'Πιθανό βραχυκύκλωμα στο σχέδιο: '+r.join(' ↔ '))+' · '+n.names.slice(0,8).join(', ')};
    findings.push(issue);conflicts.set(key,issue);
   }
  }
  if(unknown)findings.push({level:'review',text:unknown+' άκρα χωρίς ετικέτα ακροδέκτη. Δεν θεωρήθηκαν συνδεδεμένα μεταξύ τους μέσα στο εξάρτημα.'});
  if(untyped)findings.push({level:'review',text:untyped+' δίκτυα χωρίς δηλωμένο L1/L2/L3/N/PE. Δεν αξιολογήθηκαν για σύγκρουση δυναμικού.'});
  const idle=devices.filter(d=>!seen.has(d.id));if(idle.length)findings.push({level:'review',text:idle.length+' εξαρτήματα χωρίς καταχωρισμένο καλώδιο. Μπορεί να είναι σκόπιμο.'});
  if(portPolicy&&unverified.size)findings.push({level:'review',text:'Μη επαληθευμένοι ακροδέκτες κατασκευαστή: '+[...unverified].slice(0,8).join(', ')+(unverified.size>8?'…':'.')});
  const colors=new Map(), blocked=new Map(terminalIssues);
  for(const l of links){
   const key=linkEnds.get(l), roles=key===undefined?null:nets.get(find(key))?.roles;
   const role=roles?.size===1?[...roles][0]:null, expected=role?palette[role]:null;
   colors.set(l,{color:l.autoColor?(expected??'unassigned'):l.color,role,conflict:(roles?.size??0)>1});
   if(key!==undefined&&conflicts.has(find(key))&&!blocked.has(l))blocked.set(l,conflicts.get(find(key)));
   if(!l.autoColor&&expected&&l.color!==expected)findings.push({level:'review',text:'Χειροκίνητο χρώμα διαφορετικό από την παλέτα σχεδίου · '+role+' · '+ds.get(l.a)+' ↔ '+ds.get(l.b)+'.'});
  }
  return {findings,unknown,untyped,netCount:nets.size,linkCount:links.length,colors,blocked};
 }
 function path(devices,links,a,b){
  if(!a||!b||a===b)return null;
  const ids=new Map(devices.map(d=>[d.id,d.type])),adj=new Map();
  const validPort=(id,t)=>!!norm(t)&&(!bus.get(ids.get(id))||bus.get(ids.get(id)).ports.includes(norm(t)));
  function connect(x,y){if(!adj.has(x))adj.set(x,[]);if(!adj.has(y))adj.set(y,[]);adj.get(x).push(y);adj.get(y).push(x);}
  bus.connect(devices,(id,t)=>JSON.stringify([id,t]),connect);
  for(const l of links){if(!ids.has(l.a)||!ids.has(l.b)||!validPort(l.a,l.portA)||!validPort(l.b,l.portB))continue;
   const x=JSON.stringify([l.a,norm(l.portA)]),y=JSON.stringify([l.b,norm(l.portB)]);
   connect(x,y);
  }
  const endpoint=k=>{try{const x=JSON.parse(k);return Array.isArray(x)&&x.length===2&&ids.has(x[0])&&validPort(x[0],x[1]);}catch{return false;}};
  if(!endpoint(a)||!endpoint(b))return null;
  if(!adj.has(a)||!adj.has(b))return false;
  const seen=new Set([a]),queue=[a];for(let i=0;i<queue.length;i++){if(queue[i]===b)return true;for(const next of adj.get(queue[i]))if(!seen.has(next)){seen.add(next);queue.push(next)}}
  return false;
 }
 function validateLink(devices,otherLinks,link,portPolicy){
  if(!norm(link.portA)||!norm(link.portB))return {level:'error',text:'Διάλεξε έναν ακροδέκτη σε κάθε άκρο.'};
  if(link.a===link.b&&norm(link.portA)===norm(link.portB))return {level:'error',text:'Διάλεξε δύο διαφορετικούς ακροδέκτες.'};
  for(const id of [link.a,link.b])if(!devices.some(d=>d.id===id))return {level:'error',text:'Λείπει εξάρτημα.'};
  return check(devices,[...otherLinks,link],portPolicy).blocked.get(link)??null;
 }
 return {check,validateLink,roles,path,norm};
});
