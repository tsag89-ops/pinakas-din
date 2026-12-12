export function estimateConverter({phase,acV,dcV,dcA,eff,pf,hours}){
 const between=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b;
 if(![1,3].includes(phase)||!between(acV,1,600)||!between(dcV,.1,600)||!between(dcA,0,1000)||!between(eff,.01,1)||!between(pf,.01,1)||!between(hours,0,24))return null;
 const outputW=dcV*dcA, inputW=outputW/eff, inputVA=inputW/pf;
 return {outputW,inputW,inputVA,inputA:inputVA/(acV*(phase===3?Math.sqrt(3):1)),lossW:inputW-outputW,inputWh:inputW*hours,outputWh:outputW*hours};
}

export function mountConverter(form,out){
 const nf=new Intl.NumberFormat('el-GR',{maximumFractionDigits:2});
 function render(){
  const v=id=>form.elements.namedItem(id).value;
  const n=id=>v(id)===''?NaN:Number(v(id));
  const result=estimateConverter({phase:n('phase'),acV:n('acV'),dcV:n('dcV'),dcA:n('dcA'),eff:n('eff')/100,pf:n('pf'),hours:n('hours')});
  if(!result){out.textContent='Έλεγξε ή συμπλήρωσε όλα τα πεδία.';return;}
  const val=(x,u)=>nf.format(x)+' '+u;
  out.textContent='Έξοδος '+val(result.outputW,'W DC')+' · Είσοδος '+val(result.inputW,'W AC')+' / '+val(result.inputVA,'VA')+' · '+val(result.inputA,'A ανά γραμμή')+' · Απώλειες '+val(result.lossW,'W')+' · '+val(result.inputWh,'Wh/ημέρα από AC')+' → '+val(result.outputWh,'Wh/ημέρα DC');
 }
 form.addEventListener('submit',e=>{e.preventDefault();render();});form.addEventListener('input',render);render();
}
