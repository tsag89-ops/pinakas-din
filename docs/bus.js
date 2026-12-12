(function(root,factory){const v=factory();if(typeof module==='object')module.exports=v;else root.DINBus=v})(globalThis,()=>{
 const terminals=Object.freeze(['T1','T2','T3','T4','T5','T6']);
 const bars=Object.freeze({
  'BUS-COM':Object.freeze({name:'Κοινή μπάρα',short:'COM',w:4,ports:terminals,role:''}),
  'BUS-N':Object.freeze({name:'Μπάρα ουδετέρου N',short:'N',w:4,ports:terminals,role:'N'}),
  'BUS-PE':Object.freeze({name:'Μπάρα γείωσης PE',short:'PE',w:4,ports:terminals,role:'PE'})
 });
 const get=type=>Object.hasOwn(bars,type)?bars[type]:null;
 function connect(devices,key,join){for(const d of devices){const bar=get(d.type);if(bar)for(const t of bar.ports.slice(1))join(key(d.id,bar.ports[0]),key(d.id,t));}}
 return Object.freeze({bars,get,connect});
});
