import sys,json; import os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))+'/..')
from glb import load; from rast import render, vnormals; import numpy as np; from PIL import Image
name,src,texp,out=sys.argv[1:5]
J,P,UV,I,img=load(src); P=P.astype(float); tex=np.array(Image.open(texp).convert('RGB')); N=vnormals(P,I)
a=json.load(open(name+'_align.json'))['front']
r,_=render(P,I,UV,tex,0,627,627,N=N,pitch=a['pitch'],scale=a['s'],center=np.array([a['cx'],a['cy']]))
ref=np.array(Image.open(os.environ.get('REFS','refs')+f'/{name}.png'))[:627,:627]
y0,y1,x0,x1=[int(v) for v in sys.argv[5:9]] if len(sys.argv)>8 else (60,420,100,530)
Image.fromarray(np.concatenate([ref[y0:y1,x0:x1],r[y0:y1,x0:x1]],1)).save(out)
