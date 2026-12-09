import json,math,re,itertools
B=json.load(open('blocks.json'))
def segs(o):
    s=[(tuple(a),tuple(b)) for a,b in o['lines']]
    for p in o['polys']:s+=[(tuple(p[i]),tuple(p[i+1])) for i in range(len(p)-1)]
    return [x for x in s if math.dist(*x)>30]
def depth_of(name):
    m=re.search(r'(200|250|300|400)',name.replace('HB5','HB_').replace('20015','200').replace('25011','250'));return int(m.group(1)) if m else None
def pitch_of(name):
    m=re.match(r'(HB|APB)\s?-?(\d+)',name);n=m.group(2) if m else ''
    for p in ('22','15','11','5'):
        if n.startswith(p):return int(p)
    return None
NAMEFIX={'HB25011':(15,250),'APB25011':(15,250),'APB20015':(15,200),'HB 15 400':(15,400),'APB 15 400':(15,400),'HB250UPPPER':(5,250),'HB5300':(5,300),'HB5300 (LOWER)':(5,300),'HB5400UPPER':(5,400),'HB5200 Upper':(5,200)}
def meta(n):
    if n in NAMEFIX:return NAMEFIX[n]
    m=re.match(r'(?:HB|APB)(5|11|15|22)(200|250|300|400)$',n);return (int(m.group(1)),int(m.group(2))) if m else (None,None)
def haunch(n):
    o=B[n];pitch,d=meta(n);C=o['circles'];S=segs(o);a=math.radians(pitch)
    groups=[]
    for c in C:
        g=next((g for g in groups if abs(g[0][0]-c[0])<7),None)
        (g.append(c) if g else groups.append([c]))
    colG=[g for g in groups if len(g)>=3];colC=[c for g in colG for c in g];rafC=[c for c in C if c not in colC]
    cx=sum(c[0] for c in colC)/len(colC);side=1 if sum(c[0] for c in rafC)/len(rafC)>cx else -1
    face=cx+side*d/2
    vert=[s for s in S if abs(s[0][0]-s[1][0])<1 and abs((s[0][0]+s[1][0])/2-cx)<=d/2+2];topY=max(max(s[0][1],s[1][1]) for s in vert)
    best=None
    for vs in (1,-1):   # rafter rises (lower haunch) or falls (upper haunch) away from the column
        u=(side*math.cos(a),vs*math.sin(a))
        for s in S:
            v=(s[1][0]-s[0][0],s[1][1]-s[0][1]);L=math.hypot(*v)
            if abs(v[0]*u[0]+v[1]*u[1])/L<0.02 and abs(L-d)<6 and min(abs(s[0][0]-face),abs(s[1][0]-face))<d*.3:
                sc=min(abs(s[0][0]-face),abs(s[1][0]-face))
                if not best or sc<best[0]:best=(sc,u,s)
    _,u,s=best;Et=s[0] if s[0][1]>s[1][1] else s[1]
    nd=(u[1],-u[0]) if u[1]*1<0 or -u[0]<0 else (u[1],-u[0])
    nd=min([(u[1],-u[0]),(-u[1],u[0])],key=lambda q:q[1])
    raf=[{'at':round((c[0]-Et[0])*u[0]+(c[1]-Et[1])*u[1]),'off':round(d/2-((c[0]-Et[0])*nd[0]+(c[1]-Et[1])*nd[1])),'dia':round(2*c[2])} for c in rafC]
    col=[{'at':round(topY-c[1]),'off':round(side*(c[0]-cx)),'dia':round(2*c[2])} for c in colC]
    return{'pitch':pitch,'depth':d,'upper':u[1]<0 if side>0 else u[1]<0,'plateTopAboveRafterTop':round(topY-Et[1],1),
           'col':sorted(col,key=lambda h:(h['at'],h['off'])),'raf':sorted(raf,key=lambda h:(h['at'],h['off']))}
def apex(n):
    o=B[n];pitch,d=meta(n);C=o['circles'];S=segs(o);a=math.radians(pitch)
    pts=[p for s in S for p in s];xm=(min(p[0] for p in pts)+max(p[0] for p in pts))/2
    near=[p for p in pts if abs(p[0]-xm)<3];bot=min(near,key=lambda p:p[1])
    sides=[]
    for side in (-1,1):
        u=(side*math.cos(a),-math.sin(a));nu=min([(u[1],-u[0]),(-u[1],u[0])],key=lambda q:-q[1])   # nu: up, away from the bottom edge
        hs=[{'at':round((c[0]-bot[0])*u[0]+(c[1]-bot[1])*u[1]),'off':round(((c[0]-bot[0])*nu[0]+(c[1]-bot[1])*nu[1])-d/2),'dia':round(2*c[2])} for c in C if (c[0]-xm)*side>0]
        sides.append(sorted(hs,key=lambda h:(h['at'],h['off'])))
    return{'pitch':pitch,'depth':d,'raf':sides[0],'check':sides[0]==sides[1]}
out={'haunch':{},'apex':{}}
for n in B:
    if n in('HB-300-15','HB2005 APEX','APB15300 - Apex C300 detail FDS'):continue
    try:
        if n.startswith('HB'):out['haunch'][n]=haunch(n)
        elif n.startswith('APB'):out['apex'][n]=apex(n)
    except Exception as e:print('ERR',n,repr(e))
json.dump(out,open('conn2.json','w'),indent=1)
f=lambda hs:' '.join(f"{h['at']}/{h['off']:+}/Ø{h['dia']}" for h in hs)
for n,h in sorted(out['haunch'].items()):print(f"{n:16} {h['pitch']:>2}° d{h['depth']} upper={h['upper']} top+{h['plateTopAboveRafterTop']:>6} | col {f(h['col'])} | raf {f(h['raf'])}")
for n,h in sorted(out['apex'].items()):print(f"{n:16} {h['pitch']:>2}° d{h['depth']} sym={h['check']} | {f(h['raf'])}")
