import numpy as np, sys, json
from PIL import Image
import sdf
from seg import masks
from rast import raster
name=sys.argv[1]; idx=[int(x) for x in sys.argv[2].split(',')]; col=sys.argv[3]
spec=json.load(open(f'spec/{name}.json')); spec2=dict(spec); spec2['prims']=[spec['prims'][i] for i in idx]; spec2['carve']=False
v,f,D,b,pr=sdf.build(spec2,step=2.0)
im,m,bg,mr=masks(name); H,W=m.shape
r,g,bb=im[...,0],im[...,1],im[...,2]
if col=='orange': pm=(r>190)&(g>110)&(g<215)&(bb<120)&(r-bb>100)
elif col=='dark': pm=(im.mean(2)<70)
else: pm=m
outs=[]
for k in (0,2):
    a,b2=mr[k]; sub=m[:,a:b2]; rows=np.where(sub.any(1))[0]; cols=np.where(sub.any(0))[0]; g0=rows.max()-2; c=(cols.min()+cols.max())/2+a
    u=v[:,0] if k==0 else v[:,2]; sx=c+u; sy=g0-v[:,1]
    zb,tid,_,_=raster(sx.astype(np.float64),sy.astype(np.float64),np.zeros(len(v)),f.astype(np.int64),W,H)
    model=tid>=0; pk=np.zeros_like(pm); pk[:,a:b2]=pm[:,a:b2]
    o=(im*0.4+150).astype(np.uint8); o[model]=(170,170,170); o[pk&~model]=(120,170,255); o[model&~pk]=(255,150,150)
    ys,xs=np.where(model|pk); outs.append(o[max(ys.min()-30,0):ys.max()+30,max(xs.min()-30,0):xs.max()+30])
h=max(x.shape[0] for x in outs); outs=[np.pad(x,((0,h-x.shape[0]),(0,10),(0,0)),constant_values=255) for x in outs]
Image.fromarray(np.concatenate(outs,1)).resize((np.concatenate(outs,1).shape[1]*2,h*2)).save(f'out/{name}_part.png')
