const key=x=>String(x??'').trim().toUpperCase();
export function photoIndex(photos){
 const exact=new Map(), families=new Map(), counts=new Map(),assets=new Set();
 for(const p of photos){
  if(!p.brand||!p.code||!p.src?.startsWith('./photos/')||!p.credit||!p.license||!p.licenseUrl||!p.source)continue;
  const id=p.exact?key(p.model??p.code):key(p.code);
  const target=p.exact?exact:families,k=key(p.brand)+'|'+id;
  if(target.has(k))continue;
  target.set(k,p);
  const asset=key(p.brand)+'|'+p.src;
  if(!assets.has(asset)){assets.add(asset);counts.set(p.brand,(counts.get(p.brand)??0)+1);}
 }
 const brands=[...counts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
 return {brands,best:brands[0]?.[0]??'',lookup({brand,code,model,representative=true,fallback=false}){
  if(!brand)return null;
  const b=key(brand)+'|';return (model&&exact.get(b+key(model)))||(representative&&families.get(b+key(code)))||(representative&&fallback&&brands.map(([name])=>families.get(key(name)+'|'+key(code))).find(Boolean))||null;
 }};
}
export function familyCode(type,width){
 if(/^MCB(?: |$)/.test(type)){
  const poles=/^MCB ([1-4])P(?: |$)/.exec(type)?.[1];
  const n=Number(poles??width??1);return n===1?'MCB':'MCB '+n+'P';
 }
 if(/^RCD(?: |$)/.test(type))return 'RCD '+Number(/^RCD ([24])P(?: |$)/.exec(type)?.[1]??width??2)+'P';
 if(/^RCBO(?: |$)/.test(type))return 'RCBO';
 if(/^ISW(?: |$)/.test(type)||type==='MAIN')return 'ISW '+Number(/^ISW ([1-4])P(?: |$)/.exec(type)?.[1]??width??2)+'P';
 if(/^PSU(?: |$)/.test(type))return 'PSU';
 return type;
}
