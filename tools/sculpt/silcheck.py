import numpy as np, sys, json
from PIL import Image
from scipy import ndimage as nd
import sdf
from seg import masks
name=sys.argv[1]; spec=json.load(open(f'spec/{name}.json')); spec['carve']=False
v,f,D,bones,prims=sdf.build(spec,step=4.0,name_=name)
from rast import raster
im,m,bg,mr=masks(name); H,W=m.shape
outs=[]
for k in (0,2):
    a,b=mr[k]; sub=m[:,a:b]; rows=np.where(sub.any(1))[0]; cols=np.where(sub.any(0))[0]; g=rows.max()-2; c=(cols.min()+cols.max())/2+a
    u=v[:,0] if k==0 else v[:,2]
    sx=c+u; sy=g-v[:,1]
    zb,tid,_,_=raster(sx.astype(np.float64),sy.astype(np.float64),np.zeros(len(v)),f.astype(np.int64),W,H)
    model=tid>=0; mk=np.zeros_like(m); mk[:,a:b]=m[:,a:b]
    o=np.full((H,W,3),255,np.uint8); o[model]=(170,170,170); o[mk&~model]=(120,170,255); o[model&~mk]=(255,150,150)
    edge=mk^nd.binary_erosion(mk,iterations=2); o[edge]=(0,0,0)
    # grid every 50
    x0=a-40; x1=b+40
    crop=o[max(rows.min()-30,0):g+20,x0:x1].copy()
    for t in range(-400,401,50):
        xx=int(c+t-x0)
        if 0<=xx<crop.shape[1]: crop[:,xx]=(0,200,0) if t==0 else (210,230,210)
    for t in range(0,800,50):
        yy=int(g-t-max(rows.min()-30,0))
        if 0<=yy<crop.shape[0]: crop[yy,:]=(210,230,210)
    outs.append(crop)
h=max(o.shape[0] for o in outs); outs=[np.pad(o,((0,h-o.shape[0]),(0,10),(0,0)),constant_values=255) for o in outs]
Image.fromarray(np.concatenate(outs,1)).save(f'out/{name}_sil.png')
