# Weiche, vereinfachte Umrisse: gemeinsame Grenzen werden nur einmal berechnet, damit Nachbarn exakt aneinanderpassen
import re,json,math,subprocess,sys
J=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import {LAENDER,LAND_KEYS as K} from './src/karte.js';console.log(JSON.stringify(Object.fromEntries(K.map(l=>[l,LAENDER[l].d]))))"]))
def ringe(d):
    R=[];cur=None
    for c,a in re.findall(r'([MmLlHhVvZz])([^MmLlHhVvZz]*)',d):
        n=[float(x) for x in re.findall(r'-?\d*\.?\d+',a)]
        if c in 'Zz': continue
        if c=='M': cur=[(n[0],n[1])];R.append(cur);n=n[2:];c='L'
        if c=='m':
            q=R[-1][0] if R else (0,0); cur=[(cur[-1][0]+n[0],cur[-1][1]+n[1])] if cur else [(n[0],n[1])]; R.append(cur); n=n[2:]; c='l'
        for i in range(0,len(n)-1,2):
            x,y=cur[-1]; cur.append((x+n[i],y+n[i+1]) if c=='l' else (n[i],n[i+1]))
    for r in R:
        if len(r)>1 and r[0]==r[-1]: r.pop()
    return R
P={l:ringe(d) for l,d in J.items()}
fl=lambda r:abs(sum(r[i-1][0]*r[i][1]-r[i][0]*r[i-1][1] for i in range(len(r))))/2
wo={}
for l,R in P.items():
    for r in R:
        for v in r: wo.setdefault(v,set()).add(l)
print('Punkte',len(wo),'geteilt',sum(len(s)>1 for s in wo.values()),'Dreier',sum(len(s)>2 for s in wo.values()),file=sys.stderr)
kante={}
for l,R in P.items():
    for r in R:
        for i in range(len(r)): kante.setdefault(frozenset((r[i-1],r[i])),set()).add(l)
def dp(p,t):
    if len(p)<3: return p
    a,b=p[0],p[-1]; dx,dy=b[0]-a[0],b[1]-a[1]; L=math.hypot(dx,dy); m,k=0,0
    for i in range(1,len(p)-1):
        d=abs(dy*(p[i][0]-a[0])-dx*(p[i][1]-a[1]))/L if L else math.hypot(p[i][0]-a[0],p[i][1]-a[1])
        if d>m: m,k=d,i
    return dp(p[:k+1],t)[:-1]+dp(p[k:],t) if m>t else [a,b]
def weich(p,n=2):
    for _ in range(n):
        q=[p[0]]
        for a,b in zip(p,p[1:]): q+= [(a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25),(a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75)]
        p=q+[p[-1]]
    return p
cache={}
def bogen(p,t):
    k=(p[0],p[-1],len(p),round(sum(x+y for x,y in p),1)); rk=(p[-1],p[0],len(p),k[3])
    if k in cache: return cache[k]
    if rk in cache: return cache[rk][::-1]
    cache[k]=weich(dp(p,t)); return cache[k]
def form(T,klein):
    cache.clear(); out={}
    for l,R in P.items():
        teile=[]; R=sorted(R,key=fl,reverse=True)
        for j,r in enumerate(R):
            if fl(r)<klein and j>0: continue
            t=T if fl(r)>9000 else T*.45
            n=len(r); K=[kante[frozenset((r[i-1],r[i]))] for i in range(n)]
            ecken=[i for i in range(n) if K[i]!=K[(i+1)%n] or len(wo[r[i]])>2]
            if not ecken:
                h=n//2; q=weich(dp(r[:h+1],t)+dp(r[h:]+[r[0]],t)[1:]); a=q[0]; pts=q[:-1]
            else:
                pts=[]
                for a,b in zip(ecken,ecken[1:]+[ecken[0]+n]): pts+=bogen([r[i%n] for i in range(a,b+1)],t)[:-1]
            teile.append(pts)
        d=''
        for p in teile:
            x,y=round(p[0][0]),round(p[0][1]); d+=f'M{x} {y}l'; z=[]
            for a,b in p[1:]:
                u,v=round(a)-x,round(b)-y
                if u or v: z.append(f'{u} {v}'); x+=u;y+=v
            d+=' '.join(z).replace(' -','-')+'z'
        out[l]=d
    return out
if __name__=='__main__':
    T=float(sys.argv[1]); o=form(T,float(sys.argv[2])); json.dump(o,open(sys.argv[3],'w')); print({l:len(d) for l,d in o.items()},sum(len(d) for d in o.values()),file=sys.stderr)
