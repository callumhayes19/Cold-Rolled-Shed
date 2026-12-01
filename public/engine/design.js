/* =====================================================================
   COLD ROLLED SHED — STRUCTURAL DESIGN & CONNECTION ENGINE (v2)
   Loads to AS/NZS 1170.0 / .1 / .2:2021 / .3, 2D stiffness portal frame analysis,
   member & connection checks to AS/NZS 4600:2018 (DSM + bolt group / bearing),
   purlins and girts from Metalcraft MS Top Hat tables.
   Units: kN, m, kPa unless stated (sections & holes in mm).
   ===================================================================== */
(function(root){
'use strict';
const MCF=(typeof METALCRAFT!=='undefined')?METALCRAFT:(typeof require==='function'?require('./data/metalcraft.js'):null);
const CONN=(typeof CONNECTIONS!=='undefined')?CONNECTIONS:(typeof require==='function'?require('./data/connections.js'):null);

if(MCF&&MCF.hats&&MCF.hats['100 x 0.75']&&MCF.hats['100 x 0.75'].lapped){
  const r22=MCF.hats['100 x 0.75'].lapped.find(r=>Math.abs(r[0]-2.2)<1e-6);
  if(r22&&r22[3]>8)r22[3]=6.22;
}

const E=200000,G=80000;
const deg=Math.PI/180,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const lerp=(x,xs,ys)=>{
  if(x<=xs[0])return ys[0];
  for(let i=1;i<xs.length;i++)if(x<=xs[i])return ys[i-1]+(ys[i]-ys[i-1])*(x-xs[i-1])/(xs[i]-xs[i-1]);
  return ys[ys.length-1];
};

/* ---------------------------------------------------------------- WIND — AS/NZS 1170.2:2021 */
const VR_R=[1,5,10,20,25,50,100,200,250,500,1000,2000,2500,5000,10000];
const VR={A:[30,32,34,37,37,39,41,43,43,45,46,48,48,50,51],W:[34,39,41,43,43,45,47,49,49,51,53,54,55,56,57]};
const vR=(region,R)=>lerp(Math.log(R),VR_R.map(Math.log),VR[region==='W'?'W':'A']);

const MZ_Z=[3,5,10,15,20,30,40,50,75,100];
const MZ={
  TC1:[.99,1.05,1.12,1.16,1.19,1.22,1.24,1.25,1.27,1.29],
  TC2:[.91,.91,1.00,1.05,1.08,1.12,1.16,1.18,1.22,1.24],
  'TC2.5':[.87,.87,.92,.97,1.01,1.06,1.10,1.13,1.17,1.20],
  TC3:[.83,.83,.83,.89,.94,1.00,1.04,1.07,1.12,1.16],
  TC4:[.75,.75,.75,.75,.75,.80,.85,.90,.98,1.03]
};
const mzcat=(tc,z)=>lerp(z,MZ_Z,MZ[tc]||MZ.TC2);

const RP={1:{wu:100,su:50},2:{wu:500,su:150},3:{wu:1000,su:250}},R_SLS=25;
const MH_CREST={gentle:1.0,low:1.08,mild:1.14,moderate:1.2,steep:1.3};

function topoMt(doc){
  if(Number.isFinite(+doc.desMt)&&+doc.desMt>=1&&String(doc.desMt).trim()!=='')return{mt:+doc.desMt,src:'entered'};
  if(doc.topoPos==='crest')return{mt:MH_CREST[doc.gradient]||1,src:'crest zone, '+(doc.gradient||'gentle')+' gradient (screening value)'};
  if(doc.topoPos==='outer')return{mt:1+((MH_CREST[doc.gradient]||1)-1)/2,src:'outer zone, '+(doc.gradient||'gentle')+' gradient (screening value)'};
  if(doc.topoPos==='valley')return{mt:1.1,src:'accelerated valley (screening value)'};
  return{mt:1,src:'not on a hill or escarpment'};
}

const cpSide=d=>d<=1?-.65:d<=2?-.5:d<=3?-.3:-.2;

function cpLee(alpha,dOverB){
  const flat=lerp(dOverB,[1,2,4],[-.5,-.3,-.2]);
  if(alpha<10)return flat;
  if(alpha<15)return lerp(alpha,[10,15],[flat,-.3]);
  return lerp(alpha,[15,20,25],[-.3,-.4,-.5]);
}

function cpRoofFlat(dist,h,hd){
  const z=dist/h;
  const lo=[[.5,-.9,-.4],[1,-.9,-.4],[2,-.5,0],[3,-.3,.1],[1e9,-.2,.2]];
  const hi=[[.5,-1.3,-.6],[1,-.7,-.3],[2,-.7,-.3],[3,-.7,-.3],[1e9,-.7,-.3]];
  const pick=T=>T.find(r=>z<=r[0]),a=pick(lo),b=pick(hi),k=clamp((hd-.5)/.5,0,1);
  return[a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k];
}

function cpRoofUp(alpha,hd){
  const A=[10,15,20,25,30,35,45];
  const T={
    .25:[[-.7,-.3],[-.5,0],[-.3,.2],[-.2,.3],[-.2,.4],[0,.5],[0,.6]],
    .5:[[-.9,-.4],[-.7,-.3],[-.4,0],[-.3,.2],[-.2,.3],[-.2,.4],[0,.6]],
    1:[[-1.3,-.6],[-1,-.5],[-.7,-.3],[-.5,0],[-.3,.2],[-.2,.3],[0,.6]]
  };
  const at=k=>[lerp(alpha,A,T[k].map(r=>r[0])),lerp(alpha,A,T[k].map(r=>r[1]))];
  if(hd<=.25)return at(.25);
  if(hd<=.5){const p=at(.25),q=at(.5),k=(hd-.25)/.25;return[p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k];}
  const p=at(.5),q=at(1),k=clamp((hd-.5)/.5,0,1);
  return[p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k];
}

const cpRoofDown=alpha=>lerp(alpha,[10,15,20,25],[-.5,-.5,-.6,-.6]);
const kaOf=A=>A<=10?1:A>=100?.8:A<=25?lerp(A,[10,25],[1,.9]):lerp(A,[25,100],[.9,.8]);

function windData(S,doc){
  const W=S.W,L=S.bays.reduce((a,b)=>a+b,0),H=S.H,al=S.pitch,t=Math.tan(al*deg),gable=S.type==='gable';
  const rise=gable?W/2*t:W*t,h=H+rise/2,il=String(doc.desIL||'2'),rp=RP[il]||RP[2];
  const region=doc.windRegion==='W'?'W':'A';
  const tc=MZ[doc.desTC]?doc.desTC:(doc.rough==='urban'?'TC3':'TC2');
  const mz=mzcat(tc,Math.max(h,3)),topo=topoMt(doc);
  const mlee=Number.isFinite(+doc.desMlee)&&+doc.desMlee>=1?+doc.desMlee:(doc.lee?1.35:1);
  const mc=1.0,ms=1,md=1;
  const Vu=vR(region,rp.wu),Vs=vR(region,R_SLS);
  const vdu=Vu*mc*md*mz*ms*topo.mt*mlee,vds=Vs*mc*md*mz*ms*topo.mt*mlee;
  const qu=.6*vdu*vdu/1000,qs=.6*vds*vds/1000;
  const rollers=(S.rollers||[]).filter(o=>o.enabled!==false).length;
  const dom=doc.desDominant==='yes'||(doc.desDominant!=='no'&&rollers>0);
  const cpi=dom
    ?{max:.7,min:-.65,why:'dominant opening (roller door open or failed in the storm): +0.7 windward / -0.65 side or leeward wall, Table 5.1(B)'}
    :{max:.2,min:-.3,why:'no dominant opening, walls equally permeable: +0.2 / -0.3 (envelope), Table 5.1(A)'};
  const a=Math.min(.2*W,.2*L,h);
  return{W,L,H,h,rise,alpha:al,gable,il,region,tc,mz,mt:topo.mt,mtSrc:topo.src,mlee,mc,ms,md,Rwu:rp.wu,Vu,Vs,vdu,vds,qu,qs,cpi,dom,a};
}

/* ---------------------------------------------------------------- SNOW, DEAD, LIVE */
function gravityData(S,doc,snowKPa){
  const sgIn=String(doc.desSg??'').trim(),sg=sgIn!==''&&Number.isFinite(+sgIn)?+sgIn:snowKPa;
  const mu=S.pitch<=30?.8:S.pitch>=60?0:.8*(60-S.pitch)/30;
  const ce=1;
  return{sg,sgSrc:sgIn!==''?'entered':'from the snow zone and altitude',mu,ce,s:mu*ce*sg,
    gRoof:+(doc.desGroof??.1)||0,gWall:+(doc.desGwall??.1)||0,q:+(doc.desQ??.25)||0};
}

/* ---------------------------------------------------------------- SECTIONS */
const fyOf=t=>t<1.5?500:450;
const fuOf=t=>t<1.5?520:480;

function mcProps(name,pair){
  const g=MCF.mc[name.replace(/\s+/g,' ').replace(/\s*\((\d+)\)/,' ($1)')];if(!g)return null;
  const t=g.t,A=g.A,Ix=g.Ix*1e6,Iy=g.Iy*1e6,Zx=g.Zx*1e3,Iw=g.Iw*1e9;
  const J=((g.D-t)+2*(g.B-t)+2*(g.lip-t/2))*t*t*t/3,xo=g.XS+g.XL;
  const base={name,pair,t,fy:fyOf(t),fu:fuOf(t),D:g.D,B:g.B,kg:g.kg,folB:g.folB,fodB:g.fodB,folC:g.folC,fodC:g.fodC};
  if(!pair)return{...base,A,Ix,Iy,Zx,Iw,J,xo,phiMs:g.phiMs,phiVv:g.phiVv};
  return{...base,A:2*A,Ix:2*Ix,Iy:2*(Iy+A*g.XL*g.XL),Zx:2*Zx,Iw:2*Iw,J:2*J,xo:0,kg:2*g.kg,phiMs:2*g.phiMs,phiVv:2*g.phiVv};
}

function mcCapacity(p,le){
  const fy=p.fy,A=p.A,rx=Math.sqrt(p.Ix/A),ry=Math.sqrt(p.Iy/A),ro2=rx*rx+ry*ry+p.xo*p.xo,ro=Math.sqrt(ro2);
  const fo=(l,r)=>Math.PI*Math.PI*E/((l/r)**2);
  const foz=l=>(G*p.J+Math.PI*Math.PI*E*p.Iw/(l*l))/(A*ro2);
  const fox=fo(le.x,rx),foy=fo(le.y,ry),fz=foz(le.z);let foc;
  if(p.xo>0){const b=1-(p.xo/ro)**2,foxz=((fox+fz)-Math.sqrt((fox+fz)**2-4*b*fox*fz))/(2*b);foc=Math.min(foy,foxz);}
  else foc=Math.min(fox,foy,fz);
  const Ny=A*fy,Noc=A*foc,lc=Math.sqrt(Ny/Noc),Nce=lc<=1.5?Math.pow(.658,lc*lc)*Ny:.877/(lc*lc)*Ny;
  const Nol=A*p.folC,ll=Math.sqrt(Nce/Nol),Ncl=ll<=.776?Nce:(1-.15*Math.pow(Nol/Nce,.4))*Math.pow(Nol/Nce,.4)*Nce;
  const Nod=A*p.fodC,ld=Math.sqrt(Ny/Nod),Ncd=ld<=.561?Ny:(1-.25*Math.pow(Nod/Ny,.6))*Math.pow(Nod/Ny,.6)*Ny;
  const Nc=Math.min(Ncl,Ncd),Ne=Math.PI*Math.PI*E*p.Ix/(le.x*le.x);

  const My=p.Zx*fy,Mo=A*ro*Math.sqrt(fo(le.b,ry)*foz(le.b));
  const Mne=Mo>=2.78*My?My:Mo>.56*My?10/9*My*(1-10*My/(36*Mo)):Mo;
  const Mol=p.Zx*p.folB,lb=Math.sqrt(Mne/Mol),Mnl=lb<=.776?Mne:(1-.15*Math.pow(Mol/Mne,.4))*Math.pow(Mol/Mne,.4)*Mne;
  const Mod=p.Zx*p.fodB,lbd=Math.sqrt(My/Mod),Mnd=lbd<=.673?My:(1-.22*Math.sqrt(Mod/My))*Math.sqrt(Mod/My)*My;
  const Mb=Math.min(Mnl,Mnd);
  const slendGov=Math.max(le.x/rx,le.y/ry);
  const stitchMaxMm=p.pair?Math.min(600,Math.max(250,Math.floor((0.5*slendGov*ry)/50)*50)):null;
  return{phiNc:.85*Nc,phiNt:.9*A*fy,phiMb:.9*Mb,phiMs:p.phiMs*1e6,phiVv:p.phiVv*1e3,Ne,stitchMaxMm,parts:{Ny,Noc,Nce,Ncl,Ncd,My,Mo,Mne,Mnl,Mnd}};
}

function dsmSectionCheck(name){
  const p=mcProps(name,false),My=p.Zx*p.fy,Mol=p.Zx*p.folB,l=Math.sqrt(My/Mol);
  const Mnl=l<=.776?My:(1-.15*Math.pow(Mol/My,.4))*Math.pow(Mol/My,.4)*My;
  return{dsm:.9*Mnl/1e6,guide:p.phiMs};
}

/* ---------------------------------------------------------------- MS TOP HAT TABLES */
function hatName(catName){const m=/MS\s*(\d+)\s*x\s*([\d.]+)/.exec(catName);return m?`${m[1]} x ${m[2]}`:null;}
function hatCapacity(catName,span,lapped){
  const h=MCF.hats[hatName(catName)];if(!h)return null;const T=lapped?h.lapped:h.single;
  if(!T.length||span<T[0][0]-1e-9||span>T[T.length-1][0]+1e-9)return{out:true,range:[T[0]?.[0],T[T.length-1]?.[0]],kg:h.kg,fixT:h.fixT};
  let i=T.findIndex(r=>r[0]>=span-1e-9);const r1=T[i],r0=i>0?T[i-1]:r1,k=r1[0]===r0[0]?0:(span-r0[0])/(r1[0]-r0[0]);
  const v=j=>r0[j]+(r1[j]-r0[j])*k;
  return{inward:v(1),outward:v(2),ws:v(3),kg:h.kg,fixT:h.fixT};
}

/* ---------------------------------------------------------------- PORTAL FRAME ANALYSIS (2D stiffness) */
function solveSPD(K,F,n){
  const L=new Float64Array(n*n);
  for(let j=0;j<n;j++){
    let s=K[j*n+j];for(let k=0;k<j;k++)s-=L[j*n+k]**2;
    if(s<=0)throw new Error('frame is unstable (check supports)');
    L[j*n+j]=Math.sqrt(s);
    for(let i=j+1;i<n;i++){let t=K[i*n+j];for(let k=0;k<j;k++)t-=L[i*n+k]*L[j*n+k];L[i*n+j]=t/L[j*n+j];}
  }
  const solve=b=>{
    const y=new Float64Array(n);for(let i=0;i<n;i++){let s=b[i];for(let k=0;k<i;k++)s-=L[i*n+k]*y[k];y[i]=s/L[i*n+i];}
    const x=new Float64Array(n);for(let i=n-1;i>=0;i--){let s=y[i];for(let k=i+1;k<n;k++)s-=L[k*n+i]*x[k];x[i]=s/L[i*n+i];}
    return x;
  };
  return F?solve(F):solve;
}

function frameGeom(S){
  const W=S.W,H=S.H,t=Math.tan(S.pitch*deg),gable=S.type==='gable';
  const P=gable?[[0,0],[0,H],[W/2,H+W/2*t],[W,H],[W,0]]:[[0,0],[0,H],[W,H+W*t],[W,0]];
  const mem=gable
    ?[{i:0,j:1,kind:'col',side:'B'},{i:1,j:2,kind:'raf',side:'B'},{i:2,j:3,kind:'raf',side:'A'},{i:4,j:3,kind:'col',side:'A'}]
    :[{i:0,j:1,kind:'col',side:'B'},{i:1,j:2,kind:'raf',side:'B'},{i:3,j:2,kind:'col',side:'A'}];
  return{P,mem,base:[0,P.length-1],eaves:gable?[1,3]:[1,2],apex:gable?2:null};
}

function analyseFrame(S,props,cases,o){
  const g=frameGeom(S),NS=o.ns||8,EkPa=E*1e3;
  const nodes=[],els=[],memInfo=[];const nodeOf={};
  const addNode=(x,y)=>{const k=x.toFixed(6)+','+y.toFixed(6);if(nodeOf[k]!=null)return nodeOf[k];nodes.push([x,y]);return nodeOf[k]=nodes.length-1;};
  g.P.forEach(p=>addNode(p[0],p[1]));
  g.mem.forEach((m,mi)=>{
    const a=g.P[m.i],b=g.P[m.j],L=Math.hypot(b[0]-a[0],b[1]-a[1]),c=(b[0]-a[0])/L,s=(b[1]-a[1])/L,pr=props[m.kind];
    const ids=[];for(let k=0;k<=NS;k++)ids.push(k===0?m.i:k===NS?m.j:addNode(a[0]+(b[0]-a[0])*k/NS,a[1]+(b[1]-a[1])*k/NS));
    const mid=[(a[0]+b[0])/2,(a[1]+b[1])/2],toIn=[S.W/2-mid[0],S.H/2-mid[1]],yIn=(-s*toIn[0]+c*toIn[1])>0;
    memInfo.push({...m,L,c,s,yIn,els:[]});
    for(let k=0;k<NS;k++){els.push({mi,n1:ids[k],n2:ids[k+1],l:L/NS,c,s,EA:EkPa*pr.A*1e-6,EI:EkPa*pr.Ix*1e-12,s0:L*k/NS});memInfo[mi].els.push(els.length-1);}
  });
  const rafNodes=[...new Set(els.filter(e=>memInfo[e.mi].kind==='raf').flatMap(e=>[e.n1,e.n2]))];
  const nd=nodes.length*3,K=new Float64Array(nd*nd);
  const kLocal=(e)=>{const {l,EA,EI}=e,a=EA/l,b=12*EI/l**3,c6=6*EI/l**2,d=4*EI/l,f=2*EI/l;
    return[[a,0,0,-a,0,0],[0,b,c6,0,-b,c6],[0,c6,d,0,-c6,f],[-a,0,0,a,0,0],[0,-b,-c6,0,b,-c6],[0,c6,f,0,-c6,d]];};
  const Tm=e=>{const c=e.c,s=e.s;return[[c,s,0,0,0,0],[-s,c,0,0,0,0],[0,0,1,0,0,0],[0,0,0,c,s,0],[0,0,0,-s,c,0],[0,0,0,0,0,1]];};
  const mul=(A,B)=>A.map(r=>B[0].map((_,j)=>r.reduce((t,v,k)=>t+v*B[k][j],0))),tr=A=>A[0].map((_,j)=>A.map(r=>r[j]));
  for(const e of els){
    e.kl=kLocal(e);e.T=Tm(e);const kg=mul(tr(e.T),mul(e.kl,e.T));e.dof=[e.n1*3,e.n1*3+1,e.n1*3+2,e.n2*3,e.n2*3+1,e.n2*3+2];
    for(let i=0;i<6;i++)for(let j=0;j<6;j++)K[e.dof[i]*nd+e.dof[j]]+=kg[i][j];
  }
  const fixed=new Set();for(const b of g.base){fixed.add(b*3);fixed.add(b*3+1);if(o.fixedBase)fixed.add(b*3+2);}
  const free=[];for(let i=0;i<nd;i++)if(!fixed.has(i))free.push(i);const nf=free.length,Kf=new Float64Array(nf*nf);
  for(let i=0;i<nf;i++)for(let j=0;j<nf;j++)Kf[i*nf+j]=K[free[i]*nd+free[j]];
  const solve=solveSPD(Kf,null,nf);
  const out={};
  for(const [name,loadOf] of Object.entries(cases)){
    const F=new Float64Array(nd),eq=els.map(e=>{
      const w=loadOf(memInfo[e.mi]);
      const fe=[w.wx*e.l/2,w.wy*e.l/2,w.wy*e.l*e.l/12,w.wx*e.l/2,w.wy*e.l/2,-w.wy*e.l*e.l/12];
      const fg=tr(e.T).map(r=>r.reduce((t,v,k)=>t+v*fe[k],0));e.dof.forEach((d,i)=>F[d]+=fg[i]);return{w,fe};
    });
    const u=new Float64Array(nd),x=solve(Float64Array.from(free.map(i=>F[i])));free.forEach((d,i)=>u[d]=x[i]);
    const mem=memInfo.map(m=>({kind:m.kind,side:m.side,L:m.L,yIn:m.yIn,pts:[]}));
    els.forEach((e,ei)=>{
      const ul=e.T.map(r=>r.reduce((t,v,k)=>t+v*u[e.dof[k]],0)),{w,fe}=eq[ei];
      const f=e.kl.map((r,i)=>r.reduce((t,v,k)=>t+v*ul[k],0)-fe[i]);
      const Ni=-f[0],Vi=f[1],Mi=-f[2],pts=mem[e.mi].pts;
      for(const fr of [0,.5,1]){const x=e.l*fr;pts.push({s:e.s0+x,N:Ni-w.wx*x,V:Vi+w.wy*x,M:Mi+Vi*x+w.wy*x*x/2});}
    });
    const R={};
    for(const b of g.base){
      const side=b===g.base[0]?'B':'A';
      const H=-(F[b*3]-K.slice(b*3*nd,b*3*nd+nd).reduce((t,v,j)=>t+v*u[j],0));
      const V=-(F[b*3+1]-K.slice((b*3+1)*nd,(b*3+1)*nd+nd).reduce((t,v,j)=>t+v*u[j],0));
      const M=o.fixedBase?-(F[b*3+2]-K.slice((b*3+2)*nd,(b*3+2)*nd+nd).reduce((t,v,j)=>t+v*u[j],0)):0;
      R[side]={H,V,M};
    }
    const disp={eaveB:[u[g.eaves[0]*3],u[g.eaves[0]*3+1]],eaveA:[u[g.eaves[1]*3],u[g.eaves[1]*3+1]],raf:rafNodes.map(n=>u[n*3+1]-(u[g.eaves[0]*3+1]+u[g.eaves[1]*3+1])/2)};
    out[name]={mem,R,disp};
  }
  return{geom:g,res:out};
}

/* ---------------------------------------------------------------- FRAME LOADING */
function frameCases(S,wd,gd,props,trib,zFront){
  const cosA=Math.cos(S.pitch*deg),W=S.W,H=S.H,L=wd.L,h=wd.h,gable=S.type==='gable';
  const swRaf=props.raf.kg*9.81e-3,swCol=props.col.kg*9.81e-3,purG=props.purKgM2*9.81e-3;
  const kaRoof=kaOf(trib*W),kaWall=kaOf(trib*H);
  const grav=qPlan=>m=>{const gy=m.kind==='raf'?-qPlan*trib*cosA:0;return{wx:gy*m.s,wy:gy*m.c};};
  const cases={};
  cases.G=m=>{const wy=m.kind==='raf'?-((gd.gRoof+purG)*trib*cosA+swRaf):-swCol;return{wx:wy*m.s,wy:wy*m.c};};
  cases.Q=grav(gd.q);
  cases.S=grav(gd.s);

  const wl=pOf=>m=>{const p=pOf(m);return{wx:0,wy:(m.yIn?1:-1)*p*trib};};
  const hd=dd=>h/dd;
  for(const [dir] of [['A'],['B']]){
    for(const set of [0,1]){
      for(const ci of ['max','min']){
        const cpi=wd.cpi[ci],q=wd.qu;
        const fn=m=>{
          const windward=m.side===dir;
          const ext=(()=>{
            if(m.kind==='col')return windward?.7:cpLee(wd.alpha,W/L);
            if(gable&&wd.alpha>=10)return windward?cpRoofUp(wd.alpha,hd(W))[set]:cpRoofDown(wd.alpha);
            if(!gable&&wd.alpha>=10&&dir==='B')return cpRoofUp(wd.alpha,hd(W))[set];
            const xm=m.side==='B'?(gable?W/4:W/2):(gable?3*W/4:W/2),dist=dir==='B'?xm:W-xm;
            return cpRoofFlat(dist,h,hd(W))[set];
          })();
          const kaM=m.kind==='raf'?kaRoof:1;
          return q*(ext*kaM-cpi);
        };
        cases[`W${dir}${set?'+':'-'}${ci==='max'?'i+':'i-'}`]=wl(fn);
      }
    }
  }
  for(const [dir,dist] of [['1',zFront],['N',L-zFront]]){
    for(const ci of ['max','min']){
      const cpi=wd.cpi[ci],q=wd.qu,cr=cpRoofFlat(dist,h,hd(L))[0],cw=cpSide(dist/h);
      cases[`W${dir}${ci==='max'?'i+':'i-'}`]=wl(m=>q*(m.kind==='raf'?cr*kaRoof-cpi:cw*kaWall-cpi));
    }
  }
  return cases;
}

/* ---------------------------------------------------------------- COMBINATIONS */
function combos(caseNames){
  const W=caseNames.filter(n=>/^W/.test(n));
  const uls=[{n:'1.35G',f:{G:1.35}},{n:'1.2G+1.5Q',f:{G:1.2,Q:1.5}},{n:'1.2G+Su',f:{G:1.2,S:1}}];
  for(const w of W){uls.push({n:`1.2G+Wu (${w})`,f:{G:1.2,[w]:1}});uls.push({n:`0.9G+Wu (${w})`,f:{G:.9,[w]:1}});}
  return uls;
}

const combine=(res,f)=>{
  const ks=Object.keys(f),r0=res[ks[0]];
  return{
    mem:r0.mem.map((m,mi)=>({...m,pts:m.pts.map((p,pi)=>{
      let N=0,V=0,M=0;
      for(const k of ks){const q=res[k].mem[mi].pts[pi];N+=f[k]*q.N;V+=f[k]*q.V;M+=f[k]*q.M;}
      return{s:p.s,N,V,M};
    })})),
    R:Object.fromEntries(Object.keys(r0.R).map(b=>[b,{
      H:ks.reduce((t,k)=>t+f[k]*res[k].R[b].H,0),
      V:ks.reduce((t,k)=>t+f[k]*res[k].R[b].V,0),
      M:ks.reduce((t,k)=>t+f[k]*(res[k].R[b].M||0),0)
    }])),
    disp:Object.fromEntries(Object.keys(r0.disp).map(d=>[d,r0.disp[d].map((_,i)=>ks.reduce((t,k)=>t+f[k]*res[k].disp[d][i],0))]))
  };
};

/* ---------------------------------------------------------------- MEMBER CHECKS */
function checkMember(m,cap){
  let worst={u:0};
  for(const p of m.pts){
    const N=p.N*1e3,M=Math.abs(p.M)*1e6,V=Math.abs(p.V)*1e3,innerComp=(p.M>0)===m.yIn;
    const c=innerComp?cap.inner:cap.outer;
    let u,mode;
    if(N<0){
      const Nc=-N,an=Math.max(.05,1-Nc/c.Ne);
      const u1=Nc/c.phiNc+M/(c.phiMb*an),u2=Nc/cap.section.phiNc+M/c.phiMs;
      u=Math.max(u1,u2);mode=u1>=u2?'compression + bending (member)':'compression + bending (section)';
    }else{
      u=Math.max(N/c.phiNt+M/c.phiMb,M/c.phiMb);
      mode='bending'+(N>1?' + tension':'');
    }
    const us=V/c.phiVv,ubs=Math.sqrt((M/c.phiMs)**2+(V/c.phiVv)**2);
    if(us>u){u=us;mode='shear';}
    if(ubs>u){u=ubs;mode='bending + shear';}
    if(u>worst.u)worst={u,mode,s:p.s,N:p.N,M:p.M,V:p.V,innerComp};
  }
  return worst;
}

/* ---------------------------------------------------------------- AUTOMATED CONNECTION CHECKS */
function boltGroupMaxForce(holes,N_kN,V_kN,M_kNm){
  if(!holes||!holes.length)return 0;
  const n=holes.length;
  const cx=holes.reduce((s,h)=>s+h.at,0)/n;
  const cy=holes.reduce((s,h)=>s+h.off,0)/n;
  const Ip=holes.reduce((s,h)=>s+(h.at-cx)**2+(h.off-cy)**2,0);
  const M_Nmm=Math.abs(M_kNm)*1e6;
  let maxF=0;
  for(const h of holes){
    const dx=h.at-cx,dy=h.off-cy;
    const fx=(N_kN*1e3)/n-(Ip>0?M_Nmm*dy/Ip:0);
    const fy=(V_kN*1e3)/n+(Ip>0?M_Nmm*dx/Ip:0);
    const f=Math.hypot(fx,fy)/1e3;
    if(f>maxF)maxF=f;
  }
  return maxF;
}

function boltCapacityPerHole(boltDia,tWeb,fuWeb,tPlate,fuPlate,pair){
  const planes=pair?2:1;
  const As=boltDia===12?84.3:157;
  const fuf=400;
  const phiVf=planes*0.8*0.62*fuf*As/1e3;
  const phiVbWeb=planes*0.60*3.2*boltDia*tWeb*fuWeb/1e3;
  const phiVbPlate=planes*0.60*3.2*boltDia*tPlate*fuPlate/1e3;
  return Math.min(phiVf,phiVbWeb,phiVbPlate);
}

function checkConnections(S,doc,frames){
  if(!CONN)return{status:'specific',u:0,why:'Connection library unavailable'};
  const colP=frames[0].colP,rafP=frames[0].rafP;
  const dCol=Math.round(colP.D),dRaf=Math.round(rafP.D);
  const pitch=Math.round(S.pitch);
  const pitchOk=Math.abs(S.pitch-pitch)<0.35&&[5,11,15,22].includes(pitch);
  if(doc.desBase==='fixed')return{status:'specific',u:0,why:'Fixed base selected — baseplate & knee require specific CPEng design'};
  if(dCol!==dRaf)return{status:'specific',u:0,why:`MC${dCol} column to MC${dRaf} rafter — standard brackets require matching depth`};
  if(!pitchOk)return{status:'specific',u:0,why:`${S.pitch}° pitch — standard brackets cover 5° mono and 11° / 15° / 22° gable`};

  const hbLow=CONN.haunch.find(b=>b.depth===dCol&&b.pitch===pitch&&b.pos==='lower');
  const hbUp=S.type!=='gable'?CONN.haunch.find(b=>b.depth===dCol&&b.pitch===pitch&&b.pos==='upper'):null;
  const apb=S.type==='gable'?CONN.apex.find(b=>b.depth===dCol&&b.pitch===pitch):null;
  const sed=CONN.base.find(b=>b.depth===dCol);

  if(!hbLow||!sed||(S.type==='gable'&&!apb)||(S.type!=='gable'&&!hbUp)){
    return{status:'specific',u:0,why:`No standard bracket in library for MC${dCol} at ${pitch}° — specific design required`};
  }

  const tPl=CONN.plateThickness||3,fuPl=450;
  let uKnee=0,kneeDetail='',uApex=0,apexDetail='',uBase=0,baseDetail='';

  for(const fr of frames){
    const capCol=boltCapacityPerHole(16,colP.t,colP.fu,tPl,fuPl,fr.line.pair);
    const capRaf=boltCapacityPerHole(16,rafP.t,rafP.fu,tPl,fuPl,fr.line.pair);
    const baseDia=sed.bolt==='M12'?12:16;
    const capBaseBolt=boltCapacityPerHole(baseDia,colP.t,colP.fu,sed.t,fuPl,fr.line.pair);
    const capAnchorShear=2*(baseDia===12?14.5:26.0);
    const capAnchorTension=2*(baseDia===12?18.0:32.0);

    for(const c of combos(fr.cases)){
      const r=combine(fr.an.res,c.f);
      for(const side of ['B','A']){
        const colM=r.mem.find(m=>m.kind==='col'&&m.side===side);
        const rafM=r.mem.find(m=>m.kind==='raf'&&m.side===side);
        const brk=(S.type!=='gable'&&side==='A')?hbUp:hbLow;
        if(colM){
          const pt=colM.pts[colM.pts.length-1];
          const fb=boltGroupMaxForce(brk.col,pt.N,pt.V,pt.M);
          const u=fb/capCol;
          if(u>uKnee){uKnee=u;kneeDetail=`${brk.mark} (GL-${fr.line.i+1} ${side} col: ${fb.toFixed(1)} / ${capCol.toFixed(1)} kN/bolt)`;}
        }
        if(rafM){
          const pt=rafM.pts[0];
          const fb=boltGroupMaxForce(brk.raf,pt.N,pt.V,pt.M);
          const u=fb/capRaf;
          if(u>uKnee){uKnee=u;kneeDetail=`${brk.mark} (GL-${fr.line.i+1} ${side} raf: ${fb.toFixed(1)} / ${capRaf.toFixed(1)} kN/bolt)`;}
        }
        const Rside=r.R[side];
        const Fres=Math.hypot(Rside.H,Math.max(0,-Rside.V));
        const uB1=(Fres/2)/capBaseBolt;
        const uB2=Math.abs(Rside.H)/capAnchorShear+Math.max(0,-Rside.V)/capAnchorTension;
        const uB=Math.max(uB1,uB2);
        if(uB>uBase){uBase=uB;baseDetail=`${sed.mark} (GL-${fr.line.i+1} ${side}: H=${Math.abs(Rside.H).toFixed(1)} kN, up=${Math.max(0,-Rside.V).toFixed(1)} kN)`;}
      }
      if(apb){
        const rafB=r.mem.find(m=>m.kind==='raf'&&m.side==='B');
        if(rafB){
          const pt=rafB.pts[rafB.pts.length-1];
          const fb=boltGroupMaxForce(apb.raf,pt.N,pt.V,pt.M);
          const u=fb/capRaf;
          if(u>uApex){uApex=u;apexDetail=`${apb.mark} (GL-${fr.line.i+1}: ${fb.toFixed(1)} / ${capRaf.toFixed(1)} kN/bolt)`;}
        }
      }
    }
  }
  const u=Math.max(uKnee,uApex,uBase);
  const gov=uKnee>=uApex&&uKnee>=uBase?kneeDetail:(uApex>=uBase?apexDetail:baseDetail);
  return{status:'standard',u,uKnee,uApex,uBase,marks:[hbLow.mark,hbUp?.mark,apb?.mark,sed.mark].filter(Boolean),gov};
}

/* ---------------------------------------------------------------- PURLINS & GIRTS */
function purlinGirt(S,wd,gd,doc,cat){
  const span=Math.max(...S.bays),lapped=doc.desLapped==='lapped'&&S.bays.length>1,cosA=Math.cos(S.pitch*deg);
  const res={};
  const hdW=wd.h/wd.W,hdL=wd.h/wd.L;
  const flat=Math.min(cpRoofFlat(0,wd.h,hdW)[0],cpRoofFlat(0,wd.h,hdL)[0]);
  const up=wd.alpha>=10?cpRoofUp(wd.alpha,hdW):[flat,flat];
  const cpeMin=Math.min(flat,up[0]),cpeMax=wd.alpha>=10?Math.max(0,up[1]):0;

  const roof=(name,sp,klEdge)=>{
    const c=hatCapacity(name,span,lapped);
    if(!c||c.out)return{name,sp,ok:false,why:c?`span ${span.toFixed(2)} m is outside the table (${c.range[0]}–${c.range[1]} m)`:'not a top hat'};
    const G=(gd.gRoof*sp+c.kg*9.81e-3)*cosA,Q=gd.q*sp*cosA*cosA,Su=gd.s*sp*cosA*cosA;
    const Win=wd.qu*Math.max(0,cpeMax-wd.cpi.min)*sp,Wout=wd.qu*(-cpeMin*klEdge+wd.cpi.max)*sp,Wsout=wd.qs*(-cpeMin*klEdge+wd.cpi.max)*sp;
    const inw=Math.max(1.35*G,1.2*G+1.5*Q,1.2*G+Su,1.2*G+Win),outw=Math.max(0,Wout-.9*G),ws=Math.max(G+.7*Q,Wsout-G);
    const u=Math.max(inw/c.inward,outw/c.outward,ws/c.ws);
    return{name,sp,span,lapped,G,Q,Su,Win,Wout,inw,outw,ws,cap:c,u,ok:u<=1,kgm2:c.kg/sp};
  };
  const wall=(name,sp,klEdge)=>{
    const c=hatCapacity(name,span,lapped);
    if(!c||c.out)return{name,sp,ok:false,why:c?`span ${span.toFixed(2)} m is outside the table`:'not a top hat'};
    const inw=wd.qu*(.7-wd.cpi.min)*sp,outw=wd.qu*(.65*klEdge+wd.cpi.max)*sp,ws=wd.qs*Math.max(.7-wd.cpi.min,.65*klEdge+wd.cpi.max)*sp;
    const u=Math.max(inw/c.inward,outw/c.outward,ws/c.ws);
    return{name,sp,span,lapped,inw,outw,ws,cap:c,u,ok:u<=1,kgm2:c.kg/sp};
  };
  const pur=cat.pur[S.pur][0],gir=cat.gir[S.gir][0];
  res.purlin=roof(pur,S.psp,1);res.purlinEdge=roof(pur,S.psp,1.5);
  res.girt=wall(gir,S.gsp,1);res.girtEdge=wall(gir,S.gsp,1.5);

  const edgeSp=(fn,name,sp)=>{
    for(let s=Math.round(sp*10)/10;s>=.3;s=Math.round((s-.1)*10)/10){const r=fn(name,s,1.5);if(r.ok)return s;}
    return null;
  };
  res.purlinEdgeSp=res.purlinEdge.ok?S.psp:edgeSp(roof,pur,S.psp);
  res.girtEdgeSp=res.girtEdge.ok?S.gsp:edgeSp(wall,gir,S.gsp);
  res.cpeMin=cpeMin;res.cpeMax=cpeMax;res.span=span;res.lapped=lapped;
  res.fns={roof,wall};
  return res;
}

/* ---------------------------------------------------------------- END-WALL POSTS, BRACING, FOOTINGS */
function endPosts(S,wd,cat,doc){
  if(!(S.endposts&&S.W>6))return null;
  const n=Math.ceil(S.W/4.5)-1,sp=S.W/(n+1),t=Math.tan(S.pitch*deg);
  const xs=Array.from({length:n},(_,k)=>(k+1)*sp);
  const Hp=Math.max(...xs.map(x=>S.type==='gable'?S.H+Math.min(x,S.W-x)*t:S.H+x*t));
  const name=cat.col[S.postIndex??1][0],p=mcProps(name,false);if(!p)return null;
  const w=wd.qu*Math.max(.7-wd.cpi.min,.65+wd.cpi.max)*sp,M=w*Hp*Hp/8,V=w*Hp/2;
  const lb=Math.min(Hp,restraint(S,doc).colInner)*1e3;
  const capIn=mcCapacity(p,{x:Hp*1e3,y:lb,z:lb,b:lb});
  const defl=5*(wd.qs/wd.qu*w)*Hp**4/(384*E*1e3*p.Ix*1e-12);
  const deflLim=Hp/(+doc.desPostLim||150);
  const uBend=M*1e6/capIn.phiMb,uShear=V*1e3/capIn.phiVv,uDefl=defl/deflLim;
  const u=Math.max(uBend,uShear,uDefl);
  const govMode=uDefl>=uBend&&uDefl>=uShear?'deflection':(uShear>uBend?'shear':'bending');
  return{name,n,sp,Hp,w,M,V,phiMb:capIn.phiMb/1e6,phiVv:capIn.phiVv/1e3,defl,deflLim,uDefl,govMode,u,ok:u<=1};
}

function bracing(S,wd,cat){
  const t=Math.tan(S.pitch*deg),hEnd=S.H+(S.type==='gable'?S.W/2*t:S.W*t)/2,A=S.W*hEnd;
  const F=wd.qu*(.7+Math.abs(cpLee(0,wd.L/S.W)))*A;
  const top=F/2;
  const bb=S.braceBays||{},nb=S.bays.length,on=(k,i)=>bb[k+'-'+i]??(i===0||i===nb-1);
  const wallBays=k=>S.bays.map((_,i)=>i).filter(i=>on(k,i));
  const lBays=wallBays('left'),rBays=wallBays('right'),rfBays=wallBays('roofL');
  const nl=lBays.length,nr=rBays.length,nroof=rfBays.length;

  const diag=(i,hgt)=>{const b=S.bays[i]??S.bays[0];return Math.hypot(b,hgt)/b;};
  const Nl=nl?(top/2/nl)*Math.max(...lBays.map(i=>diag(i,S.H))):Infinity;
  const Nr=nr?(top/2/nr)*Math.max(...rBays.map(i=>diag(i,S.H))):Infinity;
  const slopeRun=(S.type==='gable'?S.W/2:S.W)/Math.cos(S.pitch*deg);
  const Nroof=nroof?(top/nroof)*Math.max(...rfBays.map(i=>diag(i,slopeRun))):Infinity;

  const t1=.95,w=50,fy=550,fu=550,ds=6.3,ns=6;
  const colT=(()=>{const p=mcProps(cat.col[S.col][0],false);return p?p.t:1.45;})(),fu2=fuOf(colT);
  const vb=(ta)=>{
    const r=colT/ta;
    const a=Math.min(4.2*Math.sqrt(colT**3*ds)*fu2,2.7*ta*ds*fu,2.7*colT*ds*fu2);
    const b=Math.min(2.7*ta*ds*fu,2.7*colT*ds*fu2);
    return r<=1?a:r>=2.5?b:a+(b-a)*(r-1)/1.5;
  };
  const strap=Math.min(.9*w*t1*fy,.65*(w-2*ds)*t1*fu)/1e3;
  const screws1=ns*.5*vb(t1)/1e3,screws2=ns*.5*vb(2*t1)/1e3;
  const one=Math.min(strap,screws1),two=Math.min(2*strap,screws2);
  const N=Math.max(Nl,Nr,Number.isFinite(Nroof)?Nroof:0);
  const layers=N<=one?1:2,phiNt=layers===1?one:two;
  const missing=!(nl>0&&nr>0&&nroof>0);
  return{F,top,nl,nr,nroof,Nl,Nr,Nroof,N,phiNt,layers,strap,screws1,screws2,one,two,u:N/phiNt,ok:!missing&&N<=phiNt,missing};
}

function footing(S,doc,R){
  const pad=S.foundation.pad/1000,dep=S.foundation.depth/1000;
  const A=S.foundation.shape==='round'?Math.PI*pad*pad/4:pad*pad,Wt=A*dep*24;
  const qu=+(doc.desBearing??300)||300,phi=.5;
  const uUp=R.up>0?R.up/(.9*Wt):0;
  const uBear=(R.down+1.2*Wt)/(phi*qu*A);
  const tiedSlab=S.foundation.slab!==false;
  const slideCap=tiedSlab?999:(0.8*0.4*Math.max(0.1,0.9*Wt-R.up));
  const uSlide=R.H/slideCap;
  const uMoment=(doc.desBase==='fixed'&&R.M>0)?(R.M/Math.max(0.1,R.down+0.9*Wt))/(pad/6):0;

  let need=null;
  for(let b=.3;b<=3.0001;b+=.05){
    const a=b*b,w=a*dep*24;
    const okU=R.up<=0||R.up<=.9*w;
    const okB=(R.down+1.2*w)<=phi*qu*a;
    const okS=tiedSlab||R.H<=0.8*0.4*Math.max(0.1,0.9*w-R.up);
    if(okU&&okB&&okS){need=Math.round(b*1000);break;}
  }
  const u=Math.max(uUp,uBear,uSlide,uMoment);
  return{pad:pad*1000,dep:dep*1000,A,Wt,qu,phi,uUp,uBear,uSlide,uMoment,tiedSlab,u,ok:u<=1,need};
}

/* ---------------------------------------------------------------- WHOLE BUILDING */
function frameLines(S){
  const n=S.bays.length+1,z=[0];S.bays.forEach(b=>z.push(z.at(-1)+b));
  return z.map((zz,i)=>({i,z:zz,trib:((i>0?S.bays[i-1]:0)+(i<n-1?S.bays[i]:0))/2,pair:S.system==='cold'&&(S.frames||[])[i]==='double'}));
}

function restraint(S,doc){
  const fc=Math.max(1,Math.round(+doc.desFlyCol||2)),fr=Math.max(1,Math.round(+doc.desFlyRaf||2));
  return{colOuter:S.gsp,colInner:Math.min(S.H,S.gsp*fc),rafOuter:S.psp,rafInner:S.psp*fr,fc,fr};
}

function designFrame(S,doc,wd,gd,cat,line,o={}){
  const colP=mcProps(cat.col[S.col][0],line.pair),rafP=mcProps(cat.raf[S.raf][0],line.pair);if(!colP||!rafP)return null;
  const purKg=(cat.pur[S.pur][3]||0)/S.psp,props={col:colP,raf:rafP,purKgM2:purKg};
  const trib=Math.max(line.trib,.5),cases=frameCases(S,wd,gd,props,trib,line.z);
  const fixedBase=doc.desBase==='fixed',an=analyseFrame(S,props,cases,{fixedBase,ns:o.ns||8});
  const rs=restraint(S,doc),rafL=S.type==='gable'?S.W/2/Math.cos(S.pitch*deg):S.W/Math.cos(S.pitch*deg);
  const kx=fixedBase?1.2:2.2,mm=v=>v*1e3;
  const colCap={
    inner:mcCapacity(colP,{x:mm(kx*S.H),y:mm(rs.colInner),z:mm(rs.colInner),b:mm(rs.colInner)}),
    outer:mcCapacity(colP,{x:mm(kx*S.H),y:mm(rs.colInner),z:mm(rs.colInner),b:mm(rs.colOuter)}),
    section:mcCapacity(colP,{x:1,y:1,z:1,b:1})
  };
  const rafLe=S.type==='gable'?S.W/Math.cos(S.pitch*deg):rafL;
  const rafCap={
    inner:mcCapacity(rafP,{x:mm(rafLe),y:mm(rs.rafInner),z:mm(rs.rafInner),b:mm(rs.rafInner)}),
    outer:mcCapacity(rafP,{x:mm(rafLe),y:mm(rs.rafInner),z:mm(rs.rafInner),b:mm(rs.rafOuter)}),
    section:mcCapacity(rafP,{x:1,y:1,z:1,b:1})
  };
  const CB=combos(Object.keys(cases));let col={u:0},raf={u:0},Rup=0,Rdown=0,Rh=0,Rm=0;
  for(const c of CB){
    const r=combine(an.res,c.f);
    for(const m of r.mem){
      const w=checkMember(m,m.kind==='col'?colCap:rafCap);
      if(m.kind==='col'&&w.u>col.u)col={...w,combo:c.n,side:m.side};
      if(m.kind==='raf'&&w.u>raf.u)raf={...w,combo:c.n,side:m.side};
    }
    for(const b of Object.values(r.R)){
      if(b.V<-Rup)Rup=-b.V;
      if(b.V>Rdown)Rdown=b.V;
      Rh=Math.max(Rh,Math.abs(b.H));
      Rm=Math.max(Rm,Math.abs(b.M||0));
    }
  }
  let sway=0,vert=0,swayC='',vertC='';const k=wd.qs/wd.qu;
  for(const w of Object.keys(cases).filter(n=>/^W/.test(n))){
    const r=combine(an.res,{G:1,[w]:k});
    const d=Math.max(Math.abs(r.disp.eaveA[0]),Math.abs(r.disp.eaveB[0]));
    if(d>sway){sway=d;swayC=w;}
    const v=Math.max(...r.disp.raf.map(Math.abs));
    if(v>vert){vert=v;vertC='G + Ws ('+w+')';}
  }
  {const r=combine(an.res,{G:1,Q:.7});const v=Math.max(...r.disp.raf.map(Math.abs));if(v>vert){vert=v;vertC='G + 0.7Q';}}
  const swayLim=S.H/(+doc.desSwayLim||150),vertLim=S.W/(+doc.desVertLim||180);
  return{line,colP,rafP,colCap,rafCap,col,raf,R:{up:Rup,down:Rdown,H:Rh,M:Rm},sway,swayLim,swayC,vert,vertLim,vertC,uSway:sway/swayLim,uVert:vert/vertLim,rs,kx,an,cases:Object.keys(cases),trib};
}

function worstOf(r){
  if(!r||!r.cap||r.why)return'';
  const a=[['inward',r.inw/r.cap.inward],['outward',r.outw/r.cap.outward],['deflection',r.ws/r.cap.ws]].sort((x,y)=>y[1]-x[1])[0];
  return`${a[0]} governs`;
}

function design(S,doc,cat,snowKPa,o={}){
  if(S.system!=='cold')return{unsupported:'The design check covers cold rolled framing (Metalcraft MC portals, MS Top Hat purlins and girts). Hot rolled framing needs specific design.'};
  const wd=windData(S,doc),gd=gravityData(S,doc,snowKPa);
  const lines=frameLines(S),pick=o.quick?[lines[0],lines[1]||lines[0],lines.reduce((a,b)=>b.trib>a.trib?b:a)]:lines;
  const frames=[...new Set(pick)].map(l=>designFrame(S,doc,wd,gd,cat,l,o)).filter(Boolean);
  const worst=k=>frames.reduce((a,f)=>f[k].u>a[k].u?f:a,frames[0]);
  const fc=worst('col'),fr=worst('raf');
  const R={
    up:Math.max(...frames.map(f=>f.R.up)),
    down:Math.max(...frames.map(f=>f.R.down)),
    H:Math.max(...frames.map(f=>f.R.H)),
    M:Math.max(...frames.map(f=>f.R.M||0))
  };
  const pg=purlinGirt(S,wd,gd,doc,cat),posts=endPosts(S,wd,cat,doc),br=bracing(S,wd,cat),ft=footing(S,doc,R);
  const conn=checkConnections(S,doc,frames);
  const sway=frames.reduce((a,f)=>f.uSway>a.uSway?f:a,frames[0]),vert=frames.reduce((a,f)=>f.uVert>a.uVert?f:a,frames[0]);
  const rafT=mcProps(cat.raf[S.raf][0],false).t;
  const stitchMaxMm=Math.min(fc.colCap.inner.stitchMaxMm||9999,fr.rafCap.inner.stitchMaxMm||9999);

  const checks=[
    {k:'col',name:'Portal columns',sec:fc.colP.name+(fc.line.pair?' (pair)':''),u:fc.col.u,where:`GL-${fc.line.i+1}, GL-${fc.col.side} column · ${fc.col.mode} · ${fc.col.combo}`},
    {k:'raf',name:'Portal rafters',sec:fr.rafP.name+(fr.line.pair?' (pair)':''),u:fr.raf.u,where:`GL-${fr.line.i+1} · ${fr.raf.mode} · ${fr.raf.combo}`},
    ...(conn.status==='standard'
      ?[{k:'conn',name:'Portal connections',sec:conn.marks.join(' / '),u:conn.u,where:conn.gov}]
      :[{k:'conn',name:'Portal connections',sec:'Specific design',u:0,specific:true,where:conn.why}]),
    {k:'sway',name:'Eave sway (SLS)',sec:`${(sway.sway*1000).toFixed(0)} mm (limit H/${+doc.desSwayLim||150} = ${(sway.swayLim*1000).toFixed(0)})`,u:sway.uSway,where:`GL-${sway.line.i+1} · G + Ws`},
    {k:'vert',name:'Apex deflection (SLS)',sec:`${(vert.vert*1000).toFixed(0)} mm (limit span/${+doc.desVertLim||180} = ${(vert.vertLim*1000).toFixed(0)})`,u:vert.uVert,where:`GL-${vert.line.i+1} · ${vert.vertC}`},
    {k:'pur',name:'Purlins',sec:pg.purlin.name+` @ ${Math.round(S.psp*1000)}`,u:pg.purlin.ok===false&&pg.purlin.why?9:pg.purlin.u,where:pg.purlin.why||`${pg.lapped?'lapped':'single'} span ${pg.span.toFixed(2)} m · ${worstOf(pg.purlin)}`},
    {k:'gir',name:'Girts',sec:pg.girt.name+` @ ${Math.round(S.gsp*1000)}`,u:pg.girt.ok===false&&pg.girt.why?9:pg.girt.u,where:pg.girt.why||`${pg.lapped?'lapped':'single'} span ${pg.span.toFixed(2)} m · ${worstOf(pg.girt)}`},
    ...(posts?[{k:'post',name:'End-wall posts',sec:posts.name,u:posts.u,where:`${posts.n} per end @ ${(posts.sp*1000).toFixed(0)} · ${posts.Hp.toFixed(2)} m · ${posts.govMode} (${(posts.defl*1000).toFixed(0)}/${(posts.deflLim*1000).toFixed(0)} mm)`}]:[]),
    {k:'brace',name:'Strap bracing',sec:`Strap 50 × 0.95${br.layers===2?', doubled':''}`,u:br.missing?9:br.u,where:br.missing?'Each side wall & roof plane needs at least one braced bay':`N* ${br.N.toFixed(1)} kN / φNt ${br.phiNt.toFixed(1)} kN · 6-14g tek screws each end${br.u>1?' — add braced bays':''}`},
    {k:'foot',name:'F1 pad footings',sec:`${ft.pad} sq × ${ft.dep} deep`,u:ft.u,where:`uplift ${R.up.toFixed(1)} kN · down ${R.down.toFixed(1)} kN · bearing ${ft.phi}×${ft.qu} kPa${ft.need?` · minimum ${ft.need} sq`:''}`}
  ];

  const warn=[];
  if(pg.purlinEdgeSp!=null&&pg.purlinEdgeSp<S.psp-1e-9)warn.push(`Roof edge zones (within ${wd.a.toFixed(1)} m of the roof edges, Kl = 1.5): purlins at ${Math.round(pg.purlinEdgeSp*1000)} mm maximum, or a heavier section there.`);
  if(pg.purlinEdgeSp==null)warn.push(`Roof edge zones (within ${wd.a.toFixed(1)} m of the edges): ${pg.purlin.name} does not work at any spacing — use a heavier purlin.`);
  if(pg.girtEdgeSp!=null&&pg.girtEdgeSp<S.gsp-1e-9)warn.push(`Wall edge zones (within ${wd.a.toFixed(1)} m of the corners, Kl = 1.5): girts at ${Math.round(pg.girtEdgeSp*1000)} mm maximum.`);
  if(rafT<pg.purlin.cap?.fixT)warn.push(`Purlin fixings: the Metalcraft table assumes a G450 support at least ${pg.purlin.cap.fixT} mm thick; the rafter is ${rafT} mm — check the screw capacity.`);
  if(stitchMaxMm<9999)warn.push(`Back-to-back portal pairs: install stitch bolts or screws at maximum ${stitchMaxMm} mm centres along columns and rafters (AS/NZS 4600 Cl 4.1.2).`);
  if(wd.dom)warn.push('Internal pressure assumes a dominant opening (roller doors open or failed in the storm). If the doors are wind-rated and closed in the design storm, set "Dominant opening" to No.');
  if(wd.mlee>1)warn.push(`Lee zone: M_lee = ${wd.mlee.toFixed(2)} used — confirm the site multiplier.`);
  if(wd.mt>1&&topoMt(doc).src!=='entered')warn.push(`Topographic multiplier ${wd.mt.toFixed(2)} is a screening value — enter the site value under Design loads.`);

  const ok=checks.every(c=>c.u<=1);
  return{ok,wd,gd,frames,fc,fr,pg,posts,br,ft,conn,R,checks,warn,restraint:restraint(S,doc),stitchMaxMm:stitchMaxMm<9999?stitchMaxMm:null};
}

/* ---------------------------------------------------------------- AUTO-SIZING */
function autoSize(S0,doc,cat,snowKPa,o={}){
  const S=JSON.parse(JSON.stringify(S0)),log=[];
  S.frames=!o.resetFrames&&S.frames&&S.frames.length===S.bays.length+1
    ?S.frames
    :S.bays.concat(0).map((_,i,a)=>i>0&&i<a.length-1?'double':'single');

  const hatsByKg=cat.pur.map((h,i)=>({i,kg:h[3]})).sort((a,b)=>a.kg-b.kg);
  const wd=windData(S,doc),gd=gravityData(S,doc,snowKPa);
  for(const k of ['pur','gir']){
    let best=null;
    for(const h of hatsByKg){
      const T={...S,[k]:h.i},pg=purlinGirt(T,wd,gd,doc,cat),r=k==='pur'?pg.purlin:pg.girt;
      if(r.ok){best=h.i;break;}
    }
    if(best!=null)S[k]=best;
    else log.push(k==='pur'?'No MS Top Hat purlin works at this span and spacing — reduce the bay or the purlin spacing.':'No MS Top Hat girt works at this span and spacing — reduce the bay or the girt spacing.');
  }

  const all=cat.col.map((c,i)=>({i,kg:c[3]||0})).sort((a,b)=>a.kg-b.kg).map(x=>x.i);
  let order=o.allow?all.filter(i=>o.allow(cat.col[i][0])):all;
  if(!order.length){order=all;log.push('No section has a standard knee / apex connection at this roof pitch — sized without that limit; the connections are specific design.');}
  const pos=i=>order.indexOf(i);
  const frameKeys=['col','raf','sway','vert','conn'],u=d=>Object.fromEntries(d.checks.filter(x=>frameKeys.includes(x.k)).map(x=>[x.k,x.u]));
  let tried=0;
  const run=T=>{tried++;return u(design(T,doc,cat,snowKPa,{quick:true,ns:6}));};

  const search=frames=>{
    let T={...S,frames,col:order[0],raf:order[0]},U=run(T);
    for(let it=0;it<60;it++){
      if(Object.values(U).every(v=>v<=1))break;
      const up=k=>{const p=pos(T[k]);return p<order.length-1?{...T,[k]:order[p+1]}:null;};
      let next=null;
      if(U.col>1&&U.col>=U.raf)next=up('col');
      else if(U.raf>1)next=up('raf');
      else if(U.col>1)next=up('col');
      else if((U.conn||0)>1)next=up('col')||up('raf');
      if(!next){
        const a=up('col'),b=up('raf'),ua=a&&run(a),ub=b&&run(b);
        const score=(x,ux)=>x&&ux?Math.max(ux.sway,ux.vert,ux.conn||0):Infinity;
        next=score(a,ua)<=score(b,ub)?a:b;
        if(!next)return null;
      }
      T=next;U=run(T);
    }
    if(!Object.values(U).every(v=>v<=1))return null;
    for(const k of ['raf','col'])for(;;){
      const p=pos(T[k]);if(p===0)break;
      const D2={...T,[k]:order[p-1]},U2=run(D2);
      if(Object.values(U2).every(v=>v<=1))T=D2;else break;
    }
    const full=u(design(T,doc,cat,snowKPa,{ns:8}));
    return Object.values(full).every(v=>v<=1)?T:null;
  };

  let best=search(S.frames);
  if(!best&&S.frames.some(f=>f!=='double')){
    best=search(S.frames.map(()=>'double'));
    if(best)log.push('Single C portals do not work for this shed, so every frame is now a back-to-back pair.');
  }
  const depth=i=>Math.round(parseFloat(String(cat.col[i][0]).replace(/^MC\s*/,'')))||0;
  if(best&&o.sameDepth!==false&&depth(best.col)!==depth(best.raf)){
    const kg=i=>cat.col[i][3]||0,combos=[];let fixed=null;
    for(const d of [...new Set(order.map(depth))])if(d>=Math.min(depth(best.col),depth(best.raf))){
      const at=order.filter(i=>depth(i)===d);
      for(const c of at)for(const r of at)combos.push({col:c,raf:r,kg:kg(c)+kg(r)});
    }
    combos.sort((x,y)=>x.kg-y.kg);
    for(const c of combos){
      const T={...best,col:c.col,raf:c.raf},U=run(T);
      if(Object.values(U).every(v=>v<=1)&&Object.values(u(design(T,doc,cat,snowKPa,{ns:8}))).every(v=>v<=1)){fixed=T;break;}
    }
    if(fixed){best=fixed;log.push(`Columns and rafters both MC${depth(best.col)} — the standard brackets join members of the same depth.`);}
    else log.push('Columns and rafters are different depths — the standard brackets need the same depth, so these connections are specific design.');
  }
  if(best){S.col=best.col;S.raf=best.raf;S.frames=best.frames;}
  else log.push('No MC section combination passes — reduce the span or bay spacing, add fly braces at every girt and purlin, or use a fixed base (specific design).');

  if(S.endposts&&S.W>6){
    let ok=false;
    for(const ci of all){const T={...S,postIndex:ci},p=endPosts(T,wd,cat,doc);if(p&&p.ok){S.postIndex=ci;ok=true;break;}}
    if(!ok)log.push('No single MC section works for the end-wall posts — add posts (narrower spacing) or use specific design.');
  }
  const d=design(S,doc,cat,snowKPa,{});
  if(d.ft&&d.ft.need)S.foundation={...S.foundation,pad:Math.max(d.ft.need,400)};
  return{S,log,tried};
}

const API={windData,gravityData,mcProps,mcCapacity,dsmSectionCheck,hatCapacity,analyseFrame,frameGeom,design,autoSize,checkConnections,cpRoofFlat,cpRoofUp,cpLee,cpSide,vR,mzcat,kaOf,combos,combine,frameLines};
if(typeof module!=='undefined')module.exports=API;else root.DESIGN=API;
})(typeof window!=='undefined'?window:globalThis);
