'use strict';
/* =====================================================================
   COLD ROLLED STEEL SHED — 2D DRAWING SET  (companion to src/generator.html)
   Geometry below mirrors the generator's build(): same datums, set-out rules,
   section envelopes, opening framing, girt cutting and bracing.
   The generator works in metres; everything here is in millimetres.
   x = across the span (x=0 is the LEFT wall = GL-B, x=W is the RIGHT wall = GL-A),
   z = along the building (z=0 is the FRONT gable = GL-1), y = up from slab top (datum ±0).
   ===================================================================== */
let SCALE=50;                          // paper mm = model mm / scale denominator

/* ==== SECTION CATALOGUE — identical to src/generator.html ====
   [designation, flange width m, depth m, kg/m or null, profile, thickness m, lip m (, crown m, leg spacing m)] */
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
const EAVE_LIST=SEC.c.filter(x=>x[2]<=.15);
const memberSections=()=>({col:SEC.c,raf:SEC.c,gir:HST,pur:HST});   // cold rolled: Metalcraft MC portals, MS Top Hat girts and purlins
/* identical to the 3D generator's starting settings (metres, catalogue indices) */
const FACTORY={colTops:null,postIndex:1,roofCladding:"none",wallCladding:"none",roofMaterial:"colorsteel",wallMaterial:"colorsteel",roofColour:"",wallColour:"",trimColour:"",doorColour:"",cladGauge:"0.40",bargeFlashing:true,system:"cold",type:"gable",W:10,H:4,pitch:11,bays:[5,5,5,5],gsp:1.0,psp:1.0,col:11,raf:11,gir:3,pur:7,endposts:true,gableflush:false,brace:true,braceBays:{},doors:[],windows:[],rollers:[],foundation:{show:true,showSlab:true,slab:100,offset:0,pad:1000,depth:1000,shape:"square"},grids:true,dims:true,galv:true,frames:[],focusFrame:null,eaves:true,eaveIndex:1,connections:false,overallLock:false,overallTargetW:null,overallTargetL:null};
const LIVE_KEY='cold-rolled-shed-live-v1';
const clone=o=>JSON.parse(JSON.stringify(o));
const OPEN_DEF={door:{enabled:true,wall:'left',bay:0,height:2040,width:820,offset:0},window:{enabled:true,wall:'left',bay:0,height:1200,width:1200,sill:900,offset:0},roller:{enabled:true,wall:'front',bay:0,height:3000,width:3000,offset:0}};
const WALL_TAG={left:'B',right:'A',front:'GL1',rear:'GLN'};
/* Overall footprint (same rule as the generator): width uses the column depth, length the column flange width */
/* end frames may be a back-to-back pair: the end girts, footprint and slab sit off the real outside column face */
const endHalfM=(S,i,c)=>{const ss=memberSections(S),p=ss.col[Math.min(S.postIndex??1,ss.col.length-1)],h=(S.system!=='hot'&&(S.frames||[])[i]==='double'&&c[4]==='mc')?c[1]+Math.max((c[5]||0)/2,pairPlateMM(S)/1000):c[1]/2;return S.endposts&&S.W>6?Math.max(h,p[1]/2):h};   // end-wall mullions wider than the column flange push the end girts out too
/* each C of a back-to-back pair sits one plate thickness off the frame centre plane when standard
   haunch / apex plates sit between the webs (otherwise half a web thickness) — mm, set by buildModel */
let PAIR_PLATE_MM=0;
const pairPlateMM=S=>S&&S.system!=='hot'&&S.brackets&&(S.brackets.L||S.brackets.R||S.brackets.apex)?(S.brackets.T||3):0;
function footprintOffsets(S){const ss=memberSections(S),c=ss.col[S.col]||ss.col[0],g=ss.gir[S.gir]||ss.gir[0];return{width:c[2]+2*g[2],length:endHalfM(S,0,c)+endHalfM(S,S.bays.length,c)+(S.gableflush?0:2*g[2])}}
function overallDims(S){const o=footprintOffsets(S);return{width:(S.W+o.width)*1000,length:(S.bays.reduce((a,b)=>a+b,0)+o.length)*1000}}
const stripPriv=o=>{const r={...o};for(const k of Object.keys(r))if(k[0]==='_')delete r[k];delete r.vis;return r};

function normalise(raw){
  const S=clone(FACTORY);raw=raw&&typeof raw==='object'?raw:{};
  for(const k of Object.keys(FACTORY)){
    if(!Object.prototype.hasOwnProperty.call(raw,k))continue;const f=FACTORY[k],v=raw[k];
    if(f===null){if(v===null||Number.isFinite(v))S[k]=v}
    else if(Array.isArray(f)){if(Array.isArray(v))S[k]=clone(v)}
    else if(v!==null&&typeof f===typeof v)S[k]=clone(v);
  }
  S.foundation={...FACTORY.foundation,...(raw.foundation&&typeof raw.foundation==='object'?raw.foundation:{})};
  for(const k of ['slab','pad','depth'])S.foundation[k]=Number.isFinite(+S.foundation[k])?+S.foundation[k]:FACTORY.foundation[k];
  S.foundation.shape=S.foundation.shape==='round'?'round':'square';
  S.system='cold';S.type=S.type==='skillion'?'skillion':'gable';
  S.bays=S.bays.map(Number).filter(b=>Number.isFinite(b)&&b>=.5).slice(0,14);if(!S.bays.length)S.bays=[5];
  for(const k of ['W','H','pitch','gsp','psp'])if(!Number.isFinite(+S[k]))S[k]=FACTORY[k];else S[k]=+S[k];
  S.gsp=Math.max(.3,S.gsp);S.psp=Math.max(.3,S.psp);S.pitch=Math.max(.5,Math.min(45,S.pitch));
  const ss=memberSections(S);for(const k of ['col','raf','gir','pur'])S[k]=Math.max(0,Math.min(ss[k].length-1,Math.round(+S[k]||0)));
  S.postIndex=Math.max(0,Math.min(ss.col.length-1,Math.round(Number.isFinite(+S.postIndex)?+S.postIndex:1)));
  /* column tops from the standard haunch brackets (bracket top a set height above the rafter's top corner at the column face) */
  S.colTops=null;
  if(typeof CONNECTIONS!=='undefined'){const d=Math.round(ss.col[S.col][2]*1000),tn=Math.tan(S.pitch*Math.PI/180),hb=pos=>CONNECTIONS.haunch.find(c=>c.depth===d&&Math.abs(c.pitch-S.pitch)<.51&&c.pos===pos);
    const lo=hb('lower'),up=S.type==='skillion'?hb('upper'):lo,face=d/2000;
    if(lo)S.colTops={B:S.H+face*tn+lo.plateTopAboveRafterTop/1000,A:up?(S.type==='skillion'?S.H+(S.W-face)*tn:S.H+face*tn)+up.plateTopAboveRafterTop/1000:null}}
  /* standard portal brackets for the 3D model and the pair spacing (HB haunch, APB apex, SED base) */
  S.brackets=null;
  if(typeof CONNECTIONS!=='undefined'&&S.system!=='hot'){
    const cs=ss.col[S.col],rs=ss.raf[S.raf];
    if(cs[4]==='mc'&&rs[4]==='mc'){
      const d=Math.round(cs[2]*1000),dr=Math.round(rs[2]*1000),near=c=>Math.abs(c.pitch-S.pitch)<.51,cp=o=>o?JSON.parse(JSON.stringify(o)):null;
      const hb=pos=>dr===d?CONNECTIONS.haunch.find(c=>c.depth===d&&near(c)&&c.pos===pos)||null:null;
      const lo=hb('lower'),hi=S.type==='skillion'?hb('upper'):lo,ap=S.type==='gable'?CONNECTIONS.apex.find(c=>c.depth===dr&&near(c))||null:null;
      const withGeo=(o,kind)=>{if(!o)return null;const r=cp(o),q=typeof BRACKET_GEO!=='undefined'&&BRACKET_GEO[kind][o.mark];if(q)r.geo=cp(q);return r};
      const ba=CONNECTIONS.base.find(c=>c.depth===d)||null;
      if(lo||hi||ap||ba)S.brackets={T:CONNECTIONS.plateThickness||3,L:withGeo(lo,'haunch'),R:withGeo(hi,'haunch'),apex:withGeo(ap,'apex'),base:ba?{...cp(ba),D:75,H:75,anc:35}:null};
    }
  }
  S.eaveIndex=Math.max(0,Math.min(EAVE_LIST.length-1,Math.round(+S.eaveIndex||0)));
  const n=S.bays.length+1;
  S.frames=Array.from({length:n},(_,i)=>S.frames[i]==='double'||S.frames[i]==='single'?S.frames[i]:(i>0&&i<n-1?'double':'single'));
  for(const [k,kind] of [['doors','door'],['windows','window'],['rollers','roller']])
    S[k]=(S[k]||[]).filter(o=>o&&typeof o==='object').map(o=>{const r={...OPEN_DEF[kind],...o};for(const q of ['height','width','offset','sill'])if(q in r)r[q]=Number(r[q])||0;r.bay=Math.max(0,Math.min(S.bays.length-1,Math.floor(+r.bay||0)));if(!WALL_TAG[r.wall])r.wall=OPEN_DEF[kind].wall;r.enabled=r.enabled!==false;return r});
  if(!S.braceBays||typeof S.braceBays!=='object'||Array.isArray(S.braceBays))S.braceBays={};
  // overall lock — the generator's enforceOverall()
  if(S.overallLock&&Number.isFinite(S.overallTargetW)&&Number.isFinite(S.overallTargetL)){
    const o=footprintOffsets(S),tW=S.overallTargetW/1000-o.width,tL=S.overallTargetL/1000-o.length;
    if(tW>=4&&tW<=30&&tL>=S.bays.length*2){S.W=tW;const cur=S.bays.reduce((a,b)=>a+b,0);S.bays=S.bays.map(b=>b*tL/cur)}
    else S._lockFail=true;
  }
  return S;
}

/* ---------------------------------------------------------------------
   SECTION PROFILES (mm) — drawn from the manufacturers' section drawings
   · Metalcraft MC Section Geometry (Dec 2025): depth, flange, lip, BMT; inside bends R4 (MC 100–300), R5 (MC 350–400)
   · MS Top Hats Section Geometry: crown / foot / overall widths, 45° foot lips 10 high, 5 x 3 web step,
     crown ribs, R3 bends (MS 100 step height scaled from the drawing — not dimensioned)
   · Steel & Tube HST Purlins & Girts Design Guide (Jan 2026, p22): profile I plain lip; profile II lip return q
     + one web stiffener; profile III lip return + two web stiffeners (b1, d1, d2, d3). HST bend radius is not
     published — 1.5 x BMT (min 2) is assumed.
   Each profile is a centreline path with filleted bends, thickened to the BMT. Envelopes (overall depth and
   width) are unchanged, so member set-out still matches the 3D generator exactly.
   --------------------------------------------------------------------- */
function secMM(s){return{name:s[0],w:s[1]*1000,d:s[2]*1000,kg:s[3],prof:s[4],t:(s[5]||Math.min(.008,s[2]*.04))*1000,lip:(s[6]||0)*1000,crown:(s[7]||s[2]*.43)*1000,leg:(s[8]||s[1]*.55)*1000}}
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
function profilePts(c){
  const key=c.name+'|'+c.prof;if(PROFILE_CACHE[key])return PROFILE_CACHE[key];
  const {w,d,t}=c,h=d/2;let P;
  if(c.prof==='mc'||c.prof==='lipped'){const ri=c.prof==='mc'?(d>=350?5:4):Math.max(2,1.5*t);P=thicken(filletPath(cPath(c),ri+t/2),t)}
  else if(c.prof==='hat')P=thicken(filletPath(hatPath(c),3+t/2),t);
  else{const b=w/2,tw=Math.max(4,t*1.5);P=[[-b,-h],[b,-h],[b,-h+t],[tw/2,-h+t],[tw/2,h-t],[b,h-t],[b,h],[-b,h],[-b,h-t],[-tw/2,h-t],[-tw/2,-h+t],[-b,-h+t]]}
  return PROFILE_CACHE[key]=P;
}
/* single C: overall width centred on the member line (mirrored = opens the other way); pair = two Cs web to web */
function ringsOf(c,o={}){
  const base=profilePts(c);
  if(o.double&&c.prof==='mc')return[1,-1].map(s=>base.map(([u,v])=>[s*(u+Math.max(c.t/2,PAIR_PLATE_MM)),v]));
  if(c.prof==='mc'||c.prof==='lipped')return[base.map(([u,v])=>[o.mirror?c.w/2-u:u-c.w/2,v])];
  return[base];
}
const vsub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],vadd=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],vmul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],
  vdot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],vcross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
  vlen=a=>Math.hypot(a[0],a[1],a[2]),vunit=a=>{const l=vlen(a)||1;return vmul(a,1/l)};
/* member basis exactly as the generator: section Y = depth (towards the normal), Z along the member, X = Y x Z (flange width) */
function frameOf(a,b,normal){
  const z=vunit(vsub(b,a));let y=vsub(normal,vmul(z,vdot(normal,z)));
  if(vlen(y)<.5)y=vsub([0,1,0],vmul(z,z[1]));y=vunit(y);
  const x=vunit(vcross(y,z));y=vunit(vcross(z,x));return{x,y,z};
}
/* cross-section rings (3D points through the member mid-point) */
function solid(a,b,c,normal,o={}){const F=frameOf(a,b,normal),mid=vmul(vadd(a,b),.5);return ringsOf(c,o).map(r=>r.map(([u,v])=>vadd(mid,vadd(vmul(F.x,u),vmul(F.y,v)))))}

/* ---------------------------------------------------------------------
   MEMBER MODEL
   t:'ext' — outline(s) 'polys' in the x-y plane extruded from z0 to z1 (columns, rafters, purlins, side girts, eaves, posts)
   t:'box' — axis-aligned envelope (end-wall girts, end-wall heads and sills, slab)
   vertical members also carry 'plan' outlines in (x,z) for the plan cut
   --------------------------------------------------------------------- */
function buildModel(S){
  PAIR_PLATE_MM=pairPlateMM(S);
  const ss=memberSections(S),col=secMM(ss.col[S.col]),raf=secMM(ss.raf[S.raf]),gir=secMM(ss.gir[S.gir]),pur=secMM(ss.pur[S.pur]);
  const eav=secMM(EAVE_LIST[S.eaveIndex]||SEC.c[1]),post=secMM(ss.col[Math.min(S.postIndex??1,ss.col.length-1)]),jamb=secMM(SEC.c.find(x=>x[0]==='MC 100/16')||SEC.c[0]);
  const W=S.W*1000,H=S.H*1000,rad=S.pitch*Math.PI/180,t=Math.tan(rad),cosP=Math.cos(rad),gable=S.type==='gable';
  const hAt=x=>gable?H+Math.min(x,W-x)*t:H+x*t;
  const zs=[0];S.bays.forEach(b=>zs.push(zs.at(-1)+b*1000));const L=zs.at(-1),n=zs.length,nb=n-1;
  const tp=gable?[[0,H],[W/2,H+W/2*t],[W,H]]:[[0,H],[W,H+W*t]];
  const mem=[],openings=[],straps=[],pads=[],warnings=[],opStatus={door:[],window:[],roller:[]};
  /* purlin setback along the slope: 200 at the apex; at an eave, enough that no part of the real purlin profile
     passes over the square-cut column (inside column face + 5) — never less than 200 */
  const purPts=ringsOf(pur)[0],sinP=Math.sin(rad);
  const eaveSet=k=>{let m=Infinity;for(const [u,v] of purPts)m=Math.min(m,-cosP*Math.abs(u)+k*(v+pur.d/2));return Math.max(200,Math.ceil((col.d/2+5-m)/cosP/5)*5)};
  const eaveSetL=eaveSet(-sinP),eaveSetR=eaveSet(gable?-sinP:sinP);
  const purEnds=(i,len)=>{const a=Math.min(i===0?eaveSetL:200,len/3),b=Math.min(i===tp.length-2?eaveSetR:200,len/3);return[a,len-b]};
  const add=m=>{if(m.t==='ext'){const P=m.polys.flat();m.x0=Math.min(...P.map(p=>p[0]));m.x1=Math.max(...P.map(p=>p[0]));m.y0=Math.min(...P.map(p=>p[1]));m.y1=Math.max(...P.map(p=>p[1]))}m.i=mem.length;mem.push(m);return m};
  /* girt runs shorter than 1 m are left out (same rule as the 3D generator) */
  const MIN_GIRT=1000-1e-6;
  /* every framing member is a square-ended prism: keep its true 3D section rings at mid-length, axis and half length
     so plans and sections can draw the visible fold lines (flanges, lips, top-hat legs / feet) */
  const prism=(a,b,c,R)=>({ax:vunit(vsub(b,a)),half:vlen(vsub(b,a))/2,rings:R,t:c.t});
  const alongZ=(k,tag,c,a,b,normal,o={},ex={})=>{if(k==='girt'&&Math.abs(b[2]-a[2])<MIN_GIRT)return null;const R=solid(a,b,c,normal,o);
    return add({t:'ext',k,tag,sec:c,double:false,prof:true,polys:R.map(r=>r.map(p=>[p[0],p[1]])),z0:Math.min(a[2],b[2]),z1:Math.max(a[2],b[2]),len:Math.abs(b[2]-a[2]),pr:prism(a,b,c,R),...ex})};
  const alongX=(k,tag,c,a,b,normal,o={},ex={})=>{if(k==='girt'&&Math.abs(b[0]-a[0])<MIN_GIRT)return null;const R=solid(a,b,c,normal,o).flat(),ys=R.map(p=>p[1]),zz=R.map(p=>p[2]);
    return add({t:'box',k,tag,sec:c,double:false,x0:Math.min(a[0],b[0]),x1:Math.max(a[0],b[0]),y0:Math.min(...ys),y1:Math.max(...ys),z0:Math.min(...zz),z1:Math.max(...zz),len:Math.abs(b[0]-a[0]),pr:prism(a,b,c,solid(a,b,c,normal,o)),...ex})};
  const vertical=(k,tag,c,a,b,normal,o={},ex={})=>{const R=solid(a,b,c,normal,o),plan=R.map(r=>r.map(p=>[p[0],p[2]])),P=plan.flat(),xs=P.map(p=>p[0]),zz=P.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs);
    return add({t:'ext',k,tag,sec:c,double:!!(o.double&&c.prof==='mc'),plan,polys:[[[x0,a[1]],[x1,a[1]],[x1,b[1]],[x0,b[1]]]],z0:Math.min(...zz),z1:Math.max(...zz),len:b[1]-a[1],pr:o.noPrism?null:prism(a,b,c,R),...ex})};

  /* portal columns + rafters (all square cut; columns 30 below the eaves C top; rafters butt the inside column face) */
  const ssC=memberSections(S)[ 'col'][S.col],eh0=endHalfM(S,0,ssC)*1000,ehN=endHalfM(S,nb,ssC)*1000,flush=S.gableflush;
  /* columns run up to the top of the eaves C (purlin crown line at the wall plane) when eaves purlins are on */
  const eWallOff=col.d/2+gir.d,eCrown=pur.d/cosP,roofY=x=>hAt(x)+eCrown;
  /* square-cut columns: flat top 30 below the top of the eaves C purlin (no rake, no chamfer) */
  const COL_TOP_DROP=30;
  const colTop={B:S.eaves?roofY(-eWallOff)-COL_TOP_DROP:H,A:S.eaves?roofY(W+eWallOff)-COL_TOP_DROP:hAt(W)};
  /* with a standard haunch bracket the column is cut flush with the bracket top, as in the standard details */
  if(S.colTops){if(S.colTops.B!=null)colTop.B=S.colTops.B*1000;if(S.colTops.A!=null)colTop.A=S.colTops.A*1000}
  /* purlins and eaves C run to the OUTSIDE face of the end rafters (single C or back-to-back pair) */
  const rafOut=i=>(S.system==='cold'&&S.frames[i]==='double'&&raf.prof==='mc')?raf.w+Math.max(raf.t/2,PAIR_PLATE_MM):raf.w/2,zE0=-rafOut(0),zE1=L+rafOut(n-1);
  /* first / last roof purlin outlines, used to check the square column tops for clashes */
  const purRects=[];
  for(let i=0;i<tp.length-1;i++){const [ax,ay]=tp[i],[bx,by]=tp[i+1],len=Math.hypot(bx-ax,by-ay),ux=(bx-ax)/len,uy=(by-ay)/len,[first,last]=purEnds(i,len),iv=Math.max(1,Math.ceil((last-first)/(S.psp*1000)));
    for(const d of [first,last]){const x=ax+ux*d,y=ay+uy*d,c=[x-uy*pur.d/2,y+ux*pur.d/2],T=[ux,uy],N=[-uy,ux];
      purRects.push(purPts.map(([u,v])=>[c[0]+T[0]*u+N[0]*v,c[1]+T[1]*u+N[1]*v]))}void iv}
  const lowerAt=(P,x)=>{let m=Infinity;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];if((a[0]-x)*(b[0]-x)<=0&&Math.abs(b[0]-a[0])>1e-9)m=Math.min(m,a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]))}return m};
  const colTopFn=(xc,top,sg)=>{const xo=xc+sg*col.d/2,xi=xc-sg*col.d/2,f=x=>Math.min(top,...purRects.map(P=>lowerAt(P,x)-3));
    const xs=[xi,...purRects.flat().map(p=>p[0]).filter(x=>(x-xo)*(xi-x)>=0)];for(let k=1;k<20;k++)xs.push(xo+(xi-xo)*k/20);
    const y0=f(xo);let s=0;for(const x of xs){const r=(f(x)-y0)/Math.abs(x-xo);if(r<s)s=r}
    if(y0>=top-1e-6&&s>-1e-9)return null;return x=>y0+s*Math.abs(x-xo)};
  /* columns are never raked: report a clash with a roof purlin instead of cutting the column */
  for(const [xc,top,sg,gx] of [[0,colTop.B,-1,'B'],[W,colTop.A,1,'A']]){const xo=xc+sg*col.d/2,xi=xc-sg*col.d/2;
    let clash=false;for(let k=0;k<=20;k++){const x=xo+(xi-xo)*k/20;if(purRects.some(P=>lowerAt(P,x)<top))clash=true}
    if(clash)warnings.push(`Grid ${gx} column top clashes with the first roof purlin - increase the purlin setback or reduce the column depth.`)}
  const colRake={B:null,A:null};
  zs.forEach((z,i)=>{
    const dbl=S.system==='cold'&&S.frames[i]==='double',endSingle=i===0&&!dbl;
    for(const [x,top,gx] of [[0,colTop.B,'B'],[W,colTop.A,'A']]){
      const m=vertical('col',dbl?'C2':'C1',col,[x,0,z],[x,top,z],[1,0,0],{double:dbl,mirror:endSingle},{frame:i,gx,gz:i+1,x,z,top});
      const f=colRake[gx];if(f){const xa=m.x0,xb=m.x1;m.polys=[[[xa,0],[xb,0],[xb,f(xb)],[xa,f(xa)]]];m.raked=true;m.y1=Math.max(f(xa),f(xb))}
    }
    for(let j=0;j<tp.length-1;j++){
      /* square-cut rafter: top face on the roof datum, ends perpendicular to the rafter axis.
         Each end's leading corner butts the inside column face (eave) or the opposing rafter (apex, bottom corners meet). */
      const A=tp[j],B=tp[j+1],ln=Math.hypot(B[0]-A[0],B[1]-A[1]),ux=(B[0]-A[0])/ln,uy=(B[1]-A[1])/ln,nx=-uy,ny=ux,d=raf.d;
      const xb=j===0?col.d/2:A[0],xe=j===tp.length-2?W-col.d/2:B[0];
      const s0=(xb-A[0]-Math.min(0,uy*d))/ux,s1=(xe-A[0]-Math.max(0,uy*d))/ux;
      const top=s=>[A[0]+ux*s,A[1]+uy*s],bot=s=>[A[0]+ux*s-nx*d,A[1]+uy*s-ny*d];
      // rafter section X runs along -z, so the flange extents mirror about the frame line
      const xs=ringsOf(raf,{double:dbl,mirror:!dbl&&!endSingle}).flat().map(p=>p[0]);
      add({t:'ext',k:'raf',tag:dbl?'R2':'R1',sec:raf,double:dbl&&raf.prof==='mc',frame:i,seg:j,
        polys:[[top(s0),top(s1),bot(s1),bot(s0)]],z0:z-Math.max(...xs),z1:z-Math.min(...xs),len:s1-s0,squareCut:true,
        pr:(()=>{const a3=[top(s0)[0]-nx*d/2,top(s0)[1]-ny*d/2,z],b3=[top(s1)[0]-nx*d/2,top(s1)[1]-ny*d/2,z];return prism(a3,b3,raf,solid(a3,b3,raf,[nx,ny,0],{double:dbl,mirror:!dbl&&!endSingle}))})()});
    }
    if(S.foundation.show)for(const x of [0,W])pads.push({x,z,frame:i,pad:Math.max(300,S.foundation.pad),depth:Math.max(200,S.foundation.depth),shape:S.foundation.shape});
  });

  /* eaves C purlins: web back face on the outside girt face, top level with the roof purlin crown line */
  if(S.eaves){
    const wallOff=col.d/2+gir.d,crownDrop=pur.d/cosP;
    for(const x of [0,W]){const left=x===0,back=left?-wallOff:W+wallOff,xc=back+(left?1:-1)*eav.w/2,yTop=hAt(back)+crownDrop,yc=yTop-eav.d/2;
      for(let b=0;b<nb;b++)alongZ('eave','EP1',eav,[xc,yc,b===0?zE0:zs[b]],[xc,yc,b===nb-1?zE1:zs[b+1]],[0,1,0],{mirror:!left},{side:left?'B':'A',bay:b})}
  }

  /* girt levels: first centreline 150 above datum, evenly spaced to 150 below the eave */
  const gsp=S.gsp*1000,girtStart=150,girtTop=Math.max(girtStart,H-150),gi=Math.max(1,Math.ceil((girtTop-girtStart)/gsp));
  const girtLevels=Array.from({length:gi+1},(_,i)=>girtStart+(girtTop-girtStart)*i/gi);
  const clearance=raf.d/cosP,apex=hAt(W/2);
  const gableTop=Math.max(girtTop,apex-clearance-gir.d/2),gableExtra=[];
  if(gable&&gableTop>girtTop+1e-3){const k=Math.max(1,Math.ceil((gableTop-girtTop)/gsp));for(let i=1;i<=k;i++)gableExtra.push(girtTop+(gableTop-girtTop)*i/k)}
  const highWallTop=Math.max(girtTop,hAt(W)-clearance-gir.d/2),highExtra=[];
  if(!gable&&highWallTop>girtTop+1e-3){const k=Math.max(1,Math.ceil((highWallTop-girtTop)/gsp));for(let i=1;i<=k;i++)highExtra.push(girtTop+(highWallTop-girtTop)*i/k)}
  const off=col.d/2+gir.d/2;
  const nPost=S.endposts&&W>6000?Math.ceil(W/4500)-1:0,px=[];for(let i=1;i<=nPost;i++)px.push(W*i/(nPost+1));

  /* openings — same validity rules and messages as the generator */
  const openingList=[];
  for(const kind of ['door','window','roller']){
    (kind==='roller'?S.rollers:S[kind+'s']).forEach((cfg,index)=>{
      const side=cfg.wall==='left'||cfg.wall==='right',bay=Math.max(0,Math.min(nb-1,Math.floor(cfg.bay)));
      const range=side?[zs[bay],zs[bay+1]]:[0,W],u=(range[0]+range[1])/2+cfg.offset;
      const width=cfg.width,low=kind==='window'?cfg.sill:0,high=low+cfg.height,lo=u-width/2,hi=u+width/2;
      const roofLimit=side?H:Math.min(hAt(lo),hAt(hi)),topGirt=girtLevels.find(y=>y>high+1e-4);
      const cap=side?topGirt:Math.min(topGirt??Infinity,hAt(lo)-clearance,hAt(hi)-clearance);
      let valid=cfg.enabled&&Number.isFinite(lo)&&Number.isFinite(hi)&&width>0&&cfg.height>0&&low>=0&&lo>range[0]+50&&hi<range[1]-50&&high<roofLimit-50&&Number.isFinite(cap)&&cap>high+25;
      const cutLow=kind==='window'?low-jamb.w-gir.w/2:low;
      const o={kind,cfg,index,side,bay,lo,hi,low,high,cap,valid,topGirt,cutLow};
      if(valid&&openingList.some(p=>p.valid&&p.cfg.wall===cfg.wall&&lo<p.hi&&p.lo<hi&&low<p.high&&p.low<high)){o.valid=false;o.reason='Overlaps another opening on this wall'}
      openingList.push(o);
      const msg=!cfg.enabled?'Disabled':!o.valid?(o.reason||'Opening does not fit this wall, bay or roof height'):`${cfg.width} × ${cfg.height} mm; ${cfg.wall}${side?', bay '+(bay+1):''}; framing top +${Math.round(cap)} mm`;
      opStatus[kind][index]=msg;
      const label=kind==='door'?'PA door':kind==='roller'?'Roller door':'Window';
      if(cfg.enabled&&!o.valid)warnings.push(`${label} ${index+1} (${cfg.wall} wall${side?', bay '+(bay+1):''}): ${o.reason||'does not fit this wall, bay or roof height'} — not drawn.`);
      if(o.valid)openings.push({wall:WALL_TAG[cfg.wall],typ:kind==='door'?'pa':kind,a:lo,b:hi,y0:low,y1:high,lo:range[0],hi:range[1],w:width,side,bay,cap});
    });
  }
  const cutGirtSegments=(start,end,wall,bay,y)=>{let segs=[[start,end]];
    for(const o of openingList){if(!o.valid||o.cfg.wall!==wall||(o.side&&o.bay!==bay))continue;if(y<o.cutLow-1e-4||y>o.high+1e-4)continue;
      const lo=o.lo-jamb.w,hi=o.hi+jamb.w;   // girts stop at the outer face of each jamb
      const next=[];for(const [a,b] of segs){if(hi<=a||lo>=b){next.push([a,b]);continue}if(lo>a+1e-3)next.push([a,lo]);if(hi<b-1e-3)next.push([hi,b])}segs=next}
    return segs};

  /* side-wall girts: Top Hat feet bear on the outside column face; end bays reach the outer column flange */
  const sideGirt=(side,y)=>{const x=side==='left'?-off:W+off;
    for(let b=0;b<nb;b++)for(const [a,c] of cutGirtSegments(zs[b],zs[b+1],side,b,y))if(c-a>1e-3){
      const start=a-(b===0&&Math.abs(a-zs[0])<1e-3?eh0:0),finish=c+(b===nb-1&&Math.abs(c-zs[nb])<1e-3?ehN:0);
      alongZ('girt','G1',gir,[x,y,start],[x,y,finish],[side==='left'?-1:1,0,0],{},{wall:WALL_TAG[side],row:y,bay:b})}};
  for(const y of girtLevels){sideGirt('left',y);sideGirt('right',y)}
  for(const y of highExtra)sideGirt('right',y);

  /* end-wall girts: below the eave to the outside face of the side-wall girts (flush girts: the column flange); above it to the outer rafter flange edge */
  for(const y of [...girtLevels,...gableExtra,...highExtra]){
    [0,L].forEach((z,j)=>{
      const side=j?'rear':'front',eh=j?ehN:eh0,eo=flush?eh-gir.d/2:eh+gir.d/2,zz=z+(j?1:-1)*eo;
      // flush girts sit in the rafter plane: keep their top edge clear of the rafter underside; outside girts reach the rafter flange edge
      const gH=flush?gir.w/2+5:gir.d/2,reachR=flush?0:raf.w/2;
      // outside girts run past the corner columns to the outside face of the side-wall girts (they lap over the side girt ends)
      const xr=col.d/2+(flush?0:gir.d);let left=-xr,right=W+xr;
      if(gable&&y>H-clearance-gH){if(t<=1e-8)return;const rise=y+clearance+gH-H;left=Math.max(0,rise/t-reachR);right=Math.min(W,W-rise/t+reachR)}
      if(!gable){const rise=y+clearance+gH-H;if(rise>0&&t>1e-8)left=Math.max(-xr,rise/t-reachR);if(y>hAt(W)-clearance-gH+1e-3)return}
      if(right-left<=1e-2)return;
      const sl=flush?Math.max(left,col.d/2):left,sr=flush?Math.min(right,W-col.d/2):right;if(sr-sl<=1e-2)return;
      const xs=[sl,...px.filter(x=>x>sl+1e-2&&x<sr-1e-2),sr];
      for(let i=0;i<xs.length-1;i++){
        const a0=xs[i]+(flush&&i>0?post.d/2:0),b0=xs[i+1]-(flush&&i<xs.length-2?post.d/2:0);if(b0-a0<=1e-3)continue;
        for(const [a,b] of cutGirtSegments(a0,b0,side,0,y))if(b-a>1e-3)alongX('girt','G1',gir,[a,y,zz],[b,y,zz],[0,0,j?1:-1],{},{wall:WALL_TAG[side],row:y});
      }
    });
  }

  /* opening framing: MC 100/16 jambs to the framing top, head over, sill under windows (outside face on the girt crown face) */
  const outsideX=wall=>wall==='left'?-(col.d/2+gir.d):W+col.d/2+gir.d,outsideZ=wall=>wall==='front'?-(eh0+gir.d):L+ehN+gir.d;
  for(const o of openingList){
    if(!o.valid)continue;const wall=o.cfg.wall,tagW=WALL_TAG[wall];
    const nrm=wall==='left'?[-1,0,0]:wall==='right'?[1,0,0]:wall==='front'?[0,0,-1]:[0,0,1];
    const pos=(u,y)=>o.side?[outsideX(wall)-nrm[0]*jamb.d/2,y,u]:[u,y,outsideZ(wall)-nrm[2]*jamb.d/2];
    const edge=jamb.w/2,ex={wall:tagW,opening:o.kind};
    const onGirt=o.topGirt!==undefined&&Math.abs(o.cap-o.topGirt)<1e-3,jTop=onGirt?o.cap-gir.w/2:o.cap;
    const jBot=o.kind==='window'?Math.max(0,...girtLevels.filter(y=>y<o.cutLow-1e-4).map(y=>y+gir.w/2)):0;
    for(const u of [o.lo-edge,o.hi+edge])vertical('post','J1',jamb,pos(u,jBot),pos(u,jTop),nrm,{},{...ex,role:'jamb'});
    const run=o.side?alongZ:alongX;
    if(jTop>=o.high+jamb.w-1e-3)run('post','H1',jamb,pos(o.lo,o.high+edge),pos(o.hi,o.high+edge),nrm,{},{...ex,role:'head'});   // else the girt above is the head
    if(o.kind==='window')run('post','SL1',jamb,pos(o.lo,o.low-edge),pos(o.hi,o.low-edge),nrm,{},{...ex,role:'sill'});
  }

  /* end-wall mullions: top cut to the rafter underside; above an opening only where one clashes */
  const rafU=x=>hAt(x)-clearance;
  for(const x of px)for(const z of [0,L]){
    const wall=z===0?'front':'rear',top=rafU(x);
    const clash=openingList.find(o=>o.valid&&o.cfg.wall===wall&&x>o.lo-jamb.w&&x<o.hi+jamb.w);
    if(clash){if(top>clash.cap+50){const m=vertical('post','MU1',post,[x,clash.cap,z],[x,top,z],[1,0,0],{},{wall:WALL_TAG[wall],role:'mullion'});
      const xa=m.x0,xb=m.x1,y0=clash.cap,pts=[[xa,y0],[xb,y0],[xb,rafU(xb)]];if(gable&&xa<W/2&&xb>W/2)pts.push([W/2,rafU(W/2)]);pts.push([xa,rafU(xa)]);m.polys=[pts];m.y1=Math.max(...pts.map(p=>p[1]))}}
    else if(top>0){const m=vertical('post','MU1',post,[x,0,z],[x,top,z],[1,0,0],{},{wall:WALL_TAG[wall],role:'mullion'});
      const xa=m.x0,xb=m.x1,pts=[[xa,0],[xb,0],[xb,rafU(xb)]];if(gable&&xa<W/2&&xb>W/2)pts.push([W/2,rafU(W/2)]);pts.push([xa,rafU(xa)]);
      m.polys=[pts];m.y1=Math.max(...pts.map(p=>p[1]))}
  }

  /* roof purlins: 200 set-in from each end of every roof slope, evenly spaced at or under the maximum */
  let maxPurSp=0;
  const psp=S.psp*1000;let row=0;
  for(let i=0;i<tp.length-1;i++){
    const [ax,ay]=tp[i],[bx,by]=tp[i+1],len=Math.hypot(bx-ax,by-ay),ux=(bx-ax)/len,uy=(by-ay)/len;
    const [first,last]=purEnds(i,len),iv=Math.max(1,Math.ceil((last-first)/psp));
    maxPurSp=Math.max(maxPurSp,(last-first)/iv);
    for(let j=0;j<=iv;j++){const d=first+(last-first)*j/iv,x=ax+ux*d,y=ay+uy*d,cx=x-uy*pur.d/2,cy=y+ux*pur.d/2;
      alongZ('pur','P1',pur,[cx,cy,zE0],[cx,cy,zE1],[-uy,ux,0],{},{row:row++,slope:i,cx,datum:[x,y]})}
  }

  /* 50 x 0.95 strap X bracing on the OUTSIDE faces: wall bars on the outside column face (they pass behind the girts),
     roof bars on the rafter top (they pass under the purlins); roof bars run from the inside column face to the apex,
     stopping 30 short of the column top and the opposite rafter */
  if(S.brace){
    const sel=(key,i)=>S.braceBays[key+'-'+i]??(i===0||i===nb-1);
    for(let b=0;b<nb;b++){
      const z0=zs[b],z1=zs[b+1],wz0=z0,wz1=z1,y0=150,y1=Math.max(y0+100,H-250),xl=-col.d/2-2.5,xr=W+col.d/2+2.5;
      for(const [key,x,wall] of [['left',xl,'B'],['right',xr,'A']])if(sel(key,b))
        straps.push({tag:'XB1',wall,bay:b,a3:[x,y0,wz0],b3:[x,y1,wz1]},{tag:'XB1',wall,bay:b,a3:[x,y1,wz0],b3:[x,y0,wz1]});
      for(let s=0;s<tp.length-1;s++){const key=s===0?'roofL':'roofR';if(!sel(key,b))continue;const A=tp[s],B=tp[s+1];
        const xa=s===0?col.d/2+30:W/2+30,xb=s===tp.length-2?W-col.d/2-30:W/2-30,sl=(B[1]-A[1])/(B[0]-A[0]),nl=Math.hypot(sl,1),nx=-sl/nl,ny=1/nl,D=-2.5;
        const p=(x,z)=>[x-nx*D,hAt(x)-ny*D,z];
        straps.push({tag:'RB1',roof:true,slope:s,bay:b,a3:p(xa,z0),b3:p(xb,z1)},{tag:'RB1',roof:true,slope:s,bay:b,a3:p(xa,z1),b3:p(xb,z0)})}
    }
    for(const s of straps){s.len=vlen(vsub(s.b3,s.a3));s.a=[s.a3[0],s.a3[2]];s.b=[s.b3[0],s.b3[2]]}
  }

  /* external footprint = outside girt faces (slab edges) */
  const ext={xlo:-(col.d/2+gir.d),xhi:W+col.d/2+gir.d,zlo:-(eh0+(flush?0:gir.d)),zhi:L+ehN+(flush?0:gir.d)};
  if(S.foundation.showSlab)add({t:'box',k:'slab',tag:'SLAB',x0:ext.xlo,x1:ext.xhi,y0:-Math.max(75,S.foundation.slab),y1:0,z0:ext.zlo,z1:ext.zhi});

  const cols=mem.filter(m=>m.k==='col'),roofM=mem.filter(m=>m.k==='pur'||m.k==='raf'||m.k==='eave');
  const E={xlo:Math.min(...roofM.map(m=>m.x0)),xhi:Math.max(...roofM.map(m=>m.x1)),zlo:Math.min(0,...cols.map(m=>m.z0),...roofM.map(m=>m.z0)),zhi:Math.max(L,...roofM.map(m=>m.z1),...cols.map(m=>m.z1))};
  const purlinX=mem.filter(m=>m.k==='pur').map(m=>({x:m.cx,m})).sort((a,b)=>a.x-b.x);
  const grids={z:zs.map((z,i)=>({z,name:String(i+1)})),x:[{x:W,name:'A'},{x:0,name:'B'}]};
  const frameHalf=Math.max(...cols.map(m=>Math.max(m.z-m.z0,m.z1-m.z)));
  /* Corrugate load-span (Dimond Corrugate PTS, June 2025): 0.40 G550 non-access roof & wall internal span 1500 max (0.55: 1900) */
  const maxGirtSp=Math.max(0,...girtLevels.slice(1).map((y,i)=>y-girtLevels[i]));
  if(S.roofCladding==='corrugate'&&maxPurSp>1501)warnings.push(`Corrugate roof: purlin centres ${Math.round(maxPurSp)} along the slope exceed the 0.40 mm G550 non-access internal span of 1500 (Corrugate load-span chart). Use 0.55 mm (1900 max) or reduce the purlin spacing.`);
  if(S.wallCladding==='corrugate'&&maxGirtSp>1501)warnings.push(`Corrugate walls: girt centres ${Math.round(maxGirtSp)} exceed the 0.40 mm G550 wall span of 1500 (Corrugate load-span chart). Use 0.55 mm (1900 max) or reduce the girt spacing.`);
  if(S.roofCladding==='corrugate'&&S.pitch<8)warnings.push(`Corrugate roof at ${S.pitch}° is below the Metalcraft Corrugate minimum pitch of 8° (after deflection).`);
  if(S._lockFail)warnings.push('Overall dimension lock: the requested external dimensions cannot fit the current framing and bays — previous dimensions kept.');
  return{colTop,roofY,S,W,L,H,hAt,t,cosP,zs,n,nb,grids,mem,openings,straps,pads,col,raf,gir,pur,eav,post,jamb,gable,ext,E,purlinX,girtLevels,tp,warnings,opStatus,frameHalf,
    slab:S.foundation.showSlab,cols};
}
/* ---------------------------------------------------------------- PORTAL PLATES — HB haunch and APB apex brackets
   from the standard details (S.brackets), in the frame plane (x across, y up, mm), the same geometry as the 3D model:
   traced outline where the detail sheet has a bracket view (else built), holes ALWAYS at the dimensioned catalogue positions
   (plate top above the rafter's top corner at the column face, holes at 'at' / 'off', plate 35 / 45 past the last hole).
   Single C: one plate on the flat web back. Back-to-back pair: two plates between the webs (hidden in elevation). */
/* 2D polygon helpers for the plates seen between back-to-back members: convex hull, convex clip, subtraction and edge splitting */
const area2=P=>{let a=0;for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length];a+=p[0]*q[1]-q[0]*p[1]}return a/2};
function hull2(P){const pts=[...P].sort((a,b)=>a[0]-b[0]||a[1]-b[1]),cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),lo=[],up=[];
  for(const p of pts){while(lo.length>1&&cr(lo[lo.length-2],lo[lo.length-1],p)<=0)lo.pop();lo.push(p)}
  for(const p of pts.reverse()){while(up.length>1&&cr(up[up.length-2],up[up.length-1],p)<=0)up.pop();up.push(p)}
  return lo.slice(0,-1).concat(up.slice(0,-1))}  // counter-clockwise in maths axes
const sideOf=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
function clipHalf(P,a,b,keepLeft){const out=[],f=p=>keepLeft?sideOf(a,b,p):-sideOf(a,b,p);
  for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length],fp=f(p),fq=f(q);
    if(fp>=0)out.push(p);if((fp>=0)!==(fq>=0)){const t=fp/(fp-fq);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}}
  return out}
function subConvex(P,C){const out=[];let rest=P;  // P minus convex C (C counter-clockwise): pieces outside each edge in turn
  for(let i=0;i<C.length&&rest.length>2;i++){const a=C[i],b=C[(i+1)%C.length];
    const o=clipHalf(rest,a,b,false);if(o.length>2)out.push(o);rest=clipHalf(rest,a,b,true)}
  return out}
function segSplit(a,b,Cs){  // [t0,t1,insideAnyMember] runs along a→b
  const ts=[0,1];for(const C of Cs)for(let i=0;i<C.length;i++){const c=C[i],d=C[(i+1)%C.length],r=[b[0]-a[0],b[1]-a[1]],s=[d[0]-c[0],d[1]-c[1]],den=r[0]*s[1]-r[1]*s[0];
    if(Math.abs(den)<1e-12)continue;const t=((c[0]-a[0])*s[1]-(c[1]-a[1])*s[0])/den,u=((c[0]-a[0])*r[1]-(c[1]-a[1])*r[0])/den;if(t>0&&t<1&&u>=0&&u<=1)ts.push(t)}
  ts.sort((x,y)=>x-y);const runs=[];
  for(let i=0;i<ts.length-1;i++){const t0=ts[i],t1=ts[i+1];if(t1-t0<1e-9)continue;const tm=(t0+t1)/2,m=[a[0]+(b[0]-a[0])*tm,a[1]+(b[1]-a[1])*tm];
    const ins=Cs.some(C=>C.every((c,j)=>sideOf(c,C[(j+1)%C.length],m)>=-1e-9)),L=runs[runs.length-1];
    if(L&&L[2]===ins)L[1]=t1;else runs.push([t0,t1,ins])}
  return runs}
function portalPlates(M){
  const S=M.S,BR=S.system==='cold'?S.brackets:null;if(!BR)return[];
  const tp=M.tp,d=M.raf.d,dC=M.col.d,W=M.W,out=[];
  const segs=[];
  for(let j=0;j<tp.length-1;j++){const A=tp[j],Bp=tp[j+1],ln=Math.hypot(Bp[0]-A[0],Bp[1]-A[1]),ux=(Bp[0]-A[0])/ln,uy=(Bp[1]-A[1])/ln,nx=-uy,ny=ux;
    const xb=j===0?dC/2:A[0],xe=j===tp.length-2?W-dC/2:Bp[0],s0=(xb-A[0]-Math.min(0,uy*d))/ux,s1=(xe-A[0]-Math.max(0,uy*d))/ux;
    segs.push({s0,s1,top:q=>[A[0]+ux*q,A[1]+uy*q],bot:q=>[A[0]+ux*q-nx*d,A[1]+uy*q-ny*d],axis:(q,off)=>[A[0]+ux*q-nx*(d/2-off),A[1]+uy*q-ny*(d/2-off)],sAtX:(x,onBot)=>(x-A[0]+(onBot?nx*d:0))/ux})}
  const knee=(hb,left)=>{const sg=segs[left?0:segs.length-1],xc=left?0:W,so=left?-1:1,xo=xc+so*dC/2,xf=xc-so*dC/2,k=left?1:-1,se=left?sg.s0:sg.s1;
    const top=sg.top(sg.sAtX(xf,false))[1]+hb.plateTopAboveRafterTop;
    const Hc=Math.max(...hb.col.map(c=>c.at))+(dC<=250?65:35),La=Math.max(...hb.raf.map(r=>r.at))+45,sf=se+k*La;
    let poly=[[xo,top],[xf,top],sg.top(sg.sAtX(xf,false)),sg.top(sf),sg.bot(sf),sg.bot(sg.sAtX(xf,true)),[xf,top-Hc],[xo,top-Hc]];
    let holes=[...hb.col.map(c=>[xc+c.off,top-c.at]),...hb.raf.map(r=>sg.axis(se+k*r.at,r.off))];
    if(hb.geo){const toW=([lx,ly])=>[xc+k*lx,top-ly];poly=hb.geo.outline.map(toW)}
    return{kind:'haunch',mark:hb.mark,side:left?'B':'A',poly,holes,dia:hb.col[0]?.dia||18}};
  const apex=ab=>{const a=segs[0],b=segs[1],La=Math.max(...ab.raf.map(r=>r.at))+45,peak=[W/2,M.hAt(W/2)],bc=a.bot(a.s1);
    let poly=[peak,b.top(b.s0+La),b.bot(b.s0+La),[W/2,bc[1]],a.bot(a.s1-La),a.top(a.s1-La)];
    let holes=[...ab.raf.map(r=>a.axis(a.s1-r.at,r.off)),...ab.raf.map(r=>b.axis(b.s0+r.at,r.off))];
    if(ab.geo){const toW=([lx,ly])=>[W/2+lx,peak[1]-ly];poly=ab.geo.outline.map(toW)}
    return{kind:'apex',mark:ab.mark,poly,holes,dia:ab.raf[0]?.dia||18}};
  const shapes=[BR.L&&knee(BR.L,true),BR.R&&knee(BR.R,false),BR.apex&&M.gable&&segs.length>1&&apex(BR.apex)].filter(Boolean);
  M.zs.forEach((z,i)=>{const dbl=S.frames[i]==='double',sb=i===0?1:-1;
    for(const sh of shapes)out.push({...sh,frame:i,double:dbl,z:dbl?z:z+sb*M.col.w/2,face:dbl?0:sb})});
  return out;
}
function modelChecks(M){return M.warnings.slice()}
/* =====================================================================
   DRAWING LIBRARY  (paper millimetres; y runs DOWN as in SVG)
   Every block keeps a list of obstacles (member outlines, dimension lines,
   text boxes). Tags and dimension text are placed by trying candidate
   positions in order of preference and taking the first one that touches
   nothing, so text does not sit on members, dimensions or other text.
   ===================================================================== */
const f3=n=>Math.round(n*1000)/1000;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const rnd=n=>Math.round(n);
const TXT_W=.62,TXT_H=.74,TXT_D=.12;            // glyph advance, cap height, descent (x text size)
const NO_OBS=new Set(['gl','wh','rib','fl','fle']);
const OUTLINE_OBS=new Set(['op','opw','hid','th','tbl','frame','clad','cladr','cladc','trim','opf','opw2','glz','plth','mthin','blth','pltf','pltl','gut']);
let ANNO=1;                                      // annotation text multiplier (2.0 / 2.5 / 3.0 mm tags)
const E_=sz=>sz*ANNO;
const tw=(s,sz)=>String(s).length*E_(sz)*TXT_W, th=sz=>E_(sz)*(TXT_H+TXT_D);
const normRot=a=>{while(a>90)a-=180;while(a<=-90)a+=180;return a};
function textPoly(x,y,s,sz,a='middle',rot=0,pad=0){
  const w=tw(s,sz),u0=(a==='middle'?-w/2:a==='start'?0:-w)-pad,u1=u0+w+2*pad,v0=-E_(sz)*TXT_H-pad,v1=E_(sz)*TXT_D+pad;
  const t=rot*Math.PI/180,c=Math.cos(t),si=Math.sin(t);
  return[[u0,v0],[u1,v0],[u1,v1],[u0,v1]].map(([u,v])=>[x+u*c-v*si,y+u*si+v*c]);
}
function bbOf(P){let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;for(const [x,y] of P){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}return{x0,y0,x1,y1}}
function satHit(A,B){
  for(const P of [A,B]){const n=P.length;
    for(let i=0;i<n;i++){const p=P[i],q=P[(i+1)%n],ax=p[1]-q[1],ay=q[0]-p[0];if(Math.abs(ax)+Math.abs(ay)<1e-12)continue;
      let a0=Infinity,a1=-Infinity,b0=Infinity,b1=-Infinity;
      for(const r of A){const d=r[0]*ax+r[1]*ay;if(d<a0)a0=d;if(d>a1)a1=d}
      for(const r of B){const d=r[0]*ax+r[1]*ay;if(d<b0)b0=d;if(d>b1)b1=d}
      if(a1<=b0+1e-9||b1<=a0+1e-9)return false}}
  return true;
}
class Blk{
  constructor(name){this.kc=null;this.pid=null;this.name=name;this.o=[];this.commands=[];this.notes=[];this.obs=[];this.soft=[];this.pend=[];this.lay=null;this.x0=1e9;this.y0=1e9;this.x1=-1e9;this.y1=-1e9}
  mem(m){this.pid=m?m.i:null;this.kc=m?(m.k==='col'||m.k==='raf'?'fr':m.k==='slab'?null:'sc'):null}
  bb(x,y){if(x<this.x0)this.x0=x;if(x>this.x1)this.x1=x;if(y<this.y0)this.y0=y;if(y>this.y1)this.y1=y}
  ob(P,kind,info){this.obs.push({P,kind,info,...bbOf(P)})}
  obPoly(P,c){if(NO_OBS.has(c))return;if(OUTLINE_OBS.has(c)){for(let i=0;i<P.length;i++)this.ob([P[i],P[(i+1)%P.length]],'l')}else this.ob(P,'s')}
  line(x1,y1,x2,y2,c='d'){this.bb(x1,y1);this.bb(x2,y2);this.commands.push({type:'line',points:[[x1,y1],[x2,y2]],cls:c,lay:this.lay});this.o.push(`<line${this.pid!=null?` data-m="${this.pid}"`:''} class="${c}" x1="${f3(x1)}" y1="${f3(y1)}" x2="${f3(x2)}" y2="${f3(y2)}"/>`);if(!NO_OBS.has(c))this.ob([[x1,y1],[x2,y2]],'l')}
  poly(pts,c='m',fill){pts.forEach(p=>this.bb(p[0],p[1]));this.commands.push({type:'poly',points:pts.map(p=>[...p]),cls:c,lay:this.lay,fill});this.o.push(`<polygon${this.pid!=null?` data-m="${this.pid}"`:''} class="${c}${this.kc?' '+this.kc:''}"${fill?` style="fill:${fill}"`:''} points="${pts.map(p=>f3(p[0])+','+f3(p[1])).join(' ')}"/>`);if(c!=='m3'&&c!=='g3')this.obPoly(pts.map(p=>[...p]),c)}
  rect(x0,y0,x1,y1,c='m',fill){this.poly([[x0,y0],[x1,y0],[x1,y1],[x0,y1]],c,fill)}
  circle(cx,cy,r,c='m'){this.bb(cx-r,cy-r);this.bb(cx+r,cy+r);this.commands.push({type:'circle',x:cx,y:cy,r,cls:c,lay:this.lay});this.o.push(`<circle${this.pid!=null?` data-m="${this.pid}"`:''} class="${c}${this.kc?' '+this.kc:''}" cx="${f3(cx)}" cy="${f3(cy)}" r="${f3(r)}"/>`);
    this.obPoly(Array.from({length:16},(_,i)=>[cx+r*Math.cos(i*Math.PI/8),cy+r*Math.sin(i*Math.PI/8)]),c)}
  text(x,y,s,o={}){
    const raw=o.sz||2.2,fixed=!!o.fixed,g=fixed?raw/ANNO:raw,sz=E_(g),a=o.a||'middle',rot=o.rot||0,P=textPoly(x,y,s,g,a,rot);
    P.forEach(p=>this.bb(p[0],p[1]));
    this.commands.push({type:'text',x,y,text:String(s),size:sz,raw,fixed,align:a,rot,cls:o.c||'',lay:this.lay});
    this.o.push(`<text class="t${o.c?' '+o.c:''}" x="${f3(x)}" y="${f3(y)}" font-size="${sz}" text-anchor="${a}"${rot?` transform="rotate(${f3(rot)} ${f3(x)} ${f3(y)})"`:''}>${esc(s)}</text>`);
    if(!o.noObs)this.ob(P,'t',{s:String(s),sz,fixed});
  }
}
/* centre-based candidate: (cx,cy) is the middle of the text box */
function at(cx,cy,rot=0,sz=2,a){const k=E_(sz)*(TXT_H-TXT_D)/2,t=rot*Math.PI/180;return{x:cx-k*Math.sin(t),y:cy+k*Math.cos(t),rot,a}}
function clashCount(B,P,skip){
  const bb=bbOf(P);let n=0;
  for(let k=0;k<B.obs.length;k++){
    if(skip&&k>=skip[0]&&k<skip[1])continue;
    const q=B.obs[k];if(q.x0>=bb.x1||q.x1<=bb.x0||q.y0>=bb.y1||q.y1<=bb.y0)continue;
    if(satHit(P,q.P))n++;
  }
  return n;
}
function placeText(B,cands,txt,sz,o={}){
  const pad=o.pad??.4;let best=cands[0],bs=Infinity;
  for(let i=0;i<cands.length;i++){
    const c=cands[i],P=textPoly(c.x,c.y,txt,sz,c.a||'middle',c.rot||0,pad);
    const hard=clashCount(B,P,o.skip);
    let soft=0;if(!o.noSoft)for(const s of B.soft)if(satHit(P,s))soft++;
    const sc=hard*1000+soft*10+i*1e-4;
    if(sc<bs){bs=sc;best=c}
    if(hard===0&&soft===0)break;
  }
  const prev=B.lay;B.lay=o.lay??prev;
  B.text(best.x,best.y,txt,{sz,a:best.a||'middle',rot:best.rot||0,c:o.c});
  B.lay=prev;return best;
}
const tag=(B,cands,txt,sz=2)=>placeText(B,cands,txt,sz,{c:'b',lay:'TAGS'});
/* candidates around a circle (plan poles / footings) */
function ring(cx,cy,R,txt,sz,order=['NE','SE','NW','SW','E','W','N','S']){
  const w=tw(txt,sz),h=th(sz),d={E:[1,0],W:[-1,0],N:[0,-1],S:[0,1],NE:[.7071,-.7071],SE:[.7071,.7071],NW:[-.7071,-.7071],SW:[-.7071,.7071]};
  const out=[];for(const extra of [0,1.2,2.6])for(const k of order){const [dx,dy]=d[k],e=Math.abs(dx)*w/2+Math.abs(dy)*h/2,r=R+extra;
    out.push(at(cx+dx*r+Math.sign(dx)*e,cy+dy*r+Math.sign(dy)*e,0,sz))}
  return out;
}
function tick(B,x,y){B.line(x-.85,y+.85,x+.85,y-.85,'tk')}
function dimH(B,xa,xb,yRef,yLine,txt,o={}){
  const prev=B.lay;B.lay='DIMS';
  const s=yLine>=yRef?1:-1,sz=o.sz||2.2,i0=B.obs.length,lo=Math.min(xa,xb),hi=Math.max(xa,xb);
  if(o.ext!==false){B.line(xa,yRef+s,xa,yLine+s*1.5,'d');B.line(xb,yRef+s,xb,yLine+s*1.5,'d')}
  B.line(lo-.6,yLine,hi+.6,yLine,'d');tick(B,xa,yLine);tick(B,xb,yLine);
  const i1=B.obs.length,w=tw(txt,sz),mid=(lo+hi)/2,up=yLine-.8,dn=yLine+.8+E_(sz)*TXT_H,fits=hi-lo>=w+1.4,c=[];
  if(fits)c.push({x:mid,y:up});
  const sideH=(y)=>o.prefer==='lo'?[{x:lo-1.3,y,a:'end'},{x:hi+1.3,y,a:'start'}]:[{x:hi+1.3,y,a:'start'},{x:lo-1.3,y,a:'end'}];
  c.push(...sideH(up));
  if(fits)c.push({x:mid,y:dn});
  c.push(...sideH(dn));
  for(const k of [1,2,3,4])c.push({x:hi+1.3+k*(w*.5+1.2),y:up,a:'start'},{x:lo-1.3-k*(w*.5+1.2),y:up,a:'end'});
  B.pend.push({txt:String(txt),sz,cands:c,skip:[i0,i1],fits});B.lay=prev;
}
function dimV(B,ya,yb,xRef,xLine,txt,o={}){
  const prev=B.lay;B.lay='DIMS';
  const s=xLine>=xRef?1:-1,sz=o.sz||2.2,i0=B.obs.length,lo=Math.min(ya,yb),hi=Math.max(ya,yb);
  if(o.ext!==false){B.line(xRef+s,ya,xLine+s*1.5,ya,'d');B.line(xRef+s,yb,xLine+s*1.5,yb,'d')}
  B.line(xLine,lo-.6,xLine,hi+.6,'d');tick(B,xLine,ya);tick(B,xLine,yb);
  const i1=B.obs.length,w=tw(txt,sz),h=E_(sz)*TXT_H,mid=(lo+hi)/2,L=xLine-.8,R=xLine+.8+h,fits=hi-lo>=w+1.4,c=[];
  if(fits)c.push({x:L,y:mid,rot:-90});
  const sideV=x=>o.prefer==='hi'?[{x,y:hi+1.3,rot:-90,a:'end'},{x,y:lo-1.3,rot:-90,a:'start'}]:[{x,y:lo-1.3,rot:-90,a:'start'},{x,y:hi+1.3,rot:-90,a:'end'}];
  c.push(...sideV(L));
  if(fits)c.push({x:R,y:mid,rot:-90});
  c.push(...sideV(R));
  c.push({x:xLine-1.2,y:mid+h/2,a:'end'},{x:xLine+1.2,y:mid+h/2,a:'start'});
  for(const k of [1,2,3,4])c.push({x:L,y:lo-1.3-k*(w*.5+1.2),rot:-90,a:'start'},{x:L,y:hi+1.3+k*(w*.5+1.2),rot:-90,a:'end'});
  B.pend.push({txt:String(txt),sz,cands:c,skip:[i0,i1],fits});B.lay=prev;
}
function flushDims(B){B.pend.sort((a,b)=>(b.fits?1:0)-(a.fits?1:0));for(const d of B.pend)placeText(B,d.cands,d.txt,d.sz,{skip:d.skip,lay:'DIMS',noSoft:!d.soft});B.pend=[]}
/* aligned (diagonal) check dimension between two points */
function dimDiag(B,a,b,txt,o={}){
  const prev=B.lay;B.lay='DIMS';const sz=o.sz||2.2,i0=B.obs.length;
  B.line(a[0],a[1],b[0],b[1],'dg');B.circle(a[0],a[1],.45,'dot');B.circle(b[0],b[1],.45,'dot');
  const i1=B.obs.length,dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy),N=[-dy/L,dx/L],rot=normRot(Math.atan2(dy,dx)*180/Math.PI),off=.7+th(sz)/2,c=[];
  for(const t of o.ts||[.3,.7,.25,.75,.35,.65,.2,.8,.4,.6,.15,.85,.45,.55])for(const s of [-1,1])c.push(at(a[0]+dx*t+N[0]*s*off,a[1]+dy*t+N[1]*s*off,rot,sz));
  B.pend.push({txt:String(txt),sz,cands:c,skip:[i0,i1],fits:true,soft:true});B.lay=prev;
}
function bubble(B,x,y,txt){const prev=B.lay;B.lay='GRID';B.circle(x,y,3.2,'bub');B.text(x,y+1.1,txt,{sz:3.1,c:'b',fixed:true});B.lay=prev}
/* axis-aligned gridline, broken wherever it would run through text */
function gridLine(B,x1,y1,x2,y2){
  const prev=B.lay;B.lay='GRID';
  const vert=Math.abs(x1-x2)<1e-6,a0=vert?Math.min(y1,y2):Math.min(x1,x2),a1=vert?Math.max(y1,y2):Math.max(x1,x2),c=vert?x1:y1;
  const seg=(p,q)=>{if(q-p>.3)vert?B.line(c,p,c,q,'gl'):B.line(p,c,q,c,'gl')};
  const cuts=B.obs.filter(q=>q.kind==='t'&&(vert?(q.x0<c+.4&&q.x1>c-.4):(q.y0<c+.4&&q.y1>c-.4))).map(q=>vert?[q.y0-.7,q.y1+.7]:[q.x0-.7,q.x1+.7]).sort((p,q)=>p[0]-q[0]);
  let cur=a0;for(const [p,q] of cuts){if(q<=cur)continue;if(p>=a1)break;if(p>cur)seg(cur,p);cur=Math.max(cur,q)}
  if(cur<a1)seg(cur,a1);
  B.lay=prev;
}
function title(B,txt,sub){
  const prev=B.lay;B.lay='TEXT';
  const cx=B.tcx??(B.x0+B.x1)/2,y=B.y1+8;
  B.text(cx,y,txt,{sz:4.6,c:'b',fixed:true});const w=Math.max(txt.length*4.6*.6,40);
  B.line(cx-w/2,y+1.6,cx+w/2,y+1.6,'ln');B.text(cx,y+5.5,sub||`SCALE 1:${SCALE}`,{sz:2.6,fixed:true});
  B.lay=prev;
}
function table(B,x,y,widths,head,rows,o={}){
  const prev=B.lay;B.lay='SCHEDULE';
  const sz=o.sz||2.1,lh=E_(sz)*1.25,pad=1.2;let cy=y;const tw_=widths.reduce((a,b)=>a+b,0);
  const rowH=cells=>Math.max(1,...cells.map(c=>Array.isArray(c)?c.length:1))*lh+1.6;
  const drawRow=(cells,hd)=>{
    const rh=rowH(cells);if(hd)B.rect(x,cy,x+tw_,cy+rh,'th');
    let cx=x;cells.forEach((c,i)=>{const lines=Array.isArray(c)?c:[c];lines.forEach((ln,k)=>B.text(cx+pad,cy+1.2+E_(sz)+k*lh-.3,ln,{sz,a:'start',c:hd?'b':''}));cx+=widths[i];if(i)B.line(cx-widths[i],cy,cx-widths[i],cy+rh,'d')});
    B.line(x,cy+rh,x+tw_,cy+rh,'d');cy+=rh};
  if(o.caption){B.text(x,cy-2,o.caption,{sz:2.8,a:'start',c:'b'})}
  B.line(x,cy,x+tw_,cy,'d');drawRow(head,true);rows.forEach(r=>drawRow(r,false));
  B.line(x,y,x,cy,'d');B.line(x+tw_,y,x+tw_,cy,'d');B.lay=prev;return cy;
}
function wrapNotes(N,maxW){
  const {lines,sz,head}=N.spec,maxC=Math.max(20,Math.floor(maxW/(E_(sz)*.6))),B=new Blk(N.name);B.lay='NOTES';let y=E_(sz);
  lines.forEach((l,i)=>{const parts=i===0?[l]:wrapJoin(l.split(' '),maxC,' ');parts.forEach((t,k)=>{B.text(k?E_(sz)*1.6:0,y,t,{sz,a:'start',c:i===0&&head?'b':''});y+=E_(sz)*1.5})});
  B.spec=N.spec;return B;
}
function noteBlock(B,x,y,lines,o={}){
  const N=new Blk(`${B.name} NOTES`),sz=o.sz||2.1;N.lay='NOTES';
  lines.forEach((l,i)=>N.text(0,E_(sz)+i*E_(sz)*1.5,l,{sz,a:'start',c:i===0&&o.head?'b':''}));
  N.spec={lines,sz,head:o.head};B.notes.push(N);
}
const LAYER_OF={col:'C-COLUMNS',raf:'R-RAFTERS',pur:'P1-PURLINS',eave:'EP1-EAVES',girt:'G1-GIRTS',post:'M-POSTS-JAMBS',slab:'SLAB'};
/* strap brace drawn as a thin band between two paper points */
function band(B,a,b,hw,cls){const dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1,nx=-dy/L*hw,ny=dx/L*hw;B.poly([[a[0]+nx,a[1]+ny],[b[0]+nx,b[1]+ny],[b[0]-nx,b[1]-ny],[a[0]-nx,a[1]-ny]],cls)}

/* plan frame: dimension chains and grid bubbles (gridlines are drawn last by planGrids). map: paper = (z/scale, -x/scale) */
const PZ=z=>z/SCALE,PX=x=>-x/SCALE;
const planPoly=P=>P.map(q=>[PZ(q[1]),PX(q[0])]);
/* ---------------------------------------------------------------- TRUE-PROFILE FOLD LINES
   A member is a square-ended prism (m.pr: section rings at mid-length, axis, half length).
   Seen side-on along the look direction L, every bend / lip edge that lies on the visible
   front surface of the real profile becomes a line along the member. Lines closer than
   0.3 paper mm are merged (and dropped when they would sit on the outline). The end face is
   outlined when it faces the viewer (e.g. rafter ends at the apex in plan). */
function prismLines(B,m,proj,L,o={}){
  const pr=m.pr;if(!pr)return;
  const ax=pr.ax;if(Math.abs(vdot(ax,L))>.7)return;          // seen end-on: the outline is the section itself
  const e1=vunit(vcross(L,ax)),e2=vmul(L,-1),tol=pr.t*1.6+.4,cl=.3*SCALE;
  const edges=[],verts=[];
  for(const r of pr.rings){const Q=r.map(p=>({p,a:vdot(p,e1),d:vdot(p,e2)}));
    Q.forEach((q,i)=>{edges.push([q,Q[(i+1)%Q.length]]);verts.push(q)})}
  const front=a=>{let best=-Infinity;for(const [u,v] of edges){const lo=Math.min(u.a,v.a),hi=Math.max(u.a,v.a);if(a<lo-1e-6||a>hi+1e-6)continue;
    const d=hi-lo<1e-9?Math.max(u.d,v.d):u.d+(v.d-u.d)*(a-u.a)/(v.a-u.a);if(d>best)best=d}return best};
  const amin=Math.min(...verts.map(v=>v.a)),amax=Math.max(...verts.map(v=>v.a));
  const vis=verts.filter(v=>v.d>=front(v.a)-tol).sort((x,y)=>x.a-y.a),groups=[];
  for(const v of vis){const g=groups.at(-1);if(g&&v.a-g.at(-1).a<cl)g.push(v);else groups.push([v])}
  const prev=B.lay;
  for(const g of groups){const a=(g[0].a+g.at(-1).a)/2;if(a-amin<cl||amax-a<cl)continue;
    const v=g.reduce((b,q)=>q.d>b.d?q:b,g[0]).p,base=vadd(v,vmul(e1,a-vdot(v,e1)));
    const p0=proj(vadd(base,vmul(ax,-pr.half))),p1=proj(vadd(base,vmul(ax,pr.half)));
    B.line(p0[0],p0[1],p1[0],p1[1],o.cls||'fl')}
  for(const sg of [-1,1]){if(vdot(vmul(ax,sg),e2)<.05)continue;             // end face turned towards the viewer
    const P=[];for(const r of pr.rings)for(const p of r)P.push(proj(vadd(p,vmul(ax,sg*pr.half))));
    const H=hull2(P);if(H.length>2)B.poly(H,'fle')}
  B.lay=prev;
}
/* ---------------------------------------------------------------- BASE CLEATS — SED baseplate brackets from the
   standard details (src/data/connections.js, detail 101 / 101a): 3 mm angle L long, 75 upright leg on the web,
   75 horizontal leg on the slab, 2 epoxy anchors at s centres 35 off the web, 2 bolts to the web at cb centres 35 above
   the slab. Single C: on the flat web back (away from the flanges). Back-to-back pair: one inside each C. */
const DB_CLEATS=Object.fromEntries((typeof CONNECTIONS!=='undefined'?CONNECTIONS.base:[]).map(b=>[b.depth,{id:b.mark,L:b.L,s:b.anchorCrs,cb:b.boltCrs,D:75,anc:35,bolt:b.bolt,t:b.t}]));
const CLEAT_H=75,CLEAT_T=3,CLEAT_BOLT_Y=35;
function cleatFor(M){return M.S.system==='cold'&&M.col.prof==='mc'?DB_CLEATS[Math.round(M.col.d)]||null:null}
/* plan geometry of the cleat(s) on one column: web found from the real plan profile (side with the full-depth straight run) */
function columnCleats(M,m){
  const C=cleatFor(M);if(!C||!m.plan)return[];
  const out=[];
  for(const P of m.plan){
    const zs=P.map(q=>q[1]),za=Math.min(...zs),zb=Math.max(...zs),t=M.col.t;
    // the web is the only part of the outline that crosses the column centreline (x = m.x)
    const hits=[];for(let i=0;i<P.length;i++){const u=P[i],v=P[(i+1)%P.length];if((u[0]-m.x)*(v[0]-m.x)<0)hits.push(u[1]+(v[1]-u[1])*(m.x-u[0])/(v[0]-u[0]))}
    if(!hits.length)continue;
    const zw=(Math.min(...hits)+Math.max(...hits))/2,webLo=zw-za<zb-zw,web=webLo?za:zb,single=m.plan.length<2;
    // single C: cleat on the web back, growing away from the flanges; pair: inside each C, against the web
    const sg=single?(webLo?-1:1):(webLo?1:-1),zi=single?web:web+sg*t,xc=m.x;
    const zf=zi+sg*C.D,zv=zi+sg*CLEAT_T;
    out.push({C,sg,zi,poly:[[xc-C.L/2,zi],[xc+C.L/2,zi],[xc+C.L/2,zf],[xc-C.L/2,zf]],leg:[[xc-C.L/2,zv],[xc+C.L/2,zv]],
      anchors:[-1,1].map(k=>[xc+k*C.s/2,zi+sg*C.anc])});
  }
  return out;
}
function planDims(B,M,E,o={}){
  const yB=PX(E.xlo),yT=PX(E.xhi),xL=PZ(E.zlo),xR=PZ(E.zhi);
  const k=Math.max(1,ANNO),r1=5.5*k,r2=11*k,r3=16.5*k;
  const g={top:yT-8.4,bot:yB+r3+6.4,left:o.leftChain?xL-(6*k+8):xL-6.5,right:xR+r3+9.4};
  M.grids.z.forEach(q=>{const x=PZ(q.z);bubble(B,x,g.bot,q.name);bubble(B,x,g.top,q.name);B.soft.push([[x,g.top],[x,g.bot]])});
  M.grids.x.forEach(q=>{const y=PX(q.x);bubble(B,g.left,y,q.name);bubble(B,g.right,y,q.name);B.soft.push([[g.left,y],[g.right,y]])});
  const zsP=M.zs.map(PZ);
  for(let i=0;i<M.n-1;i++)dimH(B,zsP[i],zsP[i+1],yB+.5,yB+r1,String(rnd(M.zs[i+1]-M.zs[i])));
  dimH(B,zsP[0],zsP.at(-1),yB+.5,yB+r2,String(rnd(M.L)));
  const zE=o.zExt||[M.ext.zlo,M.ext.zhi],xE=o.xExt||[M.ext.xlo,M.ext.xhi];
  dimH(B,PZ(zE[0]),PZ(zE[1]),yB+.5,yB+r3,String(rnd(zE[1]-zE[0]))+(o.zExt?' (ROOF)':' (OUTSIDE GIRTS)'));
  const gx=M.grids.x;
  for(let i=0;i<gx.length-1;i++)dimV(B,PX(gx[i].x),PX(gx[i+1].x),xR+.5,xR+r1,String(rnd(gx[i].x-gx[i+1].x)));
  dimV(B,PX(xE[1]),PX(xE[0]),xR+.5,xR+r2,String(rnd(xE[1]-xE[0]))+(o.xExt?' (ROOF)':' (OUTSIDE GIRTS)'));
  B.gridGeo=g;
}
function planGrids(B,M){
  const g=B.gridGeo;B.tcx=PZ(M.L/2);B.ctr=[PZ(M.L/2),PX(M.W/2)];      // the building's centre: title and sheet layout centre on it
  M.grids.z.forEach(q=>gridLine(B,PZ(q.z),g.top+3.2,PZ(q.z),g.bot-3.2));
  M.grids.x.forEach(q=>gridLine(B,g.left+3.2,PX(q.x),g.right-3.2,PX(q.x)));
}
const ringOrder=(M,x,z)=>{const inX=z<M.L/2?'E':'W',inY=x>M.W/2?'S':'N',outY=inY==='S'?'N':'S',outX=inX==='E'?'W':'E';return[inY+inX,outY+inX,inY+outX,outY+outX,inX,outX,inY,outY]};
const colR=m=>Math.max(m.x1-m.x0,m.z1-m.z0)/2;

/* ---------------------------------------------------------------- FOUNDATION PLAN */
function foundationPlan(M){
  const B=new Blk('FOUNDATION PLAN'),F=M.S.foundation,hp=Math.max(300,F.pad)/2;
  const E={zlo:Math.min(-hp,...M.cols.map(m=>m.z0)),zhi:Math.max(M.L+hp,...M.cols.map(m=>m.z1)),xlo:-Math.max(hp,M.col.d/2),xhi:M.W+Math.max(hp,M.col.d/2)};
  if(M.slab){B.lay='SLAB';B.rect(PZ(M.ext.zlo),PX(M.ext.xhi),PZ(M.ext.zhi),PX(M.ext.xlo),'slabe');
    E.zlo=Math.min(E.zlo,M.ext.zlo);E.zhi=Math.max(E.zhi,M.ext.zhi);E.xlo=Math.min(E.xlo,M.ext.xlo);E.xhi=Math.max(E.xhi,M.ext.xhi)}
  M.pads.forEach((p,pi)=>{B.lay='F1-FOOTINGS';B.pid='p'+pi;
    if(p.shape==='round')B.circle(PZ(p.z),PX(p.x),p.pad/2/SCALE,'ftg');else B.rect(PZ(p.z-p.pad/2),PX(p.x+p.pad/2),PZ(p.z+p.pad/2),PX(p.x-p.pad/2),'ftg')});B.mem(null);
  const DBC=cleatFor(M);
  B.lay='BASE-CLEATS';
  for(const m of M.cols)for(const c of columnCleats(M,m)){B.poly(planPoly(c.poly),'clt');B.line(...planPoly(c.leg).flat(),'d');
    const r=(c.C.bolt==='M16'?8:6)/SCALE;for(const a of c.anchors){const q=planPoly([a])[0];B.circle(q[0],q[1],Math.max(r,.18),'blt');B.line(q[0]-r*1.6,q[1],q[0]+r*1.6,q[1],'d');B.line(q[0],q[1]-r*1.6,q[0],q[1]+r*1.6,'d')}}
  B.lay='C-COLUMNS';for(const m of M.cols){B.mem(m);for(const P of m.plan)B.poly(planPoly(P),'cutp')}
  B.mem(null);B.lay=null;planDims(B,M,E);flushDims(B);
  for(const p of M.pads)tag(B,ring(PZ(p.z),PX(p.x),(p.shape==='round'?p.pad/2:p.pad*.71)/SCALE+.6,'F1',2,ringOrder(M,p.x,p.z)),'F1',2);
  if(M.slab){const sc=[];for(const f of [.5,.3,.7])for(const s of [1,-1])sc.push(at(PZ(M.L*f),PX(M.W/2)+s*(th(2.2)),0,2.2));placeText(B,sc,`SLAB ${F.slab} THICK`,2.2,{c:'b',lay:'TEXT'})}
  planGrids(B,M);
  title(B,'FOUNDATION PLAN');
  const fd=F.shape==='round'?`Ø${F.pad}`:`${F.pad} x ${F.pad}`,notes=['FOUNDATION NOTES'];
  if(M.pads.length)notes.push(`F1 = ${fd} CONCRETE PAD FOOTING, TOP AT UNDERSIDE OF SLAB, BASE ${F.depth} BELOW SLAB TOP (DATUM ±0), CENTRED ON EACH PORTAL COLUMN (NOT MULLIONS OR JAMBS).`);
  else notes.push('PAD FOOTINGS ARE TURNED OFF IN THE MODEL — FOOTINGS TO ENGINEER\'S DETAIL.');
  if(M.slab)notes.push(`CONCRETE SLAB ${F.slab} THICK. SLAB EDGES ON THE OUTSIDE GIRT FACES: ${rnd(M.ext.xhi-M.ext.xlo)} x ${rnd(M.ext.zhi-M.ext.zlo)} (DASHED).`);
  if(DBC)notes.push(`${DBC.id} BASE CLEAT ON THE WEB BACK OF EACH SINGLE COLUMN C, ONE INSIDE EACH C AT C2 PAIRS: ${DBC.L} LONG x ${DBC.D} x ${CLEAT_H} HIGH, 2-${DBC.bolt} EPOXY ANCHORS AT ${DBC.s} CRS INTO SLAB, 2-${DBC.bolt} BOLTS TO COLUMN WEB AT ${DBC.cb} CRS, ${CLEAT_BOLT_Y} ABOVE SLAB. TO STANDARD DETAIL 101 / 101a.`);
  else if(M.S.system==='cold')notes.push(`NO STANDARD SED BASEPLATE BRACKET FOR ${M.col.name} — BASE CONNECTION TO ENGINEER\'S DETAIL.`);
  notes.push('FOOTING SIZES, SLAB REINFORCEMENT, EDGE BEAMS AND HOLD-DOWNS TO ENGINEER\'S DESIGN — ISSUED SEPARATELY.','SET OUT TO GRIDLINE INTERSECTIONS (COLUMN CENTRELINES). ALL DIMENSIONS IN mm.');
  noteBlock(B,0,0,notes.map((t,i)=>i?`${i}. ${t}`:t),{head:true});
  return B;
}
/* ---------------------------------------------------------------- TYPICAL BASE CLEAT DETAIL (1:10, on the foundation sheet)
   As detail 101 / 101a. Plan: true column profile cut above the cleat, cleat on the flat web back (single C),
   anchors 35 off the web. Elevation: seen from the cleat side — cleat, column bolts, anchors into the slab. */
function cleatDetail(M){
  const C=cleatFor(M);if(!C)return null;
  const B=new Blk('BASE CLEAT DETAIL'),K=10,c=M.col,ring=ringsOf(c)[0],t=c.t,w=c.w,d=c.d,lip=c.lip;
  const sc=v=>v/K,r=(C.bolt==='M16'?8:6);
  /* ---- plan (x along the column depth, y down the page = flange width; web on top) ---- */
  const px=v=>sc(v),py=u=>sc(u+w/2);           // web outer face at y=0
  B.lay='BASE-CLEATS';
  const zi=0,zf=-C.D;                          // web back face at y=0, cleat leg runs away from the flanges
  B.rect(px(-C.L/2),py(-w/2+zf),px(C.L/2),py(-w/2+zi),'clt');B.line(px(-C.L/2),py(-w/2-CLEAT_T),px(C.L/2),py(-w/2-CLEAT_T),'d');
  const ay=-w/2-C.anc;
  for(const k of [-1,1]){const x=px(k*C.s/2),y=py(ay);B.circle(x,y,sc(r),'blt');B.line(x-sc(r)*1.7,y,x+sc(r)*1.7,y,'d');B.line(x,y-sc(r)*1.7,x,y+sc(r)*1.7,'d')}
  for(const k of [-1,1]){const x=px(k*C.cb/2);B.rect(x-sc(r),py(-w/2-CLEAT_T-12),x+sc(r),py(-w/2+t+10),'blt')}   // column bolts through cleat leg + web
  B.lay='C-COLUMNS';B.poly(ring.map(([u,v])=>[px(v),py(u)]),'cutp');
  B.lay=null;
  const top=py(-w/2-C.D)-1,bot=py(w/2);
  dimH(B,px(-C.L/2),px(C.L/2),py(-w/2+zf),bot+5,String(C.L));
  dimH(B,px(-C.s/2),px(C.s/2),py(ay),bot+10,`${C.s} ANCHORS`);
  dimH(B,px(-C.cb/2),px(C.cb/2),top,top-5,`${C.cb} BOLTS`);
  dimV(B,py(-w/2+zf),py(-w/2),px(C.L/2),px(d/2)+5,String(C.D));dimV(B,py(-w/2+zf),py(ay),px(-C.L/2),px(-d/2)-5,String(C.D-C.anc));
  dimV(B,py(-w/2),py(w/2),px(d/2),px(d/2)+5,String(Math.round(w)));
  B.lay='TEXT';B.text(px(0),bot+19,'PLAN',{sz:2.6,c:'b'});B.lay=null;
  /* ---- elevation (to the right) ---- */
  const ox=px(d/2)+28+sc(d/2),ex=v=>ox+sc(v);
  const gy=bot+2,Y=y=>gy-sc(y),H=300;                // ground (slab top) line level with the plan bottom
  B.lay='SLAB';B.rect(ex(-d/2-90),Y(0),ex(d/2+90),Y(-Math.min(M.S.foundation.slab||100,140)),'slabc');
  const zz=[[d/2,H],[d*.12,H],[d*.04,H+14],[-d*.04,H-14],[-d*.12,H],[-d/2,H]];       // break line across the top
  B.lay='C-COLUMNS';B.poly([[ex(-d/2),Y(0)],[ex(d/2),Y(0)],...zz.map(([x,y])=>[ex(x),Y(y)])],'m');
  if(lip>0){B.line(ex(-d/2+lip),Y(0),ex(-d/2+lip),Y(H),'fl');B.line(ex(d/2-lip),Y(0),ex(d/2-lip),Y(H),'fl')}
  B.lay='BASE-CLEATS';B.rect(ex(-C.L/2),Y(0),ex(C.L/2),Y(CLEAT_H),'clt');
  for(const k of [-1,1]){B.circle(ex(k*C.cb/2),Y(CLEAT_BOLT_Y),sc(r),'blt');B.line(ex(k*C.s/2),Y(0),ex(k*C.s/2),Y(-110),'hid')}
  B.lay=null;
  dimV(B,Y(0),Y(CLEAT_BOLT_Y),ex(C.L/2),ex(d/2)+5,String(CLEAT_BOLT_Y));
  dimV(B,Y(0),Y(CLEAT_H),ex(C.L/2),ex(d/2)+11,String(CLEAT_H));
  B.lay='TEXT';B.text(ex(0),bot+19,'ELEVATION (CLEAT SIDE)',{sz:2.6,c:'b'});
  const nx=ox+sc(d/2)+20,ny=Y(H);
  [`${C.id} BASE CLEAT, ${C.L} x ${C.D} x ${CLEAT_H}`,`2-${C.bolt} BOLTS TO COLUMN WEB AT ${C.cb} CRS`,`2-${C.bolt} EPOXY ANCHORS AT ${C.s} CRS`,`COLUMN ${M.col.name}${M.cols.some(m=>m.double)?' (C2: ONE CLEAT IN EACH C)':''}`,'TO STANDARD DETAIL 101 / 101a']
    .forEach((l,i)=>B.text(nx,ny+i*3.4,l,{sz:2,a:'start'}));
  B.lay=null;flushDims(B);
  title(B,'TYPICAL BASE CLEAT DETAIL','SCALE 1:10');
  B.noScale=true;return B;
}
/* ---------------------------------------------------------------- COLUMN SET-OUT PLAN (cut 200 above datum) */
const PLAN_CUT=200;
function setoutPlan(M){
  const B=new Blk('COLUMN SET-OUT PLAN');
  const E={zlo:M.ext.zlo,zhi:M.ext.zhi,xlo:M.ext.xlo,xhi:M.ext.xhi};
  const girts=M.mem.filter(m=>m.k==='girt'),key=m=>m.wall,lowest={};
  for(const m of girts)lowest[key(m)]=Math.min(lowest[key(m)]??Infinity,m.y0);
  const shown=girts.filter(m=>Math.abs(m.y0-lowest[key(m)])<1);
  const cutPosts=M.mem.filter(q=>q.k==='post'&&q.plan&&q.y0<PLAN_CUT&&q.y1>PLAN_CUT);
  B.lay='G1-GIRTS';for(const m of shown){B.mem(m);B.rect(PZ(m.z0),PX(m.x1),PZ(m.z1),PX(m.x0),m.y0<PLAN_CUT?'m':'mh');if(m.y1<=PLAN_CUT)prismLines(B,m,p=>[PZ(p[2]),PX(p[0])],[0,-1,0])}
  B.lay='M-POSTS-JAMBS';for(const m of cutPosts){B.mem(m);for(const P of m.plan)B.poly(planPoly(P),'cutp')}
  B.lay='C-COLUMNS';
  for(const m of M.cols){B.mem(m);for(const P of m.plan)B.poly(planPoly(P),'cutp');B.mem(null);const cx=PZ(m.z),cy=PX(m.x);B.line(cx-2.4,cy,cx+2.4,cy,'cl');B.line(cx,cy-2.4,cx,cy+2.4,'cl')}
  B.mem(null);B.lay=null;planDims(B,M,E);
  const diag=`DIAGONAL ${rnd(Math.hypot(M.W,M.L))}`;
  dimDiag(B,[PZ(0),PX(M.W)],[PZ(M.L),PX(0)],diag,{ts:[.3,.25,.35,.2,.4,.15,.7,.75,.65,.8]});
  dimDiag(B,[PZ(0),PX(0)],[PZ(M.L),PX(M.W)],diag,{ts:[.7,.75,.65,.8,.6,.85,.3,.25,.35,.2]});
  flushDims(B);
  const sz=2,h=th(sz),gap=.7;
  for(const m of shown){
    const cands=[];
    if(m.wall==='A'||m.wall==='B'){
      const inside=m.wall==='A'?1:-1,yIn=inside>0?PX(m.x0):PX(m.x1),yOut=inside>0?PX(m.x1):PX(m.x0);
      for(const side of [1,-1])for(const t of [.5,.4,.6,.3,.7,.2,.8]){const x=PZ(m.z0+(m.z1-m.z0)*t);cands.push(at(x,side>0?yIn+inside*(gap+h/2):yOut-inside*(gap+h/2),0,sz))}
    }else{
      const inside=m.wall==='GLN'?-1:1,xIn=inside>0?PZ(m.z1):PZ(m.z0),xOut=inside>0?PZ(m.z0):PZ(m.z1);
      for(const side of [1,-1])for(const t of [.5,.4,.6,.3,.7,.2,.8]){const y=PX(m.x0+(m.x1-m.x0)*t);cands.push(at(side>0?xIn+inside*(gap+h/2):xOut-inside*(gap+h/2),y,-90,sz))}
    }
    tag(B,cands,'G1',sz);
  }
  for(const m of M.cols)tag(B,ring(PZ(m.z),PX(m.x),colR(m)/SCALE+.5,m.tag,sz,ringOrder(M,m.x,m.z)),m.tag,sz);
  for(const m of cutPosts){const cx=PZ((m.z0+m.z1)/2),cy=PX((m.x0+m.x1)/2);tag(B,ring(cx,cy,colR(m)/SCALE+.4,m.tag,sz),m.tag,sz)}
  planGrids(B,M);
  title(B,'COLUMN SET-OUT PLAN',`SCALE 1:${SCALE}  —  PLAN CUT ${PLAN_CUT} mm ABOVE SLAB TOP`);
  const hasJ=cutPosts.some(m=>m.tag==='J1'),hasMU=cutPosts.some(m=>m.tag==='MU1');
  noteBlock(B,0,0,['COLUMN SET-OUT NOTES',
    '1. SET OUT ALL COLUMN CENTRELINES FROM THE ORIGIN A/1 (INTERSECTION OF GL-A AND GL-1). ALL DIMENSIONS IN mm TO GRIDLINES.',
    `2. PLAN CUT ${PLAN_CUT} mm ABOVE SLAB TOP. C1 = SINGLE C COLUMN, C2 = BACK-TO-BACK PAIR (CUT, SHOWN AS SECTION OUTLINE). G1 = WALL GIRT (BOTTOM ROW).${hasJ?' J1 = OPENING JAMB (CUT).':''}${hasMU?' MU1 = END WALL MULLION (CUT).':''}`,
    '3. SINGLE C COLUMNS OPEN TOWARDS THE REAR (GL-' + M.n + '); AT GL-1 THE SINGLE C IS REVERSED SO ITS WEB FACES THE SHED INTERIOR.',
    '4. CHECK BOTH DIAGONALS (CORNER COLUMN CENTRE TO CORNER COLUMN CENTRE) ARE EQUAL BEFORE FIXING COLUMNS.'],{head:true});
  return B;
}
const countPieces=list=>list.reduce((t,m)=>t+(m.double?2:1),0);
function roofPlanSchedule(M){
  const by=f=>M.mem.filter(f),rows=[['P1','ROOF PURLIN',M.pur.name,String(by(m=>m.k==='pur').length)]];
  const r1=by(m=>m.tag==='R1'),r2=by(m=>m.tag==='R2');
  if(r1.length)rows.push(['R1','RAFTER (SINGLE C)',M.raf.name,String(countPieces(r1))]);
  if(r2.length)rows.push(['R2','RAFTER (BACK-TO-BACK PAIR)',`2 x ${M.raf.name}`,String(countPieces(r2))]);
  const ep=by(m=>m.k==='eave');if(ep.length)rows.push(['EP1','EAVES C PURLIN',M.eav.name,String(ep.length)]);
  const rb=M.straps.filter(s=>s.roof);if(rb.length)rows.push(['RB1','ROOF STRAP BRACE','50 x 0.95',String(rb.length)]);
  return makeTable({caption:'ROOF FRAMING SCHEDULE',head:['TAG','MEMBER','SECTION','QTY'],wrap:-1,sz:1.9,rows},rows,0,false);
}
/* ---------------------------------------------------------------- ROOF FRAMING PLAN */
function roofFramingPlan(M){
  const B=new Blk('ROOF FRAMING PLAN'),S=M.S,E=M.E;
  const planProj=p=>[PZ(p[2]),PX(p[0])];
  const draw=m=>{B.mem(m);B.rect(PZ(m.z0),PX(m.x1),PZ(m.z1),PX(m.x0),'m');B.mem(null);prismLines(B,m,planProj,[0,-1,0])};
  B.lay='R-RAFTERS';M.mem.filter(m=>m.k==='raf').forEach(draw);
  B.lay='EP1-EAVES';M.mem.filter(m=>m.k==='eave').forEach(draw);
  B.lay='P1-PURLINS';M.mem.filter(m=>m.k==='pur').forEach(draw);
  B.lay='RB1-BRACING';
  for(const s of M.straps.filter(q=>q.roof)){B.pid='s'+M.straps.indexOf(s);B.line(PZ(s.a[1]),PX(s.a[0]),PZ(s.b[1]),PX(s.b[0]),'strap')}B.mem(null);
  B.lay='HIDDEN';for(const m of M.cols)for(const P of m.plan)B.poly(planPoly(P),'hid');
  B.lay='SYMBOL';
  if(M.gable)B.line(PZ(E.zlo)-3,PX(M.W/2),PZ(E.zhi)+3,PX(M.W/2),'ridge');
  const zA=PZ(M.zs[M.n-2]+(M.L-M.zs[M.n-2])/2);
  const arrow=(x0,x1)=>{B.line(zA,PX(x0),zA,PX(x1),'ar');const y=PX(x1),d=PX(x1)>PX(x0)?-1:1;B.poly([[zA,y],[zA-.9,y+d*2.4],[zA+.9,y+d*2.4]],'arh')};
  const arrows=M.gable?[[M.W*.5-450,M.W*.15],[M.W*.5+450,M.W*.85]]:[[M.W*.62,M.W*.3]];
  arrows.forEach(([a,b])=>arrow(a,b));
  B.lay=null;
  const xl=PZ(E.zlo)-6*Math.max(1,ANNO),pX=M.purlinX;
  for(let i=0;i<pX.length-1;i++)dimV(B,PX(pX[i].x),PX(pX[i+1].x),PZ(E.zlo)-.5,xl,String(rnd(pX[i+1].x-pX[i].x)));
  planDims(B,M,E,{zExt:[E.zlo,E.zhi],xExt:[E.xlo,E.xhi],leftChain:true});
  flushDims(B);
  const sz=2,h=th(sz),gap=.6;
  const gapY=[];for(let j=0;j<pX.length-1;j++)gapY.push((PX(pX[j].x)+PX(pX[j+1].x))/2);
  const midY=PX((E.xlo+E.xhi)/2);gapY.sort((a,b)=>Math.abs(a-midY)-Math.abs(b-midY));
  const braced=new Set(M.straps.filter(s=>s.roof).map(s=>s.bay));
  const bays=[...Array(M.n-1).keys()],mid=(M.n-2)/2;
  const free=bays.filter(i=>!braced.has(i)),bayOrder=(free.length?free:bays).sort((a,b)=>Math.abs(a-mid)-Math.abs(b-mid)||b-a);
  // P1 — one tag per purlin row, in a bay clear of bracing
  for(const {m} of pX){
    const yTop=PX(m.x1),yBot=PX(m.x0),cands=[];
    for(const i of bayOrder.slice(0,3))for(const f of [.5,.35,.65])for(const side of [-1,1]){const z=M.zs[i]+(M.zs[i+1]-M.zs[i])*f;cands.push(at(PZ(z),side<0?yTop-gap-h/2:yBot+gap+h/2,0,sz))}
    tag(B,cands,'P1',sz);
  }
  // R1 / R2 — on every rafter line, rotated, beside it in a gap between purlins
  for(let i=0;i<M.n;i++){
    const rs=M.mem.filter(m=>m.k==='raf'&&m.frame===i);if(!rs.length)continue;
    const cs=M.cols.filter(m=>m.frame===i),zmin=Math.min(...rs.map(m=>m.z0),...cs.map(m=>m.z0)),zmax=Math.max(...rs.map(m=>m.z1),...cs.map(m=>m.z1)),dirs=i===M.n-1?[-1,1]:[1,-1],cands=[];
    for(const d of dirs)for(const gy of gapY)cands.push(at(d>0?PZ(zmax)+gap+h/2:PZ(zmin)-gap-h/2,gy,-90,sz));
    tag(B,cands,rs[0].tag,sz);
  }
  // EP1 — one per side, outside or inside the eaves line
  for(const side of ['A','B']){
    const es=M.mem.filter(m=>m.k==='eave'&&m.side===side);if(!es.length)continue;
    const cands=[];for(const m of es.slice().sort((a,b)=>Math.abs(a.bay-mid)-Math.abs(b.bay-mid)))for(const f of [.5,.3,.7]){const z=PZ(m.z0+(m.z1-m.z0)*f);
      const out=side==='A'?PX(m.x1)-gap-h/2:PX(m.x0)+gap+h/2,inn=side==='A'?PX(m.x0)+gap+h/2:PX(m.x1)-gap-h/2;cands.push(at(z,out,0,sz),at(z,inn,0,sz))}
    tag(B,cands,'EP1',sz);
  }
  // RB1 — along one strap of each X
  const rbs=M.straps.filter(s=>s.roof);
  for(let i=0;i<rbs.length;i+=2){
    const s=rbs[i],a=[PZ(s.a[1]),PX(s.a[0])],b=[PZ(s.b[1]),PX(s.b[0])],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy),T=[dx/L,dy/L],N=[-T[1],T[0]];
    const rot=normRot(Math.atan2(dy,dx)*180/Math.PI),off=.5+gap+h/2,cands=[];
    for(const t of [.3,.7,.25,.75,.35,.65,.2,.8,.4,.6,.15,.85,.45,.55,.1,.9])for(const side of [1,-1])cands.push(at(a[0]+T[0]*L*t+N[0]*side*off,a[1]+T[1]*L*t+N[1]*side*off,rot,sz));
    tag(B,cands,'RB1',sz);
  }
  const fsz=2.1,fw=tw(`FALL ${S.pitch}°`,fsz);
  for(const [a,b] of arrows){const ya=PX((a+b)/2),fc=[];
    for(const gy of gapY.slice().sort((p,q)=>Math.abs(p-ya)-Math.abs(q-ya)))for(const s of [1,-1])fc.push(at(zA+s*(fw/2+1.2),gy,0,fsz));
    placeText(B,fc,`FALL ${S.pitch}°`,fsz,{c:'b',lay:'TEXT'});
  }
  if(M.gable){
    const rc=[],ry=PX(M.W/2);
    for(const i of bays)for(const f of [.5,.3,.7])for(const s of [-1,1])rc.push(at(PZ(M.zs[i]+(M.zs[i+1]-M.zs[i])*f),ry+s*(gap+th(fsz)/2),0,fsz));
    placeText(B,rc,'RIDGE',fsz,{c:'b',lay:'TEXT'});
  }
  planGrids(B,M);
  title(B,'ROOF FRAMING PLAN');
  noteBlock(B,0,0,['ROOF FRAMING NOTES',
    `1. P1 = ROOF PURLIN (CONTINUOUS GL-1 TO GL-${M.n}, SPLICED / LAPPED OVER RAFTERS WHERE LONGER THAN STOCK); R1 = SINGLE C RAFTER; R2 = BACK-TO-BACK RAFTER PAIR; EP1 = EAVES C PURLIN; RB1 = ROOF STRAP BRACE (50 x 0.95, 6-14g TEK SCREWS EACH END, TENSIONED).`,
    '2. ROOF MEMBERS SHOWN IN PLAN; COLUMNS BELOW ARE DASHED. PURLINS ARE SET IN 200 FROM THE APEX AND AT THE EAVE FAR ENOUGH (MIN 200) TO CLEAR THE SQUARE-CUT COLUMN TOP.',
    '3. DIMENSIONS AT LEFT ARE PURLIN CENTRES ACROSS THE ROOF. ALL DIMENSIONS IN mm.'],{head:true});
  return B;
}
const fmtLens=(arr)=>{const g={};arr.forEach(v=>{const k=rnd(v);g[k]=(g[k]||0)+1});return Object.entries(g).sort((a,b)=>b[0]-a[0]).map(([l,c])=>`${l} x${c}`)};
function wrapJoin(items,maxChars=46,sep=',  '){const lines=[];let cur='';for(const it of items){if(cur&&(cur+it).length>maxChars){lines.push(cur.slice(0,cur.length-sep.length).trim());cur=''}cur+=it+sep}if(cur)lines.push(cur.slice(0,cur.length-sep.length).trim());return lines.length?lines:['-']}

const parseStock=str=>[...new Set(String(str||'').split(/[ ,;]+/).map(Number).filter(n=>n>=300))].sort((a,b)=>a-b);
/* ---------------------------------------------------------------- SCHEDULES + CUT LIST (cover sheet) */
/* Cut list: pieces from the model, grouped by section, packed into stock lengths
   (best-fit decreasing, saw kerf per cut). Each bar is then shrunk to the shortest stock length it fits.
   Members running the length of the shed that are longer than the longest stock are split over a portal (†). */
function cutList(M,doc){
  const stock=parseStock(doc.stock),kerf=Math.max(0,+doc.kerf||0),maxS=stock.length?stock.at(-1):12000;
  const pieces=[],add=(tag,sec,len,mark='',q=1)=>{for(let i=0;i<q;i++)pieces.push({tag,sec,len:Math.round(len),mark})};
  const splitZ=(tag,sec,z0,z1,q)=>{let s=z0;while(z1-s>maxS+1e-6){const c=M.zs.filter(z=>z>s+1&&z-s<=maxS),cut=c.length?c.at(-1):s+maxS;add(tag,sec,cut-s,'†',q);s=cut}add(tag,sec,z1-s,'†',q)};
  for(const m of M.mem){
    if(m.k==='slab')continue;const q=m.double?2:1;
    if(m.t==='ext'&&!m.plan&&m.k!=='raf'&&m.len>maxS)splitZ(m.tag,m.sec.name,m.z0,m.z1,q);
    else add(m.tag,m.sec.name,m.len,'',q);
  }
  for(const s of M.straps)add(s.tag,'STRAP 50x0.95',s.len+200);
  const groups={};for(const p of pieces)(groups[p.sec]??=[]).push(p);
  const out=[];
  for(const sec of Object.keys(groups).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}))){
    const list=groups[sec].slice().sort((a,b)=>b.len-a.len),bars=[],special=[];
    for(const p of list){
      if(p.len>maxS){special.push(p);continue}
      let best=null,bestRem=Infinity;
      for(const b of bars){const rem=maxS-(b.need+(b.cuts.length?kerf:0)+p.len);if(rem>=-1e-6&&rem<bestRem){best=b;bestRem=rem}}
      if(!best){best={cuts:[],need:0};bars.push(best)}
      best.need+=(best.cuts.length?kerf:0)+p.len;best.cuts.push(p);
    }
    const pat={};
    for(const b of bars){
      b.stock=stock.find(x=>x>=b.need-1e-6)??maxS;
      const key=b.stock+'|'+b.cuts.map(c=>c.tag+c.len+c.mark).join(',');
      (pat[key]??={stock:b.stock,cuts:b.cuts,off:b.stock-b.need,n:0}).n++;
    }
    const rows=Object.values(pat).sort((a,b)=>b.stock-a.stock||b.n-a.n).map(r=>({stock:String(r.stock),qty:r.n,cuts:r.cuts.map(c=>`${c.tag} ${c.len}${c.mark}`),off:String(Math.round(r.off))}));
    const sp={};for(const p of special){const k=p.tag+'|'+p.len;(sp[k]??={L:Math.ceil(p.len/100)*100,p,n:0}).n++}
    for(const v of Object.values(sp))rows.push({stock:`${v.L}*`,qty:v.n,cuts:[`${v.p.tag} ${v.p.len}`],off:String(v.L-v.p.len)});
    const lm=rows.reduce((t,r)=>t+parseFloat(r.stock)*r.qty,0)/1000,net=list.reduce((t,p)=>t+p.len,0)/1000;
    out.push({sec,rows,lm,net,waste:lm>0?(1-net/lm)*100:0,pieces:list.length});
  }
  return{groups:out,kerf,stock,maxS};
}
/* ---------------------------------------------------------------- PARTS LIST (kitset bill of materials)
   Every physical piece, cut to length, with its holes, grade and coating, grouped into part marks
   (identical section + length + holes = one mark), plus the brackets, bolts, anchors and screws.
   This is what the manufacturer makes and what the client's kitset is packed and checked against. */
const CONN=typeof CONNECTIONS!=='undefined'?CONNECTIONS:{haunch:[],apex:[],base:[],eave:null};
const SHIP_MAX=11800;   // longest piece that fits a 40 ft container (12.03 m inside) with handling room
const gradeOf=sec=>{const n=sec.name||'',t=sec.t||0;
  if(/^MC/.test(n))return t<1.5?'G500':'G450';if(/^MS/.test(n))return t<1?'G550':t<1.5?'G500':'G450';
  if(/^Strap/.test(n))return 'G550';if(/^FB/.test(n))return 'Grade 300';if(/UB/.test(n))return 'Grade 300';return 'G450'};
const coatOf=sec=>/^FB/.test(sec.name)?'hot-dip galvanised':/UB/.test(sec.name)?'hot-dip galvanised':'Z275 galvanised';
const STRAP50={name:'Strap 50 x 0.95',kg:.373,t:.95,d:50};   // standard strap brace (G550, Z275)
/* standard connections by section depth and roof pitch (src/data/connections.js) */
const depthOf=sec=>Math.round((sec.d||0));
const STD_PITCH={gable:[11,15,22],skillion:[5]};
function connFor(kind,sec,pitch,pos){const d=depthOf(sec),list=CONN[kind]||[];
  return list.find(c=>c.depth===d&&(kind==='base'||Math.abs(c.pitch-pitch)<.51)&&(!pos||c.pos===pos))||null}
function stdConnOK(name,S){const d=Math.round(parseFloat(String(name).replace(/^MC\s*/,''))),gable=S.type!=='skillion';
  if(!CONN.haunch.length)return true;
  return CONN.haunch.some(c=>c.depth===d&&Math.abs(c.pitch-S.pitch)<.51&&c.pos==='lower')&&(gable?CONN.apex.some(c=>c.depth===d&&Math.abs(c.pitch-S.pitch)<.51):CONN.haunch.some(c=>c.depth===d&&Math.abs(c.pitch-S.pitch)<.51&&c.pos==='upper'))}
const holeTxt=hs=>{if(!hs.length)return'';const g={};for(const h of hs){const k=`${h.end}|${h.at}|${h.dia}|${h.face||'web'}`;(g[k]??=[]).push(h.off)}
  return Object.entries(g).map(([k,offs])=>{const [end,at,dia,face]=k.split('|');offs.sort((a,b)=>a-b);
    return`${offs.length}×Ø${dia} ${face} @ ${at} from ${end}${offs.length>1?` (${offs.map(o=>(o>0?'+':'')+o).join(' / ')} off centre)`:''}`}).join('; ')};
/* PUNCH SCHEDULE — every hole of a part mark for the roll former / punch: X along the member from End A, Y across the
   web from the web centreline (+ towards the rafter top flange / the column's inside face), diameter. End A is the base of a
   column and the eave (low) end of a rafter, so X runs the way the member is read on the drawings. Values are the
   dimensioned catalogue positions from the standard details (not scaled from the drawing). */
const END_A={base:1,'eave end':1,'low end':1};
function punchOf(g,M){if(!g.holes.length)return{endA:'',endB:'',punch:[]};
  const col=g.role==='col',endA=col?'base':M.gable?'eave end':'low end',endB=col?'top':M.gable?'apex end':'high end';
  const punch=g.holes.map(h=>({x:END_A[h.end]?h.at:g.len-h.at,y:h.off,dia:h.dia,face:h.face||'web',br:h.br||''})).sort((a,b)=>a.x-b.x||a.y-b.y);
  return{endA,endB,punch}}
/* purlin / girt fixings — Metalcraft fixings table (screws per connection to a cold formed support):
   single span fixS, lapped fixL. Used by the parts list and sent to the 3D model so both count the same. */
function fixingsFor(S,doc){
  const ss=memberSections(S),lapped=(doc&&doc.desLapped)==='lapped'&&S.bays.length>1,key=nm=>(/MS\s*(\d+)\s*x\s*([\d.]+)/.exec(nm)||[]).slice(1).join(' x ');
  const f=nm=>{const h=typeof METALCRAFT!=='undefined'&&METALCRAFT.hats[key(nm)];if(!h)return null;const [n,g]=(lapped?h.fixL:h.fixS).split('/');return{n:+n,g}};
  return{pur:f(ss.pur[S.pur][0]),girt:f(ss.gir[S.gir][0]),lapped,maxL:Math.min(+(doc&&doc.maxPiece)||SHIP_MAX,SHIP_MAX)/1000};
}
/* end-wall girt ends: at a column / post, or at the gable rafter (same rule as the 3D model) */
function endGirtEnds(M,m){
  const y=(m.y0+m.y1)/2,zc=(m.z0+m.z1)/2;
  const sup=[{x:0,d:M.col.d},{x:M.W,d:M.col.d},...M.mem.filter(q=>q.k==='post'&&q.plan&&Math.abs((q.z0+q.z1)/2-zc)<450&&y>=q.y0-10&&y<=q.y1+10).map(q=>({x:(q.x0+q.x1)/2,d:q.x1-q.x0}))];
  return[m.x0,m.x1].map(x=>sup.some(q=>Math.abs(q.x-x)<=q.d/2+30)?'support':'rafter');
}
function partsList(M,doc){
  const S=M.S,maxL=Math.min(+doc.maxPiece||SHIP_MAX,SHIP_MAX),pieces=[],notes=[],hw={},bump=(k,spec,qty,unit='no.')=>{if(qty>0)(hw[k+'|'+spec]??={group:k,spec,qty:0,unit}).qty+=qty};
  const pitch=S.pitch,lapped=doc.desLapped==='lapped'&&S.bays.length>1;
  const piece=(o)=>{pieces.push({holes:[],...o,len:Math.round(o.len)})};
  const loc=m=>m.frame!=null?`GL-${m.frame+1}`:m.wall?`wall ${m.wall}`:m.k==='eave'?'eaves':m.k==='pur'?'roof':'';
  /* runs along the building (purlins, girts) are cut over the portals: single span = one bay per piece;
     lapped = up to two bays per piece, extended past each internal portal by half the lap (15 % of the longer span) */
  const lapAt=z=>{const k=M.zs.findIndex(v=>Math.abs(v-z)<1);return k<0?0:.15*Math.max(S.bays[k-1]||0,S.bays[k]||0)*1000/2};
  const runPieces=(m,role,desc)=>{const inner=M.zs.filter(z=>z>m.z0+300&&z<m.z1-300);/* runs overhang the end portals slightly: no stubs */let cuts=m.k==='eave'?[m.z0,m.z1]:[m.z0,...inner,m.z1];
    if(lapped&&m.k!=='eave'){const g=[cuts[0]];let i=0;while(i<cuts.length-1){let j=Math.min(i+2,cuts.length-1);if(cuts[j]-cuts[i]>maxL)j=i+1;g.push(cuts[j]);i=j}cuts=g}
    for(let i=0;i<cuts.length-1;i++){let a=cuts[i],b=cuts[i+1];
      if(lapped&&m.k!=='eave'){if(i>0)a-=lapAt(cuts[i]);if(i<cuts.length-2)b+=lapAt(cuts[i+1])}
      const L=b-a,n=Math.ceil(L/maxL-1e-9);for(let k=0;k<n;k++)piece({tag:m.tag,role,desc,sec:m.sec,len:L/n,where:loc(m)||(m.k==='pur'?'roof':'')})}};
  for(const m of M.mem){
    if(m.k==='slab')continue;const q=m.double?2:1;
    if(m.k==='col'){
      /* base: SED baseplate bracket(s); knee: haunch bracket — column holes from the bracket top, which sits a fixed height
         above the rafter's top corner at the column face (as in the standard detail) */
      const base=connFor('base',m.sec,pitch),side=m.gx||(m.x>M.W/2?'A':'B'),pos=M.gable||side==='B'?'lower':'upper',knee=connFor('haunch',m.sec,pitch,pos),holes=[];
      if(base)holes.push({end:'base',at:35,off:-base.boltCrs/2,dia:base.dia,face:'web',br:base.mark+' base cleat'},{end:'base',at:35,off:base.boltCrs/2,dia:base.dia,face:'web',br:base.mark+' base cleat'});
      if(knee){const rf=M.mem.find(r=>r.k==='raf'&&r.frame===m.frame&&(M.gable?r.seg===(side==='B'?0:1):true));
        const cy=rf?(side==='B'?rf.polys[0][0][1]:rf.polys[0][1][1]):m.len,plateTop=cy+knee.plateTopAboveRafterTop,drop=Math.round(m.len-plateTop);
        if(Math.abs(drop)>5){const msg=`${side==='A'&&!M.gable?'High-side':M.gable?'Portal':'Low-side'} column tops are ${Math.abs(drop)} mm ${drop>0?'above':'below'} the ${knee.mark} bracket top (flush in the standard detail) — the column length and the holes from the top need checking against the detail.`;if(!notes.includes(msg))notes.push(msg)}
        for(const h of knee.col){const at=drop+h.at;holes.push({end:'top',at,off:h.off,dia:h.dia,face:'web',br:knee.mark+' haunch bracket'});
          if(at<h.dia){const msg=`${knee.mark}: the top bolt holes fall ${at<0?'above the column top':`only ${at} mm from the column top`} — lengthen the columns to the bracket top (as in the standard detail) before ordering.`;if(!notes.includes(msg))notes.push(msg)}}}
      for(let k=0;k<q;k++)piece({tag:m.tag,role:'col',desc:m.double?'Portal column (one C of a back-to-back pair)':'Portal column',sec:m.sec,len:m.len,holes,where:`GL-${m.frame+1} / ${side}`});
      if(base){bump('Brackets',`${base.mark} — ${base.t} mm SED baseplate bracket, ${base.L} long`,q);bump('Bolts',`${base.bolt} 8.8/S bolt, nut and washers`,2);bump('Anchors',base.anchor,2*q)}
      else bump('Pending connections',`Base connection, ${m.sec.name} column (joints)`,1);
      if(knee){bump('Brackets',`${knee.mark} — 3 mm haunch bracket plate, ${knee.pitch}°${knee.pos==='upper'?' upper':''}`,q);bump('Bolts',`${knee.bolt} 8.8/S bolt, nut and washers`,knee.bolts)}
      else bump('Pending connections',`Knee connection, ${m.sec.name}, ${pitch}° roof (joints)`,1);
      if(CONN.eave&&S.eaves){const e=m.double?CONN.eave.double:CONN.eave.single;bump('Brackets',`${e.mark} — ${e.desc}`,1);bump('Screws',`14 g self-drilling screw, eaves purlin to ${e.mark} (${e.screws} per bracket)`,e.screws)}
    }else if(m.k==='raf'){
      const gable=M.gable,holes=[],ends=gable?(m.seg===0?['knee','apex']:['apex','knee']):['knee','kneeUp'];
      const kL=connFor('haunch',m.sec,pitch,'lower'),kU=connFor('haunch',m.sec,pitch,'upper'),ap=connFor('apex',m.sec,pitch);
      ends.forEach((e,ei)=>{const c=e==='knee'?kL:e==='kneeUp'?kU:ap,end=(e==='apex'?'apex end':gable?'eave end':ei===0?'low end':'high end');if(c)for(const h of c.raf)holes.push({end,at:h.at,off:h.off,dia:h.dia,face:'web',br:c.mark+(e==='apex'?' apex bracket':' haunch bracket')})});
      if(m.len>maxL)notes.push(`GL-${m.frame+1} rafter is ${Math.round(m.len)} mm — longer than ${maxL} mm, so it needs a splice (add a splice connection to the library).`);
      for(let k=0;k<q;k++)piece({tag:m.tag,role:'raf',desc:m.double?'Portal rafter (one C of a back-to-back pair)':'Portal rafter',sec:m.sec,len:m.len,holes,where:`GL-${m.frame+1}${gable?(m.seg===0?' B side':' A side'):''}`});
      if(gable&&m.seg===0){if(ap){bump('Brackets',`${ap.mark} — 3 mm apex bracket plate, ${ap.pitch}°`,q);bump('Bolts',`${ap.bolt} 8.8/S bolt, nut and washers`,ap.bolts)}else bump('Pending connections',`Apex connection, ${m.sec.name}, ${pitch}° roof (joints)`,1)}
    }else if(m.k==='pur'||m.k==='girt'||m.k==='eave'){
      const role=m.k==='pur'?'pur':m.k==='girt'?'girt':'eave',desc=m.k==='pur'?'Roof purlin':m.k==='girt'?(m.t==='box'?'End-wall girt':'Side-wall girt'):'Eaves purlin';
      if(m.t==='box'){const n=Math.ceil(m.len/maxL-1e-9),ends=m.k==='girt'?endGirtEnds(M,m):[],skip=[0,0];
        /* typical details: flush girt at a column / post -> 120x80x2 L bracket (8-14g) in place of the purlin-table screws;
           girt end at the gable rafter -> 3 mm girt cleat with 4-12g (the trimmed girt is still screwed to the portal web) */
        ends.forEach((e,k)=>{if(e==='support'&&S.gableflush){bump('Brackets','Girt L bracket 120 x 80 x 2, 165 deep (flush girt)',1);bump('Screws','14 g self-drilling screw, girt L bracket (8 per bracket)',8);skip[k]=1}
          else if(e==='rafter'){bump('Brackets','Girt cleat 3 mm, gable girt to rafter',1);bump('Screws','12 g self-drilling screw, girt cleat (4 per cleat)',4)}});
        for(let k=0;k<n;k++)piece({tag:m.tag,role,desc,sec:m.sec,len:m.len/n,where:loc(m),skipConn:(k===0?skip[0]:0)+(k===n-1?skip[1]:0)})}
      else runPieces(m,role,desc);
    }else{
      const desc=m.role==='jamb'?'Opening jamb':m.role==='head'?'Opening head':m.role==='mullion'?'End-wall post':m.tag;
      for(let k=0;k<q;k++)piece({tag:m.tag,role:m.role||m.k,desc,sec:m.sec,len:m.len,where:loc(m)});
    }
  }
  /* strap braces: single or doubled (from the design check), 6-14g tek screws each end through both layers */
  const layers=(M.design&&M.design.calc&&M.design.calc.br&&M.design.calc.br.layers)||1;
  for(const s of M.straps)for(let k=0;k<layers;k++)piece({tag:s.tag,role:'brace',desc:(s.roof?'Roof strap brace':'Wall strap brace')+(layers>1?' (doubled)':''),sec:STRAP50,len:s.len+200,holes:[],where:s.roof?`roof bay ${s.bay+1}`:`wall ${s.wall} bay ${s.bay+1}`});
  bump('Screws','14 g self-drilling screw, strap braces (6 each end)',M.straps.length*12);
  if(M.straps.length)bump('Brackets','Strap brace tensioner',M.straps.length);
  /* purlin and girt screws — Metalcraft fixings table, per connection to a cold formed support */
  for(const role of ['pur','girt']){const ps=pieces.filter(p=>p.role===role);if(!ps.length)continue;
    const h=METALCRAFT.hats[(/MS\s*(\d+)\s*x\s*([\d.]+)/.exec(ps[0].sec.name)||[]).slice(1).join(' x ')];if(!h)continue;
    const per=lapped?h.fixL:h.fixS,[n,g]=per.split('/'),conns=ps.reduce((t,p)=>t+2-(p.skipConn||0),0);
    bump('Screws',`${g.replace('g',' g')} self-drilling screw, ${role==='pur'?'purlin':'girt'} to portal (${per} per connection)`,conns*(+n));}
  /* group into part marks */
  const key=p=>[p.sec.name,p.len,p.desc,JSON.stringify(p.holes.map(h=>[h.end,h.at,h.off,h.dia,h.face]).sort())].join('|');
  const groups={};for(const p of pieces)(groups[key(p)]??={...p,qty:0,where:new Set()}).qty++,groups[key(p)].where.add(p.where);
  const order=['col','raf','eave','pur','girt','mullion','post','jamb','head','brace'];
  const list=Object.values(groups).sort((a,b)=>(order.indexOf(a.role)+1||99)-(order.indexOf(b.role)+1||99)||a.tag.localeCompare(b.tag)||b.len-a.len);
  const seq={};for(const g of list){seq[g.tag]=(seq[g.tag]||0)+1;g.mark=`${g.tag}-${seq[g.tag]}`;g.grade=gradeOf(g.sec);g.coat=coatOf(g.sec);g.kgEach=(g.sec.kg||0)*g.len/1000;g.kgTotal=g.kgEach*g.qty;g.holeText=holeTxt(g.holes);Object.assign(g,punchOf(g,M));g.where=[...g.where].filter(Boolean).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true})).join(', ')}
  const bySec={};for(const g of list){const s=(bySec[g.sec.name]??={sec:g.sec.name,grade:g.grade,coat:g.coat,pieces:0,m:0,kg:0,longest:0});s.pieces+=g.qty;s.m+=g.len*g.qty/1000;s.kg+=g.kgTotal;s.longest=Math.max(s.longest,g.len)}
  const hardware=Object.values(hw).sort((a,b)=>a.group.localeCompare(b.group)||a.spec.localeCompare(b.spec));
  const EXTRA_KG={'Girt L bracket':.52,'Girt cleat 3 mm':.28};   // 120x80x2x165 angle; 120x100x3 plate
  const brKg=hardware.filter(h=>h.group==='Brackets').reduce((t,h)=>{const c=[...CONN.base,...CONN.haunch,...CONN.apex].find(c=>h.spec.startsWith(c.mark+' '));const x=Object.keys(EXTRA_KG).find(k=>h.spec.startsWith(k));return t+(c?c.kg*h.qty:x?EXTRA_KG[x]*h.qty:0)},0);
  const pend=hardware.filter(h=>h.group==='Pending connections');
  if(pend.length)notes.push(`${pend.reduce((t,h)=>t+h.qty,0)} connection(s) are not in the connection library yet — their brackets, bolts and member holes are missing from this list.`);
  const pads=M.pads||[],padM3=pads.reduce((t,p)=>t+(p.shape==='round'?Math.PI/4:1)*(p.pad/1000)**2*p.depth/1000,0);
  return{parts:list,bySec:Object.values(bySec),hardware,notes,steelKg:list.reduce((t,g)=>t+g.kgTotal,0),bracketKg:brKg,pieces:pieces.length,maxL,lapped,
    site:{pads:pads.length,padM3,slabM3:S.foundation.showSlab?(M.ext.xhi-M.ext.xlo)*(M.ext.zhi-M.ext.zlo)/1e6*Math.max(75,S.foundation.slab)/1000:0}};
}
/* ---------------------------------------------------------------- DESIGN BASIS (cover sheet) — from the AS/NZS design check */
function designBasisSpec(M){
  const C=M.design&&M.design.calc,doc=M.doc,S=M.S,rows=[];
  if(C&&C.wd){const wd=C.wd,gd=C.gd,fail=C.checks.filter(c=>c.u>1);
    rows.push(['IMPORTANCE LEVEL',`IL${wd.il} — 50 YEAR DESIGN WORKING LIFE; WIND ULS 1/${wd.Rwu}, SLS 1/25`,'1170.0 T3.3'],
      ['WIND',`REGION ${wd.region}, ${wd.tc}, Mz,cat ${wd.mz.toFixed(2)}, Mt ${wd.mt.toFixed(2)}${wd.mlee>1?`, Mlee ${wd.mlee.toFixed(2)}`:''}. V,des ${wd.vdu.toFixed(1)} m/s ULS (${wd.vds.toFixed(1)} SLS), q ${wd.qu.toFixed(2)} kPa ULS (${wd.qs.toFixed(2)} SLS)`,'1170.2'],
      ['INTERNAL PRESSURE',wd.dom?'DOMINANT OPENING ASSUMED (ROLLER DOORS): Cpi +0.70 / -0.65':'NO DOMINANT OPENING: Cpi +0.20 / -0.30','1170.2 T5.1'],
      ['SNOW',gd.sg>0?`sg ${gd.sg.toFixed(2)} kPa, ROOF s = ${gd.mu.toFixed(2)} x ${gd.sg.toFixed(2)} = ${gd.s.toFixed(2)} kPa`:'NO SNOW LOAD (SITE BELOW THE SNOW ZONE ALTITUDE)','1170.3'],
      ['DEAD / LIVE',`ROOF ${gd.gRoof.toFixed(2)} kPa + STEEL SELF WEIGHT; ROOF LIVE ${gd.q.toFixed(2)} kPa`,'1170.1'],
      ['MEMBER DESIGN',`AS/NZS 4600:2018 (DSM, METALCRAFT SECTION DATA); MS TOP HATS FROM THE METALCRAFT STRUCTURAL GUIDE (2020). ${C.ok?'ALL CHECKS PASS':'CHECKS NOT PASSED: '+fail.map(c=>c.name.toUpperCase()).join(', ')}.`,'4600']);
  }else rows.push(['DESIGN CHECK','NOT AVAILABLE — SEE THE QC STEP','-']);
  rows.push(['FRAMING',`COLUMNS ${M.col.name}, RAFTERS ${M.raf.name}, GIRTS ${M.gir.name} AT ${rnd(S.gsp*1000)} MAX, PURLINS ${M.pur.name} AT ${rnd(S.psp*1000)} MAX. ${doc.desBase==='fixed'?'FIXED':'PINNED'} BASES.`,'MODEL']);
  return{caption:'DESIGN BASIS — AS/NZS 1170 LOADS, AS/NZS 4600 MEMBERS',head:['ITEM','VALUE','REFERENCE'],wrap:1,sep:' ',rows:rows.map(r=>[r[0],[].concat(r[1]).join(' ').split(' '),r[2]]),
    foot:['DESIGN CHECKED WITH THE DESIGNER\'S SOFTWARE — TO BE REVIEWED AND CERTIFIED (PS1) BY A CHARTERED PROFESSIONAL ENGINEER. '+(connSheetKeys(S).keys.length?'PORTAL CONNECTIONS ARE THE STANDARD BRACKETS ON THE CONNECTION SHEETS.':'PORTAL CONNECTIONS ARE SPECIFIC DESIGN.')]};
}
const fmtKg=(list,lenFn,kg)=>kg==null?'N/A':(list.reduce((t,m)=>t+lenFn(m)*(m.double?2:1),0)/1000*kg).toFixed(1);
/* table specs — the packer splits long tables across the cover and continuation sheets */
function scheduleSpecs(M,doc){
  const S=M.S,F=S.foundation,by=f=>M.mem.filter(f);
  const column={caption:'COLUMN SCHEDULE',head:['TAG','SECTION','GRID','ALONG FROM GL-1','ACROSS FROM GL-A','TOP LEVEL','LENGTH','FOOTING'],wrap:-1,weights:[1,1.7,1,1.6,1.6,1.4,1.3,1.2],
    rows:M.cols.map(m=>[m.tag,`${m.double?'2 x ':''}${m.sec.name}`,`${m.gx}/${m.gz}`,String(rnd(m.z)),String(rnd(M.W-m.x)),String(rnd(m.top)),String(rnd(m.len)),M.pads.length?'F1':'-']),
    foot:['TOP LEVEL = 30 BELOW TOP OF THE EAVES C PURLIN, SQUARE CUT (ROOF SUPPORT DATUM WHEN EAVES PURLINS ARE OFF), ABOVE SLAB TOP (DATUM ±0). C2 = BACK-TO-BACK PAIR OF IDENTICAL C SECTIONS (LENGTH IS EACH C).',
      'ALL COLUMNS AND RAFTERS SQUARE CUT - NO MITRES OR CHAMFERS. RAFTERS BUTT THE INSIDE COLUMN FACE (TOP CORNER) AND EACH OTHER AT THE APEX (BOTTOM CORNERS). COLUMNS FINISH ON THE FOUNDATION DATUM — BASE CLEATS, KNEE AND APEX BRACKETS AND BOLTS TO THE ENGINEER\'S / MANUFACTURER\'S DETAIL.']};
  const mrows=[],add=(tag,desc,sec,list,lenFn,kg)=>{if(!list.length)return;const lens=[];for(const m of list)for(let i=0;i<(m.double?2:1);i++)lens.push(lenFn(m));mrows.push([tag,desc,sec,String(lens.length),fmtLens(lens),fmtKg(list,lenFn,kg)])};
  const L=m=>m.len;
  add('C1','PORTAL COLUMN (SINGLE C)',M.col.name,by(m=>m.tag==='C1'),L,M.col.kg);
  add('C2','PORTAL COLUMN (BACK-TO-BACK PAIR)',`2 x ${M.col.name}`,by(m=>m.tag==='C2'),L,M.col.kg);
  add('R1','RAFTER (SINGLE C)',M.raf.name,by(m=>m.tag==='R1'),L,M.raf.kg);
  add('R2','RAFTER (BACK-TO-BACK PAIR)',`2 x ${M.raf.name}`,by(m=>m.tag==='R2'),L,M.raf.kg);
  add('P1','ROOF PURLIN',M.pur.name,by(m=>m.k==='pur'),L,M.pur.kg);
  add('EP1','EAVES C PURLIN',M.eav.name,by(m=>m.k==='eave'),L,M.eav.kg);
  add('G1','WALL GIRT',M.gir.name,by(m=>m.k==='girt'),L,M.gir.kg);
  add('MU1','END WALL MULLION',M.post.name,by(m=>m.tag==='MU1'),L,M.post.kg);
  add('J1','OPENING JAMB',M.jamb.name,by(m=>m.tag==='J1'),L,M.jamb.kg);
  add('H1','OPENING HEAD (NOT A DESIGNED LINTEL)',M.jamb.name,by(m=>m.tag==='H1'),L,M.jamb.kg);
  add('SL1','WINDOW SILL',M.jamb.name,by(m=>m.tag==='SL1'),L,M.jamb.kg);
  for(const [tag,desc] of [['XB1','WALL X STRAP BRACE'],['RB1','ROOF X STRAP BRACE']]){const st=M.straps.filter(s=>s.tag===tag);
    if(st.length)mrows.push([tag,desc,'STRAP 50 x 0.95',String(st.length),fmtLens(st.map(s=>s.len+200)),(st.reduce((t,s)=>t+s.len+200,0)/1000*.373).toFixed(1)])}
  if(M.pads.length){const vol=M.pads.reduce((t,p)=>t+(p.shape==='round'?Math.PI*(p.pad/2000)**2:(p.pad/1000)**2)*(p.depth/1000),0);
    mrows.push(['F1','PAD FOOTING (CONCRETE)',F.shape==='round'?`Ø${F.pad}`:`${F.pad} x ${F.pad}`,String(M.pads.length),[`${F.depth} DEEP`,`${vol.toFixed(2)} m³ TOTAL`],'-'])}
  if(M.slab){const a=(M.ext.xhi-M.ext.xlo)*(M.ext.zhi-M.ext.zlo)/1e6;mrows.push(['SLAB','CONCRETE SLAB',`${F.slab} THICK`,'1',[`${rnd(M.ext.xhi-M.ext.xlo)} x ${rnd(M.ext.zhi-M.ext.zlo)}`,`${a.toFixed(1)} m², ${(a*F.slab/1000).toFixed(2)} m³`],'-'])}
  const member={caption:'MEMBER SCHEDULE',head:['TAG','DESCRIPTION','SECTION','QTY','LENGTHS mm (length x qty)','MASS kg'],wrap:4,rows:mrows,
    foot:['FROM MODEL — PRELIMINARY. QTY AND LENGTHS ARE INDIVIDUAL PIECES (A BACK-TO-BACK PAIR COUNTS AS 2). EXCLUDES LAPS, SPLICES, BRACKETS AND FIXINGS.',
      'MASS FROM MANUFACTURER CATALOGUE kg/m WHERE PUBLISHED; N/A = MASS NOT PUBLISHED FOR THAT SECTION.']};
  const cl=cutList(M,doc),crows=[];
  for(const g of cl.groups){
    g.rows.forEach((r,i)=>crows.push([i?'':g.sec,r.stock,String(r.qty),r.cuts,r.off]));
    crows.push({total:true,cells:['',`${g.lm.toFixed(1)} m`,'',[`TOTAL ${g.sec}: ${g.rows.reduce((t,r)=>t+r.qty,0)} LENGTHS, ${g.lm.toFixed(1)} m ORDERED FOR ${g.net.toFixed(1)} m NET (${g.pieces} PIECES) — OFFCUT ${g.waste.toFixed(0)}%`],'']});
  }
  const cut={caption:'STEEL CUT LIST',head:['SECTION','STOCK mm','QTY','CUT EACH LENGTH INTO (TAG LENGTH)','OFFCUT'],wrap:3,sep:'  +  ',rows:crows,
    foot:[`STOCK LENGTHS ${cl.stock.join(', ')} mm, ${cl.kerf} mm SAW KERF PER CUT. COLD ROLLED SECTIONS CAN USUALLY BE ROLL-FORMED TO EXACT LENGTH — ORDER CUT-TO-LENGTH WHERE AVAILABLE.`,
      '† LONGER THAN STOCK — SPLIT OVER A PORTAL FRAME (LAP OR SPLICE TO MANUFACTURER\'S DETAIL).   * LONGER THAN STOCK — SPECIAL ORDER LENGTH.']};
  return[column,member,cut];
}
/* build one table (or a part of it) to a fixed overall width */
function makeTable(spec,rows,width,cont,last=true){
  const B=new Blk(spec.caption),sz=spec.sz||2.1,es=E_(sz),pad=2.6,n=spec.head.length,wrap=spec.wrap??-1;
  const cells=r=>r.total?r.cells:r,cw=t=>String(t).length*es*.68+pad;
  const mins=spec.head.map((h,i)=>Math.max(cw(h),...rows.map(r=>{const c=cells(r)[i];return i===wrap?0:Math.max(0,...[].concat(c).map(cw))})));
  let ws;
  if(wrap<0){const wt=spec.weights||mins.map(()=>1),tw_=wt.reduce((a,b)=>a+b,0),extra=Math.max(0,width-mins.reduce((a,b)=>a+b,0));ws=mins.map((m,i)=>m+extra*wt[i]/tw_)}
  else{ws=mins.slice();ws[wrap]=Math.max(width-mins.reduce((a,b,i)=>a+(i===wrap?0:b),0),cw(spec.head[wrap]),30)}
  const maxC=wrap<0?999:Math.max(10,Math.floor((ws[wrap]-pad)/(es*.66)));
  const body=rows.map(r=>{const c=cells(r);return c.map((v,i)=>i===wrap?wrapJoin([].concat(v),maxC,r.total?'  ':spec.sep):v)});
  const y=table(B,0,0,ws,spec.head,body,{caption:spec.caption+(cont?' (CONTINUED)':''),sz});
  if(last&&spec.foot){B.lay='SCHEDULE';const fw=Math.max(width,ws.reduce((a,b)=>a+b,0)),fc=Math.max(20,Math.floor(fw/(E_(1.9)*.64)));
    spec.foot.flatMap(t=>wrapJoin(t.split(' '),fc,' ')).forEach((t,i)=>B.text(0,y+3.5+E_(1.9)*1.5*i+E_(1.9),t,{sz:1.9,a:'start'}));B.lay=null}
  return B;
}
/* pack the schedule tables into columns: first the cover's right-hand column, then continuation columns */
function packTables(specs,first,next){
  const pages=[[]];let cap=first,used=0;const H=b=>b.y1-b.y0;
  const newPage=()=>{pages.push([]);cap=next;used=0};
  for(const spec of specs){
    let rows=spec.rows.slice(),cont=false,guard=0;
    while(rows.length&&guard++<200){
      const space=cap.h-used-(used?GAP:0);
      let k=rows.length,blk=makeTable(spec,rows,cap.w,cont,true);
      if(H(blk)>space){
        k=0;for(let j=rows.length-1;j>=1;j--){const t=makeTable(spec,rows.slice(0,j),cap.w,cont,false);if(H(t)<=space){k=j;blk=t;break}}
        if(!k){if(used){newPage();continue}k=1;blk=makeTable(spec,rows.slice(0,1),cap.w,cont,rows.length===1)}
      }
      pages.at(-1).push({b:blk,y:used+(used?GAP:0)});used+=(used?GAP:0)+H(blk);
      rows=rows.slice(k);cont=true;if(rows.length)newPage();
    }
  }
  return pages;
}
/* cover sheet left column: project, drawing register, general notes */
const shedName=()=>'COLD ROLLED STEEL SHED';
const extSize=M=>`${rnd(M.ext.xhi-M.ext.xlo)} x ${rnd(M.ext.zhi-M.ext.zlo)}`;
/* general notes (title page) */
function coverNotesBlk(M,width){
  const S=M.S,B=new Blk('NOTES');let y=0;
  B.lay='NOTES';B.text(0,y,'GENERAL NOTES',{sz:2.8,a:'start',c:'b'});y+=E_(2.1)*1.9;
  const notes=['ALL DIMENSIONS IN mm. DO NOT SCALE FROM THE DRAWINGS. LEVELS ARE ABOVE SLAB TOP (FFL ±0). FINISHED GROUND LEVEL GL -150.',
    `GRID LINES: NUMBERS AT EACH PORTAL FRAME (GL-1 FRONT TO GL-${M.n} REAR); LETTERS THROUGH THE SIDE COLUMN CENTRELINES (A = RIGHT WALL${M.gable?'':', HIGH SIDE'}; B = LEFT WALL).`,
    'TAGS: C1 SINGLE C COLUMN, C2 BACK-TO-BACK PAIR, R1 / R2 RAFTER (SINGLE / PAIR), P1 PURLIN, EP1 EAVES PURLIN, G1 GIRT, MU1 END WALL MULLION, J1 / H1 / SL1 OPENING JAMB / HEAD / SILL, XB1 / RB1 WALL / ROOF BRACING, F1 PAD FOOTING.',
    `SECTIONS: METALCRAFT MC C SECTIONS WITH MS TOP HAT GIRTS AND PURLINS. SECTION PROFILES ARE DRAWN FROM THE METALCRAFT MC (DEC 2025), MS TOP HAT AND STEEL & TUBE HST (JAN 2026) SECTION GEOMETRY. BRACKETS, BASE CLEATS AND BOLTS ARE NOT SHOWN ON THE PLANS AND ELEVATIONS — SEE THE PORTAL CONNECTION SHEETS. GIRT RUNS UNDER 1000 ARE OMITTED.`,
    'CONCEPT DRAWINGS GENERATED FROM THE SHED MODEL. NOT FOR CONSTRUCTION UNTIL VERIFIED BY A NZ STRUCTURAL ENGINEER (LOADING, SECTIONS, CONNECTIONS, BRACING, FOOTINGS, SLAB).',
    connSheetKeys(S).keys.length?'BASE, KNEE AND '+(M.gable?'APEX':'UPPER KNEE')+' CONNECTIONS, BRACKET PLATES AND BOLTS ARE SHOWN ON THE PORTAL CONNECTION SHEETS (1:10); OTHER CONNECTIONS ON THE TYPICAL DETAIL SHEETS. FOOTING AND SLAB DETAILS ARE ISSUED SEPARATELY. OPENING HEADS ARE NOT DESIGNED LINTELS.'
      :'PORTAL CONNECTIONS ARE SPECIFIC DESIGN (NO STANDARD BRACKET FOR THIS SECTION / PITCH) — ISSUED SEPARATELY, WITH THE FOOTING AND SLAB DETAILS. OPENING HEADS ARE NOT DESIGNED LINTELS.',
    'ROOF PURLINS AND EAVES C PURLINS RUN TO THE OUTSIDE FACE OF THE END RAFTERS.',
    ...(WALL_CLAD[S.wallCladding]||ROOF_CLAD[S.roofCladding]?[`CLADDING SHOWN ON ELEVATIONS: WALLS ${WALL_CLAD[S.wallCladding]?.name||'NONE'}, ROOF ${ROOF_CLAD[S.roofCladding]?.name||'NONE'}.${S.roofCladding==='corrugate'||S.wallCladding==='corrugate'?' CORRUGATED = 76 PITCH x 18 DEEP CORRUGATE (METALCRAFT 760 / DIMOND 762 COVER, 851 SHEET), 8° MIN ROOF PITCH, 0.40 G550 MAX SPAN 1500 NON-ACCESS (0.55: 1900).':''} PROFILE TO MANUFACTURER'S SPECIFICATION.`]:[])];
  const maxC=Math.floor(width/(E_(2.1)*.6));
  notes.forEach((n,i)=>{const lines=wrapJoin(`${i+1}. ${n}`.split(' '),maxC,' ');lines.forEach((l,k)=>{B.text(k?3:0,y,l,{sz:2.1,a:'start'});y+=E_(2.1)*1.45});y+=1});
  B.lay=null;return B;
}
/* TITLE PAGE — project title and address, job number, company, latest revision (header and footer drawn with the title block
   items, sheet.title), and three columns below: drawing register | general notes | design basis (the basis moves to the
   schedules when it does not fit) — the same page as the timber pole set. */
const TITLE_BODY_TOP=116;
function titlePageLayout(M,doc,register,key,basis){
  const [W,H]=PAPER[key],top=TITLE_BODY_TOP,gap=GAP,x0=MARGIN+6,colW=(W-2*x0-2*gap)/3,bot=H-MARGIN-8,botR=H-MARGIN-42;
  const reg={caption:'DRAWING REGISTER',head:['DRAWING No','TITLE','SCALE','REV'],wrap:1,sep:' ',rows:register.map(r=>[r.dwg,[r.name],r.scale,r.rev])};
  const blocks=[],R=register.length?makeTable(reg,reg.rows,colW,false):null,rH=R?R.y1-R.y0:0;if(R)blocks.push({b:R,x:x0,y:top});
  const N=coverNotesBlk(M,colW),nH=N.y1-N.y0,W2=2*colW+gap,notesUnder=top+rH+8+nH<=bot;
  blocks.push(notesUnder?{b:N,x:x0,y:top+rH+(rH?8:0)}:{b:N,x:x0+colW+gap,y:top});
  let basisFits=false;
  if(basis){const D2=makeTable(basis,basis.rows,W2,false),dH2=D2.y1-D2.y0,D=makeTable(basis,basis.rows,colW,false),dH=D.y1-D.y0;
    if(notesUnder&&top+dH2<=botR){blocks.push({b:D2,x:x0+colW+gap,y:top});basisFits=true}
    else if(!notesUnder&&top+dH<=botR){blocks.push({b:D,x:x0+2*(colW+gap),y:top});basisFits=true}
    else if(!notesUnder&&top+nH+8+dH2<=botR){blocks.push({b:D2,x:x0+colW+gap,y:top+nH+8});basisFits=true}}
  const rec=sheetRecord('TITLE PAGE',key,null,blocks,W,H,'title');rec.title=true;
  return{rec,basisFits}}
/* =====================================================================
   ELEVATIONS + SECTION
   View conventions (looking at the building from outside):
     GL-A elevation (right wall) : viewer at +x, grid 1 appears on the RIGHT
     GL-B elevation (left wall)  : viewer at -x, grid 1 on the LEFT
     GL-1 elevation / section looking +z : viewer at -z, GL-A on the LEFT
     GL-N elevation : viewer at +z, GL-A on the RIGHT
   ===================================================================== */
const VIEWS={
  A:  {id:'A',  axis:'x',dir: 1,uf:(x,z)=>-z,wall:'A'},
  B:  {id:'B',  axis:'x',dir:-1,uf:(x,z)=> z,wall:'B'},
  GLN:{id:'GLN',axis:'z',dir: 1,uf:(x,z)=> x,wall:'GLN'},
  GL1:{id:'GL1',axis:'z',dir:-1,uf:(x,z)=>-x,wall:'GL1'},
  SEC:{id:'SEC',axis:'z',dir:-1,uf:(x,z)=>-x,wall:'SEC'}
};
const PRIO={col:0,slab:0,girt:1,post:1,eave:2,pur:2,raf:3};
const X_=u=>u/SCALE, Y_=y=>-y/SCALE;
const GROUND_DROP=150;                // finished ground level below floor level (FFL = slab top, datum ±0)
const rectPts=(u0,u1,y0,y1)=>[[u0,y0],[u1,y0],[u1,y1],[u0,y1]];
function projPolys(m,V){
  const uf=V.uf;
  if(V.axis==='x'){const a=uf(0,m.z0),b=uf(0,m.z1);return[rectPts(Math.min(a,b),Math.max(a,b),m.y0,m.y1)]}
  if(m.t==='ext')return m.polys.map(P=>P.map(q=>[uf(q[0],0),q[1]]));
  const a=uf(m.x0,0),b=uf(m.x1,0);return[rectPts(Math.min(a,b),Math.max(a,b),m.y0,m.y1)];
}
/* ---------------------------------------------------------------- CLADDING (elevations + section only)
   Same options as the timber pole set. Metalcraft Corrugate: 76 pitch, 18 deep, 760 cover (Sept 2025 flyer).
   Wall sheets: outside the outer girt faces, from datum up to the underside of the roof sheets (purlin crown line).
   Roof sheets: on the purlin crown line, 50 past the outside girt faces all round. */
/* COLORSTEEL® colours (names as on the colour chart; swatches approximate on screen). Zincalume is a material, not a colour. */
const CS_CHART=[['Black','#3c3d3e'],['Desert Sand','#c0b39b'],['Grey Flannel','#777875'],['Grey Friars','#575758'],['Gull Grey','#b7b7b2'],['Horoeka','#4a474c'],['Ironsand','#54514f'],['Karaka','#4f4e48'],['Lichen','#91866e'],['Lignite','#5d514a'],['Mist Green','#808974'],['New Denim Blue','#565d63'],['Permanent Green','#485c4f'],['Pioneer Red','#8d4941'],['Rivergum','#6a7669'],['Sandstone Grey','#898a86'],['Scoria','#724640'],['Slate','#504f4f'],['Thunder Grey','#61605b'],['Titania','#d5d3c7'],['Windsor Grey','#434649']];
const CLAD_MATS=[['colorsteel','COLORSTEEL® (pre-painted)'],['zincalume','ZINCALUME® (unpainted)'],['maxx','MAXX® / Magnaflow']];
const CLAD_DEFAULT={roof:'#c9ced2',wall:'#e4e7e9',trim:'#9aa1a6',door:'#d9dcde'};
const csHex=n=>(CS_CHART.find(c=>c[0]===n)||[])[1]||'';
/* the colour each part is painted (Zincalume = unpainted); falls back to a neutral when no colour is chosen */
function cladHex(S,part){if((part==='roof'||part==='wall')&&S[part+'Material']==='zincalume')return'#c3ccd0';return csHex(S[part+'Colour'])||CLAD_DEFAULT[part]}
function cladName(S,part){const mat=S[part+'Material']||'colorsteel',c=S[part+'Colour'];return mat==='zincalume'?'ZINCALUME':`${mat==='maxx'?'MAXX® ':'COLORSTEEL® '}${c?c.toUpperCase():'(COLOUR TBC)'}`}
const lum=h=>{const n=parseInt(h.slice(1),16);return(.299*(n>>16)+.587*(n>>8&255)+.114*(n&255))/255};
const shadeHex=(h,k)=>{const n=parseInt(h.slice(1),16),c=[n>>16,n>>8&255,n&255].map(v=>Math.max(0,Math.min(255,Math.round(v*k))));return'#'+c.map(v=>v.toString(16).padStart(2,'0')).join('')};
const WALL_CLAD={corrugate:{name:'CORRUGATED',dir:'v',pitch:76},trapezoidal:{name:'TRAPEZOIDAL',dir:'v',pitch:190},boardbatten:{name:'BOARD AND BATTEN',dir:'v',pitch:200},weatherboard:{name:'WEATHERBOARD',dir:'h',pitch:150}};
const ROOF_CLAD={corrugate:{name:'CORRUGATED',pitch:76},trapezoidal:{name:'TRAPEZOIDAL',pitch:190}};
const ROOF_SHEET=40,ROOF_PROJ=50,WALL_SHEET=40;   // cladding drawn 40 mm thick (profile depth allowance)
const CLAD_BASE=-50;   // wall cladding runs 50 mm below floor level (over the slab edge)
const EAVE_LEAD=50,EAVE_PROJ=WALL_SHEET+EAVE_LEAD;   // roof sheet leads 50 mm past the wall cladding into the gutter
/* quad gutter profile on the outside of the wall cladding: u out from the wall face, v down from the gutter back top (mm) */
const GUTTER=[[0,0],[0,-100],[80,-100],[100,-95],[114,-83],[121,-67],[125,-47],[125,-12],[117,-12]],GUTTER_DROP=15;
/* clip an axis-aligned line to a convex polygon, then remove the opening intervals */
function hatchConvex(B,P,dir,step,holes=[]){
  const xs=P.map(p=>p[0]),ys=P.map(p=>p[1]),lo=dir==='v'?Math.min(...xs):Math.min(...ys),hi=dir==='v'?Math.max(...xs):Math.max(...ys);
  for(let c=lo+step/2;c<hi;c+=step){
    const hits=[];
    for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],ka=dir==='v'?a[0]:a[1],kb=dir==='v'?b[0]:b[1];
      if((ka-c)*(kb-c)<=0&&Math.abs(kb-ka)>1e-9){const t=(c-ka)/(kb-ka);hits.push(dir==='v'?a[1]+(b[1]-a[1])*t:a[0]+(b[0]-a[0])*t)}}
    if(hits.length<2)continue;
    let segs=[[Math.min(...hits)+.15,Math.max(...hits)-.15]];
    for(const h of holes){const inside=dir==='v'?c>h.x0&&c<h.x1:c>h.y0&&c<h.y1;if(!inside)continue;const [g0,g1]=dir==='v'?[h.y0,h.y1]:[h.x0,h.x1];
      segs=segs.flatMap(([a,b])=>[[a,Math.min(b,g0)],[Math.max(a,g1),b]]).filter(([a,b])=>b-a>.2)}
    const rc=B.ribCls||'rib';for(const [a,b] of segs)dir==='v'?B.line(c,a,c,b,rc):B.line(a,c,b,c,rc);
  }
}
function drawCladding(B,M,V,ops,isSec){
  const S=M.S,wc=WALL_CLAD[S.wallCladding],rc=ROOF_CLAD[S.roofCladding],X=M.ext,prev=B.lay;B.lay='CLADDING';
  const P=(x,z,y)=>[X_(V.uf(x,z)),Y_(y)],xl=X.xlo-EAVE_PROJ,xh=X.xhi+EAVE_PROJ;
  const wHex=cladHex(S,'wall'),rHex=cladHex(S,'roof'),tHex=cladHex(S,'trim'),rib=h=>lum(h)<.45?'ribl':'rib';
  const holes=ops.map(op=>({x0:X_(op.u0),x1:X_(op.u1),y0:Y_(op.y1),y1:Y_(op.y0)}));
  const TRIM=120;     // fascia / barge flashing face (mm)
  const roofBand=()=>{const xs=M.gable?[xl,M.W/2,xh]:[xl,xh];
    B.poly([...xs.map(x=>P(x,0,M.roofY(x)+ROOF_SHEET)),...xs.slice().reverse().map(x=>P(x,0,M.roofY(x)))],'cladc',rHex)};
  if(V.axis==='x'&&!isSec){
    const z0=V.uf(0,X.zlo-ROOF_PROJ),z1=V.uf(0,X.zhi+ROOF_PROJ),u0=Math.min(z0,z1),u1=Math.max(z0,z1);
    if(wc){const xw=V.id==='A'?X.xhi:X.xlo,top=M.roofY(xw),a=V.uf(0,X.zlo-WALL_SHEET),b=V.uf(0,X.zhi+WALL_SHEET);
      const Q=[[X_(Math.min(a,b)),Y_(CLAD_BASE)],[X_(Math.max(a,b)),Y_(CLAD_BASE)],[X_(Math.max(a,b)),Y_(top)],[X_(Math.min(a,b)),Y_(top)]];
      B.poly(Q,'clad',wHex);B.ribCls=rib(wHex);hatchConvex(B,Q,wc.dir,wc.pitch/SCALE,holes);B.ribCls=null;
      for(const u of [Math.min(a,b),Math.max(a,b)])B.rect(X_(u)-(u===Math.min(a,b)?0:1),Y_(top),X_(u)+(u===Math.min(a,b)?1:0),Y_(CLAD_BASE),'trim',tHex)}   // corner flashings (50 mm)
    // roof face seen from this side (gable always; single slope only from the low side, GL-B)
    if(rc&&(M.gable||V.id==='B')){const edge=V.id==='A'?xh:xl,yb=M.roofY(edge),yt=(M.gable?M.roofY(M.W/2):M.roofY(xh))+ROOF_SHEET;
      const Q=[[X_(u0),Y_(yb)],[X_(u1),Y_(yb)],[X_(u1),Y_(yt)],[X_(u0),Y_(yt)]];B.poly(Q,'cladr',rHex);B.ribCls=rib(rHex);hatchConvex(B,Q,'v',rc.pitch/SCALE);B.ribCls=null;
      B.rect(X_(u0),Y_(yb+ROOF_SHEET),X_(u1),Y_(yb-TRIM+ROOF_SHEET),'trim',tHex)}                  // fascia / gutter line along the eave
    else if(rc){const y=M.roofY(xh);B.rect(X_(u0),Y_(y+ROOF_SHEET),X_(u1),Y_(y),'cladr',rHex);B.rect(X_(u0),Y_(y+ROOF_SHEET),X_(u1),Y_(y+ROOF_SHEET-TRIM),'trim',tHex)}
  }else if(V.axis==='z'&&!isSec){
    if(wc){const xs=M.gable?[X.xlo-WALL_SHEET,M.W/2,X.xhi+WALL_SHEET]:[X.xlo-WALL_SHEET,X.xhi+WALL_SHEET];
      const Q=[P(xs[0],0,CLAD_BASE),P(xs.at(-1),0,CLAD_BASE),...xs.slice().reverse().map(x=>P(x,0,M.roofY(Math.max(X.xlo,Math.min(X.xhi,x)))))];
      B.poly(Q,'clad',wHex);B.ribCls=rib(wHex);hatchConvex(B,Q,wc.dir,wc.pitch/SCALE,holes);B.ribCls=null;
      for(const x of [xs[0],xs.at(-1)]){const xi=x+(x<M.W/2?50:-50);B.poly([P(x,0,CLAD_BASE),P(xi,0,CLAD_BASE),P(xi,0,M.roofY(Math.max(X.xlo,Math.min(X.xhi,x)))),P(x,0,M.roofY(Math.max(X.xlo,Math.min(X.xhi,x))))],'trim',tHex)}}
    if(rc){roofBand();
      // barge flashing along the roof edge in the trim colour
      const xs=M.gable?[xl,M.W/2,xh]:[xl,xh];B.poly([...xs.map(x=>P(x,0,M.roofY(x)+ROOF_SHEET+20)),...xs.slice().reverse().map(x=>P(x,0,M.roofY(x)+ROOF_SHEET+20-TRIM))],'trim',tHex)}
  }else if(isSec){
    /* structural section: the 40 mm cladding zone is always shown (white when no cladding has been chosen) and labelled */
    const rh=rc?rHex:'#fff',wh=wc?wHex:'#fff',xs=M.gable?[xl,M.W/2,xh]:[xl,xh];
    B.poly([...xs.map(x=>P(x,0,M.roofY(x)+ROOF_SHEET)),...xs.slice().reverse().map(x=>P(x,0,M.roofY(x)))],'cladc',rh);
    for(const [x,out] of [[X.xhi,1],[X.xlo,-1]]){const x1=x+out*WALL_SHEET;B.poly([P(x,0,CLAD_BASE),P(x1,0,CLAD_BASE),P(x1,0,M.roofY(x)),P(x,0,M.roofY(x))],'cladc',wh)}
    /* gutters: both eaves of a gable, the low eave of a single slope; the roof sheet leads into them */
    const lowR=M.roofY(X.xhi)<=M.roofY(X.xlo)+1e-6,lowL=M.roofY(X.xlo)<=M.roofY(X.xhi)+1e-6,gut=[];
    for(const [x,out] of [[X.xhi,1],[X.xlo,-1]]){if(!(M.gable||(out>0?lowR:lowL)))continue;
      const xw=x+out*WALL_SHEET,yt=M.roofY(x)-GUTTER_DROP,pts=GUTTER.map(([u,v])=>P(xw+out*u,0,yt+v));
      for(let i=0;i<pts.length-1;i++)B.line(pts[i][0],pts[i][1],pts[i+1][0],pts[i+1][1],'gut');gut.push({out,pts})}
    B.lay=prev;
    for(const g of gut){const [gx,gy]=g.pts[3],cxp=X_(V.uf(M.W/2,0)),d=Math.sign(gx-cxp)||1;
      const q=placeText(B,[[3,-13],[5,-17],[3,-10]].map(([u,v])=>({x:gx+d*u,y:gy+v,a:d>0?'start':'end'})),'GUTTER',1.8,{c:'b',lay:'TAGS'});B.line(gx,gy,q.x-d*.6,q.y-.6,'ar')}   // label up and out over the eave, above the eave dimensions
    const xr=M.gable?M.W*.2:M.W*.3,[rx,ry]=P(xr,0,M.roofY(xr)+ROOF_SHEET/2),[wx,wy]=P(X.xlo-WALL_SHEET/2,0,M.roofY(X.xlo)*.55);
    const tag=(t,px,py,cands)=>{const q=placeText(B,cands,t,1.8,{c:'b',lay:'TAGS'});B.line(px,py,q.x+(q.a==='end'?.6:q.a==='start'?-.6:0),q.y-.6,'ar')};
    const cx=X_(V.uf(M.W/2,0)),dr=Math.sign(cx-rx)||1,dw=Math.sign(cx-wx)||1,an=d=>d>0?'start':'end';
    tag(`${rc?rc.name.toUpperCase()+' ':''}ROOF CLADDING (40 mm)`,rx,ry,[[8,16],[12,20],[6,24],[16,14]].map(([u,v])=>({x:rx+dr*u,y:ry+v,a:an(dr)})));
    tag(`${wc?wc.name.toUpperCase()+' ':''}WALL CLADDING (40 mm)`,wx,wy,[[22,4],[22,-4],[26,9],[26,-9]].map(([u,v])=>({x:wx+dw*u,y:wy+v,a:an(dw)})));
  }
  B.lay=prev;return !!wc;
}
/* door and window infills on the cladding elevations: roller door slats, PA door with handle, glazed window */
function drawOpeningInfill(B,M,op){const S=M.S,x0=X_(op.u0),x1=X_(op.u1),y0=Y_(op.y1),y1=Y_(op.y0),prev=B.lay;B.lay='OPENINGS';
  if(op.typ==='roller'){const h=cladHex(S,'door');B.rect(x0,y0,x1,y1,'opf',h);const sl=lum(h)<.45?'ribl':'rib';for(let y=y0+75/SCALE;y<y1-.05;y+=75/SCALE)B.line(x0,y,x1,y,sl);
    B.rect(x0-60/SCALE,y0-60/SCALE,x1+60/SCALE,y0,'trim',cladHex(S,'trim'))}
  else if(op.typ==='pa'){B.rect(x0,y0,x1,y1,'opf',cladHex(S,'door'));const hx=x1-90/SCALE,hy=Y_(op.y0+1000);B.line(hx-60/SCALE,hy,hx,hy,'ln');B.rect(x0,y0,x1,y1,'opw2')}
  else{B.rect(x0,y0,x1,y1,'glz');const mx=(x0+x1)/2;if(x1-x0>900/SCALE)B.line(mx,y0,mx,y1,'opw2');B.rect(x0,y0,x1,y1,'opw2')}
  B.lay=prev}
function elevation(M,V,o={}){
  const B=new Blk(V.id),S=M.S,F=S.foundation;
  const isSec=V.id==='SEC',k=o.grid,zk=isSec?M.zs[k-1]:0,zc=isSec?(M.zs[k-2]+M.zs[k-1])/2:0;
  /* --- choose members --- */
  let list=M.mem.filter(m=>{
    if(m.k==='slab')return true;
    if(isSec){
      if(m.wall==='GL1'||m.wall==='GLN')return o.showBeyond&&m.z0>=zc;
      if(m.z1<=zc)return false;
      if(m.z0<zc)return true;
      return o.showBeyond||m.z0<=zk+M.frameHalf+60;
    }
    if(m.wall)return m.wall===V.wall;
    return true;
  });
  const isCut=m=>isSec&&m.k!=='slab'&&m.z0<zc&&m.z1>zc;
  const near=m=>V.dir>0?(V.axis==='x'?m.x1:m.z1):-(V.axis==='x'?m.x0:m.z0);
  list.sort((a,b)=>(isCut(a)-isCut(b))||(Math.round(near(a))-Math.round(near(b)))||((PRIO[a.k]??2)-(PRIO[b.k]??2)));
  const paperPolys=m=>(isCut(m)&&m.t!=='ext'?[(()=>{const a=V.uf(m.x0,0),b=V.uf(m.x1,0);return rectPts(Math.min(a,b),Math.max(a,b),m.y0,m.y1)})()]:projPolys(m,V)).map(P=>P.map(q=>[X_(q[0]),Y_(q[1])]));
  /* --- extents --- */
  let umin=1e9,umax=-1e9,ytop=0;
  for(const m of list)for(const P of projPolys(m,V))for(const q of P){umin=Math.min(umin,q[0]);umax=Math.max(umax,q[0]);if(q[1]>ytop)ytop=q[1]}
  if((ROOF_CLAD[S.roofCladding]&&o.arch)||isSec)ytop=Math.max(ytop,(M.gable?M.roofY(M.W/2):M.roofY(M.ext.xhi+EAVE_PROJ))+ROOF_SHEET);
  /* --- footings (below ground, hidden) under the columns in this view --- */
  const inView=M.cols.filter(m=>isSec?m.frame===k-1:V.axis==='z'?m.frame===(V.dir>0?M.n-1:0):m.gx===V.wall);
  const feet=[],hasPad=M.pads.length>0,slabUnder=S.foundation.showSlab?-Math.max(75,S.foundation.slab):0;
  for(const m of inView){const P=projPolys(m,V)[0],ua=Math.min(...P.map(q=>q[0])),ub=Math.max(...P.map(q=>q[0])),uc=V.uf(m.x,m.z);
    if(hasPad&&!o.arch){B.lay='F1-FOOTINGS';B.rect(X_(uc-F.pad/2),Y_(slabUnder),X_(uc+F.pad/2),Y_(-F.depth),'ftgh')}   // pad sits under the slab
    feet.push({m,ua,ub,uc})}
  const fp=hasPad&&!o.arch?F.pad/2:0,uL=Math.min(umin,...feet.map(f=>f.uc-fp)),uR=Math.max(umax,...feet.map(f=>f.uc+fp));
  /* --- ground --- */
  B.lay='GROUND';const gx=o.compact?5:10,gl=X_(uL)-gx,gr=X_(uR)+gx;
  /* finished ground 150 below floor level (slab top = FFL ±0): drawn up to the slab edges, with a short slab-edge drop */
  const gy=Y_(-GROUND_DROP),sl=list.find(q=>q.k==='slab'),sP=sl?projPolys(sl,V)[0]:null,sa=sP?X_(Math.min(...sP.map(q=>q[0]))):null,sb=sP?X_(Math.max(...sP.map(q=>q[0]))):null;
  const gseg=(x0,x1)=>{if(x1-x0<.3)return;B.line(x0,gy,x1,gy,'ln');for(let x=x0;x<x1-1.5;x+=2.5)B.line(x+1.6,gy,x,gy+1.6,'d')};
  if(sP){gseg(gl,sa);gseg(sb,gr);B.line(sa,Y_(0),sa,gy,'ln');B.line(sb,Y_(0),sb,gy,'ln')}else gseg(gl,gr);
  /* section: true-profile projection (viewer at -z looking +z) and the DB base cleats on the cut frame */
  const secProj=p=>[X_(V.uf(p[0],p[2])),Y_(p[1])];
  const elevProj=secProj,elevLook=V.axis==='x'?[-V.dir,0,0]:[0,0,-V.dir];
  const secCleats=m=>{const prev=B.lay;B.lay='BASE-CLEATS';
    for(const c of columnCleats(M,m)){const u0=V.uf(c.poly[0][0],0),u1=V.uf(c.poly[1][0],0),vis=c.sg<0,ua=Math.min(u0,u1),ub=Math.max(u0,u1);
      B.rect(X_(ua),Y_(0),X_(ub),Y_(CLEAT_H),vis?'clt':'clth');
      const uc=(ua+ub)/2,r=(c.C.bolt==='M16'?8:6);
      for(const k2 of [-1,1]){if(vis)B.circle(X_(uc+k2*c.C.cb/2),Y_(CLEAT_BOLT_Y),r/SCALE+.15,'blt');
        const ux=uc+k2*c.C.s/2;B.line(X_(ux),Y_(0),X_(ux),Y_(-Math.min(110,F.slab+60)),'hid')}}
    B.lay=prev};
  /* --- members (wall X-bracing sits between the columns and the girts) --- */
  const braces=V.axis==='x'&&!isSec&&!o.arch?M.straps.filter(s=>s.wall===V.wall):[];
  const braceNear=V.dir>0?M.W+M.col.d/2+2.5:M.col.d/2+2.5;let bracesDone=!braces.length;
  const drawBraces=()=>{bracesDone=true;B.lay='XB1-BRACING';for(const s of braces){B.pid='s'+M.straps.indexOf(s);B.line(X_(V.uf(0,s.a3[2])),Y_(s.a3[1]),X_(V.uf(0,s.b3[2])),Y_(s.b3[1]),'strap')}B.mem(null);B.lay=null};
  for(const m of list){
    if(!bracesDone&&!isCut(m)&&near(m)>braceNear+1)drawBraces();
    B.lay=LAYER_OF[m.k]||'OUTLINE';
    if(m.k==='slab'){const P=projPolys(m,V)[0];B.rect(X_(Math.min(...P.map(q=>q[0]))),Y_(0),X_(Math.max(...P.map(q=>q[0]))),Y_(-F.slab),'slabc');continue}
    const cls=m.prof&&V.axis==='z'?(isCut(m)?'cutp':'mp'):(isCut(m)?'cut':'m');
    B.mem(m);for(const P of paperPolys(m))B.poly(P,cls);B.mem(null);
    if(isSec&&!isCut(m)&&m.k!=='post')prismLines(B,m,secProj,[0,0,1]);
    else if(!isSec)prismLines(B,m,elevProj,elevLook);          // true profile: flange, crown and lip lines on members seen side-on
    if(isSec&&m.k==='col'&&m.frame===k-1)secCleats(m);
  }
  if(!bracesDone)drawBraces();
  B.lay=null;
  /* --- HB haunch and APB apex bracket plates on the frame seen in this view (section, gable-end elevations) ---
     Plate on the near web back: solid with its bolts. Behind the web (far side, or between the webs of a pair): dashed. */
  if(!o.arch&&(isSec||V.axis==='z')){
    const fr=isSec?k-1:(V.dir>0?M.n-1:0),lookZ=isSec?1:-V.dir,pp=portalPlates(M).filter(p=>p.frame===fr);
    B.lay='BRACKETS';
    const mems=list.filter(m=>(m.k==='col'||m.k==='raf')&&m.frame===fr).flatMap(m=>paperPolys(m)).map(hull2);
    for(const p of pp){const vis=!p.double&&p.face*lookZ<0,P=p.poly.map(q=>[X_(V.uf(q[0],0)),Y_(q[1])]);
      if(p.double){
        /* sandwiched between the webs of a back-to-back pair: only the part clear of the members is seen (grey, solid edge);
           the part between the webs is hidden (dashed edge). The bolts pass through the near web, so they show. */
        let parts=[P];for(const C of mems)parts=parts.flatMap(Q=>subConvex(Q,C));
        for(const Q of parts)if(Math.abs(area2(Q))>1e-4)B.poly(Q,'pltf');
        for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];
          for(const [t0,t1,inside] of segSplit(a,b,mems)){const u=[a[0]+(b[0]-a[0])*t0,a[1]+(b[1]-a[1])*t0],v=[a[0]+(b[0]-a[0])*t1,a[1]+(b[1]-a[1])*t1];B.line(u[0],u[1],v[0],v[1],inside?'plth':'pltl')}}
      }else B.poly(P,vis?'plt':'plth');
      for(const h of p.holes){const x=X_(V.uf(h[0],0)),y=Y_(h[1]),rr=(p.dia/2)/SCALE+.08;B.circle(x,y,rr,vis||p.double?'blt':'blth')}}
    /* as on the detail sheets: the column top and the square rafter ends show through the plate as thin lines */
    if(pp.some(p=>!p.double&&p.face*lookZ<0)){B.lay='OUTLINE';for(const m of list)if((m.k==='col'||m.k==='raf')&&m.frame===fr)for(const P of paperPolys(m))B.poly(P,'mthin')}
    B.lay=null;
    if(isSec)for(const p of pp){const xs=p.poly.map(q=>X_(V.uf(q[0],0))),ys=p.poly.map(q=>Y_(q[1])),cx=(Math.min(...xs)+Math.max(...xs))/2,yb=Math.max(...ys),yt=Math.min(...ys);
      placeText(B,[{x:cx,y:yb+3,a:'middle'},{x:cx,y:yb+6,a:'middle'},...[1,-1].flatMap(k=>[{x:cx+k*7,y:yb+3,a:'middle'},{x:cx+k*9,y:yb+6,a:'middle'}]),{x:cx,y:yb+9,a:'middle'},{x:cx,y:yt-1.2,a:'middle'}],p.mark,1.8,{c:'b',lay:'TAGS'})}
  }
  /* --- openings --- */
  const ops=isSec?[]:M.openings.filter(op=>op.wall===V.wall);
  const labels={pa:'PA DOOR',roller:'ROLLER DOOR',window:'WINDOW'};
  for(const op of ops){
    const side=op.wall==='A'||op.wall==='B';
    const ua=V.uf(side?0:op.a,side?op.a:0),ub=V.uf(side?0:op.b,side?op.b:0);
    op.u0=Math.min(ua,ub);op.u1=Math.max(ua,ub);
  }
  const clad=o.arch||isSec?drawCladding(B,M,V,ops,isSec):false;
  for(const op of ops){if(o.arch){drawOpeningInfill(B,M,op);continue}B.lay='OPENINGS';B.rect(X_(op.u0),Y_(op.y1),X_(op.u1),Y_(op.y0),clad?'opw':'op');B.lay=null}
  /* --- dimensions above the drawing --- */
  const gridList=(V.axis==='x'?M.grids.z.map(g=>({u:V.uf(0,g.z),name:g.name})):M.grids.x.map(g=>({u:V.uf(g.x,0),name:g.name}))).sort((a,b)=>a.u-b.u);
  const KA=Math.max(1,ANNO),topP=Y_(ytop);let ry=topP-8*KA,ref=topP-1.5,prevRow=null;
  const nextRow=()=>{if(prevRow!==null)ref=prevRow-3.4*KA;const y=ry;prevRow=y;ry-=6.5*KA;return y};
  const chainH=(us,y)=>{for(let i=0;i<us.length-1;i++)dimH(B,X_(us[i]),X_(us[i+1]),ref,y,String(rnd(Math.abs(us[i+1]-us[i]))),{prefer:i===0?'lo':i===us.length-2?'hi':undefined})};
  if(isSec){
    const pur=M.mem.filter(m=>m.k==='pur').map(m=>({u:V.uf(m.cx,0),y:m.y1})).sort((a,b)=>a.u-b.u),y=nextRow();
    B.lay='DIMS';for(const q of pur)B.line(X_(q.u),Y_(q.y)-1,X_(q.u),y-1.5,'d');B.lay=null;
    for(let i=0;i<pur.length-1;i++)dimH(B,X_(pur[i].u),X_(pur[i+1].u),ref,y,String(rnd(Math.abs(pur[i+1].u-pur[i].u))),{ext:false});
  }
  if(ops.length&&!o.arch){
    const y=nextRow();
    for(const op of ops){
      const side=op.wall==='A'||op.wall==='B';
      const lo=side?V.uf(0,op.lo):V.uf(0,0),hi=side?V.uf(0,op.hi):V.uf(M.W,0);
      chainH([lo,op.u0,op.u1,hi].sort((a,b)=>a-b),y);
    }
  }
  if(V.axis==='x'){
    if(!o.arch)chainH(gridList.map(g=>g.u),nextRow());
    if(!o.compact&&!o.arch){const y2=nextRow();dimH(B,X_(gridList[0].u),X_(gridList.at(-1).u),ref,y2,String(rnd(Math.abs(gridList.at(-1).u-gridList[0].u))))}
    const a=V.uf(0,M.ext.zlo),b=V.uf(0,M.ext.zhi),y3=nextRow();dimH(B,X_(Math.min(a,b)),X_(Math.max(a,b)),ref,y3,`${rnd(M.ext.zhi-M.ext.zlo)} (OUTSIDE GIRTS)`);
  }else{
    const ef=[V.uf(M.ext.xlo,0),V.uf(M.ext.xhi,0)].sort((a,b)=>a-b);
    if(!o.arch)chainH([ef[0],...gridList.map(g=>g.u),ef[1]],nextRow());
    const yo=nextRow();dimH(B,X_(ef[0]),X_(ef[1]),ref,yo,`${rnd(M.ext.xhi-M.ext.xlo)} (OUTSIDE GIRTS)`);
  }
  const bubY=ry+6.5*KA-8*KA;
  for(const g of gridList){bubble(B,X_(g.u),bubY,g.name);B.soft.push([[X_(g.u),bubY+3.2],[X_(g.u),o.arch?topP-1:Y_(0)+2]])}
  /* --- vertical dimensions --- */
  const c1L=X_(uL)-7*KA,c2L=X_(uL)-14*KA,c1R=X_(uR)+7*KA,c2R=X_(uR)+14*KA,refL=X_(uL)-.5,refR=X_(uR)+.5;
  const chainV=(xLine,xRef,ys,lastLabel)=>{for(let i=0;i<ys.length-1;i++)dimV(B,Y_(ys[i]),Y_(ys[i+1]),xRef,xLine,i===ys.length-2&&lastLabel?lastLabel:String(rnd(ys[i+1]-ys[i])),{prefer:i===0?'hi':i===ys.length-2?'lo':undefined})};
  const rowsOf=wall=>o.arch?[]:[...new Set(list.filter(m=>m.k==='girt'&&m.wall===wall&&(!isSec||isCut(m))).map(m=>Math.round(((m.y0+m.y1)/2)*10)/10))].sort((a,b)=>a-b);
  const purl=list.filter(m=>m.k==='pur');
  const eTop=o.arch?ytop:purl.length?Math.max(...purl.map(m=>m.y1)):ytop;
  const topLbl=o.arch?`${rnd(eTop)} (${M.gable?'RIDGE, ':''}TOP OF ROOF)`:`${rnd(eTop)} (${M.gable?'RIDGE / ':''}TOP OF PURLINS)`;
  const foot=hasPad&&!o.arch?[-F.depth]:[];
  let rightMost=c1R,leftMost=c1L;
  if(V.axis==='x'){
    const top=M.colTop[V.wall],rows=rowsOf(V.wall).filter(y=>y<top-1);
    chainV(c1L,refL,[0,...rows,top]);
    dimV(B,Y_(0),Y_(eTop),refL,c2L,topLbl);leftMost=c2L;
    if(foot.length)chainV(c1R,refR,[...foot,0]);
  }else{
    const xl=V.uf(0,0)<V.uf(M.W,0)?0:M.W,xr=M.W-xl;
    const leftWall=xl===M.W?'A':'B',rightWall=xr===M.W?'A':'B';
    if(isSec){
      const rl=rowsOf(leftWall).filter(y=>y<M.hAt(xl)-1),rr=rowsOf(rightWall).filter(y=>y<M.hAt(xr)-1);
      chainV(c1L,refL,[0,...rl,M.colTop[leftWall]]);
      dimV(B,Y_(0),Y_(eTop),refL,c2L,topLbl);leftMost=c2L;
      chainV(c1R,refR,[...foot,0,...rr,M.colTop[rightWall]]);
    }else{
      const hiLeft=M.hAt(xl)>=M.hAt(xr)-1,xHi=hiLeft?xl:xr,xLo=hiLeft?xr:xl;
      const chainTop=M.gable?M.hAt(M.W/2):M.hAt(xHi),rows=rowsOf(V.wall).filter(y=>y<chainTop-1);
      const [cHi,rHi,c2Hi,cLo,rLo]=hiLeft?[c1L,refL,c2L,c1R,refR]:[c1R,refR,c2R,c1L,refL];
      chainV(cHi,rHi,[0,...rows,chainTop]);
      dimV(B,Y_(0),Y_(eTop),rHi,c2Hi,topLbl);
      if(hiLeft)leftMost=c2L;else rightMost=c2R;
      chainV(cLo,rLo,[...foot,0,M.hAt(xLo)]);
    }
  }
  flushDims(B);
  /* --- datum label --- */
  const ffl='FFL ±0',grl=`GL -${GROUND_DROP}`,glw=tw(ffl,2.1),gy2=Y_(-GROUND_DROP);
  placeText(B,[...(o.compact?[{x:gr+1.2,y:-.8,a:'start'}]:[]),{x:rightMost+1.6,y:-.8,a:'start'},{x:leftMost-1.6-2,y:-.8,a:'end'},{x:gr+1.2,y:-.8,a:'start'},{x:gl-1.2,y:-.8,a:'end'},{x:rightMost+glw,y:-.8,a:'start'}],ffl,2.1,{c:'b',lay:'TEXT'});
  placeText(B,[{x:gr+1.2,y:gy2+.9,a:'start'},{x:gl-1.2,y:gy2+.9,a:'end'},{x:rightMost+1.6,y:gy2+.9,a:'start'},{x:leftMost-1.6-2,y:gy2+.9,a:'end'},{x:gr+1.2,y:gy2+3.4,a:'start'}],grl,2.1,{c:'b',lay:'TEXT'});
  /* --- opening labels (inside the opening) --- */
  for(const op of ops){
    const full=[[labels[op.typ],1.9,'b'],[`${rnd(op.w)} x ${rnd(op.y1-op.y0)}`,1.7,''],...(op.y0>0?[[`SILL +${rnd(op.y0)}`,1.7,'']]:[])];
    const variants=[full,full.slice(0,2),[[`${labels[op.typ]} ${rnd(op.w)} x ${rnd(op.y1-op.y0)}`,1.7,'b']],[[labels[op.typ],1.7,'b']]],LS=2.7*ANNO;
    let best=null,bs=Infinity;
    for(const lines of variants){
      for(const rot of [0,-90])for(const fx of [.5,.3,.7,.2,.8])for(const fy of [.5,.4,.6,.3,.7]){
        const a={x:X_(op.u0+(op.u1-op.u0)*fx),y:Y_(op.y0+(op.y1-op.y0)*fy),rot,lines},t=rot*Math.PI/180;let sc=0;
        lines.forEach(([txt,sz],i)=>{const d=(i-(lines.length-1)/2)*LS,c=at(a.x-d*Math.sin(t),a.y+d*Math.cos(t),rot,sz);sc+=clashCount(B,textPoly(c.x,c.y,txt,sz,'middle',rot,.3))});
        if(sc<bs){bs=sc;best=a}if(!sc)break;
      }
      if(!bs)break;
    }
    const t=best.rot*Math.PI/180;B.lay='TEXT';
    best.lines.forEach(([txt,sz,c],i)=>{const d=(i-(best.lines.length-1)/2)*LS,q=at(best.x-d*Math.sin(t),best.y+d*Math.cos(t),best.rot,sz);B.text(q.x,q.y,txt,{sz,rot:best.rot,c})});
    B.lay=null;
  }
  /* --- roof pitch label along the slope --- */
  if(V.axis==='z'){
    const lbl=isSec?`PITCH ${S.pitch}°`:`ROOF PITCH ${S.pitch}°`,psz=2.2,ph=th(psz),cands=[];
    const segs=M.gable?[[M.E.xlo,M.W/2],[M.W/2,M.E.xhi]]:[[M.E.xlo,M.E.xhi]];
    const rafD=M.raf.d/M.cosP,lift=M.pur.d/M.cosP;
    for(const below of [false,true])for(const [a,b] of segs)for(const t of [.5,.4,.6,.3,.7,.25,.75,.2,.8]){
      const x=a+(b-a)*t,yy=xx=>below?M.hAt(xx)-rafD:M.hAt(xx)+lift,p=[X_(V.uf(x,0)),Y_(yy(x))],q=[X_(V.uf(x+10,0)),Y_(yy(x+10))];
      const dx=q[0]-p[0],dy=q[1]-p[1],L=Math.hypot(dx,dy);let N=[dy/L,-dx/L];if(N[1]>0)N=[-N[0],-N[1]];if(below)N=[-N[0],-N[1]];
      const off=below?1.2+ph/2:1.6+ph/2;cands.push(at(p[0]+N[0]*off,p[1]+N[1]*off,normRot(Math.atan2(dy,dx)*180/Math.PI),psz));
    }
    placeText(B,cands,lbl,psz,{c:'b',lay:'TEXT'});
  }
  /* --- section tags (elevations carry no tags) --- */
  if(isSec){
    const sz=1.9,h=th(sz),gap=.6,uMid=X_(V.uf(M.W/2,0));
    const slopeAt=x=>{const p=[X_(V.uf(x,0)),Y_(M.hAt(x))],q=[X_(V.uf(x+10,0)),Y_(M.hAt(x+10))],dx=q[0]-p[0],dy=q[1]-p[1],L=Math.hypot(dx,dy);let T=[dx/L,dy/L];if(T[0]<0)T=[-T[0],-T[1]];let N=[T[1],-T[0]];if(N[1]>0)N=[-N[0],-N[1]];return{T,N,rot:normRot(Math.atan2(T[1],T[0])*180/Math.PI)}};
    for(const m of list.filter(q=>q.k==='pur'&&isCut(q))){
      const P=paperPolys(m)[0],c=[P.reduce((s,p)=>s+p[0],0)/P.length,P.reduce((s,p)=>s+p[1],0)/P.length],{T,N,rot}=slopeAt(m.cx);
      const ext=Math.max(...P.map(p=>(p[0]-c[0])*T[0]+(p[1]-c[1])*T[1])),w=tw('P1',sz),cands=[];
      const up=Math.max(...P.map(p=>(p[0]-c[0])*N[0]+(p[1]-c[1])*N[1]));
      for(const lift of [gap+h/2,gap+h/2+.8])for(const s of [1,-1])for(const along of [.5+w/2,.5+w/2+1.5])cands.push(at(c[0]+N[0]*(up+lift+ROOF_SHEET/SCALE)+s*T[0]*along,c[1]+N[1]*(up+lift+ROOF_SHEET/SCALE)+s*T[1]*along,rot,sz));
      for(const lift of [0,.6,-.4,1.2])for(const s of [1,-1])cands.push(at(c[0]+s*T[0]*(ext+gap+w/2)+N[0]*lift,c[1]+s*T[1]*(ext+gap+w/2)+N[1]*lift,rot,sz));
      tag(B,cands,'P1',sz);
    }
    const raf=list.filter(q=>q.k==='raf'&&!isCut(q)&&q.frame===k-1),done=[];
    for(const m of raf){
      const P=m.polys[0].map(q=>[X_(V.uf(q[0],0)),Y_(q[1])]),key=P.map(p=>p.map(v=>v.toFixed(1)).join(',')).join(';');if(done.includes(key))continue;done.push(key);
      const a=P[3],b=P[2],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy);let N=[-dy/L,dx/L];if(N[1]<0)N=[-N[0],-N[1]];
      const rot=normRot(Math.atan2(dy,dx)*180/Math.PI),cands=[];
      for(const t of [.35,.65,.3,.7,.4,.6,.25,.75,.5,.2,.8,.15,.85])cands.push(at(a[0]+dx*t+N[0]*(gap+h/2),a[1]+dy*t+N[1]*(gap+h/2),rot,sz));
      tag(B,cands,m.tag,sz);
    }
    for(const m of list.filter(q=>(q.k==='girt'||q.k==='eave'||q.k==='post')&&isCut(q))){
      const b=bbOf(paperPolys(m).flat()),w=tw(m.tag,sz),cy=(b.y0+b.y1)/2,inR=uMid>b.x1,cands=[];
      for(const ex of [0,M.col.d/SCALE+.3])for(const dy of [0,.8,-.8,1.6,-1.6])for(const s of [1,-1]){const toR=s>0?inR:!inR;if(ex&&!(s>0))continue;const cl=toR!==inR?(WALL_SHEET+(m.k==='eave'?GUTTER[6][0]+10:0))/SCALE:0;cands.push(at(toR?b.x1+gap+ex+cl+w/2:b.x0-gap-ex-cl-w/2,cy+dy,0,sz))}   // outside: clear of the 40 mm wall cladding
      tag(B,cands,m.tag,sz);
    }
    for(const f of feet){
      const inR=uMid>X_(f.uc),cands=[];
      for(const fr of [.45,.35,.55,.25,.65,.15,.75])for(const s of [1,-1]){const toR=s>0?inR:!inR;cands.push(at(toR?X_(f.ub)+gap+h/2:X_(f.ua)-gap-h/2,Y_(f.m.y1*fr),-90,sz))}
      tag(B,cands,f.m.tag,sz);
      if(hasPad){
        const fc=[],w=tw('F1',sz);
        for(const fr of [.5,.35,.65,.2,.8])for(const s of [1,-1]){const toR=s>0?inR:!inR;fc.push(at(toR?X_(f.uc+F.pad/2)+gap+w/2:X_(f.uc-F.pad/2)-gap-w/2,Y_(-F.depth*fr),0,sz))}
        tag(B,fc,'F1',sz);
      }
    }
  }
  /* --- gridlines last, broken around text --- */
  for(const g of gridList)gridLine(B,X_(g.u),bubY+3.2,X_(g.u),o.arch?Y_(ytop)-1:Y_(0)+2);
  return B;
}

/* ---------------------------------------------------------------- 3D VIEW (from the corner of GL-1 / GL-A) */
const v3=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot3=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
  cross3=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm3=a=>{const l=Math.hypot(...a)||1;return a.map(x=>x/l)};
/* convex outline of a section (the vector 3D view paints convex prisms) */
function hull2(P){const p=P.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);if(p.length<3)return p;const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
  const lo=[],up=[];for(const q of p){while(lo.length>=2&&cr(lo[lo.length-2],lo.at(-1),q)<=0)lo.pop();lo.push(q)}
  for(let i=p.length-1;i>=0;i--){const q=p[i];while(up.length>=2&&cr(up[up.length-2],up.at(-1),q)<=0)up.pop();up.push(q)}
  up.pop();lo.pop();return lo.concat(up)}
function orientFaces(F){
  const all=F.flat(),c=[0,1,2].map(k=>all.reduce((s,p)=>s+p[k],0)/all.length);
  return F.map(f=>{let n=[0,0,0];for(let i=0;i<f.length;i++){const a=f[i],b=f[(i+1)%f.length];n[0]+=(a[1]-b[1])*(a[2]+b[2]);n[1]+=(a[2]-b[2])*(a[0]+b[0]);n[2]+=(a[0]-b[0])*(a[1]+b[1])}
    n=norm3(n);const fc=[0,1,2].map(k=>f.reduce((s,p)=>s+p[k],0)/f.length);if(dot3(n,v3(fc,c))<0){n=n.map(x=>-x);f=f.slice().reverse()}return{pts:f,n,c:fc}});
}
function solidFaces(m){
  const out=[];
  if(m.t==='box'){const X=[m.x0,m.x1],Y=[m.y0,m.y1],Z=[m.z0,m.z1],p=(i,j,k)=>[X[i],Y[j],Z[k]];
    out.push(...orientFaces([[p(0,0,0),p(0,1,0),p(0,1,1),p(0,0,1)],[p(1,0,0),p(1,0,1),p(1,1,1),p(1,1,0)],[p(0,0,0),p(0,0,1),p(1,0,1),p(1,0,0)],
      [p(0,1,0),p(1,1,0),p(1,1,1),p(0,1,1)],[p(0,0,0),p(1,0,0),p(1,1,0),p(0,1,0)],[p(0,0,1),p(0,1,1),p(1,1,1),p(1,0,1)]]))}
  else if(m.t==='ext'){
    const parts=m.plan?[null]:m.polys;   // vertical members: one envelope prism
    for(const P0 of parts){const P=hull2(P0||m.polys[0]),a=P.map(q=>[q[0],q[1],m.z0]),b=P.map(q=>[q[0],q[1],m.z1]),F=[a,b.slice().reverse()];
      for(let i=0;i<a.length;i++){const j=(i+1)%a.length;F.push([a[i],a[j],b[j],b[i]])}out.push(...orientFaces(F))}
  }
  return out;
}
const shade=(rgb,k)=>`rgb(${rgb.map(x=>Math.round(Math.min(255,x*k))).join(',')})`;
function view3D(M,fit){
  const B=new Blk('3D VIEW'),cam=norm3([1,.62,-.85]),view=cam.map(x=>-x),right=norm3(cross3(view,[0,1,0])),up=cross3(right,view),light=norm3([.35,1,-.55]);
  const P=p=>[dot3(p,right)*fit,-dot3(p,up)*fit];
  const STEEL_RGB=[222,228,233],GREY_RGB=[223,223,223],E=M.ext,g=1800;
  B.lay='GROUND';B.poly([[E.xlo-g,0,E.zlo-g],[E.xhi+g,0,E.zlo-g],[E.xhi+g,0,E.zhi+g],[E.xlo-g,0,E.zhi+g]].map(P),'g3');
  B.lay='GRID';
  for(const q of M.grids.z){const a=P([E.xlo-g*.7,0,q.z]),b=P([E.xhi+g*.8,0,q.z]);B.line(a[0],a[1],b[0],b[1],'gl')}
  for(const q of M.grids.x){const a=P([q.x,0,E.zhi+g*.7]),b=P([q.x,0,E.zlo-g*.8]);B.line(a[0],a[1],b[0],b[1],'gl')}
  const faces=[];
  for(const m of M.mem){const lay=LAYER_OF[m.k]||'OUTLINE',rgb=m.k==='slab'?GREY_RGB:STEEL_RGB;
    for(const f of solidFaces(m)){if(dot3(f.n,cam)<=1e-6)continue;faces.push({...f,lay,rgb})}}
  faces.sort((a,b)=>dot3(a.c,cam)-dot3(b.c,cam));
  for(const f of faces){B.lay=f.lay;B.poly(f.pts.map(P),'m3',shade(f.rgb,.7+.3*Math.max(0,dot3(f.n,light))))}
  B.lay='BRACING';for(const s of M.straps){const a=P(s.a3),b=P(s.b3);B.line(a[0],a[1],b[0],b[1],'br3')}
  B.lay=null;
  for(const q of M.grids.z){const b=P([E.xhi+g*.8,0,q.z]);bubble(B,b[0]+3.6,b[1]+1.6,q.name)}
  for(const q of M.grids.x){const b=P([q.x,0,E.zlo-g*.8]);bubble(B,b[0]-3.6,b[1]+1.6,q.name)}
  return B;
}
function frameSection(M,grid,o={}){
  const V=VIEWS.SEC,B=elevation(M,V,{grid,showBeyond:o.showBeyond});
  B.name='SECTION S1';title(B,`SECTION S1 — THROUGH BAY ${grid-1}, LOOKING AT GL-${grid}`,`SCALE 1:${SCALE}  —  CUT PLANE AT MID-BAY, LOOKING TOWARDS GL-${M.n}`);
  return B;
}
const elevNames=M=>({A:'ELEVATION GL-A (RIGHT SIDE WALL)',B:'ELEVATION GL-B (LEFT SIDE WALL)',GL1:`ELEVATION GL-1 (FRONT ${M.gable?'GABLE':'END WALL'})`,GLN:`ELEVATION GL-${M.n} (REAR ${M.gable?'GABLE':'END WALL'})`});
function elevationBlock(M,id,o={}){
  const V=VIEWS[id],B=elevation(M,V,{arch:!!o.arch,compact:!!o.compact}),S=M.S,name=(o.arch?'ARCHITECTURAL ':'')+elevNames(M)[id];
  const cl=o.arch?`  —  WALLS ${WALL_CLAD[S.wallCladding]?WALL_CLAD[S.wallCladding].name+' '+cladName(S,'wall'):'UNCLAD'}, ROOF ${ROOF_CLAD[S.roofCladding]?ROOF_CLAD[S.roofCladding].name+' '+cladName(S,'roof'):'UNCLAD'}`:'';
  B.name=name;title(B,name,`SCALE 1:${SCALE}${cl}`);return B;
}
const hasCladding=S=>!!(WALL_CLAD[S.wallCladding]||ROOF_CLAD[S.roofCladding]);
/* =====================================================================
   SHEETS, LAYOUT, UI
   ===================================================================== */
const PAPER={A3:[420,297],A2:[594,420],A1:[841,594],A0:[1189,841]};
const TB_H=36, MARGIN=10, GAP=10;
const STEEL='#E1E6EA', FOOTING='#DFDFDF';     // galvanised steel and concrete fills
const SVG_CSS=`.m{fill:${STEEL};stroke:#111;stroke-width:.22;stroke-linejoin:miter}.pl{fill:${STEEL};stroke:#111;stroke-width:.3}.cut{fill:${STEEL};stroke:#111;stroke-width:.4}.mh{fill:${STEEL};stroke:#444;stroke-width:.18;stroke-dasharray:1.4 .9}.plh{fill:${STEEL};stroke:#444;stroke-width:.15;stroke-dasharray:1.4 .9}.hid{fill:none;stroke:#444;stroke-width:.15;stroke-dasharray:1.4 .9}.ftg{fill:${FOOTING};stroke:#111;stroke-width:.3}.ftgh{fill:${FOOTING};stroke:#444;stroke-width:.15;stroke-dasharray:1.4 .9}.slabc{fill:${FOOTING};stroke:#111;stroke-width:.25}.op{fill:none;stroke:#111;stroke-width:.15}.gl{stroke:#b3261e;stroke-width:.13;stroke-dasharray:8 1.2 1.2 1.2;fill:none}.ln{stroke:#111;stroke-width:.5}.d{stroke:#111;stroke-width:.12;fill:none}.tk{stroke:#111;stroke-width:.35}.bub{fill:#fff;stroke:#b3261e;stroke-width:.25}.t{font-family:Arial,Helvetica,sans-serif;fill:#111}.b{font-weight:700}.it{font-style:italic}.th{fill:#e4e4e4;stroke:#111;stroke-width:.15}.strap{fill:none;stroke:#d70015;stroke-width:.3;stroke-dasharray:2.4 1.2;stroke-linecap:butt}.m.fr,.cut.fr,.mh.fr{fill:#f28b8b}.m.sc,.cut.sc,.mh.sc{fill:#fff}.cl{stroke:#111;stroke-width:.15}.ridge{stroke:#111;stroke-width:.18;stroke-dasharray:6 1.5 1.5 1.5}.ar{stroke:#111;stroke-width:.2;fill:none}.arh{fill:#111}.dot{fill:#111}.frame{fill:none;stroke:#111;stroke-width:.5}.m3{stroke:#2a2a2a;stroke-width:.1;stroke-linejoin:round}.g3{fill:#f3f3f1;stroke:none}.clad{fill:#fff;stroke:#111;stroke-width:.28}.cladr{fill:#E8EBED;stroke:#111;stroke-width:.25}.rib{stroke:rgba(0,0,0,.28);stroke-width:.1}.ribl{stroke:rgba(255,255,255,.28);stroke-width:.1}.cladc{fill:#d8dcdf;stroke:#111;stroke-width:.3}.trim{fill:#9aa1a6;stroke:#111;stroke-width:.12}.opf{fill:#d9dcde;stroke:#111;stroke-width:.2}.opw2{fill:none;stroke:#111;stroke-width:.22}.glz{fill:#bcd6e6;stroke:#111;stroke-width:.2}.opw{fill:#fff;stroke:#111;stroke-width:.2}.dg{stroke:#444;stroke-width:.15;stroke-dasharray:3 1;fill:none}.na{fill:none;stroke:#111;stroke-width:.25}.tbl{fill:none;stroke:#111;stroke-width:.25}.slabe{fill:none;stroke:#555;stroke-width:.25;stroke-dasharray:4 1.2}.cutp{fill:#1b1b1b;stroke:#1b1b1b;stroke-width:.07;stroke-linejoin:round}.mp{fill:#5f676c;stroke:#2a2a2a;stroke-width:.05;stroke-linejoin:round}.br3{stroke:#8a1c14;stroke-width:.25}.fl{stroke:#111;stroke-width:.1;fill:none}.fle{fill:none;stroke:#111;stroke-width:.12}.clt{fill:#9aa3a9;stroke:#111;stroke-width:.2}.clth{fill:none;stroke:#444;stroke-width:.15;stroke-dasharray:1.4 .9}.blt{fill:#fff;stroke:#111;stroke-width:.15}.mthin{fill:none;stroke:#111;stroke-width:.12}.plt{fill:#d9d9d9;stroke:#111;stroke-width:.2}.pltf{fill:#d9d9d9;stroke:none}.gut{fill:none;stroke:#111;stroke-width:.3;stroke-linejoin:round;stroke-linecap:round}.pltl{stroke:#111;stroke-width:.2}.blth{fill:none;stroke:#666;stroke-width:.08}.plth{fill:none;stroke:#444;stroke-width:.15;stroke-dasharray:1.4 .9}`;
const PAPER_KEYS=['A3','A2','A1','A0'];
function scaleBlock(source,factor){
  const B=new Blk(source.name);
  for(const c of source.commands){
    B.lay=c.lay;
    if(c.type==='line')B.line(c.points[0][0]*factor,c.points[0][1]*factor,c.points[1][0]*factor,c.points[1][1]*factor,c.cls);
    else if(c.type==='poly')B.poly(c.points.map(p=>[p[0]*factor,p[1]*factor]),c.cls);
    else if(c.type==='circle')B.circle(c.x*factor,c.y*factor,c.r*factor,c.cls);
    else if(c.type==='text')B.text(c.x*factor,c.y*factor,c.text,{sz:c.raw*factor,a:c.align,rot:c.rot,c:c.cls,fixed:c.fixed});
  }
  return B;
}
function sheetRecord(name,sizeKey,scale,blocks,W,H,scaleId){return{name,sizeKey,scale,blocks,W,H,scaleId}}
/* ---- standard detail sheets (src/data/detail-sheets.js): the connection sheets for each column size, pitch and
   single / back-to-back frame, and the typical details, drawn at 1:10 to fill the A3 drawing area (408 x 264.4 mm)
   inside the RCE frame. Stored gzipped; inflated once at start-up. */
const HAS_DETAILS=typeof DETAIL_SHEETS!=='undefined',DETAIL_SVG={};
const detailSheetsReady=!HAS_DETAILS||typeof DecompressionStream==='undefined'?Promise.resolve():Promise.all(Object.entries(DETAIL_SHEETS).map(async([k,v])=>{try{
  const bin=Uint8Array.from(atob(v.gz),c=>c.charCodeAt(0));DETAIL_SVG[k]=await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'))).text()}catch(e){console.warn('detail sheet',k,e)}}));
/* typical details, one by one: the job ticks the ones it needs and they are laid out onto A3 sheets at 1:10 */
const TYP=typeof TYPICAL_DETAILS!=='undefined'?TYPICAL_DETAILS:[],TYP_BY_ID=Object.fromEntries(TYP.map(d=>[d.id,d])),TYP_SVG={};
const TYP_GROUPS=[...new Set(TYP.map(d=>d.group))];
const typReady=!TYP.length||typeof DecompressionStream==='undefined'?Promise.resolve():Promise.all(TYP.map(async d=>{try{
  const bin=Uint8Array.from(atob(d.gz),c=>c.charCodeAt(0));TYP_SVG[d.id]=await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'))).text()}catch(e){console.warn('typical detail',d.id,e)}}));
const detailReady=Promise.all([detailSheetsReady,typReady]);
/* the job's chosen typical details (ids, in standard-details order); older jobs saved whole sheets (typSheets) */
function typSelection(doc){const ids=Array.isArray(doc.typDetails)?new Set(doc.typDetails)
    :new Set(TYP.filter(d=>(doc.typSheets||[]).some(k=>{const n=k==='TYPICAL'?1:+(/\((\d+)\)/.exec(k)||[0,0])[1];return TYP_GROUPS[n-1]===d.group})).map(d=>d.id));
  return TYP.filter(d=>ids.has(d.id)).map(d=>d.id)}
/* skyline packing in standard-details order: each detail goes at the highest free spot on the sheet (then leftmost),
   a new sheet when it no longer fits; each sheet's details are then centred in the drawing area */
function typicalSheets(doc){const ids=typSelection(doc);if(!ids.length)return[];
  const [W,H]=PAPER.A3,x0=MARGIN+2,x1=W-MARGIN-2,y0=MARGIN+8,y1=H-MARGIN-TB_H-3,G=5,pages=[];let sky=null;
  const fit=(w,h)=>{let best=null;for(const sg of sky){const x=sg.x;if(x+w>x1+1e-6)continue;
      const y=Math.max(...sky.filter(q=>q.x<x+w-1e-6&&q.x+q.w>x+1e-6).map(q=>q.y));if(y+h>y1+1e-6)continue;
      if(!best||y<best.y-1e-6||(Math.abs(y-best.y)<1e-6&&x<best.x))best={x,y}}return best};
  const put=(x,y,w,h)=>{const top=y+h+G,R=x+w+G,nx=[];for(const q of sky){const qr=q.x+q.w;
      if(qr<=x||q.x>=R){nx.push(q);continue}if(q.x<x)nx.push({x:q.x,w:x-q.x,y:q.y});if(qr>R)nx.push({x:R,w:qr-R,y:q.y})}
    nx.push({x,w:Math.min(R,x1)-x,y:top});nx.sort((a,b)=>a.x-b.x);sky=nx.filter(q=>q.w>1e-6)};
  const skies=[];  // first fit: a detail may drop into a gap on an earlier sheet (keeps the sheet count down)
  for(const id of ids){const d=TYP_BY_ID[id];let at=null,k=0;
    for(;k<pages.length;k++){sky=skies[k];at=fit(d.w,d.h);if(at)break}
    if(!at){pages.push([]);skies.push([{x:x0,w:x1-x0,y:y0}]);k=pages.length-1;sky=skies[k];at={x:x0,y:y0}}
    pages[k].push({id,x:at.x,y:at.y,w:d.w,h:d.h});put(at.x,at.y,d.w,d.h);skies[k]=sky}
  for(const pg of pages){const dx=(x0+x1-Math.min(...pg.map(q=>q.x))-Math.max(...pg.map(q=>q.x+q.w)))/2,dy=(y0+y1-Math.min(...pg.map(q=>q.y))-Math.max(...pg.map(q=>q.y+q.h)))/2;
    for(const q of pg){q.x+=dx;q.y+=Math.max(0,dy)}}
  return pages.map((items,i)=>{const groups=[...new Set(items.map(q=>TYP_BY_ID[q.id].group))];
    const name=groups.length<=2?'TYPICAL DETAILS — '+groups.join(' / '):'TYPICAL DETAILS';
    return{...sheetRecord(name,'A3',10,[],W,H,'detail'),typ:items}})}
/* connection sheet(s) for this shed: column depth + standard pitch, one for single frames and one for back-to-back pairs */
function connSheetKeys(S){const ss=memberSections(S),cn=ss.col[S.col][0],rn=ss.raf[S.raf][0],d=Math.round(parseFloat(String(cn).replace(/^MC\s*/,''))),
    std=STD_PITCH[S.type==='skillion'?'skillion':'gable'],p=std.find(v=>Math.abs(v-S.pitch)<.51),keys=[],missing=[];
  if(Math.round(parseFloat(String(rn).replace(/^MC\s*/,'')))!==d)missing.push(`Columns (${cn}) and rafters (${rn}) are different depths — the standard haunch and apex brackets need the same depth for both; the connections are specific design.`);
  for(const pre of [...new Set(S.frames.map(f=>f==='double'?'2-':''))].sort()){const key=`${pre}MC${d}-${p}`;
    if(p!=null&&HAS_DETAILS&&DETAIL_SHEETS[key])keys.push(key);
    else missing.push(`No standard connection detail sheet for ${pre?'back-to-back ':'single '}${cn} frames at ${S.pitch}° — the base, knee and ${S.type==='skillion'?'upper knee':'apex'} details need a specific design sheet.`)}
  return{keys,missing}}
const detailRecord=key=>({...sheetRecord(DETAIL_SHEETS[key].title,'A3',10,[],...PAPER.A3,'detail'),detail:key});
const scaleLabel=sh=>sh.scale?`1:${sh.scale}`:sh.scaleId==='3d'?'NTS':'N/A';
function parseRevisions(txt){
  return String(txt||'').split(/\r?\n/).map(l=>l.split('|').map(x=>x.trim())).filter(r=>r[0]).map(([rev,date='',desc=''])=>({rev:rev.toUpperCase(),date,desc:desc.toUpperCase()}));
}
/* title block — Richards Consulting Engineers drawing template (RCE_Drawing_Template_2025, A3), the same as the timber pole set:
   one list of primitives drawn to SVG and DXF. Geometry is in template millimetres; on bigger sheets the left block stays put,
   the right block follows the right edge and the project / drawing title boxes stretch. */
const RCE_FRAME=6.2;
const RCE_OFFICES=[['Christchurch Office:','(03) 347 1624'],['Auckland Office:','(09) 3911324'],['Wellington Office:','(04) 974 9094'],['Queenstown Office:','(03) 347 1624']];
let TB_MEASURE=null;
const tbTextW=(str,sz,bold)=>{try{TB_MEASURE=TB_MEASURE||document.createElement('canvas').getContext('2d');TB_MEASURE.font=`${bold?'bold ':''}100px Helvetica, Arial, sans-serif`;return TB_MEASURE.measureText(str).width/100*sz}catch(e){return String(str).length*sz*(bold?.6:.55)}};
function titleBlockItems(M,sheet,idx,total,W,H){
  const S=M.S,doc=M.doc,it=[],dy=H-297;
  const X=x=>x<=122?x:x>=260.8?W-420+x:122+(x-122)*((W-420+260.8-122)/(260.8-122)),Y=y=>y+dy;
  const L=(x1,y1,x2,y2,w=.36,c)=>it.push({t:'l',x1:X(x1),y1:Y(y1),x2:X(x2),y2:Y(y2),w,c});
  const T=(x,y,str,sz,b=false,maxW=0,a='start')=>{str=String(str??'');if(maxW&&str.length*sz*.6>maxW)sz=Math.max(1.2,maxW/(str.length*.6));it.push({t:'t',x:X(x),y:Y(y),s:str,sz,b,a})};
  const revs=parseRevisions(doc.revisions),cur=revs.at(-1)||{rev:'A',date:'',desc:''},logo=typeof companyLogo==='function'?companyLogo():null;
  const project=(doc.project||'COLD ROLLED SHED').toUpperCase();
  if(sheet.title){   // TITLE PAGE: red bar + project title / address, STRUCTURAL DRAWINGS, job no, offices; logo top right; latest revision bottom right
    const fitT=(str,sz,maxW)=>{const w=tbTextW(str,sz,true);return w>maxW?sz*maxW/w:sz};
    const addr=String(doc.site||'').split(',').map(s=>s.trim()).filter(Boolean).reduce((a,s)=>{if(/^\d{4}$/.test(s)&&a.length)a[a.length-1]+=' '+s;else a.push(s);return a},[]);   // a postcode joins its town
    const lines=[project,...addr].map(s=>s.toUpperCase()).slice(0,5);
    const x=24,maxW=Math.min(W*.6,250);let y=28;
    for(const l of lines){it.push({t:'t',x,y,s:l,sz:fitT(l,9.2,maxW),b:true,a:'start'});y+=11.6}
    y+=6;it.push({t:'t',x,y,s:'STRUCTURAL DRAWINGS',sz:6.2,b:false,a:'start'});y+=8.2;
    it.push({t:'t',x,y,s:'Job No.',sz:6.2,b:false,a:'start'});it.push({t:'t',x:x+32,y,s:doc.job||'—',sz:6.2,b:false,a:'start'});y+=8;
    const off=[...RCE_OFFICES,...(doc.companyEmail?[['Email:',doc.companyEmail]]:[])];
    off.forEach(([a2,b2],i)=>{const yy=y+3.45*i;it.push({t:'t',x,y:yy,s:a2,sz:2.5,b:true,a:'start'});it.push({t:'t',x:x+tbTextW(a2+' ',2.5,true),y:yy,s:b2,sz:2.5,b:false,a:'start'})});
    const yb=y+3.45*(off.length-1)+1.6;it.push({t:'r',x:17.6,y:17,w:1,h:yb-17,fill:'#cd2027'});
    if(logo){const w=Math.min(80,W*.19),h=w/(logo.ar||6.3);it.push({t:'i',x:W-17-w,y:17,w,h,url:logo.url,ar:logo.ar})}
    const rx=W-23,ry=H-37.5;
    it.push({t:'t',x:rx,y:ry,s:'REV '+cur.rev,sz:6,b:false,a:'end'});it.push({t:'t',x:rx,y:ry+10,s:cur.date||'',sz:6,b:false,a:'end'});
    it.push({t:'t',x:rx,y:ry+20,s:cur.desc||'',sz:6,b:true,a:'end'});it.push({t:'r',x:W-19.6,y:ry-6.8,w:1,h:29.2,fill:'#cd2027'});
    if(M.qcFail)it.push({t:'t',x:W/2,y:12,s:'QC CHECK NOT PASSED — NOT FOR ISSUE',sz:3.2,b:true,a:'middle',c:'#c8102e'});
    return it}
  // frame + DO NOT SCALE note
  T(412.4,11.4,'DO NOT SCALE - IF IN DOUBT CONFIRM DIMENSIONS ON SITE',2.8,true,0,'end');it.at(-1).x=W-420+412.4;
  if(M.qcFail){T(8.5,11.4,'QC CHECK NOT PASSED — NOT FOR ISSUE',3.2,true);it.at(-1).c='#c8102e'}
  // strip
  L(6.2,270.4,414.2,270.4);
  [122,194.3,260.8,270.8,313.5,326.6,340.8,377.5].forEach(x=>L(x,270.4,x,291));
  L(260.8,276,414.2,276);[279.8,283.6,287.3].forEach(y=>L(260.8,y,340.8,y,.19));L(340.8,281.1,414.2,281.1);
  // logo, red bar, offices
  if(logo){const lw=40,rh=lw/(logo.ar||6.3),cx0=6.2,cx1=66.4,cy0=270.4,cy1=291;it.push({t:'i',x:X(cx0+(cx1-cx0-lw)/2),y:Y(cy0+(cy1-cy0-rh)/2),w:lw,h:rh,url:logo.url,ar:logo.ar})}
  L(66.4,271.8,66.4,290,.2,'#b5b5b5');
  it.push({t:'r',x:X(69.2),y:Y(273.4),w:.45,h:14.8,fill:'#cd2027'});
  RCE_OFFICES.forEach(([a,b],i)=>{const y=277.3+3.5*i;T(71.6,y,a,2.55,true);T(71.6+tbTextW(a+' ',2.55,true),y,b,2.55)});
  // project title
  T(124.7,274.6,'PROJECT TITLE',2.3,true);
  T(124.7,279.5,project,3,true,68);
  T(124.7,282.9,'CLIENT:  '+(doc.client||'-'),1.9,false,68);
  T(124.7,286.1,'SITE:  '+(doc.site||'-'),1.9,false,68);
  if(M.qcFail)T(124.7,289.6,'CONCEPT DRAWINGS — NOT FOR CONSTRUCTION UNTIL VERIFIED BY A NZ STRUCTURAL ENGINEER',1.3,false,68);
  // drawing title
  T(196.8,274.6,'DRAWING TITLE',2.3,true);
  T(196.8,279.6,sheet.name,2.9,true,62);
  T(196.8,283.4,`${M.gable?'GABLE':'SINGLE SLOPE'} ROOF · ${extSize(M)} EXTERNAL · ${M.col.name} PORTALS`,1.8,false,62);
  T(196.8,287.2,'PRINT AT 100% · DIMENSIONS IN mm',1.8,false,62);
  // revisions (oldest of the latest four at the top)
  T(263.6,274.6,'REV.',1.95,true);T(292.15,274.6,'REVISION',1.95,true,0,'middle');T(320.05,274.6,'DATE',1.95,true,0,'middle');T(327.4,274.6,'APPROVED',1.85,true,13);
  revs.slice(-4).forEach((rv,i)=>{const y=278.9+3.77*i;T(265.8,y,rv.rev,1.9,false,0,'middle');T(272,y,rv.desc,1.7,false,40);T(320.05,y,rv.date,1.6,false,12.5,'middle');T(333.7,y,doc.checkedBy||'',1.7,false,13,'middle')});
  // project no / scale / rev — designed / drawn / sheet no
  T(341.6,274.8,'PROJECT NO.',2.3,true);T(376.6,274.8,doc.job||'',2.3,false,15,'end');
  T(341.6,279.8,`SCALE @ ${sheet.sizeKey||'A3'}`,2.3,true);T(376.6,279.8,sheet.scale?`1:${sheet.scale}`:sheet.scaleId==='3d'?'NTS':'AS SHOWN',2.3,false,15,'end');
  T(341.6,284.6,'REV.',2.3,true);T(364.9,289.6,cur.rev,5.7,false,0,'middle');
  T(378.3,274.8,'DESIGNED',2.3,true);T(413.4,274.8,doc.designedBy||doc.checkedBy||'',2.3,false,13,'end');
  T(378.3,279.8,'DRAWN',2.3,true);T(413.4,279.8,doc.drawnBy||'',2.3,false,20,'end');
  T(378.3,284.6,'SHEET NO.',2.3,true);T(378.6,289.7,sheet.dwg,3.8,true,22);T(413.4,289.7,`${idx+1} OF ${total}`,1.8,false,0,'end');
  return it;
}
function sheetSVG(M,sheet,idx,total,W,H){
  let body='';
  for(const im of sheet.images||(sheet.image?[sheet.image]:[]))body+=`<image href="${im.url}" x="${f3(im.x)}" y="${f3(im.y)}" width="${f3(im.w)}" height="${f3(im.h)}" preserveAspectRatio="xMidYMid meet"/>`;
  if(sheet.detail){const D=DETAIL_SHEETS[sheet.detail];body+=`<svg x="${RCE_FRAME}" y="6" width="408" height="264.4" viewBox="${D.vb}">${DETAIL_SVG[sheet.detail]||''}</svg>`;
    if(!DETAIL_SVG[sheet.detail])body+=`<text class="t" x="${W/2}" y="${H/2-20}" font-size="5" text-anchor="middle">Loading the standard details…</text>`}
  for(const q of sheet.typ||[]){const D=TYP_BY_ID[q.id];body+=`<svg x="${f3(q.x)}" y="${f3(q.y)}" width="${f3(q.w)}" height="${f3(q.h)}" viewBox="${D.vb}">${TYP_SVG[q.id]||''}</svg>`}
  if((sheet.typ||[]).some(q=>!TYP_SVG[q.id]))body+=`<text class="t" x="${W/2}" y="${H/2-20}" font-size="5" text-anchor="middle">Loading the standard details…</text>`;
  for(const p of sheet.blocks)body+=`<g transform="translate(${f3(p.x-p.b.x0)},${f3(p.y-p.b.y0)})">${p.b.o.join('')}</g>`;
  const tb=titleBlockItems(M,sheet,idx,total,W,H).map(q=>q.t==='i'?`<image href="${q.url}" x="${f3(q.x)}" y="${f3(q.y)}" width="${f3(q.w)}" height="${f3(q.h)}" preserveAspectRatio="xMinYMid meet"/>`
    :q.t==='r'?`<rect x="${f3(q.x)}" y="${f3(q.y)}" width="${f3(q.w)}" height="${f3(q.h)}" style="fill:${q.fill};stroke:none"/>`
    :q.t==='l'?`<line x1="${f3(q.x1)}" y1="${f3(q.y1)}" x2="${f3(q.x2)}" y2="${f3(q.y2)}" style="stroke:${q.c||'#000'};stroke-width:${q.w||.36};fill:none"/>`
    :`<text class="t${q.b?' b':''}" x="${f3(q.x)}" y="${f3(q.y)}" font-size="${f3(q.sz)}"${q.a&&q.a!=='start'?` text-anchor="${q.a}"`:''}${q.c?` style="fill:${q.c}"`:''}>${esc(q.s)}</text>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${H}mm" viewBox="0 0 ${W} ${H}"><style>${SVG_CSS}</style><rect width="${W}" height="${H}" fill="#fff"/><rect x="${RCE_FRAME}" y="${RCE_FRAME-.1}" width="${W-2*RCE_FRAME}" height="${H-2*RCE_FRAME+.1}" style="fill:none;stroke:#000;stroke-width:.36"/>${body}${tb}</svg>`;
}

/* ---------------- DXF (R12 / AC1009: opens in AutoCAD, BricsCAD, DraftSight, LibreCAD, QCAD) ----------------
   Paper-space millimetres: 1 drawing unit = 1 mm on the printed sheet (multiply by the sheet scale for real size).
   Each member type is on its own layer; closed outlines are POLYLINEs; hidden lines DASHED; gridlines CENTER. */
function dxfTextValue(value){
  return [...String(value).replace(/[\r\n]+/g,' ')].map(ch=>{
    const cp=ch.codePointAt(0);
    if(cp===176)return '%%d';if(cp===216)return '%%c';
    return cp>=32&&cp<=126?ch:cp===8212?'-':cp===183?'-':cp===8230?'...':cp===177?'%%p':`\\U+${cp.toString(16).toUpperCase().padStart(4,'0')}`;
  }).join('');
}
const DXF_CLS_LAYER={g3:'GROUND',opw:'OPENINGS',gl:'GRID',ridge:'SYMBOL',bub:'GRID',d:'DIMS',tk:'DIMS',hid:'HIDDEN',strap:'BRACING',br3:'BRACING',ar:'SYMBOL',arh:'SYMBOL',ftg:'F1-FOOTINGS',ftgh:'F1-FOOTINGS',op:'OPENINGS',th:'SCHEDULE',tbl:'BORDER',ln:'OUTLINE',cl:'C-COLUMNS',slabe:'SLAB'};
const DXF_LTYPE={strap:'DASHED',clth:'DASHED',plth:'DASHED',dg:'DASHED',hid:'DASHED',ftgh:'DASHED',mh:'DASHED',slabe:'DASHED',gl:'CENTER',ridge:'CENTER'};
const DXF_LAYER_COLOR={'BASE-CLEATS':30,'BRACKETS':30,'GRID':1,'HIDDEN':8,'F1-FOOTINGS':8,'RB1-BRACING':1,'XB1-BRACING':1,'BRACING':1,'C-COLUMNS':5,'R-RAFTERS':5,'P1-PURLINS':6,'EP1-EAVES':6,'G1-GIRTS':3,'M-POSTS-JAMBS':3,'DIMS':4,'TAGS':2,'TITLE':7,'GROUND':8,'CLADDING':9,'SCHEDULE':7,'BORDER':7,'TEXT':7,'NOTES':7,'SYMBOL':7,'OPENINGS':7,'SLAB':8};
function sheetDXF(M,sheet,idx,total,W,H){
  const S=M.S,ents=[],used=new Set(['0','BORDER','TEXT']);
  const E=(...pairs)=>{for(const p of pairs)ents.push(p)};
  const P=(x,y,tx=0,ty=0)=>[tx+x,H-(ty+y)];
  const lt=cls=>DXF_LTYPE[cls]?[['6',DXF_LTYPE[cls]]]:[];
  const line=(a,b,layer,cls)=>{used.add(layer);E(['0','LINE'],['8',layer],...lt(cls),['10',f3(a[0])],['20',f3(a[1])],['30','0'],['11',f3(b[0])],['21',f3(b[1])],['31','0'])};
  const pline=(pts,layer,cls)=>{used.add(layer);E(['0','POLYLINE'],['8',layer],...lt(cls),['66','1'],['10','0'],['20','0'],['30','0'],['70','1']);
    for(const p of pts)E(['0','VERTEX'],['8',layer],['10',f3(p[0])],['20',f3(p[1])],['30','0']);E(['0','SEQEND'],['8',layer])};
  const text=(p,value,size,align='start',rotation=0,layer='TEXT')=>{used.add(layer);
    const anchor=align==='middle'?1:align==='end'?2:0;
    E(['0','TEXT'],['8',layer],['10',f3(p[0])],['20',f3(p[1])],['30','0'],['40',f3(size)],['1',dxfTextValue(value)],['50',f3(-rotation)],['7','STANDARD'],['72',String(anchor)]);
    if(anchor)E(['11',f3(p[0])],['21',f3(p[1])],['31','0']);
  };
  for(const pl of (sheet.dxfBlocks||sheet.blocks)){
    const tx=pl.x-pl.b.x0,ty=pl.y-pl.b.y0;
    for(const c of pl.b.commands){
      if(c.type==='text'){text(P(c.x,c.y,tx,ty),c.text,c.size,c.align,c.rot,c.lay||'TEXT');continue}
      const layer=c.lay||DXF_CLS_LAYER[c.cls]||'OUTLINE';
      if(c.type==='line')line(P(c.points[0][0],c.points[0][1],tx,ty),P(c.points[1][0],c.points[1][1],tx,ty),layer,c.cls);
      else if(c.type==='poly'){if(c.cls==='wh'||c.cls==='pltf')continue;pline(c.points.map(p=>P(p[0],p[1],tx,ty)),layer,c.cls)}
      else if(c.type==='circle'){const ce=P(c.x,c.y,tx,ty);used.add(layer);E(['0','CIRCLE'],['8',layer],...lt(c.cls),['10',f3(ce[0])],['20',f3(ce[1])],['30','0'],['40',f3(c.r)])}
    }
  }
  const bd=RCE_FRAME;pline([[bd,H-bd],[W-bd,H-bd],[W-bd,bd],[bd,bd]],'BORDER');
  for(const q of titleBlockItems(M,sheet,idx,total,W,H)){
    if(q.t==='i')continue;if(q.t==='r'){line([q.x,H-q.y],[q.x,H-q.y-q.h],'BORDER');continue}if(q.t==='l')line([q.x1,H-q.y1],[q.x2,H-q.y2],'BORDER');else text([q.x,H-q.y],q.s,q.sz,q.a||'start',0,'TITLE');
  }
  const layers=[...used];
  const out=[['0','SECTION'],['2','HEADER'],['9','$ACADVER'],['1','AC1009'],['9','$INSBASE'],['10','0'],['20','0'],['30','0'],['9','$EXTMIN'],['10','0'],['20','0'],['30','0'],['9','$EXTMAX'],['10',String(W)],['20',String(H)],['30','0'],['9','$LIMMIN'],['10','0'],['20','0'],['9','$LIMMAX'],['10',String(W)],['20',String(H)],['9','$LTSCALE'],['40','1'],['0','ENDSEC'],
    ['0','SECTION'],['2','TABLES'],
    ['0','TABLE'],['2','LTYPE'],['70','3'],
    ['0','LTYPE'],['2','CONTINUOUS'],['70','0'],['3','Solid line'],['72','65'],['73','0'],['40','0'],
    ['0','LTYPE'],['2','DASHED'],['70','0'],['3','Dashed __ __ __'],['72','65'],['73','2'],['40','2.3'],['49','1.4'],['49','-0.9'],
    ['0','LTYPE'],['2','CENTER'],['70','0'],['3','Center ____ _ ____'],['72','65'],['73','4'],['40','11.6'],['49','8'],['49','-1.2'],['49','1.2'],['49','-1.2'],
    ['0','ENDTAB'],
    ['0','TABLE'],['2','LAYER'],['70',String(layers.length)]];
  for(const name of layers)out.push(['0','LAYER'],['2',name],['70','0'],['62',String(DXF_LAYER_COLOR[name]||7)],['6',name==='GRID'?'CENTER':name==='HIDDEN'?'DASHED':'CONTINUOUS']);
  out.push(['0','ENDTAB'],['0','TABLE'],['2','STYLE'],['70','1'],['0','STYLE'],['2','STANDARD'],['70','0'],['40','0'],['41','0.85'],['50','0'],['71','0'],['42','2.5'],['3','txt'],['4',''],['0','ENDTAB'],['0','ENDSEC'],
    ['0','SECTION'],['2','ENTITIES'],...ents,['0','ENDSEC'],['0','EOF']);
  return out.map(p=>p.join('\r\n')).join('\r\n')+'\r\n';
}

/* ---------------- build the whole set ---------------- */
const DOC_DEFAULTS=()=>({project:'COLD ROLLED SHED - CONCEPT',client:'',site:'',job:'',prefix:'CR',designedBy:'',clientEmail:'',clientPhone:'',clientNotes:'',drawnBy:'',checkedBy:'',north:0,textSize:'2.0',
  revisions:`A | ${new Date().toISOString().slice(0,10)} | PRELIMINARY ISSUE`,maxPiece:11800,stock:'6000, 7200, 8000, 9000, 10000, 12000',kerf:3,
  windRegion:'A',
  companyName:'Richards Consulting Engineers',companyAddress:'',companyPhone:'',companyEmail:'',gstNo:'',quoteValidDays:30,marginPct:20,gstPct:15,depositPct:30,quoteTerms:DEFAULT_TERMS,
  typSheets:['TYPICAL','TYPICAL (2)','TYPICAL (3)','TYPICAL (4)','TYPICAL (5)'],typDetails:null,autoSize:true,desIL:'2',desTC:'TC2',desMt:1,desMlee:1,desDominant:'auto',desSg:0,desGroof:0.1,desQ:0.25,desBearing:300,desBase:'pinned',desFlyCol:2,desFlyRaf:2,desLapped:'single',desSwayLim:150,desVertLim:180});
function northArrow(deg){
  const B=new Blk('NORTH');B.lay='SYMBOL';const r=5,t=(+deg||0)*Math.PI/180,R=(x,y)=>[x*Math.cos(t)-y*Math.sin(t),x*Math.sin(t)+y*Math.cos(t)];
  B.circle(0,0,r,'na');B.poly([R(0,-r+.5),R(2.1,r-1.3),R(0,r-2.6),R(-2.1,r-1.3)],'arh');
  const p=R(0,-r-3.2);B.text(p[0],p[1]+1.3,'N',{sz:3.2,c:'b',fixed:true});B.lay=null;return B;
}
let warnings_pre=null;
/* structural design check (src/design.js) — cached, since the drawings re-render on every change */
const DESIGN_CACHE={key:'',val:null};
const DESIGN_KEYS=['windRegion'];
function runDesign(S,doc){
  if(typeof DESIGN==='undefined')return null;
  const dk={};for(const k of Object.keys(doc))if(k.startsWith('des')||DESIGN_KEYS.includes(k))dk[k]=doc[k];
  const key=JSON.stringify([stripPriv(S),dk]);if(key===DESIGN_CACHE.key)return DESIGN_CACHE.val;
  let val;try{val=DESIGN.design(S,doc,memberSections(S),0)}catch(e){console.error(e);val={error:e.message}}
  DESIGN_CACHE.key=key;DESIGN_CACHE.val=val;return val;
}
function generate(S,opt){
  const doc={...DOC_DEFAULTS(),...(opt.doc||{})};
  ANNO={'2.0':1,'2.5':1.25,'3.0':1.5}[String(doc.textSize)]||1;
  if(doc.snapshot&&doc.snapshot.url&&doc.snapshot.sig&&doc.snapshot.sig!==modelSig(S))warnings_pre='The 3D view image on sheet 2 was captured before the latest building changes — capture or upload a new one.';
  const M=buildModel(S);M.doc=doc;const warnings=modelChecks(M);if(warnings_pre){warnings.unshift(warnings_pre);warnings_pre=null}
  M.design={calc:runDesign(S,doc)};
  const grid=Math.min(Math.max(2,opt.grid||2),M.n);M.secZ=(M.zs[grid-2]+M.zs[grid-1])/2;
  const firstPaper=PAPER_KEYS.includes(opt.size)?opt.size:'A3',startPaper=PAPER_KEYS.indexOf(firstPaper);
  const paperCandidates=PAPER_KEYS.slice(startPaper);
  /* place a plan block so the building (gridline centre, b.ctr) sits on the sheet's centre line, as far as the block still fits */
  const centreOn=(b,W,xa,xb,ya,yb)=>{const w=b.x1-b.x0,h=b.y1-b.y0,cl=(v,a,c)=>Math.max(a,Math.min(c,v));
    if(!b.ctr)return{x:(W-w)/2,y:ya+(yb-ya-h)/2};
    return{x:cl(W/2-(b.ctr[0]-b.x0),xa,xb-w),y:cl((ya+yb)/2-(b.ctr[1]-b.y0),ya,yb-h)}};
  const makePlanLayout=(name,scaleId,build,scheduleBuild,scale,key,force=false)=>{
    SCALE=scale;
    const b=build(),note=b.notes[0],sb=scheduleBuild?scheduleBuild():null,schedule=sb?(sb.noScale?sb:scaleBlock(sb,.88)):null,na=northArrow(doc.north);
    const [W,H]=PAPER[key],topY=MARGIN+5,gap=GAP,lowerBottom=H-MARGIN-TB_H-7;
    const noteW=note.x1-note.x0,noteH=note.y1-note.y0,naW=na.x1-na.x0,naH=na.y1-na.y0;
    const scheduleW=schedule?schedule.x1-schedule.x0:0,scheduleH=schedule?schedule.y1-schedule.y0:0;
    const topH=Math.max(noteH,scheduleH,naH),lowerY=topY+topH+gap,availableH=lowerBottom-lowerY;
    const w=b.x1-b.x0,h=b.y1-b.y0,usableW=W-2*MARGIN-6;
    if(!force&&(noteW+scheduleW+naW+(schedule?2*gap:gap)>usableW||w>usableW||h>availableH))return compactPlan(name,scaleId,b,note,schedule,na,scale,key,W,H,topY,lowerBottom,usableW);
    const placed=[{b:note,x:MARGIN+3,y:topY}];
    if(schedule)placed.push({b:schedule,x:W-MARGIN-3-scheduleW,y:topY});
    placed.push({b:na,x:W-MARGIN-3-scheduleW-(schedule?gap:0)-naW-2,y:topY});
    placed.push({b,...centreOn(b,W,MARGIN+3,W-MARGIN-3,lowerY,lowerY+availableH)});
    return sheetRecord(name,key,scale,placed,W,H,scaleId);
  };
  /* when the notes strip above the plan costs the 1:50 scale, put the drawing in first and fit the
     notes, north arrow and key schedule into clear space around it (occupancy grid at 1 mm) */
  const compactPlan=(name,scaleId,b,note,schedule,na,scale,key,W,H,topY,lowerBottom,usableW)=>{
    const w=b.x1-b.x0,h=b.y1-b.y0;if(w>usableW||h>lowerBottom-topY)return null;
    const L=MARGIN+3,R=W-MARGIN-3,C=Math.ceil(W)+2,Rw=Math.ceil(H)+2;
    for(const by of [topY+(lowerBottom-topY-h)/2,topY,lowerBottom-h]){
      const bx=centreOn(b,W,L,R,by,by+h).x,grid=new Uint8Array(C*Rw);
      const mark=(x0,y0,x1,y1,pad=2)=>{for(let y=Math.max(0,Math.floor(y0-pad));y<=Math.min(Rw-1,Math.ceil(y1+pad));y++)for(let x=Math.max(0,Math.floor(x0-pad));x<=Math.min(C-1,Math.ceil(x1+pad));x++)grid[y*C+x]=1};
      const ox=bx-b.x0,oy=by-b.y0;
      const seg=(a,c)=>{const n=Math.ceil(Math.hypot(c[0]-a[0],c[1]-a[1]))+1;for(let i=0;i<=n;i++){const x=a[0]+(c[0]-a[0])*i/n+ox,y=a[1]+(c[1]-a[1])*i/n+oy;mark(x,y,x,y)}};
      for(const o of b.obs){if(o.P.length===2)seg(o.P[0],o.P[1]);else mark(o.x0+ox,o.y0+oy,o.x1+ox,o.y1+oy)}
      for(const c of b.commands)if(c.cls==='gl')seg(c.points[0],c.points[1]);
      const sum=()=>{const I=new Int32Array((C+1)*(Rw+1));for(let y=0;y<Rw;y++){let r=0;for(let x=0;x<C;x++){r+=grid[y*C+x];I[(y+1)*(C+1)+x+1]=I[y*(C+1)+x+1]+r}}return I};
      const spot=(bw,bh,fromRight)=>{const I=sum(),q=(x0,y0,x1,y1)=>I[y1*(C+1)+x1]-I[y0*(C+1)+x1]-I[y1*(C+1)+x0]+I[y0*(C+1)+x0];
        for(let y=Math.ceil(topY);y+bh<=lowerBottom;y++)for(let i=0;i+bw<=R-L;i++){const x=fromRight?Math.floor(R-bw-i):Math.ceil(L+i);if(!q(x,y,Math.ceil(x+bw),Math.ceil(y+bh)))return{x,y}}return null};
      const placed=[],put=(blk,fromRight)=>{const bw=blk.x1-blk.x0,bh=blk.y1-blk.y0,p=spot(bw,bh,fromRight);if(!p)return false;placed.push({b:blk,x:p.x,y:p.y});mark(p.x,p.y,p.x+bw,p.y+bh,1);return true};
      if(!put(na,true))continue;
      if(schedule&&!put(schedule,true))continue;
      let ok=false;
      for(const mw of [note.x1-note.x0,220,180,150,120,95]){const N=wrapNotes(note,mw);if(N.x1-N.x0>usableW)continue;if(put(N,false)){ok=true;break}}
      if(!ok)continue;
      placed.push({b,x:bx,y:by});
      return sheetRecord(name,key,scale,placed,W,H,scaleId);
    }
    return null;
  };
  const makeViewLayout=(name,scaleId,build,scale,key,force=false)=>{
    if(scale)SCALE=scale;
    const b=build();b.x0-=4;b.y0-=2;b.x1+=4;b.y1+=2;
    const [W,H]=PAPER[key],areaTop=MARGIN+6,areaBottom=H-MARGIN-TB_H-6;
    const w=b.x1-b.x0,h=b.y1-b.y0;
    if(!force&&(w>W-2*MARGIN||h>areaBottom-areaTop))return null;
    return sheetRecord(name,key,scale,[{b,x:(W-w)/2,y:areaTop+(areaBottom-areaTop-h)/2}],W,H,scaleId);
  };
  const scaleFor=(scaleId,builder,name)=>{
    const requested=opt.scales[scaleId]||'auto';
    const candidates=requested==='auto'?[[50,firstPaper],[100,firstPaper],...paperCandidates.slice(1).flatMap(key=>[[50,key],[100,key]])]:paperCandidates.map(key=>[requested==='1:50'?50:100,key]);
    for(const [scale,key] of candidates){const sheet=builder(scale,key);if(sheet)return sheet}
    const scale=requested==='1:50'?50:100;
    warnings.push(`${name} exceeds A0 at 1:${scale}; some drawing content may extend beyond the sheet.`);
    return builder(scale,'A0',true);
  };
  const drawings=[];
  const sheet3D=key=>{const [W,H]=PAPER[key],areaTop=MARGIN+6,areaBottom=H-MARGIN-TB_H-6,t=view3D(M,1),w=t.x1-t.x0,h=t.y1-t.y0;
    const fit=Math.min((W-2*MARGIN-30)/w,(areaBottom-areaTop-24)/h),b=view3D(M,fit);
    title(b,'3D VIEW','VIEWED FROM THE CORNER OF GRIDLINES 1 AND A  —  NOT TO SCALE');b.x0-=4;b.y0-=2;b.x1+=4;b.y1+=2;
    const bw=b.x1-b.x0,bh=b.y1-b.y0;return sheetRecord('3D VIEW',key,null,[{b,x:(W-bw)/2,y:areaTop+(areaBottom-areaTop-bh)/2}],W,H,'3d')};
  /* sheet 2: two pictures from the 3D model, the structure (cladding hidden) and the finished building, as on the timber pole set */
  const sheetSnap=(key,snap,snap2)=>{const [W,H]=PAPER[key],areaTop=MARGIN+6,areaBottom=H-MARGIN-TB_H-6,mh=areaBottom-areaTop-24;
    const shots=snap2?[[snap,'3D VIEW — STRUCTURE','FRAMING ONLY  —  NOT TO SCALE'],[snap2,'3D VIEW — FINISHED BUILDING','CLADDING, DOORS & WINDOWS  —  NOT TO SCALE']]
      :[[snap,'3D VIEW — STRUCTURE','FROM THE 3D MODEL  —  NOT TO SCALE']];
    const gap=14,n=shots.length,colW=(W-2*MARGIN-20-gap*(n-1))/n,blocks=[],images=[];
    shots.forEach(([s,ti,sub],i)=>{const k=Math.min(colW/s.w,mh/s.h),iw=s.w*k,ih=s.h*k,b=new Blk(ti);b.bb(0,0);b.bb(iw,ih);title(b,ti,sub);
      const x=MARGIN+10+i*(colW+gap)+(colW-iw)/2,y=areaTop+(areaBottom-areaTop-(b.y1-b.y0))/2;blocks.push({b,x,y});images.push({x,y,w:iw,h:ih,url:s.url})});
    return{...sheetRecord('3D VIEW',key,null,blocks,W,H,'3d'),images}};
  drawings.push(doc.snapshot&&doc.snapshot.url?sheetSnap(firstPaper,doc.snapshot,doc.snapshot2&&doc.snapshot2.url?doc.snapshot2:null):sheet3D(firstPaper));
  for(const [scaleId,name,build,scheduleBuild] of [
    ['foundation-plan','FOUNDATION PLAN',()=>foundationPlan(M),null],
    ['setout-plan','COLUMN SET-OUT PLAN',()=>setoutPlan(M),null],
    ['roof-framing-plan','ROOF FRAMING PLAN',()=>roofFramingPlan(M),()=>roofPlanSchedule(M)]
  ])drawings.push(scaleFor(scaleId,(scale,key,force)=>makePlanLayout(name,scaleId,build,scheduleBuild,scale,key,force),name));
  /* elevations: structural (framing) and, when the shed is clad, architectural (cladding and colours).
     All four of a set on one sheet when they fit (1:50, then 1:100 when the scale is on Auto), else two to a
     sheet (side walls, end walls), else one each — as on the timber pole set. Ground lines line up along a row. */
  const fitTogether=(bs,name,scale,scaleId)=>{
    const key=firstPaper,[W,H]=PAPER[key],areaTop=MARGIN+6,areaBottom=H-MARGIN-TB_H-6,AW=W-2*MARGIN,AH=areaBottom-areaTop,G=6;
    const w=i=>bs[i].x1-bs[i].x0,h=i=>bs[i].y1-bs[i].y0;
    const ways=bs.length===4?[[[0,2],[1,3]],[[0,1],[2,3]],[[0],[1],[2,3]],[[0,1,2,3]]]:[[[0,1]],[[0],[1]]];
    for(const rows of ways){
      const rw=rows.map(r=>r.reduce((t,i)=>t+w(i),0)+G*(r.length-1)),rh=rows.map(r=>Math.max(...r.map(h)));
      if(Math.max(...rw)>AW||rh.reduce((a,b)=>a+b,0)+G*(rows.length-1)>AH)continue;
      const gy=(AH-rh.reduce((a,b)=>a+b,0))/(rows.length+1),blocks=[];let y=areaTop+gy;
      rows.forEach((r,k)=>{const gx=(AW-r.reduce((t,i)=>t+w(i),0))/(r.length+1);let x=MARGIN+gx;
        for(const i of r){blocks.push({b:bs[i],x,y:y+rh[k]-h(i)});x+=w(i)+gx}y+=rh[k]+gy});
      return sheetRecord(name,key,scale,blocks,W,H,scaleId);
    }
    return null;
  };
  const elevSet=(arch,setName,scaleId)=>{
    const ids=['A','B','GL1','GLN'],req=opt.scales[scaleId]||'auto',scales=req==='1:50'?[50]:req==='1:100'?[100]:[50,100];
    const build=sc=>{SCALE=sc;return ids.map(id=>{const b=elevationBlock(M,id,{arch,compact:true});b.x0-=1;b.y0-=1;b.x1+=1;b.y1+=1;return b})};
    for(const sc of scales){const bs=build(sc),all=fitTogether(bs,setName,sc,scaleId);if(all)return[all]}
    for(const sc of scales){const bs=build(sc),a=fitTogether([bs[0],bs[1]],`${setName} — GL-A & GL-B`,sc,scaleId),b=fitTogether([bs[2],bs[3]],`${setName} — GL-1 & GL-${M.n}`,sc,scaleId);if(a&&b)return[a,b]}
    return ids.map(id=>{const nm=(arch?'ARCHITECTURAL ':'')+elevNames(M)[id];return scaleFor(scaleId,(scale,key,force)=>makeViewLayout(nm,scaleId,()=>elevationBlock(M,id,{arch}),scale,key,force),nm)});
  };
  drawings.push(...elevSet(false,'STRUCTURAL ELEVATIONS','elevations'));
  if(hasCladding(S))drawings.push(...elevSet(true,'ARCHITECTURAL ELEVATIONS','arch-elevations'));
  drawings.push(scaleFor('section',(scale,key,force)=>makeViewLayout('SECTION S1','section',()=>frameSection(M,grid,{showBeyond:opt.beyond}),scale,key,force),'SECTION S1'));
  /* cover sheet: project + register on the left, schedules on the right; overflow goes to continuation sheets */
  /* sheet order, as on the timber pole set: title page → 3D views → plans → elevations and section → schedules */
  const [W0,H0]=PAPER[firstPaper],usable=W0-2*MARGIN-6,top=MARGIN+6,areaH=H0-MARGIN-TB_H-6-top;
  const basis=designBasisSpec(M),specs=scheduleSpecs(M,doc),cur=(parseRevisions(doc.revisions).at(-1)||{rev:'-'}).rev;
  const basisOnTitle=!!titlePageLayout(M,doc,[],firstPaper,basis).basisFits;
  const tabs=basisOnTitle?specs:[basis,...specs],natW=Math.max(...tabs.map(s=>{const b=makeTable(s,s.rows,0,false);return b.x1-b.x0})),half=(usable-GAP)/2;
  const nCol=natW<=half?2:1,colW=nCol===2?half:usable;
  const cols=packTables(tabs,{w:colW,h:areaH},{w:colW,h:areaH}).filter(c=>c.length),sched=[];
  for(let i=0;i<cols.length;i+=nCol)sched.push(sheetRecord(sched.length?'SCHEDULES (CONTINUED)':'SCHEDULES',firstPaper,null,cols.slice(i,i+nCol).flatMap((col,ci)=>col.map(q=>({b:q.b,x:MARGIN+3+ci*(colW+GAP),y:top+q.y}))),W0,H0,'schedules'));
  const dwg=i=>`${(doc.prefix||'CR').trim()}-${String(i+1).padStart(2,'0')}`;
  /* connection details for this job (base, knee, apex / upper knee and the bracket plates) and the chosen typical details */
  const cs=connSheetKeys(S);warnings.push(...cs.missing);
  const details=[...(HAS_DETAILS?cs.keys.map(detailRecord):[]),...typicalSheets(doc)];
  const order=[{name:'TITLE PAGE',scale:null},...drawings,...details,...sched];
  const register=order.map((d,i)=>({dwg:dwg(i),name:d.name,scale:d.scale?`1:${d.scale}`:d.scaleId==='3d'?'NTS':'N/A',rev:cur}));
  const titleRec=titlePageLayout(M,doc,register,firstPaper,basisOnTitle?basis:null).rec;
  const sheets=[titleRec,...order.slice(1)];sheets.forEach((s,i)=>s.dwg=dwg(i));
  M.qcFail=!!(M.design&&M.design.calc&&M.design.calc.checks&&!M.design.calc.ok);
  const svgs=[],dxfs=[];
  sheets.forEach((sh,i)=>{
    M.scale=sh.scale;M.sizeKey=sh.sizeKey;
    svgs.push(sheetSVG(M,sh,i,sheets.length,sh.W,sh.H));
    dxfs.push(sh.scaleId==='3d'||sh.detail?null:sheetDXF(M,sh,i,sheets.length,sh.W,sh.H));
  });
  return{M,warnings,sheets,svgs,dxfs};
}

/* =====================================================================
   LIVE VIEWS — the working CAD views in the Design tab. The same blocks as the drawing
   sheets, at 1:50 paper mm, with every member tagged (data-m = index in M.mem, 'p#' pad,
   's#' strap) so the views can be clicked. Paper→model: plans z = px·SCALE, x = −py·SCALE;
   elevations u = px·SCALE, y = −py·SCALE (u per VIEWS[id].uf).
   ===================================================================== */
const LIVE_VIEWS=[['3d','3D'],['setout','Set-out'],['found','Foundations'],['roof','Roof framing'],['A','Elev. A'],['B','Elev. B'],['GL1','Elev. GL-1'],['GLN','Elev. GL-n'],['section','Section']];
function liveView(S,view,opt={}){
  const doc={...DOC_DEFAULTS(),...(opt.doc||{})};ANNO={'2.0':1,'2.5':1.25,'3.0':1.5}[String(doc.textSize)]||1;
  const M=buildModel(S);M.doc=doc;
  const grid=Math.min(Math.max(2,opt.grid||2),M.n);M.secZ=(M.zs[grid-2]+M.zs[grid-1])/2;
  SCALE=50;
  const B=view==='found'?foundationPlan(M):view==='setout'?setoutPlan(M):view==='roof'?roofFramingPlan(M):view==='section'?frameSection(M,grid,{showBeyond:opt.beyond}):elevationBlock(M,view,{arch:!!opt.arch});
  const pad=10,x0=B.x0-pad,y0=B.y0-pad,w=B.x1-B.x0+2*pad,h=B.y1-B.y0+2*pad;
  return{M,B,grid,box:{x0,y0,w,h},svg:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${f3(x0)} ${f3(y0)} ${f3(w)} ${f3(h)}"><style>${SVG_CSS}</style><g class="lv-body">${B.o.join('')}</g><g class="lv-over"></g></svg>`};
}
