'use strict';
/* =====================================================================
   CAD VIEWS — the Design tab's working views (3D, set-out, foundations, roof framing,
   the four elevations and the section). Every 2D view is the live drawing block at 1:50
   (liveView in core.js) with members tagged, so in any view you can:
     · click a member to see it in Properties and change its size or frame type
     · click a wall bay (set-out, elevations) for girts, wall braces and openings
     · click a roof bay (roof framing) for roof straps and purlins
     · click a footing (foundations) for the pad size
     · drag gridlines to change the bays (Bay tool), measure, zoom / pan / fit
   The step panel on the left does the main building; everything here edits the same
   settings, so the 3D model, drawings, kitset and quote follow every change.
   ===================================================================== */
const CAD={view:'3d',tool:'select',sel:null,vb:{},lv:null,meas:null,drag:null,arch:(()=>{try{return!!sessionStorage.getItem('cr-arch')}catch(e){return false}})()};
const PLAN_VIEWS=new Set(['setout','found','roof']),ELEV_VIEWS=new Set(['A','B','GL1','GLN']);
const KIND_NAME={col:'Portal column',raf:'Rafter',pur:'Roof purlin',eave:'Eaves purlin',girt:'Wall girt',post:'Post / jamb / mullion',slab:'Concrete slab'};
const WALL_OF={A:'right',B:'left',GL1:'front',GLN:'rear'},WALL_LETTER={right:'A',left:'B',front:'GL1',rear:'GLN'};
const VIEW_HINT={
  '3d':'Click a member to select it · drag: rotate · right-drag / shift-drag: move · wheel: zoom · double-click: re-centre',
  setout:'Click a wall bay for girts, wall braces and openings · click a column, girt or jamb to select it · Bay tool: drag a gridline',
  found:'Click a footing for its size · click a column to select it · drag empty space to pan · wheel to zoom',
  roof:'Click a roof bay for roof straps and purlins · click a rafter or purlin to select it · Bay tool: drag a gridline',
  A:'Click a wall bay for girts, wall braces and openings · click a member to select it',B:'Click a wall bay for girts, wall braces and openings · click a member to select it',
  GL1:'Click the end wall for girts, openings and end-wall posts · click a member to select it',GLN:'Click the end wall for girts, openings and end-wall posts · click a member to select it',
  section:'Section through the bay before the chosen gridline · click a member to select it'};

/* ---------------------------------------------------------------- settings changes (same path as the step panel) */
function applyR(R2,manual){if(manual)setAuto(false);STATE.raw=stripPriv(autoApply(R2));STATE.source='CAD view';markDirty();sendSettingsToModel();render()}
const curS=()=>normalise(STATE.raw);

/* ---------------------------------------------------------------- undo / redo (every settings change, from anywhere) */
const HIST={stack:[],i:-1};
/* compare by building content: values the model derives (column tops, brackets, fixings, strap layers) are left out, so the 3D model echoing the settings back is not a new step */
const histKey=raw=>{const S=stripPriv(normalise(raw||{}));for(const k of ['colTops','brackets','fixings','strapLayers','source'])delete S[k];return JSON.stringify(Object.fromEntries(Object.keys(S).sort().map(k=>[k,S[k]])))};
function histPush(){const key=histKey(STATE.raw),top=HIST.stack[HIST.i];if(top&&top.key===key){histButtons();return}
  HIST.stack=HIST.stack.slice(0,HIST.i+1);HIST.stack.push({key,raw:JSON.stringify(STATE.raw||{})});if(HIST.stack.length>80)HIST.stack.shift();HIST.i=HIST.stack.length-1;histButtons()}
function histGo(d){const k=HIST.i+d;if(k<0||k>=HIST.stack.length)return;HIST.i=k;STATE.raw=JSON.parse(HIST.stack[k].raw);markDirty();sendSettingsToModel();render()}
function histButtons(){$('undoBtn').disabled=HIST.i<=0;$('redoBtn').disabled=HIST.i>=HIST.stack.length-1}

/* ---------------------------------------------------------------- views bar and tool bar */
function buildViewTabs(){$('viewTabs').innerHTML=LIVE_VIEWS.map(([k,n])=>`<button type="button" data-v="${k}">${n}</button>`).join('');
  $('viewTabs').querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>setView(b.dataset.v))}
function setView(v){CAD.view=v;CAD.sel=CAD.sel&&CAD.sel.from3d&&v==='3d'?CAD.sel:CAD.sel;CAD.meas=null;
  if(v==='3d'&&(CAD.tool==='measure'||CAD.tool==='bay'))CAD.tool='select';
  if(CAD.tool==='bay'&&!PLAN_VIEWS.has(v))CAD.tool='select';
  try{sessionStorage.setItem('cr-view',v)}catch(e){}cadRefresh()}
function toolbar(){const v=CAD.view,S=CAD.S||curS(),M=CAD.lv&&CAD.lv.M,b=(id,label,on,key,title)=>`<button type="button" data-t="${id}"${on?' class="on"':''}${title?` title="${esc(title)}"`:''}>${label}${key?`<kbd>${key}</kbd>`:''}</button>`;
  let h='';
  if(v!=='3d'){h+=`<span class="tgrp">${b('select','Select',CAD.tool==='select','V')}${b('measure','Measure',CAD.tool==='measure','M')}${PLAN_VIEWS.has(v)?b('bay','Bays',CAD.tool==='bay','G','Drag a gridline to change the bay lengths'):''}</span>`;
    h+=`<span class="tgrp">${b('zout','−')}${b('zin','+')}${b('fit','Fit',false,'F')}</span>`}
  if(v==='setout'||ELEV_VIEWS.has(v)){const n=girtRows(S);h+=`<span class="tgrp"><span class="note">Girts ${n} rows</span>${b('girt-','− row',false,'','One girt row fewer on every wall (wider spacing)')}${b('girt+','+ row',false,'','One more girt row on every wall (closer spacing)')}</span>`;
    h+=`<span class="tgrp">${b('braceAll','Brace end bays',false,'','Wall and roof strap braces in the two end bays (the standard layout)')}</span>`;
    if(ELEV_VIEWS.has(v)&&hasCladding(S))h+=`<span class="tgrp seg">${b('struct','Framing',!CAD.arch,'','Structural elevation: frames, girts and braces')}${b('arch','Cladding',!!CAD.arch,'','Architectural elevation: cladding, colours, doors and windows')}</span>`}
  if(v==='roof'){h+=`<span class="tgrp"><span class="note">Purlins ${M?purRows(M):''} rows / slope</span>${b('pur-','− row')}${b('pur+','+ row')}</span><span class="tgrp">${b('braceAll','Brace end bays')}</span>`}
  if(v==='found'){const F=S.foundation;h+=`<span class="tgrp"><label class="note" style="margin:0;display:flex;gap:5px;align-items:center;font-weight:500"><input type="checkbox" data-t="pads"${F.show?' checked':''}> Pad footings</label><label class="note" style="margin:0 0 0 8px;display:flex;gap:5px;align-items:center;font-weight:500"><input type="checkbox" data-t="slab"${F.showSlab?' checked':''}> Slab</label></span>`}
  if(v==='section'){const n=S.bays.length+1;h+=`<span class="tgrp"><span class="note">Looking at</span><select data-t="grid">${Array.from({length:Math.max(1,n-2)},(_,i)=>`<option value="${i+2}"${(CAD.grid||2)===i+2?' selected':''}>GL-${i+2}</option>`).join('')}</select><label class="note" style="margin:0 0 0 8px;display:flex;gap:5px;align-items:center;font-weight:500"><input type="checkbox" data-t="beyond"${CAD.beyond?' checked':''}> Framing beyond</label></span>`}
  if(v==='3d')h+=`<span class="note">Click a member to select it. Cladding, layers and the camera are in the model's own panel.</span>`;
  h+=`<span style="flex:1"></span>${b('props','Properties',!document.body.classList.contains('props-off'))}`;
  const tb=$('toolbar');tb.innerHTML=h;
  tb.querySelectorAll('button[data-t]').forEach(el=>el.onclick=()=>toolAct(el.dataset.t));
  tb.querySelectorAll('input[data-t],select[data-t]').forEach(el=>el.onchange=()=>toolAct(el.dataset.t,el))}
function toolAct(t,el){const S=curS();
  if(['select','measure','bay'].includes(t)){CAD.tool=t;CAD.meas=null;cadRefresh();return}
  if(t==='zin')return zoomBy(1/1.3);if(t==='zout')return zoomBy(1.3);if(t==='fit'){delete CAD.vb[CAD.view];return cadRefresh()}
  if(t==='props'){const w=innerWidth<=1100;document.body.classList.toggle(w?'props-open':'props-off');if(!w)document.body.classList.remove('props-open');toolbar();return}
  if(t==='girt+'||t==='girt-')return setGirtRows(girtRows(S)+(t==='girt+'?1:-1));
  if(t==='pur+'||t==='pur-')return setPurRows(t==='pur+'?1:-1);
  if(t==='braceAll'){const R2=modelR();R2.brace=true;R2.braceBays={};applyR(R2);return}
  if(t==='pads'||t==='slab'){const R2=modelR();R2.foundation={...R2.foundation,[t==='pads'?'show':'showSlab']:el.checked};applyR(R2);return}
  if(t==='arch'||t==='struct'){CAD.arch=t==='arch';try{sessionStorage.setItem('cr-arch',CAD.arch?'1':'')}catch(e){}cadRefresh();return}
  if(t==='grid'){CAD.grid=+el.value;$('secGrid').value=el.value;cadRefresh();return}
  if(t==='beyond'){CAD.beyond=el.checked;$('beyond').checked=el.checked;cadRefresh();return}}

/* girts: rows on the side walls from 150 above datum to 150 below the eave, at gsp max */
const girtRows=S=>Math.max(1,Math.ceil((Math.max(150,S.H*1000-150)-150)/(S.gsp*1000)))+1;
function setGirtRows(n){const S=curS(),span=Math.max(150,S.H*1000-150)-150;n=Math.max(2,Math.min(14,n));const iv=n-1;
  const R2=modelR();R2.gsp=Math.max(.3,Math.ceil(span/iv/10)*10/1000);applyR(R2)}
/* purlins: rows on one slope (gable) or across the roof (skillion), at psp max along the slope */
const purRows=M=>{const P=M.purlinX;return M.gable?P.filter(p=>p.x<M.W/2).length:P.length};
function setPurRows(d){const M=CAD.lv&&CAD.lv.M;if(!M)return;const P=M.purlinX.map(p=>p.x).filter(x=>!M.gable||x<M.W/2),n=P.length;if(n<2&&d<0)return;
  const span=(Math.max(...P)-Math.min(...P))/M.cosP,iv=Math.max(1,n-1+d);const R2=modelR();R2.psp=Math.max(.3,Math.ceil(span/iv/10)*10/1000);applyR(R2)}

/* ---------------------------------------------------------------- render the current view */
function cadRefresh(){if(!$('toolbar'))return;
  $('viewTabs').querySelectorAll('[data-v]').forEach(b=>b.classList.toggle('on',b.dataset.v===CAD.view));
  const is3d=CAD.view==='3d';$('modelWorkspace').style.visibility=is3d?'visible':'hidden';$('cad').hidden=is3d;$('cadHint').textContent=VIEW_HINT[CAD.view]||'';
  CAD.S=curS();
  if(!is3d&&document.body.classList.contains('tab-model')){
    try{CAD.lv=liveView(CAD.S,CAD.view,{doc:STATE.doc,grid:CAD.grid||+$('secGrid').value||2,beyond:CAD.beyond,arch:CAD.arch&&hasCladding(CAD.S)})}catch(err){console.error(err);$('cad').innerHTML=`<div class="warnitem" style="margin:20px">${esc(err.message)}</div>`;toolbar();return}
    drawCad()}
  else if(is3d)try{CAD.lv=CAD.lv&&CAD.lv.M?CAD.lv:{M:buildModel(CAD.S)}}catch(e){}
  toolbar();renderProps();statusBar()}
function drawCad(){const host=$('cad'),lv=CAD.lv;host.innerHTML=lv.svg.replace('<svg ','<svg class="lv" preserveAspectRatio="xMidYMid meet" ')+'<div class="cad-coord" id="cadCoord"></div>';
  const svg=host.querySelector('svg');CAD.svg=svg;
  const paper=document.createElementNS('http://www.w3.org/2000/svg','rect');const B=lv.box;paper.setAttribute('class','lv-paper');paper.setAttribute('x',B.x0-2000);paper.setAttribute('y',B.y0-2000);paper.setAttribute('width',B.w+4000);paper.setAttribute('height',B.h+4000);
  svg.insertBefore(paper,svg.querySelector('.lv-body'));
  const hot=document.createElementNS('http://www.w3.org/2000/svg','g');hot.innerHTML=hotZones();svg.insertBefore(hot,svg.querySelector('.lv-body'));
  if(CAD.tool==='bay')svg.querySelector('.lv-over').innerHTML=gridHandles();
  markSel();setVB(CAD.vb[CAD.view]||fitVB())}
function fitVB(){const B=CAD.lv.box,el=$('cad'),a=(el.clientWidth||800)/(el.clientHeight||500);let w=B.w,h=B.h;if(w/h>a)h=w/a;else w=h*a;return{x:B.x0+B.w/2-w/2,y:B.y0+B.h/2-h/2,w,h}}
function setVB(v){CAD.vb[CAD.view]=v;if(CAD.svg)CAD.svg.setAttribute('viewBox',`${v.x} ${v.y} ${v.w} ${v.h}`)}
function zoomBy(k,cx,cy){const v=CAD.vb[CAD.view];if(!v)return;cx=cx??v.x+v.w/2;cy=cy??v.y+v.h/2;const w=Math.max(10,Math.min(20000,v.w*k)),f=w/v.w;setVB({x:cx-(cx-v.x)*f,y:cy-(cy-v.y)*f,w,h:v.h*f})}
function toSvg(e){const p=CAD.svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const q=p.matrixTransform(CAD.svg.getScreenCTM().inverse());return[q.x,q.y]}

/* paper ↔ model: plans paper = (z/50, −x/50); elevations paper = (u/50, −y/50) */
const SC=50;
function hotZones(){const M=CAD.lv.M,v=CAD.view,zs=M.zs,W=M.W,L=M.L,H=M.H,r=(x0,y0,x1,y1,attrs,t)=>`<rect class="hot" x="${Math.min(x0,x1)}" y="${Math.min(y0,y1)}" width="${Math.abs(x1-x0)}" height="${Math.abs(y1-y0)}" ${attrs}><title>${esc(t)}</title></rect>`;
  let h='';const R=CAD.S,lbl=(w,b)=>wallLabel(R,w,b);
  if(v==='setout'){const t=5;
    for(let b=0;b<M.nb;b++){h+=r(zs[b]/SC,-W/SC-t,zs[b+1]/SC,-W/SC+t,`data-wall="right" data-bay="${b}"`,lbl('right',b));h+=r(zs[b]/SC,-t,zs[b+1]/SC,t,`data-wall="left" data-bay="${b}"`,lbl('left',b))}
    h+=r(-t,-W/SC,t,0,'data-wall="front" data-bay="0"',lbl('front',0));h+=r(L/SC-t,-W/SC,L/SC+t,0,'data-wall="rear" data-bay="0"',lbl('rear',0))}
  if(v==='roof'){const sl=M.gable?[[0,W/2,'roofL'],[W/2,W,'roofR']]:[[0,W,'roofL']];
    for(let b=0;b<M.nb;b++)for(const [x0,x1,key] of sl)h+=r(zs[b]/SC,-x1/SC,zs[b+1]/SC,-x0/SC,`data-roof="${key}" data-bay="${b}"`,`Roof bay ${b+1} (GL-${b+1} to GL-${b+2})${M.gable?key==='roofL'?' · GL-B slope':' · GL-A slope':''}`)}
  if(v==='A'||v==='B'){const sg=v==='A'?-1:1,w=WALL_OF[v];for(let b=0;b<M.nb;b++)h+=r(sg*zs[b]/SC,-H/SC,sg*zs[b+1]/SC,0,`data-wall="${w}" data-bay="${b}"`,lbl(w,b))}
  if(v==='GL1'||v==='GLN'){const sg=v==='GL1'?-1:1,w=WALL_OF[v],top=M.gable?M.hAt(W/2):Math.max(M.hAt(0),M.hAt(W));h+=r(0,-top/SC,sg*W/SC,0,`data-wall="${w}" data-bay="0"`,lbl(w,0))}
  return h}
function gridHandles(){const M=CAD.lv.M,W=M.W;let h='';
  M.zs.forEach((z,i)=>{if(i===0)return;h+=`<line class="gdrag" data-g="${i}" x1="${z/SC}" y1="${-W/SC-14}" x2="${z/SC}" y2="${14}"><title>GL-${i+1} — drag to change bay ${i}${i<M.nb?' and bay '+(i+1):''}</title></line>`});return h}
function markSel(){if(!CAD.svg)return;CAD.svg.querySelectorAll('.sel').forEach(e=>e.classList.remove('sel'));const s=CAD.sel;if(!s||s.id==null)return;
  CAD.svg.querySelectorAll(`[data-m="${s.id}"]`).forEach(e=>e.classList.add('sel'))}

/* ---------------------------------------------------------------- pointer: select, menus, pan, zoom, measure, gridline drag */
function initCadPointer(){const host=$('cad');let down=null;
  host.addEventListener('wheel',e=>{if(!CAD.svg)return;e.preventDefault();const [x,y]=toSvg(e);zoomBy(e.deltaY>0?1.15:1/1.15,x,y)},{passive:false});
  host.addEventListener('pointerdown',e=>{if(!CAD.svg)return;const g=e.target.closest('.gdrag');down={x:e.clientX,y:e.clientY,vb:{...CAD.vb[CAD.view]},p:toSvg(e),moved:false,g:g?+g.dataset.g:null,btn:e.button};
    if(g){g.classList.add('on');host.setPointerCapture(e.pointerId)}});
  host.addEventListener('pointermove',e=>{if(!CAD.svg)return;const [x,y]=toSvg(e);coord(x,y);
    if(CAD.tool==='measure'&&CAD.meas&&CAD.meas.length===1)drawMeas([CAD.meas[0],[x,y]]);
    if(!down)return;const dx=e.clientX-down.x,dy=e.clientY-down.y;if(Math.hypot(dx,dy)>4)down.moved=true;if(!down.moved)return;
    if(down.g!=null){dragGrid(down.g,x);return}
    const v=down.vb,k=v.w/CAD.svg.clientWidth*Math.max(1,(v.h/v.w)/(CAD.svg.clientHeight/CAD.svg.clientWidth));setVB({...v,x:v.x-dx*k,y:v.y-dy*k})});
  host.addEventListener('pointerup',e=>{const d=down;down=null;if(!d||!CAD.svg)return;
    if(d.g!=null){if(d.moved)commitGrid(d.g,toSvg(e)[0]);else cadRefresh();return}
    if(d.moved||d.btn!==0)return;cadClick(e)});
  document.addEventListener('keydown',e=>{if(e.target.closest('input,textarea,select'))return;const k=e.key.toLowerCase();
    if((e.ctrlKey||e.metaKey)&&k==='z'){e.preventDefault();histGo(e.shiftKey?1:-1);return}
    if((e.ctrlKey||e.metaKey)&&k==='y'){e.preventDefault();histGo(1);return}
    if(e.ctrlKey||e.metaKey||e.altKey||!document.body.classList.contains('tab-model'))return;
    if(k==='escape'){CAD.sel=null;CAD.meas=null;if(CAD.tool!=='select'){CAD.tool='select';cadRefresh()}else{markSel();renderProps();sel3d(null)}}
    else if(k==='v')toolAct('select');else if(k==='m'&&CAD.view!=='3d')toolAct('measure');else if(k==='g'&&PLAN_VIEWS.has(CAD.view))toolAct('bay');else if(k==='f')toolAct('fit')})}
function coord(x,y){const el=$('cadCoord');if(!el)return;const v=CAD.view;
  el.textContent=PLAN_VIEWS.has(v)?`x ${Math.round(-y*SC)}  z ${Math.round(x*SC)}`:`u ${Math.round(x*SC)}  y ${Math.round(-y*SC)}`}
function cadClick(e){const [x,y]=toSvg(e);CAD.lastZ=CAD.view==='setout'||CAD.view==='roof'?x*SC:CAD.view==='A'?-x*SC:CAD.view==='B'?x*SC:null;
  if(CAD.tool==='measure'){CAD.meas=CAD.meas&&CAD.meas.length===1?[CAD.meas[0],[x,y]]:[[x,y]];if(CAD.meas.length===2)drawMeas(CAD.meas);return}
  const m=e.target.closest('[data-m]');
  if(m){const bay=infillBay(m.dataset.m);if(bay){bay.wall?wallBayMenu(e,bay.wall,bay.bay,m.dataset.m):roofBayMenu(e,bay.roof,bay.bay,m.dataset.m);return}selectId(m.dataset.m);return}
  const hz=e.target.closest('.hot');
  if(hz){if(hz.dataset.wall)wallBayMenu(e,hz.dataset.wall,+hz.dataset.bay);else if(hz.dataset.roof)roofBayMenu(e,hz.dataset.roof,+hz.dataset.bay);return}
  CAD.sel=null;markSel();renderProps();sel3d(null)}
/* girts, jambs, wall braces (walls) and purlins, roof straps (roof plan) fill a bay: a click there opens the bay menu */
function infillBay(id){const M=CAD.lv&&CAD.lv.M,v=CAD.view;if(!M||v==='section'||v==='found')return null;
  const bayAt=z=>Math.max(0,Math.min(M.nb-1,M.zs.findIndex((q,j)=>j<M.nb&&z>=q-1&&z<=M.zs[j+1]+1)));
  if(/^s\d+$/.test(id)){const s=M.straps[+id.slice(1)];if(!s)return null;return s.roof?{roof:s.slope===0?'roofL':'roofR',bay:s.bay}:{wall:s.wall==='A'?'right':'left',bay:s.bay}}
  const m=M.mem[+id];if(!m)return null;
  if(v==='roof'&&(m.k==='pur'||m.k==='eave')){const x=(m.x0+m.x1)/2;return{roof:M.gable&&x>M.W/2?'roofR':'roofL',bay:bayAt(CAD.lastZ??(m.z0+m.z1)/2)}}
  if((m.k==='girt'||m.k==='post')&&m.wall){const wall={A:'right',B:'left',GL1:'front',GLN:'rear'}[m.wall]||m.wall;return{wall,bay:wall==='front'||wall==='rear'?0:bayAt(CAD.lastZ??(m.z0+m.z1)/2)}}
  return null}
function drawMeas(P){const o=CAD.svg.querySelector('.lv-over');if(!o)return;const [a,b]=P,d=Math.hypot(b[0]-a[0],b[1]-a[1])*SC,dx=Math.abs(b[0]-a[0])*SC,dy=Math.abs(b[1]-a[1])*SC;
  o.innerHTML=`<line class="meas" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/><circle class="meas" cx="${a[0]}" cy="${a[1]}" r=".6"/><circle class="meas" cx="${b[0]}" cy="${b[1]}" r=".6"/><text class="meast" x="${(a[0]+b[0])/2}" y="${(a[1]+b[1])/2-1.5}" text-anchor="middle">${Math.round(d)} mm (Δ ${Math.round(dx)} × ${Math.round(dy)})</text>`;
  $('cadHint').textContent=`Measured ${Math.round(d)} mm — horizontal ${Math.round(dx)}, vertical ${Math.round(dy)}. Click again to start a new measurement.`}
/* gridline drag: an inner gridline moves between its neighbours (the shed length stays); the last one changes the last bay */
function gridBays(i,px){const M=CAD.lv.M,R=modelR(),z=Math.round(px*SC/100)*100,zs=M.zs,b=R.bays.slice();
  if(i<M.nb){const lo=zs[i-1]+500,hi=zs[i+1]-500,zz=Math.max(lo,Math.min(hi,z));b[i-1]=(zz-zs[i-1])/1000;b[i]=(zs[i+1]-zz)/1000}
  else b[i-1]=Math.max(500,Math.min(15000,z-zs[i-1]))/1000;return b}
function dragGrid(i,px){const b=gridBays(i,px),o=CAD.svg.querySelector('.lv-over'),M=CAD.lv.M,z=b.slice(0,i).reduce((a,c)=>a+c,0)*1000;
  o.querySelectorAll('.gprev').forEach(e=>e.remove());o.insertAdjacentHTML('beforeend',`<g class="gprev"><line class="meas" x1="${z/SC}" y1="${-M.W/SC-14}" x2="${z/SC}" y2="14" stroke-dasharray="2 1"/><text class="meast" x="${z/SC}" y="-${M.W/SC+16}" text-anchor="middle">${b.slice(Math.max(0,i-1),i+1).map(v=>Math.round(v*1000)).join(' | ')}</text></g>`)}
function commitGrid(i,px){const R2=modelR();R2.bays=gridBays(i,px);R2.overallLock=false;applyR(R2)}

/* ---------------------------------------------------------------- click menus */
function cadMenu(e,title,items){const box=$('wpMenu');window.MENU_T=Date.now();
  box.innerHTML=`<div class="wpm-h">${esc(title)}</div>`+items.map((it,i)=>it.h?`<div class="note" style="margin:8px 4px 2px">${esc(it.h)}</div>`:it.row?`<div class="wpm-op"><span>${esc(it.row)}</span>${it.btns.map((b,j)=>`<button type="button" data-i="${i}" data-j="${j}">${esc(b[0])}</button>`).join('')}</div>`
    :`<button type="button" data-i="${i}">${it.on===true?'☑ ':it.on===false?'☐ ':''}${esc(it.label)}</button>`).join('');
  box.style.display='block';const r=box.getBoundingClientRect();box.style.left=Math.max(8,Math.min(e.clientX+6,innerWidth-r.width-8))+'px';box.style.top=Math.max(8,Math.min(e.clientY+6,innerHeight-r.height-8))+'px';
  box.querySelectorAll('button[data-i]').forEach(b=>b.onclick=ev=>{ev.stopPropagation();const it=items[+b.dataset.i];box.style.display='none';(b.dataset.j!=null?it.btns[+b.dataset.j][1]:it.act)()})}
const braceOn=(S,key,b)=>S.brace&&(S.braceBays[key+'-'+b]??(b===0||b===S.bays.length-1));
function toggleBrace(keys,b){const S=curS(),R2=modelR(),on=!keys.every(k=>braceOn(S,k,b));R2.brace=true;R2.braceBays={...(R2.braceBays||{})};for(const k of keys)R2.braceBays[k+'-'+b]=on;applyR(R2)}
function wallBayMenu(e,wall,bay,mid){const S=curS(),R=modelR(),side=wall==='left'||wall==='right',ops=opsAt(R,wall,bay),items=[];if(mid!=null)items.push({label:`Select this member (${memberTag(mid)})`,act:()=>selectId(mid)});
  if(side)items.push({label:`Wall strap brace (XB1) in this bay`,on:braceOn(S,wall,bay),act:()=>toggleBrace([wall],bay)});
  items.push({h:'Openings'});for(const [key,,name] of OP_KINDS)items.push({label:`+ ${name}`,act:()=>{const R2=modelR();R2[key].push(newOpening(R2,key,wall,bay));applyR(R2)}});
  for(const q of ops)items.push({row:`${q.name} ${R[q.key].indexOf(q.o)+1} — ${q.o.width} × ${q.o.height}`,btns:[['Edit',()=>{STEPS.model.go('walls');showPanel()}],['Remove',()=>{const R2=modelR();R2[q.key].splice(q.i,1);applyR(R2)}]]});
  items.push({h:'Girts (all walls)'},{row:`${girtRows(S)} rows at ${Math.round(S.gsp*1000)} max`,btns:[['− row',()=>setGirtRows(girtRows(S)-1)],['+ row',()=>setGirtRows(girtRows(S)+1)]]});
  if(!side)items.push({label:'End-wall posts (mullions)',on:!!S.endposts,act:()=>{const R2=modelR();R2.endposts=!S.endposts;applyR(R2)}});
  cadMenu(e,wallLabel(R,wall,bay),items)}
function roofBayMenu(e,key,bay,mid){const S=curS(),M=CAD.lv.M,gable=M.gable,items=[];if(mid!=null)items.push({label:`Select this member (${memberTag(mid)})`,act:()=>selectId(mid)});
  items.push({label:gable?`Roof strap brace (RB1) — this slope`:`Roof strap brace (RB1) in this bay`,on:braceOn(S,key,bay),act:()=>toggleBrace([key],bay)});
  if(gable)items.push({label:'Roof strap brace — both slopes',on:braceOn(S,'roofL',bay)&&braceOn(S,'roofR',bay),act:()=>toggleBrace(['roofL','roofR'],bay)});
  items.push({h:'Purlins'},{row:`${purRows(M)} rows${gable?' per slope':''} at ${Math.round(S.psp*1000)} max`,btns:[['− row',()=>setPurRows(-1)],['+ row',()=>setPurRows(1)]]});
  items.push({h:'Bay'},{row:`Bay ${bay+1}: ${Math.round(S.bays[bay]*1000)} mm`,btns:[['Split',()=>{const R2=modelR();if(R2.bays.length>=14)return;const h=R2.bays[bay]/2;R2.bays.splice(bay,1,h,h);R2.frames=R2.frames||[];R2.frames.splice(bay+1,0,'double');R2.overallLock=false;applyR(R2)}],
    ...(S.bays.length>1?[['Remove',()=>{const R2=modelR();R2.bays.splice(bay,1);if(R2.frames)R2.frames.splice(bay<R2.bays.length?bay+1:bay,1);R2.overallLock=false;applyR(R2)}]]:[])]});
  cadMenu(e,`Roof bay ${bay+1} (GL-${bay+1} to GL-${bay+2})`,items)}
const memberTag=id=>{const M=CAD.lv.M;return/^s/.test(id)?(M.straps[+id.slice(1)]||{}).tag||'brace':(M.mem[+id]||{}).tag||''};
function showPanel(){if(innerWidth<=900){document.body.classList.add('panel-open')}}

/* ---------------------------------------------------------------- selection and properties */
function memberLen(m){if(m.pr)return m.pr.half*2;return Math.max(m.x1-m.x0,m.y1-m.y0,m.z1-m.z0)}
function selectId(id){const M=CAD.lv&&CAD.lv.M;if(!M)return;let sel=null;
  if(/^p\d+$/.test(id)){const p=M.pads[+id.slice(1)];if(p)sel={id,type:'pad',p}}
  else if(/^s\d+$/.test(id)){const s=M.straps[+id.slice(1)];if(s)sel={id,type:'strap',s}}
  else{const m=M.mem[+id];if(m)sel={id,type:'mem',m}}
  CAD.sel=sel;markSel();renderProps();sel3d(sel)}
function selMid(sel){if(!sel)return null;if(sel.type==='mem'){const m=sel.m;return[(m.x0+m.x1)/2,(m.y0+m.y1)/2,(m.z0+m.z1)/2]}
  if(sel.type==='strap'){const s=sel.s;return[(s.a3[0]+s.b3[0])/2,(s.a3[1]+s.b3[1])/2,(s.a3[2]+s.b3[2])/2]}return null}
function sel3d(sel){const f=$('modelFrame');if(!f||!f.contentWindow)return;const mid=selMid(sel);
  f.contentWindow.postMessage({type:'cr-shed-select',pick:mid?{k:sel.type==='strap'?'brace':sel.m.k,mid}:null},'*')}
/* a member picked in the 3D model: find the same member in the drawing model by kind and position */
function onPick3d(p){if(!p){CAD.sel=null;renderProps();return}
  const M=(CAD.lv&&CAD.lv.M)||buildModel(curS());CAD.lv=CAD.lv||{M};const mid=[(p.a[0]+p.b[0])/2*1000,(p.a[1]+p.b[1])/2*1000,(p.a[2]+p.b[2])/2*1000];
  let best=null,bd=Infinity;
  if(p.k==='brace')M.straps.forEach((s,i)=>{const q=[(s.a3[0]+s.b3[0])/2,(s.a3[1]+s.b3[1])/2,(s.a3[2]+s.b3[2])/2],d=Math.hypot(q[0]-mid[0],q[1]-mid[1],q[2]-mid[2]);if(d<bd){bd=d;best='s'+i}});
  else M.mem.forEach(m=>{if(m.k!==p.k)return;const q=[(m.x0+m.x1)/2,(m.y0+m.y1)/2,(m.z0+m.z1)/2],d=Math.hypot(q[0]-mid[0],q[1]-mid[1],q[2]-mid[2]);if(d<bd){bd=d;best=String(m.i)}});
  if(best!=null&&bd<2000){CAD.lv={...CAD.lv,M};selectId(best)}else{CAD.sel={type:'3d',p};renderProps()}}
const SEC_KEY={col:'col',raf:'raf',girt:'gir',pur:'pur',post:'postIndex'};
const where=(M,z)=>{const i=M.zs.findIndex(q=>Math.abs(q-z)<60);if(i>=0)return`GL-${i+1}`;const b=M.zs.findIndex((q,j)=>j<M.nb&&z>q&&z<M.zs[j+1]);return b>=0?`bay ${b+1} (GL-${b+1} to GL-${b+2})`:''};
function renderProps(){const body=$('propsBody');if(!body)return;const S=CAD.S||curS(),M=CAD.lv&&CAD.lv.M,sel=CAD.sel,dl=rows=>`<dl class="pp-k">${rows.filter(Boolean).map(([k,v])=>`<dt>${esc(k)}</dt><dd>${v}</dd>`).join('')}</dl>`;
  let t='Building',h='';
  if(sel&&sel.type==='mem'&&M){const m=sel.m,ss=memberSections(S),key=SEC_KEY[m.k],list=key?(key==='postIndex'?ss.col:ss[key]):null,cur=key?S[key]:null;t=m.tag||KIND_NAME[m.k]||m.k;
    const sec=m.k==='col'?M.col:m.k==='raf'?M.raf:m.k==='pur'?M.pur:m.k==='girt'?M.gir:m.k==='eave'?M.eav:m.k==='post'?(m.tag==='J1'?M.jamb:M.post):null;
    h+=dl([['Member',esc(KIND_NAME[m.k]||m.k)],['Tag',esc(m.tag||'')],['Section',esc((m.double?'2 × ':'')+(sec?sec.name:''))],m.k!=='slab'?['Length',`${Math.round(memberLen(m))} mm`]:null,
      m.wall?['Wall',esc(WALL_LETTER[m.wall]?m.wall:m.wall)]:null,m.frame!=null?['Frame',`GL-${m.frame+1}`]:['Position',esc(where(M,(m.z0+m.z1)/2))],
      sec&&sec.kg?['Mass',`${(memberLen(m)/1000*sec.kg*(m.double?2:1)).toFixed(1)} kg`]:null]);
    if(list){h+=`<div class="pp-sec">Size — applies to every ${esc((KIND_NAME[m.k]||'member').toLowerCase())}</div><select id="ppSec">${opt(secOpts(list),cur)}</select>`;
      h+=`<p class="note">${STATE.doc.autoSize!==false?'Changing the size turns automatic sizing off.':'Automatic sizing is off.'}</p>`}
    if(m.k==='col'&&m.frame!=null&&S.frames){h+=`<div class="pp-sec">Frame GL-${m.frame+1}</div><select id="ppFrame">${opt(SHARED_OPTIONS.frame||[['single','Single C'],['double','Back-to-back pair']],S.frames[m.frame])}</select>`}
    const wall=m.wall&&{A:'right',B:'left',GL1:'front',GLN:'rear',right:'right',left:'left',front:'front',rear:'rear'}[m.wall];
    if(wall){const z=(m.z0+m.z1)/2,b=wall==='front'||wall==='rear'?0:Math.max(0,M.zs.findIndex((q,j)=>j<M.nb&&z>=q-1&&z<=M.zs[j+1]+1));h+=`<div class="pp-act"><button type="button" id="ppWall" data-wall="${wall}" data-bay="${b}">Girts, braces &amp; openings in this bay…</button></div>`}
    if(m.k==='raf'||m.k==='pur')h+=`<div class="pp-act"><button type="button" id="ppRoofView">Roof framing plan</button></div>`}
  else if(sel&&sel.type==='strap'&&M){const s=sel.s;t=s.tag;h+=dl([['Member',s.roof?'Roof strap brace':'Wall strap brace'],['Section','Strap 50 × 0.95 G550'],['Length',`${Math.round(s.len)} mm`],['Bay',`${s.bay+1} (GL-${s.bay+1} to GL-${s.bay+2})`],s.wall?['Wall',s.wall]:['Slope',s.slope===0?'GL-B side':'GL-A side']]);
    h+=`<div class="pp-act"><button type="button" id="ppRmBrace">Remove the braces in this bay</button></div>`}
  else if(sel&&sel.type==='pad'){const F=S.foundation;t='F1 pad footing';
    h+=`<div class="form"><div><label>Shape</label><select id="ppShape">${opt([['square','Square'],['round','Round']],F.shape)}</select></div><div><label>Size (mm)</label><input type="number" id="ppPad" min="300" max="3000" step="50" value="${F.pad}"></div><div><label>Depth (mm)</label><input type="number" id="ppDepth" min="300" max="3000" step="50" value="${F.depth}"></div><div><label>Slab (mm)</label><input type="number" id="ppSlab" min="75" max="300" step="5" value="${F.slab}"></div></div><p class="note">Applies to every F1 footing. Footing design to the engineer.</p>`}
  else if(sel&&sel.type==='3d'){t=KIND_NAME[sel.p.k]||sel.p.k;h+=dl([['Section',esc(sel.p.section||'')],['Tag',esc(sel.p.tag||'')]])}
  else{const L=S.bays.reduce((a,b)=>a+b,0),o=overallDims(S),c=typeof designCalc==='function'?designCalc():null;
    h+=dl([['Roof',S.type==='gable'?'Gable':'Single slope'],['Span',`${Math.round(S.W*1000)} mm`],['Length',`${Math.round(L*1000)} mm · ${S.bays.length} bays`],['Eave',`${Math.round(S.H*1000)} mm`],['Pitch',`${S.pitch}°`],['Footprint',`${Math.round(o.width)} × ${Math.round(o.length)}`],
      M?['Columns',esc(M.col.name)]:null,M?['Rafters',esc(M.raf.name)]:null,M?['Girts',`${esc(M.gir.name)} @ ${Math.round(S.gsp*1000)}`]:null,M?['Purlins',`${esc(M.pur.name)} @ ${Math.round(S.psp*1000)}`]:null,
      c&&c.checks?['Design',`<span class="sb-pill ${c.ok?'pass':'fail'}">${c.ok?'PASS':'CHECK'}</span>`]:null]);
    h+=`<div class="pp-sec">This view</div><p class="note">${esc(VIEW_HINT[CAD.view]||'')}</p>`;
    h+=`<div class="pp-act"><button type="button" data-go="size">Size &amp; bays…</button><button type="button" data-go="walls">Walls, openings &amp; bracing…</button><button type="button" data-go="members">Steel members…</button><button type="button" data-go="qc">Design check…</button></div>`}
  $('propsTitle').textContent=t;body.innerHTML=h;
  const on=(id,ev,fn)=>{const el=$(id);if(el)el[ev]=fn};
  on('ppSec','onchange',e=>{const R2=modelR();R2[SEC_KEY[sel.m.k]]=+e.target.value;applyR(R2,true)});
  on('ppFrame','onchange',e=>{const R2=modelR();R2.frames[sel.m.frame]=e.target.value;applyR(R2,true)});
  on('ppWall','onclick',e=>wallBayMenu(e,e.target.dataset.wall,+e.target.dataset.bay));
  on('ppRoofView','onclick',()=>setView('roof'));
  on('ppRmBrace','onclick',()=>{const s=sel.s,keys=s.roof?[s.slope===0?'roofL':'roofR']:[s.wall==='A'?'right':'left'];CAD.sel=null;toggleBrace(keys,s.bay)});
  const F=k=>e=>{const R2=modelR(),v=e.target.value;R2.foundation={...R2.foundation,[k]:k==='shape'?v:+v};applyR(R2)};
  on('ppShape','onchange',F('shape'));on('ppPad','onchange',F('pad'));on('ppDepth','onchange',F('depth'));on('ppSlab','onchange',F('slab'));
  body.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{STEPS.model.go(b.dataset.go);showPanel()})}

/* ---------------------------------------------------------------- status bar */
function statusBar(){const S=CAD.S||curS(),o=overallDims(S),c=typeof designCalc==='function'?designCalc():null,out=STATE.out;
  let kg='';try{const P=currentParts&&currentParts();if(P&&P.steelKg)kg=` · ${((P.steelKg+(P.bracketKg||0))/1000).toFixed(2)} t steel`}catch(e){}
  $('sbDims').innerHTML=`<b>${(o.width/1000).toFixed(1)} × ${(o.length/1000).toFixed(1)} m</b> · ${S.type==='gable'?'gable':'skillion'} ${S.pitch}°${kg}`;
  $('sbDesign').innerHTML=c&&c.checks?`Design <span class="sb-pill ${c.ok?'pass':'fail'}">${c.ok?'PASS':'CHECK'}</span>`:'';
  const n=out&&out.warnings?out.warnings.length:0;$('sbWarn').textContent=n?`⚠ ${n} warning${n>1?'s':''}`:'';
  $('sbSaved').textContent=JOB.dirty?'unsaved changes':JOB.name?'saved':''}

/* ---------------------------------------------------------------- command line */
const CMD_HELP='Views: 3D, SO set-out, FP foundations, RF roof, EA / EB / E1 / EN elevations, SEC section · Tools: V select, M measure, G bays, F fit, U undo, R redo · Build: RD / PA / W <wall A|B|1|N> <bay> add an opening, BR <wall A|B|R> <bay> toggle a brace, GIRT+ / GIRT-, PUR+ / PUR-, BAY+ / BAY-, SPAN <mm>, EAVE <mm>, PITCH <°>';
function runCmd(txt){const a=txt.trim().toUpperCase().split(/\s+/),c=a[0];if(!c)return;const num=+a[1],R2=modelR();
  const views={'3D':'3d',SO:'setout',FP:'found',RF:'roof',EA:'A',EB:'B',E1:'GL1',EN:'GLN',SEC:'section'};
  const wallOf=s=>({A:'right',B:'left','1':'front',N:'rear',GL1:'front',GLN:'rear'})[s];
  if(views[c]){showTab('designWs');setView(views[c]);return}
  if(c==='V'||c==='M'||c==='G'||c==='F'){toolAct({V:'select',M:'measure',G:'bay',F:'fit'}[c]);return}
  if(c==='U'||c==='UNDO')return histGo(-1);if(c==='R'||c==='REDO')return histGo(1);
  if(c==='?'||c==='HELP'){$('cadHint').textContent=CMD_HELP;return}
  if(['RD','PA','W'].includes(c)){const key={RD:'rollers',PA:'doors',W:'windows'}[c],w=wallOf(a[1]||'B');if(!w)return msg('Wall must be A, B, 1 or N');const b=Math.max(0,Math.min(R2.bays.length-1,(+a[2]||1)-1));R2[key].push(newOpening(R2,key,w,b));applyR(R2);return}
  if(c==='BR'){const s=a[1]||'A',b=Math.max(0,(+a[2]||1)-1);toggleBrace(s==='R'?['roofL','roofR']:[wallOf(s)].filter(Boolean),b);return}
  if(c==='GIRT+'||c==='GIRT-')return setGirtRows(girtRows(curS())+(c==='GIRT+'?1:-1));
  if(c==='PUR+'||c==='PUR-'){if(!CAD.lv||!CAD.lv.M)CAD.lv={M:buildModel(curS())};return setPurRows(c==='PUR+'?1:-1)}
  if(c==='BAY+'){if(R2.bays.length<14){R2.bays.push(R2.bays.at(-1));R2.frames&&R2.frames.splice(R2.frames.length-1,0,'double');R2.overallLock=false;applyR(R2)}return}
  if(c==='BAY-'){if(R2.bays.length>1){R2.bays.pop();R2.frames&&R2.frames.splice(R2.frames.length-2,1);R2.overallLock=false;applyR(R2)}return}
  if(c==='SPAN'&&num>=3000){R2.W=num/1000;R2.overallLock=false;applyR(R2);return}
  if(c==='EAVE'&&num>=2000){R2.H=num/1000;applyR(R2);return}
  if(c==='PITCH'&&num>0){R2.pitch=num;applyR(R2);return}
  msg(`Unknown command "${txt}". ${CMD_HELP}`)}
const msg=t=>{$('cadHint').textContent=t};

function initCad(){buildViewTabs();initCadPointer();
  let v='3d';try{v=sessionStorage.getItem('cr-view')||'3d'}catch(e){}if(!LIVE_VIEWS.some(q=>q[0]===v))v='3d';CAD.view=v;
  if(innerWidth<=1100)document.body.classList.remove('props-open');
  $('undoBtn').onclick=()=>histGo(-1);$('redoBtn').onclick=()=>histGo(1);
  const cl=$('cmdLine');cl.addEventListener('keydown',e=>{if(e.key==='Enter'){runCmd(cl.value);cl.value=''}if(e.key==='Escape'){cl.value='';cl.blur()}});
  $('sbWarn').onclick=()=>{showTab('designWs');STEPS.model.go('qc');showPanel()};
  new ResizeObserver(()=>{if(CAD.svg&&!$('cad').hidden&&CAD.vb[CAD.view]){const v=CAD.vb[CAD.view],el=$('cad'),a=el.clientWidth/el.clientHeight;if(a>0)setVB({...v,h:v.w/a})}}).observe($('cad'));
  window.addEventListener('message',e=>{if(e.source!==$('modelFrame').contentWindow||e.data?.type!=='cr-shed-pick')return;onPick3d(e.data.pick)})}
/* called at the end of every render(): keeps the CAD view, properties, status bar and undo history in step */
function cadAfterRender(){histPush();CAD.lv=null;if(CAD.sel&&CAD.sel.type!=='pad')CAD.sel=null;cadRefresh()}
