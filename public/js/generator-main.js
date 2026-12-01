// Section records: [designation, flange width m, depth m, kg/m or null, profile, thickness m, lip m].
// Metalcraft MC geometries: December 2025 section drawings; masses from the Metalcraft Structural Guide (April 2020) p178.
const SEC={
 ub:[["150UB18",.075,.155,18,"ub"],["200UB22",.133,.202,22.3,"ub"],["250UB31",.146,.252,31.4,"ub"],["310UB40",.165,.304,40.4,"ub"]],
 c:[
  ["MC 100/10",.05,.1,1.7,"mc",.00095,.014],["MC 100/12",.05,.1,2.03,"mc",.00115,.014],
  ["MC 100/16",.05,.1,2.68,"mc",.00155,.014],["MC 100/19",.05,.1,3.08,"mc",.00185,.014],
  ["MC 150/12",.065,.15,2.7,"mc",.00115,.016],["MC 150/15",.065,.15,3.39,"mc",.00145,.016],
  ["MC 150/19",.065,.15,4.3,"mc",.00185,.016],["MC 150/24",.065,.15,5.52,"mc",.0024,.016],
  ["MC 200/15",.075,.2,4.35,"mc",.00145,.023],["MC 200/19",.075,.2,5.52,"mc",.00185,.023],
  ["MC 200/24",.075,.2,7.11,"mc",.0024,.023],
  ["MC 250/15",.085,.25,5.1,"mc",.00145,.021],["MC 250/19",.085,.25,6.48,"mc",.00185,.021],
  ["MC 250/24",.085,.25,8.35,"mc",.0024,.021],
  ["MC 300/24 (90)",.09,.3,9.48,"mc",.0024,.021],["MC 300/30 (90)",.09,.3,11.78,"mc",.00295,.021],
  ["MC 300/24 (100)",.1,.3,9.86,"mc",.0024,.021],["MC 300/30 (100)",.1,.3,12.25,"mc",.00295,.021],
  ["MC 350/24",.1,.35,10.92,"mc",.0024,.02525],["MC 350/30",.1,.35,13.42,"mc",.00295,.02666],
  ["MC 400/24",.1,.4,12.05,"mc",.0024,.03],["MC 400/30",.1,.4,14.99,"mc",.00295,.03]
 ]
};
// MS Top Hats: section envelope from supplied MS TOPHATS geometry drawing.
// Widths/crowns in mm: MS60 108/32, MS100 163/43,
// MS120 170/43, MS150 183/43. Depths 60/100/120/150.
// The un-dimensioned side joggles/crown ribs remain schematic.
const HST=[
 ["MS 60 x 0.75",.108,.06,1.18,"hat",.00075,0,.032,.065],
 ["MS 60 x 0.95",.108,.06,1.50,"hat",.00095,0,.032,.065],
 ["MS 100 x 0.75",.163,.1,1.93,"hat",.00075,0,.043,.091],
 ["MS 100 x 0.95",.163,.1,2.45,"hat",.00095,0,.043,.091],
 ["MS 120 x 0.75",.170,.12,2.17,"hat",.00075,0,.043,.098],
 ["MS 120 x 0.95",.170,.12,2.75,"hat",.00095,0,.043,.098],
 ["MS 150 x 0.95",.183,.15,3.21,"hat",.00095,0,.043,.110],
 ["MS 150 x 1.15",.183,.15,3.88,"hat",.00115,0,.043,.110],
 ["MS 150 x 1.55",.183,.15,5.23,"hat",.00155,0,.043,.110]
];
const HST_LIPPED=[
 ["HST 100/12",.051,.102,2.03,"lipped",.00115,.015],
 ["HST 100/15",.051,.102,2.54,"lipped",.00145,.015],
 ["HST 100/19",.051,.102,3.23,"lipped",.00185,.015],
 ["HST 150/12",.065,.152,3.03,"lipped",.00115,.024],
 ["HST 150/15",.065,.152,3.79,"lipped",.00145,.024],
 ["HST 150/18",.065,.152,4.56,"lipped",.00175,.024],
 ["HST 200/12",.075,.203,3.8,"lipped",.00115,.025],
 ["HST 200/15",.075,.203,4.76,"lipped",.00145,.025],
 ["HST 200/18",.075,.203,5.72,"lipped",.00175,.025],
 ["HST 250/13",.085,.25,5.01,"lipped",.00125,.033],
 ["HST 250/15",.085,.25,5.79,"lipped",.00145,.033],
 ["HST 250/18",.085,.25,6.96,"lipped",.00175,.033],
 ["HST 300/15",.1,.3,6.72,"lipped",.00145,.038],
 ["HST 300/18",.1,.3,8.08,"lipped",.00175,.038],
 ["HST 300/24",.1,.3,11.01,"lipped",.0024,.038],
 ["HST 300/30",.1,.3,13.71,"lipped",.003,.038],
 ["HST 350/18",.1,.35,8.96,"lipped",.00175,.043],
 ["HST 350/24",.1,.35,12.08,"lipped",.0024,.043],
 ["HST 350/30",.1,.35,15.05,"lipped",.003,.043],
 ["HST 400/20",.1,.4,10.78,"lipped",.00195,.048],
 ["HST 400/24",.1,.4,13.23,"lipped",.0024,.048],
 ["HST 400/30",.1,.4,16.48,"lipped",.003,.048]
];
const GROUPS=[["col","Columns","#3b82f6"],["raf","Rafters","#f59e0b"],["post","End posts","#22d3ee"],["girt","Girts","#22c55e"],["pur","Purlins","#c084fc"],["eave","Eaves C","#b7791f"],["conn","Connections","#475569"],["fly","Fly braces","#ea580c"],["brace","Bracing","#ef4444"],["foot","Footings","#9ca3af"],["clad","Cladding","#bac5c9"]];
const S={colTops:null,postIndex:1,roofCladding:"none",wallCladding:"none",bargeFlashing:true,gutters:true,overhang:0,roofColor:"#cfd5d8",wallColor:"#e4e6e4",trimColor:"#3a4146",wallBayMode:{},edgeBeam:{enabled:true,width:300,depth:300},leanto:{enabled:false,side:"right",width:4,pitch:5,col:4,raf:4,pur:2,open:true,startBay:0,endBay:-1},flyBraces:true,flyCol:2,flyRaf:2,system:"cold",type:"gable",W:10,H:4,pitch:11,bays:[5,5,5,5],gsp:1.0,psp:1.0,col:11,raf:11,gir:3,pur:7,endposts:true,gableflush:false,brace:true,braceBays:{},doors:[],windows:[],rollers:[],foundation:{show:true,showSlab:true,slab:100,offset:0,pad:1000,depth:1000,shape:"square"},grids:true,dims:true,galv:true,frames:[],focusFrame:null,eaves:true,eaveIndex:1,connections:true,overallLock:false,overallTargetW:null,overallTargetL:null,vis:{}};
GROUPS.forEach(g=>S.vis[g[0]]=true);
const $=id=>document.getElementById(id);
const css=v=>getComputedStyle(document.documentElement).getPropertyValue(v).trim();

// ---- UI ----
function slider(parent,k,t,mn,mx,st){
  const d=document.createElement("div");
  d.innerHTML=`<label>${t}<span class="mono" id="v-${k}"></span></label><input type="range" id="r-${k}" min="${mn}" max="${mx}" step="${st}" value="${S[k]}">`;
  $(parent).appendChild(d);
  d.querySelector("input").oninput=e=>{S[k]=+e.target.value;if(k==="W"&&S.overallLock)S.overallTargetW=Math.round(overallDims().width);build()};
}
slider("geo","W","Span (m)",4,30,.5);slider("geo","H","Eave height (m)",2.4,8,.1);slider("geo","pitch","Roof pitch (°)",3,30,1);
slider("mem","gsp","Girt spacing (max, m)",.7,2,.1);slider("mem","psp","Purlin spacing (max, m)",.7,2,.1);
const memberSelects={col:$("s-col"),raf:$("s-raf"),gir:$("s-gir"),pur:$("s-pur")};
function memberSections(){return S.system==="cold"
  ?{col:SEC.c,raf:SEC.c,gir:HST,pur:HST}
  :{col:SEC.ub,raf:SEC.ub,gir:HST_LIPPED,pur:HST_LIPPED};
}
// Overall footprint: width uses external column depth; end-wall length
// uses the column flange width, matching the original girt contact set-out.
// End frames may be a back-to-back pair; an end-wall mullion flange wider than the column also sets the end face.
function endHalfM(i,c){const ss=memberSections(),p=ss.col[Math.min(S.postIndex??1,ss.col.length-1)],n=S.bays.length+1;
 const f=(S.frames&&S.frames[i])||((i>0&&i<n-1)?"double":"single");
 const h=(S.system==="cold"&&f==="double"&&c[4]==="mc")?c[1]+(c[5]||0)/2:c[1]/2;
 return S.endposts&&S.W>6?Math.max(h,p[1]/2):h;}
function footprintOffsets(){
 const ss=memberSections(),c=ss.col[S.col],g=ss.gir[S.gir];
 return {width:c[2]+2*g[2],length:endHalfM(0,c)+endHalfM(S.bays.length,c)+(S.gableflush?0:2*g[2])};
}
function overallDims(){
 const o=footprintOffsets();
 return {width:(S.W+o.width)*1000,length:(S.bays.reduce((a,b)=>a+b,0)+o.length)*1000};
}
function enforceOverall(){
 if(!S.overallLock)return;
 const o=footprintOffsets();
 const targetW=S.overallTargetW/1000-o.width;
 const targetL=S.overallTargetL/1000-o.length;
 if(!(targetW>=4&&targetW<=30&&targetL>=S.bays.length*2)){
  $("overall-explain").textContent="Requested external dimensions cannot fit the current framing/bays. Previous dimensions retained.";
  return;
 }
 S.W=targetW;
 const current=S.bays.reduce((a,b)=>a+b,0);
 S.bays=S.bays.map(b=>b*targetL/current);
}
function syncOverallUI(){
 const d=overallDims();
 $("overall-width").value=Math.round(S.overallLock?S.overallTargetW:d.width);
 $("overall-length").value=Math.round(S.overallLock?S.overallTargetL:d.length);
 $("overall-lock").checked=S.overallLock;
 $("overall-readout").textContent=`External footprint: ${Math.round(d.width)} × ${Math.round(d.length)} mm · ${(d.width*d.length/1e6).toFixed(1)} m²`;
 if(!S.overallLock)$("overall-explain").textContent="Calculated from portal centrelines, column section and Top Hat girt depth. Enable lock to drive the frame and bay dimensions from the external footprint.";
 else $("overall-explain").textContent="External footprint drives portal span and proportional bay lengths. Member changes retain the target external dimensions.";
}
function initOverallUI(){
 $("overall-lock").onchange=e=>{
  S.overallLock=e.target.checked;
  if(S.overallLock){const d=overallDims();S.overallTargetW=Math.round(d.width);S.overallTargetL=Math.round(d.length)}
  build();
 };
 for(const [id,key] of [["overall-width","overallTargetW"],["overall-length","overallTargetL"]]){
  $(id).onchange=e=>{
   const v=Number(e.target.value);
   if(!Number.isFinite(v)||v<=0){syncOverallUI();return}
   if(!S.overallLock){const d=overallDims();S.overallLock=true;S.overallTargetW=Math.round(d.width);S.overallTargetL=Math.round(d.length)}
   S[key]=v;build();bayRows();
  };
 }
}
function populateMemberSelects(){
  $("frames-wrap").style.display=S.system==="cold"?"block":"none";
  const sections=memberSections();
  Object.entries(memberSelects).forEach(([k,s])=>{
    s.innerHTML="";
    sections[k].forEach((x,i)=>s.add(new Option(`${x[0]}  ·  ${x[3]==null?"mass unverified":x[3]+" kg/m"}`,i)));
    S[k]=Math.max(0,Math.min(S[k],sections[k].length-1));s.value=S[k];
    s.onchange=e=>{S[k]=+e.target.value;build()};
  });
}
populateMemberSelects();
SEC.c.filter(x=>x[2]<=.15).forEach((x,i)=>$("s-eaves").add(new Option(x[0],i)));
$("s-eaves").value=S.eaveIndex;
$("s-eaves").onchange=e=>{S.eaveIndex=+e.target.value;build()};
[["eaves"]].forEach(([k])=>{const el=$("o-"+k);el.checked=S[k];el.onchange=()=>{S[k]=el.checked;build()}});
document.querySelectorAll("#type button").forEach(b=>b.onclick=()=>{S.type=b.dataset.v;braceBayRows();build()});
[["endposts"],["brace"],["dims"],["galv"]].forEach(([k])=>{const c=$("o-"+k);c.checked=S[k];c.onchange=()=>{S[k]=c.checked;build()}});
$("o-gableflush").checked=S.gableflush;$("o-gableflush").onchange=()=>{S.gableflush=$("o-gableflush").checked;build()};
function braceBayRows(){
  const host=$("brace-bays");host.innerHTML="";
  const sides=[["left","Left wall"],["right","Right wall"],["roofL","Left roof"],["roofR","Right roof"]];
  const header=document.createElement("div");
  header.style.cssText="display:grid;grid-template-columns:40px repeat(4,1fr);gap:3px;font-size:10px;margin-top:8px";
  header.innerHTML="<b>Bay</b>"+sides.map(s=>"<b>"+s[1]+"</b>").join("");
  host.appendChild(header);
  S.bays.forEach((_,i)=>{
    const row=document.createElement("div");row.style.cssText="display:grid;grid-template-columns:40px repeat(4,1fr);gap:3px;align-items:center;margin:5px 0";
    const label=document.createElement("span");label.textContent="B"+(i+1);row.appendChild(label);
    sides.forEach(([key])=>{
      const input=document.createElement("input");input.type="checkbox";
      input.style.cssText="width:16px;height:16px;justify-self:center";
      input.checked=S.braceBays[key+"-"+i]??(i===0||i===S.bays.length-1);
      input.disabled=key==="roofR"&&S.type!=="gable";
      input.onchange=()=>{S.braceBays[key+"-"+i]=input.checked;build()};
      row.appendChild(input);
    });
    host.appendChild(row);
  });
}
const openingDefaults={door:()=>({enabled:true,wall:"left",bay:0,height:2040,width:820,offset:0}),window:()=>({enabled:true,wall:"left",bay:0,height:1200,width:1200,sill:900,offset:0}),roller:()=>({enabled:true,wall:"front",bay:0,height:3000,width:3000,offset:0})};
function renderOpenings(){
 for(const kind of ["door","window","roller"]){
  const arr=kind==="roller"?S.rollers:S[kind+"s"],host=$(kind==="roller"?"rollers-list":kind+"s-list");host.innerHTML="";
  arr.forEach((o,i)=>{
   o.bay=Math.max(0,Math.min(S.bays.length-1,o.bay));
   const div=document.createElement("div");div.style.cssText="border:1px solid var(--line);padding:9px;margin:8px 0";
   div.innerHTML=`<div style="display:flex;justify-content:space-between;align-items:center"><b>${kind==="door"?"PA door":kind==="roller"?"Roller door":"Window"} ${i+1}</b><button class="btn" data-remove="1">Remove</button></div>
    <label>Enabled</label><input type="checkbox" data-key="enabled" ${o.enabled?"checked":""}>
    <label>Wall</label><select data-key="wall"><option value="left">Left wall</option><option value="right">Right wall</option><option value="front">Front gable</option><option value="rear">Rear gable</option></select>
    <label>Bay (side walls)</label><select data-key="bay">${S.bays.map((_,j)=>`<option value="${j}">Bay ${j+1}</option>`).join("")}</select>
    <label>Clear height (mm)</label><input type="number" data-key="height" min="300" step="10" value="${o.height}">
    <label>Clear width (mm)</label><input type="number" data-key="width" min="300" step="10" value="${o.width}">
    ${kind==="window"?`<label>Sill above floor (mm)</label><input type="number" data-key="sill" min="0" step="10" value="${o.sill}">`:""}
    <label>Offset from wall/bay centre (mm)</label><input type="number" data-key="offset" step="50" value="${o.offset}">
    <p class="note" data-status="1"></p>`;
   div.querySelector('[data-key="wall"]').value=o.wall;
   div.querySelector('[data-key="bay"]').value=o.bay;
   div.querySelector('[data-key="bay"]').disabled=o.wall==="front"||o.wall==="rear";
   div.querySelector('[data-remove]').onclick=()=>{arr.splice(i,1);renderOpenings();build()};
   div.querySelectorAll('[data-key]').forEach(el=>el.onchange=()=>{
    const key=el.dataset.key;o[key]=el.type==="checkbox"?el.checked:(key==="wall"?el.value:Number(el.value));
    if(key==="wall")renderOpenings();build();
   });
   host.appendChild(div);
  });
 }
}
function initOpeningControls(){
 $("add-door").onclick=()=>{S.doors.push(openingDefaults.door());renderOpenings();build()};
 $("add-roller").onclick=()=>{S.rollers.push(openingDefaults.roller());renderOpenings();build()};
 $("add-window").onclick=()=>{S.windows.push(openingDefaults.window());renderOpenings();build()};
 $("o-grids").checked=S.grids;$("o-grids").onchange=e=>{S.grids=e.target.checked;build()};
 const f=S.foundation;
 [["f-show","show"],["f-slab-show","showSlab"],["f-slab","slab"],["f-pad","pad"],["f-depth","depth"],["f-shape","shape"]].forEach(([id,key])=>{
  const el=$(id);el[el.type==="checkbox"?"checked":"value"]=f[key];
  el.onchange=()=>{f[key]=el.type==="checkbox"?el.checked:el.tagName==="SELECT"?el.value:Number(el.value);build()};
 });
 renderOpenings();
}
function refreshOpeningBayOptions(){renderOpenings()}
function bayRows(){
  $("bays").innerHTML="";
  S.bays.forEach((v,i)=>{
    const r=document.createElement("div");r.className="bay";
    r.innerHTML=`<span class="mono">B${i+1}</span><input type="number" min="2" max="9" step="0.1" value="${v}"><button title="Remove bay">×</button>`;
    r.querySelector("input").oninput=e=>{const n=+e.target.value;if(n>=2&&n<=9){S.bays[i]=n;if(S.overallLock)S.overallTargetL=Math.round(overallDims().length);frameRows();build()}};
    r.querySelector("button").onclick=()=>{if(S.bays.length>1){syncFrames();S.frames.splice(i<S.bays.length-1?i+1:i,1);S.bays.splice(i,1);if(S.overallLock)S.overallTargetL=Math.round(overallDims().length);bayRows();build()}};
    $("bays").appendChild(r);
  });
  frameRows();
  braceBayRows();
  refreshOpeningBayOptions();
}
// Per-portal framing: S.frames[i] is "single" (one C) or "double" (two C sections back to back).
function syncFrames(){
  const n=S.bays.length+1,def=i=>(i>0&&i<n-1)?"double":"single";
  S.frames=Array.from({length:n},(_,i)=>(S.frames&&S.frames[i])||def(i));
}
function frameRows(){
  syncFrames();
  const n=S.frames.length,wrap=$("frame-rows");wrap.innerHTML="";
  let y=0;
  for(let i=0;i<n;i++){
    if(i>0)y+=S.bays[i-1];
    const r=document.createElement("div");r.className="frow";
    r.innerHTML=`<span class="mono">F${i+1}</span><span class="mono" style="color:var(--muted)">${y.toFixed(1)} m${i===0?" · front":i===n-1?" · rear":""}</span><div class="seg"><button data-v="single">Single</button><button data-v="double">Pair</button></div>`;
    r.querySelectorAll("button").forEach(b=>{
      b.classList.toggle("on",S.frames[i]===b.dataset.v);
      b.onclick=()=>{S.frames[i]=b.dataset.v;frameRows();build()};
    });
    wrap.appendChild(r);
  }
  const pick=$("frame-pick");pick.innerHTML="";
  for(let i=0;i<n;i++)pick.add(new Option("F"+(i+1),i));
  pick.value=Math.min(S.focusFrame!=null?S.focusFrame:(n>2?1:0),n-1);
}
$("frame-pick").onchange=e=>{S.focusFrame=+e.target.value;build()};
document.querySelectorAll("#frames-wrap [data-fp]").forEach(b=>b.onclick=()=>{
  const n=S.bays.length+1,m=b.dataset.fp;
  S.frames=Array.from({length:n},(_,i)=>m==="single"?"single":m==="double"?"double":((i>0&&i<n-1)?"double":"single"));
  frameRows();build();
});
$("addBay").onclick=()=>{if(S.bays.length<14){syncFrames();S.frames.splice(S.frames.length-1,0,"double");S.bays.push(S.bays[S.bays.length-1]);if(S.overallLock)S.overallTargetL=Math.round(overallDims().length);bayRows();build()}};
$("even").onclick=()=>{const a=S.bays.reduce((x,y)=>x+y,0)/S.bays.length;S.bays=S.bays.map(()=>Math.round(a*10)/10);bayRows();build()};
const chips={};
GROUPS.forEach(([k,n,c])=>{
  const b=document.createElement("button");b.className="chip";b.style.setProperty("--cc",c);b.innerHTML=`<i style="background:${c}"></i>${n} <b class="mono"></b>`;
  b.onclick=()=>{S.vis[k]=!S.vis[k];b.classList.toggle("off",!S.vis[k]);if(G[k])G[k].visible=S.vis[k]};
  $("chips").appendChild(b);chips[k]=b;
});

// ---- Three.js ----
const stage=$("stage");
const renderer=new THREE.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
stage.appendChild(renderer.domElement);
const scene=new THREE.Scene();
renderer.localClippingEnabled=true;
const perspCam=new THREE.PerspectiveCamera(38,1,.1,300);
const orthoCam=new THREE.OrthographicCamera(-12,12,12,-12,-200,400);
let camera=perspCam,isOrtho=false,xrayMode=false;
const clipPlanes=[new THREE.Plane(new THREE.Vector3(-1,0,0),1e4),new THREE.Plane(new THREE.Vector3(0,-1,0),1e4),new THREE.Plane(new THREE.Vector3(0,0,-1),1e4)];
renderer.clippingPlanes=clipPlanes;
scene.add(new THREE.HemisphereLight(0xffffff,0x6a7078,.85));
const sun=new THREE.DirectionalLight(0xffffff,.9);sun.position.set(10,20,12);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0005;scene.add(sun);scene.add(sun.target);
// Neutral studio environment instead of grass and a sky gradient.
// No opaque ground plane: the slab and below-datum F1 footings must
// remain visible from every orbit angle, including views from below.
scene.background=new THREE.Color(0xcbd0d0);   // same neutral studio grey as the timber pole designer
scene.fog=new THREE.Fog(0xcbd0d0,100,300);
const root=new THREE.Group();scene.add(root);
const MAT={};GROUPS.forEach(([k,,c])=>MAT[k]=new THREE.MeshStandardMaterial({color:c,roughness:.55,metalness:.35}));
let G={};const LAST={members:[],solids:[],openings:[]};
const GEO={};
// Cross-sections use the supplied overall depth, flange width, nominal sheet thickness and lip.
// All model coordinates are metres; section dimensions are sourced in mm and converted to metres.
// IMPORTANT: bend radii and manufacturing tolerances are not yet certified; no fabrication claim.
/* ---- True section profiles (same code as ColdRolledShedDrawings.html) ----
   Metalcraft MC Section Geometry (Dec 2025): R4 inside bends (MC 100-300), R5 (MC 350-400).
   MS Top Hats Section Geometry: 45 deg foot lips, 5 x 3 web step, crown ribs, R3 bends.
   Steel & Tube HST Design Guide (Jan 2026) p22: profiles I / II / III (lip return, web stiffeners); HST bend radius assumed 1.5 x BMT.
   Outlines are in mm, centreline paths with filleted bends thickened to the BMT. */
const HAT_GEO={60:{W:108,C:32,B:65,lip:0,step:0,ribs:0},100:{W:163,C:43,B:91,lip:10,step:42,ribs:3},120:{W:170,C:43,B:98,lip:10,step:65,ribs:3},150:{W:183,C:43,B:110,lip:10,step:100,ribs:3}};
const HST_GEO={102:{q:0},152:{q:10,b1:8,d1:59,d3:7,n:1},203:{q:12,b1:8,d1:59,d2:10,d3:10,n:2},250:{q:12,b1:10,d1:59,d2:14,d3:25,n:2},
  300:{q:12,b1:10,d1:59,d2:64,d3:25,n:2},350:{q:12,b1:10,d1:70,d2:92,d3:25,n:2},400:{q:12,b1:10,d1:75,d2:132,d3:25,n:2}};
/* round every interior corner of an open polyline with radius R (clamped to the available straight lengths) */
function filletPath(P,R){
  const out=[P[0]],n=P.length;
  for(let i=1;i<n-1;i++){
    const a=P[i-1],b=P[i],c=P[i+1],l1=Math.hypot(b[0]-a[0],b[1]-a[1]),l2=Math.hypot(c[0]-b[0],c[1]-b[1]);
    if(l1<1e-9||l2<1e-9){out.push(b);continue}
    const u=[(b[0]-a[0])/l1,(b[1]-a[1])/l1],v=[(c[0]-b[0])/l2,(c[1]-b[1])/l2],cr=u[0]*v[1]-u[1]*v[0];
    const th=Math.acos(Math.max(-1,Math.min(1,u[0]*v[0]+u[1]*v[1])));
    if(th<1e-3||R<=0){out.push(b);continue}
    const tl=Math.min(R*Math.tan(th/2),l1*(i===1?1:.5),l2*(i===n-2?1:.5)),r=tl/Math.tan(th/2),s=cr>0?1:-1;
    const p1=[b[0]-u[0]*tl,b[1]-u[1]*tl],ctr=[p1[0]-u[1]*s*r,p1[1]+u[0]*s*r],a0=Math.atan2(p1[1]-ctr[1],p1[0]-ctr[0]),k=Math.max(2,Math.ceil(th/(Math.PI/16)));
    for(let j=0;j<=k;j++){const an=a0+s*th*j/k;out.push([ctr[0]+r*Math.cos(an),ctr[1]+r*Math.sin(an)])}
  }
  out.push(P[n-1]);
  return out.filter((p,i)=>!i||Math.hypot(p[0]-out[i-1][0],p[1]-out[i-1][1])>1e-6);
}
/* thicken an open centreline path to a closed outline of thickness t (mitred joins) */
function thicken(C,t){
  const h=t/2,L=[],R=[],n=C.length,seg=i=>{const a=C[i],b=C[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[(b[0]-a[0])/l,(b[1]-a[1])/l]};
  for(let i=0;i<n;i++){
    let d,k=1;
    if(i===0)d=seg(0);else if(i===n-1)d=seg(n-2);
    else{const s1=seg(i-1),s2=seg(i);d=[s1[0]+s2[0],s1[1]+s2[1]];const l=Math.hypot(d[0],d[1]);if(l<1e-9)d=s1;else{d=[d[0]/l,d[1]/l];k=1/Math.max(.35,d[0]*s1[0]+d[1]*s1[1])}}
    const nn=[-d[1],d[0]];L.push([C[i][0]+nn[0]*h*k,C[i][1]+nn[1]*h*k]);R.push([C[i][0]-nn[0]*h*k,C[i][1]-nn[1]*h*k]);
  }
  return L.concat(R.reverse());
}
/* lipped C centreline: web at X = t/2, opening towards +X, top lip end → top flange → web (stiffeners) → bottom flange → bottom lip end */
function cPath(c){
  const {w,d,t,lip}=c,h=d/2,x0=t/2,xw=w-t/2,yt=h-t/2,G=c.prof==='lipped'?(HST_GEO[Math.round(d)]||{q:0}):{q:0},P=[];
  if(lip>0){if(G.q>0)P.push([w-G.q,h-lip+t/2],[xw,h-lip+t/2]);else P.push([xw,h-lip])}
  P.push([xw,yt],[x0,yt]);
  if(G.n){const S=G.n===1?d-2*G.d1:(d-2*G.d1-G.d2)/2,sl=(S-G.d3)/2,starts=G.n===1?[h-G.d1]:[h-G.d1,h-G.d1-S-G.d2];
    for(const y0 of starts)P.push([x0,y0],[x0+G.b1,y0-sl],[x0+G.b1,y0-sl-G.d3],[x0,y0-S])}
  P.push([x0,-yt],[xw,-yt]);
  if(lip>0){if(G.q>0)P.push([xw,-h+lip-t/2],[w-G.q,-h+lip-t/2]);else P.push([xw,-h+lip])}
  return P;
}
/* MS Top Hat centreline: feet at Y = -h (bearing face), crown at +h, centred on X = 0 */
function hatPath(c){
  const {d,t}=c,h=d/2,G=HAT_GEO[Math.round(d)]||{W:c.w,C:c.crown,B:c.leg,lip:0,step:0,ribs:0},yb=-h+t/2,yt=h-t/2,Hc=yt-yb,left=[];
  if(G.lip)left.push([-G.W/2+t/2,yb+G.lip],[-G.W/2+G.lip+t/2,yb]);else left.push([-G.W/2,yb]);
  left.push([-G.B/2,yb]);
  if(G.step){const k=(G.B/2-G.C/2-5)/(Hc-3),x1=-G.B/2+k*G.step;left.push([x1,yb+G.step],[x1+5,yb+G.step+3])}
  left.push([-G.C/2,yt]);
  const crown=[];for(let i=0;i<G.ribs;i++){const xr=-G.C/4+i*G.C/4;crown.push([xr-3,yt],[xr,yt-2],[xr+3,yt])}
  return[...left,...crown,...left.slice().reverse().map(([x,y])=>[-x,y])];
}
const PROFILE_CACHE={};
function profileOutlineM(s){
  const key=s[0];if(PROFILE_CACHE[key])return PROFILE_CACHE[key];
  const c={name:s[0],w:s[1]*1000,d:s[2]*1000,prof:s[4],t:(s[5]||Math.min(.008,s[2]*.04))*1000,lip:(s[6]||0)*1000,crown:(s[7]||s[2]*.43)*1000,leg:(s[8]||s[1]*.55)*1000};
  const ri=c.prof==="mc"?(c.d>=350?5:4):c.prof==="lipped"?Math.max(2,1.5*c.t):3;
  const P=thicken(filletPath(c.prof==="hat"?hatPath(c):cPath(c),ri+c.t/2),c.t).map(([x,y])=>[x/1000,y/1000]);
  return PROFILE_CACHE[key]=P;
}
function secGeo(s,len){
  const key=s[0]+"|"+len.toFixed(5);if(GEO[key])return GEO[key];
  const w=s[1],d=s[2],t=s[5]||Math.min(.008,d*.04),lip=s[6]||0;
  const sh=new THREE.Shape(),h=d/2;
  const poly=(pts)=>pts.forEach(([x,y],i)=>i?sh.lineTo(x,y):sh.moveTo(x,y));
  if(s[0]==="rod")return GEO[key]=new THREE.BoxGeometry(w,d,len);
  if(s[4]==="mc"||s[4]==="lipped"||s[4]==="hat"){
    // true manufacturer profile (bends, lips, lip returns, stiffeners, top-hat steps and ribs)
    poly(profileOutlineM(s));
  }else{
    const b=w/2,tw=Math.max(.004,t*1.5);
    poly([[-b,-h],[b,-h],[b,-h+t],[tw/2,-h+t],[tw/2,h-t],
      [b,h-t],[b,h],[-b,h],[-b,h-t],[-tw/2,h-t],[-tw/2,-h+t],[-b,-h+t]]);
  }
  const g=new THREE.ExtrudeGeometry(sh,{depth:len,bevelEnabled:false,steps:1,curveSegments:12});
  g.translate(0,0,-len/2);
  return GEO[key]=g;
}
function applyLook(){GROUPS.forEach(([k,,c])=>{const m=MAT[k];m.color.set(k==="foot"?"#b4b1a8":S.galv?"#c9cfd4":c);m.metalness=S.galv?.3:.35;m.roughness=S.galv?.42:.55})}
let grid=null;

function build(){enforceOverall();syncFrames();
  while(root.children.length){root.remove(root.children[0])}
  const {W,H}=S,t=Math.tan(S.pitch*Math.PI/180);
  const zs=[0];S.bays.forEach(b=>zs.push(zs[zs.length-1]+b));
  const L=zs[zs.length-1];
  const sections=memberSections(),col=sections.col[S.col],raf=sections.raf[S.raf],gir=sections.gir[S.gir],pur=sections.pur[S.pur];
  const P=(x,y,z)=>new THREE.Vector3(x-W/2,y,z-L/2);
  G={};const sched={};LAST.members=[];LAST.solids=[];
  GROUPS.forEach(([k])=>{G[k]=new THREE.Group();G[k].visible=S.vis[k];root.add(G[k]);sched[k]={qty:0,len:0,kg:0,unknown:0}});
  // Build a stable local coordinate frame: section Y is the member depth direction,
  // section X is flange width and section Z runs along the member.
  function memberBasis(a,b,preferredY){
    const z=new THREE.Vector3().subVectors(b,a).normalize();
    const y=preferredY.clone().addScaledVector(z,-preferredY.dot(z)).normalize();
    if(y.lengthSq()<.5)y.set(0,1,0).addScaledVector(z,-z.y).normalize();
    const x=new THREE.Vector3().crossVectors(y,z).normalize();
    y.crossVectors(z,x).normalize();
    const m=new THREE.Matrix4().makeBasis(x,y,z);
    return {x,y,z,q:new THREE.Quaternion().setFromRotationMatrix(m)};
  }
  function mem(k,a,b,s,o={}){
    const len=a.distanceTo(b);
    // girt runs shorter than 1 m are left out (no short stubs at the apex, beside openings or between posts)
    if(k==="girt"&&len<1-1e-9)return;
    const preferredY=o.normal?new THREE.Vector3(...o.normal):new THREE.Vector3(0,1,0);
    const basis=memberBasis(a,b,preferredY);
    const assembly=new THREE.Group();
    assembly.position.copy(a).add(b).multiplyScalar(.5);
    assembly.quaternion.copy(basis.q);
    // Cut each rafter extrusion at the actual vertical inside-column planes.
    // Adjust end-ring vertices along the rafter axis (not the whole mesh),
    // preserving the C-section cross-section and its slope.
    function clippedGeometry(mirror=1,shift=0){
      const geo=(k==="brace"?new THREE.BoxGeometry(.05,.005,len):secGeo(s,len)).clone();
      if((k==="post"&&o.roofUnderside)||(k==="col"&&o.topAt)){
        // Cut only the top end ring to the underside of the sloping rafter.
        // The bottom end remains level at GFL. The profile is not stretched.
        const pos=geo.attributes.position;
        for(let vi=0;vi<pos.count;vi++){
          const zz=pos.getZ(vi);
          if(zz<=0)continue;
          const xx=pos.getX(vi),yy=pos.getY(vi);
          const worldX=assembly.position.x+basis.x.x*(shift+mirror*xx)+basis.y.x*yy+basis.z.x*zz+W/2;
          const roofBottom=(o.roofUnderside||o.topAt)(worldX);
          const targetZ=(roofBottom-assembly.position.y-basis.x.y*(shift+mirror*xx)-basis.y.y*yy)/basis.z.y;
          pos.setZ(vi,targetZ);
        }
        pos.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere();
        return geo;
      }
      if(k!=="raf"||!o.clipPlanes)return geo;
      const pos=geo.attributes.position;
      const axisX=basis.z.x;
      if(Math.abs(axisX)<1e-8)return geo;
      for(let vi=0;vi<pos.count;vi++){
        const xx=pos.getX(vi),yy=pos.getY(vi),zz=pos.getZ(vi);
        const plane=zz<0?o.clipPlanes[0]:o.clipPlanes[1];
        const worldX=assembly.position.x+basis.x.x*(shift+mirror*xx)+basis.y.x*yy+axisX*zz;
        pos.setZ(vi,zz+(plane-worldX)/axisX);
      }
      pos.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere();
      return geo;
    }
    const double=o.double===true&&s[4]==="mc";
    const tag=k==="col"?(double?"C2":"C1"):k==="raf"?(double?"R2":"R1"):k==="girt"?"G1":k==="pur"?"P1":k==="eave"?"EP1":null;
    // A single end-portal rafter is mirrored about its own web so its channel
    // opening faces the same longitudinal direction as the matching column.
    const mirrorSingle=o.mirrorSingle===true && (s[4]==="mc"||s[4]==="lipped");
    if(double){
      // Independent channel solids, their flat web faces opposing at the
      // centre plane. Zero artificial display gap: visible seam is real geometry.
      // Two profile webs occupy x=[-t,0] and [0,t], respectively.
      const t=s[5];
      for(const sign of [-1,1]){
        const mesh=new THREE.Mesh(clippedGeometry(sign,sign*t/2),MAT[k]);
        mesh.scale.x=sign;
        mesh.position.x=sign*t/2;
        mesh.castShadow=true;mesh.material.side=THREE.DoubleSide;
        assembly.add(mesh);
        const edge=new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry,15),
          new THREE.LineBasicMaterial({color:0x303943,transparent:true,opacity:.85}));
        edge.position.copy(mesh.position);edge.scale.copy(mesh.scale);assembly.add(edge);
      }
    }else{
      const shift=(s[4]==="mc"||s[4]==="lipped")?(mirrorSingle?s[1]/2:-s[1]/2):0;
      const mesh=new THREE.Mesh(clippedGeometry(mirrorSingle?-1:1,shift),MAT[k]);
      // Center the *overall width* of a single open C on the member reference line.
      if(s[4]==="mc"||s[4]==="lipped"){
        mesh.scale.x=mirrorSingle?-1:1;
        mesh.position.x=mirrorSingle?s[1]/2:-s[1]/2;
      }
      mesh.castShadow=true;assembly.add(mesh);
      if(s[4]==="mc"||s[4]==="lipped"){
        const edge=new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry,15),
          new THREE.LineBasicMaterial({color:0x303943,transparent:true,opacity:.75}));
        edge.position.copy(mesh.position);edge.scale.copy(mesh.scale);assembly.add(edge);
      }
    }
    G[k].add(assembly);
    // Preserve the actual mesh geometry for orthographic drawings.
    // 2D must not recreate a nominal rectangle from a member centreline.
    if(["col","raf","eave","girt","pur","post","brace"].includes(k)){
      assembly.updateMatrixWorld(true);
      for(const child of assembly.children){
        if(child.isMesh) LAST.solids.push({kind:k,tag,section:s[0],mesh:child,assembly,backToBack:double});
      }
    }
    const count=double?2:1,e=sched[k];e.qty+=count;e.len+=len*count;
    if(s[3]!=null)e.kg+=len*s[3]*count;else e.unknown=(e.unknown||0)+count;
    const r=v=>Math.round(v*1000);
    const info={...(o.meta||{}),tag:o.tagOverride||tag||k.toUpperCase(),kind:k,frame:o.frame??null,opensToward:(k==="col"||k==="raf")&&!double?"+Y":null,section:s[0],quantity:count,backToBack:double,massKgPerM:s[3],lenMm:Math.round(len*1000),kgTotal:s[3]!=null?+(len*s[3]*count).toFixed(1):null,start:[r(a.x+W/2),r(a.z+L/2),r(a.y)],end:[r(b.x+W/2),r(b.z+L/2),r(b.y)]};
    assembly.traverse(ch=>{if(ch.isMesh)ch.userData.cadInfo=info});
    LAST.members.push(info);
  }
  // GEOMETRY DATUMS (metres): S.H is the roof support line at the eave.
  // Column centre-lines at x=0,W; the inner column face is offset by half
  // the actual column section depth. Rafters butt to that face, not through it.
  // This follows the red dashed datum relationships in the supplied detail.
  const tp=S.type==="gable"?[[0,H],[W/2,H+W/2*t],[W,H]]:[[0,H],[W,H+W*t]];
  const hAt=x=>S.type==="gable"?H+Math.min(x,W-x)*t:H+x*t;
  const columnInside=col[2]/2;
  const columnOutside=col[2]/2;
  const eaveSec=SEC.c.filter(x=>x[2]<=.15)[S.eaveIndex]||SEC.c[1];
  // Columns run up to the top of the eaves C (= roof purlin crown line at the wall plane) when eaves purlins are on.
  const eaveWallOff=columnOutside+gir[2],eaveCrown=pur[2]/Math.cos(S.pitch*Math.PI/180);
  // Square-cut columns: flat top 30 mm below the top of the eaves C (no rake, no chamfer).
  const COL_TOP_DROP=.03;
  let colTopL=S.eaves?hAt(-eaveWallOff)+eaveCrown-COL_TOP_DROP:H,colTopR=S.eaves?hAt(W+eaveWallOff)+eaveCrown-COL_TOP_DROP:hAt(W);
  if(S.colTops){if(S.colTops.B!=null)colTopL=S.colTops.B;if(S.colTops.A!=null)colTopR=S.colTops.A}   // flush with the standard haunch bracket top (set by the designer)
  // Purlins and eaves C run to the OUTSIDE face of the end rafters (single C or back-to-back pair).
  const rafOut=i=>(S.system==="cold"&&S.frames[i]==="double"&&raf[4]==="mc")?raf[1]+raf[5]/2:raf[1]/2;
  const ovhM=Math.max(0,(+S.overhang||0)/1000);const zEnd0=-rafOut(0)-ovhM,zEnd1=L+rafOut(zs.length-1)+ovhM;
  const eh0=endHalfM(0,col),ehN=endHalfM(zs.length-1,col),flush=S.gableflush;
  // No clash with the roof purlins: where a purlin sits over a column, its top is raked from the eaves-purlin top
  // at the outside face, keeping 3 mm below every purlin cross-section (same rule as the drawings).
  const purRects=[];
  for(let i=0;i<tp.length-1;i++){const [ax,ay]=tp[i],[bx,by]=tp[i+1],len=Math.hypot(bx-ax,by-ay),ux=(bx-ax)/len,uy=(by-ay)/len,first=Math.min(.2,len/3);
    for(const d of [first,len-first]){const x=ax+ux*d,y=ay+uy*d,c=[x-uy*pur[2]/2,y+ux*pur[2]/2];
      purRects.push([[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[c[0]+ux*a*pur[1]/2-uy*b*pur[2]/2,c[1]+uy*a*pur[1]/2+ux*b*pur[2]/2]))}}
  const lowerAt=(Q,x)=>{let m=Infinity;for(let i=0;i<Q.length;i++){const a=Q[i],b=Q[(i+1)%Q.length];if((a[0]-x)*(b[0]-x)<=0&&Math.abs(b[0]-a[0])>1e-12)m=Math.min(m,a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]))}return m};
  const colTopFn=(xc,top,sg)=>{const xo=xc+sg*col[2]/2,xi=xc-sg*col[2]/2,f=x=>Math.min(top,...purRects.map(Q=>lowerAt(Q,x)-.003));
    const xs=[xi,...purRects.flat().map(p=>p[0]).filter(x=>(x-xo)*(xi-x)>=0)];for(let k=1;k<20;k++)xs.push(xo+(xi-xo)*k/20);
    const y0=f(xo);let s=0;for(const x of xs){const r=(f(x)-y0)/Math.abs(x-xo);if(r<s)s=r}
    if(y0>=top-1e-9&&s>-1e-9)return null;return x=>y0+s*Math.abs(x-xo)};
  const topAtL=null,topAtR=null; // columns are never raked (square cut)
  // Use a vertical member end plane at the inside face of each eave column.
  // The actual rafter section normal is perpendicular to the sloping roof.
  zs.forEach((z,i)=>{
    const double=S.system==="cold"&&S.frames[i]==="double";
    // At the Bay 1 gable end, reverse the single C sections so their
    // flat web backs face the shed interior (+longitudinal direction).
    // Mirror the section across its width, not the member axis or roof datum.
    const bay1EndSingle=i===0&&!double;
    // Column tops finish at the roof support datum at the eave.
    mem("col",P(0,0,z),P(0,colTopL,z),col,{normal:[1,0,0],double,frame:i+1,mirrorSingle:bay1EndSingle,topAt:topAtL});
    mem("col",P(W,0,z),P(W,colTopR,z),col,{normal:[1,0,0],double,frame:i+1,mirrorSingle:bay1EndSingle,topAt:topAtR});
    for(let j=0;j<tp.length-1;j++){
      const A=tp[j],B=tp[j+1],dx=B[0]-A[0],dy=B[1]-A[1];
      const ln=Math.hypot(dx,dy),ux=dx/ln,uy=dy/ln;
      // Square-cut rafter: top face on the sloping roof datum, ends perpendicular to the rafter axis.
      // At the eave the top corner butts the inside column face; at the apex the bottom corners meet.
      const nx=-uy,ny=ux,d=raf[2],offset=d/2;
      const xb=j===0?columnInside:A[0],xe=j===tp.length-2?W-columnInside:B[0];
      const s0=(xb-A[0]-Math.min(0,uy*d))/ux,s1=(xe-A[0]-Math.max(0,uy*d))/ux;
      mem("raf",P(A[0]+ux*s0-nx*offset,A[1]+uy*s0-ny*offset,z),
                P(A[0]+ux*s1-nx*offset,A[1]+uy*s1-ny*offset,z),raf,
                {normal:[nx,ny,0],double,frame:i+1,mirrorSingle:!double&&!bay1EndSingle,meta:{squareCut:true}});
    }
    [0,W].forEach(x=>{
      if(S.foundation.show){
        const f=S.foundation,diam=Math.max(.3,f.pad/1000),depth=Math.max(.2,f.depth/1000);
        const geom=f.shape==="square"?new THREE.BoxGeometry(diam,depth,diam):
          new THREE.CylinderGeometry(diam/2,diam/2,depth,32);
        const pad=new THREE.Mesh(geom,new THREE.MeshStandardMaterial({color:0xc2c5c7,roughness:.88}));
        pad.renderOrder=0;
        pad.position.copy(P(x,-depth/2,z));pad.receiveShadow=true;pad.userData={tag:"F1",portalFrame:i+1,footingWidthMm:f.pad,footingDepthMm:f.depth};G.foot.add(pad);
      }
      // No steel base plates: portal columns meet the foundation datum.
      sched.foot.qty++;
    });
  });
  // Concept slab: external girt faces plus a user-controlled perimeter offset.
  // Top at datum 0; thickness extends below datum so column/EP1 set-out is untouched.
  if(S.foundation.showSlab){
    const f=S.foundation,th=Math.max(.075,f.slab/1000);
    const external=overallDims();
    const slabW=external.width/1000;
    const slabL=external.length/1000;
    if(slabW>.1&&slabL>.1){
      const slab=new THREE.Mesh(new THREE.BoxGeometry(slabW,th,slabL),
        new THREE.MeshStandardMaterial({color:0xd2d4d6,roughness:.95}));
      slab.renderOrder=0;
      slab.position.set(0,-th/2,0);slab.receiveShadow=true;slab.userData={tag:"Slab",thicknessMm:f.slab,overallWidthMm:external.width,overallLengthMm:external.length,cadInfo:{tag:"SLAB",section:`${f.slab} mm concrete slab`,lenMm:Math.round(external.length),start:[0,0,-f.slab],end:[Math.round(external.width),Math.round(external.length),0]}};G.foot.add(slab);
      if(S.edgeBeam&&S.edgeBeam.enabled){
        const bw=Math.max(.15,(+S.edgeBeam.width||300)/1000),bd=Math.max(th+.05,(+S.edgeBeam.depth||300)/1000),drop=bd-th;
        const ebMat=new THREE.MeshStandardMaterial({color:0xb8bcc0,roughness:.92});
        const addEB=(wx,wz,px,pz,lbl)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(wx,drop,wz),ebMat);m.position.set(px,-th-drop/2,pz);m.receiveShadow=true;m.userData.cadInfo={tag:"EB1",section:`Edge beam ${Math.round(bw*1000)}×${Math.round(bd*1000)}`,lenMm:Math.round(Math.max(wx,wz)*1000),frame:lbl};G.foot.add(m)};
        addEB(bw,slabL,-slabW/2+bw/2,0,"Left edge");addEB(bw,slabL,slabW/2-bw/2,0,"Right edge");
        addEB(slabW-2*bw,bw,0,-slabL/2+bw/2,"Front edge");addEB(slabW-2*bw,bw,0,slabL/2-bw/2,"Rear edge");
      }
    }
  }
  // Eaves members have two physical reference planes:
  // 1) top face = roof cladding support datum at the eave;
  // 2) outside face = outside column/wall cladding datum.
  // No generic half-rafter-depth offset is used here.
  if(S.eaves){
    // EP1 set-out (standard eave detail):
    //  1) web BACK face on the wall datum = crown (outer) face of the Top Hat girts,
    //     i.e. column outer face + girt depth from the column centreline;
    //  2) flanges open back toward the column;
    //  3) TOP face level with the roof purlin crown line at that wall plane.
    //     Roof purlin feet sit on the roof datum, so the crown line is the datum lifted
    //     by the purlin depth along the roof normal = pur depth / cos(pitch) vertically.
    const wallOff=columnOutside+gir[2];
    const crownDrop=pur[2]/Math.cos(S.pitch*Math.PI/180);
    [0,W].forEach(x=>{
      const left=x===0;
      const backFace=left?-wallOff:W+wallOff;
      const xCenter=backFace+(left?1:-1)*eaveSec[1]/2;
      const yTop=hAt(backFace)+crownDrop;
      const yCenter=yTop-eaveSec[2]/2;
      const meta={opensToward:left?"+X":"-X",backFaceXmm:Math.round(backFace*1000),topZmm:Math.round(yTop*1000)};
      for(let b=0;b<zs.length-1;b++)
        mem("eave",P(xCenter,yCenter,b===0?zEnd0:zs[b]),P(xCenter,yCenter,b===zs.length-2?zEnd1:zs[b+1]),eaveSec,{normal:[0,1,0],mirrorSingle:!left,meta});
    });
  }
  // Connection models are separate visual objects, not haunch triangles.
  const cm=new THREE.MeshStandardMaterial({color:0x75818e,metalness:.65,roughness:.36,side:THREE.DoubleSide});
  const boltMat=new THREE.MeshStandardMaterial({color:0x323b43,metalness:.6,roughness:.38});
  function plate(center,w,h,thick,angle=0){
    const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,thick),cm);
    m.position.copy(center);m.rotation.z=angle;m.castShadow=true;G.conn.add(m);return m;
  }
  function bolt(x,y,z){const m=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,.035,8),boltMat);m.rotation.x=Math.PI/2;m.position.copy(P(x,y,z));G.conn.add(m)}
  const connectionMap={200:{knee:"HB5200",apex:"APB-series 200",base:"DB2004H3b",bolt:"M12"},250:{knee:"HB5250",apex:"APB-series 250",base:"DB2504H3b",bolt:"M16"}};
  const depthMm=Math.round(col[2]*1000),standard=S.system==="cold"?connectionMap[depthMm]:null;
  const status=S.system==="hot"?"Hot-rolled UB connections: no Fairdinkum cold-formed standard assigned.":standard?`MC ${depthMm}: ${standard.knee} knee, ${standard.base} base; apex bracket varies with roof pitch and detail. Schematic connection geometry only.`:`MC ${depthMm}: no matching connection preset confirmed; manually specify bracket and fasteners.`;
  $("conn-status").textContent=status;
  const connLib=(typeof CONNECTIONS!=='undefined')?CONNECTIONS:null;
  if(S.connections!==false&&S.system==="cold"&&connLib){
    const dCol=Math.round(col[2]*1000),dRaf=Math.round(raf[2]*1000),pitchDeg=Math.round(S.pitch);
    const hbLow=connLib.haunch.find(b=>b.depth===dCol&&Math.abs(b.pitch-S.pitch)<.51&&b.pos==="lower");
    const hbUp=S.type==="skillion"?connLib.haunch.find(b=>b.depth===dCol&&Math.abs(b.pitch-S.pitch)<.51&&b.pos==="upper"):hbLow;
    const apb=S.type==="gable"?connLib.apex.find(b=>b.depth===dCol&&Math.abs(b.pitch-S.pitch)<.51):null;
    const sed=connLib.base.find(b=>b.depth===dCol);
    const plT=(connLib.plateThickness||3)/1000;
    const plMat=new THREE.MeshStandardMaterial({color:0x475569,metalness:.68,roughness:.32,side:THREE.DoubleSide});
    const ancMat=new THREE.MeshStandardMaterial({color:0x94a3b8,metalness:.75,roughness:.25});
    const addBolt3=(x,y,z,diaMm,lenM,axis="z",info=null)=>{
      const r=(diaMm/2)/1000,m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,lenM,8),boltMat);
      if(axis==="z")m.rotation.x=Math.PI/2;else if(axis==="x")m.rotation.z=Math.PI/2;
      m.position.copy(P(x,y,z));if(info)m.userData.cadInfo=info;G.conn.add(m);
    };
    const addBox3=(x,y,z,wx,wy,wz,rz,mat,info)=>{
      const m=new THREE.Mesh(new THREE.BoxGeometry(wx,wy,wz),mat||plMat);
      m.position.copy(P(x,y,z));m.rotation.z=rz||0;m.castShadow=true;if(info)m.userData.cadInfo=info;G.conn.add(m);
    };
    zs.forEach((z,i)=>{
      const dbl=S.frames[i]==="double",colT=col[5]||.0024,colW=col[1];
      const zPlOffs=dbl?[-colT-.004,colT+.004]:[i===0?colW/2-.004:-colW/2+.004];
      const bLen=dbl?(colT*2+.032):.028;
      // SED Base cleats + column bolts + epoxy anchors into slab
      if(sed){
        const cL=sed.L/1000,cH=.075,cD=(sed.depth<=250?.11:.135),cT=(sed.t||3)/1000,bDia=sed.bolt==="M12"?12:16;
        const cleatSigns=dbl?[-1,1]:[i===0?-1:1];
        for(const x of [0,W]){
          const info={tag:sed.mark,section:`${sed.mark} base cleat (${sed.t} mm)`,lenMm:sed.L,frame:i+1,kgTotal:sed.kg};
          for(const sg of cleatSigns){
            const zWeb=dbl?z+sg*(colT+cT/2):z+sg*(-colW/2+colT+cT/2);
            addBox3(x,cH/2,zWeb,cL,cH,cT,0,plMat,info);
            addBox3(x,cT/2,zWeb+sg*(cD/2),cL,cT,cD,0,plMat,info);
            for(const k2 of [-1,1]){
              const ax=x+k2*(sed.anchorCrs/2000),az=zWeb+sg*(cD/2);
              const am=new THREE.Mesh(new THREE.CylinderGeometry((bDia/2)/1000,(bDia/2)/1000,.14,8),ancMat);
              am.position.copy(P(ax,-.045,az));am.userData.cadInfo={tag:sed.bolt,section:sed.anchor,lenMm:125,frame:i+1};G.conn.add(am);
            }
          }
          for(const k2 of [-1,1])addBolt3(x+k2*(sed.boltCrs/2000),.035,z,bDia,bLen,"z",{tag:sed.bolt,section:`${sed.bolt} 8.8/S base bolt`,lenMm:Math.round(bLen*1000),frame:i+1});
        }
      }
      // Knee Haunch Brackets (HB*)
      for(const [side,x,topY,brk,sgX] of [["B",0,colTopL,hbLow,1],["A",W,colTopR,hbUp,-1]]){
        if(!brk)continue;
        const info={tag:brk.mark,section:`${brk.mark} (${connLib.plateThickness||3} mm plate, ${brk.bolts}-${brk.bolt})`,lenMm:Math.round(col[2]*1000),frame:i+1,kgTotal:brk.kg};
        const rAng=(S.type==="gable"?(side==="B"?1:-1):1)*S.pitch*Math.PI/180;
        for(const zo of zPlOffs){
          addBox3(x,topY-.24,z+zo,col[2]*.96,.48,plT,0,plMat,info);
          addBox3(x+sgX*(col[2]/2+.14),hAt(x+sgX*(col[2]/2+.14))-raf[2]/2,z+zo,.36,raf[2]*.95,plT,rAng,plMat,info);
        }
        for(const h of brk.col)addBolt3(x+sgX*(h.off/1000),topY-h.at/1000,z,16,bLen,"z",{tag:"M16",section:"M16 8.8/S knee bolt",lenMm:Math.round(bLen*1000),frame:i+1});
        for(const h of brk.raf){
          const ux=Math.cos(rAng)*sgX,uy=Math.sin(rAng)*sgX,nx=-Math.sin(rAng),ny=Math.cos(rAng);
          const rx=x+sgX*(col[2]/2)+ux*(h.at/1000)+nx*(h.off/1000);
          const ry=hAt(x+sgX*(col[2]/2))-raf[2]/2+uy*(h.at/1000)+ny*(h.off/1000);
          addBolt3(rx,ry,z,16,bLen,"z",{tag:"M16",section:"M16 8.8/S knee bolt",lenMm:Math.round(bLen*1000),frame:i+1});
        }
      }
      // Apex Bracket (APB*) for gable
      if(S.type==="gable"&&apb){
        const info={tag:apb.mark,section:`${apb.mark} (${connLib.plateThickness||3} mm apex plate, ${apb.bolts}-${apb.bolt})`,lenMm:480,frame:i+1,kgTotal:apb.kg};
        const yAp=hAt(W/2)-raf[2]/2;
        for(const zo of zPlOffs)addBox3(W/2,yAp-.02,z+zo,.52,raf[2]*.92,plT,0,plMat,info);
        for(const sg of [-1,1]){
          const rAng=-sg*S.pitch*Math.PI/180,ux=Math.cos(rAng)*sg,uy=Math.sin(rAng)*sg,nx=-Math.sin(rAng),ny=Math.cos(rAng);
          for(const h of apb.raf)addBolt3(W/2+ux*(h.at/1000)+nx*(h.off/1000),yAp+uy*(h.at/1000)+ny*(h.off/1000),z,16,bLen,"z",{tag:"M16",section:"M16 8.8/S apex bolt",lenMm:Math.round(bLen*1000),frame:i+1});
        }
      }
      // Back-to-back stitch bolts at 500 mm centres
      if(dbl){
        for(const [x,topY] of [[0,colTopL],[W,colTopR]])for(let yy=.6;yy<topY-.5;yy+=.5)addBolt3(x,yy,z,12,bLen,"z",{tag:"SB",section:"M12 back-to-back stitch bolt @ 500",lenMm:Math.round(bLen*1000),frame:i+1});
      }
    });
  }

  // Wall girts: first CENTRELINE 150 mm above the slab top (datum 0).
  // Subsequent girts are evenly distributed up to the highest side-wall
  // level without exceeding the requested maximum spacing.
  const girtStart=.15;
  const girtTop=Math.max(girtStart,H-.15);
  const girtIntervals=Math.max(1,Math.ceil((girtTop-girtStart)/S.gsp));
  const girtLevels=Array.from({length:girtIntervals+1},(_,i)=>
    girtStart+(girtTop-girtStart)*i/girtIntervals);
  // Gable ends continue above eaves toward the apex, following the
  // same maximum spacing, with each segment cut to the underside
  // of the pitched rafters. Side walls retain their original set-out.
  const apexHeight=hAt(W/2);
  const gableRoofClearance=raf[2]/Math.cos(S.pitch*Math.PI/180);
  const gableTop=Math.max(girtTop,apexHeight-gableRoofClearance-gir[2]/2);
  const gableExtra=[];
  if(S.type==="gable"&&gableTop>girtTop+1e-6){
    const n=Math.max(1,Math.ceil((gableTop-girtTop)/S.gsp));
    for(let i=1;i<=n;i++)gableExtra.push(girtTop+(gableTop-girtTop)*i/n);
  }
  // Skillion: right-hand wall is the high wall (hAt(W)). Carry its
  // girts above the low wall, stopping below the high roof support line.
  const highWallTop=Math.max(girtTop,hAt(W)-gableRoofClearance-gir[2]/2);
  const skillionHighExtra=[];
  if(S.type!=="gable"&&highWallTop>girtTop+1e-6){
    const n=Math.max(1,Math.ceil((highWallTop-girtTop)/S.gsp));
    for(let i=1;i<=n;i++)skillionHighExtra.push(girtTop+(highWallTop-girtTop)*i/n);
  }
  // Contact-plane set-out: the Top Hat foot (negative section-Y face)
  // bears directly on the external column face. Both dimensions are DEPTHS,
  // not flange widths. This corrects the visible clearance in V5.
  const off=col[2]/2+gir[2]/2;
  // Shared wall-local opening coordinates: along-wall U is z on side walls,
  // x on end walls. V is height. The outside girt face is the C-section
  // outside datum. These positions do not alter the original EP1 set-out.
  const nPost=S.endposts&&W>6?Math.ceil(W/4.5)-1:0,px=[];
  for(let i=1;i<=nPost;i++)px.push(W*i/(nPost+1));
  const jamb=SEC.c.find(x=>x[0]==="MC 100/16")||SEC.c[0];
  const openingList=[];
  for(const kind of ["door","window","roller"]){
   (kind==="roller"?S.rollers:S[kind+"s"]).forEach((cfg,index)=>{
    const side=cfg.wall==="left"||cfg.wall==="right";
    const bay=Math.max(0,Math.min(S.bays.length-1,Math.floor(cfg.bay)));
    const range=side?[zs[bay],zs[bay+1]]:[0,W];
    const u=(range[0]+range[1])/2+cfg.offset/1000;
    const width=cfg.width/1000,low=kind==="window"?cfg.sill/1000:0;
    const high=low+cfg.height/1000,lo=u-width/2,hi=u+width/2;
    const roofLimit=side?H:Math.min(hAt(lo),hAt(hi));
    const topGirt=girtLevels.find(y=>y>high+1e-7);
    const cap=side?topGirt:Math.min(topGirt??Infinity,
      hAt(lo)-raf[2]/Math.cos(S.pitch*Math.PI/180),
      hAt(hi)-raf[2]/Math.cos(S.pitch*Math.PI/180));
    let valid=cfg.enabled&&Number.isFinite(lo)&&Number.isFinite(hi)&&
      width>0&&cfg.height>0&&low>=0&&lo>range[0]+.05&&hi<range[1]-.05&&
      high<roofLimit-.05&&Number.isFinite(cap)&&cap>high+.025;
    const cutLow=kind==="window"?low-jamb[1]-gir[1]/2:low;
    const o={kind,cfg,index,side,bay,lo,hi,low,high,cap,valid,topGirt,cutLow};
    // Check every earlier opening on the same wall, including other types.
    if(valid&&openingList.some(p=>p.valid&&p.cfg.wall===cfg.wall&&
      lo<p.hi&&p.lo<hi&&low<p.high&&p.low<high)){
      o.valid=false;o.reason="Overlaps another opening on this wall";
    }
    openingList.push(o);
    const status=$(kind==="roller"?"rollers-list":kind+"s-list").children[index]?.querySelector('[data-status]');
    if(status)status.textContent=!cfg.enabled?"Disabled":!o.valid?
      (o.reason||"Opening does not fit this wall, bay or roof height"):
      `${cfg.width} × ${cfg.height} mm; ${cfg.wall}${side?", bay "+(bay+1):""}; framing top +${Math.round(cap*1000)} mm`;
   });
  }
  const outsideX=side=>side==="left"?-(col[2]/2+gir[2]):W+col[2]/2+gir[2];
  const outsideZ=side=>side==="front"?-(eh0+gir[2]):L+ehN+gir[2];
  // Split a girt at the OUTER face of a C100 jamb (not its centre).
  // The 50 mm C flange dimension runs along the wall; the 100 mm depth
  // points perpendicular to the wall.
  function cutGirtSegments(start,end,wall,bay,height){
    let segs=[[start,end]];
    for(const o of openingList){
      if(!o.valid||o.cfg.wall!==wall||(o.side&&o.bay!==bay))continue;
      if(height<o.cutLow-1e-7||height>o.high+1e-7)continue;
      const lo=o.lo-jamb[1],hi=o.hi+jamb[1];   // girts stop at the outer face of each jamb
      const next=[];
      for(const [a,b] of segs){
        if(hi<=a||lo>=b){next.push([a,b]);continue;}
        if(lo>a+1e-6)next.push([a,lo]);
        if(hi<b-1e-6)next.push([hi,b]);
      }
      segs=next;
    }
    return segs;
  }
  for(const y of girtLevels){
    for(let b=0;b<zs.length-1;b++){
      for(const side of ["left","right"]){
        const x=side==="left"?0:W,dx=side==="left"?-off:off;
        for(const [a,c] of cutGirtSegments(zs[b],zs[b+1],side,b,y))
          if(c-a>1e-6){
            // Extend only the outermost side-wall ends to the outer
            // portal column flange; internal bay junctions stay unchanged.
            const endReach=eh0,endReachN=ehN;
            const start=a-(b===0&&Math.abs(a-zs[0])<1e-6?endReach:0);
            const finish=c+(b===zs.length-2&&Math.abs(c-zs[zs.length-1])<1e-6?endReachN:0);
            mem("girt",P(x,y,start).add(new THREE.Vector3(dx,0,0)),
            P(x,y,finish).add(new THREE.Vector3(dx,0,0)),gir,
            {normal:[side==="left"?-1:1,0,0]});
          }
      }
    }
  }
  // Additional girts on the high skillion side only. Keep the same
  // external column-face offset and the same opening-cutting logic.
  for(const y of skillionHighExtra){
    for(let b=0;b<zs.length-1;b++){
      for(const [a,c] of cutGirtSegments(zs[b],zs[b+1],"right",b,y))
        if(c-a>1e-6){
          const endReach=eh0,endReachN=ehN;
          const start=a-(b===0&&Math.abs(a-zs[0])<1e-6?endReach:0);
          const finish=c+(b===zs.length-2&&Math.abs(c-zs[zs.length-1])<1e-6?endReachN:0);
          mem("girt",P(W+off,y,start),P(W+off,y,finish),gir,
            {normal:[1,0,0]});
        }
    }
  }
  const post=sections.col[Math.min(S.postIndex??1,sections.col.length-1)];   // end-wall posts (sized by the designer's design check)
  // Gable end girts: lower levels run to the external column flange edges;
  // above eaves they reach the outside edge of the pitched rafter flanges.
  // Retain existing mullion segmentation and opening trimming.
  for(const y of [...girtLevels,...gableExtra,...skillionHighExtra]){
    [0,L].forEach((z,j)=>{
      const side=j?"rear":"front";
      const eh=j?ehN:eh0,endGirtOffset=S.gableflush ? eh-gir[2]/2 : eh+gir[2]/2;
      // flush girts sit in the rafter plane: keep their top edge clear of the rafter underside
      const gH=S.gableflush?gir[1]/2+.005:gir[2]/2,reachR=S.gableflush?0:raf[1]/2;
      const o=new THREE.Vector3(0,0,(j?1:-1)*endGirtOffset);
      // End girt lower ends finish at the OUTSIDE column flange plane,
      // rather than stopping on the portal grid/column centreline.
      let left=-columnOutside,right=W+columnOutside;
      if(S.type==="gable"&&y>H-gableRoofClearance-gH){
        const pitch=Math.tan(S.pitch*Math.PI/180);
        if(pitch<=1e-8)return;
        const rise=y+gableRoofClearance+gH-H;
        // At the gable, extend to the outermost rafter flange edge.
        // The roof intersection is calculated at the girt top face,
        // then extended by half the rafter flange width in plan.
        const flangeReach=reachR;
        left=Math.max(0,rise/pitch-flangeReach);
        right=Math.min(W,W-rise/pitch+flangeReach);
      }
      if(S.type!=="gable"){
        // Skillion end wall: left (low) end stays on the column flange;
        // levels above the low eave begin at the sloping rafter edge.
        // The right end continues to the high column flange.
        const pitch=Math.tan(S.pitch*Math.PI/180);
        const rise=y+gableRoofClearance+gH-H;
        if(rise>0&&pitch>1e-8){
          left=Math.max(-columnOutside,rise/pitch-reachR);
        }
        // No part of a girt may sit above the high-end rafter.
        if(y>hAt(W)-gableRoofClearance-gH+1e-6)return;
      }
      if(right-left<=1e-5)return;
      // Flush option: end-wall girts are individual infill lengths,
      // stopping at the inside faces of C1 end columns and mullions.
      // The original continuous/external girt arrangement is unchanged.
      const flush=S.gableflush;
      const spanLeft=flush?Math.max(left,columnOutside):left;
      const spanRight=flush?Math.min(right,W-columnOutside):right;
      if(spanRight-spanLeft<=1e-5)return;
      const xs=[spanLeft,...px.filter(x=>x>spanLeft+1e-5&&x<spanRight-1e-5),spanRight];
      const mullionHalf=post[2]/2;   // the mullion depth runs along the end wall
      for(let i=0;i<xs.length-1;i++){
        const start=xs[i]+(flush&&i>0?mullionHalf:0);
        const end=xs[i+1]-(flush&&i<xs.length-2?mullionHalf:0);
        if(end-start<=1e-6)continue;
        for(const [a,b] of cutGirtSegments(start,end,side,0,y))
          if(b-a>1e-6)mem("girt",P(a,y,z).add(o),P(b,y,z).add(o),gir,
            {normal:[0,0,j?1:-1]});
      }
    });
  }
  // Opening C100 profiles: exterior surface is flush with the crown face
  // of the Top Hat girts. Endpoints of girts butt against the jamb flange.
  for(const o of openingList){
    if(!o.valid)continue;
    const wall=o.cfg.wall;
    const normal=wall==="left"?[-1,0,0]:wall==="right"?[1,0,0]:wall==="front"?[0,0,-1]:[0,0,1];
    const pos=(u,y)=>{
      if(o.side){
        const face=outsideX(wall),cx=face-normal[0]*jamb[2]/2;
        return P(cx,y,u);
      }
      const face=outsideZ(wall),cz=face-normal[2]*jamb[2]/2;
      return P(u,y,cz);
    };
    const edge=jamb[1]/2;
    const onGirt=o.topGirt!==undefined&&Math.abs(o.cap-o.topGirt)<1e-6,jTop=onGirt?o.cap-gir[1]/2:o.cap;
    const jBot=o.kind==="window"?Math.max(0,...girtLevels.filter(y=>y<o.cutLow-1e-7).map(y=>y+gir[1]/2)):0;
    for(const u of [o.lo-edge,o.hi+edge])
      mem("post",pos(u,jBot),pos(u,jTop),jamb,
        {normal,meta:{opening:o.kind,role:"jamb",wall}});
    // where the girt above sits right on the opening it acts as the head
    if(jTop>=o.high+jamb[1]-1e-6)mem("post",pos(o.lo,o.high+edge),pos(o.hi,o.high+edge),jamb,
      {normal,meta:{opening:o.kind,role:"head",wall,notDesignedAsLintel:true}});
    if(o.kind==="window")
      mem("post",pos(o.lo,o.low-edge),pos(o.hi,o.low-edge),jamb,
        {normal,meta:{opening:o.kind,role:"sill",wall}});
  }
  // End-wall mullions follow the underside of the roof; omit or shorten
  // members conflicting with an end-wall opening.
  const rafterUnderside=x=>hAt(x)-raf[2]/Math.cos(S.pitch*Math.PI/180);
  px.forEach(x=>[0,L].forEach(z=>{
    const wall=z===0?"front":"rear",top=rafterUnderside(x);
    const clash=openingList.find(o=>o.valid&&o.cfg.wall===wall&&
      x>o.lo-jamb[1]&&x<o.hi+jamb[1]);
    if(clash){
      // Above the opening only: no mullion within the clear opening.
      if(top>clash.cap+.05)mem("post",P(x,clash.cap,z),P(x,top,z),post,
        {normal:[1,0,0],roofUnderside:rafterUnderside,meta:{endWallMullion:true,aboveOpening:true}});
    }else if(top>0)mem("post",P(x,0,z),P(x,top,z),post,
      {normal:[1,0,0],roofUnderside:rafterUnderside,meta:{endWallMullion:true,topCut:"rafter underside"}});
  }));
  // Purlins: 200 mm set-in along each rafter slope from each end (eave/ridge).
  // Each gable roof slope is set out independently and evenly between its two 200 mm setbacks.
  const po=pur[2]/2;
  const purlinSetback=.20;
  // At an eave the setback grows (5 mm steps) until no part of the real purlin profile passes over the
  // square-cut column (inside column face + 5 mm). The apex setback stays 200 mm.
  const cP=Math.cos(S.pitch*Math.PI/180),sP=Math.sin(S.pitch*Math.PI/180),purPts=profileOutlineM(pur);
  const eaveSet=k=>{let m=Infinity;for(const [u,v] of purPts)m=Math.min(m,-cP*Math.abs(u)+k*(v+pur[2]/2));return Math.max(purlinSetback,Math.ceil((col[2]/2+.005-m)/cP*200-1e-9)/200)};
  const eaveSetL=eaveSet(-sP),eaveSetR=eaveSet(S.type==="gable"?-sP:sP);LAST.purlinEaveSetbackMm=[Math.round(eaveSetL*1000),Math.round(eaveSetR*1000)];
  for(let i=0;i<tp.length-1;i++){
    const [ax,ay]=tp[i],[bx,by]=tp[i+1],len=Math.hypot(bx-ax,by-ay);
    const ux=(bx-ax)/len,uy=(by-ay)/len;
    const first=Math.min(i===0?eaveSetL:purlinSetback,len/3),last=len-Math.min(i===tp.length-2?eaveSetR:purlinSetback,len/3);
    const intervals=Math.max(1,Math.ceil((last-first)/S.psp));
    for(let j=0;j<=intervals;j++){
      const d=first+(last-first)*j/intervals;
      const x=ax+ux*d,y=ay+uy*d;
      const px2=x-uy*po,py=y+ux*po;
      mem("pur",P(px2,py,zEnd0),P(px2,py,zEnd1),pur,{normal:[-uy,ux,0]});
    }
  }
  // 50 mm wide x 5 mm thick flat-bar X bracing. Section Y is the
  // support normal (5 mm thickness); section X lies in the support plane.
  if(S.brace){
    const flat=["FB 50x5",.05,.005,1.9625,"flat",.005,0];
    const selected=(side,i)=>S.braceBays[side+"-"+i]??(i===0||i===S.bays.length-1);
    const xBrace=(a,b,c,d,normal)=>{
      mem("brace",a,b,flat,{normal});
      mem("brace",c,d,flat,{normal});
    };
    const pitchRad=S.pitch*Math.PI/180;
    for(let b=0;b<zs.length-1;b++){
      const z0=zs[b],z1=zs[b+1];
      // Wall bars bear on the OUTSIDE column face (passing behind the girts).
      const y0=.15,y1=Math.max(y0+.1,H-.25);
      const left=-columnOutside-.0025,right=W+columnOutside+.0025,wz0=z0,wz1=z1;
      if(selected("left",b))
        xBrace(P(left,y0,wz0),P(left,y1,wz1),P(left,y1,wz0),P(left,y0,wz1),[-1,0,0]);
      if(selected("right",b))
        xBrace(P(right,y0,wz0),P(right,y1,wz1),P(right,y1,wz0),P(right,y0,wz1),[1,0,0]);
      for(let side=0;side<tp.length-1;side++){
        const key=side===0?"roofL":"roofR";
        if(!selected(key,b))continue;
        const A=tp[side],B=tp[side+1];
        const dx=B[0]-A[0],dy=B[1]-A[1],length=Math.hypot(dx,dy);
        const nx=-dy/length,ny=dx/length;
        // Roof bars bear on the rafter TOP face (passing under the purlins), from the inside column face to the apex,
        // 30 mm short of the column top and the opposite rafter.
        const D=-.0025,xa=side===0?columnInside+.03:W/2+.03,xb=side===tp.length-2?W-columnInside-.03:W/2-.03;
        const p=(x,z)=>P(x-nx*D,hAt(x)-ny*D,z);
        xBrace(p(xa,z0),p(xb,z1),p(xa,z1),p(xb,z0),[nx,ny,0]);
      }
    }
  }
  // ---- Cladding: wall and roof sheets (same profiles and options as the timber pole generator) ----
  // Metalcraft Corrugate: 76 mm pitch, 18 mm deep, 760 cover (Sept 2025 flyer). Roof sheets sit on the purlin
  // crown line; wall sheets sit outside the outer girt faces; openings are left clear.
  // ---- Diagonal Column & Rafter Fly Braces (50x50 steel struts) ----
  if(S.flyBraces!==false&&S.system==="cold"){
    const flySec=["EA 50x50x1.2",.05,.05,.92,"flat",.0012,0];
    const fCol=Math.max(1,Math.round(+S.flyCol||2)),fRaf=Math.max(1,Math.round(+S.flyRaf||2));
    const flyMat=MAT.fly;
    const addFly=(p1,p2,fr,where)=>{
      const ln=p1.distanceTo(p2);if(ln<.05)return;
      const m=new THREE.Mesh(new THREE.BoxGeometry(.045,.006,ln),flyMat);
      m.position.copy(p1).add(p2).multiplyScalar(.5);m.lookAt(p2);m.castShadow=true;
      const info={tag:"FB1",kind:"fly",section:"50×50×1.2 Fly Brace",frame:fr,lenMm:Math.round(ln*1000),kgTotal:+(ln*.92).toFixed(2),where};
      m.userData.cadInfo=info;G.fly.add(m);sched.fly.qty++;sched.fly.len+=ln;sched.fly.kg+=ln*.92;
    };
    zs.forEach((z,i)=>{
      if(i===0||i===zs.length-1)return; // internal portals
      const zOff=Math.min(.42,(S.bays[i-1]||4)*.15);
      if(fCol<90){
        girtLevels.forEach((gy,gi)=>{
          if(gi===0||gi%fCol!==0)return;
          addFly(P(col[2]/2,gy,z),P(-col[2]/2-.02,gy,z+zOff),i+1,"Column B fly brace");
          addFly(P(col[2]/2,gy,z),P(-col[2]/2-.02,gy,z-zOff),i+1,"Column B fly brace");
          addFly(P(W-col[2]/2,gy,z),P(W+col[2]/2+.02,gy,z+zOff),i+1,"Column A fly brace");
          addFly(P(W-col[2]/2,gy,z),P(W+col[2]/2+.02,gy,z-zOff),i+1,"Column A fly brace");
        });
      }
      if(fRaf<90){
        for(let si=0;si<tp.length-1;si++){
          const [ax,ay]=tp[si],[bx,by]=tp[si+1],ln=Math.hypot(bx-ax,by-ay),ux=(bx-ax)/ln,uy=(by-ay)/ln,nx=-uy,ny=ux;
          const iv=Math.max(1,Math.ceil((ln-.4)/S.psp));
          for(let j=1;j<iv;j++){
            if(j%fRaf!==0)continue;
            const d=.2+(ln-.4)*j/iv,px=ax+ux*d,py=ay+uy*d;
            addFly(P(px-nx*raf[2],py-ny*raf[2],z),P(px+nx*.02,py+ny*.02,z+zOff),i+1,"Rafter fly brace");
            addFly(P(px-nx*raf[2],py-ny*raf[2],z),P(px+nx*.02,py+ny*.02,z-zOff),i+1,"Rafter fly brace");
          }
        }
      }
    });
  }

  // ---- Optional Lean-To / Awning (attached to Grid A or Grid B) ----
  const lt=S.leanto;
  if(lt&&lt.enabled&&lt.width>=1.5){
    const ltSide=lt.side==="left"?"left":"right",sg=ltSide==="right"?1:-1;
    const b0=Math.max(0,Math.min(zs.length-2,Math.floor(+lt.startBay||0)));
    const b1=lt.endBay<0||lt.endBay>=zs.length-1?zs.length-2:Math.max(b0,Math.floor(+lt.endBay));
    const ltCol=sections.col[Math.min(sections.col.length-1,Math.max(0,+lt.col||4))];
    const ltRaf=sections.raf[Math.min(sections.raf.length-1,Math.max(0,+lt.raf||4))];
    const ltPur=sections.pur[Math.min(sections.pur.length-1,Math.max(0,+lt.pur||2))];
    const xAtt=ltSide==="right"?W:0,xOut=xAtt+sg*lt.width;
    const ltPitchRad=(+lt.pitch||5)*Math.PI/180,ltTn=Math.tan(ltPitchRad);
    const yAtt=Math.min(hAt(xAtt)-.15,H-.05),yOut=Math.max(2.1,yAtt-lt.width*ltTn);
    const zLT0=zs[b0],zLT1=zs[b1+1];
    for(let i=b0;i<=b1+1;i++){
      const z=zs[i];
      mem("col",P(xOut,0,z),P(xOut,yOut,z),ltCol,{normal:[sg,0,0],frame:i+1,tagOverride:"C3",meta:{leanto:true}});
      mem("raf",P(xAtt+sg*(col[2]/2),yAtt-ltRaf[2]/2,z),P(xOut-sg*(ltCol[2]/2),yOut-ltRaf[2]/2,z),ltRaf,{normal:[-Math.sin(ltPitchRad)*sg,Math.cos(ltPitchRad),0],frame:i+1,tagOverride:"R3",meta:{leanto:true}});
      if(S.foundation.show){
        const pd=.6,dp=.6,m=new THREE.Mesh(new THREE.BoxGeometry(pd,dp,pd),new THREE.MeshStandardMaterial({color:0xc2c5c7,roughness:.88}));
        m.position.copy(P(xOut,-dp/2,z));m.userData.cadInfo={tag:"F2",section:"600×600×600 lean-to pad",lenMm:600,frame:i+1};G.foot.add(m);sched.foot.qty++;
      }
    }
    const rLen=Math.hypot(lt.width,yAtt-yOut),nP=Math.max(2,Math.ceil(rLen/S.psp));
    for(let j=0;j<=nP;j++){
      const f=j/nP,px=xAtt+sg*lt.width*f,py=yAtt-(yAtt-yOut)*f+ltPur[2]/2;
      mem("pur",P(px,py,zLT0-.05),P(px,py,zLT1+.05),ltPur,{normal:[Math.sin(ltPitchRad)*sg,Math.cos(ltPitchRad),0],tagOverride:"P2",meta:{leanto:true}});
    }
    if(S.roofCladding!=="none"){
      const ltMat=new THREE.MeshStandardMaterial({color:S.roofColor||"#cfd5d8",metalness:.3,roughness:.42,side:THREE.DoubleSide,transparent:true,opacity:xrayMode?.32:.94});
      const rM=new THREE.Mesh(new THREE.BoxGeometry(rLen+.14,.022,(zLT1-zLT0)+.1),ltMat);
      rM.position.copy(P((xAtt+xOut)/2,(yAtt+yOut)/2+ltPur[2]+.015,(zLT0+zLT1)/2));
      rM.rotation.z=-sg*ltPitchRad;rM.castShadow=true;rM.userData.cadInfo={tag:"CLAD",section:"Lean-to roof cladding",lenMm:Math.round((zLT1-zLT0)*1000)};G.clad.add(rM);
    }
  }

  // ---- Cladding (Colorsteel® colours, Per-Bay Enclosure, Gutters, Downpipes & Ridge Cap) ----
  const bayMode=(w,b)=>(S.wallBayMode&&S.wallBayMode[w+"-"+b])||"full";
  if(S.roofCladding!=="none"||S.wallCladding!=="none"||S.gutters){
    const rColHex=S.roofColor||"#cfd5d8",wColHex=S.wallColor||"#e4e6e4",tColHex=S.trimColor||"#3a4146";
    const opVal=xrayMode?.32:.95;
    const roofSheetMat=new THREE.MeshStandardMaterial({color:rColHex,metalness:.28,roughness:.42,side:THREE.DoubleSide,transparent:true,opacity:opVal});
    const wallSheetMat=new THREE.MeshStandardMaterial({color:wColHex,metalness:.24,roughness:.46,side:THREE.DoubleSide,transparent:true,opacity:opVal});
    const boardMat=new THREE.MeshStandardMaterial({color:wColHex,metalness:.05,roughness:.78,side:THREE.DoubleSide,transparent:true,opacity:opVal});
    const trimMat=new THREE.MeshStandardMaterial({color:tColHex,metalness:.45,roughness:.35,side:THREE.DoubleSide});
    const md=(v,p)=>((v%p)+p)%p;
    const makeProf=(isRoof)=>({
      corrugate:{dir:"v",step:.022,amp:.009,mat:isRoof?roofSheetMat:wallSheetMat,f:v=>.009*Math.cos(2*Math.PI*v/.076)},
      trapezoidal:{dir:"v",step:.01,amp:.0145,mat:isRoof?roofSheetMat:wallSheetMat,f:v=>{const d=Math.min(md(v,.19),.19-md(v,.19)),top=.015,side=.022,h=.029;return d<=top?h/2:d<=top+side?h/2-h*(d-top)/side:-h/2}},
      boardbatten:{dir:"v",step:.01,amp:.01,mat:boardMat,f:v=>{const d=Math.min(md(v,.2),.2-md(v,.2));return d<=.025?.01:-.01}},
      weatherboard:{dir:"h",step:.012,amp:.009,mat:boardMat,f:v=>.009-.018*md(v,.15)/.15}
    });
    function sheet(prof,u0,u1,vb,vt,pt){
      if(u1-u0<.01)return;
      const nu=Math.max(2,Math.ceil((u1-u0)/(prof.dir==="v"?prof.step:.25)));
      const span=Math.max(...[0,.25,.5,.75,1].map(k=>{const u=u0+(u1-u0)*k;return vt(u)-vb(u)}));if(span<.01)return;
      const nv=Math.max(2,Math.ceil(span/(prof.dir==="v"?.25:prof.step))),V=[],I=[];
      for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const u=u0+(u1-u0)*i/nu,a=vb(u),b=Math.max(a,vt(u)),v=a+(b-a)*j/nv,p=pt(u,v,prof.f(prof.dir==="v"?u:v));V.push(p.x,p.y,p.z)}
      for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1;I.push(a,c,b,b,c,d)}
      const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(V,3));g.setIndex(I);g.computeVertexNormals();
      const m=new THREE.Mesh(g,prof.mat);m.castShadow=true;m.receiveShadow=true;G.clad.add(m);
    }
    const crown=pur[2]/Math.cos(S.pitch*Math.PI/180),roofY=x=>hAt(x)+crown;
    const wallOff=columnOutside+gir[2];
    const ext={x0:-wallOff,x1:W+wallOff,z0:-(eh0+(S.gableflush?0:gir[2])),z1:L+ehN+(S.gableflush?0:gir[2])};
    const proj=.05,xLow=ext.x0-proj,xHigh=ext.x1+proj,zLow=ext.z0-proj-ovhM,zHigh=ext.z1+proj+ovhM;
    if(S.wallCladding!=="none"){
      const prof=makeProf(false)[S.wallCladding],off=.010+prof.amp;
      function wallStrip(key,u0,u1,topFn,pt,breaks=[],yStart=0){
        const holes=openingList.filter(o=>o.valid&&o.cfg.wall===key);
        const cuts=[...new Set([u0,u1,...breaks,...holes.flatMap(o=>[o.lo,o.hi])])].filter(u=>u>=u0&&u<=u1).sort((a,b)=>a-b);
        for(let i=0;i<cuts.length-1;i++){
          const a=cuts[i],b=cuts[i+1];if(b-a<.005)continue;const mid=(a+b)/2;
          const hs=holes.filter(o=>o.lo<mid&&o.hi>mid).map(o=>[o.low,o.high]).sort((p,q)=>p[0]-q[0]);
          let y=yStart;for(const [lo,hi] of hs){if(lo>y+.005){const y0=y;sheet(prof,a,b,()=>y0,()=>lo,pt)}y=Math.max(y,hi)}
          const y1=y;sheet(prof,a,b,()=>y1,topFn,pt);
        }
      }
      // Side walls split by bay to respect per-bay Full / Half / Open enclosure
      for(let bi=0;bi<zs.length-1;bi++){
        const za=bi===0?ext.z0-.03:zs[bi],zb=bi===zs.length-2?ext.z1+.03:zs[bi+1];
        const mL=bayMode("left",bi),mR=bayMode("right",bi);
        if(mL!=="open")wallStrip("left",za,zb,()=>mL==="half"?H*.5:roofY(ext.x0),(z,y,w)=>P(ext.x0-off-w,y,z));
        if(mR!=="open")wallStrip("right",za,zb,()=>mR==="half"?H*.5:roofY(ext.x1),(z,y,w)=>P(ext.x1+off+w,y,z));
      }
      const xA=ext.x0-.03,xB=ext.x1+.03,mF=bayMode("front",0),mBk=bayMode("rear",0);
      if(mF!=="open")wallStrip("front",xA,xB,x=>mF==="half"?H*.5:roofY(Math.max(ext.x0,Math.min(ext.x1,x))),(x,y,w)=>P(x,y,ext.z0-off-w),S.type==="gable"?[W/2]:[]);
      if(mBk!=="open")wallStrip("rear",xA,xB,x=>mBk==="half"?H*.5:roofY(Math.max(ext.x0,Math.min(ext.x1,x))),(x,y,w)=>P(x,y,ext.z1+off+w),S.type==="gable"?[W/2]:[]);
    }
    if(S.roofCladding!=="none"){
      const prof=makeProf(true)[S.roofCladding],lift=.003+prof.amp;
      const planes=S.type==="gable"?[[xLow,W/2,1],[W/2,xHigh,-1]]:[[xLow,xHigh,1]];
      for(const [xa,xb,sg] of planes){
        const tn=Math.tan(S.pitch*Math.PI/180)*sg,nl=Math.hypot(tn,1),nx=-tn/nl,ny=1/nl;
        sheet(prof,zLow,zHigh,()=>xa,()=>xb,(z,x,w)=>P(x+nx*(lift+w),roofY(x)+ny*(lift+w),z));
      }
      if(S.bargeFlashing){
        const top=x=>roofY(x)+.03;
        const strip=(pts,n,at)=>{const V=[],I=[];for(let i=0;i<=n;i++)for(const q of at(i/n)){const p=P(...q);V.push(p.x,p.y,p.z)}
          const k=pts;for(let i=0;i<n;i++)for(let j=0;j<k-1;j++){const a=k*i+j,b=a+k;I.push(a,a+1,b,a+1,b+1,b)}
          const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(V,3));g.setIndex(I);g.computeVertexNormals();
          const m=new THREE.Mesh(g,trimMat);m.castShadow=true;G.clad.add(m)};
        const segs=S.type==="gable"?[[xLow,W/2],[W/2,xHigh]]:[[xLow,xHigh]];
        for(const [z,sg] of [[zLow,-1],[zHigh,1]])for(const [xa,xb] of segs){const n=Math.max(2,Math.ceil((xb-xa)/.25));
          strip(4,n,t=>{const x=xa+(xb-xa)*t,y=top(x),ze=z+sg*.002;return[[x,y-.07,ze],[x,y,ze],[x,y,ze-sg*.06],[x,y-.02,ze-sg*.08]]})}
        for(const [x,sg] of [[xLow,-1],[xHigh,1]]){const y=top(x),xo=x+sg*.002,xi=x-sg*.06;
          strip(4,1,t=>{const z=zLow+(zHigh-zLow)*t;return[[xo,y-.07,z],[xo,y,z],[xi,y,z],[xi,y-.02,z]]})}
        // Gable Ridge Cap
        if(S.type==="gable"){
          const ry=roofY(W/2)+.038,tn=Math.tan(S.pitch*Math.PI/180);
          strip(3,1,t=>{const z=zLow+(zHigh-zLow)*t;return[[W/2-.16,ry-.16*tn,z],[W/2,ry,z],[W/2+.16,ry-.16*tn,z]]});
        }
      }
      // Eaves Gutters & Downpipes
      if(S.gutters){
        const gutterSides=S.type==="gable"?[[xLow,-1],[xHigh,1]]:[[xLow,-1]];
        const gLen=zHigh-zLow;
        for(const [xe,sg] of gutterSides){
          const gy=roofY(xe)-.035,gx=xe+sg*.065;
          const gm=new THREE.Mesh(new THREE.BoxGeometry(.13,.095,gLen),trimMat);
          gm.position.copy(P(gx,gy,(zLow+zHigh)/2));gm.castShadow=true;gm.userData.cadInfo={tag:"GUT",section:"150×100 Box Gutter",lenMm:Math.round(gLen*1000)};G.clad.add(gm);
          for(const zd of [ext.z0+.18,ext.z1-.18]){
            const dp=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,gy,12),trimMat);
            dp.position.copy(P(xe+sg*.05,gy/2,zd));dp.castShadow=true;dp.userData.cadInfo={tag:"DP",section:"Ø80 Downpipe",lenMm:Math.round(gy*1000)};G.clad.add(dp);
          }
        }
      }
    }
  }
  // ---- Structural grids and dimension strings: same style as the timber pole generator ----
  // Dashed grid lines with rounded grid tags at both ends; dimension strings in front of GL-1 and beside GL-A.
  if(grid){scene.remove(grid);grid=null}
  if(S.grids||S.dims){
   grid=new THREE.Group();grid.name="Structural grids and dimensions";root.add(grid);
   const gm=new THREE.LineDashedMaterial({color:0x4a5354,dashSize:.26,gapSize:.14,depthTest:false});
   const dm=new THREE.LineBasicMaterial({color:0x26332b,depthTest:false});
   const ln=(a,b,mat=gm)=>{const o=new THREE.Line(new THREE.BufferGeometry().setFromPoints([a,b]),mat);if(mat===gm)o.computeLineDistances();o.renderOrder=8;grid.add(o)};
   /* grid tags: round bubbles with a red ring; dimension values: small white pills (timber pole designer style) */
   const lbl=(txt,x,y,z,bub)=>{const c=document.createElement("canvas"),cx=c.getContext("2d");
     if(bub){c.width=c.height=128;cx.fillStyle="#ffffff";cx.beginPath();cx.arc(64,64,54,0,Math.PI*2);cx.fill();cx.strokeStyle="#d0575b";cx.lineWidth=8;cx.stroke();
       cx.fillStyle="#3a3a3a";cx.font="600 62px sans-serif";cx.textAlign="center";cx.textBaseline="middle";cx.fillText(txt,64,68)}
     else{c.width=320;c.height=96;cx.fillStyle="#ffffff";cx.beginPath();cx.roundRect(6,10,308,76,38);cx.fill();cx.strokeStyle="#9aa2a3";cx.lineWidth=3;cx.stroke();
       cx.fillStyle="#2a2a2a";cx.font="600 50px sans-serif";cx.textAlign="center";cx.textBaseline="middle";cx.fillText(txt,160,51)}
     const o=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false,transparent:true}));o.position.copy(P(x,y,z));if(bub)o.scale.set(.5,.5,1);else o.scale.set(1.15,.345,1);o.renderOrder=9;grid.add(o)};
   const ex=.9;
   if(S.grids){
    zs.forEach((z,i)=>{ln(P(-ex,.025,z),P(W+ex,.025,z));lbl(String(i+1),-ex-.35,.1,z,1);lbl(String(i+1),W+ex+.35,.1,z,1)});
    for(const [x,n] of [[0,"B"],[W,"A"]]){ln(P(x,.025,-ex),P(x,.025,L+ex));lbl(n,x,.1,-ex-.35,1);lbl(n,x,.1,L+ex+.35,1)}
   }
   if(S.dims){
    const dz=-1.75;for(const x of [0,W])ln(P(x,.04,dz-.2),P(x,.04,dz+.2),dm);ln(P(0,.04,dz),P(W,.04,dz),dm);lbl(`${Math.round(W*1000)} mm`,W/2,.08,dz);
    const dx=W+1.75;zs.forEach((z,i)=>{ln(P(dx-.2,.04,z),P(dx+.2,.04,z),dm);if(i){ln(P(dx,.04,zs[i-1]),P(dx,.04,z),dm);lbl(`${Math.round(S.bays[i-1]*1000)}`,dx,.08,(zs[i-1]+z)/2)}});
    lbl(`${Math.round(L*1000)} mm`,dx+.85,.08,L/2);
   }
  }
  
  const R=Math.max(W,L)*.8+6;Object.assign(sun.shadow.camera,{left:-R,right:R,top:R,bottom:-R,near:1,far:160});sun.shadow.camera.updateProjectionMatrix();
  sun.position.set(R*.9,R*1.5,R*.7);sun.target.position.set(0,0,0);
  applyLook();

  tgt.set(0,H/2,0);cam.ref=Math.max(W,L);
  // UI sync
  ["W","H","pitch","gsp","psp"].forEach(k=>{$("v-"+k).textContent=S[k];$("r-"+k).value=S[k]});
  document.querySelectorAll("#type button").forEach(b=>b.classList.toggle("on",b.dataset.v===S.type));
  document.querySelectorAll("#system button").forEach(b=>b.classList.toggle("on",b.dataset.v===S.system));
  const apex=tp.reduce((m,p)=>Math.max(m,p[1]),0);
  let kg=0,unknown=0;GROUPS.forEach(([k])=>{kg+=sched[k].kg;unknown+=sched[k].unknown});
  if($("stats"))$("stats").innerHTML=[["Frames",zs.length],["Length",L.toFixed(1)+" m"],["Apex",apex.toFixed(2)+" m"],["Steel",(unknown?"Partial ":"")+Math.round(kg)+" kg"],["Area",(W*L).toFixed(0)+" m²"],["Steel/m²",(unknown?"Partial ":"")+(kg/(W*L)).toFixed(1)+" kg"]].map(([a,b])=>`<div><small>${a}</small><b>${b}</b></div>`).join("");
  syncOverallUI();
  $("baytotal").textContent=`${S.bays.length} bays · ${L.toFixed(1)} m total · ${zs.length} frames`;
  const names={col:col[0],raf:raf[0],post:post[0],girt:gir[0],pur:pur[0],eave:(SEC.c.filter(x=>x[2]<=.15)[S.eaveIndex]||SEC.c[1])[0],conn:"schematic",brace:"Strap 50×0.95",foot:"F1"};
  // Tagged member schedule: single and paired portals are distinct types.
  const tagged={};
  for(const m of LAST.members){
    if(!m.tag)continue;
    const a=m.start,b=m.end;
    const length=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])/1000;
    const key=m.tag+"|"+m.section;
    if(!tagged[key])tagged[key]={tag:m.tag,section:m.section,qty:0,len:0,kg:0,unknown:false,paired:m.backToBack};
    const t=tagged[key];t.qty+=m.quantity;t.len+=length*m.quantity;
    if(m.massKgPerM==null)t.unknown=true;else t.kg+=length*m.quantity*m.massKgPerM;
  }
  const order={C1:0,C2:1,R1:2,R2:3,G1:4,P1:5,EP1:6};
  $("sched").innerHTML="<tr><th>Tag / Section</th><th>Qty</th><th>Metres</th><th>kg</th></tr>"+
    Object.values(tagged).sort((a,b)=>(order[a.tag]??99)-(order[b.tag]??99)).map(t=>
    `<tr><td><b>${t.tag}</b><br><span style="color:var(--muted)">${t.paired?"2 × ":""}${t.section}</span></td><td>${t.qty}</td><td>${t.len.toFixed(1)}</td><td>${t.unknown?"N/A":t.kg.toFixed(1)}</td></tr>`).join("")+
    (S.foundation.show?`<tr><td><b>F1</b><br><span style="color:var(--muted)">${S.foundation.pad} × ${S.foundation.pad} × ${S.foundation.depth} mm · ${S.foundation.shape} footing</span></td><td>${zs.length*2}</td><td>—</td><td>—</td></tr>`:"")+(S.foundation.showSlab?`<tr><td><b>Slab</b><br><span style="color:var(--muted)">${Math.round(overallDims().width)} × ${Math.round(overallDims().length)} × ${S.foundation.slab} mm · concrete slab</span></td><td>1</td><td>—</td><td>—</td></tr>`:"");
  GROUPS.forEach(([k])=>chips[k].querySelector("b").textContent=k==="clad"?"":sched[k].qty);
}

// ---- 3D orbit controls ----
const tgt=new THREE.Vector3(),pan=new THREE.Vector3(),cam={theta:.75,phi:1.1,dist:26,ref:10};   // pan: right-drag / shift-drag offset, kept across rebuilds
function place(){
  cam.phi=Math.max(.02,Math.min(Math.PI-.04,cam.phi));cam.dist=Math.max(3,Math.min(140,cam.dist));
  const T=tgt.clone().add(pan);
  const pos=new THREE.Vector3(T.x+cam.dist*Math.sin(cam.phi)*Math.sin(cam.theta),T.y+cam.dist*Math.cos(cam.phi),T.z+cam.dist*Math.sin(cam.phi)*Math.cos(cam.theta));
  perspCam.position.copy(pos);perspCam.up.set(0,1,0);perspCam.lookAt(T);
  const w=stage.clientWidth||1,h=stage.clientHeight||1,asp=w/h,fr=cam.dist*.48;
  orthoCam.left=-fr*asp;orthoCam.right=fr*asp;orthoCam.top=fr;orthoCam.bottom=-fr;orthoCam.updateProjectionMatrix();
  orthoCam.position.copy(pos);orthoCam.up.set(0,1,0);orthoCam.lookAt(T);
}
const ptrs=new Map();let pinch=0;const cv=renderer.domElement;
let panning=false;
cv.addEventListener("contextmenu",e=>e.preventDefault());
cv.addEventListener("dblclick",()=>{pan.set(0,0,0)});
cv.addEventListener("pointerdown",e=>{cv.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,[e.clientX,e.clientY]);panning=e.button===2||e.shiftKey});
cv.addEventListener("pointerup",e=>{ptrs.delete(e.pointerId);pinch=0});
cv.addEventListener("pointermove",e=>{
  if(!ptrs.has(e.pointerId))return;
  const [px,py]=ptrs.get(e.pointerId);ptrs.set(e.pointerId,[e.clientX,e.clientY]);
  if(ptrs.size===1&&panning){const k=cam.dist*.0011,r=new THREE.Vector3().setFromMatrixColumn(camera.matrix,0),u=new THREE.Vector3().setFromMatrixColumn(camera.matrix,1);
    pan.addScaledVector(r,-(e.clientX-px)*k).addScaledVector(u,(e.clientY-py)*k)}
  else if(ptrs.size===1){cam.theta-=(e.clientX-px)*.007;cam.phi-=(e.clientY-py)*.007}
  else if(ptrs.size===2){const [a,b]=[...ptrs.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)cam.dist*=pinch/d;pinch=d}
});
cv.addEventListener("wheel",e=>{e.preventDefault();cam.dist*=1+e.deltaY*.001},{passive:false});
function resize(){const w=stage.clientWidth,h=stage.clientHeight;renderer.setSize(w,h,false);perspCam.aspect=w/h;perspCam.updateProjectionMatrix();place()}
new ResizeObserver(resize).observe(stage);
window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change",()=>setTimeout(build,50));
(function loop(){place();renderer.render(scene,camera);requestAnimationFrame(loop)})();
function initCladding(){[["c-roof","roofCladding"],["c-wall","wallCladding"]].forEach(([id,k])=>{const el=$(id);el.value=S[k];el.onchange=()=>{S[k]=el.value;build()}});const b=$("c-barge");b.checked=S.bargeFlashing;b.onchange=()=>{S.bargeFlashing=b.checked;build()}}
bayRows();initOpeningControls();initOverallUI();initCladding();build();cam.dist=cam.ref*1.6+6;resize();

