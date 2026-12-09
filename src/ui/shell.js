'use strict';
/* =====================================================================
   DESIGNER UI — layout and workflow shared with the Timber Pole Shed Designer:
   step tabs, clickable wall plan, new-job pop-ups, company logo, sheet viewer,
   Downloads page, and the 3D model generator built into this file.
   ===================================================================== */
const APP_VERSION='2026.11.2';
const OP_KINDS=[['rollers','roller','Roller door'],['doors','door','PA door'],['windows','window','Window']];
const WALL_NAME={right:'GL-A side wall',left:'GL-B side wall',front:'GL-1 end wall',rear:'end wall'};
const wallLabel=(R,wall,bay)=>wall==='rear'?`GL-${R.bays.length+1} end wall`:wall==='front'?'GL-1 end wall':`${WALL_NAME[wall]} · bay ${bay+1} (GL-${bay+1} to GL-${bay+2})`;
const opsAt=(R,wall,bay)=>{const out=[];for(const [key,kind,name] of OP_KINDS)(R[key]||[]).forEach((o,i)=>{if(o.wall===wall&&(wall==='front'||wall==='rear'||+o.bay===bay))out.push({key,kind,name,o,i})});return out};
/* a new opening sized to fit the wall it goes in */
function newOpening(R,key,wall,bay){
  const o=clone(OPEN_DEF[key==='doors'?'door':key==='windows'?'window':'roller']);o.wall=wall;o.bay=wall==='front'||wall==='rear'?0:bay;
  const clearW=(wall==='front'||wall==='rear'?R.W:R.bays[bay]||R.bays[0])*1000-400,clearH=R.H*1000-300;
  o.width=Math.max(600,Math.min(o.width,Math.floor(clearW/10)*10));o.height=Math.max(600,Math.min(o.height,Math.floor(clearH/10)*10));
  if(key==='windows')o.sill=Math.max(0,Math.min(o.sill,clearH-o.height));
  const n=opsAt(R,wall,bay).length;if(n)o.offset=(n%2?1:-1)*Math.ceil(n/2)*Math.round((o.width+400)/50)*50;   // side by side, not on top of each other
  return o;
}
/* ---- plan of the shed: walls split at each portal, end walls, grid bubbles ---- */
function wallPlanSVG(R,o={}){
  const L=R.bays.reduce((a,b)=>a+b,0),W=R.W,m=34,VW=360,s=Math.min((VW-2*m)/L,170/W),VH=W*s+2*m+(o.dims?16:0);
  const X=z=>m+z*s,Y=x=>m+(W-x)*s,zs=[0];R.bays.forEach(b=>zs.push(zs.at(-1)+b));
  const fillOf=ops=>{const on=ops.filter(q=>q.o.enabled!==false);return on.some(q=>q.key==='rollers')?'#3b3f42':on.some(q=>q.key==='doors')?'#5f86ab':on.some(q=>q.key==='windows')?'#9fcde3':'#d6d9d6'};
  const tag=ops=>{const c={rollers:0,doors:0,windows:0};ops.forEach(q=>{if(q.o.enabled!==false)c[q.key]++});return[c.rollers?(c.rollers>1?c.rollers:'')+'RD':'',c.doors?(c.doors>1?c.doors:'')+'PA':'',c.windows?(c.windows>1?c.windows:'')+'W':''].filter(Boolean).join(' ')};
  const isSel=(w,b)=>o.sel&&o.sel.wall===w&&(w==='front'||w==='rear'||o.sel.bay===b);
  let g=`<rect x="${X(0)}" y="${Y(W)}" width="${L*s}" height="${W*s}" fill="#fff" stroke="none"/>`;
  zs.forEach((z,i)=>{g+=`<line x1="${X(z)}" y1="${Y(W)-16}" x2="${X(z)}" y2="${Y(0)+16}" stroke="#9aa0a0" stroke-dasharray="4 3" stroke-width=".8"/><circle cx="${X(z)}" cy="${Y(W)-24}" r="8" fill="#fff" stroke="#d0575b" stroke-width="1.4"/><text x="${X(z)}" y="${Y(W)-20.5}" font-size="10" text-anchor="middle" fill="#333">${i+1}</text>`});
  for(const [x,n] of [[W,'A'],[0,'B']])g+=`<line x1="${X(0)-16}" y1="${Y(x)}" x2="${X(L)+16}" y2="${Y(x)}" stroke="#9aa0a0" stroke-dasharray="4 3" stroke-width=".8"/><circle cx="${X(0)-24}" cy="${Y(x)}" r="8" fill="#fff" stroke="#d0575b" stroke-width="1.4"/><text x="${X(0)-24}" y="${Y(x)+3.5}" font-size="10" text-anchor="middle" fill="#333">${n}</text>`;
  const seg=(wall,bay,x,y,w,h,lx,ly)=>{const ops=opsAt(R,wall,bay),t=tag(ops);
    return`<g class="${o.static?'':'wp-seg'}${isSel(wall,bay)?' wp-sel':''}" data-wall="${wall}" data-bay="${bay}"><title>${esc(wallLabel(R,wall,bay))}${ops.length?': '+ops.map(q=>q.name).join(', '):''}${o.static?'':' — click to add or remove openings'}</title><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${fillOf(ops)}" stroke="#fff" stroke-width="1"/>${t?`<text x="${lx}" y="${ly}" font-size="9" font-weight="700" text-anchor="middle" fill="#333" pointer-events="none">${t}</text>`:''}</g>`};
  const th=9;
  R.bays.forEach((b,i)=>{const x0=X(zs[i])+2,w=b*s-4,cx=X(zs[i]+b/2);
    g+=seg('right',i,x0,Y(W)-th/2,w,th,cx,Y(W)+th/2+11);g+=seg('left',i,x0,Y(0)-th/2,w,th,cx,Y(0)-th/2-4)});
  g+=seg('front',0,X(0)-th/2,Y(W)+2,th,W*s-4,X(0)+th/2+12,Y(W/2)+3);g+=seg('rear',0,X(L)-th/2,Y(W)+2,th,W*s-4,X(L)-th/2-12,Y(W/2)+3);
  if(o.dims){const y=Y(0)+30;g+=`<line x1="${X(0)}" y1="${y}" x2="${X(L)}" y2="${y}" stroke="#555" stroke-width=".8"/>`;zs.forEach((z,i)=>{g+=`<line x1="${X(z)}" y1="${y-4}" x2="${X(z)}" y2="${y+4}" stroke="#555" stroke-width=".8"/>`;if(i)g+=`<text x="${X((zs[i-1]+z)/2)}" y="${y-3}" font-size="8.5" text-anchor="middle" fill="#444">${Math.round(R.bays[i-1]*1000)}</text>`})}
  return`<svg viewBox="0 0 ${VW} ${VH}" xmlns="http://www.w3.org/2000/svg" font-family="system-ui,Segoe UI,sans-serif">${g}</svg>`;
}
function planSummary(R){const n=k=>(R[k]||[]).filter(o=>o.enabled!==false).length;
  return`${n('rollers')} roller door${n('rollers')===1?'':'s'} · ${n('doors')} PA door${n('doors')===1?'':'s'} · ${n('windows')} window${n('windows')===1?'':'s'}. RD roller door · PA personnel door · W window.`}
/* click a wall: pop-up menu to add an opening there or remove one */
function wirePlan(host,getR,commit,onPick){if(!host)return;
  host.querySelectorAll('.wp-seg').forEach(g=>g.addEventListener('click',e=>{e.stopPropagation();const wall=g.dataset.wall,bay=+g.dataset.bay;if(onPick)onPick(wall,bay);wallMenu(e,getR(),wall,bay,commit)}))}
function wallMenu(e,R,wall,bay,commit){const box=$('wpMenu'),ops=opsAt(R,wall,bay);
  box.innerHTML=`<div class="wpm-h">${esc(wallLabel(R,wall,bay))}</div>`+OP_KINDS.map(([key,,name])=>`<button type="button" data-add="${key}">+ ${name}</button>`).join('')
    +(ops.length?`<div class="note" style="margin:8px 4px 2px">In this wall</div>`+ops.map(q=>`<div class="wpm-op"><span>${q.name} ${R[q.key].indexOf(q.o)+1} — ${q.o.width} × ${q.o.height}</span><button type="button" data-rm="${q.key}" data-i="${q.i}">Remove</button></div>`).join(''):'');
  box.style.display='block';const r=box.getBoundingClientRect(),x=Math.min(e.clientX+6,innerWidth-r.width-8),y=Math.min(e.clientY+6,innerHeight-r.height-8);box.style.left=Math.max(8,x)+'px';box.style.top=Math.max(8,y)+'px';
  box.querySelectorAll('[data-add]').forEach(b=>b.onclick=()=>{const R2=clone(R),k=b.dataset.add;R2[k].push(newOpening(R2,k,wall,bay));box.style.display='none';commit(R2)});
  box.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{const R2=clone(R);R2[b.dataset.rm].splice(+b.dataset.i,1);box.style.display='none';commit(R2)});
}
document.addEventListener('click',e=>{const b=$('wpMenu');if(Date.now()-(window.MENU_T||0)<400)return;if(b&&b.style.display==='block'&&!b.contains(e.target))b.style.display='none'});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){const b=$('wpMenu');if(b)b.style.display='none'}});

const STEP_ICON={job:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 3h6v3H9zM8.5 11h7M8.5 15h5"/>',
  size:'<path d="M4 12l8-6 8 6M6 10.5V17h12v-6.5M3 20.5h18M3 19v3M21 19v3"/>',walls:'<path d="M4 20V6h16v14M2.5 20h19"/><rect x="9" y="12" width="6" height="8"/>',
  clad:'<path d="M12 3.5l8.5 4.5-8.5 4.5L3.5 8z"/><path d="M3.5 12.5l8.5 4.5 8.5-4.5M3.5 16.5l8.5 4.5 8.5-4.5"/>',members:'<path d="M6 4h12M6 20h12M12 4v16"/>',
  qc:'<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>'};
/* ---- step tabs: show one group of settings at a time (3D Model page and Drawings page) ---- */
function makeSteps(px,tab,T){const sp=$('sidePanel'),brand=sp.querySelector('.brand');
  const tabs=document.createElement('div');tabs.className='steps';tabs.id=px+'Tabs';tabs.innerHTML=T.map((t,i)=>`<button type="button" data-k="${t[0]}" title="${i+1}. ${esc(t[2])}"><b>${STEP_ICON[t[0]]?`<svg viewBox="0 0 24 24">${STEP_ICON[t[0]]}</svg>`:i+1}</b><span>${esc(t[1])}</span></button>`).join('');
  const hd=document.createElement('div');hd.className='step-head';hd.id=px+'Head';const nav=document.createElement('div');nav.className='step-nav';nav.id=px+'Nav';
  brand.after(tabs);tabs.after(hd);sp.appendChild(nav);
  let cur=T[0];const on=()=>document.body.classList.contains(tab),cls=px+'-show',solo=px+'-solo';
  const apply=()=>{const want=new Set();for(const q of cur[4])sp.querySelectorAll(q).forEach(e=>want.add(e));
    sp.querySelectorAll('.'+cls).forEach(e=>{if(!want.has(e))e.classList.remove(cls,solo)});
    const dets=[...want].filter(e=>e.tagName==='DETAILS');
    want.forEach(e=>{e.classList.add(cls);if(e.tagName==='DETAILS'){e.classList.toggle(solo,dets.length===1);if(!e.open)e.open=true}})};
  const go=k=>{const i=Math.max(0,T.findIndex(t=>t[0]===k));cur=T[i];try{sessionStorage.setItem('cr-'+px,cur[0])}catch(e){}
    tabs.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.k===cur[0]));hd.innerHTML=`<h2>${esc(cur[2])}</h2><p>${esc(cur[3])}</p>`;
    nav.innerHTML=(i>0?`<button type="button" data-go="${T[i-1][0]}">← ${esc(T[i-1][2])}</button>`:'')+(i<T.length-1?`<button type="button" class="next" data-go="${T[i+1][0]}">${esc(T[i+1][2])} →</button>`:'');
    nav.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>go(b.dataset.go));apply();sp.scrollTop=0};
  tabs.querySelectorAll('button').forEach(b=>b.onclick=()=>go(b.dataset.k));
  sp.addEventListener('click',e=>{if(!on())return;const s=e.target.closest('summary');if(s&&s.parentElement.classList.contains(cls))e.preventDefault()},true);   // sections stay open inside a step
  new MutationObserver(apply).observe($('modelForm'),{childList:true});   // the members form is rebuilt on every change
  let k0=T[0][0];try{k0=sessionStorage.getItem('cr-'+px)||k0}catch(e){}go(k0);
  document.body.classList.add('steps-on');return{go};
}
function initSteps(){const sec=k=>`#modelForm>details[data-sec="${k}"]`;
  STEPS.model=makeSteps('pt','tab-model',[
    ['job','Job & site','Job & site','Saved jobs, the project and title block, and the site and design loads.',['#sidePanel>details.job','#projSec','#siteSec']],
    ['size','Size','Size & bays','Roof type, span, eave height and pitch, the bays along the shed and the overall slab footprint.',[sec('geo'),sec('bays'),sec('dims')]],
    ['walls','Walls','Walls, openings & bracing','Click a wall bay on the plan — or in the set-out plan and elevations — to add a roller door, PA door or window; then the cross bracing.',[sec('plan'),sec('rollers'),sec('doors'),sec('windows'),sec('brace')]],
    ['clad','Cladding','Cladding, slab & footings','Roof and wall cladding, the concrete slab and the F1 pad footings under the portal columns.',[sec('clad'),sec('found')]],
    ['members','Members','Steel members','Size them automatically, or pick the portal columns and rafters, girts, purlins, end-wall posts and frame type. Click any member in a view to see and change it.',['#desMem',sec('members')]],
    ['qc','Check','Design check','Every member checked to AS/NZS 1170 and AS/NZS 4600 on every change, with the design basis and the calc pack.',['#qcPanel']]]);
}
const STEPS={};

/* ---- company logo: built-in default or one loaded on this computer; panel and sheet title blocks ---- */
const BRAND_LOGO='__BRAND_LOGO__',LOGO_KEY='crCompanyLogo';
let LOGO_AR=6.3;
function companyLogo(){let url='';try{url=localStorage.getItem(LOGO_KEY)||''}catch(e){}if(url==='none')return null;url=url||BRAND_LOGO;return/^data:image\//.test(url)?{url,ar:LOGO_AR}:null}
function refreshLogo(){const L=companyLogo();document.querySelectorAll('img.rce-logo').forEach(im=>{if(L){im.src=L.url;im.hidden=false}else{im.removeAttribute('src');im.hidden=true}});
  const mk=$('brandMark');if(mk)mk.hidden=!!L;
  if(L){const t=new Image();t.onload=()=>{const ar=t.naturalWidth/t.naturalHeight||6.3;if(Math.abs(ar-LOGO_AR)>.01){LOGO_AR=ar;try{render()}catch(e){}}};t.src=L.url}}
function initLogo(){const f=$('logoFile');$('logoPick').onclick=()=>f.click();
  $('logoClear').onclick=()=>{try{localStorage.setItem(LOGO_KEY,'none')}catch(e){}refreshLogo();render()};
  f.onchange=()=>{const file=f.files[0];if(!file)return;const r=new FileReader();r.onload=()=>{try{localStorage.setItem(LOGO_KEY,r.result)}catch(e){alert('That logo is too large to keep in this browser — try a smaller PNG or JPEG.')}refreshLogo();render()};r.readAsDataURL(file);f.value=''};
  refreshLogo()}

/* ---- sheet viewer: tap a sheet to see it full screen ---- */
let SV_Z=1;
function svShow(title,svg){$('svTitle').textContent=title;$('svBox').innerHTML=svg;SV_Z=1;$('svBox').style.width='calc(100% - 24px)';$('sheetViewer').hidden=false}
function initViewer(){$('svClose').onclick=()=>{$('sheetViewer').hidden=true;$('svBox').innerHTML=''};
  const z=k=>{SV_Z=Math.max(.5,Math.min(6,SV_Z*k));$('svBox').style.width=`calc(${SV_Z*100}% - 24px)`};$('svIn').onclick=()=>z(1.4);$('svOut').onclick=()=>z(1/1.4);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('sheetViewer').hidden)$('svClose').click()});
  $('sheets').addEventListener('click',e=>{const w=e.target.closest('.svgwrap');if(!w||e.target.closest('button,select'))return;const i=+w.dataset.i;const sh=STATE.out.sheets[i];
    svShow(`${sh.dwg} — ${sh.name}`,STATE.out.svgs[i].replace(/ width="[\d.]+mm" height="[\d.]+mm"/,''))})}

/* ---- workspaces (Design · Drawings · Kitset · Quote · Downloads), slide-in panel, theme ---- */
function showTab(id){document.querySelectorAll('.app-tabs [data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===id));
  document.querySelectorAll('.workspace').forEach(w=>w.hidden=w.id!==id);
  document.body.classList.toggle('tab-model',id==='designWs');document.body.classList.remove('panel-open');
  if(id==='designWs'){requestAnimationFrame(()=>{try{$('modelFrame').contentWindow.postMessage({type:'cr-shed-resize'},'*')}catch(e){}});cadRefresh()}
  if(id==='drawWorkspace')requestModelSnapshot();
  if(id==='dlWorkspace')dlSummary();
  try{sessionStorage.setItem('cr-tab',id)}catch(e){}}
const THEME_KEY='cold-rolled-theme';
function setTheme(t){document.documentElement.dataset.theme=t;try{localStorage.setItem(THEME_KEY,t)}catch(e){}if(typeof cadRefresh==='function')cadRefresh()}
function initShell(){const av=$('appVersion');if(av)av.textContent=APP_VERSION;
  let t='light';try{t=localStorage.getItem(THEME_KEY)||'light'}catch(e){}document.documentElement.dataset.theme=t;
  $('themeBtn').onclick=()=>setTheme(document.documentElement.dataset.theme==='dark'?'light':'dark');
  document.querySelectorAll('.app-tabs [data-tab]').forEach(b=>b.addEventListener('click',()=>showTab(b.dataset.tab)));
  const open=v=>{document.body.classList.toggle('panel-open',v);$('menuBtn').setAttribute('aria-expanded',String(v))};
  $('menuBtn').onclick=()=>open(!document.body.classList.contains('panel-open'));$('backdrop').onclick=()=>open(false);$('panelClose').onclick=()=>open(false);
  $('newJobTop').onclick=()=>{if(!confirmLose())return;showTab('designWs');openWizard()};
  $('dlCalc').onclick=()=>printCalcPack();$('dlSG').onclick=()=>downloadSpaceGass();$('dlPartsCsv').onclick=()=>downloadPartsCsv();$('dlPartsPdf').onclick=()=>printParts();$('dlSave').onclick=()=>saveJob(false);$('dlSaveAs').onclick=()=>saveJob(true);$('dlOpen').onclick=openJob;
  $('dlPrall').onclick=()=>$('prall').click();$('dlDxf').onclick=()=>$('dxfAll').click();$('dlSvg').onclick=()=>$('dlall').click();
  $('dlPkgD').onclick=()=>downloadPackage('drawings');$('dlPkgK').onclick=$('kitPkg').onclick=()=>downloadPackage('kitset')}
function dlSummary(){const o=STATE.out;$('dlSummary').innerHTML=o&&o.sheets?`<b>${esc(JOB.name||jobName())}</b> · ${o.sheets.length} sheets · ${esc([...new Set(o.sheets.map(s=>s.sizeKey))].join(', '))} landscape`:''}

/* ---- the 3D model generator is built into this file (see build.py); src/app.html on its own loads generator.html beside it ---- */
function loadGenerator(){const f=$('modelFrame'),src=document.getElementById('genSrc');let html=null;
  try{const t=src&&src.textContent.trim();if(t&&t[0]==='"')html=JSON.parse(t)}catch(e){}   // a JSON string once build.py has filled it in
  if(html)f.srcdoc=html;else f.src='generator.html'}

