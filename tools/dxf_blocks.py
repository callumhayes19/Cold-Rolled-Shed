import ezdxf,sys,re,json,collections
doc=ezdxf.readfile(sys.argv[1])
names=sorted(b.name for b in doc.blocks if re.match(r'^(HB|APB|EPB|BASE|SED|BP)',b.name,re.I))
print(names)
out={}
for n in names:
    b=doc.blocks[n];c=collections.Counter(e.dxftype() for e in b)
    circ=[(round(e.dxf.center.x,1),round(e.dxf.center.y,1),round(e.dxf.radius,2)) for e in b if e.dxftype()=='CIRCLE']
    polys=[[(round(p[0],1),round(p[1],1)) for p in e.get_points('xy')] for e in b if e.dxftype()=='LWPOLYLINE']
    lines=[((round(e.dxf.start.x,1),round(e.dxf.start.y,1)),(round(e.dxf.end.x,1),round(e.dxf.end.y,1))) for e in b if e.dxftype()=='LINE']
    ins=[e.dxf.name for e in b if e.dxftype()=='INSERT']
    out[n]={'counts':dict(c),'circles':circ,'polys':polys,'lines':lines,'ins':ins}
json.dump(out,open(sys.argv[2],'w'))
for n in ['HB11250','APB11250']:
    o=out[n];print('==',n,o['counts'],'ins',o['ins'][:6]);print(' circles',o['circles']);print(' polys',o['polys'][:4]);print(' lines',o['lines'][:12])
