import ezdxf,sys,pickle
doc=ezdxf.readfile(sys.argv[1]);out={}
for lay in doc.layouts:
    if lay.name=='Model':continue
    vps=[e for e in lay if e.dxftype()=='VIEWPORT' and e.dxf.status!=1 and e.dxf.get('id',2)!=1]
    txt=[(e.dxftype(),(e.plain_text() if e.dxftype()=='MTEXT' else e.dxf.text)[:120]) for e in lay if e.dxftype() in('TEXT','MTEXT')]
    ins=[(e.dxf.name,[ (a.dxf.tag,a.dxf.text) for a in e.attribs][:12]) for e in lay if e.dxftype()=='INSERT']
    v=[]
    for p in vps:
        c=p.dxf.view_center_point;h=p.dxf.view_height;w=h*p.dxf.width/p.dxf.height;v.append((round(c.x),round(c.y),round(w),round(h),round(p.dxf.width),round(p.dxf.height)))
    out[lay.name]={'vps':v,'txt':txt,'ins':ins}
pickle.dump(out,open(sys.argv[2],'wb'))
for k in ['MC250-11','2-MC250-11','TYPICAL','S1.01','Title','MC300-STRUT']:
    o=out[k];print('==',k,o['vps']);print('  text',o['txt']);print('  ins',[(n,[a for a in at if a[1]][:8]) for n,at in o['ins']])
