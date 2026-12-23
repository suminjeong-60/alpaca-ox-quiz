import numpy as np, sys
from PIL import Image
from rast import render
name=sys.argv[1]; d=np.load(f'out/{name}_final.npz'); tex=np.array(Image.open(f'out/{name}_tex.png'))
v=d['v']; f=d['f'].astype(np.int64); uv=d['uv']
ims=[render(v,f,uv,tex,y,360,360,bg=(236,232,228),pitch=p)[0] for y,p in ((0,0),(-np.pi/2,0),(np.pi/2,0),(np.pi,0),(0.7,-0.25))]
Image.fromarray(np.concatenate(ims,1)).save(sys.argv[2] if len(sys.argv)>2 else f'out/{name}_show.png')
