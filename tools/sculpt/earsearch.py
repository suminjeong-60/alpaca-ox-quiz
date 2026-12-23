import numpy as np, sys, json, itertools, copy
import sdf
from seg import masks
from rast import raster
name=sys.argv[1]; base=json.load(open(f'spec/{name}.json')); base['carve']=False; base['blur']=0
im,m,bg,mr=masks(name); H,W=m.shape
Pn=[]
for k in (0,2):
    a,b=mr[k]; sub=m[:,a:b]; rows=np.where(sub.any(1))[0]; cols=np.where(sub.any(0))[0]; Pn.append((a,b,rows.max()-2,(cols.min()+cols.max())/2+a))
ymin=float(sys.argv[2])
def score(spec):
    v,f,D,bones,prims=sdf.build(spec,step=5.0,name_=name); s=[]
    for (a,b,g,c),k in zip(Pn,(0,2)):
        u=v[:,0] if k==0 else v[:,2]
        zb,tid,_,_=raster((c+u).astype(np.float64),(g-v[:,1]).astype(np.float64),np.zeros(len(v)),f.astype(np.int64),W,H)
        mod=(tid>=0)[:int(g-ymin),a:b]; mk=m[:int(g-ymin),a:b]
        s.append((mod&mk).sum()/max((mod|mk).sum(),1))
    return s
grid=json.loads(sys.argv[3])  # list of dicts to apply to the 'ear' prim
best=None
for upd in grid:
    sp=copy.deepcopy(base)
    for p in sp['prims']:
        if p.get('name')=='ear': p.update(upd)
    s=score(sp); print(upd, [round(x,3) for x in s], flush=True)
    if best is None or sum(s)>best[0]: best=(sum(s),upd)
print('BEST',best)
