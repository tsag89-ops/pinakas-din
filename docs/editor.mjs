const clone=value=>JSON.parse(JSON.stringify(value));
export function editHistory(limit=35){
 let past=[],future=[];
 return {push(p){past.push(clone(p));if(past.length>limit)past.shift();future=[];},
  undo(p){if(!past.length)return null;future.push(clone(p));return past.pop();},
  redo(p){if(!future.length)return null;past.push(clone(p));return future.pop();},
  reset(){past=[];future=[];},get canUndo(){return past.length>0;},get canRedo(){return future.length>0;}};
}
// Stable graph layout based on declared inter-device links, not rail positions.
export function layoutSchematic(devices,links){
 const rank=(a,b)=>a.r-b.r||a.s-b.s||a.id.localeCompare(b.id);
 const ordered=[...devices].sort(rank), byId=new Map(ordered.map(d=>[d.id,d])), adj=new Map(ordered.map(d=>[d.id,new Set()]));
 const edges=links.filter(l=>byId.has(l.a)&&byId.has(l.b));
 for(const l of edges){adj.get(l.a).add(l.b);adj.get(l.b).add(l.a);}
 const starts=[...ordered.filter(d=>['SIM SRC','SIM AC','SIM 3PH','MAIN'].includes(d.type)),...ordered],pos=new Map(),layers=new Map();let island=0;
 for(const d of starts){
  if(pos.has(d.id))continue;
  const queue=[[d.id,0]];pos.set(d.id,{island,depth:0});
  for(let i=0;i<queue.length;i++){
   const [id,depth]=queue[i];const row=layers.get(depth)??[];
   pos.get(id).row=row.length;row.push(id);layers.set(depth,row);
   for(const to of [...adj.get(id)].sort((a,b)=>rank(byId.get(a),byId.get(b))))if(!pos.has(to)){pos.set(to,{island,depth:depth+1});queue.push([to,depth+1]);}
  }
  island++;
 }
 return {ordered,edges,pos,depth:Math.max(1,layers.size),rows:Math.max(1,...[...layers.values()].map(x=>x.length)),islands:island};
}

// An explicit target must succeed exactly or fail; never silently use the first gap.
export function placement(model,project,width,target){
 if(!Number.isInteger(width)||width<1)return null;
 if(target==null)return model.first(project,width);
 return model.fits(project,target.r,target.s,width)?{r:target.r,s:target.s}:null;
}
