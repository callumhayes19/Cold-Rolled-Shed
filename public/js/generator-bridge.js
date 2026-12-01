(function(){
  const LIVE_KEY='cold-rolled-shed-live-v1',embedded=window.parent!==window;
  const current=()=>{const o=JSON.parse(JSON.stringify(S));delete o.vis;return o};
  const reply=msg=>{try{window.parent.postMessage(msg,'*')}catch(e){}};
  let postTimer=null;
  const postSettings=()=>{if(!embedded)return;clearTimeout(postTimer);postTimer=setTimeout(()=>reply({type:'cr-shed-settings',settings:current()}),200)};
  const baseBuild=build;
  build=function(){const r=baseBuild.apply(this,arguments);try{localStorage.setItem(LIVE_KEY,JSON.stringify(current()))}catch(e){}postSettings();updateClipBounds();return r};

  /* ---- Floating CAD Viewport Toolbar ---- */
  const views=$("views");
  views.innerHTML=`
    <button type="button" data-cam="iso" title="3D Isometric">Iso</button>
    <button type="button" data-cam="top" title="Top Plan View">Top</button>
    <button type="button" data-cam="front" title="Front Elevation (GL-1)">Front</button>
    <button type="button" data-cam="rear" title="Rear Elevation">Rear</button>
    <button type="button" data-cam="left" title="Left Side (GL-B)">Left</button>
    <button type="button" data-cam="right" title="Right Side (GL-A)">Right</button>
    <span class="vsep"></span>
    <button type="button" id="btnOrtho" title="Toggle Orthographic / Perspective">Persp</button>
    <button type="button" id="btnXray" title="Toggle Translucent Cladding X-Ray">X-Ray</button>
    <button type="button" id="btnClip" title="Interactive 3D Section Clipping Box">✂ Slice</button>
    <button type="button" id="btnMeas" title="3D Millimetre Tape Measure">📏 Measure</button>
    <span class="vsep"></span>
    <button type="button" data-vt="dims">Dims</button>
    <button type="button" data-vt="grids">Grids</button>
    <button type="button" data-vt="galv">Galv</button>
    <button type="button" data-vt="reset" title="Reset Camera">⟲</button>`;

  const syncViews=()=>{
    views.querySelectorAll('[data-vt]').forEach(b=>b.classList.toggle('on',!!S[b.dataset.vt]));
    $("btnOrtho").textContent=isOrtho?"Ortho":"Persp";
    $("btnOrtho").classList.toggle("on",isOrtho);
    $("btnXray").classList.toggle("on",xrayMode);
  };
  views.querySelectorAll('[data-vt]').forEach(b=>b.onclick=()=>{
    const k=b.dataset.vt;
    if(k==='reset'){pan.set(0,0,0);cam.theta=.75;cam.phi=1.1;cam.dist=cam.ref*1.45+6;return}
    S[k]=!S[k];const el=$("o-"+k);if(el)el.checked=S[k];build();
  });
  views.querySelectorAll('[data-cam]').forEach(b=>b.onclick=()=>{
    const v=b.dataset.cam;pan.set(0,0,0);
    if(v==='iso'){cam.theta=.75;cam.phi=1.1;cam.dist=cam.ref*1.45+6;isOrtho=false;camera=perspCam}
    else if(v==='top'){cam.theta=0;cam.phi=.025;cam.dist=cam.ref*1.5+4;isOrtho=true;camera=orthoCam}
    else if(v==='front'){cam.theta=Math.PI;cam.phi=Math.PI/2;cam.dist=cam.ref*1.4+4;isOrtho=true;camera=orthoCam}
    else if(v==='rear'){cam.theta=0;cam.phi=Math.PI/2;cam.dist=cam.ref*1.4+4;isOrtho=true;camera=orthoCam}
    else if(v==='left'){cam.theta=-Math.PI/2;cam.phi=Math.PI/2;cam.dist=cam.ref*1.4+4;isOrtho=true;camera=orthoCam}
    else if(v==='right'){cam.theta=Math.PI/2;cam.phi=Math.PI/2;cam.dist=cam.ref*1.4+4;isOrtho=true;camera=orthoCam}
    syncViews();place();
  });
  $("btnOrtho").onclick=()=>{isOrtho=!isOrtho;camera=isOrtho?orthoCam:perspCam;syncViews();place()};
  $("btnXray").onclick=()=>{xrayMode=!xrayMode;if(xrayMode&&G.clad){S.vis.clad=true;G.clad.visible=true;chips.clad.classList.remove("off")}syncViews();build()};

  /* ---- 3D Section Clipping Box ---- */
  const clipPop=$("clipPop");
  let clipBounds={x0:-6,x1:6,y0:-2,y1:8,z0:-12,z1:12};
  function updateClipBounds(){
    const L=S.bays.reduce((a,b)=>a+b,0),apex=S.H+(S.type==="gable"?S.W/2:S.W)*Math.tan(S.pitch*Math.PI/180);
    clipBounds={x0:-S.W/2-6,x1:S.W/2+6,y0:-2,y1:apex+1.5,z0:-L/2-3,z1:L/2+3};
    applyClips();
  }
  function applyClips(){
    const fx=+$("clipX").value/100,fy=+$("clipY").value/100,fz=+$("clipZ").value/100;
    const vx=clipBounds.x0+(clipBounds.x1-clipBounds.x0)*fx;
    const vy=clipBounds.y0+(clipBounds.y1-clipBounds.y0)*fy;
    const vz=clipBounds.z0+(clipBounds.z1-clipBounds.z0)*fz;
    clipPlanes[0].constant=fx>=.999?1e4:vx;
    clipPlanes[1].constant=fy>=.999?1e4:vy;
    clipPlanes[2].constant=fz>=.999?1e4:vz;
    $("clipXv").textContent=fx>=.999?"Off":Math.round((vx+S.W/2)*1000)+" mm";
    $("clipYv").textContent=fy>=.999?"Off":Math.round(vy*1000)+" mm";
    $("clipZv").textContent=fz>=.999?"Off":Math.round((vz+S.bays.reduce((a,b)=>a+b,0)/2)*1000)+" mm";
    $("btnClip").classList.toggle("warn-on",fx<.999||fy<.999||fz<.999);
  }
  $("btnClip").onclick=()=>{clipPop.hidden=!clipPop.hidden};
  ["clipX","clipY","clipZ"].forEach(id=>$(id).oninput=applyClips);
  $("clipReset").onclick=()=>{$("clipX").value=100;$("clipY").value=100;$("clipZ").value=100;applyClips()};

  /* ---- Click-to-Inspect HUD & 3D Millimetre Tape Measure ---- */
  const raycaster=new THREE.Raycaster(),hlMat=new THREE.MeshStandardMaterial({color:0xf59e0b,emissive:0xb45309,emissiveIntensity:.55,roughness:.3});
  let hlMesh=null,hlOrigMat=null,measMode=false,measPts=[],measGroup=new THREE.Group();
  scene.add(measGroup);

  function clearHL(){if(hlMesh&&hlOrigMat){hlMesh.material=hlOrigMat;hlMesh=null;hlOrigMat=null}$("inspectHud").hidden=true}
  function clearMeas(){while(measGroup.children.length)measGroup.remove(measGroup.children[0]);measPts=[];$("measHud").hidden=!measMode;if(measMode)$("measHud").innerHTML="<b>📏 Measure Mode:</b> Click Point A on the model…"}
  $("btnMeas").onclick=()=>{measMode=!measMode;$("btnMeas").classList.toggle("warn-on",measMode);clearHL();clearMeas()};

  let downXY=[0,0];
  cv.addEventListener("pointerdown",e=>{downXY=[e.clientX,e.clientY]});
  cv.addEventListener("pointerup",e=>{
    if(Math.hypot(e.clientX-downXY[0],e.clientY-downXY[1])>5||e.button!==0)return;
    const rect=cv.getBoundingClientRect();
    const ndc=new THREE.Vector2(((e.clientX-rect.left)/rect.width)*2-1,-((e.clientY-rect.top)/rect.height)*2+1);
    raycaster.setFromCamera(ndc,camera);
    const meshes=[];root.traverse(o=>{if(o.isMesh&&o.visible){let v=true,p=o.parent;while(p){if(!p.visible){v=false;break}p=p.parent}if(v)meshes.push(o)}});
    const hits=raycaster.intersectObjects(meshes,false);
    if(!hits.length){if(!measMode)clearHL();return}
    const hit=hits[0];
    if(measMode){
      const pt=hit.point.clone();
      if(measPts.length>=2)clearMeas();
      measPts.push(pt);
      const pin=new THREE.Mesh(new THREE.SphereGeometry(.055,12,12),new THREE.MeshBasicMaterial({color:0xf59e0b,depthTest:false}));
      pin.position.copy(pt);pin.renderOrder=12;measGroup.add(pin);
      if(measPts.length===1){
        const L=S.bays.reduce((a,b)=>a+b,0);
        $("measHud").innerHTML=`<b>Point A:</b> (${Math.round((pt.x+S.W/2)*1000)}, ${Math.round(pt.y*1000)}, ${Math.round((pt.z+L/2)*1000)}) mm — click Point B…`;
      }else{
        const [a,b]=measPts,dx=Math.round((b.x-a.x)*1000),dy=Math.round((b.y-a.y)*1000),dz=Math.round((b.z-a.z)*1000),dist=Math.round(a.distanceTo(b)*1000);
        const ln=new THREE.Line(new THREE.BufferGeometry().setFromPoints([a,b]),new THREE.LineBasicMaterial({color:0xf59e0b,depthTest:false}));
        ln.renderOrder=12;measGroup.add(ln);
        $("measHud").innerHTML=`<b>📏 Distance: ${dist.toLocaleString()} mm</b><br><span class="mono">ΔX ${dx} · ΔY ${dy} · ΔZ ${dz} mm</span> <button type="button" id="measClr" style="margin-left:6px;padding:1px 6px;border-radius:4px;border:0;background:#334155;color:#fff;cursor:pointer">Clear</button>`;
        $("measClr").onclick=clearMeas;
      }
      return;
    }
    const info=hit.object.userData&&hit.object.userData.cadInfo;
    clearHL();
    if(!info)return;
    hlMesh=hit.object;hlOrigMat=hit.object.material;hit.object.material=hlMat;
    const hud=$("inspectHud");
    hud.innerHTML=`<div class="ih-head"><div><span class="ih-tag">${info.tag||'ITEM'}</span><b>${info.section||''}</b></div><button type="button" id="ihClose">✕</button></div>
      <div class="ih-grid">
        ${info.lenMm!=null?`<span>Cut length</span><b class="mono">${info.lenMm.toLocaleString()} mm</b>`:''}
        ${info.kgTotal!=null?`<span>Mass</span><b class="mono">${info.kgTotal} kg${info.backToBack?' (pair)':''}</b>`:''}
        ${info.frame!=null?`<span>Location</span><b class="mono">GL-${info.frame}${info.leanto?' (Lean-To)':''}</b>`:''}
        ${info.where?`<span>Detail</span><b>${info.where}</b>`:''}
        ${info.start?`<span>Start (X,Z,Y)</span><span class="mono">${info.start.join(', ')} mm</span>`:''}
        ${info.end?`<span>End (X,Z,Y)</span><span class="mono">${info.end.join(', ')} mm</span>`:''}
      </div>`;
    hud.hidden=false;
    $("ihClose").onclick=clearHL;
  });

  const b2=build;build=function(){const r=b2.apply(this,arguments);syncViews();return r};syncViews();updateClipBounds();
  if(!embedded)return;
  function applySettings(o){
    if(!o||typeof o!=='object'||!Array.isArray(o.bays)||o.bays.length<1||o.bays.length>14||!o.bays.every(n=>Number.isFinite(+n)&&+n>0))return;
    for(const k of Object.keys(S)){
      if(k==='vis'||!Object.prototype.hasOwnProperty.call(o,k))continue;
      const cur=S[k],v=o[k];
      if(cur===null||v===null||typeof cur===typeof v)S[k]=JSON.parse(JSON.stringify(v));
    }
    S.bays=S.bays.map(Number);S.system='cold';
    populateMemberSelects();
    $("s-eaves").value=S.eaveIndex;
    for(const k of ["eaves","endposts","brace","dims","galv","gableflush","grids"]){const el=$("o-"+k);if(el)el.checked=!!S[k]}
    $("c-roof").value=S.roofCladding;$("c-wall").value=S.wallCladding;$("c-barge").checked=!!S.bargeFlashing;
    const f=S.foundation;
    [["f-show","show"],["f-slab-show","showSlab"],["f-slab","slab"],["f-pad","pad"],["f-depth","depth"],["f-shape","shape"]].forEach(([id,key])=>{const el=$(id);if(el)el[el.type==="checkbox"?"checked":"value"]=f[key]});
    bayRows();build();
  }
  function snapshot(d){
    const w=Math.max(200,Math.min(4096,+d.width||2400)),h=Math.max(200,Math.min(4096,+d.height||1500));
    let keepPan=null;const keep={...cam},bg=scene.background,fog=scene.fog,pr=renderer.getPixelRatio(),cladVis=G.clad?G.clad.visible:null,wasOrtho=isOrtho,wasXray=xrayMode;
    const oldClips=clipPlanes.map(p=>p.constant);clipPlanes.forEach(p=>p.constant=1e4);
    const vis=Object.fromEntries(Object.entries(G).filter(([,o])=>o&&'visible' in o).map(([k,o])=>[k,o.visible]));
    if(d.showAll)for(const k of Object.keys(vis))G[k].visible=true;
    if(d.hideCladding&&G.clad)G.clad.visible=false;
    let url=null;
    try{
      camera=perspCam;isOrtho=false;
      if(d.view!=='current'){cam.theta=2.3;cam.phi=1.08;cam.dist=cam.ref*1.45+6;keepPan=pan.clone();pan.set(0,0,0)}
      scene.background=new THREE.Color(d.background||'#ffffff');scene.fog=null;
      renderer.setPixelRatio(1);renderer.setSize(w,h,false);perspCam.aspect=w/h;perspCam.updateProjectionMatrix();place();
      renderer.render(scene,perspCam);
      url=renderer.domElement.toDataURL('image/png');
    }catch(e){console.warn(e)}
    isOrtho=wasOrtho;camera=isOrtho?orthoCam:perspCam;clipPlanes.forEach((p,i)=>p.constant=oldClips[i]);
    Object.assign(cam,keep);if(keepPan)pan.copy(keepPan);for(const [k,v] of Object.entries(vis))G[k].visible=v;if(cladVis!==null)G.clad.visible=cladVis;scene.background=bg;scene.fog=fog;renderer.setPixelRatio(pr);resize();place();renderer.render(scene,camera);
    reply({type:'cr-shed-snapshot',dataUrl:url,view:d.view||'corner-1A',tag:d.tag||'structure'});
  }
  window.addEventListener('message',e=>{
    if(e.source!==window.parent)return;
    const d=e.data||{};
    if(d.type==='cr-shed-request-settings')reply({type:'cr-shed-settings',settings:current()});
    else if(d.type==='cr-shed-set-settings')applySettings(d.settings);
    else if(d.type==='cr-shed-request-snapshot')snapshot(d);
    else if(d.type==='cr-shed-resize')resize();
  });
  document.querySelectorAll('#chips .chip').forEach(b=>b.addEventListener('click',()=>reply({type:'cr-shed-view-changed'})));
})();
