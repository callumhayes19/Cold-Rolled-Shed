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
const FACTORY={colTops:null,postIndex:1,roofCladding:"none",wallCladding:"none",bargeFlashing:true,gutters:true,overhang:0,roofColor:"#cfd5d8",wallColor:"#e4e6e4",trimColor:"#3a4146",wallBayMode:{},edgeBeam:{enabled:true,width:300,depth:300},leanto:{enabled:false,side:"right",width:4,pitch:5,col:4,raf:4,pur:2,open:true,startBay:0,endBay:-1},flyBraces:true,flyCol:2,flyRaf:2,system:"cold",type:"gable",W:10,H:4,pitch:11,bays:[5,5,5,5],gsp:1.0,psp:1.0,col:11,raf:11,gir:3,pur:7,endposts:true,gableflush:false,brace:true,braceBays:{},doors:[],windows:[],rollers:[],foundation:{show:true,showSlab:true,slab:100,offset:0,pad:1000,depth:1000,shape:"square"},grids:true,dims:true,galv:true,frames:[],focusFrame:null,eaves:true,eaveIndex:1,connections:true,overallLock:false,overallTargetW:null,overallTargetL:null};
const LIVE_KEY='cold-rolled-shed-live-v1';
const clone=o=>JSON.parse(JSON.stringify(o));
const OPEN_DEF={door:{enabled:true,wall:'left',bay:0,height:2040,width:820,offset:0},window:{enabled:true,wall:'left',bay:0,height:1200,width:1200,sill:900,offset:0},roller:{enabled:true,wall:'front',bay:0,height:3000,width:3000,offset:0}};
const WALL_TAG={left:'B',right:'A',front:'GL1',rear:'GLN'};
/* Overall footprint (same rule as the generator): width uses the column depth, length the column flange width */
/* end frames may be a back-to-back pair: the end girts, footprint and slab sit off the real outside column face */
const endHalfM=(S,i,c)=>{const ss=memberSections(S),p=ss.col[Math.min(S.postIndex??1,ss.col.length-1)],h=(S.system!=='hot'&&(S.frames||[])[i]==='double'&&c[4]==='mc')?c[1]+(c[5]||0)/2:c[1]/2;return S.endposts&&S.W>6?Math.max(h,p[1]/2):h};   // end-wall mullions wider than the column flange push the end girts out too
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
  S.eaveIndex=Math.max(0,Math.min(EAVE_LIST.length-1,Math.round(+S.eaveIndex||0)));
  const n=S.bays.length+1;
  S.frames=Array.from({length:n},(_,i)=>S.frames[i]==='double'||S.frames[i]==='single'?S.frames[i]:(i>0&&i<n-1?'double':'single'));
  for(const [k,kind] of [['doors','door'],['windows','window'],['rollers','roller']])
    S[k]=(S[k]||[]).filter(o=>o&&typeof o==='object').map(o=>{const r={...OPEN_DEF[kind],...o};for(const q of ['height','width','offset','sill'])if(q in r)r[q]=Number(r[q])||0;r.bay=Math.max(0,Math.min(S.bays.length-1,Math.floor(+r.bay||0)));if(!WALL_TAG[r.wall])r.wall=OPEN_DEF[kind].wall;r.enabled=r.enabled!==false;return r});
  if(!S.braceBays||typeof S.braceBays!=='object'||Array.isArray(S.braceBays))S.braceBays={};
  if(!S.wallBayMode||typeof S.wallBayMode!=='object'||Array.isArray(S.wallBayMode))S.wallBayMode={};
  S.overhang=Math.max(0,Math.min(1500,Math.round(+S.overhang||0)));
  S.edgeBeam={...FACTORY.edgeBeam,...(raw.edgeBeam&&typeof raw.edgeBeam==='object'?raw.edgeBeam:{})};
  S.edgeBeam.width=Math.max(150,Math.min(800,Math.round(+S.edgeBeam.width||300)));
  S.edgeBeam.depth=Math.max(150,Math.min(1000,Math.round(+S.edgeBeam.depth||300)));
  S.leanto={...FACTORY.leanto,...(raw.leanto&&typeof raw.leanto==='object'?raw.leanto:{})};
  S.leanto.width=Math.max(1.5,Math.min(10,+S.leanto.width||4));
  S.leanto.pitch=Math.max(3,Math.min(25,+S.leanto.pitch||5));
  S.leanto.side=S.leanto.side==='left'?'left':'right';
  S.leanto.startBay=Math.max(0,Math.min(S.bays.length-1,Math.floor(+S.leanto.startBay||0)));
  S.leanto.endBay=S.leanto.endBay<0||S.leanto.endBay>=S.bays.length?S.bays.length-1:Math.max(S.leanto.startBay,Math.floor(+S.leanto.endBay));
  S.flyCol=Math.max(1,Math.round(+(STATE?.doc?.desFlyCol??S.flyCol)||2));
  S.flyRaf=Math.max(1,Math.round(+(STATE?.doc?.desFlyRaf??S.flyRaf)||2));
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
  if(o.double&&c.prof==='mc')return[1,-1].map(s=>base.map(([u,v])=>[s*(u+c.t/2),v]));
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
  const add=m=>{if(m.t==='ext'){const P=m.polys.flat();m.x0=Math.min(...P.map(p=>p[0]));m.x1=Math.max(...P.map(p=>p[0]));m.y0=Math.min(...P.map(p=>p[1]));m.y1=Math.max(...P.map(p=>p[1]))}mem.push(m);return m};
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
  const ovh=Math.max(0,+S.overhang||0),rafOut=i=>(S.system==='cold'&&S.frames[i]==='double'&&raf.prof==='mc')?raf.w+raf.t/2:raf.w/2,zE0=-rafOut(0)-ovh,zE1=L+rafOut(n-1)+ovh;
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

  /* end-wall girts: below the eave to the outside column flange; above it to the outer rafter flange edge */
  for(const y of [...girtLevels,...gableExtra,...highExtra]){
    [0,L].forEach((z,j)=>{
      const side=j?'rear':'front',eh=j?ehN:eh0,eo=flush?eh-gir.d/2:eh+gir.d/2,zz=z+(j?1:-1)*eo;
      // flush girts sit in the rafter plane: keep their top edge clear of the rafter underside; outside girts reach the rafter flange edge
      const gH=flush?gir.w/2+5:gir.d/2,reachR=flush?0:raf.w/2;
      let left=-col.d/2,right=W+col.d/2;
      if(gable&&y>H-clearance-gH){if(t<=1e-8)return;const rise=y+clearance+gH-H;left=Math.max(0,rise/t-reachR);right=Math.min(W,W-rise/t+reachR)}
      if(!gable){const rise=y+clearance+gH-H;if(rise>0&&t>1e-8)left=Math.max(-col.d/2,rise/t-reachR);if(y>hAt(W)-clearance-gH+1e-3)return}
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
  // Lean-To / Awning framing in 2D/3D unified model (C3, R3, P2, F2)
  const ltPads=[];let leantoGeo=null;
  if(S.leanto&&S.leanto.enabled){
    const lt=S.leanto,sg=lt.side==='left'?-1:1,ltW=lt.width*1000,b0=lt.startBay,b1=lt.endBay;
    const ltCol=secMM(ss.col[Math.min(ss.col.length-1,Math.max(0,+lt.col||4))]);
    const ltRaf=secMM(ss.raf[Math.min(ss.raf.length-1,Math.max(0,+lt.raf||4))]);
    const ltPur=secMM(ss.pur[Math.min(ss.pur.length-1,Math.max(0,+lt.pur||2))]);
    const xAtt=lt.side==='left'?0:W,xOut=xAtt+sg*ltW,ltRad=lt.pitch*Math.PI/180,ltT=Math.tan(ltRad);
    const yAtt=Math.min(hAt(xAtt)-150,H-50),yOut=Math.max(2100,yAtt-ltW*ltT);
    const z0=zs[b0],z1=zs[b1+1];
    for(let i=b0;i<=b1+1;i++){
      const z=zs[i];
      vertical('col','C3',ltCol,[xOut,0,z],[xOut,yOut,z],[sg,0,0],{},{frame:i,gx:lt.side==='left'?'LT-B':'LT-A',gz:i+1,x:xOut,z,top:yOut,leanto:true});
      const rA=[xAtt+sg*col.d/2,yAtt],rB=[xOut-sg*ltCol.d/2,yOut],rL=Math.hypot(rB[0]-rA[0],rB[1]-rA[1]);
      const rux=(rB[0]-rA[0])/rL,ruy=(rB[1]-rA[1])/rL,rnx=-ruy*sg,rny=rux*sg;
      const top=f=>[rA[0]+(rB[0]-rA[0])*f,rA[1]+(rB[1]-rA[1])*f];
      const bot=f=>[top(f)[0]-rnx*ltRaf.d,top(f)[1]-rny*ltRaf.d];
      add({t:'ext',k:'raf',tag:'R3',sec:ltRaf,double:false,frame:i,leanto:true,polys:[[top(0),top(1),bot(1),bot(0)]],z0:z-ltRaf.w/2,z1:z+ltRaf.w/2,len:rL});
      if(S.foundation.show)ltPads.push({x:xOut,z,frame:i,pad:600,depth:600,shape:'square',tag:'F2'});
    }
    const rLen=Math.hypot(ltW,yAtt-yOut),nP=Math.max(2,Math.ceil(rLen/(S.psp*1000)));
    for(let j=0;j<=nP;j++){
      const f=j/nP,px=xAtt+sg*ltW*f,py=yAtt-(yAtt-yOut)*f+ltPur.d/2;
      alongZ('pur','P2',ltPur,[px,py,z0-50],[px,py,z1+50],[Math.sin(ltRad)*sg,Math.cos(ltRad),0],{},{leanto:true,cx:px});
    }
    leantoGeo={side:lt.side,sg,xAtt,xOut,yAtt,yOut,z0,z1,ltW,pitch:lt.pitch,ltCol,ltRaf,ltPur,b0,b1};
    E.xlo=Math.min(E.xlo,xOut-ltCol.d/2-50);E.xhi=Math.max(E.xhi,xOut+ltCol.d/2+50);
  }
  const modelOut={colTop,roofY,S,W,L,H,hAt,t,cosP,zs,n,nb,grids,mem,openings,straps,pads,ltPads,leantoGeo,col,raf,gir,pur,eav,post,jamb,gable,ext,E,purlinX,girtLevels,tp,warnings,opStatus,frameHalf,
    slab:S.foundation.showSlab,cols,ovh,purMinClearMm:Math.round(Math.min(...['B','A'].map((gx,idx)=>{const xc=idx?W:0,sg=idx?1:-1,xo=xc+sg*col.d/2,xi=xc-sg*col.d/2;let mn=Infinity;for(let k=0;k<=12;k++){const xx=xo+(xi-xo)*k/12;for(const P of purRects)mn=Math.min(mn,lowerAt(P,xx)-colTop[gx])}return mn})))};
  modelOut.clashes=detectClashes(modelOut);
  return modelOut;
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
const OUTLINE_OBS=new Set(['op','opw','hid','th','tbl','frame','clad','cladr']);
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
  constructor(name){this.name=name;this.o=[];this.commands=[];this.notes=[];this.obs=[];this.soft=[];this.pend=[];this.lay=null;this.x0=1e9;this.y0=1e9;this.x1=-1e9;this.y1=-1e9}
  bb(x,y){if(x<this.x0)this.x0=x;if(x>this.x1)this.x1=x;if(y<this.y0)this.y0=y;if(y>this.y1)this.y1=y}
  ob(P,kind,info){this.obs.push({P,kind,info,...bbOf(P)})}
  obPoly(P,c){if(NO_OBS.has(c))return;if(OUTLINE_OBS.has(c)){for(let i=0;i<P.length;i++)this.ob([P[i],P[(i+1)%P.length]],'l')}else this.ob(P,'s')}
  line(x1,y1,x2,y2,c='d'){this.bb(x1,y1);this.bb(x2,y2);this.commands.push({type:'line',points:[[x1,y1],[x2,y2]],cls:c,lay:this.lay});this.o.push(`<line class="${c}" x1="${f3(x1)}" y1="${f3(y1)}" x2="${f3(x2)}" y2="${f3(y2)}"/>`);if(!NO_OBS.has(c))this.ob([[x1,y1],[x2,y2]],'l')}
  poly(pts,c='m',fill){pts.forEach(p=>this.bb(p[0],p[1]));this.commands.push({type:'poly',points:pts.map(p=>[...p]),cls:c,lay:this.lay,fill});this.o.push(`<polygon class="${c}"${fill?` style="fill:${fill}"`:''} points="${pts.map(p=>f3(p[0])+','+f3(p[1])).join(' ')}"/>`);if(c!=='m3'&&c!=='g3')this.obPoly(pts.map(p=>[...p]),c)}
  rect(x0,y0,x1,y1,c='m'){this.poly([[x0,y0],[x1,y0],[x1,y1],[x0,y1]],c)}
  circle(cx,cy,r,c='m'){this.bb(cx-r,cy-r);this.bb(cx+r,cy+r);this.commands.push({type:'circle',x:cx,y:cy,r,cls:c,lay:this.lay});this.o.push(`<circle class="${c}" cx="${f3(cx)}" cy="${f3(cy)}" r="${f3(r)}"/>`);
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
  const cx=(B.x0+B.x1)/2,y=B.y1+8;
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
   standard details (src/data/connections.js): angle cleat inside the C against the web, L long, D horizontal leg,
   H = 75 upright leg, 2 epoxy anchors at s centres, 2 bolts to the column web at cb centres, 35 above the slab.
   One cleat inside each C of a back-to-back pair. */
const DB_CLEATS=Object.fromEntries((typeof CONNECTIONS!=='undefined'?CONNECTIONS.base:[]).map(b=>[b.depth,{id:b.mark,L:b.L,s:b.anchorCrs,cb:b.boltCrs,D:b.depth<=250?110:135,bolt:b.bolt,t:b.t}]));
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
    const zw=(Math.min(...hits)+Math.max(...hits))/2,webLo=zw-za<zb-zw,web=webLo?za:zb,sg=webLo?1:-1,zi=web+sg*t,xc=m.x;
    const zf=zi+sg*C.D,zv=zi+sg*CLEAT_T;
    out.push({C,sg,zi,poly:[[xc-C.L/2,zi],[xc+C.L/2,zi],[xc+C.L/2,zf],[xc-C.L/2,zf]],leg:[[xc-C.L/2,zv],[xc+C.L/2,zv]],
      anchors:[-1,1].map(k=>[xc+k*C.s/2,zi+sg*(CLEAT_T+(C.D-CLEAT_T)/2)])});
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
  const g=B.gridGeo;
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
  for(const p of M.pads){B.lay='F1-FOOTINGS';
    if(p.shape==='round')B.circle(PZ(p.z),PX(p.x),p.pad/2/SCALE,'ftg');else B.rect(PZ(p.z-p.pad/2),PX(p.x+p.pad/2),PZ(p.z+p.pad/2),PX(p.x-p.pad/2),'ftg')}
  const DBC=cleatFor(M);
  B.lay='BASE-CLEATS';
  for(const m of M.cols)for(const c of columnCleats(M,m)){B.poly(planPoly(c.poly),'clt');B.line(...planPoly(c.leg).flat(),'d');
    const r=(c.C.bolt==='M16'?8:6)/SCALE;for(const a of c.anchors){const q=planPoly([a])[0];B.circle(q[0],q[1],Math.max(r,.18),'blt');B.line(q[0]-r*1.6,q[1],q[0]+r*1.6,q[1],'d');B.line(q[0],q[1]-r*1.6,q[0],q[1]+r*1.6,'d')}}
  B.lay='C-COLUMNS';for(const m of M.cols)for(const P of m.plan)B.poly(planPoly(P),'cutp');
  B.lay=null;planDims(B,M,E);flushDims(B);
  for(const p of M.pads)tag(B,ring(PZ(p.z),PX(p.x),(p.shape==='round'?p.pad/2:p.pad*.71)/SCALE+.6,'F1',2,ringOrder(M,p.x,p.z)),'F1',2);
  if(M.slab){const sc=[];for(const f of [.5,.3,.7])for(const s of [1,-1])sc.push(at(PZ(M.L*f),PX(M.W/2)+s*(th(2.2)),0,2.2));placeText(B,sc,`SLAB ${F.slab} THICK`,2.2,{c:'b',lay:'TEXT'})}
  planGrids(B,M);
  title(B,'FOUNDATION PLAN');
  const fd=F.shape==='round'?`Ø${F.pad}`:`${F.pad} x ${F.pad}`,notes=['FOUNDATION NOTES'];
  if(M.pads.length)notes.push(`F1 = ${fd} CONCRETE PAD FOOTING, ${F.depth} DEEP BELOW SLAB TOP (DATUM ±0), CENTRED ON EACH PORTAL COLUMN (NOT MULLIONS OR JAMBS).`);
  else notes.push('PAD FOOTINGS ARE TURNED OFF IN THE MODEL — FOOTINGS TO ENGINEER\'S DETAIL.');
  if(M.slab)notes.push(`CONCRETE SLAB ${F.slab} THICK. SLAB EDGES ON THE OUTSIDE GIRT FACES: ${rnd(M.ext.xhi-M.ext.xlo)} x ${rnd(M.ext.zhi-M.ext.zlo)} (DASHED).`);
  if(DBC)notes.push(`${DBC.id} BASE CLEAT INSIDE EACH COLUMN C AGAINST THE WEB (ONE PER C — TWO AT C2 PAIRS): ${DBC.L} LONG x ${DBC.D} x ${CLEAT_H} HIGH, 2-${DBC.bolt} EPOXY ANCHORS AT ${DBC.s} CRS INTO SLAB, 2-${DBC.bolt} BOLTS TO COLUMN WEB AT ${DBC.cb} CRS, ${CLEAT_BOLT_Y} ABOVE SLAB. TO MANUFACTURER\'S DB DETAIL.`);
  else if(M.S.system==='cold')notes.push(`NO STANDARD SED BASEPLATE BRACKET FOR ${M.col.name} — BASE CONNECTION TO ENGINEER\'S DETAIL.`);
  notes.push('FOOTING SIZES, SLAB REINFORCEMENT, EDGE BEAMS AND HOLD-DOWNS TO ENGINEER\'S DESIGN — ISSUED SEPARATELY.','SET OUT TO GRIDLINE INTERSECTIONS (COLUMN CENTRELINES). ALL DIMENSIONS IN mm.');
  noteBlock(B,0,0,notes.map((t,i)=>i?`${i}. ${t}`:t),{head:true});
  return B;
}
/* ---------------------------------------------------------------- TYPICAL BASE CLEAT DETAIL (1:10, on the foundation sheet)
   Plan: true column profile cut above the cleat, cleat inside the C against the web, anchors.
   Elevation: seen from the open side of the C — cleat, column bolts, anchors into the slab. */
function cleatDetail(M){
  const C=cleatFor(M);if(!C)return null;
  const B=new Blk('BASE CLEAT DETAIL'),K=10,c=M.col,ring=ringsOf(c)[0],t=c.t,w=c.w,d=c.d,lip=c.lip;
  const sc=v=>v/K,r=(C.bolt==='M16'?8:6);
  /* ---- plan (x along the column depth, y down the page = flange width; web on top) ---- */
  const px=v=>sc(v),py=u=>sc(u+w/2);           // web outer face at y=0
  B.lay='BASE-CLEATS';
  const zi=t,zf=t+C.D;
  B.rect(px(-C.L/2),py(-w/2+zi),px(C.L/2),py(-w/2+zf),'clt');B.line(px(-C.L/2),py(-w/2+zi+CLEAT_T),px(C.L/2),py(-w/2+zi+CLEAT_T),'d');
  const ay=-w/2+zi+CLEAT_T+(C.D-CLEAT_T)/2;
  for(const k of [-1,1]){const x=px(k*C.s/2),y=py(ay);B.circle(x,y,sc(r),'blt');B.line(x-sc(r)*1.7,y,x+sc(r)*1.7,y,'d');B.line(x,y-sc(r)*1.7,x,y+sc(r)*1.7,'d')}
  for(const k of [-1,1]){const x=px(k*C.cb/2);B.rect(x-sc(r),py(-w/2-12),x+sc(r),py(-w/2+zi+CLEAT_T+10),'blt')}   // column bolts through web + cleat leg
  B.lay='C-COLUMNS';B.poly(ring.map(([u,v])=>[px(v),py(u)]),'cutp');
  B.lay=null;
  const top=py(-w/2)-1,bot=py(w/2);
  dimH(B,px(-C.L/2),px(C.L/2),py(-w/2+zf),bot+5,String(C.L));
  dimH(B,px(-C.s/2),px(C.s/2),py(ay),bot+10,`${C.s} ANCHORS`);
  dimH(B,px(-C.cb/2),px(C.cb/2),top,top-5,`${C.cb} BOLTS`);
  dimV(B,py(-w/2+zi),py(-w/2+zf),px(C.L/2),px(d/2)+5,String(C.D));
  dimV(B,py(-w/2),py(w/2),px(d/2),px(d/2)+12,String(Math.round(w)));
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
  B.lay='TEXT';B.text(ex(0),bot+19,'ELEVATION (OPEN SIDE OF C)',{sz:2.6,c:'b'});
  const nx=ox+sc(d/2)+20,ny=Y(H);
  [`${C.id} BASE CLEAT, ${C.L} x ${C.D} x ${CLEAT_H}`,`2-${C.bolt} BOLTS TO COLUMN WEB AT ${C.cb} CRS`,`2-${C.bolt} EPOXY ANCHORS AT ${C.s} CRS`,`COLUMN ${M.col.name}${M.cols.some(m=>m.double)?' (C2: ONE CLEAT IN EACH C)':''}`,'TO MANUFACTURER\'S DB DETAIL']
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
  B.lay='G1-GIRTS';for(const m of shown){B.rect(PZ(m.z0),PX(m.x1),PZ(m.z1),PX(m.x0),m.y0<PLAN_CUT?'m':'mh');if(m.y1<=PLAN_CUT)prismLines(B,m,p=>[PZ(p[2]),PX(p[0])],[0,-1,0])}
  B.lay='M-POSTS-JAMBS';for(const m of cutPosts)for(const P of m.plan)B.poly(planPoly(P),'cutp');
  B.lay='C-COLUMNS';
  for(const m of M.cols){for(const P of m.plan)B.poly(planPoly(P),'cutp');const cx=PZ(m.z),cy=PX(m.x);B.line(cx-2.4,cy,cx+2.4,cy,'cl');B.line(cx,cy-2.4,cx,cy+2.4,'cl')}
  B.lay=null;planDims(B,M,E);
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
  // Architectural section callout arrows S1 (cross section) & S2 (longitudinal section)
  B.lay='SYMBOL';
  const zS1=PZ(M.secZ||M.zs[0]+(M.zs[1]-M.zs[0])/2),yTopS=PX(E.xhi)-5,yBotS=PX(E.xlo)+5;
  B.line(zS1,yTopS,zS1,yBotS,'dg');
  for(const [yy,dir] of [[yTopS,-1],[yBotS,1]]){B.line(zS1,yy,zS1+4,yy,'ln');B.poly([[zS1+4,yy],[zS1+2.2,yy-1],[zS1+2.2,yy+1]],'arh');B.circle(zS1-2.5,yy,2.4,'bub');B.text(zS1-2.5,yy+.85,'S1',{sz:2.1,c:'b',fixed:true})}
  const yS2=PX(M.W/2),xLS=PZ(E.zlo)-5,xRS=PZ(E.zhi)+5;
  B.line(xLS,yS2,xRS,yS2,'dg');
  for(const xx of [xLS,xRS]){B.line(xx,yS2,xx,yS2-4,'ln');B.poly([[xx,yS2-4],[xx-1,yS2-2.2],[xx+1,yS2-2.2]],'arh');B.circle(xx,yS2+2.6,2.4,'bub');B.text(xx,yS2+3.45,'S2',{sz:2.1,c:'b',fixed:true})}
  B.lay=null;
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
  const draw=m=>{B.rect(PZ(m.z0),PX(m.x1),PZ(m.z1),PX(m.x0),'m');prismLines(B,m,planProj,[0,-1,0])};
  B.lay='R-RAFTERS';M.mem.filter(m=>m.k==='raf').forEach(draw);
  B.lay='EP1-EAVES';M.mem.filter(m=>m.k==='eave').forEach(draw);
  B.lay='P1-PURLINS';M.mem.filter(m=>m.k==='pur').forEach(draw);
  B.lay='RB1-BRACING';
  for(const s of M.straps.filter(q=>q.roof))band(B,[PZ(s.a[1]),PX(s.a[0])],[PZ(s.b[1]),PX(s.b[0])],.5,'strap');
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
      if(base)holes.push({end:'base',at:35,off:-base.boltCrs/2,dia:base.dia,face:'web'},{end:'base',at:35,off:base.boltCrs/2,dia:base.dia,face:'web'});
      if(knee){const rf=M.mem.find(r=>r.k==='raf'&&r.frame===m.frame&&(M.gable?r.seg===(side==='B'?0:1):true));
        const cy=rf?(side==='B'?rf.polys[0][0][1]:rf.polys[0][1][1]):m.len,plateTop=cy+knee.plateTopAboveRafterTop,drop=Math.round(m.len-plateTop);
        if(Math.abs(drop)>5){const msg=`${side==='A'&&!M.gable?'High-side':M.gable?'Portal':'Low-side'} column tops are ${Math.abs(drop)} mm ${drop>0?'above':'below'} the ${knee.mark} bracket top (flush in the standard detail) — the column length and the holes from the top need checking against the detail.`;if(!notes.includes(msg))notes.push(msg)}
        for(const h of knee.col){const at=drop+h.at;holes.push({end:'top',at,off:h.off,dia:h.dia,face:'web'});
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
      ends.forEach((e,ei)=>{const c=e==='knee'?kL:e==='kneeUp'?kU:ap,end=(e==='apex'?'apex end':gable?'eave end':ei===0?'low end':'high end');if(c)for(const h of c.raf)holes.push({end,at:h.at,off:h.off,dia:h.dia,face:'web'})});
      if(m.len>maxL)notes.push(`GL-${m.frame+1} rafter is ${Math.round(m.len)} mm — longer than ${maxL} mm, so it needs a splice (add a splice connection to the library).`);
      for(let k=0;k<q;k++)piece({tag:m.tag,role:'raf',desc:m.double?'Portal rafter (one C of a back-to-back pair)':'Portal rafter',sec:m.sec,len:m.len,holes,where:`GL-${m.frame+1}${gable?(m.seg===0?' B side':' A side'):''}`});
      if(gable&&m.seg===0){if(ap){bump('Brackets',`${ap.mark} — 3 mm apex bracket plate, ${ap.pitch}°`,q);bump('Bolts',`${ap.bolt} 8.8/S bolt, nut and washers`,ap.bolts)}else bump('Pending connections',`Apex connection, ${m.sec.name}, ${pitch}° roof (joints)`,1)}
    }else if(m.k==='pur'||m.k==='girt'||m.k==='eave'){
      const role=m.k==='pur'?'pur':m.k==='girt'?'girt':'eave',desc=m.k==='pur'?'Roof purlin':m.k==='girt'?(m.t==='box'?'End-wall girt':'Side-wall girt'):'Eaves purlin';
      if(m.t==='box'){const n=Math.ceil(m.len/maxL-1e-9);for(let k=0;k<n;k++)piece({tag:m.tag,role,desc,sec:m.sec,len:m.len/n,where:loc(m)})}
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
    const per=lapped?h.fixL:h.fixS,[n,g]=per.split('/'),conns=ps.length*2;
    bump('Screws',`${g.replace('g',' g')} self-drilling screw, ${role==='pur'?'purlin':'girt'} to portal (${per} per connection)`,conns*(+n));}
  /* group into part marks */
  const key=p=>[p.sec.name,p.len,p.desc,JSON.stringify(p.holes.map(h=>[h.end,h.at,h.off,h.dia,h.face]).sort())].join('|');
  const groups={};for(const p of pieces)(groups[key(p)]??={...p,qty:0,where:new Set()}).qty++,groups[key(p)].where.add(p.where);
  const order=['col','raf','eave','pur','girt','mullion','post','jamb','head','brace'];
  const list=Object.values(groups).sort((a,b)=>(order.indexOf(a.role)+1||99)-(order.indexOf(b.role)+1||99)||a.tag.localeCompare(b.tag)||b.len-a.len);
  const seq={};for(const g of list){seq[g.tag]=(seq[g.tag]||0)+1;g.mark=`${g.tag}-${seq[g.tag]}`;g.grade=gradeOf(g.sec);g.coat=coatOf(g.sec);g.kgEach=(g.sec.kg||0)*g.len/1000;g.kgTotal=g.kgEach*g.qty;g.holeText=holeTxt(g.holes);g.where=[...g.where].filter(Boolean).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true})).join(', ')}
  const bySec={};for(const g of list){const s=(bySec[g.sec.name]??={sec:g.sec.name,grade:g.grade,coat:g.coat,pieces:0,m:0,kg:0,longest:0});s.pieces+=g.qty;s.m+=g.len*g.qty/1000;s.kg+=g.kgTotal;s.longest=Math.max(s.longest,g.len)}
  const hardware=Object.values(hw).sort((a,b)=>a.group.localeCompare(b.group)||a.spec.localeCompare(b.spec));
  const brKg=hardware.filter(h=>h.group==='Brackets').reduce((t,h)=>{const c=[...CONN.base,...CONN.haunch,...CONN.apex].find(c=>h.spec.startsWith(c.mark+' '));return t+(c?c.kg*h.qty:0)},0);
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
  const notes=['ALL DIMENSIONS IN mm. DO NOT SCALE FROM THE DRAWINGS. LEVELS ARE ABOVE SLAB TOP (DATUM ±0).',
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
const WALL_CLAD={corrugate:{name:'CORRUGATED',dir:'v',pitch:76},trapezoidal:{name:'TRAPEZOIDAL',dir:'v',pitch:190},boardbatten:{name:'BOARD AND BATTEN',dir:'v',pitch:200},weatherboard:{name:'WEATHERBOARD',dir:'h',pitch:150}};
const ROOF_CLAD={corrugate:{name:'CORRUGATED',pitch:76},trapezoidal:{name:'TRAPEZOIDAL',pitch:190}};
const ROOF_SHEET=18,ROOF_PROJ=50,WALL_SHEET=18;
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
    for(const [a,b] of segs)dir==='v'?B.line(c,a,c,b,'rib'):B.line(a,c,b,c,'rib');
  }
}
function drawCladding(B,M,V,ops,isSec){
  const S=M.S,wc=WALL_CLAD[S.wallCladding],rc=ROOF_CLAD[S.roofCladding],X=M.ext,prev=B.lay;B.lay='CLADDING';
  const P=(x,z,y)=>[X_(V.uf(x,z)),Y_(y)],xl=X.xlo-ROOF_PROJ,xh=X.xhi+ROOF_PROJ;
  const holes=ops.map(op=>({x0:X_(op.u0),x1:X_(op.u1),y0:Y_(op.y1),y1:Y_(op.y0)}));
  const roofBand=()=>{const xs=M.gable?[xl,M.W/2,xh]:[xl,xh];
    B.poly([...xs.map(x=>P(x,0,M.roofY(x)+ROOF_SHEET)),...xs.slice().reverse().map(x=>P(x,0,M.roofY(x)))],'cladr')};
  if(V.axis==='x'&&!isSec){
    if(wc){const xw=V.id==='A'?X.xhi:X.xlo,top=M.roofY(xw),wKey=V.id==='A'?'right':'left';
      for(let bi=0;bi<M.nb;bi++){
        const mode=(S.wallBayMode&&S.wallBayMode[wKey+'-'+bi])||'full';if(mode==='open')continue;
        const za=bi===0?X.zlo-WALL_SHEET:M.zs[bi],zb=bi===M.nb-1?X.zhi+WALL_SHEET:M.zs[bi+1];
        const a=V.uf(0,za),b=V.uf(0,zb),topY=mode==='half'?M.H*.5:top;
        const Q=[[X_(Math.min(a,b)),Y_(0)],[X_(Math.max(a,b)),Y_(0)],[X_(Math.max(a,b)),Y_(topY)],[X_(Math.min(a,b)),Y_(topY)]];
        B.poly(Q,'clad');hatchConvex(B,Q,wc.dir,wc.pitch/SCALE,holes);
      }}
    const z0=V.uf(0,X.zlo-ROOF_PROJ-(M.ovh||0)),z1=V.uf(0,X.zhi+ROOF_PROJ+(M.ovh||0)),u0=Math.min(z0,z1),u1=Math.max(z0,z1);
    // roof face seen from this side (gable always; single slope only from the low side, GL-B)
    if(rc&&(M.gable||V.id==='B')){const edge=V.id==='A'?xh:xl,yb=M.roofY(edge),yt=(M.gable?M.roofY(M.W/2):M.roofY(xh))+ROOF_SHEET;
      const Q=[[X_(u0),Y_(yb)],[X_(u1),Y_(yb)],[X_(u1),Y_(yt)],[X_(u0),Y_(yt)]];B.poly(Q,'cladr');hatchConvex(B,Q,'v',rc.pitch/SCALE)}
    else if(rc){const y=M.roofY(xh);B.rect(X_(u0),Y_(y+ROOF_SHEET),X_(u1),Y_(y),'cladr')}
  }else if(V.axis==='z'&&!isSec){
    const eKey=V.id==='GL1'?'front':'rear',eMode=(S.wallBayMode&&S.wallBayMode[eKey+'-0'])||'full';
    if(wc&&eMode!=='open'){const xs=M.gable?[X.xlo-WALL_SHEET,M.W/2,X.xhi+WALL_SHEET]:[X.xlo-WALL_SHEET,X.xhi+WALL_SHEET];
      const Q=eMode==='half'?[P(xs[0],0,0),P(xs.at(-1),0,0),P(xs.at(-1),0,M.H*.5),P(xs[0],0,M.H*.5)]:[P(xs[0],0,0),P(xs.at(-1),0,0),...xs.slice().reverse().map(x=>P(x,0,M.roofY(Math.max(X.xlo,Math.min(X.xhi,x)))))];
      B.poly(Q,'clad');hatchConvex(B,Q,wc.dir,wc.pitch/SCALE,holes)}
    if(rc)roofBand();
  }else if(isSec){
    if(rc)roofBand();
    if(wc)for(const [x,out] of [[X.xhi,1],[X.xlo,-1]]){const x1=x+out*WALL_SHEET;B.poly([P(x,0,0),P(x1,0,0),P(x1,0,M.roofY(x)),P(x,0,M.roofY(x))],'cut')}
  }
  B.lay=prev;return !!wc;
}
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
  if(ROOF_CLAD[S.roofCladding])ytop=Math.max(ytop,(M.gable?M.roofY(M.W/2):M.roofY(M.ext.xhi+ROOF_PROJ))+ROOF_SHEET);
  /* --- footings (below ground, hidden) under the columns in this view --- */
  const inView=M.cols.filter(m=>isSec?m.frame===k-1:V.axis==='z'?m.frame===(V.dir>0?M.n-1:0):m.gx===V.wall);
  const feet=[],hasPad=M.pads.length>0;
  for(const m of inView){const P=projPolys(m,V)[0],ua=Math.min(...P.map(q=>q[0])),ub=Math.max(...P.map(q=>q[0])),uc=V.uf(m.x,m.z);
    if(hasPad){B.lay='F1-FOOTINGS';B.rect(X_(uc-F.pad/2),Y_(0),X_(uc+F.pad/2),Y_(-F.depth),'ftgh')}
    feet.push({m,ua,ub,uc})}
  const uL=Math.min(umin,...feet.map(f=>f.uc-(hasPad?F.pad/2:0))),uR=Math.max(umax,...feet.map(f=>f.uc+(hasPad?F.pad/2:0)));
  /* --- ground --- */
  B.lay='GROUND';const gl=X_(uL)-3,gr=X_(uR)+3;
  B.line(gl,0,gr,0,'ln');for(let x=gl;x<gr-1.5;x+=2.5)B.line(x+1.6,0,x,1.6,'d');
  /* section: true-profile projection (viewer at -z looking +z) and the DB base cleats on the cut frame */
  const secProj=p=>[X_(V.uf(p[0],p[2])),Y_(p[1])];
  const secCleats=m=>{const prev=B.lay;B.lay='BASE-CLEATS';
    for(const c of columnCleats(M,m)){const u0=V.uf(c.poly[0][0],0),u1=V.uf(c.poly[1][0],0),vis=c.sg<0,ua=Math.min(u0,u1),ub=Math.max(u0,u1);
      B.rect(X_(ua),Y_(0),X_(ub),Y_(CLEAT_H),vis?'clt':'clth');
      const uc=(ua+ub)/2,r=(c.C.bolt==='M16'?8:6);
      for(const k2 of [-1,1]){if(vis)B.circle(X_(uc+k2*c.C.cb/2),Y_(CLEAT_BOLT_Y),r/SCALE+.15,'blt');
        const ux=uc+k2*c.C.s/2;B.line(X_(ux),Y_(0),X_(ux),Y_(-Math.min(110,F.slab+60)),'hid')}}
    B.lay=prev};
  /* --- members (wall X-bracing sits between the columns and the girts) --- */
  const braces=V.axis==='x'&&!isSec?M.straps.filter(s=>s.wall===V.wall):[];
  const braceNear=V.dir>0?M.W+M.col.d/2+2.5:M.col.d/2+2.5;let bracesDone=!braces.length;
  const drawBraces=()=>{bracesDone=true;B.lay='XB1-BRACING';for(const s of braces)band(B,[X_(V.uf(0,s.a3[2])),Y_(s.a3[1])],[X_(V.uf(0,s.b3[2])),Y_(s.b3[1])],25/SCALE,'strap');B.lay=null};
  for(const m of list){
    if(!bracesDone&&!isCut(m)&&near(m)>braceNear+1)drawBraces();
    B.lay=LAYER_OF[m.k]||'OUTLINE';
    if(m.k==='slab'){const P=projPolys(m,V)[0];B.rect(X_(Math.min(...P.map(q=>q[0]))),Y_(0),X_(Math.max(...P.map(q=>q[0]))),Y_(-F.slab),'slabc');continue}
    const cls=m.prof&&V.axis==='z'?(isCut(m)?'cutp':'mp'):(isCut(m)?'cut':'m');
    for(const P of paperPolys(m))B.poly(P,cls);
    if(isSec&&!isCut(m)&&m.k!=='post')prismLines(B,m,secProj,[0,0,1]);
    if(isSec&&m.k==='col'&&m.frame===k-1)secCleats(m);
  }
  if(!bracesDone)drawBraces();
  B.lay=null;
  /* --- openings --- */
  const ops=isSec?[]:M.openings.filter(op=>op.wall===V.wall);
  const labels={pa:'PA DOOR',roller:'ROLLER DOOR',window:'WINDOW'};
  for(const op of ops){
    const side=op.wall==='A'||op.wall==='B';
    const ua=V.uf(side?0:op.a,side?op.a:0),ub=V.uf(side?0:op.b,side?op.b:0);
    op.u0=Math.min(ua,ub);op.u1=Math.max(ua,ub);
  }
  const clad=drawCladding(B,M,V,ops,isSec);
  for(const op of ops){B.lay='OPENINGS';B.rect(X_(op.u0),Y_(op.y1),X_(op.u1),Y_(op.y0),clad?'opw':'op');B.lay=null}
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
  if(ops.length){
    const y=nextRow();
    for(const op of ops){
      const side=op.wall==='A'||op.wall==='B';
      const lo=side?V.uf(0,op.lo):V.uf(0,0),hi=side?V.uf(0,op.hi):V.uf(M.W,0);
      chainH([lo,op.u0,op.u1,hi].sort((a,b)=>a-b),y);
    }
  }
  if(V.axis==='x'){
    chainH(gridList.map(g=>g.u),nextRow());
    const y2=nextRow();dimH(B,X_(gridList[0].u),X_(gridList.at(-1).u),ref,y2,String(rnd(Math.abs(gridList.at(-1).u-gridList[0].u))));
    const a=V.uf(0,M.ext.zlo),b=V.uf(0,M.ext.zhi),y3=nextRow();dimH(B,X_(Math.min(a,b)),X_(Math.max(a,b)),ref,y3,`${rnd(M.ext.zhi-M.ext.zlo)} (OUTSIDE GIRTS)`);
  }else{
    const ef=[V.uf(M.ext.xlo,0),V.uf(M.ext.xhi,0)].sort((a,b)=>a-b);
    chainH([ef[0],...gridList.map(g=>g.u),ef[1]],nextRow());
    const yo=nextRow();dimH(B,X_(ef[0]),X_(ef[1]),ref,yo,`${rnd(M.ext.xhi-M.ext.xlo)} (OUTSIDE GIRTS)`);
  }
  const bubY=ry+6.5*KA-8*KA;
  for(const g of gridList){bubble(B,X_(g.u),bubY,g.name);B.soft.push([[X_(g.u),bubY+3.2],[X_(g.u),Y_(0)+2]])}
  /* --- vertical dimensions --- */
  const c1L=X_(uL)-7*KA,c2L=X_(uL)-14*KA,c1R=X_(uR)+7*KA,c2R=X_(uR)+14*KA,refL=X_(uL)-.5,refR=X_(uR)+.5;
  const chainV=(xLine,xRef,ys,lastLabel)=>{for(let i=0;i<ys.length-1;i++)dimV(B,Y_(ys[i]),Y_(ys[i+1]),xRef,xLine,i===ys.length-2&&lastLabel?lastLabel:String(rnd(ys[i+1]-ys[i])),{prefer:i===0?'hi':i===ys.length-2?'lo':undefined})};
  const rowsOf=wall=>[...new Set(list.filter(m=>m.k==='girt'&&m.wall===wall&&(!isSec||isCut(m))).map(m=>Math.round(((m.y0+m.y1)/2)*10)/10))].sort((a,b)=>a-b);
  const purl=list.filter(m=>m.k==='pur');
  const eTop=purl.length?Math.max(...purl.map(m=>m.y1)):ytop;
  const topLbl=`${rnd(eTop)} (${M.gable?'RIDGE / ':''}TOP OF PURLINS)`;
  const foot=hasPad?[-F.depth]:[];
  let rightMost=c1R,leftMost=c1L;
  if(V.axis==='x'){
    const top=M.colTop[V.wall],rows=rowsOf(V.wall).filter(y=>y<top-1);
    chainV(c1L,refL,[0,...rows,top]);
    dimV(B,Y_(0),Y_(eTop),refL,c2L,topLbl);leftMost=c2L;
    if(hasPad)chainV(c1R,refR,[...foot,0]);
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
  const glw=tw('DATUM ±0',2.1);
  placeText(B,[{x:rightMost+1.6,y:-.8,a:'start'},{x:leftMost-1.6-2,y:-.8,a:'end'},{x:rightMost+1.6,y:2.6,a:'start'},{x:gr+1.2,y:-.8,a:'start'},{x:gl-1.2,y:-.8,a:'end'},{x:rightMost+glw,y:-.8,a:'start'}],'DATUM ±0',2.1,{c:'b',lay:'TEXT'});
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
      for(const lift of [gap+h/2,gap+h/2+.8])for(const s of [1,-1])for(const along of [.5+w/2,.5+w/2+1.5])cands.push(at(c[0]+N[0]*(up+lift)+s*T[0]*along,c[1]+N[1]*(up+lift)+s*T[1]*along,rot,sz));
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
      for(const ex of [0,M.col.d/SCALE+.3])for(const dy of [0,.8,-.8,1.6,-1.6])for(const s of [1,-1]){const toR=s>0?inR:!inR;if(ex&&!(s>0))continue;cands.push(at(toR?b.x1+gap+ex+w/2:b.x0-gap-ex-w/2,cy+dy,0,sz))}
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
  for(const g of gridList)gridLine(B,X_(g.u),bubY+3.2,X_(g.u),Y_(0)+2);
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
function elevationBlock(M,id){
  const V=VIEWS[id],B=elevation(M,V),name=elevNames(M)[id];
  B.name=name;title(B,name,`SCALE 1:${SCALE}`);return B;
}
/* =====================================================================
   SHEETS, LAYOUT, UI
   ===================================================================== */
const PAPER={A3:[420,297],A2:[594,420],A1:[841,594],A0:[1189,841]};
const TB_H=36, MARGIN=10, GAP=10;
const STEEL='#E1E6EA', FOOTING='#DFDFDF';     // galvanised steel and concrete fills
const SVG_CSS=`.m{fill:${STEEL};stroke:#111;stroke-width:.22;stroke-linejoin:miter}.pl{fill:${STEEL};stroke:#111;stroke-width:.3}.cut{fill:${STEEL};stroke:#111;stroke-width:.4}.mh{fill:${STEEL};stroke:#444;stroke-width:.18;stroke-dasharray:1.4 .9}.plh{fill:${STEEL};stroke:#444;stroke-width:.15;stroke-dasharray:1.4 .9}.hid{fill:none;stroke:#444;stroke-width:.15;stroke-dasharray:1.4 .9}.ftg{fill:${FOOTING};stroke:#111;stroke-width:.3}.ftgh{fill:${FOOTING};stroke:#444;stroke-width:.15;stroke-dasharray:1.4 .9}.slabc{fill:${FOOTING};stroke:#111;stroke-width:.25}.op{fill:none;stroke:#111;stroke-width:.15}.gl{stroke:#b3261e;stroke-width:.13;stroke-dasharray:8 1.2 1.2 1.2;fill:none}.ln{stroke:#111;stroke-width:.5}.d{stroke:#111;stroke-width:.12;fill:none}.tk{stroke:#111;stroke-width:.35}.bub{fill:#fff;stroke:#b3261e;stroke-width:.25}.t{font-family:Arial,Helvetica,sans-serif;fill:#111}.b{font-weight:700}.it{font-style:italic}.th{fill:#e4e4e4;stroke:#111;stroke-width:.15}.strap{fill:none;stroke:#8a1c14;stroke-width:.2}.cl{stroke:#111;stroke-width:.15}.ridge{stroke:#111;stroke-width:.18;stroke-dasharray:6 1.5 1.5 1.5}.ar{stroke:#111;stroke-width:.2;fill:none}.arh{fill:#111}.dot{fill:#111}.frame{fill:none;stroke:#111;stroke-width:.5}.m3{stroke:#2a2a2a;stroke-width:.1;stroke-linejoin:round}.g3{fill:#f3f3f1;stroke:none}.clad{fill:#fff;stroke:#111;stroke-width:.28}.cladr{fill:#E8EBED;stroke:#111;stroke-width:.25}.rib{stroke:#8c8c8c;stroke-width:.1}.opw{fill:#fff;stroke:#111;stroke-width:.2}.dg{stroke:#444;stroke-width:.15;stroke-dasharray:3 1;fill:none}.na{fill:none;stroke:#111;stroke-width:.25}.tbl{fill:none;stroke:#111;stroke-width:.25}.slabe{fill:none;stroke:#555;stroke-width:.25;stroke-dasharray:4 1.2}.cutp{fill:#1b1b1b;stroke:#1b1b1b;stroke-width:.07;stroke-linejoin:round}.mp{fill:#5f676c;stroke:#2a2a2a;stroke-width:.05;stroke-linejoin:round}.br3{stroke:#8a1c14;stroke-width:.25}.fl{stroke:#111;stroke-width:.1;fill:none}.fle{fill:none;stroke:#111;stroke-width:.12}.clt{fill:#9aa3a9;stroke:#111;stroke-width:.2}.clth{fill:none;stroke:#444;stroke-width:.15;stroke-dasharray:1.4 .9}.blt{fill:#fff;stroke:#111;stroke-width:.15}`;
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
const detailReady=!HAS_DETAILS||typeof DecompressionStream==='undefined'?Promise.resolve():Promise.all(Object.entries(DETAIL_SHEETS).map(async([k,v])=>{try{
  const bin=Uint8Array.from(atob(v.gz),c=>c.charCodeAt(0));DETAIL_SVG[k]=await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'))).text()}catch(e){console.warn('detail sheet',k,e)}}));
const TYPICAL_KEYS=HAS_DETAILS?Object.keys(DETAIL_SHEETS).filter(k=>/^TYPICAL/.test(k)).sort((a,b)=>(+(/\((\d+)\)/.exec(a)||[0,1])[1])-(+(/\((\d+)\)/.exec(b)||[0,1])[1])):[];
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
const DXF_LTYPE={clth:'DASHED',dg:'DASHED',hid:'DASHED',ftgh:'DASHED',mh:'DASHED',slabe:'DASHED',gl:'CENTER',ridge:'CENTER'};
const DXF_LAYER_COLOR={'BASE-CLEATS':30,'GRID':1,'HIDDEN':8,'F1-FOOTINGS':8,'RB1-BRACING':1,'XB1-BRACING':1,'BRACING':1,'C-COLUMNS':5,'R-RAFTERS':5,'P1-PURLINS':6,'EP1-EAVES':6,'G1-GIRTS':3,'M-POSTS-JAMBS':3,'DIMS':4,'TAGS':2,'TITLE':7,'GROUND':8,'CLADDING':9,'SCHEDULE':7,'BORDER':7,'TEXT':7,'NOTES':7,'SYMBOL':7,'OPENINGS':7,'SLAB':8};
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
      else if(c.type==='poly'){if(c.cls==='wh')continue;pline(c.points.map(p=>P(p[0],p[1],tx,ty)),layer,c.cls)}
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
  typSheets:['TYPICAL','TYPICAL (2)','TYPICAL (3)','TYPICAL (4)','TYPICAL (5)'],autoSize:true,desIL:'2',desTC:'TC2',desMt:1,desMlee:1,desDominant:'auto',desSg:0,desGroof:0.1,desQ:0.25,desBearing:300,desBase:'pinned',desFlyCol:2,desFlyRaf:2,desLapped:'single',desSwayLim:150,desVertLim:180});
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

/* =====================================================================
   V3 CAD STUDIO MODULES:
   1. Millimetre Clash & Constructability Engine (detectClashes)
   2. Anchor Bolt & Hold-Down Plan (anchorBoltPlan)
   3. Longitudinal Section S2 (longitudinalSection)
   4. Live Parametric 1:10 Construction Details Sheet (parametricDetailsSheet)
   5. True 1:1 Real-World Millimetre Model-Space DXF Export (modelSpaceDXF)
   ===================================================================== */
function detectClashes(M){
  const S=M.S,clashes=[];
  const add=(sev,title,detail,fix)=>clashes.push({sev,title,detail,fix});
  // 1. Column top vs first roof purlin clearance
  if(Number.isFinite(M.purMinClearMm)&&M.purMinClearMm<3){
    add('err','Column top / purlin clash',`Minimum clearance between square-cut column top and first roof purlin is ${M.purMinClearMm} mm (< 3 mm required).`);
  }
  // 2. Column depth vs Rafter depth mismatch for standard HB brackets
  if(Math.round(M.col.d)!==Math.round(M.raf.d)){
    add('warn','Knee bracket depth mismatch',`Columns are MC${Math.round(M.col.d)} while rafters are MC${Math.round(M.raf.d)}. Standard HB knee brackets require equal depth.`);
  }
  // 3. Roller door headroom for drum & fly-brace zone
  for(const op of M.openings){
    if(op.typ==='roller'){
      const headRoom=(op.side?M.H:Math.min(M.hAt(op.a),M.hAt(op.b)))-op.y1;
      if(headRoom<350)add('warn','Roller door drum headroom',`Roller door on wall ${op.wall} has only ${Math.round(headRoom)} mm headroom above clear opening (typical roller drum needs 350–450 mm).`);
    }
  }
  // 4. Rafter length vs 11,800 mm container/stock limit
  const maxRaf=Math.max(0,...M.mem.filter(m=>m.k==='raf'&&!m.leanto).map(m=>m.len));
  if(maxRaf>SHIP_MAX)add('warn','Rafter exceeds 11,800 mm container length',`Rafter cut length is ${Math.round(maxRaf)} mm — bolted rafter splice required for transport.`);
  // 5. Open bay vs wall X-bracing conflict
  if(S.brace){
    const bb=S.braceBays||{};
    for(let b=0;b<M.nb;b++){
      for(const [wKey,bKey,lbl] of [['left','left','Left wall (GL-B)'],['right','right','Right wall (GL-A)']]){
        const mode=(S.wallBayMode&&S.wallBayMode[wKey+'-'+b])||'full';
        const braced=bb[bKey+'-'+b]??(b===0||b===M.nb-1);
        if(mode==='open'&&braced)add('err','Bracing across open bay',`${lbl} bay ${b+1} is set to OPEN but has XB1 wall strap bracing active — move bracing to a closed bay.`);
      }
    }
  }
  // 6. Lean-to eave height check
  if(M.leantoGeo&&M.leantoGeo.yOut<2200){
    add('warn','Low lean-to clearance',`Lean-to outer eave height is ${Math.round(M.leantoGeo.yOut)} mm (< 2200 mm walk-under clearance). Reduce lean-to width/pitch or raise main eave.`);
  }
  return clashes;
}

/* ---- ANCHOR BOLT & HOLD-DOWN PLAN (millimetre set-out from grid intersections) ---- */
function anchorBoltPlan(M){
  const B=new Blk('ANCHOR BOLT & HOLD-DOWN PLAN'),F=M.S.foundation,EB=M.S.edgeBeam;
  const E={zlo:M.ext.zlo,zhi:M.ext.zhi,xlo:M.ext.xlo,xhi:M.ext.xhi};
  if(M.leantoGeo){E.xlo=Math.min(E.xlo,M.leantoGeo.xOut-400);E.xhi=Math.max(E.xhi,M.leantoGeo.xOut+400)}
  if(M.slab){
    B.lay='SLAB';B.rect(PZ(M.ext.zlo),PX(M.ext.xhi),PZ(M.ext.zhi),PX(M.ext.xlo),'slabe');
    if(EB&&EB.enabled){
      const bw=EB.width;
      B.rect(PZ(M.ext.zlo+bw),PX(M.ext.xhi-bw),PZ(M.ext.zhi-bw),PX(M.ext.xlo+bw),'hid');
    }
  }
  const DBC=cleatFor(M);
  let totalAnchors=0;
  B.lay='C-COLUMNS';
  for(const m of M.cols){for(const P of m.plan)B.poly(planPoly(P),'hid')}
  B.lay='BASE-CLEATS';
  for(const m of M.cols){
    const clts=columnCleats(M,m);
    for(const c of clts){
      B.poly(planPoly(c.poly),'clt');
      const r=(c.C.bolt==='M16'?9:7)/SCALE;
      for(const a of c.anchors){
        totalAnchors++;const q=planPoly([a])[0];
        B.circle(q[0],q[1],Math.max(r,.28),'blt');
        B.line(q[0]-r*2,q[1],q[0]+r*2,q[1],'d');B.line(q[0],q[1]-r*2,q[0],q[1]+r*2,'d');
      }
    }
  }
  // Lean-to F2 anchor pads
  for(const p of (M.ltPads||[])){
    B.lay='F1-FOOTINGS';B.rect(PZ(p.z-p.pad/2),PX(p.x+p.pad/2),PZ(p.z+p.pad/2),PX(p.x-p.pad/2),'ftg');
    B.lay='BASE-CLEATS';const q=[PZ(p.z),PX(p.x)];B.circle(q[0],q[1],.35,'blt');
    tag(B,ring(q[0],q[1],p.pad/2/SCALE+.6,'F2',2),'F2',2);
  }
  B.lay=null;planDims(B,M,E);flushDims(B);
  for(const m of M.cols){
    const lbl=DBC?`${DBC.id}${m.double?'×2':''}`:'SED';
    tag(B,ring(PZ(m.z),PX(m.x),colR(m)/SCALE+1.2,lbl,1.9,ringOrder(M,m.x,m.z)),lbl,1.9);
  }
  planGrids(B,M);
  title(B,'ANCHOR BOLT & HOLD-DOWN PLAN',`SCALE 1:${SCALE}  —  ALL DIMENSIONS IN mm FROM GRIDLINE INTERSECTIONS`);
  const notes=['HOLD-DOWN & SLAB EDGE SET-OUT NOTES',
    DBC?`1. PORTAL BASE CLEATS: ${DBC.id} (${DBC.t} mm PLATE, ${DBC.L} LONG). ${DBC.bolt} EPOXY ANCHORS AT ${DBC.s} CRS (${totalAnchors} TOTAL EPOXY ANCHORS ON MAIN PORTALS), MIN EMBEDMENT ${DBC.bolt==='M16'?125:110} mm.`:'1. PORTAL BASE ANCHORS TO SPECIFIC ENGINEER DETAIL.',
    EB&&EB.enabled?`2. THICKENED CONCRETE EDGE BEAM: ${EB.width} WIDE × ${EB.depth} DEEP BELOW DATUM ±0 AROUND ENTIRE SLAB PERIMETER (DASHED INNER LINE).`:'2. SLAB EDGE TO ENGINEER DETAIL.',
    '3. CHECK EDGE DISTANCE TO SLAB PERIMETER BEFORE DRILLING ANCHORS (MIN 75 mm FOR M12, 100 mm FOR M16).',
    '4. SET OUT ALL HOLD-DOWNS FROM GRID INTERSECTION A/1. CONFIRM DIAGONALS EQUAL BEFORE POURING.'];
  noteBlock(B,0,0,notes,{head:true});
  return B;
}

/* ---- LONGITUDINAL SECTION S2 (full length cut looking at GL-A) ---- */
function longitudinalSection(M){
  const B=new Blk('SECTION S2 — LONGITUDINAL'),S=M.S,F=S.foundation,EB=S.edgeBeam;
  const Xz=z=>z/SCALE,Yy=y=>-y/SCALE;
  const zMin=M.E.zlo,zMax=M.E.zhi,yRidge=M.gable?M.roofY(M.W/2):M.roofY(M.ext.xhi);
  // Ground line
  B.lay='GROUND';const gl=Xz(zMin)-4,gr=Xz(zMax)+4;
  B.line(gl,0,gr,0,'ln');for(let x=gl;x<gr-1.5;x+=2.5)B.line(x+1.6,0,x,1.6,'d');
  // Slab + Thickened edge beams + F1 footings
  B.lay='F1-FOOTINGS';
  if(M.pads.length)for(const z of M.zs)B.rect(Xz(z-F.pad/2),Yy(0),Xz(z+F.pad/2),Yy(-F.depth),'ftgh');
  if(M.slab){
    B.lay='SLAB';B.rect(Xz(M.ext.zlo),Yy(0),Xz(M.ext.zhi),Yy(-F.slab),'slabc');
    if(EB&&EB.enabled){
      B.rect(Xz(M.ext.zlo),Yy(-F.slab),Xz(M.ext.zlo+EB.width),Yy(-EB.depth),'slabc');
      B.rect(Xz(M.ext.zhi-EB.width),Yy(-F.slab),Xz(M.ext.zhi),Yy(-EB.depth),'slabc');
    }
  }
  // Portal columns at GL-A
  B.lay='C-COLUMNS';
  const colsA=M.cols.filter(m=>m.gx==='A');
  for(const m of colsA){B.rect(Xz(m.z0),Yy(m.top),Xz(m.z1),Yy(0),'m')}
  // Roof ridge line + cut purlins/rafters along the ridge
  B.lay='R-RAFTERS';
  for(const z of M.zs){const rf=M.mem.find(m=>m.k==='raf'&&m.frame===M.zs.indexOf(z)&&!m.leanto);if(rf)B.rect(Xz(rf.z0),Yy(M.hAt(M.gable?M.W/2:M.W)),Xz(rf.z1),Yy(M.hAt(M.gable?M.W/2:M.W)-M.raf.d/M.cosP),'cut')}
  // Continuous eaves purlin & ridge purlin
  B.lay='P1-PURLINS';
  const topPur=M.mem.filter(m=>m.k==='pur'&&!m.leanto).sort((a,b)=>b.y1-a.y1)[0];
  if(topPur)B.rect(Xz(topPur.z0),Yy(topPur.y1),Xz(topPur.z1),Yy(topPur.y0),'m');
  B.lay='EP1-EAVES';
  for(const m of M.mem.filter(m=>m.k==='eave'&&m.side==='A'))B.rect(Xz(m.z0),Yy(m.y1),Xz(m.z1),Yy(m.y0),'m');
  // Side wall girts (dashed behind)
  B.lay='G1-GIRTS';
  for(const y of M.girtLevels)B.line(Xz(M.ext.zlo),Yy(y),Xz(M.ext.zhi),Yy(y),'hid');
  // Wall X-bracing on GL-A
  B.lay='XB1-BRACING';
  for(const s of M.straps.filter(q=>q.wall==='A'))band(B,[Xz(s.a3[2]),Yy(s.a3[1])],[Xz(s.b3[2]),Yy(s.b3[1])],25/SCALE,'strap');
  // Fly braces (schematic diagonal indicators at internal frames)
  if(S.flyBraces!==false){
    B.lay='SYMBOL';const fCol=Math.max(1,Math.round(+S.flyCol||2));
    for(let i=1;i<M.n-1;i++){
      const z=M.zs[i];
      M.girtLevels.forEach((gy,gi)=>{if(gi>0&&gi%fCol===0){B.line(Xz(z),Yy(gy),Xz(z-380),Yy(gy+180),'d');B.line(Xz(z),Yy(gy),Xz(z+380),Yy(gy+180),'d')}});
    }
  }
  // Dimensions & Grid Bubbles
  B.lay=null;const KA=Math.max(1,ANNO),topP=Yy(yRidge+100),r1=topP-8*KA,r2=r1-6.5*KA,bubY=r2-8*KA;
  for(let i=0;i<M.nb;i++)dimH(B,Xz(M.zs[i]),Xz(M.zs[i+1]),topP-1.5,r1,String(rnd(M.zs[i+1]-M.zs[i])));
  dimH(B,Xz(0),Xz(M.L),topP-1.5,r2,`${rnd(M.L)} (GRID LENGTH)`);
  if(M.ovh>0){dimH(B,Xz(M.E.zlo),Xz(0),topP-1.5,r1,String(rnd(M.ovh)));dimH(B,Xz(M.L),Xz(M.E.zhi),topP-1.5,r1,String(rnd(M.ovh)))}
  const c1L=Xz(zMin)-7*KA,c2L=c1L-7*KA,refL=Xz(zMin)-.5;
  dimV(B,Yy(0),Yy(M.colTop.A),refL,c1L,`${rnd(M.colTop.A)} (EAVE)`);
  dimV(B,Yy(0),Yy(yRidge),refL,c2L,`${rnd(yRidge)} (RIDGE)`);
  if(M.pads.length)dimV(B,Yy(-F.depth),Yy(0),refL,c1L,String(rnd(F.depth)));
  for(const g of M.grids.z){bubble(B,Xz(g.z),bubY,g.name);B.soft.push([[Xz(g.z),bubY+3.2],[Xz(g.z),2]])}
  flushDims(B);
  for(const g of M.grids.z)gridLine(B,Xz(g.z),bubY+3.2,Xz(g.z),2);
  title(B,'SECTION S2 — LONGITUDINAL SECTION',`SCALE 1:${SCALE}  —  CUT ALONG RIDGE LOOKING AT GL-A`);
  return B;
}

/* ---- LIVE PARAMETRIC 1:10 CONSTRUCTION DETAILS SHEET (D1..D4 generated directly from model mm) ---- */
function parametricDetailsSheet(M,key){
  const [W,H]=PAPER[key],S=M.S,F=S.foundation,EB=S.edgeBeam,K=10,sc=v=>v/K;
  const dCol=Math.round(M.col.d),dRaf=Math.round(M.raf.d),pDeg=S.pitch,pRad=pDeg*Math.PI/180,tn=Math.tan(pRad),cs=Math.cos(pRad),sn=Math.sin(pRad);
  const hb=CONN.haunch.find(b=>b.depth===dCol&&Math.abs(b.pitch-pDeg)<.51&&b.pos==='lower');
  const apb=M.gable?CONN.apex.find(b=>b.depth===dCol&&Math.abs(b.pitch-pDeg)<.51):CONN.haunch.find(b=>b.depth===dCol&&Math.abs(b.pitch-pDeg)<.51&&b.pos==='upper');
  const sed=cleatFor(M);
  const makeD1=()=>{
    const B=new Blk('D1 EAVE & KNEE');
    const ox=0,oy=0,X=x=>ox+sc(x),Y=y=>oy-sc(y);
    const colTopY=hb?hb.plateTopAboveRafterTop+(dCol/2)*tn:0;
    // Column
    B.lay='C-COLUMNS';B.rect(X(-dCol/2),Y(colTopY),X(dCol/2),Y(-560),'m');
    // Rafter
    B.lay='R-RAFTERS';
    const xR0=dCol/2,xR1=580,yR=x=>x*tn;
    B.poly([[X(xR0),Y(yR(xR0))],[X(xR1),Y(yR(xR1))],[X(xR1+sn*dRaf),Y(yR(xR1)-cs*dRaf)],[X(xR0+sn*dRaf),Y(yR(xR0)-cs*dRaf)]],'m');
    // Haunch bracket + exact M16 bolts
    B.lay='BASE-CLEATS';
    const bTop=colTopY,bBot=bTop-480;
    B.poly([[X(-dCol/2+8),Y(bTop)],[X(dCol/2),Y(bTop)],[X(xR0+240),Y(yR(xR0+240))],[X(xR0+240+sn*dRaf),Y(yR(xR0+240)-cs*dRaf)],[X(dCol/2),Y(bBot)],[X(-dCol/2+8),Y(bBot)]],'clt');
    if(hb){
      for(const h of hb.col)B.circle(X(h.off),Y(bTop-h.at),sc(9),'blt');
      for(const h of hb.raf){const px=xR0+cs*h.at-sn*(h.off-dRaf/2),py=yR(xR0)+sn*h.at+cs*(h.off-dRaf/2);B.circle(X(px),Y(py),sc(9),'blt')}
    }
    // Eaves C purlin + First roof purlin + Top girt + Gutter + Cladding
    B.lay='EP1-EAVES';const wallX=-(dCol/2+M.gir.d),crownY=yR(wallX)+M.pur.d/cs;
    if(S.eaves)B.rect(X(wallX),Y(crownY),X(wallX+M.eav.w),Y(crownY-M.eav.d),'cut');
    B.lay='P1-PURLINS';const p1x=220,p1y=yR(p1x);
    B.poly([[X(p1x-cs*60),Y(p1y-sn*60)],[X(p1x+cs*60),Y(p1y+sn*60)],[X(p1x+cs*35-sn*M.pur.d),Y(p1y+sn*35+cs*M.pur.d)],[X(p1x-cs*35-sn*M.pur.d),Y(p1y-sn*35+cs*M.pur.d)]],'cut');
    B.lay='G1-GIRTS';B.rect(X(wallX),Y(-250+M.gir.w/2),X(-dCol/2),Y(-250-M.gir.w/2),'cut');
    B.lay='CLADDING';
    B.poly([[X(wallX-50),Y(yR(wallX-50)+M.pur.d/cs)],[X(xR1),Y(yR(xR1)+M.pur.d/cs)],[X(xR1),Y(yR(xR1)+M.pur.d/cs+18)],[X(wallX-50),Y(yR(wallX-50)+M.pur.d/cs+18)]],'cladr');
    if(S.gutters)B.rect(X(wallX-180),Y(crownY+10),X(wallX-50),Y(crownY-90),'op');
    B.lay=null;
    dimH(B,X(-dCol/2),X(dCol/2),Y(-560),Y(-640),`MC${dCol}`);
    dimH(B,X(wallX),X(-dCol/2),Y(-250),Y(-640),String(rnd(M.gir.d)));
    dimV(B,Y(0),Y(colTopY),X(-dCol/2),X(wallX-240),`${rnd(colTopY)} TOP`);
    dimV(B,Y(yR(p1x)),Y(yR(p1x)+M.pur.d/cs),X(xR1),X(xR1+50),`P1 ${rnd(M.pur.d)}`);
    flushDims(B);
    B.lay='TEXT';
    const notes=[`COL: ${M.col.name} · RAF: ${M.raf.name} @ ${pDeg}°`,hb?`BRACKET: ${hb.mark} (${CONN.plateThickness||3}mm PL, ${hb.bolts}-${hb.bolt} 8.8/S)`:'KNEE CONNECTION: SPECIFIC DESIGN (SED)',`PURLIN: ${M.pur.name} · GIRT: ${M.gir.name}`,S.eaves?`EAVES C: ${M.eav.name} (FLUSH W/ GIRT CROWN)`:'NO EAVES C PURLIN'];
    notes.forEach((l,i)=>B.text(X(wallX-220),Y(-750-i*38),l,{sz:1.9,a:'start',fixed:true}));
    B.lay=null;title(B,'D1 — EAVE & KNEE JOINT DETAIL','SCALE 1:10');return B;
  };
  const makeD2=()=>{
    const B=new Blk('D2 APEX JOINT');
    const X=x=>sc(x),Y=y=>-sc(y);
    if(M.gable){
      B.lay='R-RAFTERS';
      for(const sg of [-1,1]){
        const x1=sg*480,y0=0,y1=-Math.abs(x1)*tn;
        B.poly([[X(0),Y(y0)],[X(x1),Y(y1)],[X(x1-sg*sn*dRaf),Y(y1-cs*dRaf)],[X(-sg*sn*dRaf),Y(y0-cs*dRaf)]],'m');
      }
      B.lay='BASE-CLEATS';
      B.poly([[X(-250),Y(-250*tn)],[X(0),Y(0)],[X(250),Y(-250*tn)],[X(250),Y(-250*tn-dRaf*cs)],[X(0),Y(-dRaf*cs-20)],[X(-250),Y(-250*tn-dRaf*cs)]],'clt');
      if(apb)for(const sg of [-1,1])for(const h of apb.raf){const px=sg*cs*h.at-sg*sn*(h.off-dRaf/2),py=-sn*h.at+cs*(h.off-dRaf/2);B.circle(X(px),Y(py),sc(9),'blt')}
      B.lay='P1-PURLINS';
      for(const sg of [-1,1]){const px=sg*200,py=-200*tn;B.rect(X(px-45),Y(py+M.pur.d),X(px+45),Y(py),'cut')}
      B.lay='CLADDING';
      B.poly([[X(-180),Y(-180*tn+M.pur.d/cs+22)],[X(0),Y(M.pur.d/cs+28)],[X(180),Y(-180*tn+M.pur.d/cs+22)],[X(180),Y(-180*tn+M.pur.d/cs+12)],[X(0),Y(M.pur.d/cs+18)],[X(-180),Y(-180*tn+M.pur.d/cs+12)]],'cladr');
      B.lay=null;
      dimH(B,X(-200),X(200),Y(M.pur.d+40),Y(M.pur.d+130),'400 (200 EA SIDE)');
      dimV(B,Y(-dRaf*cs),Y(0),X(480),X(540),`MC${dRaf}`);
      flushDims(B);
      B.lay='TEXT';
      [apb?`APEX PLATE: ${apb.mark} (${CONN.plateThickness||3}mm PL, ${apb.bolts}-${apb.bolt} 8.8/S)`:'APEX CONNECTION: SPECIFIC DESIGN (SED)',`RAFTERS: ${M.raf.name} @ ${pDeg}° GABLE (SQUARE CUT)`,'RIDGE CAPPING: 350 GIRTH OVER SOFT-EDGE UNDERLAY'].forEach((l,i)=>B.text(X(-460),Y(-dRaf-190-i*38),l,{sz:1.9,a:'start',fixed:true}));
    }else{
      B.lay='C-COLUMNS';B.rect(X(-dCol/2),Y(120),X(dCol/2),Y(-420),'m');
      B.lay='R-RAFTERS';B.poly([[X(-500),Y(-500*tn)],[X(-dCol/2),Y(-dCol/2*tn)],[X(-dCol/2),Y(-dCol/2*tn-dRaf)],[X(-500),Y(-500*tn-dRaf)]],'m');
      B.lay='BASE-CLEATS';B.rect(X(-dCol/2-220),Y(110),X(dCol/2-8),Y(-340),'clt');
      flushDims(B);B.lay='TEXT';B.text(X(-480),Y(-490),apb?`UPPER KNEE: ${apb.mark} (${apb.bolts}-${apb.bolt})`:`UPPER KNEE @ ${pDeg}° SINGLE SLOPE (SED)`,{sz:1.9,a:'start',fixed:true});
    }
    B.lay=null;title(B,M.gable?'D2 — APEX JOINT DETAIL':'D2 — HIGH EAVE KNEE DETAIL','SCALE 1:10');return B;
  };
  const makeD3=()=>{
    const B=new Blk('D3 SLAB EDGE & BASE');
    const X=x=>sc(x),Y=y=>-sc(y),ebW=EB&&EB.enabled?EB.width:300,ebD=EB&&EB.enabled?EB.depth:Math.max(250,F.slab+150);
    const wallX=-(dCol/2+M.gir.d);
    // Concrete slab + thickened edge beam + F1 footing top
    B.lay='F1-FOOTINGS';B.rect(X(-F.pad/2),Y(0),X(F.pad/2),Y(-Math.min(520,F.depth)),'ftgh');
    B.lay='SLAB';
    B.poly([[X(wallX),Y(0)],[X(480),Y(0)],[X(480),Y(-F.slab)],[X(wallX+ebW),Y(-F.slab)],[X(wallX+ebW),Y(-ebD)],[X(wallX),Y(-ebD)]],'slabc');
    // Column & SED base cleat
    B.lay='C-COLUMNS';B.rect(X(-dCol/2),Y(380),X(dCol/2),Y(0),'m');
    B.lay='G1-GIRTS';B.rect(X(wallX),Y(150+M.gir.w/2),X(-dCol/2),Y(150-M.gir.w/2),'cut');
    B.lay='CLADDING';B.rect(X(wallX-18),Y(380),X(wallX),Y(-40),'clad');
    B.lay='BASE-CLEATS';
    const cL=sed?sed.L:dCol-25;
    B.rect(X(-cL/2),Y(75),X(cL/2),Y(0),'clt');
    if(sed)for(const k2 of [-1,1]){B.circle(X(k2*sed.cb/2),Y(35),sc(8),'blt');B.line(X(k2*sed.s/2),Y(0),X(k2*sed.s/2),Y(-125),'hid')}
    B.lay=null;
    dimV(B,Y(-F.slab),Y(0),X(480),X(540),`${F.slab} SLAB`);
    dimV(B,Y(-ebD),Y(0),X(wallX),X(wallX-110),`${ebD} BEAM`);
    dimH(B,X(wallX),X(wallX+ebW),Y(-ebD),Y(-ebD-70),`${ebW} EDGE BEAM`);
    dimV(B,Y(0),Y(150),X(wallX-18),X(wallX-110),'150 G1');
    flushDims(B);
    B.lay='TEXT';
    [sed?`BASE CLEAT: ${sed.id} (${sed.L}×${sed.D}×75, 2-${sed.bolt} BOLTS, 2-${sed.bolt} EPOXY ANCHORS)`:'BASE CONNECTION: SPECIFIC DESIGN',`SLAB: ${F.slab} THICK ON DPM + COMPACTED HARDFILL`,EB&&EB.enabled?`EDGE BEAM: ${ebW}×${ebD} THICKENED PERIMETER BEAM`:'EDGE BEAM: TO ENGINEER DETAIL',`PAD FOOTING F1: ${F.pad}×${F.pad}×${F.depth} DEEP UNDER PORTALS`].forEach((l,i)=>B.text(X(wallX-100),Y(-ebD-160-i*38),l,{sz:1.9,a:'start',fixed:true}));
    B.lay=null;title(B,'D3 — SLAB EDGE, EDGE BEAM & BASE CLEAT','SCALE 1:10');return B;
  };
  const makeD4=()=>{
    const B=new Blk('D4 FLY BRACE & JAMB');
    const X=x=>sc(x),Y=y=>-sc(y);
    // Left half: Column / Rafter Fly Brace section
    B.lay='C-COLUMNS';B.rect(X(-260),Y(160),X(-260+dCol),Y(-160),'m');
    B.lay='G1-GIRTS';B.rect(X(-260-M.gir.d),Y(70),X(-260),Y(-70),'cut');
    B.lay='SYMBOL';
    B.line(X(-260+dCol),Y(0),X(-260-M.gir.d/2),Y(0),'strap');
    B.circle(X(-260+dCol-15),Y(0),sc(7),'blt');B.circle(X(-260-M.gir.d/2),Y(0),sc(7),'blt');
    // Right half: Opening jamb + girt termination + flashing
    B.lay='M-POSTS-JAMBS';B.rect(X(180),Y(100),X(280),Y(-100),'cut');
    B.lay='G1-GIRTS';B.rect(X(280),Y(80),X(480),Y(-80),'m');
    B.lay='CLADDING';B.rect(X(180),Y(120),X(480),Y(100),'clad');B.rect(X(165),Y(120),X(180),Y(-105),'cladr');
    B.lay=null;
    dimH(B,X(-260),X(-260+dCol),Y(160),Y(220),`MC${dCol}`);
    dimH(B,X(180),X(280),Y(-100),Y(-165),'J1 100');
    flushDims(B);
    B.lay='TEXT';
    [`FLY BRACES: 50×50×1.2 GALV ANGLE (COLS EVERY ${S.flyCol} GIRT, RAFS EVERY ${S.flyRaf} PURLIN)`,'FIX WITH 2-12g TEK SCREWS TO GIRT/PURLIN + 1-M12 BOLT TO INNER FLANGE',`OPENING JAMB J1: ${M.jamb.name} ALIGNED TO OUTSIDE GIRT FACE`,'TERMINATE GIRTS AT OUTER FACE OF JAMB WITH 4-12g TEK SCREWS'].forEach((l,i)=>B.text(X(-350),Y(-250-i*38),l,{sz:1.9,a:'start',fixed:true}));
    B.lay=null;title(B,'D4 — FLY BRACE & OPENING JAMB DETAIL','SCALE 1:10');return B;
  };
  const Ds=[makeD1(),makeD2(),makeD3(),makeD4()];
  const areaT=MARGIN+8,areaB=H-MARGIN-TB_H-6,cellW=(W-2*MARGIN-GAP)/2,cellH=(areaB-areaT-GAP)/2;
  const blocks=Ds.map((b,idx)=>{
    const colI=idx%2,rowI=Math.floor(idx/2),bw=b.x1-b.x0,bh=b.y1-b.y0;
    const fit=Math.min(1,(cellW-8)/Math.max(1,bw),(cellH-8)/Math.max(1,bh));
    const sb=fit<.99?scaleBlock(b,fit):b,sw=sb.x1-sb.x0,sh=sb.y1-sb.y0;
    return{b:sb,x:MARGIN+colI*(cellW+GAP)+(cellW-sw)/2,y:areaT+rowI*(cellH+GAP)+(cellH-sh)/2};
  });
  return sheetRecord('PARAMETRIC CONSTRUCTION DETAILS (LIVE MODEL)',key,10,blocks,W,H,'param-details');
}

/* ---- TRUE 1:1 REAL-WORLD MILLIMETRE MODEL-SPACE DXF EXPORT ----
   Scales drawing commands back by sheet.scale (e.g., ×50 or ×10) so 1 DXF unit = 1 mm real-world!
   Includes $MEASUREMENT=1 (metric) and $INSUNITS=4 (mm), separated structural layers, and clean CAD geometry. */
function modelSpaceDXF(M,sheet){
  const K=sheet.scale||50,ents=[],used=new Set(['0','TEXT','DIMS']);
  const E=(...pairs)=>{for(const p of pairs)ents.push(p)};
  let minX=1e12,minY=1e12,maxX=-1e12,maxY=-1e12;
  const upd=(x,y)=>{if(x<minX)minX=x;if(x>maxX)maxX=x;if(y<minY)minY=y;if(y>maxY)maxY=y};
  const P=(x,y,tx,ty)=>{const rx=(tx+x)*K,ry=(sheet.H-(ty+y))*K;upd(rx,ry);return[rx,ry]};
  const lt=cls=>DXF_LTYPE[cls]?[['6',DXF_LTYPE[cls]]]:[];
  const line=(a,b,layer,cls)=>{used.add(layer);E(['0','LINE'],['8',layer],...lt(cls),['10',f3(a[0])],['20',f3(a[1])],['30','0'],['11',f3(b[0])],['21',f3(b[1])],['31','0'])};
  const pline=(pts,layer,cls)=>{used.add(layer);E(['0','POLYLINE'],['8',layer],...lt(cls),['66','1'],['10','0'],['20','0'],['30','0'],['70','1']);
    for(const p of pts)E(['0','VERTEX'],['8',layer],['10',f3(p[0])],['20',f3(p[1])],['30','0']);E(['0','SEQEND'],['8',layer])};
  const text=(p,value,size,align='start',rotation=0,layer='TEXT')=>{used.add(layer);
    const anchor=align==='middle'?1:align==='end'?2:0;
    E(['0','TEXT'],['8',layer],['10',f3(p[0])],['20',f3(p[1])],['30','0'],['40',f3(size*K)],['1',dxfTextValue(value)],['50',f3(-rotation)],['7','STANDARD'],['72',String(anchor)]);
    if(anchor)E(['11',f3(p[0])],['21',f3(p[1])],['31','0']);
  };
  for(const pl of (sheet.dxfBlocks||sheet.blocks)){
    const tx=pl.x-pl.b.x0,ty=pl.y-pl.b.y0;
    for(const c of pl.b.commands){
      if(c.type==='text'){text(P(c.x,c.y,tx,ty),c.text,c.size,c.align,c.rot,c.lay||'TEXT');continue}
      const layer=c.lay||DXF_CLS_LAYER[c.cls]||'OUTLINE';
      if(c.type==='line')line(P(c.points[0][0],c.points[0][1],tx,ty),P(c.points[1][0],c.points[1][1],tx,ty),layer,c.cls);
      else if(c.type==='poly'){if(c.cls==='wh')continue;pline(c.points.map(p=>P(p[0],p[1],tx,ty)),layer,c.cls)}
      else if(c.type==='circle'){const ce=P(c.x,c.y,tx,ty);used.add(layer);E(['0','CIRCLE'],['8',layer],...lt(c.cls),['10',f3(ce[0])],['20',f3(ce[1])],['30','0'],['40',f3(c.r*K)])}
    }
  }
  if(!Number.isFinite(minX)){minX=0;minY=0;maxX=10000;maxY=10000}
  const layers=[...used];
  const out=[['0','SECTION'],['2','HEADER'],['9','$ACADVER'],['1','AC1009'],['9','$MEASUREMENT'],['70','1'],['9','$INSUNITS'],['70','4'],['9','$INSBASE'],['10','0'],['20','0'],['30','0'],
    ['9','$EXTMIN'],['10',f3(minX)],['20',f3(minY)],['30','0'],['9','$EXTMAX'],['10',f3(maxX)],['20',f3(maxY)],['30','0'],['9','$LTSCALE'],['40',String(K)],['0','ENDSEC'],
    ['0','SECTION'],['2','TABLES'],['0','TABLE'],['2','LTYPE'],['70','3'],
    ['0','LTYPE'],['2','CONTINUOUS'],['70','0'],['3','Solid line'],['72','65'],['73','0'],['40','0'],
    ['0','LTYPE'],['2','DASHED'],['70','0'],['3','Dashed'],['72','65'],['73','2'],['40',f3(2.3*K)],['49',f3(1.4*K)],['49',f3(-.9*K)],
    ['0','LTYPE'],['2','CENTER'],['70','0'],['3','Center'],['72','65'],['73','4'],['40',f3(11.6*K)],['49',f3(8*K)],['49',f3(-1.2*K)],['49',f3(1.2*K)],['49',f3(-1.2*K)],
    ['0','ENDTAB'],['0','TABLE'],['2','LAYER'],['70',String(layers.length)]];
  for(const name of layers)out.push(['0','LAYER'],['2',name],['70','0'],['62',String(DXF_LAYER_COLOR[name]||7)],['6',name==='GRID'?'CENTER':name==='HIDDEN'?'DASHED':'CONTINUOUS']);
  out.push(['0','ENDTAB'],['0','TABLE'],['2','STYLE'],['70','1'],['0','STYLE'],['2','STANDARD'],['70','0'],['40','0'],['41','0.85'],['50','0'],['71','0'],['42',f3(2.5*K)],['3','txt'],['4',''],['0','ENDTAB'],['0','ENDSEC'],
    ['0','SECTION'],['2','ENTITIES'],...ents,['0','ENDSEC'],['0','EOF']);
  return out.map(p=>p.join('\r\n')).join('\r\n')+'\r\n';
}

function generate(S,opt){
  const doc={...DOC_DEFAULTS(),...(opt.doc||{})};
  ANNO={'2.0':1,'2.5':1.25,'3.0':1.5}[String(doc.textSize)]||1;
  if(doc.snapshot&&doc.snapshot.url&&doc.snapshot.sig&&doc.snapshot.sig!==modelSig(S))warnings_pre='The 3D view image on sheet 2 was captured before the latest building changes — capture or upload a new one.';
  const M=buildModel(S);M.doc=doc;const warnings=modelChecks(M);if(warnings_pre){warnings.unshift(warnings_pre);warnings_pre=null}
  M.design={calc:runDesign(S,doc)};
  if(PORTAL){M.qcFail=!!(M.design&&M.design.calc&&M.design.calc.checks&&!M.design.calc.ok);return{M,warnings,sheets:[],svgs:[],dxfs:[]}}
  const grid=Math.min(Math.max(2,opt.grid||2),M.n);M.secZ=(M.zs[grid-2]+M.zs[grid-1])/2;
  const firstPaper=PAPER_KEYS.includes(opt.size)?opt.size:'A3',startPaper=PAPER_KEYS.indexOf(firstPaper);
  const paperCandidates=PAPER_KEYS.slice(startPaper);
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
    placed.push({b,x:(W-w)/2,y:lowerY+(availableH-h)/2});
    return sheetRecord(name,key,scale,placed,W,H,scaleId);
  };
  /* when the notes strip above the plan costs the 1:50 scale, put the drawing in first and fit the
     notes, north arrow and key schedule into clear space around it (occupancy grid at 1 mm) */
  const compactPlan=(name,scaleId,b,note,schedule,na,scale,key,W,H,topY,lowerBottom,usableW)=>{
    const w=b.x1-b.x0,h=b.y1-b.y0;if(w>usableW||h>lowerBottom-topY)return null;
    const L=MARGIN+3,R=W-MARGIN-3,C=Math.ceil(W)+2,Rw=Math.ceil(H)+2;
    for(const by of [topY,lowerBottom-h,topY+(lowerBottom-topY-h)/2]){
      const bx=(W-w)/2,grid=new Uint8Array(C*Rw);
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
    ['foundation-plan','FOUNDATION PLAN',()=>foundationPlan(M),cleatFor(M)?()=>cleatDetail(M):null],
    ['anchor-plan','ANCHOR BOLT & HOLD-DOWN PLAN',()=>anchorBoltPlan(M),null],
    ['setout-plan','COLUMN SET-OUT PLAN',()=>setoutPlan(M),null],
    ['roof-framing-plan','ROOF FRAMING PLAN',()=>roofFramingPlan(M),()=>roofPlanSchedule(M)]
  ])drawings.push(scaleFor(scaleId,(scale,key,force)=>makePlanLayout(name,scaleId,build,scheduleBuild,scale,key,force),name));
  for(const [id,scaleId,name] of [
    ...['A','B','GL1','GLN'].map(id=>[id,'elevation-'+id,elevNames(M)[id]])
  ])drawings.push(scaleFor(scaleId,(scale,key,force)=>makeViewLayout(name,scaleId,()=>elevationBlock(M,id),scale,key,force),name));
  drawings.push(scaleFor('section',(scale,key,force)=>makeViewLayout('SECTION S1','section',()=>frameSection(M,grid,{showBeyond:opt.beyond}),scale,key,force),'SECTION S1'));
  drawings.push(scaleFor('section-s2',(scale,key,force)=>makeViewLayout('SECTION S2 — LONGITUDINAL','section-s2',()=>longitudinalSection(M),scale,key,force),'SECTION S2 — LONGITUDINAL'));
  drawings.push(parametricDetailsSheet(M,firstPaper));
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
  const details=HAS_DETAILS?[...cs.keys,...(doc.typSheets||[]).filter(k=>DETAIL_SHEETS[k])].map(detailRecord):[];
  const order=[{name:'TITLE PAGE',scale:null},...drawings,...details,...sched];
  const register=order.map((d,i)=>({dwg:dwg(i),name:d.name,scale:d.scale?`1:${d.scale}`:d.scaleId==='3d'?'NTS':'N/A',rev:cur}));
  const titleRec=titlePageLayout(M,doc,register,firstPaper,basisOnTitle?basis:null).rec;
  const sheets=[titleRec,...order.slice(1)];sheets.forEach((s,i)=>s.dwg=dwg(i));
  M.qcFail=!!(M.design&&M.design.calc&&M.design.calc.checks&&!M.design.calc.ok);
  const svgs=[],dxfs=[],dxfs11=[];
  sheets.forEach((sh,i)=>{
    M.scale=sh.scale;M.sizeKey=sh.sizeKey;
    svgs.push(sheetSVG(M,sh,i,sheets.length,sh.W,sh.H));
    dxfs.push(sh.scaleId==='3d'||sh.detail?null:sheetDXF(M,sh,i,sheets.length,sh.W,sh.H));
    dxfs11.push(sh.scale&&!sh.detail&&sh.scaleId!=='3d'&&sh.scaleId!=='title'&&sh.scaleId!=='schedules'?modelSpaceDXF(M,sh):null);
  });
  return{M,warnings,sheets,svgs,dxfs,dxfs11};
}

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
const numMM=(k,label,min,max,step,R)=>`<div><label for="m_${k}">${label}</label><input type="number" id="m_${k}" data-k="${k}" data-t="mm" min="${min*1000}" max="${max*1000}" step="${step}" value="${Math.round(R[k]*1000)}"></div>`;
const chk=(k,label,R)=>`<label class="wide" style="font-weight:500"><input type="checkbox" id="m_${k}" data-k="${k}" data-t="chk"${R[k]?' checked':''}> ${label}</label>`;
const segRow=(k,label,list,R,wide=true,t='txt')=>`<div${wide?' class="wide"':''}><label>${label}</label><div class="ui-seg" role="radiogroup">${list.map(o=>{const [val,name]=Array.isArray(o)?o:[o,o];const on=String(val)===String(R[k]);return`<button type="button" role="radio" aria-checked="${on}" class="${on?'on':''}" data-k="${k}" data-t="${t}" data-val="${esc(val)}">${esc(name)}</button>`}).join('')}</div></div>`;
const secMatrix=(k,label,list,curIdx,util,S)=>{
  const cur=list[curIdx]||list[0],groups=new Map();
  list.forEach((it,idx)=>{const m=/(?:MC|MS)\s*(\d+)/i.exec(it[0]);const d=m?`${m[1]} mm`:'Other';if(!groups.has(d))groups.set(d,[]);groups.get(d).push({it,idx})});
  const showU=Number.isFinite(util)&&util>0&&util<9,uCol=util>1?'var(--brand)':util>.85?'var(--warn)':'var(--ok)',isPortalSec=k==='col'||k==='raf';
  return`<div class="wide"><label>${label}</label><div class="ui-sec-card"><div class="ui-sec-head"><div><div class="ui-sec-title">${esc(cur[0])}</div><div class="ui-sec-meta">${cur[3]!=null?cur[3]+' kg/m':'mass unverified'}</div></div><div style="display:flex;align-items:center;gap:8px">${showU?`<b style="font-size:12px;color:${uCol}">${Math.round(util*100)}%</b>`:''}<span class="ui-sec-chev">Change ▾</span></div></div><div class="ui-sec-grid" hidden>${[...groups.entries()].map(([depth,items])=>`<div class="ui-sec-row"><span class="ui-sec-depth">${depth}</span><div class="ui-sec-gauges">${items.map(({it,idx})=>{const short=it[0].replace(/^MC\s*\d+\/|^MS\s*\d+\s*x\s*/i,'');const stdOk=!isPortalSec||stdConnOK(it[0],S);return`<button type="button" data-sec-k="${k}" data-sec-i="${idx}" class="${idx===curIdx?'on':''}${stdOk?'':' nostd'}" title="${esc(it[0])} (${it[3]??'?'} kg/m)${stdOk?'':' — specific connection'}">${esc(short)}</button>`}).join('')}</div></div>`).join('')}</div></div></div>`;
};
const modelR=()=>stripPriv(normalise(STATE.raw));
const COLORSTEEL=[
  ['Zincalume','#cfd5d8'],['Titania','#e4e6e4'],['Sandstone Grey','#b5b2a6'],['Gull Grey','#b8bec0'],
  ['Grey Friars','#4c545b'],['Ironsand','#3a3834'],['FlaxPod','#26282a'],['Karaka','#384638'],
  ['Pioneer Red','#6b2622'],['Ebony','#1c1e21']
];
const csSwatches=(k,label,cur)=>`<div class="wide"><label>${label} <span class="note">${esc((COLORSTEEL.find(x=>x[1].toLowerCase()===String(cur||'').toLowerCase())||['Custom'])[0])}</span></label><div class="cs-row">${COLORSTEEL.map(([nm,hx])=>`<button type="button" class="cs-sw${String(cur||'').toLowerCase()===hx.toLowerCase()?' on':''}" style="background:${hx}" title="${esc(nm)}" data-k="${k}" data-t="txt" data-val="${hx}"></button>`).join('')}</div></div>`;
function buildForm(){
  const R=modelR(),nb=R.bays.length,n=nb+1,host=$('modelForm'),open={};
  host.querySelectorAll('details[data-sec]').forEach(d=>open[d.dataset.sec]=d.open);
  const ss=memberSections(R),od=overallDims(R),F=R.foundation,M=STATE.out&&STATE.out.M;
  const calc=M&&M.design?M.design.calc:null,uOf=key=>calc&&calc.checks?calc.checks.find(c=>c.k===key)?.u:undefined;
  const fnum=(k,label,min,max,step)=>`<div><label for="f_${k}">${label}</label><input type="number" id="f_${k}" data-f="${k}" data-t="num" min="${min}" max="${max}" step="${step}" value="${esc(F[k])}"></div>`;
  const fchk=(k,label)=>`<label class="wide" style="font-weight:500"><input type="checkbox" data-f="${k}" data-t="chk"${F[k]?' checked':''}> ${label}</label>`;
  const braceOn=(key,i)=>R.braceBays[key+'-'+i]??(i===0||i===nb-1);
  let pos=0;
  const frameRows=R.frames.map((f,i)=>{if(i>0)pos+=R.bays[i-1];return`<div class="opening-row wide"><b>F${i+1}</b><span class="note" style="flex:1">${pos.toFixed(1)} m${i===0?' · front':i===n-1?' · rear':''}</span><div class="ui-seg" style="flex:0 0 128px">${SHARED_OPTIONS.frame.map(([v,nm])=>`<button type="button" data-frame="${i}" data-val="${v}" class="${f===v?'on':''}">${nm}</button>`).join('')}</div></div>`}).join('');
  const braceGrid=`<div class="bgrid wide"><b>Bay</b><b>Left wall</b><b>Right wall</b><b>Left roof</b><b>Right roof</b>${R.bays.map((_,i)=>`<span>B${i+1}</span>${['left','right','roofL','roofR'].map(k=>`<input type="checkbox" data-bb="${k}-${i}"${braceOn(k,i)?' checked':''}${k==='roofR'&&R.type!=='gable'?' disabled':''}>`).join('')}`).join('')}</div>`;
  const status=(kind,i)=>M&&M.opStatus&&M.opStatus[kind]?M.opStatus[kind][i]||'':'';
  const shortWall=[['left','Left (B)'],['right','Right (A)'],['front','Front'],['rear','Rear']];
  const opCards=(key,kind,label)=>R[key].map((o,i)=>{const end=o.wall==='front'||o.wall==='rear',a=`data-op="${key}" data-i="${i}"`;return`<div class="op-card wide"><div class="op-head"><b>${label} ${i+1}</b><button type="button" data-oprm="${key}" data-i="${i}">Remove</button></div><div class="form">
    <label class="wide" style="font-weight:500"><input type="checkbox" ${a} data-key="enabled" data-t="chk"${o.enabled?' checked':''}> Enabled</label>
    <div class="wide"><label>Wall</label><div class="ui-seg">${shortWall.map(([v,nm])=>`<button type="button" ${a} data-key="wall" data-t="txt" data-val="${v}" class="${o.wall===v?'on':''}">${nm}</button>`).join('')}</div></div>
    ${end?'':`<div class="wide"><label>Bay</label><div class="ui-chip-row" style="margin:0">${R.bays.map((_,j)=>`<button type="button" ${a} data-key="bay" data-t="num" data-val="${j}" class="ui-chip${Number(o.bay)===j?' on':''}">B${j+1}</button>`).join('')}</div></div>`}
    <div><label>Clear height (mm)</label><input type="number" min="300" step="10" ${a} data-key="height" data-t="num" value="${o.height}"></div>
    <div><label>Clear width (mm)</label><input type="number" min="300" step="10" ${a} data-key="width" data-t="num" value="${o.width}"></div>
    ${kind==='window'?`<div><label>Sill above floor (mm)</label><input type="number" min="0" step="10" ${a} data-key="sill" data-t="num" value="${o.sill}"></div>`:''}
    <div${kind==='window'?'':' class="wide"'}><label>Offset from wall/bay centre (mm)</label><input type="number" step="50" ${a} data-key="offset" data-t="num" value="${o.offset}"></div>
    <p class="note wide">${esc(status(kind,i))}</p></div></div>`}).join('');
  const stdP=STD_PITCH[R.type==='skillion'?'skillion':'gable'];
  const pitchCtl=PORTAL
    ?`<div class="wide"><label>Roof pitch</label><div class="ui-seg">${stdP.map(v=>`<button type="button" data-k="pitch" data-t="num" data-val="${v}" class="${Math.abs(R.pitch-v)<.5?'on':''}">${v}°</button>`).join('')}</div></div>`
    :`<div class="wide"><label for="m_pitch">Roof pitch (°)</label><div style="display:flex;gap:8px;align-items:center"><input type="number" id="m_pitch" data-k="pitch" data-t="num" min="3" max="30" step="1" value="${esc(+(+R.pitch).toFixed(3))}" style="width:92px;flex:0 0 92px"><div class="ui-chip-row" style="margin:0">${stdP.map(v=>`<button type="button" class="ui-chip std${Math.abs(R.pitch-v)<.5?' on':''}" data-k="pitch" data-t="num" data-val="${v}" title="Standard DXF bracket pitch">${v}°</button>`).join('')}</div></div></div>`;
  const sec=(id,title,body)=>`<details data-sec="${id}" data-step${open[id]?' open':''}><summary>${title}</summary><div class="form">${body}</div></details>`;
  host.innerHTML=
   sec('dims','Dimensions &amp; slab footprint',chk('overallLock','Lock overall external dimensions',R)
     +`<div><label for="m_overallTargetW">Overall width — outside girt to outside girt (mm)</label><input type="number" id="m_overallTargetW" data-overall="overallTargetW" min="4000" max="35000" step="10" value="${Math.round(R.overallLock&&R.overallTargetW?R.overallTargetW:od.width)}"></div>`
     +`<div><label for="m_overallTargetL">Overall length — outside end girt to outside end girt (mm)</label><input type="number" id="m_overallTargetL" data-overall="overallTargetL" min="2000" max="140000" step="10" value="${Math.round(R.overallLock&&R.overallTargetL?R.overallTargetL:od.length)}"></div>`
     +`<div class="readout wide">External footprint: ${Math.round(od.width)} × ${Math.round(od.length)} mm · ${(od.width*od.length/1e6).toFixed(1)} m²</div>`
     +`<p class="note wide">${R.overallLock?'External footprint drives portal span and proportional bay lengths. Member changes retain the target external dimensions.':'Calculated from portal centrelines, column section and girt depth. Enable lock to drive the frame and bay dimensions from the external footprint.'} External girt faces are the slab set-out reference.</p>`)
  + sec('geo','Geometry',segRow('type','Roof type',SHARED_OPTIONS.type,R,true)+numMM('W','Span — portal centreline to centreline (mm)',4,30,100,R)+numMM('H','Eave height (mm)',2.4,8,50,R)+pitchCtl+`<div><label for="m_overhang">Gable overhang each end (mm)</label><input type="number" id="m_overhang" data-k="overhang" data-t="num" min="0" max="1500" step="50" value="${Math.round(R.overhang||0)}"></div>`)
  + sec('bays','Bays',`<p class="note wide" style="margin:0 0 2px">Grid to grid (mm)</p>`+R.bays.map((b,i)=>`<div class="opening-row wide"><b>B${i+1}</b><input type="number" min="2000" max="9000" step="100" data-bay="${i}" value="${Math.round(b*1000)}"><button type="button" data-delbay="${i}" title="Remove bay">×</button></div>`).join('')
     +`<div class="row wide"><button type="button" id="m_addBay">+ Bay</button><button type="button" id="m_even">Even out</button></div><p class="note wide">${nb} bays · ${Math.round(R.bays.reduce((a,b)=>a+b,0)*1000)} mm total · ${n} frames</p>`)
  + sec('leanto','Lean-To / Awning',`<label class="wide" style="font-weight:600"><input type="checkbox" data-lt="enabled" data-t="chk"${R.leanto.enabled?' checked':''}> Attach lean-to awning</label>`
     +(R.leanto.enabled?`<div class="wide"><label>Attach side</label><div class="ui-seg">${[['right','Grid A (Right)'],['left','Grid B (Left)']].map(([v,nm])=>`<button type="button" data-lt="side" data-t="txt" data-val="${v}" class="${R.leanto.side===v?'on':''}">${nm}</button>`).join('')}</div></div>`
     +`<div><label>Lean-to width (mm)</label><input type="number" data-lt="width" data-t="mm" min="1500" max="10000" step="100" value="${Math.round(R.leanto.width*1000)}"></div>`
     +`<div><label>Lean-to pitch (°)</label><input type="number" data-lt="pitch" data-t="num" min="3" max="20" step="1" value="${R.leanto.pitch}"></div>`
     +`<div><label>Start bay (1–${nb})</label><input type="number" data-lt="startBay" data-t="bay1" min="1" max="${nb}" step="1" value="${R.leanto.startBay+1}"></div>`
     +`<div><label>End bay (1–${nb})</label><input type="number" data-lt="endBay" data-t="bay1" min="1" max="${nb}" step="1" value="${(R.leanto.endBay<0?nb-1:R.leanto.endBay)+1}"></div>`
     +`<p class="note wide">Adds C3 outer columns, R3 rafters, P2 purlins, F2 footings and lean-to roof cladding in both 3D and 2D drawings.</p>`:'<p class="note wide">Enable to add a parametric single-slope lean-to on Grid A or Grid B.</p>'))
  + sec('members','Members',secMatrix('col','Columns',ss.col,R.col,uOf('col'),R)+secMatrix('raf','Rafters',ss.raf,R.raf,uOf('raf'),R)+(R.endposts&&R.W>6?secMatrix('postIndex','End-wall posts',ss.col,R.postIndex,uOf('post'),R):'')+secMatrix('gir','Girts',ss.gir,R.gir,uOf('gir'),R)+secMatrix('pur','Purlins',ss.pur,R.pur,uOf('pur'),R)
     +chk('eaves','Dedicated eaves C-section purlins (both sides)',R)+(R.eaves?secMatrix('eaveIndex','Eaves section',EAVE_LIST,R.eaveIndex,undefined,R):'')
     +numMM('gsp','Girt spacing, max (mm)',.7,2,50,R)+numMM('psp','Purlin spacing, max (mm)',.7,2,50,R)
     +`<div class="wide"><label>Portal frames: single C or back-to-back pair</label><div class="row" style="margin:4px 0 6px"><button type="button" data-fp="ends">Ends single</button><button type="button" data-fp="single">All single</button><button type="button" data-fp="double">All pairs</button></div>${frameRows}<p class="note">A pair is two identical single C sections placed web to web. A single C opens toward the rear.</p></div>`
     +chk('gableflush','End-wall girts recessed flush with outside column face',R)+chk('endposts','End wall posts',R)+chk('connections','Show 3D brackets, base cleats, bolts & stitch bolts',R)+chk('flyBraces','Show 3D/2D column & rafter fly braces',R)
     +`<p class="note wide">Metalcraft MC C sections for the portals and posts, MS Top Hats for the purlins and girts.</p>`)
  + sec('plan','Plan — click a wall',`<div class="wplan wide" id="mPlan">${wallPlanSVG(R)}</div><p class="note wide">${planSummary(R)}</p>`)
  + sec('bayclad','Per-bay wall enclosure (Full / Half / Open)',`<div class="wide"><div class="wb-grid"><b>Bay</b><b>Left (B)</b><b>Right (A)</b><b>Ends</b>${R.bays.map((_,i)=>{
      const mk=(w,b)=>{const cur=(R.wallBayMode&&R.wallBayMode[w+'-'+b])||'full';return`<div class="ui-seg">${[['full','Full'],['half','½'],['open','Open']].map(([v,lb])=>`<button type="button" data-wbm="${w}-${b}" data-val="${v}" class="${cur===v?'on':''}">${lb}</button>`).join('')}</div>`};
      const endCtl=i===0?mk('front',0):i===nb-1?mk('rear',0):'<span class="note">—</span>';
      return`<span>B${i+1}${i===0?' (Front)':i===nb-1?' (Rear)':''}</span>${mk('left',i)}${mk('right',i)}${endCtl}`;
    }).join('')}</div><p class="note" style="margin-top:6px">Open bays leave the bay unclad (e.g. open-front implement bays); half clads to half eave height. Clash checker warns if strap bracing crosses an open bay.</p></div>`)
  + sec('doors','PA doors',opCards('doors','door','PA door')+`<div class="row wide"><button type="button" data-opadd="doors">+ Add PA door</button></div><p class="note wide">Each door has independent wall, bay, size and offset. MC100 framing aligns with the external girt face.</p>`)
  + sec('rollers','Roller doors',opCards('rollers','roller','Roller door')+`<div class="row wide"><button type="button" data-opadd="rollers">+ Add roller door</button></div><p class="note wide">Clear opening dimensions; MC100 jambs and schematic header only. No engineered lintel or door hardware.</p>`)
  + sec('found','Foundations &amp; slab',fchk('show','Show F1 pad footings')+fchk('showSlab','Show concrete slab')+fnum('slab','Slab thickness (mm)',75,500,10)
     +fnum('pad','F1 — footing width (mm)',300,3000,50)+fnum('depth','F1 — footing depth below datum (mm)',200,3000,50)
     +`<div class="wide"><label>F1 — footing shape</label><div class="ui-seg">${SHARED_OPTIONS.shape.map(([v,nm])=>`<button type="button" data-f="shape" data-t="txt" data-val="${v}" class="${F.shape===v?'on':''}">${nm}</button>`).join('')}</div></div>`+`<label class="wide" style="font-weight:600"><input type="checkbox" data-eb="enabled" data-t="chk"${R.edgeBeam.enabled?' checked':''}> Thickened perimeter concrete edge beam</label>`+(R.edgeBeam.enabled?`<div><label>Edge beam width (mm)</label><input type="number" data-eb="width" data-t="num" min="150" max="800" step="25" value="${R.edgeBeam.width}"></div><div><label>Edge beam depth (mm)</label><input type="number" data-eb="depth" data-t="num" min="150" max="1000" step="25" value="${R.edgeBeam.depth}"></div>`:'')+`<p class="note wide">Slab edges align with external girt faces. Thickened edge beam is drawn in 3D, Longitudinal Section S2, Anchor Bolt Plan, and Detail D3 (1:10).</p>`)
  + sec('windows','Windows',opCards('windows','window','Window')+`<div class="row wide"><button type="button" data-opadd="windows">+ Add window</button></div><p class="note wide">Each window has independent wall, bay, size, sill height and offset.</p>`)
  + sec('clad','Cladding',segRow('roofCladding','Roof cladding',SHARED_OPTIONS.roofCladding,R,true)+segRow('wallCladding','Wall cladding',SHARED_OPTIONS.wallCladding,R,true)+chk('bargeFlashing','Show perimeter barge / edge flashing (all four roof edges)',R)+chk('gutters','Show eaves gutters, downpipes & gable ridge cap',R)+csSwatches('roofColor','Roof colour (Colorsteel®)',R.roofColor)+csSwatches('wallColor','Wall colour (Colorsteel®)',R.wallColor)+csSwatches('trimColor','Flashings & gutters colour',R.trimColor)
     +`<p class="note wide">Corrugated is Metalcraft Corrugate (76 mm pitch, 18 mm deep, 760 cover, 8° minimum roof pitch); trapezoidal is schematic. Roof sheets sit on the purlin crown line; wall sheets sit outside the girts and leave openings clear. Cladding is drawn on the elevations and section.</p>`)
  + sec('brace','Cross bracing',chk('brace','Strap bracing — 50 × 0.95 strap, 6-14g tek screws each end',R)+(R.brace?braceGrid:'')+`<p class="note wide">Tick X-bracing for each side-wall and roof-slope bay. Straps run over the outside column face or the top rafter face, fixed with 6-14g tek screws each end and tensioned; the design check doubles them where one strap is not enough.</p>`);

  const commit=(R2,manual)=>{pushHistory();if(manual)setAuto(false);STATE.raw=stripPriv(autoApply(R2));STATE.source='settings panel';markDirty();sendSettingsToModel();render()};
  const lockL=R2=>{if(R2.overallLock)R2.overallTargetL=Math.round(overallDims(R2).length)};
  const applyModelKey=(k,t,rawVal)=>{const R2=modelR(),man=MEMBER_KEYS.includes(k);
    let v=t==='num'?+rawVal:t==='mm'?+rawVal/1000:rawVal;if((t==='num'||t==='mm')&&!Number.isFinite(v))return buildForm();
    R2[k]=v;
    if(k==='type'){const std=STD_PITCH[v==='skillion'?'skillion':'gable'];if(PORTAL||!std.some(p=>Math.abs(p-R2.pitch)<.51))R2.pitch=std.reduce((a,b)=>Math.abs(b-R2.pitch)<Math.abs(a-R2.pitch)?b:a)}
    if(k==='W'&&R2.overallLock)R2.overallTargetW=Math.round(overallDims(R2).width);
    if(k==='overallLock'&&v){const d=overallDims(R2);R2.overallTargetW=Math.round(d.width);R2.overallTargetL=Math.round(d.length)}
    commit(R2,man)};
  host.querySelectorAll('[data-k]').forEach(el=>{
    if(el.tagName==='BUTTON'){el.onclick=()=>applyModelKey(el.dataset.k,el.dataset.t,el.dataset.val);return}
    el.onchange=()=>applyModelKey(el.dataset.k,el.dataset.t,el.dataset.t==='chk'?el.checked:el.value);
  });
  host.querySelectorAll('.ui-sec-head').forEach(h=>h.onclick=()=>{const g=h.nextElementSibling;g.hidden=!g.hidden;h.querySelector('.ui-sec-chev').textContent=g.hidden?'Change ▾':'Close ▴'});
  host.querySelectorAll('button[data-sec-k]').forEach(b=>b.onclick=()=>{const R2=modelR();R2[b.dataset.secK]=+b.dataset.secI;commit(R2,MEMBER_KEYS.includes(b.dataset.secK))});
  host.querySelectorAll('[data-overall]').forEach(el=>el.onchange=()=>{const R2=modelR(),v=+el.value;if(!Number.isFinite(v)||v<=0)return buildForm();
    if(!R2.overallLock){const d=overallDims(R2);R2.overallLock=true;R2.overallTargetW=Math.round(d.width);R2.overallTargetL=Math.round(d.length)}R2[el.dataset.overall]=v;commit(R2)});
  host.querySelectorAll('[data-bay]').forEach(el=>el.onchange=()=>{const R2=modelR(),v=+el.value/1000;if(!(v>=2&&v<=9))return buildForm();R2.bays[+el.dataset.bay]=v;lockL(R2);commit(R2)});
  host.querySelectorAll('[data-delbay]').forEach(el=>el.onclick=()=>{const R2=modelR(),i=+el.dataset.delbay;if(R2.bays.length<2)return;
    R2.frames.splice(i<R2.bays.length-1?i+1:i,1);R2.bays.splice(i,1);lockL(R2);commit(R2)});
  $('m_addBay').onclick=()=>{const R2=modelR();if(R2.bays.length>=14)return;R2.frames.splice(R2.frames.length-1,0,'double');R2.bays.push(R2.bays.at(-1));lockL(R2);commit(R2)};
  $('m_even').onclick=()=>{const R2=modelR(),a=R2.bays.reduce((x,y)=>x+y,0)/R2.bays.length;R2.bays=R2.bays.map(()=>Math.round(a*10)/10);commit(R2)};
  host.querySelectorAll('button[data-frame]').forEach(el=>el.onclick=()=>{const R2=modelR();R2.frames[+el.dataset.frame]=el.dataset.val;commit(R2,true)});
  host.querySelectorAll('[data-fp]').forEach(el=>el.onclick=()=>{const R2=modelR(),m=el.dataset.fp,k=R2.frames.length;R2.frames=R2.frames.map((_,i)=>m==='single'?'single':m==='double'?'double':(i>0&&i<k-1?'double':'single'));commit(R2,true)});
  host.querySelectorAll('[data-bb]').forEach(el=>el.onchange=()=>{const R2=modelR();R2.braceBays[el.dataset.bb]=el.checked;commit(R2)});
  host.querySelectorAll('[data-f]').forEach(el=>{
    if(el.tagName==='BUTTON'){el.onclick=()=>{const R2=modelR();R2.foundation[el.dataset.f]=el.dataset.val;commit(R2,true)};return}
    el.onchange=()=>{const R2=modelR(),t=el.dataset.t;let v=t==='chk'?el.checked:t==='num'?+el.value:el.value;if(t==='num'&&!Number.isFinite(v))return buildForm();R2.foundation[el.dataset.f]=v;commit(R2,['pad','depth','shape'].includes(el.dataset.f))};
  });
  host.querySelectorAll('[data-op]').forEach(el=>{
    if(el.tagName==='BUTTON'){el.onclick=()=>{const R2=modelR(),t=el.dataset.t;R2[el.dataset.op][+el.dataset.i][el.dataset.key]=t==='num'?+el.dataset.val:el.dataset.val;commit(R2)};return}
    el.onchange=()=>{const R2=modelR(),t=el.dataset.t;let v=t==='chk'?el.checked:t==='num'?+el.value:el.value;if(t==='num'&&!Number.isFinite(v))return buildForm();R2[el.dataset.op][+el.dataset.i][el.dataset.key]=v;commit(R2)};
  });
  host.querySelectorAll('[data-oprm]').forEach(el=>el.onclick=()=>{const R2=modelR();R2[el.dataset.oprm].splice(+el.dataset.i,1);commit(R2)});
  wirePlan($('mPlan'),()=>modelR(),commit);
  host.querySelectorAll('[data-lt]').forEach(el=>{
    const applyLT=(k,t,val)=>{const R2=modelR();R2.leanto[k]=t==='chk'?val:t==='mm'?+val/1000:t==='bay1'?Math.max(0,+val-1):t==='num'?+val:val;commit(R2)};
    if(el.tagName==='BUTTON')el.onclick=()=>applyLT(el.dataset.lt,el.dataset.t,el.dataset.val);
    else el.onchange=()=>applyLT(el.dataset.lt,el.dataset.t,el.dataset.t==='chk'?el.checked:el.value);
  });
  host.querySelectorAll('button[data-wbm]').forEach(b=>b.onclick=()=>{const R2=modelR();R2.wallBayMode[b.dataset.wbm]=b.dataset.val;commit(R2)});
  host.querySelectorAll('[data-eb]').forEach(el=>el.onchange=()=>{const R2=modelR(),t=el.dataset.t;R2.edgeBeam[el.dataset.eb]=t==='chk'?el.checked:+el.value;commit(R2)});
  host.querySelectorAll('[data-opadd]').forEach(el=>el.onclick=()=>{const R2=modelR(),k=el.dataset.opadd;R2[k].push(clone(OPEN_DEF[k==='doors'?'door':k==='windows'?'window':'roller']));
    const d=host.querySelector(`details[data-sec="${k}"]`);if(d)d.open=true;commit(R2)});
}
const DOC_KEY='cold-rolled-drawings-doc-v1';
const DOCF=[['client','Client','txt'],['job','Job number','txt'],['clientEmail','Client email','txt'],['clientPhone','Client phone','txt'],['site','Site address','txt','wide'],
  ['designedBy','Designed by','txt'],['drawnBy','Drawn by','txt'],['checkedBy','Checked / approved by','txt'],['prefix','Drawing No prefix','txt'],['north','North (° clockwise from up)','num'],
  ['textSize','Annotation text','sel',[['2.0','2.0 mm (standard)'],['2.5','2.5 mm (large)'],['3.0','3.0 mm (extra large)']]],['revisions','Revisions','area','wide']];
const CUTF=[['maxPiece','Longest piece — container limit (mm)','num'],['kerf','Saw kerf (mm)','num'],['stock','Stock lengths for locally bought steel (mm)','txt','wide']];
function loadDoc(){let d={};try{d=JSON.parse(localStorage.getItem(DOC_KEY)||'{}')||{}}catch(e){}return{...DOC_DEFAULTS(),...d}}
function buildTypList(){const host=$('typList');if(!host)return;const on=new Set(STATE.doc.typSheets||[]);
  host.innerHTML=(HAS_DETAILS?'<div style="margin-bottom:4px">Connection details for the columns, pitch and frame type are added automatically. Typical details:</div>':'Standard details not loaded.')
    +TYPICAL_KEYS.map(k=>`<label style="display:block;font-weight:400;margin:1px 0"><input type="checkbox" data-typ="${esc(k)}"${on.has(k)?' checked':''}> ${esc(DETAIL_SHEETS[k].title.replace(/^TYPICAL DETAILS — /,''))}</label>`).join('');
  host.querySelectorAll('[data-typ]').forEach(el=>el.onchange=()=>{const set=new Set(STATE.doc.typSheets||[]);el.checked?set.add(el.dataset.typ):set.delete(el.dataset.typ);
    STATE.doc={...STATE.doc,typSheets:TYPICAL_KEYS.filter(k=>set.has(k))};saveDoc();markDirty();render()})}
function saveDoc(){try{localStorage.setItem(DOC_KEY,JSON.stringify(STATE.doc))}catch(e){}}
const SITEF=[['windRegion','Wind region','sel',[['A','A1–A7 (most of NZ)'],['W','W (Wellington)']]],['desTC','Terrain category','sel',[['TC1','TC1 — open water, flat treeless plains'],['TC2','TC2 — open farmland, few obstructions'],['TC2.5','TC2.5 — farmland with scattered trees'],['TC3','TC3 — suburban, many obstructions'],['TC4','TC4 — city centre']]],
  ['desMt','Topographic multiplier Mt','num'],['desMlee','Lee multiplier Mlee','num'],
  ['desIL','Importance level','sel',[['1','IL1 — low consequence (e.g. farm shed)'],['2','IL2 — normal'],['3','IL3 — high consequence']]],['desDominant','Dominant opening','sel',[['auto','Yes when there are roller doors'],['yes','Yes'],['no','No — doors wind-rated, closed in storms']]],
  ['desSg','Ground snow load sg (kPa, 0 = none)','num']];
const DESF=[['desGroof','Roof dead load: cladding, services (kPa)','num'],['desQ','Roof live load (kPa)','num'],['desBearing','Ground: ultimate bearing capacity (kPa)','num']];
const DESM=[['desBase','Column bases','sel',[['pinned','Pinned (base cleats)'],['fixed','Fixed (specific design)']]],['desLapped','Purlins and girts','sel',[['single','Single span'],['lapped','Lapped over the portals']]],
  ['desFlyCol','Column fly braces: every … girt','sel',[['1','every girt'],['2','every 2nd girt'],['3','every 3rd girt'],['99','none']]],['desFlyRaf','Rafter fly braces: every … purlin','sel',[['1','every purlin'],['2','every 2nd purlin'],['3','every 3rd purlin'],['99','none']]],
  ['desSwayLim','Eave sway limit (SLS wind): H /','num'],['desVertLim','Rafter deflection limit: span /','num']];
const SHORT_PILL={
  'A':['A1–A7','Most NZ'],'W':['W','Wellington'],
  'TC1':['TC1','Open'],'TC2':['TC2','Farm'],'TC2.5':['TC2.5','Trees'],'TC3':['TC3','Suburb'],'TC4':['TC4','City'],
  '1':['IL1','Farm'],'2':['IL2','Normal'],'3':['IL3','High'],
  'auto':['Auto','Rollers'],'yes':['Yes','Open'],'no':['No','Closed'],
  'pinned':['Pinned','Cleats'],'fixed':['Fixed','SED'],
  'single':['Single','Per bay'],'lapped':['Lapped','Over frame'],
  '99':['None','']
};
function buildDocForm(id='docform',list=DOCF,px='d_'){
  $(id).innerHTML=list.map(([k,l,t,x])=>{const eid=px+k,cls=x==='wide'?' class="wide"':'';
    if(t==='chk')return`<label${cls} style="font-weight:500"><input type="checkbox" id="${eid}"> ${l}</label>`;
    if(t==='sel'&&x.length<=5){
      const cur=STATE.doc[k]??x[0][0],useShort=!k.startsWith('desFly')&&k!=='textSize';
      const opts=x.map(([v,full])=>{const s=useShort&&SHORT_PILL[String(v)];return[v,s?s[0]:full.replace(/^every /,'').replace(/ \(.*\)$/,''),s?s[1]:'',full]});
      const curDesc=(x.find(([v])=>String(v)===String(cur))||['',''])[1];
      return`<div class="wide"><label>${l}</label><input type="hidden" id="${eid}" value="${esc(cur)}"><div class="ui-seg" data-seg-for="${eid}">${opts.map(([v,lb,sub,tip])=>`<button type="button" data-val="${esc(v)}" title="${esc(tip)}" class="${String(v)===String(cur)?'on':''}">${esc(lb)}${sub?`<small>${esc(sub)}</small>`:''}</button>`).join('')}</div><div class="note" data-seg-note="${eid}" style="margin-top:2px">${esc(curDesc)}</div></div>`;
    }
    const ctl=t==='sel'?`<select id="${eid}">${x.map(([v,n])=>`<option value="${v}">${n}</option>`).join('')}</select>`:t==='area'?`<textarea id="${eid}" spellcheck="false"></textarea>`:`<input type="${t==='num'?'number':'text'}" id="${eid}">`;
    return`<div${t==='sel'?'':cls}><label for="${eid}">${l}</label>${ctl}</div>`}).join('');
  for(const [k,,t,x] of list){const el=$(px+k);if(!el)continue;if(t==='chk')el.checked=!!STATE.doc[k];else el.value=STATE.doc[k]??'';
    const commitDoc=()=>{let v=t==='chk'?el.checked:el.value;if(t==='num'){v=+v;if(!isFinite(v))return}STATE.doc={...STATE.doc,[k]:v};saveDoc();markDirty();
      if(/^des|^windRegion$/.test(k)&&STATE.doc.autoSize!==false){STATE.raw=stripPriv(autoApply(modelR()));sendSettingsToModel()}render()};
    el.addEventListener('change',commitDoc);
    const seg=$(id).querySelector(`[data-seg-for="${px+k}"]`);
    if(seg)seg.querySelectorAll('button').forEach(b=>b.onclick=()=>{el.value=b.dataset.val;seg.querySelectorAll('button').forEach(o=>o.classList.toggle('on',o===b));
      const note=$(id).querySelector(`[data-seg-note="${px+k}"]`),hit=x.find(([v])=>String(v)===String(el.value));if(note&&hit)note.textContent=hit[1];commitDoc()})}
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
function fromModel(o){return stripPriv(clone(o))}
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
    renderDesign(out);renderParts(out);showAuto();renderQuote();if(PORTAL)renderSend();
    $('warn').innerHTML=out.warnings.map(w=>`<div class="warnitem">${esc(w)}</div>`).join('');
    $('dlall').disabled=!out.svgs?.length;$('prall').disabled=!out.svgs?.length;
    $('dxfAll').disabled=!out.dxfs?.length;
    const host=$('sheets');host.innerHTML='';
    out.svgs?.forEach((svg,i)=>{
      const card=document.createElement('section');card.className='sheet';
      const sheet=out.sheets[i],names=sheet.name;
      const selected=STATE.scales[sheet.scaleId]||'auto',scaleSel=sheet.scale&&!sheet.detail?`<select aria-label="Scale for ${esc(names)}" data-scale="${esc(sheet.scaleId)}"><option value="auto" ${selected==='auto'?'selected':''}>Auto</option><option value="1:50" ${selected==='1:50'?'selected':''}>1:50</option><option value="1:100" ${selected==='1:100'?'selected':''}>1:100</option></select>`:'';
      card.innerHTML=`<header><b>${esc(sheet.dwg)}</b><span>${esc(names)} · ${sheet.scale?'1:'+sheet.scale:sheet.scaleId==='3d'?'not to scale':sheet.scaleId==='title'?'title page':'schedules'} · ${sheet.sizeKey}</span>${scaleSel}<div><button data-dl="${i}">SVG</button>${out.dxfs[i]?`<button data-dxf="${i}" title="Paper-space DXF">DXF</button>`:''}${out.dxfs11&&out.dxfs11[i]?`<button data-dxf11="${i}" title="1:1 real-world mm Model-Space CAD DXF">1:1 DXF</button>`:''}<button data-pr="${i}">Print / PDF</button></div></header><div class="svgwrap" data-i="${i}" title="Click to view full screen">${svg.replace(/ width="[\d.]+mm" height="[\d.]+mm"/,'')}</div>`;
      host.appendChild(card)});
    renderClashes(out);renderSplit2D(out);
    applyZoom();if(!$('dlWorkspace').hidden)dlSummary();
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
/* =====================================================================
   DESIGNER UI — layout and workflow shared with the Timber Pole Shed Designer:
   step tabs, clickable wall plan, new-job pop-ups, company logo, sheet viewer,
   Downloads page, and the 3D model generator built into this file.
   ===================================================================== */
const APP_VERSION='2026.12.0 CAD Studio';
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
document.addEventListener('click',e=>{const b=$('wpMenu');if(b&&b.style.display==='block'&&!b.contains(e.target))b.style.display='none'});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){const b=$('wpMenu');if(b)b.style.display='none'}});

/* ---- step tabs: show one group of settings at a time (3D Model page and Drawings page) ---- */
function makeSteps(px,tab,T){const sp=$('sidePanel'),brand=sp.querySelector('.brand');
  const tabs=document.createElement('div');tabs.className='steps';tabs.id=px+'Tabs';tabs.innerHTML=T.map((t,i)=>`<button type="button" data-k="${t[0]}" title="${esc(t[2])}"><b>${i+1}</b><span>${esc(t[1])}</span></button>`).join('');
  const hd=document.createElement('div');hd.className='step-head';hd.id=px+'Head';const nav=document.createElement('div');nav.className='step-nav';nav.id=px+'Nav';
  (px==='pt'?brand:$('ptHead')).after(tabs);tabs.after(hd);sp.appendChild(nav);
  let cur=T[0];const on=()=>document.body.classList.contains(tab)||(tab==='tab-model'&&document.body.classList.contains('tab-split')),cls=px+'-show',solo=px+'-solo';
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
  if(PORTAL){STEPS.model=makeSteps('pt','tab-model',[
    ['job','Details','Your details','Your contact details and the site address. Save your design to come back to it later.',['#contactSec','#sidePanel>details.job']],
    ['size','Size','Size & bays','Roof type, span, eave height and pitch, and the bays along the shed.',[sec('geo'),sec('bays')]],
    ['walls','Walls','Walls & openings','Click a wall on the plan to add a roller door, PA door or window, then set its size and position.',[sec('plan'),sec('rollers'),sec('doors'),sec('windows')]],
    ['clad','Cladding','Cladding','Roof and wall cladding.',[sec('clad')]],
    ['send','Price & send','Price & send','Your indicative price — then send the design to us to engineer for your site and confirm.',['#sendSec']]]);return}
  STEPS.model=makeSteps('pt','tab-model',[
    ['job','Job & site','Job & site','Saved jobs, the project and title block, and the site and design loads.',['#sidePanel>details.job','#projSec','#siteSec']],
    ['size','Size','Size & bays','Roof type, span, eave height and pitch, the bays along the shed and the overall slab footprint.',[sec('geo'),sec('bays'),sec('leanto'),sec('dims')]],
    ['walls','Walls','Walls, openings & bracing','Click a wall bay or end wall on the plan to add a roller door, PA door or window and set its size and offset; then the cross bracing.',[sec('plan'),sec('bayclad'),sec('rollers'),sec('doors'),sec('windows'),sec('brace')]],
    ['clad','Cladding','Cladding, slab & footings','Roof and wall cladding, the concrete slab and the F1 pad footings under the portal columns.',[sec('clad'),sec('found')]],
    ['members','Members','Steel members','Sized for the openings, cladding and loads: size them automatically, or pick the portal columns and rafters, girts, purlins, end-wall posts and frame type.',['#desMem',sec('members')]],
    ['qc','QC','Design check','Every member checked to AS/NZS 1170 and AS/NZS 4600 on every change, with the design basis and the calc pack.',['#qcPanel']]]);
  STEPS.draw=makeSteps('dt','tab-draw',[
    ['sheets','Sheets','Sheets','Sheet size, the section and the preview zoom. The design-check result shows at the top.',['#dtSheets']],
    ['parts','Parts','Parts list','The kitset bill of materials: part marks, cut lengths, holes, brackets and fixings — the order for the manufacturer.',['#dtParts']],
    ['quote','Quote','Quote & pricing','The client quote and the priced materials, from the parts list and a cladding take-off, with your price list and margin.',['#dtQuote']]]);
}
const STEPS={};

/* ---- company logo: built-in default or one loaded on this computer; panel and sheet title blocks ---- */
const BRAND_LOGO='data:image/png;base64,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',LOGO_KEY='crCompanyLogo';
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

/* ---- app tabs, the slide-in settings panel (tablets / phones) and the Downloads page ---- */
function showTab(id){document.querySelectorAll('.app-tabs [data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===id));
  document.querySelectorAll('.workspace').forEach(w=>w.hidden=!(w.id===id||(id==='splitWorkspace'&&w.id==='modelWorkspace')));
  const b=document.body.classList;b.toggle('tab-model',id==='modelWorkspace');b.toggle('tab-split',id==='splitWorkspace');b.toggle('tab-draw',id==='drawWorkspace');b.toggle('tab-dl',id==='dlWorkspace');b.toggle('tab-inbox',id==='inboxWorkspace');if(id==='inboxWorkspace')ibRender();if(id==='splitWorkspace'){renderSplit2D(STATE.out);requestAnimationFrame(()=>{try{$('modelFrame').contentWindow.postMessage({type:'cr-shed-resize'},'*')}catch(e){}})}
  if(id==='modelWorkspace')requestAnimationFrame(()=>{try{$('modelFrame').contentWindow.postMessage({type:'cr-shed-resize'},'*')}catch(e){}});
  if(id==='drawWorkspace')requestModelSnapshot();     // picks up any change of view made on the 3D tab
  if(id==='dlWorkspace')dlSummary()}
function initShell(){const av=$('appVersion');if(av)av.textContent=APP_VERSION;   // the client version replaces the subtitle that holds it
  document.querySelectorAll('.app-tabs [data-tab]').forEach(b=>b.addEventListener('click',()=>showTab(b.dataset.tab)));
  const open=v=>{document.body.classList.toggle('panel-open',v);$('menuBtn').setAttribute('aria-expanded',String(v))};
  $('menuBtn').onclick=()=>open(!document.body.classList.contains('panel-open'));$('backdrop').onclick=()=>open(false);$('panelClose').onclick=()=>open(false);
  $('newJobTop').onclick=()=>{showTab('modelWorkspace');openWizard()};
  $('dlCalc').onclick=()=>printCalcPack();$('dlPartsCsv').onclick=()=>downloadPartsCsv();$('dlPartsPdf').onclick=()=>printParts();$('dlSave').onclick=()=>saveJob(false);$('dlSaveAs').onclick=()=>saveJob(true);$('dlOpen').onclick=openJob}
function dlSummary(){const o=STATE.out;$('dlSummary').innerHTML=o&&o.sheets?`<b>${esc(JOB.name||jobName())}</b> · ${o.sheets.length} sheets · ${esc([...new Set(o.sheets.map(s=>s.sizeKey))].join(', '))} landscape`:''}

/* ---- the 3D model generator is built into this file (see build.py); src/app.html on its own loads generator.html beside it ---- */
function loadGenerator(){const f=$('modelFrame'),src=document.getElementById('genSrc');let html=null;
  try{const t=src&&src.textContent.trim();if(t&&t[0]==='"')html=JSON.parse(t)}catch(e){}   // a JSON string once build.py has filled it in
  if(html)f.srcdoc=html;else f.src='generator.html'}

/* =====================================================================
   NEW JOB POP-UPS — 1 job & site · 2 geometry & bays · 3 walls & openings · 4 cladding & slab
   ===================================================================== */
const WIZ={R:null,doc:null,sel:null};
const WIZ_IDS=['loadsScreen','geomScreen','wallsScreen','cladScreen'],wizUp=()=>WIZ_IDS.some(id=>!$(id).hidden);
const wizShow=id=>{for(const k of WIZ_IDS)$(k).hidden=k!==id;document.body.classList.toggle('wiz-up',!!id)};
const WZ_PORTAL=[['project','Name for this shed','txt','wide','e.g. Implement shed'],['site','Site address','txt','wide','e.g. 123 Main Road, Darfield'],['client','Your name','txt'],['clientPhone','Phone','txt'],['clientEmail','Email','txt','wide']];
const WZ_PROJ=[['project','Project name (title block)','txt','wide','e.g. Implement shed — Smith'],['site','Site address (title block)','txt','wide','e.g. 123 Main Road, Darfield'],['client','Client','txt'],['job','Job number','txt'],
  ['designedBy','Designed by','txt'],['drawnBy','Drawn by','txt'],['checkedBy','Checked / approved by','txt'],['issue','Issue (revision A)','list','wide',['PRELIMINARY ISSUE','FOR CLIENT REVIEW','BUILDING CONSENT','FOR CONSTRUCTION']]];
function fieldsHTML(list,vals,px){return list.map(([k,l,t,x,y])=>{const id=px+k,w=x==='wide'?' class="wide"':'',v=vals[k]??'';
  if(t==='chk')return`<label class="wide" style="font-weight:500"><input type="checkbox" id="${id}"${v?' checked':''}> ${esc(l)}</label>`;
  if(t==='sel'&&x.length<=5)return`<div class="wide"><label>${esc(l)}</label><input type="hidden" id="${id}" value="${esc(v)}"><div class="ui-seg">${x.map(([a,b])=>{const s=SHORT_PILL[String(a)];const lb=s?s[0]:b.replace(/ \(.*\)$/,'');const sub=s?s[1]:'';return`<button type="button" onclick="const h=this.parentElement.previousElementSibling;h.value=this.dataset.v;this.parentElement.querySelectorAll('button').forEach(o=>o.classList.toggle('on',o===this))" data-v="${esc(a)}" title="${esc(b)}" class="${String(a)===String(v)?'on':''}">${esc(lb)}${sub?`<small>${esc(sub)}</small>`:''}</button>`}).join('')}</div></div>`;
  if(t==='sel')return`<div><label for="${id}">${esc(l)}</label><select id="${id}">${x.map(([a,b])=>`<option value="${esc(a)}"${String(a)===String(v)?' selected':''}>${esc(b)}</option>`).join('')}</select></div>`;
  if(t==='list')return`<div${w}><label for="${id}">${esc(l)}</label><input type="text" id="${id}" list="${id}L" value="${esc(v)}"><datalist id="${id}L">${y.map(o=>`<option value="${esc(o)}">`).join('')}</datalist></div>`;
  return`<div${w}><label for="${id}">${esc(l)}</label><input type="${t==='num'?'number':'text'}" id="${id}" value="${esc(v)}"${y?` placeholder="${esc(y)}"`:''}></div>`}).join('')}
function readFields(list,px){const o={};for(const [k,,t] of list){const el=$(px+k);if(!el)continue;o[k]=t==='chk'?el.checked:t==='num'?+el.value:el.value}return o}
function openWizard(){
  const keep=[...QUOTE_ORG,'prefix','designedBy','drawnBy','checkedBy','north','textSize','stock','kerf','maxPiece','windRegion','desMt','desMlee','desSg','desDominant','desIL','desTC','desGroof','desQ','desBearing','desBase','desLapped','desFlyCol','desFlyRaf','desSwayLim','desVertLim'],doc=DOC_DEFAULTS();
  for(const k of keep)if(STATE.doc&&STATE.doc[k]!==undefined)doc[k]=STATE.doc[k];doc.project='';
  WIZ.doc=doc;WIZ.R=stripPriv(normalise(clone(FACTORY)));WIZ.sel=null;
  $('loadsWarn').hidden=!JOB.dirty;
  $('wzProj').innerHTML=fieldsHTML(PORTAL?WZ_PORTAL:WZ_PROJ,{...doc,issue:'PRELIMINARY ISSUE'},'wp_');$('wzSite').innerHTML=PORTAL?'':fieldsHTML(SITEF,doc,'ws_');$('wzSite').previousElementSibling.hidden=PORTAL;
  wizShow('loadsScreen');setTimeout(()=>$('wp_project').focus(),30)}
function wizGeo(){const R=WIZ.R,od=overallDims(R),L=R.bays.reduce((a,b)=>a+b,0);
  $('wzGeo').innerHTML=`<div><label for="wg_type">Roof</label><select id="wg_type">${opt(SHARED_OPTIONS.type,R.type)}</select></div>
   <div><label for="wg_W">Span, portal centrelines (mm)</label><input type="number" id="wg_W" min="4000" max="30000" step="100" value="${Math.round(R.W*1000)}"></div>
   <div><label for="wg_H">Eave height (mm)</label><input type="number" id="wg_H" min="2400" max="8000" step="50" value="${Math.round(R.H*1000)}"></div>
   <div><label for="wg_pitch">Roof pitch (°)</label>${PORTAL?`<select id="wg_pitch">${opt(STD_PITCH[R.type==='skillion'?'skillion':'gable'].map(v=>[v,v+'°']),R.pitch)}</select>`:`<input type="number" id="wg_pitch" min="3" max="30" step="1" value="${R.pitch}">`}</div>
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
  $('loadsGo').onclick=()=>{WIZ.doc={...WIZ.doc,...readFields(PORTAL?WZ_PORTAL:WZ_PROJ,'wp_'),...(PORTAL?{}:readFields(SITEF,'ws_'))};WIZ.doc.project=(WIZ.doc.project||'').toUpperCase();wizGeo();wizShow('geomScreen')};
  $('geomBack').onclick=()=>wizShow('loadsScreen');$('geomGo').onclick=()=>{wizWalls();wizShow('wallsScreen')};
  $('wallsBack').onclick=()=>{wizGeo();wizShow('geomScreen')};$('wallsGo').onclick=()=>{wizClad();wizShow('cladScreen')};
  $('cladBack').onclick=()=>{wizReadClad();wizWalls();wizShow('wallsScreen')};$('cladGo').onclick=wizFinish;
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('loadsScreen').hidden&&$('wpMenu').style.display!=='block')wizShow(null)})}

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
  if(!C||C.error||C.unsupported){const msg=C&&C.unsupported?C.unsupported:C&&C.error?'The design check could not run: '+C.error:'The design check is not available.';box.innerHTML=`<div class="warnitem"><span>${esc(msg)}</span></div>`;mini.innerHTML='';return}
  const wd=C.wd,gd=C.gd,fails=C.checks.filter(c=>c.u>1);
  const pill=C.ok?'<span class="dc-pill pass">ALL CHECKS PASS</span>':`<span class="dc-pill fail">${fails.length} CHECK${fails.length>1?'S':''} NOT PASSED</span>`;
  const fmtU=c=>c.specific?'<span class="dc-pill spec" style="font-size:10px;padding:1px 7px">SED</span>':pct(c.u);
  const rows=C.checks.map(c=>`<tr><td>${esc(c.name)}<div class="dc-sub">${esc(c.sec)}</div></td><td>${c.specific?'':barOf(c.u)}<div class="dc-sub">${esc(c.where)}</div></td><td class="dc-u${c.u>1?' over':''}">${fmtU(c)}</td></tr>`).join('');
  const warnHTML=[...connWarnings(normalise(STATE.raw)),...C.warn].map(w=>{
    let btn='';
    if(/Roof edge zones.*purlins at (\d+) mm/.test(w)){const mm=+RegExp.$1;btn=`<button type="button" data-fix="psp" data-val="${mm/1000}">Set ${mm} mm</button>`}
    else if(/Wall (?:edge|corner) zones.*girts at (\d+) mm/.test(w)){const mm=+RegExp.$1;btn=`<button type="button" data-fix="gsp" data-val="${mm/1000}">Set ${mm} mm</button>`}
    else if(/dominant opening/i.test(w)){btn=`<button type="button" data-fix="domNo">Set Wind-Rated</button>`}
    return`<div class="warnitem"><span>${esc(w)}</span>${btn}</div>`;
  }).join('');
  box.innerHTML=`<div class="dc-head">${pill}<span class="note">utilisation = design action ÷ capacity</span></div><table class="dc-tab">${rows}</table>
    <div class="dc-basis"><b>Wind</b> (AS/NZS 1170.2:2021) region ${wd.region}, IL${wd.il} (1/${wd.Rwu}), ${wd.tc}, h ${wd.h.toFixed(2)} m: V<sub>des</sub> ${wd.vdu.toFixed(1)} m/s → q<sub>u</sub> ${wd.qu.toFixed(2)} kPa (SLS ${wd.qs.toFixed(2)}).
      C<sub>pi</sub> ${wd.cpi.max>=0?'+':''}${wd.cpi.max} / ${wd.cpi.min}${wd.dom?' (dominant opening)':''}.<br><b>Snow</b> s<sub>g</sub> ${gd.sg.toFixed(2)} kPa → roof ${gd.s.toFixed(2)} kPa. <b>Dead</b> ${gd.gRoof.toFixed(2)} kPa + self weight. <b>Live</b> ${gd.q.toFixed(2)} kPa.</div>
    ${warnHTML}`;
  box.querySelectorAll('[data-fix]').forEach(b=>b.onclick=()=>{
    const f=b.dataset.fix;
    if(f==='domNo'){STATE.doc={...STATE.doc,desDominant:'no'};saveDoc();buildDocForm('siteform',SITEF);if(STATE.doc.autoSize!==false)STATE.raw=stripPriv(autoApply(modelR()))}
    else{const R2=modelR();R2[f]=+b.dataset.val;STATE.raw=stripPriv(autoApply(R2))}
    markDirty();sendSettingsToModel();render();
  });
  const badge=$('dtBadge');if(badge)badge.innerHTML=`<div class="dc-head" style="margin:0 0 6px">${pill}<button type="button" id="dtQc" style="padding:3px 9px;font-size:12px">Design check →</button></div>`;
  const q=$('dtQc');if(q)q.onclick=()=>{showTab('modelWorkspace');if(STEPS.model)STEPS.model.go('qc')};
  mini.innerHTML=`<div class="dc-head" style="margin-top:10px">${pill}</div><table class="dc-tab">${C.checks.filter(c=>['col','raf','conn','pur','gir','post','foot','sway'].includes(c.k)).map(c=>`<tr><td>${esc(c.name)}</td><td>${c.specific?'':barOf(c.u)}</td><td class="dc-u${c.u>1?' over':''}">${fmtU(c)}</td></tr>`).join('')}</table><p class="note">Full results and warnings are under QC.</p>`;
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
  <p class="status ${C.ok?'pass':'fail'}">${C.ok?'All checks pass.':'Not all checks pass: '+C.checks.filter(c=>c.u>1).map(c=>esc(c.name)).join(', ')+'.'} Design aid output for review and certification by a Chartered Professional Engineer (PS1). Standard HB / APB / SED bracket bolt groups and web bearing are checked to AS/NZS 4600; non-standard pitches/depths require specific connection design.</p>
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
    ['Portal connections',C.conn&&C.conn.status==='standard'?`${esc(C.conn.marks.join(' / '))} — elastic bolt-group (Ip) & AS/NZS 4600 Cl 5.3.4 web/plate bearing check: ${esc(C.conn.gov)}`:esc(C.conn?C.conn.why:'Specific design'),C.conn&&C.conn.status==='standard'?pct(C.conn.u):'SED'],
    ['F1 pad footings',`${C.ft.pad} square × ${C.ft.dep} deep (${f1(C.ft.Wt)} kN concrete). Uplift ${f1(C.R.up)} kN ≤ 0.9 × weight; bearing (${f1(C.R.down)} kN + 1.2 × weight) ≤ ${C.ft.phi} × ${C.ft.qu} kPa × area; sliding util ${pct(C.ft.uSlide)}.${C.ft.need?` Smallest square pad that works at this depth: ${C.ft.need} mm.`:''}`,pct(C.ft.u)]])}
  <h2>7. Summary</h2>${T(['Check','Member','Utilisation','Governing'],C.checks.map(c=>[esc(c.name),esc(c.sec),pct(c.u),esc(c.where)]))}
  ${C.warn.length?`<h2>8. Notes</h2><ul>${C.warn.map(w=>`<li>${esc(w)}</li>`).join('')}</ul>`:''}
  <h2>${C.warn.length?9:8}. Limitations</h2><ul><li>Connections (knee, apex and base brackets, bolts, purlin cleats), the roof bracing and end-wall load path, and the slab are not designed here.</li><li>Wind: AS/NZS 1170.2:2021 regional speeds and multipliers (Mc = 1.0); M<sub>d</sub> = 1; site multipliers are entered or screened, and must be confirmed for the site.</li><li>Snow: the ground snow load is entered or taken from the snow zone and altitude, and must be confirmed (AS/NZS 1170.3).</li><li>Earthquake actions are not checked: for light steel sheds wind normally governs, but the engineer confirms this.</li><li>Section data and span tables: Metalcraft Roofing Structural Guide, April 2020 (two evident typographical errors corrected conservatively).</li></ul>`;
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
   <h2>Brackets, bolts, anchors and screws</h2>${T(['Group','Item','Qty'],P.hardware.map(h=>[esc(h.group),esc(h.spec),h.qty]))}
   <h2>Totals by section</h2>${T(['Section','Grade','Coating','Pieces','Metres','kg'],[...P.bySec.map(s=>[esc(s.sec),esc(s.grade),esc(s.coat),s.pieces,f1(s.m),f1(s.kg)]),['Brackets','','','','',f1(P.bracketKg)],['<b>Total</b>','','','<b>'+P.pieces+'</b>','','<b>'+f1(P.steelKg+P.bracketKg)+'</b>']])}
   <h2>Site works (not in the kitset)</h2>${T(['Item','Quantity'],[[`F1 pad footings (${P.site.pads})`,`${P.site.padM3.toFixed(2)} m³ concrete`],['Floor slab',P.site.slabM3?`${P.site.slabM3.toFixed(2)} m³ concrete`:'none']])}`;
  const css=`body{font:9.5pt/1.35 Arial,Helvetica,sans-serif;color:#111;margin:10mm}header{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #c8102e;padding-bottom:6px;margin-bottom:8px}header img{height:11mm}h1{font-size:16pt;margin:0}.sub{color:#555;font-size:9pt}h2{font-size:11.5pt;margin:14px 0 5px}table{border-collapse:collapse;width:100%;font-size:8.5pt}th{background:#f0f0ee;text-align:left}th,td{border:1px solid #d6d6d4;padding:3px 4px;vertical-align:top}tr{break-inside:avoid}small{color:#666}.sum{font-weight:600}.warn{background:#fff6e5;border:1px solid #e9cf96;padding:5px 8px;border-radius:4px}@page{size:A4 landscape;margin:0}`;
  openDoc(`Parts list — ${d.project||'shed'}`,css,body)}
function initParts(){$('partsCsv').onclick=downloadPartsCsv;$('partsPdf').onclick=printParts}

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
let PRICES=window.CR_PORTAL&&typeof PORTAL_CONFIG!=='undefined'?{...PORTAL_CONFIG.prices}:(()=>{try{return JSON.parse(localStorage.getItem(PRICE_KEY)||'{}')||{}}catch(e){return{}}})();   // the client version prices from the published config
const savePrices=()=>{if(window.CR_PORTAL)return;PRICES._updated=new Date().toISOString();try{localStorage.setItem(PRICE_KEY,JSON.stringify(PRICES))}catch(e){}};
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

/* =====================================================================
   CLIENT PORTAL, INBOX AND PACKAGES
   Client version (window.CR_PORTAL, ColdRolledShedPortal.html): the client designs the shed, sees an
   indicative price and sends it in. A send is stored in this browser's inbox (when both apps are open in
   the same browser, as on the timber pole set) and saved as a request file (.crreq) for the client to email.
   Full app: the Inbox lists requests (received here or imported from a .crreq), with status, notes,
   "open in designer", and the drawing package and kitset build package (zip) to send back.
   ===================================================================== */
const PORTAL=!!window.CR_PORTAL;
const IB_STATUS=[['new','New','#cd2027'],['review','In review','#c98a00'],['quoted','Quoted','#2f6fb0'],['accepted','Accepted','#2e6b34'],['issued','Package issued','#5a3fa0'],['closed','Closed','#777']];
const ibStatus=k=>IB_STATUS.find(s=>s[0]===k)||IB_STATUS[0];
/* ---- inbox storage: IndexedDB in this browser, shared live between open tabs ---- */
let IB_DB=null;const IB_CH=(()=>{try{return new BroadcastChannel('cr-shed-inbox')}catch(e){return null}})();
function ibDB(){return IB_DB||(IB_DB=new Promise((res,rej)=>{const r=indexedDB.open('cr-shed-inbox',1);r.onupgradeneeded=()=>{const d=r.result;if(!d.objectStoreNames.contains('jobs'))d.createObjectStore('jobs',{keyPath:'ref'})};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}))}
const idb=q=>new Promise((res,rej)=>{q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)});
async function ibStore(mode){return(await ibDB()).transaction('jobs',mode).objectStore('jobs')}
async function ibAll(){try{return(await idb((await ibStore('readonly')).getAll())).sort((a,b)=>String(b.created).localeCompare(String(a.created)))}catch(e){console.warn(e);return[]}}
async function ibGet(ref){try{return await idb((await ibStore('readonly')).get(ref))}catch(e){return null}}
async function ibPut(j){j.updated=new Date().toISOString();await idb((await ibStore('readwrite')).put(j));try{IB_CH&&IB_CH.postMessage({ref:j.ref})}catch(e){}ibRender()}
async function ibDel(ref){await idb((await ibStore('readwrite')).delete(ref));try{IB_CH&&IB_CH.postMessage({ref})}catch(e){}ibRender()}
async function ibSetStatus(ref,status,note){const j=await ibGet(ref);if(!j)return;j.status=status;(j.history??=[]).push({at:new Date().toISOString(),status,note:note||''});await ibPut(j)}
const newRef=()=>`CR-${new Date().toISOString().slice(2,10).replace(/-/g,'')}-${Math.random().toString(36).slice(2,6).toUpperCase()}`;
const fmtDate=s=>{try{return new Date(s).toLocaleString('en-NZ',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})}catch(e){return s||''}};

/* ---- a request: the job (settings, details, 3D pictures), the contact and the indicative price ---- */
function makeRequest(){const d={...DOC_DEFAULTS(),...STATE.doc},R=normalise(STATE.raw),od=overallDims(R),Q=currentQuote(),n=k=>(R[k]||[]).filter(o=>o.enabled!==false).length;
  return{app:'cold-rolled-shed-request',version:1,ref:newRef(),created:new Date().toISOString(),status:'new',
    client:{name:d.client||'',email:d.clientEmail||'',phone:d.clientPhone||''},project:d.project||'',site:d.site||'',notes:d.clientNotes||'',
    summary:`${R.type==='gable'?'Gable':'Single slope'} ${(od.width/1000).toFixed(1)} × ${(od.length/1000).toFixed(1)} m, ${(R.H*1000).toFixed(0)} eave, ${R.pitch}° · ${n('rollers')} roller, ${n('doors')} PA, ${n('windows')} window`,
    price:Q?{ex:Q.ex,inc:Q.inc}:null,job:jobData(true),history:[{at:new Date().toISOString(),status:'new',note:'Sent from the client designer'}],notes2:[]}}
async function portalSend(){const d={...DOC_DEFAULTS(),...STATE.doc};
  const miss=[!d.client&&'your name',!d.clientEmail&&!d.clientPhone&&'an email or phone number',!d.site&&'the site address'].filter(Boolean);
  if(miss.length){alert(`Please add ${miss.join(', ')} under Your details first.`);STEPS.model&&STEPS.model.go('job');return}
  const rq=makeRequest();try{await ibPut(rq)}catch(e){console.warn(e)}
  dl(`${rq.ref} ${(rq.project||'shed').replace(/[\\/:*?"<>|]+/g,'-')}.crreq`,JSON.stringify(rq),'application/json');
  const to=d.companyEmail||'',sub=`Shed design ${rq.ref}${rq.project?' — '+rq.project:''}`,body=`Hi,\n\nPlease find my shed design attached (${rq.ref}.crreq).\n\n${rq.summary}\nSite: ${rq.site}\nIndicative price: ${rq.price?money(rq.price.inc)+' incl. GST':'—'}\n\n${rq.notes?'Notes: '+rq.notes+'\n\n':''}${rq.client.name}\n${rq.client.phone}\n${rq.client.email}`;
  STATE.lastSent=rq.ref;renderSend();
  setTimeout(()=>{location.href=`mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(sub)}&body=${encodeURIComponent(body)}`},600)}
function renderSend(){const host=$('sendBody');if(!host)return;const Q=currentQuote(),d={...DOC_DEFAULTS(),...STATE.doc};
  host.innerHTML=`${Q?`<div class="dc-basis" style="font-size:13px"><b>Indicative price ${money(Q.inc)} incl. GST</b><br>${money(Q.ex)} + GST · kitset delivered to site, engineered for your site. Subject to confirmation of the site and the engineering.</div>`:''}
   <div class="row"><button type="button" id="pIndic">Indicative price (PDF)</button></div>
   <button type="button" id="pSend" class="primary" style="width:100%;margin-top:10px;font-size:15px;padding:11px">Send my design to ${esc(d.companyName||'us')}</button>
   <p class="note">Sending saves a design file (.crreq) and opens an email to ${esc(d.companyEmail||'us')} — attach the file and send. We check the engineering for your site and come back with the confirmed quote, drawings and kitset details.</p>
   ${STATE.lastSent?`<div class="dc-basis">Sent as <b>${esc(STATE.lastSent)}</b>. If the email did not open, email the downloaded .crreq file to ${esc(d.companyEmail||'us')}.</div>`:''}`;
  $('pIndic').onclick=()=>printClientQuote({indicative:true});$('pSend').onclick=portalSend}

/* ---- inbox page ---- */
const IB={filter:'all',open:null};
async function ibRender(){const host=$('ibPage');if(!host)return;const jobs=await ibAll(),badge=$('inboxBadge'),nNew=jobs.filter(j=>j.status==='new').length;
  if(badge){badge.hidden=PORTAL||!nNew;badge.textContent=nNew}
  if(document.getElementById('inboxWorkspace').hidden)return;
  const list=IB.filter==='all'?jobs:jobs.filter(j=>j.status===IB.filter);
  const pill=k=>{const s=ibStatus(k);return`<span class="ib-pill" style="background:${s[2]}">${esc(s[1])}</span>`};
  host.innerHTML=`<div class="ib-head"><h2>${PORTAL?'My designs':'Inbox'}</h2><p class="note">${PORTAL?'Designs you have sent from this browser.':'Shed designs sent in by clients — received in this browser, or imported from the .crreq file a client emailed.'}</p></div>
   ${PORTAL?'':`<div class="ib-bar"><button type="button" data-f="all" class="${IB.filter==='all'?'on':''}">All <span>${jobs.length}</span></button>${IB_STATUS.map(([k,n])=>`<button type="button" data-f="${k}" class="${IB.filter===k?'on':''}">${esc(n)} <span>${jobs.filter(j=>j.status===k).length}</span></button>`).join('')}
     <button type="button" id="ibImport" class="primary" style="margin-left:auto">Import request file…</button><input type="file" id="ibFile" accept=".crreq,.json" multiple hidden></div>`}
   ${list.length?`<table class="ib-tab"><thead><tr><th>Ref</th><th>Received</th><th>Client</th><th>Project / site</th><th>Shed</th><th class="n">Indicative</th><th>Status</th></tr></thead><tbody>${list.map(j=>`<tr class="ib-row${IB.open===j.ref?' open':''}" data-ref="${esc(j.ref)}"><td><b>${esc(j.ref)}</b></td><td>${esc(fmtDate(j.created))}</td><td>${esc(j.client?.name||'—')}</td><td>${esc(j.project||'—')}<div class="note">${esc(j.site||'')}</div></td><td class="note">${esc(j.summary||'')}</td><td class="n">${j.price?money(j.price.inc):'—'}</td><td>${pill(j.status)}</td></tr>${IB.open===j.ref?`<tr class="ib-det"><td colspan="7">${ibDetail(j)}</td></tr>`:''}`).join('')}</tbody></table>`
     :`<div class="ib-empty">${PORTAL?'Nothing sent yet — design your shed, then use Price &amp; send.':IB.filter==='all'?'No requests yet. Client designs arrive here when sent from the client designer in this browser — or import the .crreq file a client emailed.':'Nothing with this status.'}</div>`}`;
  host.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{IB.filter=b.dataset.f;ibRender()});
  host.querySelectorAll('.ib-row').forEach(r=>r.onclick=()=>{IB.open=IB.open===r.dataset.ref?null:r.dataset.ref;ibRender()});
  if($('ibImport')){$('ibImport').onclick=()=>$('ibFile').click();$('ibFile').onchange=e=>{ibImport([...e.target.files]);e.target.value=''}}
  host.querySelectorAll('[data-act]').forEach(b=>b.onclick=e=>{e.stopPropagation();ibAction(b.dataset.act,b.dataset.ref)});
  host.querySelectorAll('[data-st]').forEach(s=>s.onchange=()=>ibSetStatus(s.dataset.st,s.value,'Status changed'));
}
function ibDetail(j){const pic=j.job?.doc?.snapshot2?.url||j.job?.doc?.snapshot?.url,c=j.client||{};
  return`<div class="ib-detail">${pic?`<img src="${pic}" alt="">`:''}<div style="flex:1;min-width:260px">
    <div><b>${esc(c.name||'')}</b>${c.email?` · <a href="mailto:${esc(c.email)}">${esc(c.email)}</a>`:''}${c.phone?` · ${esc(c.phone)}`:''}</div>
    <div class="note" style="margin:2px 0 6px">${esc(j.site||'')}${j.notes?`<br><i>“${esc(j.notes)}”</i>`:''}</div>
    <div class="ib-acts"><button type="button" class="primary" data-act="open" data-ref="${esc(j.ref)}">Open in designer</button>
     ${PORTAL?`<button type="button" data-act="file" data-ref="${esc(j.ref)}">Download the design file again</button>`:`<button type="button" data-act="drawings" data-ref="${esc(j.ref)}">Drawing package (zip)</button><button type="button" data-act="kitset" data-ref="${esc(j.ref)}">Kitset build package (zip)</button><button type="button" data-act="quote" data-ref="${esc(j.ref)}">Client quote</button><button type="button" data-act="email" data-ref="${esc(j.ref)}">Email client</button>
     <label class="note" style="display:flex;gap:6px;align-items:center;margin:0">Status <select data-st="${esc(j.ref)}" style="width:auto">${IB_STATUS.map(([k,n])=>`<option value="${k}"${k===j.status?' selected':''}>${esc(n)}</option>`).join('')}</select></label>
     <button type="button" data-act="del" data-ref="${esc(j.ref)}" style="color:#a33">Delete</button>`}</div>
    ${PORTAL?'':`<div class="ib-tl">${(j.history||[]).map(h=>`<div class="ib-ev"><b>${esc(ibStatus(h.status)[1])}</b> · ${esc(fmtDate(h.at))}${h.note?` — ${esc(h.note)}`:''}</div>`).join('')}${(j.notes2||[]).map(n=>`<div class="ib-ev"><b>Note</b> · ${esc(fmtDate(n.at))}<div class="nt">${esc(n.text)}</div></div>`).join('')}</div>
    <div class="row"><input type="text" placeholder="Add a note…" id="ibNote_${esc(j.ref)}" style="flex:1"><button type="button" data-act="note" data-ref="${esc(j.ref)}">Add note</button></div>`}</div></div>`}
async function ibImport(files){let n=0;for(const f of files){try{const o=JSON.parse(await f.text());if(o.app!=='cold-rolled-shed-request'||!o.ref||!o.job)throw Error('not a shed request file');
    const had=await ibGet(o.ref);if(had&&!confirm(`${o.ref} is already in the inbox. Replace it with this file?`))continue;
    if(!had){o.status='new';(o.history??=[]).push({at:new Date().toISOString(),status:'new',note:'Imported from '+f.name})}await ibPut(o);n++}catch(e){alert(`${f.name}: ${e.message}`)}}
  if(n){IB.filter='all';ibRender()}}
async function ibOpen(ref){const j=await ibGet(ref);if(!j||!confirmLose())return false;
  loadJob(j.job,null);STATE.request=j.ref;showJob();showTab('modelWorkspace');
  if(!PORTAL&&j.status==='new')await ibSetStatus(ref,'review','Opened in the designer');return true}
async function ibAction(act,ref){const j=await ibGet(ref);if(!j)return;
  if(act==='open')return ibOpen(ref);
  if(act==='file')return dl(`${j.ref}.crreq`,JSON.stringify(j),'application/json');
  if(act==='del'){if(confirm(`Delete ${ref} from the inbox?`))ibDel(ref);return}
  if(act==='note'){const el=$('ibNote_'+ref),txt=el&&el.value.trim();if(!txt)return;(j.notes2??=[]).push({at:new Date().toISOString(),text:txt});await ibPut(j);return}
  if(act==='email'){const c=j.client||{},d={...DOC_DEFAULTS(),...STATE.doc};location.href=`mailto:${encodeURIComponent(c.email||'')}?subject=${encodeURIComponent(`Your shed design ${j.ref}${j.project?' — '+j.project:''}`)}&body=${encodeURIComponent(`Hi ${c.name||''},\n\nThank you for your shed design (${j.ref}). Please find attached the confirmed quote, the drawing package and the kitset build package.\n\nKind regards\n${d.companyName||''}`)}`;return}
  /* quote and packages are made from the job as it is in the designer, so open it first if it is not the current one */
  if(STATE.request!==ref){if(!(await ibOpen(ref)))return;await new Promise(r=>setTimeout(r,400))}
  if(act==='quote'){printClientQuote();if(j.status==='review'||j.status==='new')ibSetStatus(ref,'quoted','Client quote printed');return}
  if(act==='drawings'||act==='kitset'){await downloadPackage(act);ibSetStatus(ref,j.status==='accepted'||j.status==='issued'?'issued':j.status,`${act==='drawings'?'Drawing':'Kitset build'} package downloaded`)}}

/* ---- packages (zip): drawing package and kitset build package for the job in the designer ---- */
const CRC_T=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
const crc32=b=>{let c=0xFFFFFFFF;for(let i=0;i<b.length;i++)c=CRC_T[(c^b[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0};
function zipBlob(files){const enc=new TextEncoder(),parts=[],cen=[];let off=0;const d=new Date(),dt=((d.getHours()<<11)|(d.getMinutes()<<5)|(d.getSeconds()>>1))&0xFFFF,dd=(((d.getFullYear()-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate())&0xFFFF;
  for(const f of files){const name=enc.encode(f.name),data=typeof f.data==='string'?enc.encode(f.data):f.data,crc=crc32(data);
    const h=new DataView(new ArrayBuffer(30));h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint16(8,0,true);h.setUint16(10,dt,true);h.setUint16(12,dd,true);h.setUint32(14,crc,true);h.setUint32(18,data.length,true);h.setUint32(22,data.length,true);h.setUint16(26,name.length,true);h.setUint16(28,0,true);
    parts.push(h.buffer,name,data);
    const c=new DataView(new ArrayBuffer(46));c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x0800,true);c.setUint16(10,0,true);c.setUint16(12,dt,true);c.setUint16(14,dd,true);c.setUint32(16,crc,true);c.setUint32(20,data.length,true);c.setUint32(24,data.length,true);c.setUint16(28,name.length,true);c.setUint32(42,off,true);
    cen.push(c.buffer,name);off+=30+name.length+data.length}
  const cs=cen.reduce((t,b)=>t+(b.byteLength??b.length),0),e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,cs,true);e.setUint32(16,off,true);
  return new Blob([...parts,...cen,e.buffer],{type:'application/zip'})}
function captureDocs(fn){DOC_CAPTURE=[];try{fn()}finally{const out=DOC_CAPTURE;DOC_CAPTURE=null;return out}}
const safeName=s=>String(s).replace(/[\\/:*?"<>|]+/g,'-').trim();
async function downloadPackage(kind){if(HAS_DETAILS&&Object.keys(DETAIL_SVG).length<Object.keys(DETAIL_SHEETS).length){await detailReady;render()}const o=STATE.out;if(!o||!o.svgs){alert('The drawings are not ready yet.');return}
  const files=[],nm=jobName(),all=o.sheets.map((_,i)=>i),sheetFile=(i,ext)=>`Drawings/${safeName(o.sheets[i].dwg+' '+o.sheets[i].name)}.${ext}`;
  const set={name:`${nm} - drawing set (print to PDF).html`,data:printHTML(all)};
  if(kind==='drawings'){files.push(set);o.svgs.forEach((s,i)=>files.push({name:sheetFile(i,'svg'),data:s}));o.dxfs.forEach((s,i)=>s&&files.push({name:sheetFile(i,'dxf'),data:s}));
    for(const dcm of captureDocs(()=>{printCalcPack();printClientQuote()}))files.push({name:`${safeName(dcm.title)}.html`,data:dcm.html});
    const {snapshot,snapshot2,...doc}=STATE.doc||{};files.push({name:`${nm}.crjob`,data:JSON.stringify(jobData(true),null,1)})}
  else{const csv=partsCsvText();files.push({name:`${nm} - parts list.csv`,data:csv},set);
    for(const dcm of captureDocs(()=>printParts()))files.push({name:`${safeName(dcm.title)}.html`,data:dcm.html});
    files.push({name:'README.txt',data:`Kitset build package — ${nm}\r\n\r\n- Parts list (CSV opens in Excel, HTML prints): every piece by part mark, with its length, holes, grade and coating, and the brackets, bolts, anchors and screws.\r\n- Drawing set: open in a browser and print to PDF at 100 % / actual size. The plans and elevations show where each part goes.\r\n- Each piece is labelled with its part mark and the job number; check the delivery against the parts list.\r\n`})}
  const blob=zipBlob(files),a=document.createElement('a'),u=URL.createObjectURL(blob);a.href=u;a.download=`${nm} - ${kind==='drawings'?'drawing package':'kitset build package'}.zip`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2000)}

/* ---- the client version: what it shows and hides ---- */
function initPortal(){
  if(!PORTAL){$('dlPkgD').onclick=()=>downloadPackage('drawings');$('dlPkgK').onclick=()=>downloadPackage('kitset');
    $('prPortal').onclick=()=>{const d={...DOC_DEFAULTS(),...STATE.doc},cfg={prices:PRICES,company:Object.fromEntries(['companyName','companyAddress','companyPhone','companyEmail','gstNo'].map(k=>[k,d[k]||''])),marginPct:+d.marginPct||0,gstPct:+d.gstPct||0,depositPct:+d.depositPct||0,quoteValidDays:+d.quoteValidDays||30,quoteTerms:d.quoteTerms||''};
      dl('portal-config.json',JSON.stringify(cfg,null,1),'application/json')};
    if(IB_CH)IB_CH.onmessage=()=>ibRender();ibRender();return}
  document.title='Shed Designer';{const h=document.querySelector('.brand h1'),s=document.querySelector('.brand .sub');if(h)h.textContent='Shed Designer';if(s)s.textContent='Design your cold rolled steel shed and get an indicative price'}
  const tabM=document.querySelector('.app-tabs [data-tab="modelWorkspace"]');if(tabM)tabM.textContent='Design';
  const tabI=$('inboxTab');if(tabI)tabI.firstChild.textContent='My designs ';
  STATE.doc={...STATE.doc,autoSize:true,...(typeof PORTAL_CONFIG!=='undefined'?{...PORTAL_CONFIG.company,marginPct:PORTAL_CONFIG.marginPct,gstPct:PORTAL_CONFIG.gstPct,depositPct:PORTAL_CONFIG.depositPct,quoteValidDays:PORTAL_CONFIG.quoteValidDays,...(PORTAL_CONFIG.quoteTerms?{quoteTerms:PORTAL_CONFIG.quoteTerms}:{})}:{})};
  buildDocForm('contactform',CONTACTF,'c_');
  if(IB_CH)IB_CH.onmessage=()=>ibRender();
}
const CONTACTF=[['client','Your name','txt'],['clientPhone','Phone','txt'],['clientEmail','Email','txt','wide'],['site','Site address','txt','wide'],['project','Name for this shed','txt','wide'],['clientNotes','Anything we should know (use, ground, access, timing)','area','wide']];

function init(){
  const st=loadFromStorage(),firstRun=!st.stored&&!localStorage.getItem(DOC_KEY);STATE.raw=fromModel(st.raw);STATE.source=st.source;STATE.doc=loadDoc();buildForm();buildDocForm();buildDocForm('cutform',CUTF);
  buildDocForm('siteform',SITEF);buildDocForm('desform',DESF);buildDocForm('desmem',DESM);buildDocForm('quoteform',QUOTEF);initJobs();initQuote();initDesign();initParts();initPortal();
  
  $('project').value=STATE.doc.project||'';buildTypList();
  detailReady.then(()=>{if(STATE.out)render()});
  for(const id of ['size','secGrid','beyond'])$(id).addEventListener('change',()=>{markDirty();render()});
  $('project').addEventListener('change',()=>{markDirty();STATE.doc={...STATE.doc,project:$('project').value};saveDoc();render()});
  initShell();initLogo();initViewer();initWizard();
  $('modelFrame').addEventListener('load',()=>{
    $('modelStatus').hidden=true;
    $('modelFrame').contentWindow.postMessage({type:'cr-shed-request-settings'},'*');
  });
  window.addEventListener('message',e=>{
    if(e.source!==$('modelFrame').contentWindow||e.data?.type!=='cr-shed-settings'||!e.data.settings||!Array.isArray(e.data.settings.bays))return;
    // first contact after loading: the drawings hold the job, so push our settings to the 3D model instead of taking its start-up state
    if(!STATE.modelSeen){STATE.modelSeen=true;if(STATE.raw&&Array.isArray(STATE.raw.bays)){sendSettingsToModel();return}}
    const before=JSON.stringify(STATE.raw||{});STATE.raw=fromModel(e.data.settings);if(before!==JSON.stringify(STATE.raw))markDirty();STATE.source='3D model (live)';
    render();requestModelSnapshot();
  });
  window.addEventListener('message',e=>{
    if(e.source!==$('modelFrame').contentWindow)return;
    if(e.data?.type==='cr-shed-view-changed'){requestModelSnapshot();return}
    if(e.data?.type!=='cr-shed-snapshot')return;
      if(!e.data.dataUrl)return;
    setSnapshot(e.data.dataUrl,'3D model',e.data.tag==='clad'?'snapshot2':'snapshot');
  });
  $('sheets').addEventListener('change',e=>{
    const scale=e.target.dataset.scale;
    if(!scale)return;
    STATE.scales[scale]=e.target.value;
    render();
  });
  $('zoom').addEventListener('change',applyZoom);
  $('dlall').onclick=()=>{STATE.out.svgs.forEach((s,i)=>setTimeout(()=>dl(`${STATE.out.sheets[i].dwg}.svg`,s,'image/svg+xml'),i*350))};
  $('dxfAll').onclick=()=>{STATE.out.dxfs.forEach((s,i)=>s&&setTimeout(()=>dl(`${STATE.out.sheets[i].dwg}.dxf`,s,'application/dxf'),i*350))};
  $('prall').onclick=()=>doPrint(STATE.out.sheets.map((_,i)=>i));
  $('sheets').addEventListener('click',e=>{const d=e.target.dataset;if(d.dl!==undefined)dl(`${STATE.out.sheets[+d.dl].dwg}.svg`,STATE.out.svgs[+d.dl],'image/svg+xml');if(d.dxf!==undefined)dl(`${STATE.out.sheets[+d.dxf].dwg}.dxf`,STATE.out.dxfs[+d.dxf],'application/dxf');if(d.dxf11!==undefined)dl(`${STATE.out.sheets[+d.dxf11].dwg}-1to1.dxf`,STATE.out.dxfs11[+d.dxf11],'application/dxf');if(d.pr!==undefined)doPrint([+d.pr])});
  if(STATE.doc.autoSize!==false)STATE.raw=stripPriv(autoApply(STATE.raw));
  render();initSteps();initCadStudioV3();loadGenerator();
  if(firstRun)openWizard();
}
function sendSettingsToModel(){
  const frame=$('modelFrame');
  if(frame?.contentWindow)frame.contentWindow.postMessage({type:'cr-shed-set-settings',settings:toModel(STATE.raw)},'*');
  requestModelSnapshot();
}
window.addEventListener('DOMContentLoaded',init);


/* =====================================================================
   V3 CAD STUDIO RUNTIME: UNDO/REDO, LIVE SPLIT 3D+2D, CLASH INSPECTOR
   ===================================================================== */
const HIST={undo:[],redo:[],max:40};
function syncUndoUI(){const u=$('btnUndo'),r=$('btnRedo');if(u)u.disabled=!HIST.undo.length;if(r)r.disabled=!HIST.redo.length}
function pushHistory(){
  if(JOB.applying)return;
  HIST.undo.push(JSON.stringify({raw:STATE.raw,doc:STATE.doc}));
  if(HIST.undo.length>HIST.max)HIST.undo.shift();
  HIST.redo=[];syncUndoUI();
}
function doUndo(){
  if(!HIST.undo.length)return;
  HIST.redo.push(JSON.stringify({raw:STATE.raw,doc:STATE.doc}));
  const prev=JSON.parse(HIST.undo.pop());
  STATE.raw=prev.raw;STATE.doc=prev.doc;saveDoc();markDirty();sendSettingsToModel();render();syncUndoUI();
}
function doRedo(){
  if(!HIST.redo.length)return;
  HIST.undo.push(JSON.stringify({raw:STATE.raw,doc:STATE.doc}));
  const nxt=JSON.parse(HIST.redo.pop());
  STATE.raw=nxt.raw;STATE.doc=nxt.doc;saveDoc();markDirty();sendSettingsToModel();render();syncUndoUI();
}
function renderClashes(out){
  const list=(out&&out.M&&out.M.clashes)||[],errs=list.filter(c=>c.sev==='err').length,warns=list.length-errs;
  const pill=$('clashBadge');
  if(pill){
    pill.className='cad-pill '+(errs?'err':warns?'':'ok');
    pill.textContent=errs?`⚠ ${errs} Clash${errs>1?'es':''}${warns?` · ${warns} Warn`:''}`:warns?`⚠ ${warns} Notice${warns>1?'s':''}`:'✓ 0 Clashes';
  }
  const host=$('clashReport');
  if(host){
    host.innerHTML=list.length
      ?`<div style="margin-bottom:10px"><b style="font-size:12px">Model Clash &amp; Constructability Check</b>`+list.map(c=>`<div class="clash-card ${c.sev}"><b>${esc(c.title)}:</b> ${esc(c.detail)}</div>`).join('')+`</div>`
      :`<div class="clash-card ok"><b>✓ Millimetre Model Verified:</b> 0 geometric clashes detected (column/purlin clearance ${out?.M?.purMinClearMm??'OK'} mm).</div>`;
  }
}
function renderSplit2D(out){
  const sel=$('splitSheetSel'),body=$('split2dBody');if(!sel||!body||!out||!out.sheets||!out.sheets.length)return;
  const keep=sel.value;
  sel.innerHTML=out.sheets.map((s,i)=>`<option value="${i}">${esc(s.dwg)} — ${esc(s.name)}</option>`).join('');
  const defIdx=out.sheets.findIndex(s=>s.scaleId==='param-details');
  if(keep!==''&&out.sheets[+keep])sel.value=keep;
  else if(defIdx>=0)sel.value=String(defIdx);
  const idx=+sel.value||0,svg=out.svgs[idx];
  body.innerHTML=svg?svg.replace(/ width="[\d.]+mm" height="[\d.]+mm"/,''):'';
  const b11=$('splitDxf11');if(b11)b11.disabled=!(out.dxfs11&&out.dxfs11[idx]);
}
function initCadStudioV3(){
  $('btnUndo').onclick=doUndo;$('btnRedo').onclick=doRedo;
  $('clashBadge').onclick=()=>{showTab('modelWorkspace');if(STEPS.model)STEPS.model.go('qc')};
  $('splitSheetSel').onchange=()=>renderSplit2D(STATE.out);
  $('splitDxf11').onclick=()=>{const i=+$('splitSheetSel').value||0,d=STATE.out?.dxfs11?.[i];if(d)dl(`${STATE.out.sheets[i].dwg}-1to1.dxf`,d,'application/dxf')};
  $('splitExpand').onclick=()=>{const i=+$('splitSheetSel').value||0,sh=STATE.out?.sheets?.[i];if(sh)svShow(`${sh.dwg} — ${sh.name}`,STATE.out.svgs[i].replace(/ width="[\d.]+mm" height="[\d.]+mm"/,''))};
  $('split2dBody').onclick=()=>$('splitExpand').click();
  $('dxf11All').onclick=()=>{if(!STATE.out?.dxfs11)return;STATE.out.dxfs11.forEach((s,i)=>s&&setTimeout(()=>dl(`${STATE.out.sheets[i].dwg}-1to1.dxf`,s,'application/dxf'),i*350))};
  document.addEventListener('keydown',e=>{
    if((e.ctrlKey||e.metaKey)&&!e.altKey&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName||'')){
      if(e.key.toLowerCase()==='z'&&!e.shiftKey){e.preventDefault();doUndo()}
      else if(e.key.toLowerCase()==='y'||(e.key.toLowerCase()==='z'&&e.shiftKey)){e.preventDefault();doRedo()}
    }
  });
  syncUndoUI();
}
