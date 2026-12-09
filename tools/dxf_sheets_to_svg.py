import ezdxf,sys,pickle,re
from ezdxf import bbox
from ezdxf.addons.drawing import RenderContext,Frontend,layout,svg
from ezdxf.addons.drawing.config import Configuration,BackgroundPolicy,ColorPolicy,LineweightPolicy
doc=ezdxf.readfile(sys.argv[1]);vp=pickle.load(open(sys.argv[2],'rb'));msp=doc.modelspace()
# corrections to the source drawing (DXF entity handle -> corrected text), confirmed with the engineer
FIXES={'10428BF':'2-HB11400 Haunch brackets with 10-M16 Gr.8.8 bolts total'}   # 2-MC400-11 was labelled 2-HB5400 Lower Haunch (the 5 deg bracket)
for h,t in FIXES.items():
    e=doc.entitydb.get(h)
    if e is not None:
        if e.dxftype()=='MTEXT':e.text=t
        else:e.dxf.text=t
for e in msp.query('INSERT'):
    for a in e.attribs:
        if re.match(r'^S\d+\.\d+$',a.dxf.text or ''):a.dxf.text='-'   # sheet refs from the source set: these details are on this sheet
idx=[(e,bbox.extents([e],fast=True)) for e in msp]
for n in ([x for x in open(sys.argv[4][1:]).read().split("\n") if x.strip()] if sys.argv[4].startswith("@") else sys.argv[4:]):
    cx,cy,w,h,_,_=[v for v in vp[n]['vps'] if v[2]==4080][0];x0,x1,y0,y1=cx-w/2,cx+w/2,cy-h/2,cy+h/2
    ents=[e for e,b in idx if b.has_data and b.extmin.x<x1 and b.extmax.x>x0 and b.extmin.y<y1 and b.extmax.y>y0]
    be=svg.SVGBackend();cfg=Configuration(background_policy=BackgroundPolicy.WHITE,color_policy=ColorPolicy.BLACK,lineweight_policy=LineweightPolicy.RELATIVE,min_lineweight=0.13)
    fe=Frontend(RenderContext(doc),be,config=cfg)
    def ov(e,p):
        if e.dxftype()=="WIPEOUT":p.is_visible=False
    fe.push_property_override_function(ov);fe.draw_entities(ents)
    page=layout.Page(408,264.4,layout.Units.mm,margins=layout.Margins.all(0))
    s=be.get_string(page,settings=layout.Settings(fit_page=False,scale=0.1,crop_at_margins=True),render_box=ezdxf.math.BoundingBox2d([(x0,y0),(x1,y1)]))
    open(f'{sys.argv[3]}/{n}.svg','w').write(s);print(n,len(s))
