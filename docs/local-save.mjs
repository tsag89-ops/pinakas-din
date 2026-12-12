// One lock per existing localStorage workspace. The raw saved value doubles as its revision.
export function openLocalSave({key, storage, locks, validProject, empty, migrate, archiveId}) {
 const archivePrefix=key+':recovery:';
 let base=null, mode='ready', rawRecovery=null, initial=null, queue=Promise.resolve();
 let recovered=0;
 try {
  base=storage().getItem(key);
  if(base!==null){
   let data;
   try{data=JSON.parse(base);}catch{}
   const seen=new Set(), source=Array.isArray(data?.projects)?data.projects:null;
   const good=(source??[]).filter(project=>{
    if(!validProject(project)||seen.has(project.id))return false;
    seen.add(project.id);return true;
   });
   const active=seen.has(data?.active)?data.active:good[0]?.id;
   if(good.length)initial={projects:good.map(migrate),active};
   if(!source?.length||good.length!==source.length){mode='recovery';rawRecovery=base;recovered=good.length;}
  }
 }catch{mode='error';}
 if(!initial){const p=empty();initial={projects:[p],active:p.id};}
 const status=()=>mode==='ready'&&typeof locks?.request!=='function'?'unsupported':mode;
 const underLock=(fn)=>{
  const op=queue.then(()=>locks.request('DIN write '+key,{mode:'exclusive'},()=>fn(storage())));
  queue=op.catch(()=>{});return op;
 };
 const run=(snapshot,repair)=>underLock(disk=>{
  if(mode==='conflict'||(!repair&&mode==='recovery')||(repair&&mode!=='recovery'))return mode;
  if(mode==='error'&&base===null&&disk.getItem(key)!==null){mode='conflict';return mode;}
  if(disk.getItem(key)!==base){mode='conflict';return mode;}
  if(repair){
   // Reuse a completed archive if a previous attempt ran out of quota on the final write.
   let archived=archives(disk).find(name=>disk.getItem(name)===rawRecovery);
   if(archived===undefined){
    archived=archivePrefix+archiveId();
    disk.setItem(archived,rawRecovery);
   }
   if(disk.getItem(archived)!==rawRecovery)return 'error';
  }
  disk.setItem(key,snapshot);
  base=snapshot;mode='ready';rawRecovery=null;return 'saved';
 }).catch(()=> 'error');
 function save(snapshot){
  const current=status();
  if(current==='conflict'||current==='recovery'||current==='unsupported')return Promise.resolve(current);
  return run(snapshot,false);
 }
 function repair(snapshot){
  if(mode!=='recovery')return Promise.resolve(status());
  if(typeof locks?.request!=='function')return Promise.resolve('unsupported');
  return run(snapshot,true);
 }
 const archives=disk=>Array.from({length:disk.length},(_,i)=>disk.key(i)).filter(k=>k?.startsWith(archivePrefix)).sort();
 function raw(){
  if(rawRecovery!==null)return rawRecovery;
  try{
   const disk=storage();
   const k=archives(disk).at(-1);
   return k===undefined?null:disk.getItem(k);
  }catch{return null;}
 }
 return {initial,recovered,status,save,repair,raw};
}
