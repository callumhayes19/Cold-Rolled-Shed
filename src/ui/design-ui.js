'use strict';
/* =====================================================================
   DESIGN CHECK UI — results in the QC step, a summary in the Members step,
   "Size members automatically", and the printable calc pack.
   ===================================================================== */
const pct=u=>u>=9?'—':`${Math.round(u*100)}%`;
const barOf=u=>`<div class="dc-bar"><i class="${u>1?'over':u>.9?'hi':''}" style="width:${Math.min(100,Math.round(u*100))}%"></i></div>`;
function designCalc(){return STATE.out&&STATE.out.M&&STATE.out.M.design?STATE.out.M.design.calc:null}
function connWarnings(S){const w=[],ss=memberSections(S),std=STD_PITCH[S.type==='skillion'?'skillion':'gable'];
  if(!std.some(p=>Math.abs(p-S.pitch)<.51))w.push(`Roof pitch ${S.pitch}° has no standard knee / apex brackets — standard pitches are ${std.join('°, ')}° for a ${S.type==='skillion'?'single slope':'gable'} roof. Use a standard pitch, or the connections are specific design.`);
  else for(const k of ['col','raf'])if(!stdConnOK(ss[k][S[k]][0],S))w.push(`${ss[k][S[k]][0]} ${k==='col'?'columns':'rafters'} have no standard connection at ${S.pitch}° — the standard details cover MC250, MC300 and MC400 (MC200 to be confirmed).`);
  return w}
function renderDesign(out){
  const C=out.M&&out.M.design&&out.M.design.calc,box=$('design'),mini=$('desMini');
  if(!C||C.error||C.unsupported){const msg=C&&C.unsupported?C.unsupported:C&&C.error?'The design check could not run: '+C.error:'The design check is not available.';box.innerHTML=`<div class="warnitem">${esc(msg)}</div>`;mini.innerHTML='';return}
  const wd=C.wd,gd=C.gd,fails=C.checks.filter(c=>c.u>1);
  const pill=C.ok?'<span class="dc-pill pass">ALL CHECKS PASS</span>':`<span class="dc-pill fail">${fails.length} CHECK${fails.length>1?'S':''} NOT PASSED</span>`;
  const rows=C.checks.map(c=>`<tr><td>${esc(c.name)}<div class="dc-sub">${esc(c.sec)}</div></td><td>${barOf(c.u)}<div class="dc-sub">${esc(c.where)}</div></td><td class="dc-u${c.u>1?' over':''}">${pct(c.u)}</td></tr>`).join('');
  box.innerHTML=`<div class="dc-head">${pill}<span class="note">utilisation = design action ÷ capacity</span></div><table class="dc-tab">${rows}</table>
    <div class="dc-basis"><b>Wind</b> region ${wd.region}, IL${wd.il} (1/${wd.Rwu}), ${wd.tc}, h ${wd.h.toFixed(2)} m: V<sub>des</sub> ${wd.vdu.toFixed(1)} m/s → q<sub>u</sub> ${wd.qu.toFixed(2)} kPa (SLS ${wd.qs.toFixed(2)}).
      C<sub>pi</sub> ${wd.cpi.max>=0?'+':''}${wd.cpi.max} / ${wd.cpi.min}${wd.dom?' (dominant opening)':''}.<br><b>Snow</b> s<sub>g</sub> ${gd.sg.toFixed(2)} kPa → roof ${gd.s.toFixed(2)} kPa. <b>Dead</b> ${gd.gRoof.toFixed(2)} kPa + self weight. <b>Live</b> ${gd.q.toFixed(2)} kPa.</div>
    ${[...connWarnings(normalise(STATE.raw)),...C.warn].map(w=>`<div class="warnitem">${esc(w)}</div>`).join('')}`;
  const badge=$('dtBadge');if(badge)badge.innerHTML=`<div class="dc-head" style="margin:0 0 6px">${pill}<button type="button" id="dtQc" style="padding:3px 9px;font-size:12px">Design check →</button></div>`;
  const q=$('dtQc');if(q)q.onclick=()=>{showTab('designWs');if(STEPS.model)STEPS.model.go('qc')};
  mini.innerHTML=`<div class="dc-head" style="margin-top:10px">${pill}</div><table class="dc-tab">${C.checks.filter(c=>['col','raf','pur','gir','post','foot','sway'].includes(c.k)).map(c=>`<tr><td>${esc(c.name)}</td><td>${barOf(c.u)}</td><td class="dc-u${c.u>1?' over':''}">${pct(c.u)}</td></tr>`).join('')}</table><p class="note">Full results and warnings are under QC.</p>`;
}
/* ---- automatic member sizing, like the timber pole designer: every change to the size, openings, cladding or
   loads re-sizes the members; picking a member by hand turns it off (the pick is kept) until it is switched back on ---- */
const MEMBER_KEYS=['col','raf','gir','pur','postIndex','eaveIndex','eaves'];
const AUTO={last:null};
function autoApply(R,doc){doc={...DOC_DEFAULTS(),...(doc||STATE.doc)};if(doc.autoSize===false||typeof DESIGN==='undefined')return R;
  try{const NR=normalise(R),a=DESIGN.autoSize(NR,doc,memberSections(R),0,{resetFrames:true,allow:n=>stdConnOK(n,NR)});AUTO.last=a;return a.S}catch(e){console.error(e);return R}}
function setAuto(on){STATE.doc={...STATE.doc,autoSize:!!on};saveDoc();showAuto()}
function showAuto(){const on=STATE.doc.autoSize!==false,cb=$('autoSize'),note=$('autoNote');if(!cb)return;cb.checked=on;cb.closest('label').classList.toggle('off',!on);
  if(!on){note.innerHTML='Manual sizes — the members stay as picked and the design check below shows whether they work. Tick the box to size them automatically again.';return}
  const R=modelR(),ss=memberSections(R),nm=k=>ss[k][R[k]][0],a=AUTO.last;
  note.innerHTML=`Sized for the current shed: columns ${esc(nm('col'))}, rafters ${esc(nm('raf'))}${R.frames.every(f=>f==='double')?' (all back-to-back pairs)':R.frames.some(f=>f==='double')?' (internal frames paired)':''}, purlins ${esc(nm('pur'))}, girts ${esc(nm('gir'))}${R.endposts&&R.W>6?', end posts '+esc(ss.col[R.postIndex][0]):''}, F1 ${R.foundation.pad} square. Re-sized after every change; pick a member below to override.${a&&a.log.length?'<br>'+a.log.map(esc).join('<br>'):''}`}
function initDesign(){
  $('autoSize').onchange=e=>{setAuto(e.target.checked);if(e.target.checked){STATE.raw=stripPriv(autoApply(modelR()));markDirty();sendSettingsToModel();render()}};
  showAuto();
  $('calcPack').onclick=$('calcPack2').onclick=printCalcPack;
}

/* ---- calc pack: inputs, loads, frame actions, member capacities, checks — for the CPEng to review ---- */
/* print documents open in a new window — or, while a package is being built, are collected as HTML files */
let DOC_CAPTURE=null;
function openDoc(title,css,body){const html=`<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>${css}</style></head><body>${body}</body></html>`;
  if(DOC_CAPTURE){DOC_CAPTURE.push({title,html});return}
  const w=window.open('','_blank');if(!w){alert('Pop-up blocked — allow pop-ups for this page to print.');return}
  w.document.open();w.document.write(html);w.document.close();setTimeout(()=>{w.focus();w.print()},450)}
function printCalcPack(){
  const C=designCalc();if(!C||!C.wd){alert('The design check has not run for this shed.');return}
  const S=normalise(STATE.raw),doc={...DOC_DEFAULTS(),...STATE.doc},wd=C.wd,gd=C.gd,f2=v=>(+v).toFixed(2),f1=v=>(+v).toFixed(1),f0=v=>(+v).toFixed(0);
  const T=(head,rows)=>`<table><thead><tr>${head.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  const ss=memberSections(S),L=S.bays.reduce((a,b)=>a+b,0),rev=parseRevisions(doc.revisions).at(-1)||{rev:'A'};
  const capRow=(lbl,c)=>[lbl,f1(c.phiNc/1e3),f1(c.phiNt/1e3),f2(c.phiMb/1e6),f2(c.phiMs/1e6),f1(c.phiVv/1e3),f0(c.Ne/1e3)];
  const fr=C.frames.map(f=>[`GL-${f.line.i+1}`,f.line.pair?'pair':'single',f2(f.trib),`${pct(f.col.u)} <small>${esc(f.col.combo||'')}</small>`,`${pct(f.raf.u)} <small>${esc(f.raf.combo||'')}</small>`,f0(f.sway*1000),f0(f.vert*1000),f1(f.R.up),f1(f.R.down),f1(f.R.H)]);
  const P=C.pg,pr=(lbl,x)=>x&&x.cap&&!x.why?[lbl,`${esc(x.name)} @ ${f0(x.sp*1000)}`,f2(x.inw),f2(x.cap.inward),f2(x.outw),f2(x.cap.outward),f2(x.ws),f2(x.cap.ws),pct(x.u)]:[lbl,esc(x?.name||''),'—','—','—','—','—','—',esc(x?.why||'')];
  const f=C.fc,cp=f.colCap,rp=C.fr.rafCap;
  const body=`<header><div><h1>Structural calculations</h1><div class="sub">${[doc.project,doc.site,doc.job?'Job '+doc.job:'','Revision '+rev.rev,new Date().toISOString().slice(0,10)].filter(Boolean).map(esc).join(' · ')}</div></div>${companyLogo()?`<img src="${companyLogo().url}" alt="">`:''}</header>
  <p class="status ${C.ok?'pass':'fail'}">${C.ok?'All checks pass.':'Not all checks pass: '+C.checks.filter(c=>c.u>1).map(c=>esc(c.name)).join(', ')+'.'} Design aid output for review and certification by a Chartered Professional Engineer (PS1). Connections, bolts, base plates, knee and apex brackets are specific design.</p>
  <h2>1. Building</h2>${T(['Item','Value'],[['Type',`${S.type==='gable'?'Gable':'Single slope'} portal frame shed, cold rolled steel`],['Span (portal centrelines)',`${f0(S.W*1000)} mm`],['Eave height',`${f0(S.H*1000)} mm`],['Roof pitch',`${S.pitch}°`],['Bays',`${S.bays.map(b=>f0(b*1000)).join(' + ')} = ${f0(L*1000)} mm`],
    ['Portal frames',S.frames.map((x,i)=>`GL-${i+1} ${x==='double'?'pair':'single'}`).join(', ')],['Columns / rafters',`${ss.col[S.col][0]} / ${ss.raf[S.raf][0]}`],['Purlins / girts',`${ss.pur[S.pur][0]} @ ${f0(S.psp*1000)} / ${ss.gir[S.gir][0]} @ ${f0(S.gsp*1000)} max`],
    ['Bases',doc.desBase==='fixed'?'Fixed':'Pinned (base cleats)'],['Fly braces',`columns every ${C.restraint.fc>9?'— (none)':C.restraint.fc+' girt(s)'}, rafters every ${C.restraint.fr>9?'— (none)':C.restraint.fr+' purlin(s)'}`]])}
  <h2>2. Wind — AS/NZS 1170.2</h2>${T(['Item','Value','Reference'],[['Importance level / design life',`IL${wd.il}, 50 years → ULS 1/${wd.Rwu}, SLS 1/25`,'AS/NZS 1170.0 Table 3.3'],['Wind region',wd.region,'Fig 3.1(B)'],['V<sub>R</sub> ULS / SLS',`${f1(wd.Vu)} / ${f1(wd.Vs)} m/s`,'Table 3.1'],['M<sub>d</sub>',`${wd.md} (all directions, conservative)`,'3.3'],
    ['Average roof height h',`${f2(wd.h)} m`,'2.5'],['Terrain category, M<sub>z,cat</sub>',`${wd.tc}, ${f2(wd.mz)}`,'Table 4.1(A)'],['M<sub>s</sub>',`${wd.ms} (no shielding)`,'4.3'],['M<sub>t</sub>',`${f2(wd.mt)} — ${esc(wd.mtSrc)}`,'4.4'],['M<sub>lee</sub>',f2(wd.mlee),'4.4.3'],
    ['V<sub>des</sub> ULS / SLS',`${f1(wd.vdu)} / ${f1(wd.vds)} m/s`,'2.3'],['q = 0.6 V<sub>des</sub><sup>2</sup>',`${f2(wd.qu)} kPa ULS / ${f2(wd.qs)} kPa SLS`,'2.4'],['Internal pressure',esc(wd.cpi.why),'5.3'],['Local pressure zone a',`${f2(wd.a)} m (K<sub>l</sub> = 1.5 for cladding, purlins and girts)`,'5.4.4'],
    ['External pressure','Walls: windward +0.70, leeward Table 5.2(B), side walls Table 5.2(C). Roof: Table 5.3(A) (and (B), (C) for pitch ≥ 10°), Cpe min and max cases. K<sub>a</sub> on roofs and side walls for frames (Table 5.4).','5.4']])}
  <h2>3. Gravity loads — AS/NZS 1170.1, 1170.3</h2>${T(['Item','Value','Reference'],[['Roof dead load',`${f2(gd.gRoof)} kPa + purlins, rafters and columns self weight`,'1170.1'],['Roof live load',`${f2(gd.q)} kPa (R2, non-trafficable)`,'1170.1 Table 3.2'],['Ground snow s<sub>g</sub>',`${f2(gd.sg)} kPa (${esc(gd.sgSrc)})`,'1170.3'],['Roof snow s = μ C<sub>e</sub> s<sub>g</sub>',`${f2(gd.mu)} × ${f2(gd.ce)} × ${f2(gd.sg)} = ${f2(gd.s)} kPa`,'1170.3 Table 5.2'],
    ['Combinations (ULS)','1.35G · 1.2G + 1.5Q · 1.2G + S<sub>u</sub> · 1.2G + W<sub>u</sub> · 0.9G + W<sub>u</sub> (ψ<sub>c</sub> = 0 for roof live load)','1170.0 4.2.2'],['Combinations (SLS)',`G + W<sub>s</sub> (sway ≤ H/${doc.desSwayLim||150}); G + 0.7Q and G + W<sub>s</sub> (rafter ≤ span/${doc.desVertLim||180})`,'1170.0 App C']])}
  <h2>4. Portal frames — 2D frame analysis</h2><p>Every frame line is analysed with its loaded width; wind across the building from GL-A and GL-B (Cpe min and max, Cpi max and min) and along it from GL-1 and GL-${S.bays.length+1} (roof and side-wall coefficients at the frame's distance from the windward end). Columns in-plane effective length ${C.fc.kx} × H (${doc.desBase==='fixed'?'fixed':'pinned'} base, sway frame).</p>
  ${T(['Frame','Type','Loaded width (m)','Columns','Rafters','Sway (mm)','Rafter defl. (mm)','Uplift (kN)','Down (kN)','Base shear (kN)'],fr)}
  <h3>Member capacities (AS/NZS 4600:2018, Direct Strength Method)</h3><p>f<sub>y</sub> = 500 MPa below 1.5 mm BMT, 450 MPa above (Metalcraft). Local and distortional buckling from the Metalcraft elastic buckling stresses (f<sub>ol</sub>, f<sub>od</sub>); lateral-torsional buckling C<sub>b</sub> = 1. Section capacity φM<sub>s</sub> and shear φV<sub>v</sub> from the Metalcraft tables (×2 for pairs). Pairs: back-to-back, connected along their length.</p>
  ${T(['Member','φN<sub>c</sub> (kN)','φN<sub>t</sub> (kN)','φM<sub>b</sub> (kNm)','φM<sub>s</sub> (kNm)','φV<sub>v</sub> (kN)','N<sub>e</sub> (kN)'],[capRow(`Column ${esc(f.colP.name)}${f.line.pair?' pair':''} — outer flange in compression (girts at ${f0(C.restraint.colOuter*1000)})`,cp.outer),capRow(`Column — inner flange in compression (fly braces at ${f0(C.restraint.colInner*1000)})`,cp.inner),
    capRow(`Rafter ${esc(C.fr.rafP.name)}${C.fr.line.pair?' pair':''} — outer flange (purlins at ${f0(C.restraint.rafOuter*1000)})`,rp.outer),capRow(`Rafter — inner flange (fly braces at ${f0(C.restraint.rafInner*1000)})`,rp.inner)])}
  <h3>Governing actions</h3>${T(['Member','Combination','Mode','N* (kN)','M* (kNm)','V* (kN)','Utilisation'],[['Columns',esc(f.col.combo),esc(f.col.mode),f1(f.col.N),f2(f.col.M),f1(f.col.V),pct(f.col.u)],['Rafters',esc(C.fr.raf.combo),esc(C.fr.raf.mode),f1(C.fr.raf.N),f2(C.fr.raf.M),f1(C.fr.raf.V),pct(C.fr.raf.u)]])}
  <p class="note">Combined actions: N*/φN<sub>c</sub> + M*/(φM<sub>b</sub> α<sub>n</sub>) ≤ 1 and N*/φN<sub>s</sub> + M*/φM<sub>s</sub> ≤ 1 (cl 3.5.1, C<sub>m</sub> = 1); bending and shear (M*/φM<sub>s</sub>)<sup>2</sup> + (V*/φV<sub>v</sub>)<sup>2</sup> ≤ 1 (cl 3.3.5). N tension positive.</p>
  <h2>5. Purlins and girts — Metalcraft MS Top Hat tables</h2><p>${P.lapped?'Lapped':'Single'} span ${f2(P.span)} m (the longest bay). Roof C<sub>pe</sub> ${f2(P.cpeMin)} (worst general zone) / ${f2(P.cpeMax)}; walls +0.70 / −0.65. Edge zones use K<sub>l</sub> = 1.5. Table loads are kN/m, normal to the member; φw<sub>u</sub> outward assumes screw-fixed sheeting to the top flange.</p>
  ${T(['Member','Section','Inward w* ','φw<sub>u</sub> in','Outward w*','φw<sub>u</sub> out','w<sub>s</sub>','w<sub>s</sub> table','Utilisation'],[pr('Purlins (general)',P.purlin),pr('Purlins (edge zone)',P.purlinEdge),pr('Girts (general)',P.girt),pr('Girts (edge zone)',P.girtEdge)])}
  <h2>6. End-wall posts, bracing, footings</h2>${T(['Item','Detail','Result'],[
    ...(C.posts?[['End-wall posts',`${esc(C.posts.name)}, ${C.posts.n} per end at ${f0(C.posts.sp*1000)}, ${f2(C.posts.Hp)} m tall, simply supported. w* ${f2(C.posts.w)} kN/m, M* ${f2(C.posts.M)} kNm, φM<sub>b</sub> ${f2(C.posts.phiMb)} kNm (inner flange restrained at the column fly brace spacing)`,pct(C.posts.u)]]:[]),
    ['Wall strap bracing',`Strap 50 × 0.95 G550${C.br.layers===2?', doubled':''}, 6-14g tek screws each end, tensioned (standard detail). Longitudinal wind on the end walls ${f1(C.br.F)} kN, half to the roof plane and shared by the braced bays in each side wall (${C.br.nl} left, ${C.br.nr} right): N* ${f1(C.br.N)} kN. Capacity per strap φN<sub>t</sub> ${f1(C.br.strap)} kN (0.9 A<sub>g</sub> f<sub>y</sub>, 0.65 A<sub>n</sub> f<sub>u</sub> across two screw holes); screws ${f1(C.br.screws1)} kN single / ${f1(C.br.screws2)} kN doubled (6 × 14g, cl 5.4.2.3, φ 0.5); used ${f1(C.br.phiNt)} kN. Roof bracing and the end-wall load path: specific design.`,C.br.missing?'—':pct(C.br.u)],
    ['F1 pad footings',`${C.ft.pad} square × ${C.ft.dep} deep (${f1(C.ft.Wt)} kN concrete). Uplift ${f1(C.R.up)} kN ≤ 0.9 × weight; bearing (${f1(C.R.down)} kN + 1.2 × weight) ≤ ${C.ft.phi} × ${C.ft.qu} kPa × area.${C.ft.need?` Smallest square pad that works at this depth: ${C.ft.need} mm.`:''} Base shear ${f1(C.R.H)} kN to the slab: specific design.`,pct(C.ft.u)]])}
  <h2>7. Summary</h2>${T(['Check','Member','Utilisation','Governing'],C.checks.map(c=>[esc(c.name),esc(c.sec),pct(c.u),esc(c.where)]))}
  ${C.warn.length?`<h2>8. Notes</h2><ul>${C.warn.map(w=>`<li>${esc(w)}</li>`).join('')}</ul>`:''}
  <h2>${C.warn.length?9:8}. Limitations</h2><ul><li>Connections (knee, apex and base brackets, bolts, purlin cleats), the roof bracing and end-wall load path, and the slab are not designed here.</li><li>Wind: AS/NZS 1170.2:2011 regional speeds and multipliers; M<sub>d</sub> = 1; site multipliers are entered or screened, and must be confirmed for the site.</li><li>Snow: the ground snow load is entered or taken from the snow zone and altitude, and must be confirmed (AS/NZS 1170.3).</li><li>Earthquake actions are not checked: for light steel sheds wind normally governs, but the engineer confirms this.</li><li>Section data and span tables: Metalcraft Roofing Structural Guide, April 2020 (two evident typographical errors corrected conservatively).</li></ul>`;
  const css=`body{font:10.5pt/1.4 Arial,Helvetica,sans-serif;color:#111;margin:14mm}header{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #c8102e;padding-bottom:6px;margin-bottom:10px}header img{height:12mm}h1{font-size:17pt;margin:0}.sub{color:#555;font-size:9.5pt}h2{font-size:12.5pt;margin:16px 0 6px;border-bottom:1px solid #ccc;padding-bottom:2px;break-after:avoid}h3{font-size:10.5pt;margin:10px 0 4px}table{border-collapse:collapse;width:100%;margin:4px 0 8px;font-size:9pt;break-inside:auto}th{background:#f0f0ee;text-align:left}th,td{border:1px solid #d6d6d4;padding:3px 5px;vertical-align:top}tr{break-inside:avoid}small{color:#666}.status{padding:6px 9px;border-radius:5px;font-weight:600}.status.pass{background:#e8f3e8}.status.fail{background:#fbe9ea;color:#8a0f1e}.note{font-size:8.5pt;color:#444}@page{size:A4;margin:0}`;
  openDoc(`Calcs — ${doc.project||'shed'}`,css,body);
}

/* ---- parts list: summary on the Drawings tab, CSV for the manufacturer, printable PDF ---- */
function currentParts(){const o=STATE.out;if(!o||!o.M)return null;try{return partsList(o.M,{...DOC_DEFAULTS(),...STATE.doc})}catch(e){console.error(e);return null}}
function renderParts(out){const P=out.M?partsList(out.M,{...DOC_DEFAULTS(),...out.M.doc}):null,host=$('partsSum');STATE.parts=P;if(!P){host.innerHTML='';return}
  const f0=v=>Math.round(v).toLocaleString();
  host.innerHTML=`<div class="dc-basis"><b>${P.parts.length} part marks · ${P.pieces} pieces · ${f0(P.steelKg+P.bracketKg)} kg steel</b> (${f0(P.steelKg)} kg sections, ${f0(P.bracketKg)} kg brackets). Longest piece ${f0(Math.max(...P.bySec.map(s=>s.longest)))} mm; limit ${f0(P.maxL)} mm.</div>
   <table class="dc-tab">${P.bySec.map(s=>`<tr><td>${esc(s.sec)}<div class="dc-sub">${esc(s.grade)}, ${esc(s.coat)}</div></td><td>${s.pieces} pcs · ${s.m.toFixed(1)} m</td><td class="dc-u">${f0(s.kg)} kg</td></tr>`).join('')}</table>
   ${P.notes.map(n=>`<div class="warnitem">${esc(n)}</div>`).join('')}`;
  const dn=$('dlPartsNote');if(dn)dn.textContent=`${P.parts.length} part marks, ${P.pieces} pieces, ${f0(P.steelKg+P.bracketKg)} kg steel.${P.notes.length?' '+P.notes.join(' '):''}`}
const csvCell=v=>{const s=String(v??'');return/[",\n]/.test(s)?`"${s.replace(/"/g,'""')}"`:s};
function partsCsvText(){const P=currentParts();if(!P)return'';const d={...DOC_DEFAULTS(),...STATE.doc},rows=[];
  rows.push(['Kitset parts list',d.project],['Job',d.job],['Client',d.client],['Site',d.site],['Date',new Date().toISOString().slice(0,10)],['Revision',(parseRevisions(d.revisions).at(-1)||{}).rev||''],[]);
  rows.push(['Mark','Description','Section','Grade','Coating','Length (mm)','Qty','Holes','kg/m','kg each','kg total','Location']);
  for(const g of P.parts)rows.push([g.mark,g.desc,g.sec.name,g.grade,g.coat,g.len,g.qty,g.holeText,(g.sec.kg||0).toFixed(2),g.kgEach.toFixed(2),g.kgTotal.toFixed(1),g.where]);
  const pm=P.parts.filter(g=>g.punch&&g.punch.length);
  if(pm.length){rows.push([],['Punch schedule — X along the member from End A, Y across the web from the web centreline (+ towards the rafter top flange / column inside face)'],['Mark','Section','Length (mm)','Qty','End A','Hole','X from End A (mm)','Y from web CL (mm)','Dia (mm)','Face','For']);
    for(const g of pm)g.punch.forEach((h,i)=>rows.push([g.mark,g.sec.name,g.len,g.qty,g.endA,i+1,h.x,h.y,h.dia,h.face,h.br]))}
  rows.push([],['Brackets, bolts, anchors and screws'],['Group','Item','Qty','Unit']);
  for(const h of P.hardware)rows.push([h.group,h.spec,h.qty,h.unit]);
  rows.push([],['Totals by section'],['Section','Grade','Coating','Pieces','Metres','kg']);
  for(const s of P.bySec)rows.push([s.sec,s.grade,s.coat,s.pieces,s.m.toFixed(1),s.kg.toFixed(1)]);
  rows.push(['Brackets','','','','',P.bracketKg.toFixed(1)],['Total steel','','','',P.pieces,(P.steelKg+P.bracketKg).toFixed(1)]);
  if(P.notes.length){rows.push([],['Notes']);for(const n of P.notes)rows.push([n])}
  return'\ufeff'+rows.map(r=>r.map(csvCell).join(',')).join('\r\n')}
function downloadPartsCsv(){const s=partsCsvText();if(s)dl(`${jobName()} - parts list.csv`,s,'text/csv')}
function printParts(){const P=currentParts();if(!P)return;const d={...DOC_DEFAULTS(),...STATE.doc},rev=(parseRevisions(d.revisions).at(-1)||{}).rev||'',f1=v=>(+v).toFixed(1),f0=v=>Math.round(v).toLocaleString();
  const T=(h,rs)=>`<table><thead><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${rs.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  const body=`<header><div><h1>Kitset parts list</h1><div class="sub">${[d.project,d.site,d.job?'Job '+d.job:'',rev?'Revision '+rev:'',new Date().toISOString().slice(0,10)].filter(Boolean).map(esc).join(' · ')}</div></div>${companyLogo()?`<img src="${companyLogo().url}" alt="">`:''}</header>
   <p class="sum">${P.parts.length} part marks · ${P.pieces} pieces · ${f0(P.steelKg+P.bracketKg)} kg steel · longest piece ${f0(Math.max(...P.bySec.map(s=>s.longest)))} mm · purlins and girts ${P.lapped?'lapped':'single span'}</p>
   ${P.notes.map(n=>`<p class="warn">${esc(n)}</p>`).join('')}
   <h2>Parts</h2>${T(['Mark','Description','Section','Grade / coating','Length','Qty','Holes','kg each','kg total','Location'],P.parts.map(g=>[`<b>${esc(g.mark)}</b>`,esc(g.desc),esc(g.sec.name),`${esc(g.grade)}<br><small>${esc(g.coat)}</small>`,g.len,g.qty,esc(g.holeText)||'—',f1(g.kgEach),f1(g.kgTotal),`<small>${esc(g.where)}</small>`]))}
   ${punchHtml(P)}
   <h2>Brackets, bolts, anchors and screws</h2>${T(['Group','Item','Qty'],P.hardware.map(h=>[esc(h.group),esc(h.spec),h.qty]))}
   <h2>Totals by section</h2>${T(['Section','Grade','Coating','Pieces','Metres','kg'],[...P.bySec.map(s=>[esc(s.sec),esc(s.grade),esc(s.coat),s.pieces,f1(s.m),f1(s.kg)]),['Brackets','','','','',f1(P.bracketKg)],['<b>Total</b>','','','<b>'+P.pieces+'</b>','','<b>'+f1(P.steelKg+P.bracketKg)+'</b>']])}
   <h2>Site works (not in the kitset)</h2>${T(['Item','Quantity'],[[`F1 pad footings (${P.site.pads})`,`${P.site.padM3.toFixed(2)} m³ concrete`],['Floor slab',P.site.slabM3?`${P.site.slabM3.toFixed(2)} m³ concrete`:'none']])}`;
  const css=`body{font:9.5pt/1.35 Arial,Helvetica,sans-serif;color:#111;margin:10mm}header{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #c8102e;padding-bottom:6px;margin-bottom:8px}header img{height:11mm}h1{font-size:16pt;margin:0}.sub{color:#555;font-size:9pt}h2{font-size:11.5pt;margin:14px 0 5px}table{border-collapse:collapse;width:100%;font-size:8.5pt}th{background:#f0f0ee;text-align:left}th,td{border:1px solid #d6d6d4;padding:3px 4px;vertical-align:top}tr{break-inside:avoid}small{color:#666}.sum{font-weight:600}.pm{break-inside:avoid;margin:0 0 10px}.pm h3{font-size:9.5pt;margin:8px 0 3px}.pt{width:auto;min-width:40%}.warn{background:#fff6e5;border:1px solid #e9cf96;padding:5px 8px;border-radius:4px}@page{size:A4 landscape;margin:0}`;
  openDoc(`Parts list — ${d.project||'shed'}`,css,body)}
/* punch schedule for the manufacturer: a schematic of each holed part mark (both ends to scale, middle broken out)
   with running X dimensions from End A, and the exact hole table */
function punchSvg(g){const d=g.sec.d||250,L=g.len,near=g.punch.filter(h=>h.x<L/2),far=g.punch.filter(h=>h.x>=L/2);
  const zA=near.length?Math.max(...near.map(h=>h.x))+140:0,zB=far.length?L-Math.min(...far.map(h=>h.x))+140:0,gap=zB?150:0,k=.6,OX=128,OY=46,FS=9;
  const X=x=>OX+(x<L/2?x:zA+gap+(x-(L-zB)))*k,Y=y=>OY+(d/2-y)*k,y0=Y(d/2),y1=Y(-d/2),xL=X(0),xR=zB?X(L):X(zA);
  const r1=y1+20,r2=y1+44,r3=y1+68,W=xR+40,H=r3+16;
  let o=`<svg viewBox="0 0 ${W.toFixed(0)} ${H.toFixed(0)}" width="${W.toFixed(0)}" style="max-width:100%;font:${FS}px Arial">`;
  const ln=(x1,y1_,x2,y2,c='#333',w=.5)=>o+=`<line x1="${x1}" y1="${y1_}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}"/>`;
  const tick=(x,y)=>ln(x-3,y+3,x+3,y-3,'#111',.8);
  const tw=t=>String(t).length*FS*.56;
  /* horizontal chain dimension between two x positions on row y: text above the line, centred, or outside if tight */
  const hdim=(xa,xb,y,txt,bold)=>{ln(xa,y,xb,y);tick(xa,y);tick(xb,y);const c=(xa+xb)/2,fits=xb-xa>tw(txt)+6;
    o+=`<text x="${fits?c:xb+4}" y="${y-3}" text-anchor="${fits?'middle':'start'}"${bold?' font-weight="bold"':''}>${txt}</text>`};
  /* member: one piece, double break with white between */
  o+=`<rect x="${xL}" y="${y0}" width="${xR-xL}" height="${y1-y0}" fill="#f4f4f2" stroke="#111" stroke-width=".9"/>`;
  ln(xL-8,Y(0),xR+8,Y(0),'#c8102e',.5);o=o.replace(/(<line[^>]*stroke="#c8102e"[^>]*)\/>$/,'$1 stroke-dasharray="7 2 1.5 2"/>');
  if(zB){const bx=OX+(zA+gap/2)*k,m=(y0+y1)/2,w=10;
    const zz=x=>`M${x} ${y0-8}V${m-8}l5 4l-10 8l5 4V${y1+8}`,pts=x=>[[x,y0-8],[x,m-8],[x+5,m-4],[x-5,m+4],[x,m+8],[x,y1+8]];
    o+=`<polygon points="${[...pts(bx-w),...pts(bx+w).reverse()].map(p=>p.join(' ')).join(' ')}" fill="#fff"/>`;
    o+=`<path d="${zz(bx-w)}${zz(bx+w)}" fill="none" stroke="#111" stroke-width=".7"/>`}
  /* holes */
  for(const h of g.punch)o+=`<circle cx="${X(h.x)}" cy="${Y(h.y)}" r="${Math.max(2.5,h.dia/2*k)}" fill="#fff" stroke="#111" stroke-width=".9"/>`;
  const xs=[...new Set(g.punch.map(h=>h.x))].sort((a,b)=>a-b);
  /* extension lines from each hole column down to the running row */
  for(const x of xs)ln(X(x),y1+3,X(x),r2+3,'#888',.4);
  ln(xL,y1+3,xL,r3+3,'#888',.4);ln(xR,y1+3,xR,r3+3,'#888',.4);
  /* row 1 — chain: end A to first hole, hole to hole within each end group, last hole to end B */
  const chain=(pts)=>{for(let i=0;i<pts.length-1;i++)hdim(X(pts[i]),X(pts[i+1]),r1,pts[i+1]-pts[i])};
  const nx=[...new Set(near.map(h=>h.x))].sort((a,b)=>a-b),fx=[...new Set(far.map(h=>h.x))].sort((a,b)=>a-b);
  if(nx.length)chain([0,...nx]);if(fx.length)chain([...fx,L]);
  /* row 2 — running (ordinate) from End A: 0 at End A, value at every hole column */
  ln(xL,r2,X(xs.at(-1)),r2,'#333',.5);o+=`<text x="${xL+2}" y="${r2-3}" font-size="${FS-1}">0</text>`;
  for(const x of xs){tick(X(x),r2);const t=String(x);o+=`<text x="${X(x)+2}" y="${r2-3}" font-weight="bold">${t}</text>`}
  o+=`<text x="${xL-6}" y="${r1+3}" text-anchor="end" font-size="${FS-1.5}" fill="#555">CENTRES</text><text x="${xL-6}" y="${r2+3}" text-anchor="end" font-size="${FS-1.5}" fill="#555">FROM END A</text>`;
  /* row 3 — overall */
  hdim(xL,xR,r3,`${L} OVERALL`,true);
  /* Y dimensions up the left (like the length: edge distance, centres, overall):
     inner — edge to row, row to centreline; middle — edge / row centres / edge; outer — overall web depth */
  const ys=[...new Set(g.punch.map(h=>h.y))].sort((a,b)=>b-a),half=d/2;
  const vdim=(vx,vals,boldIx)=>{ln(vx,Y(vals[0]),vx,Y(vals.at(-1)));for(const v of vals){tick(vx,Y(v));ln(vx-3,Y(v),xL-2,Y(v),'#999',.35)}
    for(let i=0;i<vals.length-1;i++){const a=Y(vals[i]),b=Y(vals[i+1]),t=Math.round(vals[i]-vals[i+1])+(i===boldIx?' CRS':'');
      o+=`<text transform="translate(${vx-4} ${(a+b)/2}) rotate(-90)" text-anchor="middle"${i===boldIx?' font-weight="bold"':''}>${t}</text>`}};
  vdim(xL-16,[...new Set([half,...ys,0,-half])].sort((a,b)=>b-a),-1);
  if(ys.length>1)vdim(xL-40,[half,ys[0],ys.at(-1),-half],1);
  vdim(xL-64,[half,-half],-1);o+=`<text transform="translate(${xL-80} ${Y(0)}) rotate(-90)" text-anchor="middle" font-size="${FS-1.5}" fill="#555">WEB DEPTH</text>`;
  o+=`<text x="${xR+4}" y="${Y(0)+3}" font-size="${FS-1.5}" fill="#c8102e">CL</text>`;
  /* labels: ends, bracket groups, hole size */
  o+=`<text x="${xL}" y="${y0-24}" font-weight="bold">END A (${esc(g.endA.toUpperCase())})</text>`;if(zB)o+=`<text x="${xR}" y="${y0-24}" text-anchor="end" font-weight="bold">END B (${esc(g.endB.toUpperCase())})</text>`;
  const grp={};for(const h of g.punch)if(h.br)(grp[h.br]??=[]).push(h);
  for(const [br,hs] of Object.entries(grp)){const xx=hs.map(h=>h.x),a=X(Math.min(...xx)),b=X(Math.max(...xx)),yy=y0-6;
    o+=`<path d="M${a} ${yy+3}V${yy}H${b}V${yy+3}" fill="none" stroke="#c8102e" stroke-width=".6"/><text x="${(a+b)/2}" y="${yy-3}" text-anchor="middle" fill="#c8102e">${esc(br.split(' ')[0])} — ${hs.length} × Ø${hs[0].dia}</text>`}
  return o+'</svg>'}
function punchHtml(P){const pm=P.parts.filter(g=>g.punch&&g.punch.length);if(!pm.length)return'';
  return`<h2 style="break-before:page">Punch schedule (holes for the roll former)</h2><p class="sum">X = along the member from End A (column base / rafter eave or low end). Y = across the web from the web centreline, + towards the rafter top flange or the column's inside face. All holes punched in the web. These are the holes in the C sections that the bracket bolts pass through — the brackets themselves come pre-drilled to the standard details; the bracket each hole group is for is marked in red. Positions are the dimensioned values from the standard connection details — do not scale.</p>
   ${pm.map(g=>`<div class="pm"><h3>${esc(g.mark)} — ${esc(g.desc)} · ${esc(g.sec.name)} · ${g.len} long · qty ${g.qty}</h3>${punchSvg(g)}
    <table class="pt"><thead><tr><th>Hole</th><th>X from End A</th><th>Y from web CL</th><th>Ø</th><th>For</th></tr></thead><tbody>${g.punch.map((h,i)=>`<tr><td>${i+1}</td><td>${h.x}</td><td>${h.y>0?'+':''}${h.y}</td><td>${h.dia}</td><td>${esc(h.br)}</td></tr>`).join('')}</tbody></table></div>`).join('')}`}
function initParts(){$('partsCsv').onclick=downloadPartsCsv;$('partsPdf').onclick=printParts}

/* ---- SPACE GASS text file: every frame line as a 2D portal with the design loads and combinations ---- */
function downloadSpaceGass(){
  const S=normalise(STATE.raw),doc={...DOC_DEFAULTS(),...(STATE.doc||{})};
  let r=null;try{r=DESIGN.spaceGass(S,doc,memberSections(S),0,{job:jobName()})}catch(e){console.error(e);alert('The SPACE GASS file could not be made: '+e.message);return}
  if(!r){alert('The SPACE GASS export covers cold rolled (Metalcraft MC) portal frames.');return}
  dl(`${jobName()} - SPACE GASS.txt`,r.text,'text/plain')}
