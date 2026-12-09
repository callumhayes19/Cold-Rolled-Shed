'use strict';
/* ---------------- UI ---------------- */
let STATE={raw:null,source:'factory defaults',out:null,scales:{}};
const $=id=>document.getElementById(id);
function loadFromStorage(){
  try{const raw=localStorage.getItem(LIVE_KEY);if(raw){const o=JSON.parse(raw);if(o&&Array.isArray(o.bays))return{raw:o,source:'live generator session',stored:true}}}catch(e){}
  return{raw:clone(FACTORY),source:'factory defaults (no generator settings found in this browser)',stored:false};
}
/* ==== SHARED OPTIONS — the same choices as the panel in src/generator.html ==== */
const SHARED_OPTIONS={
 type:[['gable','Gable'],['skillion','Single Slope']],
 wall:[['left','Left wall'],['right','Right wall'],['front','Front gable'],['rear','Rear gable']],
 shape:[['round','Circular'],['square','Square']],
 frame:[['single','Single'],['double','Pair']],
 roofCladding:[['none','None'],['corrugate','Corrugated'],['trapezoidal','Trapezoidal']],
 wallCladding:[['none','None'],['corrugate','Corrugated'],['trapezoidal','Trapezoidal'],['boardbatten','Board and batten'],['weatherboard','Weatherboard']]
};
/* The building panel mirrors the 3D generator's panel: same sections, labels, choices and limits. */
const opt=(list,v)=>list.map(o=>{const [val,name]=Array.isArray(o)?o:[o,o];return`<option value="${esc(val)}"${String(val)===String(v)?' selected':''}>${esc(name)}</option>`}).join('');
const secOpts=list=>list.map((x,i)=>[i,`${x[0]}  ·  ${x[3]==null?'mass unverified':x[3]+' kg/m'}`]);
const num=(k,label,min,max,step,R)=>`<div><label for="m_${k}">${label}</label><input type="number" id="m_${k}" data-k="${k}" data-t="num" min="${min}" max="${max}" step="${step}" value="${esc(+(+R[k]).toFixed(3))}"></div>`;
const sel=(k,label,list,R,wide,t='txt')=>`<div${wide?' class="wide"':''}><label for="m_${k}">${label}</label><select id="m_${k}" data-k="${k}" data-t="${t}">${opt(list,R[k])}</select></div>`;
/* lengths are stored in metres (shared with the 3D model) and shown in millimetres, like the timber pole designer */
const numMM=(k,label,min,max,step,R)=>`<div><label for="m_${k}">${label}</label><input type="number" id="m_${k}" data-k="${k}" data-t="mm" min="${min*1000}" max="${max*1000}" step="${step}" value="${Math.round(R[k]*1000)}"></div>`;
/* COLORSTEEL colour pick: select plus a swatch of the chosen colour */
const colSel=(k,label,R,part)=>{const hex=cladHex(R,part),dis=(part==='roof'||part==='wall')&&R[part+'Material']==='zincalume';
  return`<div><label for="m_${k}">${label}</label><div class="colpick"><i style="background:${hex}"></i><select id="m_${k}" data-k="${k}" data-t="txt"${dis?' disabled':''}>${opt([['','— not chosen —'],...CS_CHART.map(c=>[c[0],c[0]])],R[k])}</select></div></div>`};
const chk=(k,label,R)=>`<label class="wide" style="font-weight:500"><input type="checkbox" id="m_${k}" data-k="${k}" data-t="chk"${R[k]?' checked':''}> ${label}</label>`;
const modelR=()=>stripPriv(normalise(STATE.raw));
function buildForm(){
  const R=modelR(),nb=R.bays.length,n=nb+1,host=$('modelForm'),open={};
  host.querySelectorAll('details[data-sec]').forEach(d=>open[d.dataset.sec]=d.open);
  const ss=memberSections(R),od=overallDims(R),F=R.foundation,M=STATE.out&&STATE.out.M;
  const fnum=(k,label,min,max,step)=>`<div><label for="f_${k}">${label}</label><input type="number" id="f_${k}" data-f="${k}" data-t="num" min="${min}" max="${max}" step="${step}" value="${esc(F[k])}"></div>`;
  const fchk=(k,label)=>`<label class="wide" style="font-weight:500"><input type="checkbox" data-f="${k}" data-t="chk"${F[k]?' checked':''}> ${label}</label>`;
  const braceOn=(key,i)=>R.braceBays[key+'-'+i]??(i===0||i===nb-1);
  let pos=0;
  const frameRows=R.frames.map((f,i)=>{if(i>0)pos+=R.bays[i-1];return`<div class="opening-row wide"><b>F${i+1}</b><span class="note" style="flex:1">${pos.toFixed(1)} m${i===0?' · front':i===n-1?' · rear':''}</span><select data-frame="${i}" style="flex:0 0 96px">${opt(SHARED_OPTIONS.frame,f)}</select></div>`}).join('');
  const braceGrid=`<div class="bgrid wide"><b>Bay</b><b>Left wall</b><b>Right wall</b><b>Left roof</b><b>Right roof</b>${R.bays.map((_,i)=>`<span>B${i+1}</span>${['left','right','roofL','roofR'].map(k=>`<input type="checkbox" data-bb="${k}-${i}"${braceOn(k,i)?' checked':''}${k==='roofR'&&R.type!=='gable'?' disabled':''}>`).join('')}`).join('')}</div>`;
  const status=(kind,i)=>M&&M.opStatus&&M.opStatus[kind]?M.opStatus[kind][i]||'':'';
  const opCards=(key,kind,label)=>R[key].map((o,i)=>{const end=o.wall==='front'||o.wall==='rear',a=`data-op="${key}" data-i="${i}"`;return`<div class="op-card wide"><div class="op-head"><b>${label} ${i+1}</b><button type="button" data-oprm="${key}" data-i="${i}">Remove</button></div><div class="form">
    <label class="wide" style="font-weight:500"><input type="checkbox" ${a} data-key="enabled" data-t="chk"${o.enabled?' checked':''}> Enabled</label>
    <div><label>Wall</label><select ${a} data-key="wall" data-t="txt">${opt(SHARED_OPTIONS.wall,o.wall)}</select></div>
    <div><label>Bay (side walls)</label><select ${a} data-key="bay" data-t="num"${end?' disabled':''}>${opt(R.bays.map((_,j)=>[j,'Bay '+(j+1)]),o.bay)}</select></div>
    <div><label>Clear height (mm)</label><input type="number" min="300" step="10" ${a} data-key="height" data-t="num" value="${o.height}"></div>
    <div><label>Clear width (mm)</label><input type="number" min="300" step="10" ${a} data-key="width" data-t="num" value="${o.width}"></div>
    ${kind==='window'?`<div><label>Sill above floor (mm)</label><input type="number" min="0" step="10" ${a} data-key="sill" data-t="num" value="${o.sill}"></div>`:''}
    <div${kind==='window'?'':' class="wide"'}><label>Offset from wall/bay centre (mm)</label><input type="number" step="50" ${a} data-key="offset" data-t="num" value="${o.offset}"></div>
    <p class="note wide">${esc(status(kind,i))}</p></div></div>`}).join('');
  const sec=(id,title,body)=>`<details data-sec="${id}" data-step${open[id]?' open':''}><summary>${title}</summary><div class="form">${body}</div></details>`;
  host.innerHTML=
   sec('dims','Dimensions &amp; slab footprint',chk('overallLock','Lock overall external dimensions',R)
     +`<div><label for="m_overallTargetW">Overall width — outside girt to outside girt (mm)</label><input type="number" id="m_overallTargetW" data-overall="overallTargetW" min="4000" max="35000" step="10" value="${Math.round(R.overallLock&&R.overallTargetW?R.overallTargetW:od.width)}"></div>`
     +`<div><label for="m_overallTargetL">Overall length — outside end girt to outside end girt (mm)</label><input type="number" id="m_overallTargetL" data-overall="overallTargetL" min="2000" max="140000" step="10" value="${Math.round(R.overallLock&&R.overallTargetL?R.overallTargetL:od.length)}"></div>`
     +`<div class="readout wide">External footprint: ${Math.round(od.width)} × ${Math.round(od.length)} mm · ${(od.width*od.length/1e6).toFixed(1)} m²</div>`
     +`<p class="note wide">${R.overallLock?'External footprint drives portal span and proportional bay lengths. Member changes retain the target external dimensions.':'Calculated from portal centrelines, column section and girt depth. Enable lock to drive the frame and bay dimensions from the external footprint.'} External girt faces are the slab set-out reference.</p>`)
  + sec('geo','Geometry',sel('type','Roof type',SHARED_OPTIONS.type,R,true)+numMM('W','Span — portal centreline to centreline (mm)',4,30,100,R)+numMM('H','Eave height (mm)',2.4,8,50,R)+num('pitch','Roof pitch (°)',3,30,1,R))
  + sec('bays','Bays',`<p class="note wide" style="margin:0 0 2px">Grid to grid (mm)</p>`+R.bays.map((b,i)=>`<div class="opening-row wide"><b>B${i+1}</b><input type="number" min="2000" max="9000" step="100" data-bay="${i}" value="${Math.round(b*1000)}"><button type="button" data-delbay="${i}" title="Remove bay">×</button></div>`).join('')
     +`<div class="row wide"><button type="button" id="m_addBay">+ Bay</button><button type="button" id="m_even">Even out</button></div><p class="note wide">${nb} bays · ${Math.round(R.bays.reduce((a,b)=>a+b,0)*1000)} mm total · ${n} frames</p>`)
  + sec('members','Members',sel('col','Columns',secOpts(ss.col),R,true,'num')+sel('raf','Rafters',secOpts(ss.raf),R,true,'num')+(R.endposts&&R.W>6?sel('postIndex','End-wall posts',secOpts(ss.col),R,true,'num'):'')+sel('gir','Girts',secOpts(ss.gir),R,true,'num')+sel('pur','Purlins',secOpts(ss.pur),R,true,'num')
     +chk('eaves','Dedicated eaves C-section purlins (both sides)',R)+sel('eaveIndex','Eaves section',EAVE_LIST.map((x,i)=>[i,x[0]]),R,true,'num')
     +numMM('gsp','Girt spacing, max (mm)',.7,2,50,R)+numMM('psp','Purlin spacing, max (mm)',.7,2,50,R)
     +(true?`<div class="wide"><label>Portal frames: single C or back-to-back pair</label><div class="row" style="margin:4px 0 6px"><button type="button" data-fp="ends">Ends single</button><button type="button" data-fp="single">All single</button><button type="button" data-fp="double">All pairs</button></div>${frameRows}<p class="note">A pair is two identical single C sections placed web to web. A single C opens toward the rear.</p></div>`:'')
     +chk('gableflush','End-wall girts recessed flush with outside column face',R)+chk('endposts','End wall posts',R)
     +`<p class="note wide">Metalcraft MC C sections for the portals and posts, MS Top Hats for the purlins and girts.</p>`)
  + sec('plan','Plan — click a wall',`<div class="wplan wide" id="mPlan">${wallPlanSVG(R)}</div><p class="note wide">${planSummary(R)}</p>`)
  + sec('doors','PA doors',opCards('doors','door','PA door')+`<div class="row wide"><button type="button" data-opadd="doors">+ Add PA door</button></div><p class="note wide">Each door has independent wall, bay, size and offset. MC100 framing aligns with the external girt face.</p>`)
  + sec('rollers','Roller doors',opCards('rollers','roller','Roller door')+`<div class="row wide"><button type="button" data-opadd="rollers">+ Add roller door</button></div><p class="note wide">Clear opening dimensions; MC100 jambs and schematic header only. No engineered lintel or door hardware.</p>`)
  + sec('found','Foundations &amp; slab',fchk('show','Show F1 pad footings')+fchk('showSlab','Show concrete slab')+fnum('slab','Slab thickness (mm)',75,500,10)
     +fnum('pad','F1 — footing width (mm)',300,3000,50)+fnum('depth','F1 — footing depth below datum (mm)',200,3000,50)
     +`<div><label for="f_shape">F1 — footing shape</label><select id="f_shape" data-f="shape" data-t="txt">${opt(SHARED_OPTIONS.shape,F.shape)}</select></div><p class="note wide">Slab edges align with the overall external dimensions (outside girt faces). F1 sits beneath each main portal column only.</p>`)
  + sec('windows','Windows',opCards('windows','window','Window')+`<div class="row wide"><button type="button" data-opadd="windows">+ Add window</button></div><p class="note wide">Each window has independent wall, bay, size, sill height and offset.</p>`)
  + sec('clad','Cladding',sel('roofCladding','Roof cladding',SHARED_OPTIONS.roofCladding,R,true)+sel('wallCladding','Wall cladding',SHARED_OPTIONS.wallCladding,R,true)
     +sel('roofMaterial','Roof sheet finish',CLAD_MATS,R)+sel('wallMaterial','Wall sheet finish',CLAD_MATS,R)
     +colSel('roofColour','Roof colour',R,'roof')+colSel('wallColour','Wall colour',R,'wall')
     +colSel('trimColour','Flashings &amp; trim',R,'trim')+colSel('doorColour','Roller &amp; PA doors',R,'door')
     +sel('cladGauge','Sheet thickness (BMT)',[['0.40','0.40 mm'],['0.55','0.55 mm']],R)
     +`<div class="wide clsw">${CS_CHART.map(c=>`<b title="${c[0]}" style="background:${c[1]}"></b>`).join('')}</div>`
     +chk('bargeFlashing','Show perimeter barge / edge flashing (all four roof edges)',R)
     +`<p class="note wide">Corrugated is Metalcraft Corrugate (76 mm pitch, 18 mm deep, 760 cover, 8° minimum roof pitch); trapezoidal is schematic. Roof sheets sit on the purlin crown line; wall sheets sit outside the girts and leave openings clear. Colours are shown on the architectural elevations, the section and the 3D model; the structural elevations show the framing only.</p>`)
  + sec('brace','Cross bracing',chk('brace','Strap bracing — 50 × 0.95 strap, 6-14g tek screws each end',R)+(R.brace?braceGrid:'')+`<p class="note wide">Tick X-bracing for each side-wall and roof-slope bay. Straps run over the outside column face or the top rafter face, fixed with 6-14g tek screws each end and tensioned; the design check doubles them where one strap is not enough.</p>`);

  const commit=(R2,manual)=>{if(manual)setAuto(false);STATE.raw=stripPriv(autoApply(R2));STATE.source='settings panel';markDirty();sendSettingsToModel();render()};
  const lockL=R2=>{if(R2.overallLock)R2.overallTargetL=Math.round(overallDims(R2).length)};
  host.querySelectorAll('[data-k]').forEach(el=>el.onchange=()=>{const R2=modelR(),k=el.dataset.k,t=el.dataset.t,man=MEMBER_KEYS.includes(k);
    let v=t==='chk'?el.checked:t==='num'?+el.value:t==='mm'?+el.value/1000:el.value;if((t==='num'||t==='mm')&&!Number.isFinite(v))return buildForm();
    R2[k]=v;
    if(k==='type'){const std=STD_PITCH[v==='skillion'?'skillion':'gable'];if(!std.some(p=>Math.abs(p-R2.pitch)<.51))R2.pitch=std.reduce((a,b)=>Math.abs(b-R2.pitch)<Math.abs(a-R2.pitch)?b:a)}   // snap to a standard bracket pitch
    if(k==='W'&&R2.overallLock)R2.overallTargetW=Math.round(overallDims(R2).width);
    if(k==='overallLock'&&v){const d=overallDims(R2);R2.overallTargetW=Math.round(d.width);R2.overallTargetL=Math.round(d.length)}
    commit(R2,man)});
  host.querySelectorAll('[data-overall]').forEach(el=>el.onchange=()=>{const R2=modelR(),v=+el.value;if(!Number.isFinite(v)||v<=0)return buildForm();
    if(!R2.overallLock){const d=overallDims(R2);R2.overallLock=true;R2.overallTargetW=Math.round(d.width);R2.overallTargetL=Math.round(d.length)}R2[el.dataset.overall]=v;commit(R2)});
  host.querySelectorAll('[data-bay]').forEach(el=>el.onchange=()=>{const R2=modelR(),v=+el.value/1000;if(!(v>=2&&v<=9))return buildForm();R2.bays[+el.dataset.bay]=v;lockL(R2);commit(R2)});
  host.querySelectorAll('[data-delbay]').forEach(el=>el.onclick=()=>{const R2=modelR(),i=+el.dataset.delbay;if(R2.bays.length<2)return;
    R2.frames.splice(i<R2.bays.length-1?i+1:i,1);R2.bays.splice(i,1);lockL(R2);commit(R2)});
  $('m_addBay').onclick=()=>{const R2=modelR();if(R2.bays.length>=14)return;R2.frames.splice(R2.frames.length-1,0,'double');R2.bays.push(R2.bays.at(-1));lockL(R2);commit(R2)};
  $('m_even').onclick=()=>{const R2=modelR(),a=R2.bays.reduce((x,y)=>x+y,0)/R2.bays.length;R2.bays=R2.bays.map(()=>Math.round(a*10)/10);commit(R2)};
  host.querySelectorAll('[data-frame]').forEach(el=>el.onchange=()=>{const R2=modelR();R2.frames[+el.dataset.frame]=el.value;commit(R2,true)});
  host.querySelectorAll('[data-fp]').forEach(el=>el.onclick=()=>{const R2=modelR(),m=el.dataset.fp,k=R2.frames.length;R2.frames=R2.frames.map((_,i)=>m==='single'?'single':m==='double'?'double':(i>0&&i<k-1?'double':'single'));commit(R2,true)});
  host.querySelectorAll('[data-bb]').forEach(el=>el.onchange=()=>{const R2=modelR();R2.braceBays[el.dataset.bb]=el.checked;commit(R2)});
  host.querySelectorAll('[data-f]').forEach(el=>el.onchange=()=>{const R2=modelR(),t=el.dataset.t;let v=t==='chk'?el.checked:t==='num'?+el.value:el.value;if(t==='num'&&!Number.isFinite(v))return buildForm();R2.foundation[el.dataset.f]=v;commit(R2,['pad','depth','shape'].includes(el.dataset.f))});
  host.querySelectorAll('[data-op]').forEach(el=>el.onchange=()=>{const R2=modelR(),t=el.dataset.t;let v=t==='chk'?el.checked:t==='num'?+el.value:el.value;if(t==='num'&&!Number.isFinite(v))return buildForm();R2[el.dataset.op][+el.dataset.i][el.dataset.key]=v;commit(R2)});
  host.querySelectorAll('[data-oprm]').forEach(el=>el.onclick=()=>{const R2=modelR();R2[el.dataset.oprm].splice(+el.dataset.i,1);commit(R2)});
  wirePlan($('mPlan'),()=>modelR(),commit);
  host.querySelectorAll('[data-opadd]').forEach(el=>el.onclick=()=>{const R2=modelR(),k=el.dataset.opadd;R2[k].push(clone(OPEN_DEF[k==='doors'?'door':k==='windows'?'window':'roller']));
    const d=host.querySelector(`details[data-sec="${k}"]`);if(d)d.open=true;commit(R2)});
}
const DOC_KEY='cold-rolled-drawings-doc-v1';
const DOCF=[['client','Client','txt'],['job','Job number','txt'],['clientEmail','Client email','txt'],['clientPhone','Client phone','txt'],['site','Site address','txt','wide'],
  ['designedBy','Designed by','txt'],['drawnBy','Drawn by','txt'],['checkedBy','Checked / approved by','txt'],['prefix','Drawing No prefix','txt'],['north','North (° clockwise from up)','num'],
  ['textSize','Annotation text','sel',[['2.0','2.0 mm (standard)'],['2.5','2.5 mm (large)'],['3.0','3.0 mm (extra large)']]],['revisions','Revisions','area','wide']];
const CUTF=[['maxPiece','Longest piece — container limit (mm)','num'],['kerf','Saw kerf (mm)','num'],['stock','Stock lengths for locally bought steel (mm)','txt','wide']];
function loadDoc(){let d={};try{d=JSON.parse(localStorage.getItem(DOC_KEY)||'{}')||{}}catch(e){}return{...DOC_DEFAULTS(),...d}}
function buildTypList(){const host=$('typList');if(!host)return;
  if(!TYP.length){host.textContent='Standard details not loaded.';return}
  const on=new Set(typSelection(STATE.doc)),open=new Set([...host.querySelectorAll('details[open]')].map(d=>d.dataset.g));
  const thumb=d=>TYP_SVG[d.id]?`<svg viewBox="${d.vb}" preserveAspectRatio="xMidYMid meet" style="width:100%;height:64px;display:block;background:#fff">${TYP_SVG[d.id]}</svg>`:'<div style="height:64px;display:grid;place-items:center;background:#fff;color:#888">…</div>';
  host.innerHTML='<div style="margin-bottom:4px">The connection sheets for the columns, pitch and frame type are added automatically. Tick the typical details this job needs — they are laid out onto A3 sheets at 1:10.</div>'
    +`<div class="row" style="margin:0 0 4px;gap:4px"><button type="button" data-typall="1">All</button><button type="button" data-typall="0">None</button><span style="align-self:center">${on.size} of ${TYP.length} details</span></div>`
    +TYP_GROUPS.map(g=>{const ds=TYP.filter(d=>d.group===g),n=ds.filter(d=>on.has(d.id)).length;
      return`<details data-g="${esc(g)}"${open.has(g)?' open':''} style="margin:2px 0"><summary style="cursor:pointer"><input type="checkbox" data-typg="${esc(g)}"${n===ds.length?' checked':''}${n&&n<ds.length?' data-mixed="1"':''} onclick="event.stopPropagation()"> ${esc(g)} <span style="opacity:.7">(${n}/${ds.length})</span></summary>`
        +`<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:4px;margin:4px 0 6px">`
        +ds.map(d=>`<label title="${esc(d.title)}" style="display:block;font-weight:400;border:1px solid ${on.has(d.id)?'#b3261e':'#ccc'};border-radius:3px;padding:2px;cursor:pointer;font-size:10px;line-height:1.2">${thumb(d)}<span style="display:flex;gap:3px;align-items:flex-start;margin-top:2px"><input type="checkbox" data-typ="${esc(d.id)}"${on.has(d.id)?' checked':''} style="margin:0">${esc(d.title)}</span></label>`).join('')
        +'</div></details>'}).join('');
  host.querySelectorAll('[data-mixed]').forEach(el=>el.indeterminate=true);
  const set=ids=>{STATE.doc={...STATE.doc,typDetails:TYP.filter(d=>ids.has(d.id)).map(d=>d.id)};saveDoc();markDirty();buildTypList();render()};
  host.querySelectorAll('[data-typ]').forEach(el=>el.onchange=()=>{const ids=new Set(typSelection(STATE.doc));el.checked?ids.add(el.dataset.typ):ids.delete(el.dataset.typ);set(ids)});
  host.querySelectorAll('[data-typg]').forEach(el=>el.onchange=()=>{const ids=new Set(typSelection(STATE.doc));for(const d of TYP)if(d.group===el.dataset.typg)el.checked?ids.add(d.id):ids.delete(d.id);set(ids)});
  host.querySelectorAll('[data-typall]').forEach(el=>el.onclick=()=>set(new Set(el.dataset.typall==='1'?TYP.map(d=>d.id):[])))}
function saveDoc(){try{localStorage.setItem(DOC_KEY,JSON.stringify(STATE.doc))}catch(e){}}
const SITEF=[['windRegion','Wind region','sel',[['A','A1–A7 (most of NZ)'],['W','W (Wellington)']]],['desTC','Terrain category','sel',[['TC1','TC1 — open water, flat treeless plains'],['TC2','TC2 — open farmland, few obstructions'],['TC2.5','TC2.5 — farmland with scattered trees'],['TC3','TC3 — suburban, many obstructions'],['TC4','TC4 — city centre']]],
  ['desMt','Topographic multiplier Mt','num'],['desMlee','Lee multiplier Mlee','num'],
  ['desIL','Importance level','sel',[['1','IL1 — low consequence (e.g. farm shed)'],['2','IL2 — normal'],['3','IL3 — high consequence']]],['desDominant','Dominant opening','sel',[['auto','Yes when there are roller doors'],['yes','Yes'],['no','No — doors wind-rated, closed in storms']]],
  ['desSg','Ground snow load sg (kPa, 0 = none)','num']];
const DESF=[['desGroof','Roof dead load: cladding, services (kPa)','num'],['desQ','Roof live load (kPa)','num'],['desBearing','Ground: ultimate bearing capacity (kPa)','num']];
const DESM=[['desBase','Column bases','sel',[['pinned','Pinned (base cleats)'],['fixed','Fixed (specific design)']]],['desLapped','Purlins and girts','sel',[['single','Single span'],['lapped','Lapped over the portals']]],
  ['desFlyCol','Column fly braces: every … girt','sel',[['1','every girt'],['2','every 2nd girt'],['3','every 3rd girt'],['99','none']]],['desFlyRaf','Rafter fly braces: every … purlin','sel',[['1','every purlin'],['2','every 2nd purlin'],['3','every 3rd purlin'],['99','none']]],
  ['desSwayLim','Eave sway limit (SLS wind): H /','num'],['desVertLim','Rafter deflection limit: span /','num']];
function buildDocForm(id='docform',list=DOCF,px='d_'){
  $(id).innerHTML=list.map(([k,l,t,x])=>{const id=px+k,cls=x==='wide'?' class="wide"':'';
    const ctl=t==='sel'?`<select id="${id}">${x.map(([v,n])=>`<option value="${v}">${n}</option>`).join('')}</select>`:t==='area'?`<textarea id="${id}" spellcheck="false"></textarea>`:`<input type="${t==='num'?'number':'text'}" id="${id}">`;
    if(t==='chk')return`<label${cls} style="font-weight:500"><input type="checkbox" id="${id}"> ${l}</label>`;
    return`<div${t==='sel'?'':cls}><label for="${id}">${l}</label>${ctl}</div>`}).join('');
  for(const [k,,t] of list){const el=$(px+k);if(t==='chk')el.checked=!!STATE.doc[k];else el.value=STATE.doc[k]??'';
    el.addEventListener('change',()=>{let v=t==='chk'?el.checked:el.value;if(t==='num'){v=+v;if(!isFinite(v))return}STATE.doc={...STATE.doc,[k]:v};saveDoc();markDirty();
      if(/^des|^windRegion$/.test(k)&&STATE.doc.autoSize!==false){STATE.raw=stripPriv(autoApply(modelR()));sendSettingsToModel()}render()})}
}
/* ---- 3D model snapshot for sheet 2 ----
   Protocol for the generator: the drawings page posts {type:'cr-shed-request-snapshot', view:'corner-1A', width, height, background}
   and the generator replies {type:'cr-shed-snapshot', dataUrl} with an image rendered from that view. */
const snapNote=t=>{const el=$('snapNote');if(el)el.textContent=t};
const modelSig=S=>{const {project,...rest}=S;return JSON.stringify(rest)};
function setSnapshot(url,src,key='snapshot'){
  const img=new Image();img.onload=()=>{
    // find the picture inside any plain white border and crop to it (small margin kept)
    const t=document.createElement('canvas');t.width=img.width;t.height=img.height;const tg=t.getContext('2d');tg.fillStyle='#fff';tg.fillRect(0,0,t.width,t.height);tg.drawImage(img,0,0);
    const px=tg.getImageData(0,0,t.width,t.height).data;let x0=t.width,y0=t.height,x1=-1,y1=-1;
    for(let y=0;y<t.height;y+=2)for(let x=0;x<t.width;x+=2){const i=(y*t.width+x)*4;if(px[i]<244||px[i+1]<244||px[i+2]<244){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}}
    if(x1<0){x0=0;y0=0;x1=t.width-1;y1=t.height-1}
    const m=Math.round(Math.max(x1-x0,y1-y0)*.02);x0=Math.max(0,x0-m);y0=Math.max(0,y0-m);x1=Math.min(t.width-1,x1+m);y1=Math.min(t.height-1,y1+m);
    const cw=x1-x0+1,ch=y1-y0+1,k=Math.min(1,2800/Math.max(cw,ch)),c=document.createElement('canvas');c.width=Math.round(cw*k);c.height=Math.round(ch*k);
    const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(t,x0,y0,cw,ch,0,0,c.width,c.height);
    // reject a blank capture (WebGL canvases are often cleared after drawing)
    const d=g.getImageData(0,0,c.width,c.height).data;let mn=255,mx=0;for(let i=0;i<d.length;i+=4*97){const v=d[i]+d[i+1]+d[i+2];mn=Math.min(mn,v/3);mx=Math.max(mx,v/3)}
    if(mx-mn<8){snapNote(`The ${src} image came back blank. Use "Upload screenshot" instead.`);return}
    STATE.doc={...STATE.doc,[key]:{url:c.toDataURL('image/jpeg',.9),w:c.width,h:c.height,src,sig:modelSig(normalise(STATE.raw))}};saveDoc();render();
    snapNote(`Sheet 2 is using the ${src} image (${c.width} x ${c.height}px), updated ${new Date().toLocaleTimeString()}.`);
  };img.onerror=()=>snapNote('That file could not be read as an image.');img.src=url;
}
/* settings pass between the two files unchanged (the 3D-only 'vis' layer state stays in the generator) */
/* settings the 3D model does not hold (cladding finish and colours): kept from the app's copy when the model echoes its settings back */
const APP_ONLY_KEYS=['roofMaterial','wallMaterial','roofColour','wallColour','trimColour','doorColour','cladGauge'];
function fromModel(o){const r=clone(o);for(const k of ['roofHex','wallHex','trimHex'])delete r[k];
  for(const k of APP_ONLY_KEYS)if(STATE.raw&&Object.prototype.hasOwnProperty.call(STATE.raw,k))r[k]=STATE.raw[k];return stripPriv(r)}
function toModel(raw){return stripPriv(normalise(raw))}
let snapTimer=null;
const wantCladShot=()=>{const R=STATE.raw||{};return(R.wallCladding&&R.wallCladding!=='none')||(R.roofCladding&&R.roofCladding!=='none')||['doors','rollers','windows'].some(k=>(R[k]||[]).some(o=>o.enabled!==false))};
function requestModelSnapshot(){          // live link: debounced, after every model change — the structure view, then the finished building
  if(wizUp())return;clearTimeout(snapTimer);
  snapTimer=setTimeout(()=>{try{const w=$('modelFrame').contentWindow,base={type:'cr-shed-request-snapshot',view:'corner-1A',width:3000,height:1900,background:'#ffffff'};
    w.postMessage({...base,hideCladding:true,tag:'structure'},'*');
    if(wantCladShot())w.postMessage({...base,showAll:true,tag:'clad'},'*');else if(STATE.doc.snapshot2){const {snapshot2,...rest}=STATE.doc;STATE.doc=rest;saveDoc()}}catch(e){}},700);
}
/* ==== JOBS: save / open job files (.crjob = JSON), recent jobs in this browser ==== */
const JOB_EXT='.crjob',RECENT_KEY='cold-rolled-recent-jobs-v1';
const JOB={handle:null,name:'',dirty:false};
const jobName=()=>{const d=STATE.doc||{},p=(STATE.doc&&STATE.doc.project)||'';return([d.job,p].filter(Boolean).join(' - ')||'Cold rolled shed').replace(/[\\/:*?"<>|]+/g,'-').trim()};
function jobData(withImage=true){
  const {snapshot,snapshot2,...doc}=STATE.doc||{};
  return{app:'cold-rolled-shed',version:1,savedAt:new Date().toISOString(),name:jobName(),
    settings:JSON.parse(JSON.stringify(STATE.raw||{})),doc:{...doc,...(withImage&&snapshot?{snapshot}:{}),...(withImage&&snapshot2?{snapshot2}:{})},
    drawing:{size:$('size').value,secGrid:$('secGrid').value,beyond:$('beyond').checked,scales:{...STATE.scales},zoom:$('zoom').value}};
}
function markDirty(){if(JOB.applying||Date.now()<(JOB.quietUntil||0))return;JOB.dirty=true;showJob()}
function showJob(){const el=$('jobStatus');if(!el)return;el.innerHTML=`<b>${esc(JOB.name||jobName())}</b>${STATE.request?` · request <b>${esc(STATE.request)}</b>`:''}${JOB.handle?' · saved to file':JOB.name?'':' · not saved yet'}${JOB.dirty?' · <span style="color:#a33">unsaved changes</span>':''}`;document.title=(JOB.dirty?'• ':'')+(JOB.name||jobName())+' — Cold Rolled Shed'}
function rememberRecent(data){try{const list=JSON.parse(localStorage.getItem(RECENT_KEY)||'[]').filter(j=>j.name!==data.name);const {snapshot,snapshot2,...doc}=data.doc;list.unshift({...data,doc});localStorage.setItem(RECENT_KEY,JSON.stringify(list.slice(0,20)))}catch(e){}renderRecent()}
function renderRecent(){const host=$('recentJobs');if(!host)return;let list=[];try{list=JSON.parse(localStorage.getItem(RECENT_KEY)||'[]')}catch(e){}
  host.innerHTML=list.length?list.map((j,i)=>`<div class="opening-row"><span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${esc(j.name)}">${esc(j.name)}<br><span class="note">${esc(new Date(j.savedAt).toLocaleString())}</span></span><button type="button" data-recent="${i}">Open</button><button type="button" data-recentdel="${i}" title="Remove from list">×</button></div>`).join(''):'<p class="note">Jobs you save appear here for quick re-opening in this browser.</p>';
  host.querySelectorAll('[data-recent]').forEach(b=>b.onclick=()=>{if(!confirmLose())return;loadJob(list[+b.dataset.recent],null)});
  host.querySelectorAll('[data-recentdel]').forEach(b=>b.onclick=()=>{list.splice(+b.dataset.recentdel,1);try{localStorage.setItem(RECENT_KEY,JSON.stringify(list))}catch(e){}renderRecent()});
}
const confirmLose=()=>!JOB.dirty||confirm('This job has unsaved changes. Continue without saving?');
async function saveJob(saveAs=false){
  const data=jobData(true),text=JSON.stringify(data,null,1);
  try{
    if(window.showSaveFilePicker){
      if(!JOB.handle||saveAs)JOB.handle=await window.showSaveFilePicker({suggestedName:data.name+JOB_EXT,types:[{description:'Cold rolled shed job',accept:{'application/json':[JOB_EXT,'.json']}}]});
      const w=await JOB.handle.createWritable();await w.write(text);await w.close();JOB.name=JOB.handle.name.replace(/\.(crjob|json)$/i,'');
    }else{dl(data.name+JOB_EXT,text,'application/json');JOB.name=data.name}
  }catch(e){if(e&&e.name==='AbortError')return;dl(data.name+JOB_EXT,text,'application/json');JOB.name=data.name}
  JOB.dirty=false;rememberRecent(data);showJob();
}
function loadJob(data,handle){
  if(!data||data.app!=='cold-rolled-shed'||!data.settings||!Array.isArray(data.settings.bays)){alert('That file is not a cold rolled shed job.');return}
  JOB.applying=true;
  STATE.raw=fromModel(data.settings);STATE.source='job file';
  STATE.doc={...DOC_DEFAULTS(),...(data.doc||{})};saveDoc();
  const d=data.drawing||{};if(d.size)$('size').value=d.size;if(d.zoom)$('zoom').value=d.zoom;$('beyond').checked=!!d.beyond;STATE.scales={...(d.scales||{})};
  $('project').value=STATE.doc.project||'';buildTypList();
  buildDocForm();buildDocForm('cutform',CUTF);buildDocForm('siteform',SITEF);buildDocForm('desform',DESF);buildDocForm('desmem',DESM);buildDocForm('quoteform',QUOTEF);
  render();if(d.secGrid&&[...$('secGrid').options].some(o=>o.value===String(d.secGrid))){$('secGrid').value=String(d.secGrid);render()}
  sendSettingsToModel();
  JOB.handle=handle||null;JOB.name=data.name||jobName();JOB.dirty=false;JOB.applying=false;JOB.quietUntil=Date.now()+4000;showJob();   // the 3D model echoes the settings back
}
async function openJob(){
  if(!confirmLose())return;
  try{
    if(window.showOpenFilePicker){const [h]=await window.showOpenFilePicker({types:[{description:'Cold rolled shed job',accept:{'application/json':[JOB_EXT,'.json']}}]});
      const f=await h.getFile();return loadJob(JSON.parse(await f.text()),h)}
  }catch(e){if(e&&e.name==='AbortError')return}
  $('jobFile').click();
}
function newJob(){openWizard()}   // the new-job pop-ups (job & site, geometry, walls, cladding)
function initJobs(){
  $('jobNew').onclick=newJob;$('jobOpen').onclick=openJob;$('jobSave').onclick=()=>saveJob(false);$('jobSaveAs').onclick=()=>saveJob(true);
  $('jobFile').onchange=e=>{const f=e.target.files[0];if(!f)return;f.text().then(t=>{try{loadJob(JSON.parse(t),null)}catch(err){alert('Could not read that job file: '+err.message)}});e.target.value=''};
  window.addEventListener('beforeunload',e=>{if(JOB.dirty){e.preventDefault();e.returnValue=''}});
  document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();saveJob(e.shiftKey)}});
  JOB.quietUntil=Date.now()+4000;renderRecent();showJob();
}
function fillForm(){buildForm()}
function currentOpts(){return{doc:STATE.doc,size:$('size').value,grid:+$('secGrid').value||2,beyond:$('beyond').checked,scales:STATE.scales}}
function refreshGridSelect(S){
  const n=S.bays.length+1,sel=$('secGrid'),keep=sel.value;
  sel.innerHTML=Array.from({length:Math.max(0,n-2)},(_,i)=>`<option value="${i+2}">GL-${i+2}</option>`).join('')||'<option value="2">GL-2</option>';
  if(keep&&[...sel.options].some(o=>o.value===keep))sel.value=keep;
}
function render(){
  try{
    const S=normalise(STATE.raw);
    refreshGridSelect(S);
    const out=generate(S,currentOpts());STATE.out=out;
    STATE.raw=stripPriv({...STATE.raw,...S});fillForm();
    const sizes=[...new Set(out.sheets.map(s=>s.sizeKey))].join(', ');
    const scales=[...new Set(out.sheets.filter(s=>s.scale).map(s=>s.scale))].map(s=>`1:${s}`).join(', ');
    $('summary').innerHTML=out.sheets.length?`<b>${out.sheets.length} sheets</b> · ${esc(sizes)} landscape · ${esc(scales)}`:'';
    renderDesign(out);renderParts(out);showAuto();renderQuote();
    $('warn').innerHTML=out.warnings.map(w=>`<div class="warnitem">${esc(w)}</div>`).join('');
    $('dlall').disabled=!out.svgs?.length;$('prall').disabled=!out.svgs?.length;
    $('dxfAll').disabled=!out.dxfs?.length;
    const host=$('sheets');host.innerHTML='';
    out.svgs?.forEach((svg,i)=>{
      const card=document.createElement('section');card.className='sheet';
      const sheet=out.sheets[i],names=sheet.name;
      const selected=STATE.scales[sheet.scaleId]||'auto',scaleSel=sheet.scale&&!sheet.detail?`<select aria-label="Scale for ${esc(names)}" data-scale="${esc(sheet.scaleId)}"><option value="auto" ${selected==='auto'?'selected':''}>Auto</option><option value="1:50" ${selected==='1:50'?'selected':''}>1:50</option><option value="1:100" ${selected==='1:100'?'selected':''}>1:100</option></select>`:'';
      card.innerHTML=`<header><b>${esc(sheet.dwg)}</b><span>${esc(names)} · ${sheet.scale?'1:'+sheet.scale:sheet.scaleId==='3d'?'not to scale':sheet.scaleId==='title'?'title page':'schedules'} · ${sheet.sizeKey}</span>${scaleSel}<div><button data-dl="${i}">Download SVG</button>${out.dxfs[i]?`<button data-dxf="${i}">Download DXF</button>`:''}<button data-pr="${i}">Print / PDF</button></div></header><div class="svgwrap" data-i="${i}" title="Click to view full screen">${svg.replace(/ width="[\d.]+mm" height="[\d.]+mm"/,'')}</div>`;
      host.appendChild(card)});
    applyZoom();if(!$('dlWorkspace').hidden)dlSummary();
    if(typeof cadAfterRender==='function')cadAfterRender();
  }catch(err){console.error(err);$('warn').innerHTML=`<div class="warnitem">Error: ${esc(err.message)}</div>`}
}
function applyZoom(){
  const z=$('zoom').value,host=$('sheets');
  host.querySelectorAll('svg').forEach((s,i)=>{if(z==='fit'){s.style.width='100%'}else{s.style.width=(STATE.out.sheets[i].W*3.7795*(+z/100))+'px'}s.style.height='auto'});
}
function dl(name,content,mime){const a=document.createElement('a'),u=URL.createObjectURL(new Blob([content],{type:mime}));a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1500)}
function printHTML(indices){
  const pages=indices.map(i=>STATE.out.svgs[i].replace('<svg ','<svg class="print-page page-'+i+'" ')).join('');
  const rules=indices.map(i=>{const s=STATE.out.sheets[i],cls=`page-${i}`;return`@page ${cls}{size:${s.W}mm ${s.H}mm;margin:0}.${cls}{page:${cls};display:block;width:${s.W}mm;height:${s.H}mm;page-break-after:always}`}).join('');
  return`<!doctype html><html><head><meta charset="utf-8"><title>Cold rolled shed drawings</title><style>html,body{margin:0;padding:0}${rules}</style></head><body>${pages}</body></html>`;
}
function doPrint(indices){
  const w=window.open('','_blank');
  if(!w){alert('Pop-up blocked. Use "Download SVG" instead, then print the SVG at 100% scale.');return}
  w.document.open();w.document.write(printHTML(indices));w.document.close();setTimeout(()=>{w.focus();w.print()},400);
}
