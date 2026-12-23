# game-size look: each model ~150 px tall, lit, seen from behind-above (game camera) and from the front three-quarter
import numpy as np, sys, os
os.environ['FLAT']='0'
from PIL import Image
from rast import render
names=sys.argv[1].split(','); out=sys.argv[2]
rows=[]
for n in names:
    d=np.load(f'out/{n}_final.npz'); tex=np.array(Image.open(f'out/{n}_tex.png')); V=d['raw']; f=d['f'].astype(np.int64); uv=d['uv']
    h=V[:,1].max()-V[:,1].min(); sc=150/h
    ims=[render(V,f,uv,tex,y,200,190,scale=sc,center=((V[:,0].min()+V[:,0].max())/2*0,(V[:,1].max()+V[:,1].min())/2),bg=(205,220,235),pitch=p)[0] for y,p in ((np.pi,-0.45),(np.pi+0.7,-0.45),(0.6,-0.3),(0,-0.25))]
    rows.append(np.concatenate(ims,1))
Image.fromarray(np.concatenate(rows,0)).save(out)
