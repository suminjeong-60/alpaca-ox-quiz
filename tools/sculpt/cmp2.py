import numpy as np, sys
from PIL import Image
sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from rast import render
def views(npz,texp):
    d=np.load(npz); tex=np.array(Image.open(texp)); V=d['raw']; f=d['f'].astype(np.int64); uv=d['uv']
    return np.concatenate([render(V,f,uv,tex,y,420,460,bg=(236,230,228),pitch=p)[0] for y,p in ((0.0,0),(0.9,-0.1),(np.pi/2,0),(2.4,-0.15),(np.pi,0))],1)
n=sys.argv[1]
a=views(f'/tmp/{n}0_final.npz',f'/tmp/{n}0_tex.png'); b=views(f'out/{n}_final.npz',f'out/{n}_tex.png')
Image.fromarray(np.concatenate([a,b],0)).save(sys.argv[2])
