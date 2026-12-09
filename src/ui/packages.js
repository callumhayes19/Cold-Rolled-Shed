'use strict';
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
async function downloadPackage(kind){if((HAS_DETAILS&&Object.keys(DETAIL_SVG).length<Object.keys(DETAIL_SHEETS).length)||Object.keys(TYP_SVG).length<TYP.length){await detailReady;render()}const o=STATE.out;if(!o||!o.svgs){alert('The drawings are not ready yet.');return}
  const files=[],nm=jobName(),all=o.sheets.map((_,i)=>i),sheetFile=(i,ext)=>`Drawings/${safeName(o.sheets[i].dwg+' '+o.sheets[i].name)}.${ext}`;
  const set={name:`${nm} - drawing set (print to PDF).html`,data:printHTML(all)};
  if(kind==='drawings'){files.push(set);o.svgs.forEach((s,i)=>files.push({name:sheetFile(i,'svg'),data:s}));o.dxfs.forEach((s,i)=>s&&files.push({name:sheetFile(i,'dxf'),data:s}));
    for(const dcm of captureDocs(()=>{printCalcPack();printClientQuote()}))files.push({name:`${safeName(dcm.title)}.html`,data:dcm.html});
    const {snapshot,snapshot2,...doc}=STATE.doc||{};files.push({name:`${nm}.crjob`,data:JSON.stringify(jobData(true),null,1)})}
  else{const csv=partsCsvText();files.push({name:`${nm} - parts list.csv`,data:csv},set);
    for(const dcm of captureDocs(()=>printParts()))files.push({name:`${safeName(dcm.title)}.html`,data:dcm.html});
    files.push({name:'README.txt',data:`Kitset build package — ${nm}\r\n\r\n- Parts list (CSV opens in Excel, HTML prints): every piece by part mark, with its length, holes, grade and coating, and the brackets, bolts, anchors and screws.\r\n- Drawing set: open in a browser and print to PDF at 100 % / actual size. The plans and elevations show where each part goes.\r\n- Each piece is labelled with its part mark and the job number; check the delivery against the parts list.\r\n`})}
  const blob=zipBlob(files),a=document.createElement('a'),u=URL.createObjectURL(blob);a.href=u;a.download=`${nm} - ${kind==='drawings'?'drawing package':'kitset build package'}.zip`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2000)}

