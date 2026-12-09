'use strict';
function init(){
  const st=loadFromStorage(),firstRun=!st.stored&&!localStorage.getItem(DOC_KEY);STATE.raw=fromModel(st.raw);STATE.source=st.source;STATE.doc=loadDoc();buildForm();buildDocForm();buildDocForm('cutform',CUTF);
  buildDocForm('siteform',SITEF);buildDocForm('desform',DESF);buildDocForm('desmem',DESM);buildDocForm('quoteform',QUOTEF);initJobs();initQuote();initDesign();initParts();initCad();
  
  $('project').value=STATE.doc.project||'';buildTypList();
  detailReady.then(()=>{buildTypList();if(STATE.out)render()});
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
  $('sheets').addEventListener('click',e=>{const d=e.target.dataset;if(d.dl!==undefined)dl(`${STATE.out.sheets[+d.dl].dwg}.svg`,STATE.out.svgs[+d.dl],'image/svg+xml');if(d.dxf!==undefined)dl(`${STATE.out.sheets[+d.dxf].dwg}.dxf`,STATE.out.dxfs[+d.dxf],'application/dxf');if(d.pr!==undefined)doPrint([+d.pr])});
  if(STATE.doc.autoSize!==false)STATE.raw=stripPriv(autoApply(STATE.raw));
  render();initSteps();loadGenerator();
  let tab='designWs';try{tab=sessionStorage.getItem('cr-tab')||tab}catch(e){}if(!$(tab))tab='designWs';showTab(tab);
  if(firstRun)openWizard();
}
function sendSettingsToModel(){
  const frame=$('modelFrame');
  if(frame?.contentWindow)frame.contentWindow.postMessage({type:'cr-shed-set-settings',settings:(()=>{const s_=toModel(STATE.raw);return{...s_,roofHex:s_.roofCladding!=='none'?cladHex(s_,'roof'):'',wallHex:s_.wallCladding==='corrugate'||s_.wallCladding==='trapezoidal'?cladHex(s_,'wall'):'',trimHex:cladHex(s_,'trim'),strapLayers:(designCalc()&&designCalc().br&&designCalc().br.layers)||1,fixings:fixingsFor(s_,STATE.doc)}})()},'*');   // single / doubled straps from the strap check
  requestModelSnapshot();
}
window.addEventListener('DOMContentLoaded',init);
