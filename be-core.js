(function(root){'use strict';
const C=typeof module!=='undefined'&&module.exports?require('./core.js'):root.FVGCore;
function error(t){const old=C.reviewError(t);if(old)return old;const tp=t.noBE2==='tp'||t.noBE3==='tp';const actual=t.outcome==='be'&&t.beMoved==='yes'&&C.num(t.beAppliedAtR)===1;const hit=t.reached1==='yes'||t.reached15==='yes'||tp||actual||t.returnAfter1Before2==='yes'||t.returnAfter1Before3==='yes';
 if(t.reached1==='no'&&(t.reached15==='yes'||tp||actual||t.returnAfter1Before2==='yes'||t.returnAfter1Before3==='yes'))return '1R indicato come non raggiunto, ma TP2/TP3 o BE applicato a 1R indicano il contrario.';
 if(t.returnAfter1Before2==='yes'&&t.returnAfter1Before3==='no')return 'Un ritorno a ingresso prima di 2R avviene anche prima di 3R.';
 for(const target of [2,3]){const back=t['returnAfter1Before'+target];if(back==='yes'&&t.reached1==='no')return 'Il ritorno dopo 1R richiede che 1R sia stato raggiunto.';if(back==='no'&&t['noBE'+target]==='sl'&&hit)return 'Dopo 1R, per raggiungere lo stop iniziale prima di TP'+target+' il prezzo deve ripassare dall’ingresso.';if(back==='no'&&actual&&C.num(t.rrTarget)!==null&&C.num(t.rrTarget)<=target)return 'Il BE reale a 1R prima del target contraddice il ritorno a ingresso indicato come assente.';}
 return '';
}
function evaluate(t,target){const invalid=error(t);if(invalid)return {state:'invalid',reason:invalid};const endpoint=t['noBE'+target];if(!['tp','sl'].includes(endpoint))return {state:'missing',reason:'Esito senza BE verso TP'+target+' non verificato'};
 const actual=t.outcome==='be'&&t.beMoved==='yes'&&C.num(t.beAppliedAtR)===1;
 const hit=t.reached1==='yes'||t.reached15==='yes'||t.noBE2==='tp'||t.noBE3==='tp'||actual||t.returnAfter1Before2==='yes'||t.returnAfter1Before3==='yes';
 const noBE=endpoint==='tp'?target:-1;
 if(!hit){if(t.reached1==='no')return {state:'valid',noBE,withBE:-1,delta:0,kind:'unchanged',basis:'1R non raggiunto prima dello stop iniziale'};return {state:'missing',reason:'Raggiungimento di 1R non verificato'};}
 let back=t['returnAfter1Before'+target];let basis='Percorso annotato';
 if(!['yes','no'].includes(back)){
  if(target===3&&t.returnAfter1Before2==='yes'){back='yes';basis='Ritorno verificato prima di 2R';}
  else if(target===2&&t.returnAfter1Before3==='no'){back='no';basis='Nessun ritorno verificato prima di 3R';}
  else if(endpoint==='sl'){back='yes';basis='1R raggiunto, poi stop iniziale prima del target';}
  else if(actual&&C.num(t.rrTarget)!==null&&C.num(t.rrTarget)<=target){back='yes';basis='BE reale applicato a 1R prima del target previsto';}
 }
 if(!['yes','no'].includes(back))return {state:'missing',reason:'Ritorno all’ingresso dopo 1R, prima di TP'+target+', non verificato'};
 const withBE=back==='yes'?0:target;return {state:'valid',noBE,withBE,delta:withBE-noBE,kind:back==='no'?'unchanged':endpoint==='sl'?'saved':'missed',basis};
}
function aggregate(rows){const valid=rows.filter(x=>x.result.state==='valid'),n=valid.length;let noBE=0,withBE=0,saved=0,missed=0,unchanged=0;for(const x of valid){const r=x.result;noBE+=r.noBE;withBE+=r.withBE;if(r.kind==='saved')saved++;else if(r.kind==='missed')missed++;else unchanged++;}return {n,noBE,withBE,delta:withBE-noBE,saved,missed,unchanged,avgNoBE:n?noBE/n:null,avgWithBE:n?withBE/n:null,avgDelta:n?(withBE-noBE)/n:null,missing:rows.filter(x=>x.result.state==='missing').length,invalid:rows.filter(x=>x.result.state==='invalid').length};}
function impact(items){const closed=items.filter(t=>t.status==='closed'&&['win','loss','be'].includes(t.outcome));const two=closed.map(t=>({trade:t,result:evaluate(t,2)})),three=closed.map(t=>({trade:t,result:evaluate(t,3)}));const paired=closed.filter(t=>evaluate(t,2).state==='valid'&&evaluate(t,3).state==='valid');return {eligible:closed.length,two:aggregate(two),three:aggregate(three),twoRows:two,threeRows:three,pairedCount:paired.length,pairedTwo:aggregate(paired.map(t=>({trade:t,result:evaluate(t,2)}))),pairedThree:aggregate(paired.map(t=>({trade:t,result:evaluate(t,3)})))};}
const api={error,evaluate,aggregate,impact};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.BECore=api;
})(globalThis);
