/* Diario FVG – migliorie v11 (mercati a tendina, pulsanti, R automatico, statistiche, backup) */
(()=>{
const MARKETS=['EURUSD','GBPUSD','USDJPY','USDCAD','DAX','NASDAQ','SP500','US30','UK100','ORO','SILVER'];
const ALIAS={DAX:'DAX',DAD:'DAX',GER40:'DAX',DE40:'DAX',NASDAQ:'NASDAQ',US100:'NASDAQ',NAS100:'NASDAQ',NDX:'NASDAQ',SP500:'SP500',US500:'SP500',SPX:'SP500',SPX500:'SP500',US30:'US30',DJ30:'US30',UK100:'UK100',FTSE:'UK100',FTSE100:'UK100',ORO:'ORO',GOLD:'ORO',XAUUSD:'ORO',SILVER:'SILVER',XAGUSD:'SILVER',ARGENTO:'SILVER',HDK50:'HK50',HK50:'HK50'};
const normSym=s=>{const k=String(s||'').toUpperCase().replace(/\s+/g,'');return ALIAS[k]||(MARKETS.includes(k)?k:String(s||'').trim())};
const sessionFor=hm=>{const m=/^(\d{1,2}):(\d{2})/.exec(hm||'');if(!m)return'';const x=+m[1]*60+ +m[2];return x<540?'Asia':x<870?'Londra':'NY'};
const SESS=[['Asia','Asia'],['Londra','Londra'],['NY','NY']],XK='fvg-markets-extra',BK='fvg-last-backup';
const extras=()=>{try{return JSON.parse(localStorage.getItem(XK)||'[]')}catch{return[]}};
const nowHM=()=>{const d=new Date();return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
const css=document.createElement('style');css.textContent='.qb{display:flex;flex-wrap:wrap;gap:8px;margin-top:6px}.qb button{border:1px solid #3a4b5d;border-radius:10px;background:#101923;color:#b5c6d7;min-height:44px;padding:8px 14px}.qb button.selected{background:#86dfbb;color:#173b2c}.upbar{background:#2a2412;border:1px solid #6b5a22;border-radius:12px;padding:12px;margin:12px 0}';document.head.append(css);

/* 1 · mercati a tendina */
const origInput=input;
input=function(n,label,type,opts){
 if(n!=='symbol'||opts)return origInput.apply(this,arguments);
 const list=[...new Set([...MARKETS,...extras()])];
 const lab=origInput(n,label,type,[['','Scegli il mercato…'],...list.map(x=>[x,x]),['__other','Altro… (aggiungi nuovo)']]);
 const sel=lab.querySelector('select');
 sel.addEventListener('change',()=>{if(sel.value!=='__other')return;
  const v=prompt('Nome del nuovo mercato (es. NATGAS):');const n2=v&&normSym(v);
  if(n2){const e=extras();if(!MARKETS.includes(n2)&&!e.includes(n2)){e.push(n2);try{localStorage.setItem(XK,JSON.stringify(e))}catch{}}
   if(![...sel.options].some(o=>o.value===n2))sel.add(new Option(n2,n2),sel.options.length-1);sel.value=n2;sel.dispatchEvent(new Event('input',{bubbles:true}))}
  else sel.value=current.symbol||''});
 return lab};

/* 2 · unifica nomi già inseriti */
const cleanBtn=button('Unifica i nomi dei mercati',()=>{
 const ch=new Map();let n=0;for(const t of db){const to=normSym(t.symbol);if(t.symbol&&to!==t.symbol){n++;const k=JSON.stringify(t.symbol)+' → '+to;ch.set(k,(ch.get(k)||0)+1)}}
 if(!n){notify('Nomi già uniformi');return}
 const lines=[...ch].slice(0,25).map(([k,c])=>k+(c>1?'  ×'+c:'')).join('\n');
 if(!confirm('Verranno corrette '+n+' schede:\n\n'+lines+'\n\nProcedere? I codici FVG non cambiano.'))return;
 for(const t of db)if(t.symbol){const to=normSym(t.symbol);if(to!==t.symbol){t.symbol=to;t.updatedAt=stamp()}}
 if(persist()){drawHome();notify('Nomi unificati: '+n)}},'secondary');
$('#mt5Start').after(cleanBtn);

/* helper: campo → pulsanti */
function toButtons(f,opts,empty){
 if(!f||f.dataset.qb)return;f.dataset.qb='1';
 const box=document.createElement('div');box.className='qb';
 const paint=()=>box.querySelectorAll('button').forEach(b=>b.classList.toggle('selected',b.dataset.v===f.value&&b.dataset.v!==''));
 for(const [v,s] of opts){const b=el('button',s);b.type='button';b.dataset.v=v;b.onclick=()=>{f.value=f.value===v?empty:v;f.dispatchEvent(new Event('input',{bubbles:true}));f.dispatchEvent(new Event('change',{bubbles:true}));paint()};box.append(b)}
 if(f.tagName==='INPUT'&&f.type!=='hidden')f.style.display='none';else if(f.tagName==='SELECT')f.style.display='none';
 (f.parentElement||f).append(box);paint();return box}
const selOpts=f=>[...f.options].slice(['','open'].includes(f.options[0].value)?1:0).map(o=>[o.value,o.textContent]);
const F=n=>document.querySelector('#content [name="'+n+'"]');

/* 4/5/6/9 · editor */
function enhance(){
 if(!current)return;const t=current,old=t.source==='history56';
 if(phase===0)for(const n of ['side','tf','mode']){const f=F(n);if(f&&f.tagName==='SELECT')toButtons(f,selOpts(f),'')}
 if(phase===2){const f=F('session');if(f&&(!f.value||SESS.some(([v])=>v===f.value)))toButtons(f,SESS,'')}
 if(phase!==1)return;
 for(const n of ['entryDate','entryTime']){const f=F(n);if(f&&!f.value&&!old)f.value=(n==='entryDate'?t.date:t.time)||''}
 const out=F('outcome'),R=F('resultR'),basis=F('rBasis'),dis=F('discipline');
 if(out&&out.tagName==='SELECT')toButtons(out,selOpts(out),'open');
 if(dis&&dis.tagName==='SELECT')toButtons(dis,selOpts(dis),'');
 if(!old&&out){ /* sessione nella scheda 2 */
  const h=document.createElement('input');h.type='hidden';h.name='session';const sug=sessionFor(t.entryTime||t.time);
  h.value=t.session||sug;const row=el('label','Sessione ingresso'+(!t.session&&sug?' (proposta dall’orario)':''));row.append(h);out.closest('label').before(row);toButtons(h,SESS,'')}
 const warn=el('p','','warning');warn.style.display='none';if(R)R.closest('label').after(warn);
 const check=()=>{const r=C.num(R.value),o=out.value;let m='';
  if(o==='win'&&r!==null&&r<=0)m='Esito Profitto ma R non positivo: controlla.';
  if(o==='loss'&&r!==null&&r>0)m='Esito Perdita ma R positivo: controlla.';
  if((o==='win'||o==='loss'||o==='be')&&r===null)m='Manca il risultato in R.';
  warn.textContent=m;warn.style.display=m?'':'none'};
 if(R&&out){R.addEventListener('input',e=>{if(e.isTrusted)R.dataset.auto='0';check()});
  out.addEventListener('change',()=>{if(old)return;const v=out.value,rr=C.num(F('rrTarget')?.value)||2;
   if(!R.value||R.dataset.auto==='1'){const m={win:rr,loss:-1,be:0};if(v in m){R.value=m[v];R.dataset.auto='1';if(basis&&['','missing'].includes(basis.value))basis.value='net'}else if(v==='open'||v==='skipped')R.value='';
    R.dispatchEvent(new Event('input',{bubbles:true}))}check()});check()}
 if(t.beMoved==='yes'&&!old&&(!t.noBE2||!t.noBE3)){ /* 9 · confronto senza BE guidato */
  const box=el('div','','upbar');box.append(el('strong','Confronto senza BE'),el('p','Se non avessi spostato il BE, cosa sarebbe arrivato prima? Serve a capire se il BE ti aiuta davvero.','note'));
  for(const [n,l,tp,sl] of [['noBE2','Target 2R','TP2R prima','SL prima'],['noBE3','Target 3R','TP3R prima','SL prima']]){const f=F(n);if(!f)continue;
   const r=document.createElement('div');r.append(el('small',l));const b=document.createElement('div');b.className='qb';
   for(const [v,s] of [['tp',tp],['sl',sl],['','Non so']]){const x=el('button',s);x.type='button';x.onclick=()=>{f.value=v;f.dispatchEvent(new Event('input',{bubbles:true}));[...b.children].forEach(y=>y.classList.remove('selected'));x.classList.add('selected')};if(f.value===v&&v)x.classList.add('selected');b.append(x)}
   r.append(b);box.append(r)}
  $('#content').append(box)}
 for(const b of $('#phaseActions').querySelectorAll('button')){if(!['Concludi operazione','Salva esito aggiornato'].includes(b.textContent))continue;
  const o=b.onclick;b.onclick=()=>{gather();if(!old&&['win','loss','be'].includes(current.outcome)){const miss=[];
   if(C.num(current.resultR)===null)miss.push('Risultato in R');if(!current.session)miss.push('Sessione');if(!current.discipline)miss.push('Rispetto del piano');
   if(miss.length){alert('Per concludere compila: '+miss.join(', ')+'.');return}}o()}}}
const origDraw=drawEditor;drawEditor=function(){origDraw();try{enhance()}catch(e){console.error(e)}};

/* 4 · nuovo trade con valori preimpostati */
const oNew=$('#new').onclick;
$('#new').onclick=()=>{oNew();if($('#editor').classList.contains('hidden')||!current||current.source)return;
 const last=db.filter(t=>t.source!=='history56'&&t.status!=='cancelled').sort((a,b)=>(b.createdAt||'').localeCompare(a.createdAt||''))[0];
 current.time=nowHM();current.beAtR='1';
 if(last){for(const k of ['riskPct','rrTarget','mode','tf'])if(last[k]!==''&&last[k]!=null)current[k]=last[k]}
 drawEditor()};

/* 8 · statistiche per gruppo, drawdown, serie perdite */
function extraStats(){
 const source=$('#statsSource').value,symbol=$('#statsSymbol').value,from=$('#statsFrom').value,to=$('#statsTo').value;
 const items=db.filter(t=>(source==='history56'?t.source==='history56':t.source!=='history56'&&t.date&&t.date>='2026-10-23')&&(!symbol||t.symbol===symbol)&&(!from||t.date&&t.date>=from)&&(!to||t.date&&t.date<=to));
 let card=$('#extraStats');if(!card){card=el('div','','card');card.id='extraStats';$('#bySymbol').closest('.card').before(card)}
 card.replaceChildren(el('h2','Per timeframe, sessione, direzione e mese'));
 const closed=items.filter(t=>t.status==='closed'&&['win','loss','be'].includes(t.outcome)).sort((a,b)=>((a.date||'')+(a.time||'')).localeCompare((b.date||'')+(b.time||'')));
 let cum=0,peak=0,dd=0,ls=0,mls=0;for(const t of closed){if(t.rBasis==='net'&&C.num(t.resultR)!==null){cum+=C.num(t.resultR);peak=Math.max(peak,cum);dd=Math.max(dd,peak-cum)}ls=t.outcome==='loss'?ls+1:0;mls=Math.max(mls,ls)}
 card.append(el('p','Drawdown massimo (R netti): −'+fmt(dd)+'R · Serie massima di perdite: '+mls+(items.some(t=>t.moveBE)?'':''),'note'));
 const nb=closed.filter(t=>t.beMoved==='yes'&&(!t.noBE2||!t.noBE3)).length;if(nb)card.append(el('p',nb+' trade con BE senza confronto "senza BE" compilato.','note'));
 const groups=[['Timeframe',t=>t.tf||'Non registrato'],['Sessione',t=>t.session||'Non registrata'],['Direzione',t=>({buy:'Buy',sell:'Sell'}[t.side]||'Non registrata')],['Mese',t=>(t.date||'').slice(0,7)||'Senza data']];
 for(const [name,fn] of groups){const keys=[...new Set(closed.map(fn))].sort();const tb=document.createElement('table'),hd=document.createElement('tr');
  for(const h of [name,'Trade','Vinte','Perse','BE','WR*','R tot','R medio'])hd.append(el('th',h));tb.append(hd);
  for(const k of keys){const s=C.stats(closed.filter(t=>fn(t)===k)),r=document.createElement('tr');
   for(const v of [k+(s.count<30?' ⚠':''),s.count,s.w,s.l,s.b,s.wr===null?'—':fmt(s.wr*100)+'%',s.rCount?fmt(s.rTotal):'—',s.rCount?fmt(s.rAvg):'—'])r.append(el('td',v));tb.append(r)}
  const w=el('div','','tablewrap');w.append(tb);card.append(w)}
 /* strumento × sessione */
 const sOf=t=>SESS.some(([v])=>v===t.session)?t.session:sessionFor(t.entryTime||t.time);
 const cnt=k=>closed.filter(t=>normSym(t.symbol)===k).length;
 const inst=[...new Set(closed.map(t=>normSym(t.symbol)).filter(Boolean))].sort((a,b)=>cnt(b)-cnt(a));
 const derived=closed.filter(t=>!SESS.some(([v])=>v===t.session)&&sOf(t)).length;
 card.append(el('h2','Strumento × sessione'));
 const tb2=document.createElement('table'),hd2=document.createElement('tr');
 for(const h of ['Strumento','Asia','Londra','NY'])hd2.append(el('th',h));tb2.append(hd2);
 for(const k of inst){const r=document.createElement('tr');r.append(el('td',k));
  for(const [sv] of SESS){const g=closed.filter(t=>normSym(t.symbol)===k&&sOf(t)===sv),s=C.stats(g);
   const td=el('td',!g.length?'—':g.length+' · '+(s.wr===null?'—':Math.round(s.wr*100)+'%')+' · '+(s.rCount?fmt(s.rTotal)+'R':'R —')+(g.length<10?' ⚠':''));
   if(g.length>=10&&s.rCount)td.style.color=s.rTotal>0?'#86dfbb':s.rTotal<0?'#ffb4a9':'';
   r.append(td)}tb2.append(r)}
 const w2=el('div','','tablewrap');w2.append(tb2);card.append(w2);
 card.append(el('p','Ogni cella: trade · win rate · R netti. ⚠ = meno di 10 trade, dato poco affidabile. Verde/rosso solo con almeno 10 trade. Per '+derived+' trade la sessione è dedotta dall’orario (Asia fino alle 9:00, Londra fino alle 14:30, NY dopo; ora italiana).','note'));
 card.append(el('p','⚠ = meno di 30 trade: il risultato può essere casuale. R tot e R medio usano solo gli R netti verificati.','note'))}
const origStats=drawStats;drawStats=function(){origStats();try{extraStats()}catch(e){console.error(e)}};
for(const id of ['statsSource','statsSymbol','statsFrom','statsTo'])$('#'+id).onchange=drawStats;

/* 10 · backup con data e promemoria */
const today=()=>new Date().toISOString().slice(0,10);
$('#backup').onclick=()=>{download(JSON.stringify({schema:3,nextSequence:high+1,exportedAt:stamp(),trades:db},null,2),'application/json','diario-fvg-'+today()+'.json');try{localStorage.setItem(BK,String(Date.now()))}catch{};bar.remove()};
const bar=document.createElement('div');bar.className='upbar';
(()=>{let last=0;try{last=+localStorage.getItem(BK)||0}catch{}
 const days=last?Math.floor((Date.now()-last)/864e5):null;
 if(db.length&&(days===null||days>=7)){bar.append(el('strong',days===null?'Nessun backup fatto su questo dispositivo.':'Ultimo backup: '+days+' giorni fa.'),el('p','Salva una copia dei tuoi dati.','note'),button('Fai il backup ora',()=>$('#backup').click(),''));$('#diary').prepend(bar)}})();
/* 11 · pallino verifica TP3 / senza BE nel Diario */
css.textContent+='.setup{position:relative}.vdot{position:absolute;right:14px;bottom:14px;width:14px;height:14px;border-radius:50%}.vdot.ok{background:#35c47a}.vdot.part{background:#f0c24a}.vdot.todo{background:#e5554f}.vlegend{font-size:13px;color:#9fb1c3;margin:6px 2px}';
const reviewDot=t=>{
 if(t.status!=='closed'||!['win','loss','be'].includes(t.outcome))return null;
 const trivial=t.outcome==='loss'&&t.reached1==='no'; /* stop iniziale prima di 1R: senza BE sarebbe uguale */
 const valid=[2,3].filter(x=>trivial||BECore.evaluate(t,x).state==='valid').length;
 const touched=['noBE2','noBE3','returnAfter1Before2','returnAfter1Before3'].some(k=>t[k]);
 return valid===2?['ok','completa']:(valid===1||touched)?['part','parziale']:['todo','da compilare']};
const decorate=()=>{
 const m=new Map(db.map(t=>[t.tag,t]));
 for(const c of $('#list').children){const tag=c.querySelector&&c.querySelector('.tagtitle')?.textContent,t=m.get(tag),d=t&&reviewDot(t);
  if(!d)continue;const dot=el('span','','vdot '+d[0]);dot.title='Verifica TP3 e gestione senza BE: '+d[1];dot.setAttribute('aria-label',dot.title);c.append(dot)}
 if(!$('#vlegend')){const l=el('p','','vlegend');l.id='vlegend';
  l.innerHTML='Verifica TP3 / senza BE: <span style="color:#35c47a">●</span> completa <span style="color:#f0c24a">●</span> parziale <span style="color:#e5554f">●</span> da compilare';$('#filters').after(l)}};
const oHome=drawHome;drawHome=function(){oHome();try{decorate()}catch(e){console.error(e)}};
$('#search').oninput=drawHome;drawHome();
window.FVGUp={normSym,sessionFor,MARKETS};
})();
