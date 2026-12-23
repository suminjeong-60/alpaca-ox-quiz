import numpy as np, json, sys
import sdf, eyes
for name in sys.argv[1:]:
    spec=json.load(open(f'spec/{name}.json'))
    if 'eyes' in spec:
        spec['eyes'].update({"cleanall":True,"erase":True,"clean":max(1.9,spec['eyes'].get('clean',2.0))}); json.dump(spec,open(f'spec/{name}.json','w'),indent=1); print(name,'kept',spec['eyes']); continue
    prims=sdf.mirror(spec['prims'])
    if any(p['t']=='part' for p in prims): sdf.prep_parts(prims,name)
    def field(p):
        d=None
        for P in prims:
            di=sdf.prim_sdf(p,P); d=di if d is None else sdf.smin(d,di,P.get('k',spec.get('k',15)))
        return d-spec.get('dilate',0)
    E=eyes.find_eyes(name); fe=sorted([e for e in E[0] if e['A']>300 and e['y']>100],key=lambda e:-e['A'])[:2]
    ex=(abs(fe[0]['x'])+abs(fe[1]['x']))/2; ey=(fe[0]['y']+fe[1]['y'])/2
    zs=np.arange(400,-400,-0.5); p=np.stack([np.full_like(zs,ex),np.full_like(zs,ey),zs],1); z=zs[np.argmax(field(p)<0)]
    spec=json.load(open(f'spec/{name}.json')); spec['eyes']={"pos":[[round(float(ex),1),round(float(ey),1),float(z)]],"mirror":True,"clean":1.9,"cleanall":True,"erase":True}
    json.dump(spec,open(f'spec/{name}.json','w'),indent=1); print(name,spec['eyes'])
