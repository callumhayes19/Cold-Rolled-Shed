/* Engine checks against hand calculations and the Metalcraft guide.  Run: node tests/design.test.js */
const D=require('../src/design.js'),MCF=require('../src/data/metalcraft.js');
let fails=0;const ok=(c,msg)=>{console.log((c?'  ok   ':'  FAIL ')+msg);if(!c)fails++};
const near=(a,b,tol)=>Math.abs(a-b)<=tol*Math.max(Math.abs(b),1e-9);

console.log('1. DSM local-buckling section capacity vs the guide phiMs (all 22 MC sections)');
let worst=0;for(const n of Object.keys(MCF.mc)){const c=D.dsmSectionCheck(n),r=c.dsm/c.guide;worst=Math.max(worst,Math.abs(1-r));if(Math.abs(1-r)>.12)console.log(`     ${n}: DSM ${c.dsm.toFixed(2)} guide ${c.guide} (${(r*100).toFixed(0)}%)`)}
ok(worst<.15,`DSM within ${(worst*100).toFixed(1)}% of the guide (guide used effective widths; DSM expected a little lower)`);

console.log('2. Frame analysis: near-rectangular pinned-base portal vs Kleinlogel');
{const S={type:'skillion',W:10,H:4,pitch:.01,bays:[5,5]};
 const P={A:1000,Ix:20e6,kg:0};const props={col:P,raf:P};const w=2;
 const an=D.analyseFrame(S,props,{U:m=>m.kind==='raf'?{wx:-w*m.s,wy:-w*m.c}:{wx:0,wy:0}},{ns:20}),r=an.res.U;
 const k=(1/1)*(4/10),Hk=w*100/(4*4*(2*k+3)),Mk=-Hk*4;
 ok(near(Math.abs(r.R.B.H),Hk,.02),`base horizontal reaction ${Math.abs(r.R.B.H).toFixed(3)} kN vs ${Hk.toFixed(3)}`);
 ok(near(r.R.A.V+r.R.B.V,w*10,.001),`vertical reactions sum to the load (${(r.R.A.V+r.R.B.V).toFixed(3)} kN)`);
 const col=r.mem.find(m=>m.kind==='col'&&m.side==='B'),Mtop=col.pts[col.pts.length-1].M;
 ok(near(Math.abs(Mtop),Math.abs(Mk),.02),`knee moment ${Math.abs(Mtop).toFixed(3)} kNm vs ${Math.abs(Mk).toFixed(3)}`);
 const raf=r.mem.find(m=>m.kind==='raf'),Mmid=raf.pts.reduce((a,p)=>Math.abs(p.s-5)<Math.abs(a.s-5)?p:a).M;
 ok(near(Mmid,w*100/8+Mk,.02),`mid-span moment ${Mmid.toFixed(3)} kNm vs ${(w*100/8+Mk).toFixed(3)} (sagging +)`);
 const raf0=raf.pts[0].M;ok(Math.sign(raf0)===Math.sign(Mtop),'moment continuous round the knee');}

console.log('3. Frame analysis: gable portal, equilibrium under wind');
{const S={type:'gable',W:12,H:4,pitch:10,bays:[6,6]};const P={A:1500,Ix:30e6,kg:0};
 const an=D.analyseFrame(S,{col:P,raf:P},{H:m=>m.kind==='col'&&m.side==='B'?{wx:0,wy:(m.yIn?1:-1)*1.0}:{wx:0,wy:0}},{ns:10}),r=an.res.H;
 ok(near(r.R.A.H+r.R.B.H,-4.0,.001),`horizontal reactions balance 4 kN of wind (${(r.R.A.H+r.R.B.H).toFixed(3)})`);
 ok(r.disp.eaveB[0]>0&&r.disp.eaveA[0]>0,`frame sways downwind (${(r.disp.eaveB[0]*1000).toFixed(1)} mm)`);}

console.log('4. Wind: site speed and pressure, region A, IL2, TC2, h = 4.5 m');
{const S={type:'gable',W:10,H:4,pitch:11,bays:[5,5,5,5],rollers:[]};const wd=D.windData(S,{windRegion:'A',rough:'open',desIL:'2'});
 ok(wd.Vu===45,`V500 = ${wd.Vu} m/s (Table 3.1, region A)`);ok(near(wd.mz,.91,.001),`Mz,cat = ${wd.mz.toFixed(3)} (TC2, z <= 5 m)`);
 ok(near(wd.qu,.6*(45*.91)**2/1000,.001),`q_u = ${wd.qu.toFixed(3)} kPa`);ok(wd.Vs===37,`V25 = ${wd.Vs} m/s`);}

console.log('5. Top hat table lookup');
{const c=D.hatCapacity('MS 150 x 1.15',5.0,false);ok(c.inward===2.28&&c.outward===1.62&&c.ws===1.12,'150 x 1.15 single span 5.0 m = 2.28 / 1.62 / 1.12');
 const d=D.hatCapacity('MS 150 x 1.15',5.1,false);ok(near(d.inward,(2.28+2.11)/2,.001),'interpolates between rows');
 ok(D.hatCapacity('MS 60 x 0.75',5,false).out,'flags spans beyond the table');}

console.log('6. Whole building design runs and auto-sizes');
{const HST=[["MS 60 x 0.75",.108,.06,1.18],["MS 60 x 0.95",.108,.06,1.50],["MS 100 x 0.75",.163,.1,1.93],["MS 100 x 0.95",.163,.1,2.45],["MS 120 x 0.75",.170,.12,2.17],["MS 120 x 0.95",.170,.12,2.75],["MS 150 x 0.95",.183,.15,3.21],["MS 150 x 1.15",.183,.15,3.88],["MS 150 x 1.55",.183,.15,5.23]];
 const MC=Object.keys(MCF.mc).map(n=>[n,0,0,MCF.mc[n].kg]),cat={col:MC,raf:MC,gir:HST,pur:HST};
 const S={system:'cold',type:'gable',W:10,H:4,pitch:11,bays:[5,5,5,5],gsp:1.0,psp:1.0,col:11,raf:11,gir:3,pur:7,postIndex:1,endposts:true,frames:['single','double','double','double','single'],braceBays:{},rollers:[{enabled:true}],foundation:{pad:1000,depth:1000,shape:'square'}};
 const doc={windRegion:'A',rough:'open',desIL:'2',snowZone:'N0'};
 const t0=Date.now(),d=D.design(S,doc,cat,1.0);console.log(`     design in ${Date.now()-t0} ms`);
 for(const c of d.checks)console.log(`     ${c.name.padEnd(22)} ${c.sec.padEnd(28)} ${(c.u*100).toFixed(0).padStart(4)}%  ${c.where}`);
 ok(d.checks.length>=8,'all checks reported');
 const t1=Date.now(),a=D.autoSize(S,doc,cat,1.0);console.log(`     auto-size in ${Date.now()-t1} ms, ${a.tried} frame candidates; ${a.log.join(' ')}`);
 const d2=D.design(a.S,doc,cat,1.0);for(const c of d2.checks)console.log(`     ${c.name.padEnd(22)} ${c.sec.padEnd(28)} ${(c.u*100).toFixed(0).padStart(4)}%`);
 ok(d2.checks.filter(c=>['col','raf','pur','gir','post','foot','sway','vert'].includes(c.k)).every(c=>c.u<=1),'auto-sized design passes the member checks');}
console.log(fails?`\n${fails} FAILED`:'\nall passed');process.exit(fails?1:0);
