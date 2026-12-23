# 새 캐릭터 눈 자리(게임 단위): 깜박임 눈꺼풀·눈알 모델용
import numpy as np, sys, json
import sdf, eyes
from seg import masks
out={}
for name in sys.argv[1:]:
    spec=json.load(open(f'spec/{name}.json')); prims=sdf.mirror(spec['prims'])
    if any(p['t']=='part' for p in prims): sdf.prep_parts(prims,name)
    def field(p):
        d=None
        for P in prims:
            di=sdf.prim_sdf(p,P); d=di if d is None else sdf.smin(d,di,P.get('k',spec.get('k',15)))
        return d-spec.get('dilate',0)
    E=eyes.find_eyes(name); fe=sorted([e for e in E[0] if e['A']>300 and e['y']>100],key=lambda e:-e['A'])[:2]
    if len(fe)<2: print(name,'eyes?',E[0]); continue
    ex=(abs(fe[0]['x'])+abs(fe[1]['x']))/2; ey=(fe[0]['y']+fe[1]['y'])/2; A=(fe[0]['A']+fe[1]['A'])/2; hh=(fe[0]['h']+fe[1]['h'])/2; ww=(fe[0]['w']+fe[1]['w'])/2
    if 'eyes' in spec: ex,ey=abs(spec['eyes']['pos'][0][0]),spec['eyes']['pos'][0][1]
    zs=np.arange(400,-400,-0.5); p=np.stack([np.full_like(zs,ex),np.full_like(zs,ey),zs],1); d=field(p); z=zs[np.argmax(d<0)]
    q=np.array([[ex,ey,z]]); e_=1.0; g=np.array([(field(q+np.eye(3)[i]*e_)-field(q-np.eye(3)[i]*e_))[0] for i in range(3)]); n=g/np.linalg.norm(g)
    im,m,bg,mr=masks(name); a,b=mr[0]; sub=m[:,a:b]; rows=np.where(sub.any(1))[0]; cols=np.where(sub.any(0))[0]; G=rows.max()-2; C=(cols.min()+cols.max())/2+a
    yy,xx=np.mgrid[0:im.shape[0],0:im.shape[1]]; rr=np.hypot(xx-(C+ex),yy-(G-ey)); R=np.sqrt(A/np.pi)
    ring=(rr>R*1.6)&(rr<R*2.4)&m; c=np.median(im[ring].reshape(-1,3),0)
    raw=np.load(f'out/{name}_raw.npz')['v']; mn=raw.min(0); mx=raw.max(0); s=spec['h']/(mx[1]-mn[1]); cx=(mn[0]+mx[0])/2; cz=(mn[2]+mx[2])/2
    P=[(ex-cx)*s,(ey-mn[1])*s,(z-cz)*s]; rx=ww/2*s; ry=hh/2*s
    out[name]={'c':'#%02x%02x%02x'%tuple(int(v) for v in c),'e':[[round(P[0],3),round(P[1],3),round(P[2],3),round(rx,3),round(ry,3),round(0.25*min(rx,ry),3),round(n[0],3),round(n[1],3),round(n[2],3)],[round(-P[0]+2*(-cx*s)*0,3),round(P[1],3),round(P[2],3),round(rx,3),round(ry,3),round(0.25*min(rx,ry),3),round(-n[0],3),round(n[1],3),round(n[2],3)]]}
    print(name,out[name], 'cx',cx)
json.dump(out,open('/tmp/eyedata.json','w'))
