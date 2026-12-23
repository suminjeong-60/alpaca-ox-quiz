import numpy as np, sys, json
import sdf, eyes
name=sys.argv[1]; spec=json.load(open(f'spec/{name}.json'))
prims=sdf.mirror(spec['prims'])
if any(p['t']=='part' for p in prims): sdf.prep_parts(prims,name)
def field(p):
    d=None
    for P in prims:
        di=sdf.prim_sdf(p,P); d=di if d is None else sdf.smin(d,di,P.get('k',spec.get('k',15)))
    return d-spec.get('dilate',0)
E=eyes.find_eyes(name)
fe=[e for e in E[0] if e['A']>300 and e['y']>100][:2]; se=[e for e in E[2] if e['A']>300 and e['y']>100][:1]
for e in fe:
    zs=np.arange(400,-400,-1.0); p=np.stack([np.full_like(zs,e['x']),np.full_like(zs,e['y']),zs],1); d=field(p); i=np.argmax(d<0)
    print('front eye',round(e['x']),round(e['y']),'surface z',zs[i],'side eye z',[round(s['x']) for s in se])
