import numpy as np, json, sys, copy
from scipy.optimize import minimize
from scipy import ndimage as nd
import sdf
from seg import masks
name=sys.argv[1]; it=int(sys.argv[2]) if len(sys.argv)>2 else 3000
spec=json.load(open(f'spec/{name}.json'))
im,m,bg,mr=masks(name)
P=[]
for a,b in mr:
    sub=m[:,a:b]; rows=np.where(sub.any(1))[0]; cols=np.where(sub.any(0))[0]
    P.append(dict(g=float(rows.max())-2,c=float(cols.min()+cols.max())/2+a,a=a,b=b))
st=7.0
lo=np.array(spec['lo'],float); hi=np.array(spec['hi'],float)
xs=np.arange(lo[0],hi[0],st); ys=np.arange(max(lo[1],0),hi[1],st); zs=np.arange(lo[2],hi[2],st)
G=np.stack(np.meshgrid(xs,ys,zs,indexing='ij'),-1)
def tgt(p,coords,flip=1):
    H,W=m.shape; out=np.zeros((len(coords),len(ys)))
    for i,c in enumerate(coords):
        col=int(round(p['c']+flip*c))
        for j,y in enumerate(ys):
            r=int(round(p['g']-y))
            if 0<=r<H and p['a']<=col<p['b']: out[i,j]=m[r,col]
    return out
mF=tgt(P[0],xs); mS=tgt(P[2],zs)
# params: flatten numbers of each primitive (skip x of centre for non-mirrored)
base=spec['prims']
def flat(prims):
    v=[]
    for Pr in prims:
        t=Pr['t']
        if t=='ell': v+= (Pr['c'] if Pr.get('mirror') else Pr['c'][1:])+Pr['r']
        elif t=='cap': v+=(Pr['a'] if Pr.get('mirror') else Pr['a'][1:])+(Pr['b'] if Pr.get('mirror') else Pr['b'][1:])+[Pr['ra'],Pr['rb']]
        elif t=='tube':
            for p in Pr['p']: v+=(p if Pr.get('mirror') else p[1:])
            v+=Pr['r']
    return np.array(v,float)
def unflat(v):
    prims=copy.deepcopy(base); i=0
    def take(n): nonlocal i; r=list(v[i:i+n]); i+=n; return r
    for Pr in prims:
        t=Pr['t']; mir=Pr.get('mirror')
        if t=='ell': Pr['c']=take(3) if mir else [Pr['c'][0]]+take(2); Pr['r']=[max(4,x) for x in take(3)]
        elif t=='cap': Pr['a']=take(3) if mir else [Pr['a'][0]]+take(2); Pr['b']=take(3) if mir else [Pr['b'][0]]+take(2); ra,rb=take(2); Pr['ra']=max(3,ra); Pr['rb']=max(3,rb)
        elif t=='tube':
            Pr['p']=[take(3) if mir else [p[0]]+take(2) for p in Pr['p']]; Pr['r']=[max(3,x) for x in take(len(Pr['r']))]
    return prims
x0=flat(base)
def field(prims):
    d=None
    for Pr in sdf.mirror(prims):
        di=sdf.prim_sdf(G,Pr); d=di if d is None else sdf.smin(d,di,Pr.get('k',spec.get('k',15)))
    return d
def loss(v):
    d=field(unflat(v)); o=1/(1+np.exp(np.clip(d/3.0,-30,30)))
    sF=o.max(2); sS=o.max(0).T
    return np.mean((sF-mF)**2)+np.mean((sS-mS)**2)+1e-7*np.sum((v-x0)**2)
print('start',loss(x0),'params',len(x0))
r=minimize(loss,x0,method='Powell',options={'maxfev':it,'xtol':0.5,'ftol':1e-5})
print('end',r.fun)
spec['prims']=json.loads(json.dumps(unflat(r.x),default=float))
for Pr in spec['prims']:
    for k in ('c','a','b','r'):
        if k in Pr and isinstance(Pr[k],list): Pr[k]=[round(float(x),1) for x in Pr[k]]
    if 'p' in Pr: Pr['p']=[[round(float(x),1) for x in p] for p in Pr['p']]
    for k in ('ra','rb'):
        if k in Pr: Pr[k]=round(float(Pr[k]),1)
json.dump(spec,open(f'spec/{name}.json','w'),indent=0)
