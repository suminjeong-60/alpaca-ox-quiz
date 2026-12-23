import sys; import os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))+'/..')
from glb import load; from rast import render, vnormals; import numpy as np; from PIL import Image
name,src,texp,out=sys.argv[1:5]
J,P,UV,I,img=load(src); P=P.astype(float); tex=np.array(Image.open(texp).convert('RGB')) if texp!='-' else np.array(img)
N=vnormals(P,I)
yaws=[0,np.pi/2,-np.pi/2,np.pi]
ims=[render(P,I,UV,tex,y,400,400,N=N,pitch=-0.1)[0] for y in yaws]
ref=np.array(Image.open(os.environ.get('REFS','refs')+f'/{name}.png').resize((800,800)))
refrow=np.concatenate([ref[:400,:400],ref[:400,400:],ref[400:,:400],ref[400:,400:]],1)
extra=[render(P,I,UV,tex,y,400,400,N=N,pitch=p)[0] for y,p in [(np.pi/4,-0.5),(-3*np.pi/4,-0.5),(0,-1.2),(np.pi*0.8,0.6)]]
Image.fromarray(np.concatenate([refrow,np.concatenate(ims,1),np.concatenate(extra,1)],0)).save(out)
