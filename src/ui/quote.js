'use strict';
/* =====================================================================
   QUOTE & MATERIALS PRICING — the kitset priced from the parts list and a cladding take-off:
   factory steel (USD per kg x exchange rate), hardware, freight and import, local cladding,
   flashings, doors and windows, fees, margin and GST. Client quote and priced materials (PDF).
   ===================================================================== */
const PRICE_KEY='cold-rolled-price-list-v1';
const PRICE_ITEMS=[
 ['Factory steel (imported)',[['fx','Exchange rate, NZD per USD','rate'],['steel:MC','MC C sections (portals, posts, jambs)','USD/kg'],['steel:MS','MS Top Hat purlins and girts','USD/kg'],['steel:strap','Strap bracing (50 × 0.95)','USD/kg'],['brk:kg','Brackets and cleats','USD/kg']]],
 ['Hardware',[['hw:M16 bolt','M16 bolt, nut and washers','NZD each'],['hw:M12 bolt','M12 bolt, nut and washers','NZD each'],['hw:anchor M16','M16 epoxy anchor','NZD each'],['hw:anchor M12','M12 epoxy anchor','NZD each'],['hw:screw','Self-drilling screw (purlins, girts, straps)','NZD each'],['hw:tensioner','Strap brace tensioner','NZD each']]],
 ['Freight and import',[['frt:container','Container freight, port to port','NZD each'],['frt:payload','Kitset weight per container','kg'],['frt:clear','Customs clearance, biosecurity, port fees','NZD per shipment'],['frt:local','Port to site delivery','NZD each'],['frt:duty','Duty on the factory price','%']]],
 ['Cladding and flashings (local)',[['clad:corrugate','Corrugate cladding','NZD/m²'],['clad:trapezoidal','Trapezoidal cladding','NZD/m²'],['clad:boardbatten','Board and batten cladding','NZD/m²'],['clad:weatherboard','Weatherboard cladding','NZD/m²'],['clad:fix','Cladding screws and fixings','NZD/m²'],
   ['flash:barge','Barge flashing','NZD/m'],['flash:ridge','Ridge flashing','NZD/m'],['flash:corner','Corner flashing','NZD/m'],['flash:opening','Door and window flashings','NZD/m']]],
 ['Doors and windows',[['door:roller','Roller door, supplied','NZD/m²'],['door:rollerMin','Roller door, minimum price','NZD each'],['door:pa','PA door and frame','NZD each'],['win:m2','Window','NZD/m²']]],
 ['Fees',[['fee:design','Engineering design, drawings and PS1','NZD each'],['fee:consent','Building consent documentation','NZD each']]]];
/* example rates so the quote can be tried — replace them with your own supplier prices */
const EXAMPLE_PRICES={'fx':1.68,'steel:MC':1.45,'steel:MS':1.5,'steel:strap':1.6,'brk:kg':2.5,'hw:M16 bolt':2.8,'hw:M12 bolt':1.6,'hw:anchor M16':9.5,'hw:anchor M12':6.5,'hw:screw':.18,'hw:tensioner':14,
  'frt:container':6500,'frt:payload':22000,'frt:clear':650,'frt:local':900,'frt:duty':0,'clad:corrugate':32,'clad:trapezoidal':34,'clad:boardbatten':85,'clad:weatherboard':95,'clad:fix':3,
  'flash:barge':28,'flash:ridge':30,'flash:corner':22,'flash:opening':18,'door:roller':280,'door:rollerMin':2200,'door:pa':950,'win:m2':450,'fee:design':2800,'fee:consent':900};
let PRICES=(()=>{try{return JSON.parse(localStorage.getItem(PRICE_KEY)||'{}')||{}}catch(e){return{}}})();   // the client version prices from the published config
const savePrices=()=>{PRICES._updated=new Date().toISOString();try{localStorage.setItem(PRICE_KEY,JSON.stringify(PRICES))}catch(e){}};
const money=v=>'$'+(Math.round((+v||0)*100)/100).toLocaleString('en-NZ',{minimumFractionDigits:2,maximumFractionDigits:2});
const QUOTE_ORG=['companyName','companyAddress','companyPhone','companyEmail','gstNo','quoteValidDays','depositPct','marginPct','gstPct','quoteTerms'];
const QUOTEF=[['companyName','Company name','txt','wide'],['companyAddress','Address','area','wide'],['companyPhone','Phone','txt'],['companyEmail','Email','txt'],['gstNo','GST number','txt'],['quoteValidDays','Quote valid (days)','num'],
  ['marginPct','Margin on materials and freight (%)','num'],['gstPct','GST (%)','num'],['depositPct','Deposit (%)','num'],['quoteTerms','Terms and exclusions (one per line)','area','wide']];
const DEFAULT_TERMS=['Foundations, the concrete slab, site works and drainage are by others.','Building consent fees, council inspections and the erection of the kitset are not included.','Prices are based on today\'s exchange rate and freight; the final price is confirmed when the order is placed.','Lead time from deposit: approximately 10–12 weeks to site, subject to factory and shipping schedules.'].join('\n');

/* take-off from the model: steel by family, hardware, containers, cladding, flashings, openings */
function takeoff(M,P){
  const S=M.S,ext=M.ext,Wx=(ext.xhi-ext.xlo)/1000,Lx=(ext.zhi-ext.zlo)/1000,H=S.H,cos=Math.cos(S.pitch*Math.PI/180),tan=Math.tan(S.pitch*Math.PI/180),gable=M.gable;
  const fam=f=>P.bySec.filter(s=>s.sec.startsWith(f)).reduce((t,s)=>t+s.kg,0);
  const steel={MC:fam('MC'),MS:fam('MS'),strap:fam('Strap'),brk:P.bracketKg};
  const hw={};for(const h of P.hardware){const s=h.spec,k=/tensioner/i.test(s)?'hw:tensioner':/^Brackets$/.test(h.group)?null:/Pending/.test(h.group)?'pending':/M16[^,]*bolt/i.test(s)?'hw:M16 bolt':/M12[^,]*bolt/i.test(s)?'hw:M12 bolt':/M16[^,]*anchor/i.test(s)?'hw:anchor M16':/M12[^,]*anchor/i.test(s)?'hw:anchor M12':/screw/i.test(s)?'hw:screw':'other';
    if(k)(hw[k]??={qty:0,items:[]}).qty+=h.qty,hw[k].items.push(s)}
  const hwKg=(hw['hw:M16 bolt']?.qty||0)*.25+(hw['hw:M12 bolt']?.qty||0)*.12+(hw['hw:screw']?.qty||0)*.01;
  const kitKg=steel.MC+steel.MS+steel.strap+steel.brk+hwKg;
  const ops=[...(S.rollers||[]).map(o=>({...o,k:'roller'})),...(S.doors||[]).map(o=>({...o,k:'door'})),...(S.windows||[]).map(o=>({...o,k:'window'}))].filter(o=>o.enabled!==false);
  const opArea=ops.reduce((t,o)=>t+o.width*o.height/1e6,0);
  const roof=S.roofCladding&&S.roofCladding!=='none'?(gable?2*(Wx/2/cos):Wx/cos)*Lx:0;
  const wallGross=2*Lx*H+(gable?2*(Wx*H+Wx*Wx/4*tan):2*Wx*H+Wx*Wx*tan+(Wx*tan)*Lx);   // single slope: the high side wall is taller
  const wall=S.wallCladding&&S.wallCladding!=='none'?Math.max(0,wallGross-opArea):0;
  const barge=roof?(gable?4*(Wx/2/cos):2*(Wx/cos)+Lx):0,ridge=roof&&gable?Lx:0,corner=wall?(gable?4*H:2*H+2*(H+Wx*tan)):0;
  const opFl=wall?ops.reduce((t,o)=>t+(2*o.height+o.width*(o.k==='window'?2:1))/1000,0):0;
  return{steel,hw,hwKg,kitKg,ops,opArea,roof,wall,barge,ridge,corner,opFl,Wx,Lx};
}
function quoteLines(M,doc,P){
  const T=takeoff(M,P),pr=k=>+PRICES[k]||0,fx=pr('fx'),L=[],add=(cat,key,item,qty,unit,rate,note)=>{if(qty>0)L.push({cat,key,item,qty,unit,rate,cost:Math.round(qty*rate*100)/100,note})};
  const usd=k=>pr(k)*fx;
  add('Steel frame kitset','steel:MC','MC C sections — portals, posts, jambs (G450 / G500, Z275)',Math.round(T.steel.MC),'kg',usd('steel:MC'));
  add('Steel frame kitset','steel:MS','MS Top Hat purlins and girts (Z275)',Math.round(T.steel.MS),'kg',usd('steel:MS'));
  add('Steel frame kitset','steel:strap','Strap bracing, 50 × 0.95 (G550, Z275)',Math.round(T.steel.strap),'kg',usd('steel:strap'));
  add('Steel frame kitset','brk:kg','Brackets and base cleats',Math.round(T.steel.brk*10)/10,'kg',usd('brk:kg'));
  for(const [k,label] of [['hw:M16 bolt','M16 bolts, nuts and washers'],['hw:M12 bolt','M12 bolts, nuts and washers'],['hw:anchor M16','M16 epoxy anchors'],['hw:anchor M12','M12 epoxy anchors'],['hw:screw','Self-drilling screws — purlins, girts, eaves purlins, straps'],['hw:tensioner','Strap brace tensioners']])if(T.hw[k])add('Hardware',k,label,T.hw[k].qty,'no.',pr(k));
  const fob=L.filter(l=>l.cat==='Steel frame kitset').reduce((t,l)=>t+l.cost,0),containers=Math.max(1,Math.ceil(T.kitKg/(pr('frt:payload')||22000)));
  add('Freight and import','frt:container',`Container freight, port to port (${containers} × 40 ft, kitset ${Math.round(T.kitKg).toLocaleString()} kg)`,containers,'container',pr('frt:container'));
  add('Freight and import','frt:clear','Customs clearance, biosecurity and port fees',1,'shipment',pr('frt:clear'));
  if(pr('frt:duty'))add('Freight and import','frt:duty',`Duty ${pr('frt:duty')}% on the factory steel`,1,'item',fob*pr('frt:duty')/100);
  add('Freight and import','frt:local','Delivery, port to site',1,'load',pr('frt:local'));
  const S=M.S;
  if(T.roof)add('Cladding and flashings',`clad:${S.roofCladding}`,`Roof cladding — ${S.roofCladding}`,Math.round(T.roof*10)/10,'m²',pr(`clad:${S.roofCladding}`));
  if(T.wall)add('Cladding and flashings',`clad:${S.wallCladding}`,`Wall cladding — ${S.wallCladding} (openings deducted)`,Math.round(T.wall*10)/10,'m²',pr(`clad:${S.wallCladding}`));
  if(T.roof+T.wall)add('Cladding and flashings','clad:fix','Cladding screws and fixings',Math.round((T.roof+T.wall)*10)/10,'m²',pr('clad:fix'));
  add('Cladding and flashings','flash:barge','Barge flashings',Math.round(T.barge*10)/10,'m',pr('flash:barge'));
  add('Cladding and flashings','flash:ridge','Ridge flashing',Math.round(T.ridge*10)/10,'m',pr('flash:ridge'));
  add('Cladding and flashings','flash:corner','Corner flashings',Math.round(T.corner*10)/10,'m',pr('flash:corner'));
  add('Cladding and flashings','flash:opening','Door and window flashings',Math.round(T.opFl*10)/10,'m',pr('flash:opening'));
  for(const o of T.ops){const a=o.width*o.height/1e6;
    if(o.k==='roller')add('Doors and windows','door:roller',`Roller door ${o.width} × ${o.height}`,1,'no.',Math.max(a*pr('door:roller'),pr('door:rollerMin')));
    else if(o.k==='door')add('Doors and windows','door:pa',`PA door ${o.width} × ${o.height}, with frame`,1,'no.',pr('door:pa'));
    else add('Doors and windows','win:m2',`Window ${o.width} × ${o.height}`,1,'no.',a*pr('win:m2'))}
  add('Engineering','fee:design','Engineering design, drawing set, calculations and PS1',1,'item',pr('fee:design'));
  add('Engineering','fee:consent','Building consent documentation',1,'item',pr('fee:consent'));
  if(T.hw.pending)L.push({cat:'Hardware',key:'pending',item:'Knee and apex connections — brackets and bolts to be added from the connection library',qty:T.hw.pending.qty,unit:'joints',rate:0,cost:0,pending:true});
  const margin=(+doc.marginPct||0)/100,gst=(+doc.gstPct||0)/100;
  const cats=[...new Set(L.map(l=>l.cat))].map(c=>{const cost=L.filter(l=>l.cat===c).reduce((t,l)=>t+l.cost,0),sell=Math.round(cost*(c==='Engineering'?1:1+margin)*100)/100;return{cat:c,cost,sell}});
  const cost=cats.reduce((t,c)=>t+c.cost,0),ex=Math.round(cats.reduce((t,c)=>t+c.sell,0)*100)/100,g=Math.round(ex*gst*100)/100;
  const unpriced=L.filter(l=>!(l.rate>0)&&!l.pending),pending=L.filter(l=>l.pending);
  return{lines:L,cats,cost,ex,gst:g,inc:ex+g,containers,T,unpriced,pending,fx,deposit:Math.round((ex+g)*(+doc.depositPct||0))/100};
}
function currentQuote(){const o=STATE.out;if(!o||!o.M)return null;const d={...DOC_DEFAULTS(),...STATE.doc};try{return quoteLines(o.M,d,partsList(o.M,d))}catch(e){console.error(e);return null}}
function renderQuote(){const host=$('quoteSum');if(!host)return;const Q=currentQuote();if(!Q){host.innerHTML='';return}
  const d={...DOC_DEFAULTS(),...STATE.doc};
  host.innerHTML=`<div class="dc-basis"><b>Quote ${money(Q.ex)} + GST ${money(Q.gst)} = ${money(Q.inc)}</b><br>Cost ${money(Q.cost)} · margin ${d.marginPct||0}% · ${Q.containers} container${Q.containers>1?'s':''} · kitset ${Math.round(Q.T.kitKg).toLocaleString()} kg${PRICES._updated?` · prices as at ${new Date(PRICES._updated).toLocaleDateString('en-NZ')}`:''}</div>
   <table class="dc-tab">${Q.cats.map(c=>`<tr><td>${esc(c.cat)}</td><td class="dc-u">${money(c.sell)}</td></tr>`).join('')}</table>
   ${Q.unpriced.length?`<div class="warnitem">${Q.unpriced.length} item(s) have no price yet: ${esc([...new Set(Q.unpriced.map(l=>l.item.split(' —')[0]))].slice(0,6).join(', '))}${Q.unpriced.length>6?'…':''}. Fill in the price list below, or load the example prices to try it out.</div>`:''}
   ${Q.pending.length?`<div class="warnitem">Knee and apex connections are not priced yet — they come with the connection library.</div>`:''}`;
  const dn=$('dlQuoteNote');if(dn)dn.textContent=`${money(Q.inc)} incl. GST${Q.unpriced.length?` · ${Q.unpriced.length} item(s) unpriced`:''}.`}
function buildPriceForm(){const host=$('priceForm');if(!host)return;
  host.innerHTML=PRICE_ITEMS.map(([g,items])=>`<h4 style="margin:10px 0 2px;font-size:12.5px">${esc(g)}</h4><div class="form">${items.map(([k,l,u])=>`<div><label for="pr_${k.replace(/\W/g,'_')}">${esc(l)} <span class="note">${esc(u)}</span></label><input type="number" step="any" min="0" id="pr_${k.replace(/\W/g,'_')}" data-pk="${esc(k)}" value="${PRICES[k]??''}"></div>`).join('')}</div>`).join('');
  host.querySelectorAll('[data-pk]').forEach(el=>el.onchange=()=>{const v=el.value.trim();if(v==='')delete PRICES[el.dataset.pk];else if(Number.isFinite(+v))PRICES[el.dataset.pk]=+v;savePrices();renderQuote()})}
const shedLines=M=>{const S=M.S,n=k=>(S[k]||[]).filter(o=>o.enabled!==false).length,od=overallDims(S);
  return[`${M.gable?'Gable':'Single slope'} roof, ${S.pitch}° pitch — ${(od.width/1000).toFixed(2)} × ${(od.length/1000).toFixed(2)} m external (${(od.width*od.length/1e6).toFixed(0)} m²), ${(S.H*1000).toFixed(0)} mm eave height`,
    `${S.bays.length} bays, ${S.bays.length+1} portal frames of Metalcraft MC cold rolled steel (${M.col.name} columns, ${M.raf.name} rafters)`,
    `MS Top Hat purlins and girts, strap bracing, standard haunch, apex and base brackets, bolts and fixings`,
    `Roof ${S.roofCladding&&S.roofCladding!=='none'?S.roofCladding:'— no cladding'}, walls ${S.wallCladding&&S.wallCladding!=='none'?S.wallCladding:'— no cladding'}`,
    ...(n('rollers')+n('doors')+n('windows')?[`${n('rollers')} roller door(s), ${n('doors')} PA door(s), ${n('windows')} window(s)`]:[]),
    'Engineered to AS/NZS 1170 and AS/NZS 4600 for the site, with the drawing set, calculations and producer statement (PS1)']};
function companyHead(d){const logo=companyLogo();return`<div class="co">${logo?`<img src="${logo.url}" alt="">`:''}<div><b>${esc(d.companyName||'')}</b><br>${esc(d.companyAddress||'').replace(/\n/g,'<br>')}${d.companyPhone?'<br>'+esc(d.companyPhone):''}${d.companyEmail?'<br>'+esc(d.companyEmail):''}${d.gstNo?'<br>GST '+esc(d.gstNo):''}</div></div>`}
const QUOTE_CSS=`body{font:10.5pt/1.45 Arial,Helvetica,sans-serif;color:#111;margin:14mm}.head{display:flex;justify-content:space-between;gap:20px;border-bottom:2px solid #c8102e;padding-bottom:8px}.co{display:flex;gap:12px;align-items:flex-start}.co img{height:13mm}.box{border:1px solid #ccc;border-radius:6px;padding:8px 12px;min-width:55mm;text-align:right}h2{font-size:12pt;margin:16px 0 6px}table{border-collapse:collapse;width:100%;font-size:9.5pt}th{background:#f0f0ee;text-align:left}th,td{border-bottom:1px solid #ddd;padding:5px 6px;vertical-align:top}.n{text-align:right;white-space:nowrap}.tot td{font-weight:700;border-top:2px solid #111}.muted{color:#666}.draft{border:3px solid #b00;color:#b00;font-weight:700;text-align:center;padding:8px;margin-bottom:10px;font-size:13pt}ul{margin:4px 0;padding-left:18px}@page{size:A4;margin:0}`;
function printWin(title,body){openDoc(title,QUOTE_CSS,body)}
function quoteNo(d){return`Q-${(d.job||d.prefix||'CR').replace(/\s+/g,'')}-${new Date().toISOString().slice(2,10).replace(/-/g,'')}`}
function printClientQuote(opts={}){const Q=currentQuote();if(!Q)return;const M=STATE.out.M,d={...DOC_DEFAULTS(),...STATE.doc},today=new Date(),valid=new Date(today.getTime()+(+d.quoteValidDays||30)*864e5);
  const C=M.design&&M.design.calc,fails=C&&C.checks?C.checks.filter(c=>c.u>1).map(c=>c.name):[],draft=opts.indicative?false:(Q.unpriced.length>0||fails.length>0);
  const pic=(d.snapshot2||d.snapshot)?.url,qno=quoteNo(d);
  const body=`${opts.indicative?'<div class="draft" style="border-color:#c98a00;color:#8a5a00">INDICATIVE PRICE — SUBJECT TO SITE ENGINEERING AND CONFIRMATION</div>':''}${draft?`<div class="draft">DRAFT — NOT A VALID QUOTE${Q.unpriced.length?` · ${Q.unpriced.length} ITEM(S) UNPRICED`:''}${fails.length?' · DESIGN CHECK NOT PASSED':''}</div>`:''}
   <div class="head">${companyHead(d)}<div class="box"><b>${opts.indicative?'INDICATIVE PRICE':'QUOTATION'}</b><br>No. ${esc(qno)}<br>Date ${today.toLocaleDateString('en-NZ')}<br>Valid until ${valid.toLocaleDateString('en-NZ')}</div></div>
   ${pic?`<div style="margin:12px 0 4px;border:1px solid #ddd;border-radius:6px;overflow:hidden"><img src="${pic}" style="display:block;width:100%;max-height:85mm;object-fit:contain;background:#fff" alt=""></div><p class="muted" style="margin:0;font-size:8.5pt">Illustration only.</p>`:''}
   <h2>Prepared for</h2><div>${esc(d.client||'Client')}${d.site?'<br>Site: '+esc(d.site):''}${d.job?'<br>Job: '+esc(d.job):''}</div>
   <h2>${esc(d.project||'Cold rolled steel shed')} — kitset</h2><ul>${shedLines(M).map(t=>`<li>${esc(t)}</li>`).join('')}</ul>
   <h2>Price</h2><table><tr><th>Item</th><th class="n">Amount (excl. GST)</th></tr>${Q.cats.map(c=>`<tr><td>${esc(c.cat)}</td><td class="n">${money(c.sell)}</td></tr>`).join('')}
   ${Q.pending.length?`<tr><td>Knee and apex connection brackets and bolts</td><td class="n">to be confirmed</td></tr>`:''}
   <tr class="tot"><td>Total excl. GST</td><td class="n">${money(Q.ex)}</td></tr><tr><td>GST ${d.gstPct||0}%</td><td class="n">${money(Q.gst)}</td></tr><tr class="tot"><td>Total incl. GST</td><td class="n">${money(Q.inc)}</td></tr>
   ${+d.depositPct?`<tr><td>Deposit to confirm the order (${d.depositPct}%)</td><td class="n">${money(Q.deposit)}</td></tr>`:''}</table>
   <h2>Terms and exclusions</h2><ul>${String(d.quoteTerms||DEFAULT_TERMS).split(/\n+/).filter(Boolean).map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`;
  printWin(`${opts.indicative?'Indicative price':'Quote'} ${qno}`,body)}
function printPricedMaterials(){const Q=currentQuote();if(!Q)return;const d={...DOC_DEFAULTS(),...STATE.doc};
  const rows=Q.cats.map(c=>`<tr><th colspan="5">${esc(c.cat)}</th></tr>`+Q.lines.filter(l=>l.cat===c.cat).map(l=>`<tr><td>${esc(l.item)}${l.rate>0||l.pending?'':' <b style="color:#b00">— no price</b>'}</td><td class="n">${l.qty.toLocaleString()}</td><td>${esc(l.unit)}</td><td class="n">${money(l.rate)}</td><td class="n">${money(l.cost)}</td></tr>`).join('')+`<tr><td colspan="4" class="n muted">${esc(c.cat)} cost / sell</td><td class="n">${money(c.cost)} / ${money(c.sell)}</td></tr>`).join('');
  const body=`<div class="head">${companyHead(d)}<div class="box"><b>PRICED MATERIALS</b><br>${esc(quoteNo(d))}<br>Internal — not for the client</div></div>
   <p>${esc(d.project||'')} · exchange rate ${Q.fx||'—'} NZD/USD · margin ${d.marginPct||0}% · kitset ${Math.round(Q.T.kitKg).toLocaleString()} kg · ${Q.containers} container(s) · roof ${Q.T.roof.toFixed(1)} m², walls ${Q.T.wall.toFixed(1)} m²</p>
   <table><tr><th>Item</th><th class="n">Qty</th><th>Unit</th><th class="n">Rate (NZD)</th><th class="n">Cost (NZD)</th></tr>${rows}
   <tr class="tot"><td colspan="4">Total cost</td><td class="n">${money(Q.cost)}</td></tr><tr class="tot"><td colspan="4">Sell excl. GST (margin ${d.marginPct||0}% on materials and freight)</td><td class="n">${money(Q.ex)}</td></tr><tr><td colspan="4">GST</td><td class="n">${money(Q.gst)}</td></tr><tr class="tot"><td colspan="4">Total incl. GST</td><td class="n">${money(Q.inc)}</td></tr></table>`;
  printWin(`Priced materials ${quoteNo(d)}`,body)}
function initQuote(){buildPriceForm();
  $('qClient').onclick=$('dlQuote').onclick=()=>printClientQuote();$('qMat').onclick=$('dlMat').onclick=printPricedMaterials;
  $('prExample').onclick=()=>{if(Object.keys(PRICES).some(k=>k[0]!=='_')&&!confirm('Replace your price list with the example prices?'))return;PRICES={...EXAMPLE_PRICES};savePrices();buildPriceForm();renderQuote()};
  $('prExport').onclick=()=>dl(`price list ${new Date().toISOString().slice(0,10)}.json`,JSON.stringify(PRICES,null,1),'application/json');
  $('prImport').onclick=()=>$('prFile').click();
  $('prFile').onchange=e=>{const f=e.target.files[0];if(!f)return;f.text().then(t=>{try{const o=JSON.parse(t);if(!o||typeof o!=='object')throw Error('not a price list');PRICES=o;savePrices();buildPriceForm();renderQuote()}catch(err){alert('Could not read that price list: '+err.message)}});e.target.value=''}}

