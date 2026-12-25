# Räumt die Küste in src/umriss.js auf: schmale Zipfel und Buchten weg, Inseln rund. Landesgrenzen bleiben, wie sie sind.
import re
from shapely.geometry import Polygon, MultiPolygon
from shapely.ops import unary_union
f='src/umriss.js'; s=open(f,encoding='utf8').read()
def lies(d):
    out=[]
    for x in re.findall(r'M[^z]*z',d):
        a,b=x[1:-1].split('l'); X,Y=map(int,a.split()); n=list(map(int,re.findall(r'-?\d+',b))); P=[(X,Y)]
        for u,v in zip(n[::2],n[1::2]): X+=u; Y+=v; P.append((X,Y))
        out.append(Polygon(P).buffer(0))
    return out
teile=lambda g:[g] if g.geom_type=='Polygon' else [p for p in getattr(g,'geoms',[]) if p.geom_type=='Polygon']
L={m[0]:lies(m[1]) for m in re.findall(r"(\w\w): \{[^}]*?d: '([^']+)'",s)}
haupt={l:max((t for p in v for t in teile(p)),key=lambda p:p.area) for l,v in L.items()}
inseln=[(l,t) for l,v in L.items() for p in v for t in teile(p) if t is not haupt[l] and t.area<9000 and l in ('sh','mv') and t.area>250]
U=unary_union([h.buffer(.6) for h in haupt.values()])
offen=U.buffer(-8).buffer(8).buffer(9).buffer(-9)            # Zipfel weg, Buchten zu
weg=[t for t in teile(U.difference(offen)) if t.area>4]; dazu=[t for t in teile(offen.difference(U)) if t.area>4]
for l in haupt:
    g=haupt[l]
    for t in weg: 
        if t.intersects(g): g=g.difference(t.buffer(.3))
    haupt[l]=max(teile(g),key=lambda p:p.area)
for t in dazu:
    l=max(haupt,key=lambda k:t.buffer(1).intersection(haupt[k]).area); haupt[l]=max(teile(haupt[l].union(t.buffer(.7))),key=lambda p:p.area)
rund=[]
for l,t in inseln:
    g=t.buffer(16).buffer(-20).buffer(7)
    for q in teile(g):
        q=q.difference(haupt[l].buffer(4))
        rund+= [(l,x) for x in teile(q) if x.area>700]
def pfad(p):
    P=[(round(x),round(y)) for x,y in p.simplify(.7).exterior.coords[:-1]]; o=[P[0]]
    for q in P[1:]:
        if q!=o[-1]: o.append(q)
    return f'M{o[0][0]} {o[0][1]}l'+' '.join(f'{b[0]-a[0]} {b[1]-a[1]}' for a,b in zip(o,o[1:])).replace(' -','-')+'z'
for l,h in haupt.items():
    s=re.sub(rf"({l}: \{{[^}}]*?d: ')[^']+'",lambda m:m.group(1)+pfad(h)+''.join(pfad(t) for k,t in rund if k==l)+"'",s)
open(f,'w',encoding='utf8').write(s); print(len(s),'Zipfel',len(weg),'Buchten',len(dazu),'Inseln',[(l,round(t.area)) for l,t in rund])
