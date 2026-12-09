'use strict';
/* =====================================================================
   NEW JOB POP-UPS — 1 job & site · 2 geometry & bays · 3 walls & openings · 4 cladding & slab
   ===================================================================== */
const WIZ={R:null,doc:null,sel:null};
const WIZ_IDS=['loadsScreen','geomScreen','wallsScreen','cladScreen'],wizUp=()=>WIZ_IDS.some(id=>!$(id).hidden);
const wizShow=id=>{for(const k of WIZ_IDS)$(k).hidden=k!==id;document.body.classList.toggle('wiz-up',!!id)};
const WZ_PROJ=[['project','Project name (title block)','txt','wide','e.g. Implement shed — Smith'],['site','Site address (title block)','txt','wide','e.g. 123 Main Road, Darfield'],['client','Client','txt'],['job','Job number','txt'],
  ['designedBy','Designed by','txt'],['drawnBy','Drawn by','txt'],['checkedBy','Checked / approved by','txt'],['issue','Issue (revision A)','list','wide',['PRELIMINARY ISSUE','FOR CLIENT REVIEW','BUILDING CONSENT','FOR CONSTRUCTION']]];
function fieldsHTML(list,vals,px){return list.map(([k,l,t,x,y])=>{const id=px+k,w=x==='wide'?' class="wide"':'',v=vals[k]??'';
  if(t==='chk')return`<label class="wide" style="font-weight:500"><input type="checkbox" id="${id}"${v?' checked':''}> ${esc(l)}</label>`;
  if(t==='sel')return`<div><label for="${id}">${esc(l)}</label><select id="${id}">${x.map(([a,b])=>`<option value="${esc(a)}"${String(a)===String(v)?' selected':''}>${esc(b)}</option>`).join('')}</select></div>`;
  if(t==='list')return`<div${w}><label for="${id}">${esc(l)}</label><input type="text" id="${id}" list="${id}L" value="${esc(v)}"><datalist id="${id}L">${y.map(o=>`<option value="${esc(o)}">`).join('')}</datalist></div>`;
  return`<div${w}><label for="${id}">${esc(l)}</label><input type="${t==='num'?'number':'text'}" id="${id}" value="${esc(v)}"${y?` placeholder="${esc(y)}"`:''}></div>`}).join('')}
function readFields(list,px){const o={};for(const [k,,t] of list){const el=$(px+k);if(!el)continue;o[k]=t==='chk'?el.checked:t==='num'?+el.value:el.value}return o}
function openWizard(){
  const keep=[...QUOTE_ORG,'prefix','designedBy','drawnBy','checkedBy','north','textSize','stock','kerf','maxPiece','windRegion','desMt','desMlee','desSg','desDominant','desIL','desTC','desGroof','desQ','desBearing','desBase','desLapped','desFlyCol','desFlyRaf','desSwayLim','desVertLim'],doc=DOC_DEFAULTS();
  for(const k of keep)if(STATE.doc&&STATE.doc[k]!==undefined)doc[k]=STATE.doc[k];doc.project='';
  WIZ.doc=doc;WIZ.R=stripPriv(normalise(clone(FACTORY)));WIZ.sel=null;
  $('loadsWarn').hidden=!JOB.dirty;
  $('wzProj').innerHTML=fieldsHTML(WZ_PROJ,{...doc,issue:'PRELIMINARY ISSUE'},'wp_');$('wzSite').innerHTML=fieldsHTML(SITEF,doc,'ws_');
  wizShow('loadsScreen');setTimeout(()=>$('wp_project').focus(),30)}
function wizGeo(){const R=WIZ.R,od=overallDims(R),L=R.bays.reduce((a,b)=>a+b,0);
  $('wzGeo').innerHTML=`<div><label for="wg_type">Roof</label><select id="wg_type">${opt(SHARED_OPTIONS.type,R.type)}</select></div>
   <div><label for="wg_W">Span, portal centrelines (mm)</label><input type="number" id="wg_W" min="4000" max="30000" step="100" value="${Math.round(R.W*1000)}"></div>
   <div><label for="wg_H">Eave height (mm)</label><input type="number" id="wg_H" min="2400" max="8000" step="50" value="${Math.round(R.H*1000)}"></div>
   <div><label for="wg_pitch">Roof pitch (°)</label>${`<input type="number" id="wg_pitch" min="3" max="30" step="1" value="${R.pitch}">`}</div>
   <div><label for="wg_frames">Portal frames</label><select id="wg_frames">${opt([['ends','Ends single, internal pairs'],['single','All single C'],['double','All back-to-back pairs']],R.frames.every(f=>f==='single')?'single':R.frames.every(f=>f==='double')?'double':'ends')}</select></div>
   <div class="wide"><label>Bays <span class="note" style="font-weight:400">— grid to grid (mm)</span></label>${R.bays.map((b,i)=>`<div class="opening-row"><b>B${i+1}</b><input type="number" min="2000" max="9000" step="100" data-wbay="${i}" value="${Math.round(b*1000)}"><button type="button" data-wdel="${i}" title="Remove bay"${R.bays.length<2?' disabled':''}>×</button></div>`).join('')}
    <div class="row" style="gap:6px;margin-top:6px"><button type="button" id="wg_add">+ Bay</button><button type="button" id="wg_even">Even out</button></div></div>
   <p class="note wide">${R.type==='gable'?'Gable: the ridge is on the centreline.':'Single slope: the high side is GL-A.'} Standard bracket pitches: 11°, 15° and 22° (gable), 5° (single slope). Members start at the factory sizes; set them for the design under Members.</p>`;
  $('gDiagram').innerHTML=wallPlanSVG(R,{static:true,dims:true});
  $('gSize').textContent=`${(od.width/1000).toFixed(2)} × ${(od.length/1000).toFixed(2)} m`;$('gSizeSub').textContent=`external footprint · ${R.bays.length} bays · ${(od.width*od.length/1e6).toFixed(1)} m² · ${Math.round(L*1000)} mm grid length`;
  const upd=f=>{const R2=clone(WIZ.R);f(R2);WIZ.R=stripPriv(normalise(R2));wizGeo()};
  const n=(id,k)=>$(id).onchange=e=>{const v=+e.target.value/1000;if(Number.isFinite(v)&&v>0)upd(R2=>R2[k]=v);else wizGeo()};n('wg_W','W');n('wg_H','H');
  $('wg_pitch').onchange=e=>{const v=+e.target.value;if(v>0)upd(R2=>R2.pitch=v)};
  $('wg_type').onchange=e=>upd(R2=>{R2.type=e.target.value;const std=STD_PITCH[R2.type==='skillion'?'skillion':'gable'];if(!std.some(p=>Math.abs(p-R2.pitch)<.51))R2.pitch=std.reduce((a,b)=>Math.abs(b-R2.pitch)<Math.abs(a-R2.pitch)?b:a)});
  $('wg_frames').onchange=e=>upd(R2=>{const m=e.target.value,k=R2.bays.length+1;R2.frames=Array.from({length:k},(_,i)=>m==='single'?'single':m==='double'?'double':(i>0&&i<k-1?'double':'single'))});
  $('wzGeo').querySelectorAll('[data-wbay]').forEach(el=>el.onchange=()=>{const v=+el.value/1000;if(v>=2&&v<=9)upd(R2=>R2.bays[+el.dataset.wbay]=v);else wizGeo()});
  $('wzGeo').querySelectorAll('[data-wdel]').forEach(el=>el.onclick=()=>upd(R2=>{const i=+el.dataset.wdel;if(R2.bays.length<2)return;R2.frames.splice(i<R2.bays.length-1?i+1:i,1);R2.bays.splice(i,1)}));
  $('wg_add').onclick=()=>upd(R2=>{if(R2.bays.length>=14)return;R2.frames.splice(R2.frames.length-1,0,R2.frames.length>2?R2.frames[1]:'double');R2.bays.push(R2.bays.at(-1))});
  $('wg_even').onclick=()=>upd(R2=>{const a=R2.bays.reduce((x,y)=>x+y,0)/R2.bays.length;R2.bays=R2.bays.map(()=>Math.round(a*10)/10)})}
function wizWalls(){const R=WIZ.R,sel=WIZ.sel;
  $('wzPlan').innerHTML=wallPlanSVG(R,{sel});$('wzSum').textContent=planSummary(R);
  const commit=R2=>{WIZ.R=stripPriv(normalise(R2));wizWalls()};
  wirePlan($('wzPlan'),()=>WIZ.R,commit,(wall,bay)=>{WIZ.sel={wall,bay};$('wzPlan').querySelectorAll('.wp-seg').forEach(g=>g.classList.toggle('wp-sel',g.dataset.wall===wall&&(wall==='front'||wall==='rear'||+g.dataset.bay===bay)));wizEd()});
  wizEd()}
function wizEd(){const R=WIZ.R,sel=WIZ.sel,host=$('wzEd');
  if(!sel){host.innerHTML=`<p class="note" style="font-size:13px">Click a wall on the plan.</p><p class="note">Walls without openings are clad. Every wall and opening can be changed afterwards under Walls.</p>`;return}
  const ops=opsAt(R,sel.wall,sel.bay),end=sel.wall==='front'||sel.wall==='rear';
  host.innerHTML=`<div class="oped-h" style="font-weight:700;margin:2px 0 6px">${esc(wallLabel(R,sel.wall,sel.bay))}</div>`
   +(ops.length?ops.map(q=>`<div class="op-card"><div class="op-head"><b>${q.name} ${R[q.key].indexOf(q.o)+1}</b><button type="button" data-zrm="${q.key}" data-i="${q.i}">Remove</button></div><div class="form">
     <div><label>Clear width (mm)</label><input type="number" min="300" step="10" data-z="${q.key}" data-i="${q.i}" data-key="width" value="${q.o.width}"></div>
     <div><label>Clear height (mm)</label><input type="number" min="300" step="10" data-z="${q.key}" data-i="${q.i}" data-key="height" value="${q.o.height}"></div>
     ${q.key==='windows'?`<div><label>Sill above floor (mm)</label><input type="number" min="0" step="10" data-z="${q.key}" data-i="${q.i}" data-key="sill" value="${q.o.sill}"></div>`:''}
     <div${q.key==='windows'?'':' class="wide"'}><label>Offset from ${end?'wall':'bay'} centre (mm)</label><input type="number" step="50" data-z="${q.key}" data-i="${q.i}" data-key="offset" value="${q.o.offset}"></div></div></div>`).join(''):'<p class="note">No openings — this wall is clad.</p>')
   +`<div class="row">${OP_KINDS.map(([key,,name])=>`<button type="button" data-zadd="${key}">+ ${name}</button>`).join('')}</div>`;
  const commit=R2=>{WIZ.R=stripPriv(normalise(R2));wizWalls()};
  host.querySelectorAll('[data-z]').forEach(el=>el.onchange=()=>{const v=+el.value;if(!Number.isFinite(v))return wizEd();const R2=clone(WIZ.R);R2[el.dataset.z][+el.dataset.i][el.dataset.key]=v;commit(R2)});
  host.querySelectorAll('[data-zrm]').forEach(el=>el.onclick=()=>{const R2=clone(WIZ.R);R2[el.dataset.zrm].splice(+el.dataset.i,1);commit(R2)});
  host.querySelectorAll('[data-zadd]').forEach(el=>el.onclick=()=>{const R2=clone(WIZ.R);R2[el.dataset.zadd].push(newOpening(R2,el.dataset.zadd,sel.wall,sel.bay));commit(R2)})}
function wizClad(){const R=WIZ.R,F=R.foundation;
  $('wzClad').innerHTML=`<div><label for="wc_roof">Roof cladding</label><select id="wc_roof">${opt(SHARED_OPTIONS.roofCladding,R.roofCladding==='none'?'corrugate':R.roofCladding)}</select></div>
   <div><label for="wc_wall">Wall cladding</label><select id="wc_wall">${opt(SHARED_OPTIONS.wallCladding,R.wallCladding==='none'?'corrugate':R.wallCladding)}</select></div>
   <label class="wide" style="font-weight:500"><input type="checkbox" id="wc_barge"${R.bargeFlashing?' checked':''}> Barge and edge flashings on all four roof edges</label>
   <label class="wide" style="font-weight:500"><input type="checkbox" id="wc_slab"${F.showSlab?' checked':''}> Concrete floor slab (to the outside girt faces)</label>
   <div><label for="wc_slabT">Slab thickness (mm)</label><input type="number" id="wc_slabT" min="75" max="500" step="10" value="${F.slab}"></div><div></div>
   <label class="wide" style="font-weight:500"><input type="checkbox" id="wc_pads"${F.show?' checked':''}> F1 pad footings under each portal column</label>
   <div><label for="wc_pad">F1 footing width (mm)</label><input type="number" id="wc_pad" min="300" max="3000" step="50" value="${F.pad}"></div>
   <div><label for="wc_depth">F1 depth below datum (mm)</label><input type="number" id="wc_depth" min="200" max="3000" step="50" value="${F.depth}"></div>
   <div><label for="wc_shape">F1 shape</label><select id="wc_shape">${opt(SHARED_OPTIONS.shape,F.shape)}</select></div>
   <p class="note wide">Corrugated is Metalcraft Corrugate (76 mm pitch, 8° minimum roof pitch); trapezoidal is schematic. Footing sizes are placeholders until the foundation design.</p>`}
function wizReadClad(){const R2=clone(WIZ.R),F=R2.foundation;
  R2.roofCladding=$('wc_roof').value;R2.wallCladding=$('wc_wall').value;R2.bargeFlashing=$('wc_barge').checked;
  F.showSlab=$('wc_slab').checked;F.show=$('wc_pads').checked;F.shape=$('wc_shape').value;
  for(const [id,k] of [['wc_slabT','slab'],['wc_pad','pad'],['wc_depth','depth']]){const v=+$(id).value;if(Number.isFinite(v)&&v>0)F[k]=v}
  WIZ.R=stripPriv(normalise(R2))}
function wizFinish(){wizReadClad();const d=WIZ.doc,issue=(d.issue||'PRELIMINARY ISSUE').trim().toUpperCase();delete d.issue;
  d.revisions=`A | ${new Date().toISOString().slice(0,10)} | ${issue}`;if(!d.project)d.project='COLD ROLLED SHED - CONCEPT';
  d.autoSize=true;const sized=autoApply(WIZ.R,d);
  JOB.dirty=false;wizShow(null);loadJob({app:'cold-rolled-shed',version:1,name:'',settings:sized,doc:d,drawing:{size:'A3'}},null);JOB.name='';showJob();
  if(STEPS.model)STEPS.model.go('size')}
function initWizard(){
  $('loadsClose').onclick=()=>wizShow(null);$('loadsSave').onclick=async()=>{await saveJob(false);$('loadsWarn').hidden=!JOB.dirty};
  $('loadsOpen').onclick=()=>{wizShow(null);openJob()};
  $('loadsGo').onclick=()=>{WIZ.doc={...WIZ.doc,...readFields(WZ_PROJ,'wp_'),...readFields(SITEF,'ws_')};WIZ.doc.project=(WIZ.doc.project||'').toUpperCase();wizGeo();wizShow('geomScreen')};
  $('geomBack').onclick=()=>wizShow('loadsScreen');$('geomGo').onclick=()=>{wizWalls();wizShow('wallsScreen')};
  $('wallsBack').onclick=()=>{wizGeo();wizShow('geomScreen')};$('wallsGo').onclick=()=>{wizClad();wizShow('cladScreen')};
  $('cladBack').onclick=()=>{wizReadClad();wizWalls();wizShow('wallsScreen')};$('cladGo').onclick=wizFinish;
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('loadsScreen').hidden&&$('wpMenu').style.display!=='block')wizShow(null)})}

