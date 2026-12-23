import numpy as np, sys
from PIL import Image
from rast import render
from seg import masks
name=sys.argv[1]; outp=sys.argv[2]
d=np.load(f'out/{name}_final.npz'); tex=np.array(Image.open(f'out/{name}_tex.png')); V=d['raw']; f=d['f'].astype(np.int64); uv=d['uv']
bg=(236,230,228)
ims=[render(V,f,uv,tex,y,520,520,bg=bg,pitch=p)[0] for y,p in ((0.0,0.0),(0.6,-0.1),(np.pi/2,0.0),(2.3,-0.15),(np.pi,0.0),(0.4,0.5))]
a=np.concatenate(ims[:3],1); b=np.concatenate(ims[3:],1)
Image.fromarray(np.concatenate([a,b],0)).save(outp)
