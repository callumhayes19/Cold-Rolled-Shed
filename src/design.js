/* =====================================================================
   COLD ROLLED SHED — STRUCTURAL DESIGN ENGINE
   Loads to AS/NZS 1170.0 / .1 / .2 / .3, portal frame analysis (2D stiffness method),
   member design to AS/NZS 4600:2018 (Direct Strength Method, using the Metalcraft
   elastic buckling stresses), purlins and girts from the Metalcraft MS Top Hat tables.

   Everything here is a design aid for a CPEng: every value it uses is reported in the
   calc pack so it can be checked. Units: kN, m, kPa unless stated (sections in mm).
   Works in the browser (global DESIGN) and in Node (module.exports) for the tests.
   ===================================================================== */
(function(root){
'use strict';
const MCF=(typeof METALCRAFT!=='undefined')?METALCRAFT:(typeof require==='function'?require('./data/metalcraft.js'):null);
const E=200000,G=80000;            // MPa
const deg=Math.PI/180,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const lerp=(x,xs,ys)=>{if(x<=xs[0])return ys[0];for(let i=1;i<xs.length;i++)if(x<=xs[i])return ys[i-1]+(ys[i]-ys[i-1])*(x-xs[i-1])/(xs[i]-xs[i-1]);return ys[ys.length-1]};

/* ---------------------------------------------------------------- WIND — AS/NZS 1170.2 */
/* Regional wind speeds V_R (m/s), AS/NZS 1170.2:2011 Table 3.1, New Zealand regions A1–A7 and W */
const VR_R=[1,5,10,20,25,50,100,200,250,500,1000,2000,2500,5000,10000];
const VR={A:[30,32,34,37,37,39,41,43,43,45,46,48,48,50,51],W:[34,39,41,43,43,45,47,49,49,51,53,54,55,56,57]};
const vR=(region,R)=>lerp(Math.log(R),VR_R.map(Math.log),VR[region==='W'?'W':'A']);
/* terrain / height multiplier M_z,cat, AS/NZS 1170.2:2011 Table 4.1(A) */
const MZ_Z=[3,5,10,15,20,30,40,50,75,100];
const MZ={TC1:[.99,1.05,1.12,1.16,1.19,1.22,1.24,1.25,1.27,1.29],TC2:[.91,.91,1.00,1.05,1.08,1.12,1.16,1.18,1.22,1.24],
  'TC2.5':[.87,.87,.92,.97,1.01,1.06,1.10,1.13,1.17,1.20],TC3:[.83,.83,.83,.89,.94,1.00,1.04,1.07,1.12,1.16],TC4:[.75,.75,.75,.75,.75,.80,.85,.90,.98,1.03]};
const mzcat=(tc,z)=>lerp(z,MZ_Z,MZ[tc]||MZ.TC2);
/* annual probability of exceedance (1/R), AS/NZS 1170.0 Table 3.3, 50 year design working life */
const RP={1:{wu:100,su:50},2:{wu:500,su:150},3:{wu:1000,su:250}},R_SLS=25;
/* topographic multiplier when not entered: a simple screen by position and hill gradient (to be confirmed by the engineer) */
const MH_CREST={gentle:1.0,low:1.08,mild:1.14,moderate:1.2,steep:1.3};
function topoMt(doc){
  if(Number.isFinite(+doc.desMt)&&+doc.desMt>=1&&String(doc.desMt).trim()!=='')return{mt:+doc.desMt,src:'entered'};
  if(doc.topoPos==='crest')return{mt:MH_CREST[doc.gradient]||1,src:'crest zone, '+(doc.gradient||'gentle')+' gradient (screening value)'};
  if(doc.topoPos==='outer')return{mt:1+((MH_CREST[doc.gradient]||1)-1)/2,src:'outer zone, '+(doc.gradient||'gentle')+' gradient (screening value)'};
  if(doc.topoPos==='valley')return{mt:1.1,src:'accelerated valley (screening value)'};
  return{mt:1,src:'not on a hill or escarpment'};
}
/* ---- pressure coefficients ---- */
/* side walls, Table 5.2(C), by distance from the windward edge in multiples of h */
const cpSide=d=>d<=1?-.65:d<=2?-.5:d<=3?-.3:-.2;
/* leeward wall, Table 5.2(B): roof pitch < 10° by d/b; 15° -0.3; 20° -0.4; 25° and over -0.5 (approx.) */
function cpLee(alpha,dOverB){const flat=lerp(dOverB,[1,2,4],[-.5,-.3,-.2]);if(alpha<10)return flat;if(alpha<15)return lerp(alpha,[10,15],[flat,-.3]);return lerp(alpha,[15,20,25],[-.3,-.4,-.5])}
/* roofs with pitch < 10° (and any roof with the wind parallel to the ridge), Table 5.3(A): [Cpe min, Cpe max] by distance from the windward edge */
function cpRoofFlat(dist,h,hd){
  const z=dist/h,lo=[[.5,-.9,-.4],[1,-.9,-.4],[2,-.5,0],[3,-.3,.1],[1e9,-.2,.2]],hi=[[.5,-1.3,-.6],[1,-.7,-.3],[2,-.7,-.3],[3,-.7,-.3],[1e9,-.7,-.3]];   // h/d <= 0.5 and >= 1.0
  const pick=T=>T.find(r=>z<=r[0]),a=pick(lo),b=pick(hi),k=clamp((hd-.5)/.5,0,1);
  return[a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k];
}
/* upwind slope, Table 5.3(B), pitch >= 10°, by h/d (0.25, 0.5, 1.0) */
function cpRoofUp(alpha,hd){
  const A=[10,15,20,25,30,35,45],T={.25:[[-.7,-.3],[-.5,0],[-.3,.2],[-.2,.3],[-.2,.4],[0,.5],[0,.6]],.5:[[-.9,-.4],[-.7,-.3],[-.4,0],[-.3,.2],[-.2,.3],[-.2,.4],[0,.6]],1:[[-1.3,-.6],[-1,-.5],[-.7,-.3],[-.5,0],[-.3,.2],[-.2,.3],[0,.6]]};
  const at=k=>[lerp(alpha,A,T[k].map(r=>r[0])),lerp(alpha,A,T[k].map(r=>r[1]))];
  if(hd<=.25)return at(.25);if(hd<=.5){const p=at(.25),q=at(.5),k=(hd-.25)/.25;return[p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k]}
  const p=at(.5),q=at(1),k=clamp((hd-.5)/.5,0,1);return[p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k];
}
/* downwind slope, Table 5.3(C), pitch >= 10° (b/d <= 3) */
const cpRoofDown=alpha=>lerp(alpha,[10,15,20,25],[-.5,-.5,-.6,-.6]);
/* area reduction factor Ka, Table 5.4 (roofs and side walls) */
const kaOf=A=>A<=10?1:A>=100?.8:A<=25?lerp(A,[10,25],[1,.9]):lerp(A,[25,100],[.9,.8]);

function windData(S,doc){
  const W=S.W,L=S.bays.reduce((a,b)=>a+b,0),H=S.H,al=S.pitch,t=Math.tan(al*deg),gable=S.type==='gable';
  const rise=gable?W/2*t:W*t,h=H+rise/2,il=String(doc.desIL||'2'),rp=RP[il]||RP[2];
  const region=doc.windRegion==='W'?'W':'A',tc=MZ[doc.desTC]?doc.desTC:(doc.rough==='urban'?'TC3':'TC2');   // older jobs: from the NZS 3604 ground roughness
  const mz=mzcat(tc,Math.max(h,3)),topo=topoMt(doc),mlee=Number.isFinite(+doc.desMlee)&&+doc.desMlee>=1?+doc.desMlee:(doc.lee?1.35:1),ms=1,md=1;
  const Vu=vR(region,rp.wu),Vs=vR(region,R_SLS);
  const vdu=Vu*md*mz*ms*topo.mt*mlee,vds=Vs*md*mz*ms*topo.mt*mlee;
  const qu=.6*vdu*vdu/1000,qs=.6*vds*vds/1000;    // kPa, 0.5 x 1.2 kg/m3 x V^2
  const rollers=(S.rollers||[]).filter(o=>o.enabled!==false).length;
  const dom=doc.desDominant==='yes'||(doc.desDominant!=='no'&&rollers>0);
  const cpi=dom?{max:.7,min:-.65,why:'dominant opening (roller door open or failed in the storm): +0.7 windward / -0.65 side or leeward wall, Table 5.1(B)'}
              :{max:.2,min:-.3,why:'no dominant opening, walls equally permeable: +0.2 / -0.3 (envelope), Table 5.1(A)'};
  const a=Math.min(.2*W,.2*L,h);    // local pressure zone width
  return{W,L,H,h,rise,alpha:al,gable,il,region,tc,mz,mt:topo.mt,mtSrc:topo.src,mlee,ms,md,Rwu:rp.wu,Vu,Vs,vdu,vds,qu,qs,cpi,dom,a};
}

/* ---------------------------------------------------------------- SNOW, DEAD, LIVE */
function gravityData(S,doc,snowKPa){
  const sgIn=String(doc.desSg??'').trim(),sg=sgIn!==''&&Number.isFinite(+sgIn)?+sgIn:snowKPa;
  const mu=S.pitch<=30?.8:S.pitch>=60?0:.8*(60-S.pitch)/30;   // AS/NZS 1170.3 Table 5.2, mono and duo-pitch roofs
  const ce=1;
  return{sg,sgSrc:sgIn!==''?'entered':'from the snow zone and altitude',mu,ce,s:mu*ce*sg,
    gRoof:+(doc.desGroof??.1)||0,gWall:+(doc.desGwall??.1)||0,q:+(doc.desQ??.25)||0};
}

/* ---------------------------------------------------------------- SECTIONS */
const fyOf=t=>t<1.5?500:450;   // Metalcraft: G500 below 1.5 mm BMT, G450 above (guide p7)
function mcProps(name,pair){
  const g=MCF.mc[name.replace(/\s+/g,' ').replace(/\s*\((\d+)\)/,' ($1)')];if(!g)return null;
  const t=g.t,A=g.A,Ix=g.Ix*1e6,Iy=g.Iy*1e6,Zx=g.Zx*1e3,Iw=g.Iw*1e9;
  const J=((g.D-t)+2*(g.B-t)+2*(g.lip-t/2))*t*t*t/3,xo=g.XS+g.XL;
  const base={name,pair,t,fy:fyOf(t),D:g.D,B:g.B,kg:g.kg,folB:g.folB,fodB:g.fodB,folC:g.folC,fodC:g.fodC};
  if(!pair)return{...base,A,Ix,Iy,Zx,Iw,J,xo,phiMs:g.phiMs,phiVv:g.phiVv};
  return{...base,A:2*A,Ix:2*Ix,Iy:2*(Iy+A*g.XL*g.XL),Zx:2*Zx,Iw:2*Iw,J:2*J,xo:0,kg:2*g.kg,phiMs:2*g.phiMs,phiVv:2*g.phiVv};   // back-to-back pair, connected along its length
}
/* AS/NZS 4600:2018 member capacities (N, Nmm) — Direct Strength Method, Section 7 */
function mcCapacity(p,le){   // le: {x, y, z, b} effective lengths in mm (in-plane, out-of-plane, torsion, lateral-torsional)
  const fy=p.fy,A=p.A,rx=Math.sqrt(p.Ix/A),ry=Math.sqrt(p.Iy/A),ro2=rx*rx+ry*ry+p.xo*p.xo,ro=Math.sqrt(ro2);
  const fo=(l,r)=>Math.PI*Math.PI*E/((l/r)**2);
  const foz=l=>(G*p.J+Math.PI*Math.PI*E*p.Iw/(l*l))/(A*ro2);
  /* compression */
  const fox=fo(le.x,rx),foy=fo(le.y,ry),fz=foz(le.z);let foc;
  if(p.xo>0){const b=1-(p.xo/ro)**2,foxz=((fox+fz)-Math.sqrt((fox+fz)**2-4*b*fox*fz))/(2*b);foc=Math.min(foy,foxz)}
  else foc=Math.min(fox,foy,fz);
  const Ny=A*fy,Noc=A*foc,lc=Math.sqrt(Ny/Noc),Nce=lc<=1.5?Math.pow(.658,lc*lc)*Ny:.877/(lc*lc)*Ny;
  const Nol=A*p.folC,ll=Math.sqrt(Nce/Nol),Ncl=ll<=.776?Nce:(1-.15*Math.pow(Nol/Nce,.4))*Math.pow(Nol/Nce,.4)*Nce;
  const Nod=A*p.fodC,ld=Math.sqrt(Ny/Nod),Ncd=ld<=.561?Ny:(1-.25*Math.pow(Nod/Ny,.6))*Math.pow(Nod/Ny,.6)*Ny;
  const Nc=Math.min(Ncl,Ncd),Ne=Math.PI*Math.PI*E*p.Ix/(le.x*le.x);
  /* bending about x, lateral-torsional buckling over le.b, Cb = 1 */
  const My=p.Zx*fy,Mo=A*ro*Math.sqrt(fo(le.b,ry)*foz(le.b));
  const Mne=Mo>=2.78*My?My:Mo>.56*My?10/9*My*(1-10*My/(36*Mo)):Mo;
  const Mol=p.Zx*p.folB,lb=Math.sqrt(Mne/Mol),Mnl=lb<=.776?Mne:(1-.15*Math.pow(Mol/Mne,.4))*Math.pow(Mol/Mne,.4)*Mne;
  const Mod=p.Zx*p.fodB,lbd=Math.sqrt(My/Mod),Mnd=lbd<=.673?My:(1-.22*Math.sqrt(Mod/My))*Math.sqrt(Mod/My)*My;
  const Mb=Math.min(Mnl,Mnd);
  return{phiNc:.85*Nc,phiNt:.9*A*fy,phiMb:.9*Mb,phiMs:p.phiMs*1e6,phiVv:p.phiVv*1e3,Ne,parts:{Ny,Noc,Nce,Ncl,Ncd,My,Mo,Mne,Mnl,Mnd}};
}
/* the guide's section capacity as a cross-check of the DSM local-buckling route (Mne = My) */
function dsmSectionCheck(name){const p=mcProps(name,false),My=p.Zx*p.fy,Mol=p.Zx*p.folB,l=Math.sqrt(My/Mol),Mnl=l<=.776?My:(1-.15*Math.pow(Mol/My,.4))*Math.pow(Mol/My,.4)*My;return{dsm:.9*Mnl/1e6,guide:p.phiMs}}

/* ---------------------------------------------------------------- MS TOP HAT TABLES */
function hatName(catName){const m=/MS\s*(\d+)\s*x\s*([\d.]+)/.exec(catName);return m?`${m[1]} x ${m[2]}`:null}
function hatCapacity(catName,span,lapped){
  const h=MCF.hats[hatName(catName)];if(!h)return null;const T=lapped?h.lapped:h.single;
  if(!T.length||span<T[0][0]-1e-9||span>T[T.length-1][0]+1e-9)return{out:true,range:[T[0]?.[0],T[T.length-1]?.[0]],kg:h.kg,fixT:h.fixT};
  let i=T.findIndex(r=>r[0]>=span-1e-9);const r1=T[i],r0=i>0?T[i-1]:r1,k=r1[0]===r0[0]?0:(span-r0[0])/(r1[0]-r0[0]);
  const v=j=>r0[j]+(r1[j]-r0[j])*k;
  return{inward:v(1),outward:v(2),ws:v(3),kg:h.kg,fixT:h.fixT};
}

/* ---------------------------------------------------------------- PORTAL FRAME ANALYSIS (2D stiffness) */
function solveSPD(K,F,n){   // Cholesky; K is n x n (flat array), returns x with K x = F
  const L=new Float64Array(n*n);
  for(let j=0;j<n;j++){let s=K[j*n+j];for(let k=0;k<j;k++)s-=L[j*n+k]**2;if(s<=0)throw new Error('frame is unstable (check supports)');L[j*n+j]=Math.sqrt(s);
    for(let i=j+1;i<n;i++){let t=K[i*n+j];for(let k=0;k<j;k++)t-=L[i*n+k]*L[j*n+k];L[i*n+j]=t/L[j*n+j]}}
  const solve=b=>{const y=new Float64Array(n);for(let i=0;i<n;i++){let s=b[i];for(let k=0;k<i;k++)s-=L[i*n+k]*y[k];y[i]=s/L[i*n+i]}
    const x=new Float64Array(n);for(let i=n-1;i>=0;i--){let s=y[i];for(let k=i+1;k<n;k++)s-=L[k*n+i]*x[k];x[i]=s/L[i*n+i]}return x};
  return F?solve(F):solve;
}
/* frame geometry: members = [B column, rafter(s), A column]; x from GL-B (0) to GL-A (W) */
function frameGeom(S){
  const W=S.W,H=S.H,t=Math.tan(S.pitch*deg),gable=S.type==='gable';
  const P=gable?[[0,0],[0,H],[W/2,H+W/2*t],[W,H],[W,0]]:[[0,0],[0,H],[W,H+W*t],[W,0]];
  const mem=gable?[{i:0,j:1,kind:'col',side:'B'},{i:1,j:2,kind:'raf',side:'B'},{i:2,j:3,kind:'raf',side:'A'},{i:4,j:3,kind:'col',side:'A'}]
                 :[{i:0,j:1,kind:'col',side:'B'},{i:1,j:2,kind:'raf',side:'B'},{i:3,j:2,kind:'col',side:'A'}];
  return{P,mem,base:[0,P.length-1],eaves:gable?[1,3]:[1,2],apex:gable?2:null};
}
/* loads: per member, uniform local loads {wx, wy} (kN/m of member) for a load case */
function analyseFrame(S,props,cases,o){
  const g=frameGeom(S),NS=o.ns||8,EkPa=E*1e3;
  const nodes=[],els=[],memInfo=[];const nodeOf={};
  const addNode=(x,y)=>{const k=x.toFixed(6)+','+y.toFixed(6);if(nodeOf[k]!=null)return nodeOf[k];nodes.push([x,y]);return nodeOf[k]=nodes.length-1};
  g.P.forEach(p=>addNode(p[0],p[1]));
  g.mem.forEach((m,mi)=>{const a=g.P[m.i],b=g.P[m.j],L=Math.hypot(b[0]-a[0],b[1]-a[1]),c=(b[0]-a[0])/L,s=(b[1]-a[1])/L,pr=props[m.kind];
    const ids=[];for(let k=0;k<=NS;k++)ids.push(k===0?m.i:k===NS?m.j:addNode(a[0]+(b[0]-a[0])*k/NS,a[1]+(b[1]-a[1])*k/NS));
    /* local +y = direction rotated +90°; is it the inside (toward the frame interior)? */
    const mid=[(a[0]+b[0])/2,(a[1]+b[1])/2],toIn=[S.W/2-mid[0],S.H/2-mid[1]],yIn=(-s*toIn[0]+c*toIn[1])>0;
    memInfo.push({...m,L,c,s,yIn,els:[]});
    for(let k=0;k<NS;k++){els.push({mi,n1:ids[k],n2:ids[k+1],l:L/NS,c,s,EA:EkPa*pr.A*1e-6,EI:EkPa*pr.Ix*1e-12,s0:L*k/NS});memInfo[mi].els.push(els.length-1)}});
  const rafNodes=[...new Set(els.filter(e=>memInfo[e.mi].kind==='raf').flatMap(e=>[e.n1,e.n2]))];
  const nd=nodes.length*3,K=new Float64Array(nd*nd);
  const kLocal=(e)=>{const {l,EA,EI}=e,a=EA/l,b=12*EI/l**3,c6=6*EI/l**2,d=4*EI/l,f=2*EI/l;
    return[[a,0,0,-a,0,0],[0,b,c6,0,-b,c6],[0,c6,d,0,-c6,f],[-a,0,0,a,0,0],[0,-b,-c6,0,b,-c6],[0,c6,f,0,-c6,d]]};
  const Tm=e=>{const c=e.c,s=e.s;return[[c,s,0,0,0,0],[-s,c,0,0,0,0],[0,0,1,0,0,0],[0,0,0,c,s,0],[0,0,0,-s,c,0],[0,0,0,0,0,1]]};
  const mul=(A,B)=>A.map(r=>B[0].map((_,j)=>r.reduce((t,v,k)=>t+v*B[k][j],0))),tr=A=>A[0].map((_,j)=>A.map(r=>r[j]));
  for(const e of els){e.kl=kLocal(e);e.T=Tm(e);const kg=mul(tr(e.T),mul(e.kl,e.T));e.dof=[e.n1*3,e.n1*3+1,e.n1*3+2,e.n2*3,e.n2*3+1,e.n2*3+2];
    for(let i=0;i<6;i++)for(let j=0;j<6;j++)K[e.dof[i]*nd+e.dof[j]]+=kg[i][j]}
  const fixed=new Set();for(const b of g.base){fixed.add(b*3);fixed.add(b*3+1);if(o.fixedBase)fixed.add(b*3+2)}
  const free=[];for(let i=0;i<nd;i++)if(!fixed.has(i))free.push(i);const nf=free.length,Kf=new Float64Array(nf*nf);
  for(let i=0;i<nf;i++)for(let j=0;j<nf;j++)Kf[i*nf+j]=K[free[i]*nd+free[j]];
  const solve=solveSPD(Kf,null,nf);
  const out={};
  for(const [name,loadOf] of Object.entries(cases)){
    const F=new Float64Array(nd),eq=els.map(e=>{const w=loadOf(memInfo[e.mi]);const fe=[w.wx*e.l/2,w.wy*e.l/2,w.wy*e.l*e.l/12,w.wx*e.l/2,w.wy*e.l/2,-w.wy*e.l*e.l/12];
      const fg=tr(e.T).map(r=>r.reduce((t,v,k)=>t+v*fe[k],0));e.dof.forEach((d,i)=>F[d]+=fg[i]);return{w,fe}});
    const u=new Float64Array(nd),x=solve(Float64Array.from(free.map(i=>F[i])));free.forEach((d,i)=>u[d]=x[i]);
    /* internal forces along each member: N (tension +), V, M (positive = compression on the local +y face) */
    const mem=memInfo.map(m=>({kind:m.kind,side:m.side,L:m.L,yIn:m.yIn,pts:[]}));
    els.forEach((e,ei)=>{const ul=e.T.map(r=>r.reduce((t,v,k)=>t+v*u[e.dof[k]],0)),{w,fe}=eq[ei];
      const f=e.kl.map((r,i)=>r.reduce((t,v,k)=>t+v*ul[k],0)-fe[i]);
      const Ni=-f[0],Vi=f[1],Mi=-f[2],pts=mem[e.mi].pts;
      for(const fr of [0,.5,1]){const x=e.l*fr;pts.push({s:e.s0+x,N:Ni-w.wx*x,V:Vi+w.wy*x,M:Mi+Vi*x+w.wy*x*x/2})}});
    const R={};for(const b of g.base)R[b===g.base[0]?'B':'A']={H:-(F[b*3]-K.slice(b*3*nd,b*3*nd+nd).reduce((t,v,j)=>t+v*u[j],0)),V:-(F[b*3+1]-K.slice((b*3+1)*nd,(b*3+1)*nd+nd).reduce((t,v,j)=>t+v*u[j],0))};
    const disp={eaveB:[u[g.eaves[0]*3],u[g.eaves[0]*3+1]],eaveA:[u[g.eaves[1]*3],u[g.eaves[1]*3+1]],raf:rafNodes.map(n=>u[n*3+1]-(u[g.eaves[0]*3+1]+u[g.eaves[1]*3+1])/2)};   // rafter deflection relative to the eaves
    out[name]={mem,R,disp};
  }
  return{geom:g,res:out};
}

/* ---------------------------------------------------------------- FRAME LOADING */
/* load functions per member for one frame line: trib = loaded width (m); zFromFront = distance of the frame from GL-1 */
function frameCases(S,wd,gd,props,trib,zFront){
  const t=Math.tan(S.pitch*deg),cosA=Math.cos(S.pitch*deg),W=S.W,L=wd.L,h=wd.h,gable=S.type==='gable';
  const swRaf=props.raf.kg*9.81e-3,swCol=props.col.kg*9.81e-3,purG=props.purKgM2*9.81e-3;   // kN/m, kN/m, kPa
  const ka=kaOf(trib*W);
  /* roof load per plan area -> per member length (x cos a), global downward -> local: wx = gy sin, wy = gy cos */
  const grav=qPlan=>m=>{const gy=m.kind==='raf'?-qPlan*trib*cosA:0;return{wx:gy*m.s,wy:gy*m.c}};
  const cases={};
  cases.G=m=>{const wy=m.kind==='raf'?-((gd.gRoof+purG)*trib*cosA+swRaf):-swCol;return{wx:wy*m.s,wy:wy*m.c}};   // wall cladding hangs off the girts; its weight goes down the wall bracing, not into the portal bending
  cases.Q=grav(gd.q);
  cases.S=grav(gd.s);
  /* wind: net pressure p (kPa, + = toward the surface) times the loaded width, applied normal to each member */
  const wl=pOf=>m=>{const p=pOf(m);return{wx:0,wy:(m.yIn?1:-1)*p*trib}};   // inward normal = local +y when +y faces inside
  const hd=dd=>h/dd;
  for(const [dir,label] of [['A','from GL-A'],['B','from GL-B']]){
    for(const set of [0,1]){             // 0: Cpe min (suction), 1: Cpe max
      for(const ci of ['max','min']){
        const cpi=wd.cpi[ci],q=wd.qu;
        const fn=m=>{const windward=m.side===dir,ext=(()=>{
            if(m.kind==='col')return windward?.7:cpLee(wd.alpha,W/L);   // d/b with the wind across the building
            if(gable&&wd.alpha>=10)return windward?cpRoofUp(wd.alpha,hd(W))[set]:cpRoofDown(wd.alpha);
            if(!gable&&wd.alpha>=10&&dir==='B')return cpRoofUp(wd.alpha,hd(W))[set];     // single slope, wind onto the low side
            /* roof < 10° (or single slope with wind from the high side): by distance from the windward eave, at mid-length of each roof member */
            const xm=m.side==='B'?(gable?W/4:W/2):(gable?3*W/4:W/2),dist=dir==='B'?xm:W-xm;return cpRoofFlat(dist,h,hd(W))[set]})();
          const kaM=m.kind==='raf'?ka:1;return q*(ext*kaM-cpi)};
        cases[`W${dir}${set?'+':'-'}${ci==='max'?'i+':'i-'}`]=wl(fn);
      }
    }
  }
  /* longitudinal wind (from GL-1 and from GL-N): side walls and roof by distance of this frame from the windward end */
  for(const [dir,dist] of [['1',zFront],['N',L-zFront]]){
    for(const ci of ['max','min']){
      const cpi=wd.cpi[ci],q=wd.qu,cr=cpRoofFlat(dist,h,hd(L))[0],cw=cpSide(dist/h);
      cases[`W${dir}${ci==='max'?'i+':'i-'}`]=wl(m=>q*((m.kind==='raf'?cr:cw)*ka-cpi));
    }
  }
  /* sign: external coefficients are + toward the surface (pressure), - away (suction); internal pressure
     acts outward, so the net (Cpe Ka - Cpi) q is + inward and is applied along each member's inward normal */
  return cases;
}

/* ---------------------------------------------------------------- COMBINATIONS (AS/NZS 1170.0 4.2) */
function combos(caseNames){
  const W=caseNames.filter(n=>/^W/.test(n));
  const uls=[{n:'1.35G',f:{G:1.35}},{n:'1.2G+1.5Q',f:{G:1.2,Q:1.5}},{n:'1.2G+Su',f:{G:1.2,S:1}}];
  for(const w of W){uls.push({n:`1.2G+Wu (${w})`,f:{G:1.2,[w]:1}});uls.push({n:`0.9G+Wu (${w})`,f:{G:.9,[w]:1}})}
  return uls;
}
const combine=(res,f)=>{const ks=Object.keys(f),r0=res[ks[0]];
  return{mem:r0.mem.map((m,mi)=>({...m,pts:m.pts.map((p,pi)=>{let N=0,V=0,M=0;for(const k of ks){const q=res[k].mem[mi].pts[pi];N+=f[k]*q.N;V+=f[k]*q.V;M+=f[k]*q.M}return{s:p.s,N,V,M}})})),
    R:Object.fromEntries(Object.keys(r0.R).map(b=>[b,{H:ks.reduce((t,k)=>t+f[k]*res[k].R[b].H,0),V:ks.reduce((t,k)=>t+f[k]*res[k].R[b].V,0)}])),
    disp:Object.fromEntries(Object.keys(r0.disp).map(d=>[d,r0.disp[d].map((_,i)=>ks.reduce((t,k)=>t+f[k]*res[k].disp[d][i],0))]))}};

/* ---------------------------------------------------------------- MEMBER CHECKS */
function checkMember(m,cap,restr){   // m: combined member results; cap: {inner, outer} capacity sets (N, Nmm); returns worst
  let worst={u:0};
  for(const p of m.pts){
    const N=p.N*1e3,M=Math.abs(p.M)*1e6,V=Math.abs(p.V)*1e3,innerComp=(p.M>0)===m.yIn;
    const c=innerComp?cap.inner:cap.outer;
    let u,mode;
    if(N<0){const Nc=-N,an=Math.max(.05,1-Nc/c.Ne);const u1=Nc/c.phiNc+M/(c.phiMb*an),u2=Nc/cap.section.phiNc+M/c.phiMs;u=Math.max(u1,u2);mode=u1>=u2?'compression + bending (member)':'compression + bending (section)'}
    else{u=Math.max(N/c.phiNt+M/c.phiMb,M/c.phiMb);mode='bending'+(N>1?' + tension':'')}
    const us=V/c.phiVv,ubs=Math.sqrt((M/c.phiMs)**2+(V/c.phiVv)**2);
    if(us>u){u=us;mode='shear'}if(ubs>u){u=ubs;mode='bending + shear'}
    if(u>worst.u)worst={u,mode,s:p.s,N:p.N,M:p.M,V:p.V,innerComp};
  }
  return worst;
}

/* ---------------------------------------------------------------- PURLINS & GIRTS */
function purlinGirt(S,wd,gd,doc,cat){
  const span=Math.max(...S.bays),lapped=doc.desLapped==='lapped'&&S.bays.length>1,cosA=Math.cos(S.pitch*deg);
  const res={};
  /* roof: worst general-area suction is the first zone of Table 5.3(A) / 5.3(B) */
  const hdW=wd.h/wd.W,hdL=wd.h/wd.L,flat=Math.min(cpRoofFlat(0,wd.h,hdW)[0],cpRoofFlat(0,wd.h,hdL)[0]),up=wd.alpha>=10?cpRoofUp(wd.alpha,hdW):[flat,flat];
  const cpeMin=Math.min(flat,up[0]),cpeMax=wd.alpha>=10?Math.max(0,up[1]):0;
  const roof=(name,sp,klEdge)=>{const c=hatCapacity(name,span,lapped);if(!c||c.out)return{name,sp,ok:false,why:c?`span ${span.toFixed(2)} m is outside the table (${c.range[0]}–${c.range[1]} m)`:'not a top hat'};
    const G=(gd.gRoof*sp+c.kg*9.81e-3)*cosA,Q=gd.q*sp*cosA*cosA,Su=gd.s*sp*cosA*cosA;   // load normal to the purlin; Q and S are per plan area
    const Win=wd.qu*Math.max(0,cpeMax-wd.cpi.min)*sp,Wout=wd.qu*(-cpeMin*klEdge+wd.cpi.max)*sp,Wsout=wd.qs*(-cpeMin*klEdge+wd.cpi.max)*sp;
    const inw=Math.max(1.35*G,1.2*G+1.5*Q,1.2*G+Su,1.2*G+Win),outw=Math.max(0,Wout-.9*G),ws=Math.max(G+.7*Q,Wsout-G);
    const u=Math.max(inw/c.inward,outw/c.outward,ws/c.ws);
    return{name,sp,span,lapped,G,Q,Su,Win,Wout,inw,outw,ws,cap:c,u,ok:u<=1,kgm2:c.kg/sp}};
  const wall=(name,sp,klEdge)=>{const c=hatCapacity(name,span,lapped);if(!c||c.out)return{name,sp,ok:false,why:c?`span ${span.toFixed(2)} m is outside the table`:'not a top hat'};
    const inw=wd.qu*(.7-wd.cpi.min)*sp,outw=wd.qu*(.65*klEdge+wd.cpi.max)*sp,ws=wd.qs*Math.max(.7-wd.cpi.min,.65*klEdge+wd.cpi.max)*sp;
    const u=Math.max(inw/c.inward,outw/c.outward,ws/c.ws);return{name,sp,span,lapped,inw,outw,ws,cap:c,u,ok:u<=1,kgm2:c.kg/sp}};
  const pur=cat.pur[S.pur][0],gir=cat.gir[S.gir][0];
  res.purlin=roof(pur,S.psp,1);res.purlinEdge=roof(pur,S.psp,1.5);res.girt=wall(gir,S.gsp,1);res.girtEdge=wall(gir,S.gsp,1.5);
  /* edge zones (Kl = 1.5 within a of the roof edges and wall corners): the spacing that works there with the same section */
  const edgeSp=(fn,name,sp)=>{for(let s=Math.round(sp*10)/10;s>=.3;s=Math.round((s-.1)*10)/10){const r=fn(name,s,1.5);if(r.ok)return s}return null};
  res.purlinEdgeSp=res.purlinEdge.ok?S.psp:edgeSp(roof,pur,S.psp);res.girtEdgeSp=res.girtEdge.ok?S.gsp:edgeSp(wall,gir,S.gsp);
  res.cpeMin=cpeMin;res.cpeMax=cpeMax;res.span=span;res.lapped=lapped;
  res.fns={roof,wall};
  return res;
}

/* ---------------------------------------------------------------- END-WALL POSTS, BRACING, FOOTINGS */
function endPosts(S,wd,cat,doc){
  if(!(S.endposts&&S.W>6))return null;const n=Math.ceil(S.W/4.5)-1,sp=S.W/(n+1),t=Math.tan(S.pitch*deg);
  const xs=Array.from({length:n},(_,k)=>(k+1)*sp),Hp=Math.max(...xs.map(x=>S.type==='gable'?S.H+Math.min(x,S.W-x)*t:S.H+x*t));   // tallest post
  const name=cat.col[S.postIndex??1][0],p=mcProps(name,false);if(!p)return null;
  const w=wd.qu*Math.max(.7-wd.cpi.min,.65+wd.cpi.max)*sp,M=w*Hp*Hp/8,V=w*Hp/2;
  const lb=Math.min(Hp,restraint(S,doc).colInner)*1e3;   // inside flange restrained by fly braces at the column spacing (suction governs)
  const capIn=mcCapacity(p,{x:Hp*1e3,y:lb,z:lb,b:lb});
  const u=Math.max(M*1e6/capIn.phiMb,V*1e3/capIn.phiVv);
  return{name,n,sp,Hp,w,M,V,phiMb:capIn.phiMb/1e6,phiVv:capIn.phiVv/1e3,u,ok:u<=1,defl:5*(wd.qs/wd.qu*w)*Hp**4/(384*E*1e3*p.Ix*1e-12)};
}
function bracing(S,wd,cat){
  const t=Math.tan(S.pitch*deg),hEnd=S.H+(S.type==='gable'?S.W/2*t:S.W*t)/2,A=S.W*hEnd;
  const F=wd.qu*(.7+Math.abs(cpLee(0,wd.L/S.W)))*A;   // total longitudinal force on the end walls (wind parallel to the ridge: d/b = L/W), kN
  const top=F/2;                                             // half to the roof plane, half straight to the end-wall base
  const bb=S.braceBays||{},nb=S.bays.length,on=(k,i)=>bb[k+'-'+i]??(i===0||i===nb-1);
  const wallBays=k=>S.bays.map((_,i)=>i).filter(i=>on(k,i));
  const nl=wallBays('left').length,nr=wallBays('right').length,nroof=Math.max(1,wallBays('roofL').length);
  const perBay=n=>n?top/2/n:Infinity;
  const diag=(i,hgt)=>{const b=S.bays[i]??S.bays[0];return Math.hypot(b,hgt)/b};
  const Nl=nl?perBay(nl)*diag(wallBays('left')[0],S.H):null,Nr=nr?perBay(nr)*diag(wallBays('right')[0],S.H):null;
  /* 50 x 0.95 G550 strap brace, 6-14g tek screws each end (standard detail), tension only, AS/NZS 4600:
     strap: gross yield 0.9 Ag fy, net section across two screw holes 0.65 An fu; screws: bearing / tilting
     in the strap (t1) and the column flange (t2), cl 5.4.2.3, phi 0.5. Doubled strap: two straps on the same 6 screws. */
  const t1=.95,w=50,fy=550,fu=550,ds=6.3,ns=6,colT=(()=>{const p=mcProps(cat.col[S.col][0],false);return p?p.t:1.45})(),fu2=colT<1.5?520:480;
  const vb=(ta)=>{const r=colT/ta,a=Math.min(4.2*Math.sqrt(colT**3*ds)*fu2,2.7*ta*ds*fu,2.7*colT*ds*fu2),b=Math.min(2.7*ta*ds*fu,2.7*colT*ds*fu2);return r<=1?a:r>=2.5?b:a+(b-a)*(r-1)/1.5};
  const strap=Math.min(.9*w*t1*fy,.65*(w-2*ds)*t1*fu)/1e3,screws1=ns*.5*vb(t1)/1e3,screws2=ns*.5*vb(2*t1)/1e3;
  const one=Math.min(strap,screws1),two=Math.min(2*strap,screws2);
  const N=Math.max(Nl||0,Nr||0),layers=N<=one?1:2,phiNt=layers===1?one:two;
  return{F,top,nl,nr,nroof,N,phiNt,layers,strap,screws1,screws2,one,two,u:N/phiNt,ok:nl>0&&nr>0&&N<=phiNt,missing:!(nl>0&&nr>0)};
}
function footing(S,doc,R){   // R: worst {up, down, H} base reactions (kN)
  const pad=S.foundation.pad/1000,dep=S.foundation.depth/1000,A=S.foundation.shape==='round'?Math.PI*pad*pad/4:pad*pad,Wt=A*dep*24;
  const qu=+(doc.desBearing??300)||300,phi=.5;
  const uUp=R.up>0?R.up/(.9*Wt):0,uBear=(R.down+1.2*Wt)/(phi*qu*A);
  /* smallest square pad (50 mm steps) at this depth that works */
  let need=null;for(let b=.3;b<=3.0001;b+=.05){const a=b*b,w=a*dep*24;if((R.up<=0||R.up<=.9*w)&&(R.down+1.2*w)<=phi*qu*a){need=Math.round(b*1000);break}}
  return{pad:pad*1000,dep:dep*1000,A,Wt,qu,phi,uUp,uBear,u:Math.max(uUp,uBear),ok:Math.max(uUp,uBear)<=1,need};
}

/* ---------------------------------------------------------------- WHOLE BUILDING */
function frameLines(S){const n=S.bays.length+1,z=[0];S.bays.forEach(b=>z.push(z.at(-1)+b));
  return z.map((zz,i)=>({i,z:zz,trib:((i>0?S.bays[i-1]:0)+(i<n-1?S.bays[i]:0))/2,pair:S.system==='cold'&&(S.frames||[])[i]==='double'}))}
function restraint(S,doc){
  const fc=Math.max(1,Math.round(+doc.desFlyCol||2)),fr=Math.max(1,Math.round(+doc.desFlyRaf||2));
  return{colOuter:S.gsp,colInner:Math.min(S.H,S.gsp*fc),rafOuter:S.psp,rafInner:S.psp*fr,fc,fr};
}
function designFrame(S,doc,wd,gd,cat,line,o={}){
  const colP=mcProps(cat.col[S.col][0],line.pair),rafP=mcProps(cat.raf[S.raf][0],line.pair);if(!colP||!rafP)return null;
  const purKg=(cat.pur[S.pur][3]||0)/S.psp,props={col:colP,raf:rafP,purKgM2:purKg};
  const trib=Math.max(line.trib,.5),cases=frameCases(S,wd,gd,props,trib,line.z);
  const fixedBase=doc.desBase==='fixed',an=analyseFrame(S,props,cases,{fixedBase,ns:o.ns||8});
  const rs=restraint(S,doc),t=Math.tan(S.pitch*deg),rafL=S.type==='gable'?S.W/2/Math.cos(S.pitch*deg):S.W/Math.cos(S.pitch*deg);
  const kx=fixedBase?1.2:2.2,mm=v=>v*1e3;
  const colCap={inner:mcCapacity(colP,{x:mm(kx*S.H),y:mm(rs.colInner),z:mm(rs.colInner),b:mm(rs.colInner)}),outer:mcCapacity(colP,{x:mm(kx*S.H),y:mm(rs.colInner),z:mm(rs.colInner),b:mm(rs.colOuter)}),section:mcCapacity(colP,{x:1,y:1,z:1,b:1})};
  const rafLe=S.type==='gable'?S.W/Math.cos(S.pitch*deg):rafL;
  const rafCap={inner:mcCapacity(rafP,{x:mm(rafLe),y:mm(rs.rafInner),z:mm(rs.rafInner),b:mm(rs.rafInner)}),outer:mcCapacity(rafP,{x:mm(rafLe),y:mm(rs.rafInner),z:mm(rs.rafInner),b:mm(rs.rafOuter)}),section:mcCapacity(rafP,{x:1,y:1,z:1,b:1})};
  const CB=combos(Object.keys(cases));let col={u:0},raf={u:0},Rup=0,Rdown=0,Rh=0,govC='',govR='';
  for(const c of CB){const r=combine(an.res,c.f);
    for(const m of r.mem){const w=checkMember(m,m.kind==='col'?colCap:rafCap);if(m.kind==='col'&&w.u>col.u){col={...w,combo:c.n,side:m.side}}if(m.kind==='raf'&&w.u>raf.u){raf={...w,combo:c.n,side:m.side}}}
    for(const b of Object.values(r.R)){if(b.V<-Rup)Rup=-b.V;if(b.V>Rdown)Rdown=b.V;Rh=Math.max(Rh,Math.abs(b.H))}}
  /* serviceability: eave sway under Ws (G + Ws) and apex / ridge deflection under G + 0.7Q */
  let sway=0,vert=0,swayC='',vertC='';const k=wd.qs/wd.qu;
  for(const w of Object.keys(cases).filter(n=>/^W/.test(n))){const r=combine(an.res,{G:1,[w]:k});const d=Math.max(Math.abs(r.disp.eaveA[0]),Math.abs(r.disp.eaveB[0]));if(d>sway){sway=d;swayC=w}
    const v=Math.max(...r.disp.raf.map(Math.abs));if(v>vert){vert=v;vertC='G + Ws ('+w+')'}}
  {const r=combine(an.res,{G:1,Q:.7});const v=Math.max(...r.disp.raf.map(Math.abs));if(v>vert){vert=v;vertC='G + 0.7Q'}}
  const swayLim=S.H/(+doc.desSwayLim||150),vertLim=S.W/(+doc.desVertLim||180);
  return{line,colP,rafP,colCap,rafCap,col,raf,R:{up:Rup,down:Rdown,H:Rh},sway,swayLim,swayC,vert,vertLim,vertC,uSway:sway/swayLim,uVert:vert/vertLim,rs,kx,an,cases:Object.keys(cases),trib};
}
function design(S,doc,cat,snowKPa,o={}){
  if(S.system!=='cold')return{unsupported:'The design check covers cold rolled framing (Metalcraft MC portals, MS Top Hat purlins and girts). Hot rolled framing needs specific design.'};
  const wd=windData(S,doc),gd=gravityData(S,doc,snowKPa);
  const lines=frameLines(S),pick=o.quick?[lines[0],lines[1]||lines[0],lines.reduce((a,b)=>b.trib>a.trib?b:a)]:lines;
  const frames=[...new Set(pick)].map(l=>designFrame(S,doc,wd,gd,cat,l,o)).filter(Boolean);
  const worst=k=>frames.reduce((a,f)=>f[k].u>a[k].u?f:a,frames[0]);
  const fc=worst('col'),fr=worst('raf');
  const R={up:Math.max(...frames.map(f=>f.R.up)),down:Math.max(...frames.map(f=>f.R.down)),H:Math.max(...frames.map(f=>f.R.H))};
  const pg=purlinGirt(S,wd,gd,doc,cat),posts=endPosts(S,wd,cat,doc),br=bracing(S,wd,cat),ft=footing(S,doc,R);
  const sway=frames.reduce((a,f)=>f.uSway>a.uSway?f:a,frames[0]),vert=frames.reduce((a,f)=>f.uVert>a.uVert?f:a,frames[0]);
  const rafT=mcProps(cat.raf[S.raf][0],false).t;
  const checks=[
    {k:'col',name:'Portal columns',sec:fc.colP.name+(fc.line.pair?' (pair)':''),u:fc.col.u,where:`GL-${fc.line.i+1}, GL-${fc.col.side} column · ${fc.col.mode} · ${fc.col.combo}`},
    {k:'raf',name:'Portal rafters',sec:fr.rafP.name+(fr.line.pair?' (pair)':''),u:fr.raf.u,where:`GL-${fr.line.i+1} · ${fr.raf.mode} · ${fr.raf.combo}`},
    {k:'sway',name:'Eave sway (SLS)',sec:`${(sway.sway*1000).toFixed(0)} mm (limit H/${+doc.desSwayLim||150} = ${(sway.swayLim*1000).toFixed(0)})`,u:sway.uSway,where:`GL-${sway.line.i+1} · G + Ws`},
    {k:'vert',name:'Apex deflection (SLS)',sec:`${(vert.vert*1000).toFixed(0)} mm (limit span/${+doc.desVertLim||180} = ${(vert.vertLim*1000).toFixed(0)})`,u:vert.uVert,where:`GL-${vert.line.i+1} · ${vert.vertC}`},
    {k:'pur',name:'Purlins',sec:pg.purlin.name+` @ ${Math.round(S.psp*1000)}`,u:pg.purlin.ok===false&&pg.purlin.why?9:pg.purlin.u,where:pg.purlin.why||`${pg.lapped?'lapped':'single'} span ${pg.span.toFixed(2)} m · ${pg.purlin.u>=0?worstOf(pg.purlin):''}`},
    {k:'gir',name:'Girts',sec:pg.girt.name+` @ ${Math.round(S.gsp*1000)}`,u:pg.girt.ok===false&&pg.girt.why?9:pg.girt.u,where:pg.girt.why||`${pg.lapped?'lapped':'single'} span ${pg.span.toFixed(2)} m · ${worstOf(pg.girt)}`},
    ...(posts?[{k:'post',name:'End-wall posts',sec:posts.name,u:posts.u,where:`${posts.n} per end at ${(posts.sp*1000).toFixed(0)} · ${posts.Hp.toFixed(2)} m tall · M* ${posts.M.toFixed(1)} kNm / φMb ${posts.phiMb.toFixed(1)}`}]:[]),
    {k:'brace',name:'Wall strap bracing',sec:`Strap 50 × 0.95${br.layers===2?', doubled':''}`,u:br.missing?9:br.u,where:br.missing?'Each side wall needs at least one braced bay':`N* ${br.N.toFixed(1)} kN / φNt ${br.phiNt.toFixed(1)} kN · 6-14g tek screws each end${br.u>1?' — add braced bays':''}`},
    {k:'foot',name:'F1 pad footings',sec:`${ft.pad} sq × ${ft.dep} deep`,u:ft.u,where:`uplift ${R.up.toFixed(1)} kN · down ${R.down.toFixed(1)} kN · bearing ${ft.phi}×${ft.qu} kPa${ft.need?` · minimum ${ft.need} sq`:''}`}];
  const warn=[];
  if(pg.purlinEdgeSp!=null&&pg.purlinEdgeSp<S.psp-1e-9)warn.push(`Roof edge zones (within ${wd.a.toFixed(1)} m of the roof edges, Kl = 1.5): purlins at ${Math.round(pg.purlinEdgeSp*1000)} mm maximum, or a heavier section there.`);
  if(pg.purlinEdgeSp==null)warn.push(`Roof edge zones (within ${wd.a.toFixed(1)} m of the edges): ${pg.purlin.name} does not work at any spacing — use a heavier purlin.`);
  if(pg.girtEdgeSp!=null&&pg.girtEdgeSp<S.gsp-1e-9)warn.push(`Wall edge zones (within ${wd.a.toFixed(1)} m of the corners, Kl = 1.5): girts at ${Math.round(pg.girtEdgeSp*1000)} mm maximum.`);
  if(rafT<pg.purlin.cap?.fixT)warn.push(`Purlin fixings: the Metalcraft table assumes a G450 support at least ${pg.purlin.cap.fixT} mm thick; the rafter is ${rafT} mm — check the screw capacity.`);
  if(wd.dom)warn.push('Internal pressure assumes a dominant opening (roller doors open or failed in the storm). If the doors are wind-rated and closed in the design storm, set "Dominant opening" to No.');
  if(wd.mlee>1)warn.push(`Lee zone: M_lee = ${wd.mlee.toFixed(2)} used — confirm the site multiplier.`);
  if(wd.mt>1&&topoMt(doc).src!=='entered')warn.push(`Topographic multiplier ${wd.mt.toFixed(2)} is a screening value — enter the site value under Design loads.`);
  const ok=checks.every(c=>c.u<=1);
  return{ok,wd,gd,frames,fc,fr,pg,posts,br,ft,R,checks,warn,restraint:restraint(S,doc)};
}
function worstOf(r){if(!r||!r.cap||r.why)return'';const a=[['inward',r.inw/r.cap.inward],['outward',r.outw/r.cap.outward],['deflection',r.ws/r.cap.ws]].sort((x,y)=>y[1]-x[1])[0];return`${a[0]} governs`}

/* ---------------------------------------------------------------- AUTO-SIZING */
function autoSize(S0,doc,cat,snowKPa,o={}){
  const S=JSON.parse(JSON.stringify(S0)),log=[];S.frames=!o.resetFrames&&S.frames&&S.frames.length===S.bays.length+1?S.frames:S.bays.concat(0).map((_,i,a)=>i>0&&i<a.length-1?'double':'single');   // resetFrames: start again from ends single, internal pairs
  /* purlins and girts: lightest per m² at the current spacing */
  const hatsByKg=cat.pur.map((h,i)=>({i,kg:h[3]})).sort((a,b)=>a.kg-b.kg);
  const wd=windData(S,doc),gd=gravityData(S,doc,snowKPa);
  for(const k of ['pur','gir']){let best=null;for(const h of hatsByKg){const T={...S,[k]:h.i},pg=purlinGirt(T,wd,gd,doc,cat),r=k==='pur'?pg.purlin:pg.girt;if(r.ok){best=h.i;break}}
    if(best!=null)S[k]=best;else log.push(k==='pur'?'No MS Top Hat purlin works at this span and spacing — reduce the bay or the purlin spacing.':'No MS Top Hat girt works at this span and spacing — reduce the bay or the girt spacing.')}
  /* portal columns and rafters: start light and step up whichever member is overstressed (sway: whichever step
     stiffens the frame more per kg), then try stepping each back down; if single sections cannot work, try
     back-to-back pairs on every frame */
  const all=cat.col.map((c,i)=>({i,kg:c[3]||0})).sort((a,b)=>a.kg-b.kg).map(x=>x.i);
  let order=o.allow?all.filter(i=>o.allow(cat.col[i][0])):all;   // portal sizes limited to those with standard connections
  if(!order.length){order=all;log.push('No section has a standard knee / apex connection at this roof pitch — sized without that limit; the connections are specific design.')}
  const pos=i=>order.indexOf(i);
  const frameKeys=['col','raf','sway','vert'],u=d=>Object.fromEntries(d.checks.filter(x=>frameKeys.includes(x.k)).map(x=>[x.k,x.u]));
  const run=T=>{tried++;return u(design(T,doc,cat,snowKPa,{quick:true,ns:6}))};
  let tried=0;
  const search=frames=>{let T={...S,frames,col:order[0],raf:order[0]},U=run(T);
    for(let it=0;it<60;it++){
      if(Object.values(U).every(v=>v<=1))break;
      const up=k=>{const p=pos(T[k]);return p<order.length-1?{...T,[k]:order[p+1]}:null};
      let next=null;
      if(U.col>1&&U.col>=U.raf)next=up('col');else if(U.raf>1)next=up('raf');else if(U.col>1)next=up('col');
      if(!next){const a=up('col'),b=up('raf');const ua=a&&run(a),ub=b&&run(b);
        const score=(x,ux)=>x&&ux?Math.max(ux.sway,ux.vert):Infinity;next=score(a,ua)<=score(b,ub)?a:b;if(!next)return null}
      if(!next)return null;T=next;U=run(T)}
    if(!Object.values(U).every(v=>v<=1))return null;
    for(const k of ['raf','col'])for(;;){const p=pos(T[k]);if(p===0)break;const D2={...T,[k]:order[p-1]},U2=run(D2);if(Object.values(U2).every(v=>v<=1)){T=D2}else break}
    const full=u(design(T,doc,cat,snowKPa,{ns:8}));return Object.values(full).every(v=>v<=1)?T:null};
  let best=search(S.frames);
  if(!best&&S.frames.some(f=>f!=='double')){best=search(S.frames.map(()=>'double'));if(best)log.push('Single C portals do not work for this shed, so every frame is now a back-to-back pair.')}
  /* the standard haunch and apex brackets join a column and rafter of the same depth: bring the shallower member up
     to the deeper one's depth (lightest thickness at that depth that still passes) */
  const depth=i=>Math.round(parseFloat(String(cat.col[i][0]).replace(/^MC\s*/,'')))||0;
  if(best&&o.sameDepth!==false&&depth(best.col)!==depth(best.raf)){const kg=i=>cat.col[i][3]||0,combos=[];let fixed=null;
    for(const d of [...new Set(order.map(depth))])if(d>=Math.min(depth(best.col),depth(best.raf))){const at=order.filter(i=>depth(i)===d);for(const c of at)for(const r of at)combos.push({col:c,raf:r,kg:kg(c)+kg(r)})}
    combos.sort((x,y)=>x.kg-y.kg);
    for(const c of combos){const T={...best,col:c.col,raf:c.raf},U=run(T);if(Object.values(U).every(v=>v<=1)&&Object.values(u(design(T,doc,cat,snowKPa,{ns:8}))).every(v=>v<=1)){fixed=T;break}}
    if(fixed){best=fixed;log.push(`Columns and rafters both MC${depth(best.col)} — the standard brackets join members of the same depth.`)}
    else log.push('Columns and rafters are different depths — the standard brackets need the same depth, so these connections are specific design.')}
  if(best){S.col=best.col;S.raf=best.raf;S.frames=best.frames}
  else log.push('No MC column / rafter combination passes, even as back-to-back pairs — reduce the span or bay spacing, add fly braces at every girt and purlin, or use a fixed base (specific design).');
  /* end-wall posts */
  if(S.endposts&&S.W>6){let ok=false;for(const ci of all){const c={i:ci};const T={...S,postIndex:c.i},p=endPosts(T,wd,cat,doc);if(p&&p.ok){S.postIndex=c.i;ok=true;break}}if(!ok)log.push('No single MC section works for the end-wall posts — add posts (narrower spacing) or use specific design.')}
  /* footings */
  const d=design(S,doc,cat,snowKPa,{});if(d.ft&&d.ft.need)S.foundation={...S.foundation,pad:Math.max(d.ft.need,400)};
  return{S,log,tried};
}


/* ---------------------------------------------------------------- SPACE GASS EXPORT
   SPACE GASS text file (format of a SPACE GASS 14.25 export, "Version 1265"): every frame line as its own 2D
   portal in the global X-Y plane (Y up), placed at -z along the building like a SPACE GASS 3D model. Each frame
   is held out of its plane (Z, RX, RY restrained at every node) so the frames are independent, as in the design
   check. Units m, mm, kN, kPa. Load cases: G, Q, S, the wind cases of the design check; ULS and SLS combinations. */
function spaceGass(S,doc,cat,snowKPa,o={}){
  if(S.system!=='cold')return null;
  const wd=windData(S,doc),gd=gravityData(S,doc,snowKPa),lines=frameLines(S),g=frameGeom(S),fixedBase=doc.desBase==='fixed';
  const num=v=>{const r=Math.round(v*1e7)/1e7;return Object.is(r,-0)?'0':String(r)},row=a=>a.map(x=>typeof x==='number'?num(x):x).join(',');
  const secs=[],secOf=(name,pair)=>{const k=name+'|'+(pair?2:1);let s=secs.find(x=>x.k===k);if(!s){s={k,id:secs.length+1,p:mcProps(name,pair)};secs.push(s)}return s.id};
  const nodes=[],mems=[],rest=[],loads=[],caseNames=[],checks=[];
  for(const line of lines){
    const colP=mcProps(cat.col[S.col][0],line.pair),rafP=mcProps(cat.raf[S.raf][0],line.pair);if(!colP||!rafP)return null;
    const props={col:colP,raf:rafP,purKgM2:(cat.pur[S.pur][3]||0)/S.psp},trib=Math.max(line.trib,.5),cases=frameCases(S,wd,gd,props,trib,line.z);
    if(!caseNames.length)caseNames.push(...Object.keys(cases));
    const n0=nodes.length;g.P.forEach(p=>nodes.push([p[0],p[1],-line.z]));
    g.base.forEach(b=>rest.push([n0+b+1,fixedBase?'FFFFFF':'FFFFFR']));
    g.P.forEach((_,i)=>{if(!g.base.includes(i))rest.push([n0+i+1,'RRFFFR'])});
    let Gv=0;
    g.mem.forEach(m=>{const a=g.P[m.i],b=g.P[m.j],L=Math.hypot(b[0]-a[0],b[1]-a[1]),c=(b[0]-a[0])/L,s=(b[1]-a[1])/L;
      const mid=[(a[0]+b[0])/2,(a[1]+b[1])/2],toIn=[S.W/2-mid[0],S.H/2-mid[1]],yIn=(-s*toIn[0]+c*toIn[1])>0;
      const id=mems.length+1,mi={...m,L,c,s,yIn};
      mems.push({id,a:n0+m.i+1,b:n0+m.j+1,sec:secOf((m.kind==='col'?cat.col[S.col]:cat.raf[S.raf])[0],line.pair),gl:line.i+1,kind:m.kind,side:m.side});
      caseNames.forEach((cn,ci)=>{const w=cases[cn](mi),fx=w.wx*c-w.wy*s,fy=w.wx*s+w.wy*c;   // member local -> global axes
        if(Math.abs(fx)>1e-9||Math.abs(fy)>1e-9)loads.push([ci+1,id,fx,fy]);if(cn==='G')Gv+=-fy*L})});
    checks.push(`GL-${line.i+1}: ${line.pair?'back-to-back pair':'single C'}, loaded width ${trib.toFixed(3)} m, total G down ${Gv.toFixed(2)} kN`);
  }
  const k=wd.qs/wd.qu,W=caseNames.filter(n=>/^W/.test(n)),cid=n=>caseNames.indexOf(n)+1;
  const uls=combos(caseNames).map((c,i)=>({id:101+i,n:c.n,f:c.f}));
  const sls=[{n:'G + 0.7Q (SLS)',f:{G:1,Q:.7}},...W.map(w=>({n:`G + Ws (${w})`,f:{G:1,[w]:k}}))].map((c,i)=>({id:201+i,...c}));
  const caseTitle={G:'G (dead + self weight)',Q:'Q (roof live)',S:'Su (snow)'};
  const wTitle=n=>{const m=/^W([AB1N])([+-])?i([+-])$/.exec(n);if(!m)return n;const from={A:'from GL-A',B:'from GL-B',1:'from GL-1',N:`from GL-${lines.length}`}[m[1]];
    return`Wu ${from}${m[2]?(m[2]==='+'?', Cpe max':', Cpe min'):''}, Cpi ${m[3]==='+'?'max':'min'} (${n})`};
  const L=[];
  L.push('SPACE GASS Text File - Version 1265','',
    '# Generated by the Cold Rolled Shed Designer'+(o.job?' - '+String(o.job).replace(/[\r\n]+/g,' '):''),
    `# ${S.type==='gable'?'Gable':'Single slope'} portal shed: span ${S.W} m, eave ${S.H} m, pitch ${S.pitch} deg, ${lines.length} frame lines, ${fixedBase?'fixed':'pinned'} bases`,
    '# Each frame line is a separate 2D frame in the X-Y plane at Z = -(distance from GL-1); Z, RX and RY are restrained',
    '# at every node so the frames work independently, as in the design check.',
    `# Wind: qu ${wd.qu.toFixed(3)} kPa, qs ${wd.qs.toFixed(3)} kPa (SLS cases = ULS wind x ${k.toFixed(4)}). Snow ${gd.s.toFixed(3)} kPa, roof dead ${gd.gRoof} kPa, live ${gd.q} kPa.`,
    '# Member loads are uniform, in global axes, per metre of member length. Check after import:',
    ...checks.map(c=>'#   '+c),'',
    'UNITS LENGTH:m, SECTION:mm, STRENGTH:MPa, DENSITY:t/m^3, TEMP:Celsius, FORCE:kN, MOMENT:kNm, MASS:t, ACC:g\'s, TRANS:mm, STRESS:MPa','');
  L.push('NODES',...nodes.map((p,i)=>row([i+1,p[0],p[1],p[2]])));
  L.push('MEMBERS',...mems.map(m=>row([m.id,0,0,'','N',m.a,m.b,m.sec,1,'FFFFFF','FFFFFF',0,0,0,0,0])));
  L.push('RESTRAINTS',...rest.sort((a,b)=>a[0]-b[0]).map(r=>row([r[0],r[1],'N',0,0,0,0,0,0,0,0])));
  L.push('SECTIONS');
  /* St Venant J with round corners (inside radius R), as the SPACE GASS NZCold library gives it */
  const Jr=p=>{const g2=MCF.mc[p.name.replace(/\s+/g,' ').replace(/\s*\((\d+)\)/,' ($1)')],t=p.t;return p.J-(p.pair?2:1)*t**3/3*4*(2-Math.PI/2)*((g2.R||4)+t/2)};
  for(const s of secs){const p=s.p,fu=p.t<1.5?520:480;
    if(!p.pair){const g2=MCF.mc[p.name.replace(/\s+/g,' ').replace(/\s*\((\d+)\)/,' ($1)')],D=p.D,B=p.B,t=p.t,lip=g2.lip,R=g2.R||4,x1=D/2-lip,x2=D/2-t/2,y=B-t;
      L.push(row([s.id,`"${p.name}"`,'"NZCold"',`"S${s.id}"`,p.A,Jr(p),p.Iy,p.Ix,0,0,0,1,1,1,1,1]),
        row([24,6,D,B,B,0,0,lip,lip,t,0,R,...Array(10).fill(0)]),row([0,0,0,0,0,0,0,4]),row([p.fy,0,fu])+',',
        ...[[x1,y],[x2,y],[x2,0],[-x2,0],[-x2,y],[-x1,y]].map(q=>row([q[0],q[1],-1])+','))}
    else L.push(row([s.id,`"2-${p.name} back-to-back"`,'""',`"S${s.id}"`,p.A,Jr(p),p.Iy,p.Ix,0,0,0,1,1,1,1,1]),
        row([0,0,...Array(20).fill(0)]),row([0,0,0,0,0,0,0,0]),row([p.fy,p.fy,fu,p.fy,p.fy,fu])+',')}
  L.push('MATERIALS',row([1,'"STEEL"','"Aust"',200000,.25,7.85,'0.1170000E-04',0]));
  L.push('MEMBFORCES',...loads.map(l=>row([l[0],l[1],1,'A','%',0,100,l[2],l[2],l[3],l[3],0,0,0])));
  L.push('COMBINATIONS',...[...uls,...sls].flatMap(c=>Object.entries(c.f).map(([n,f])=>row([c.id,cid(n),f]))));
  L.push('TITLES',...caseNames.map((n,i)=>row([i+1,`"${caseTitle[n]||wTitle(n)}"`])),...[...uls,...sls].map(c=>row([c.id,`"${c.n.replace(/"/g,"'")}"`])));
  L.push('LOAD CASE GROUPS',row([1,'"ULS"',uls[0].id,-uls.at(-1).id]),row([2,'"SLS"',sls[0].id,-sls.at(-1).id]));
  L.push('END','');
  return{text:L.join('\r\n'),nodes:nodes.length,members:mems.length,cases:caseNames.length,combos:uls.length+sls.length,sections:secs.map(s=>s.p.name+(s.p.pair?' (pair)':''))};
}

const API={spaceGass,windData,gravityData,mcProps,mcCapacity,dsmSectionCheck,hatCapacity,analyseFrame,frameGeom,design,autoSize,cpRoofFlat,cpRoofUp,cpLee,cpSide,vR,mzcat,kaOf,combos,combine,frameLines};
if(typeof module!=='undefined')module.exports=API;else root.DESIGN=API;
})(typeof window!=='undefined'?window:globalThis);
