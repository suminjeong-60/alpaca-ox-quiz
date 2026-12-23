# add small round curl bumps to a fur mesh (keeps UV and texture), skipping the face and the soles
import sys,json,struct; import os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from glb import load; from meshfix import comps; from rast import vnormals; import numpy as np
from scipy.spatial import cKDTree
src,out,amp,rad,spacing=sys.argv[1],sys.argv[2],float(sys.argv[3]),float(sys.argv[4]),float(sys.argv[5])
J,P,UV,I,img=load(src); P=P.astype(float); N=vnormals(P,I)
w,F,A,nc,lab=comps(P,I); n=w.max()+1; Q=np.zeros((n,3)); Q[w]=P; NQ=np.zeros((n,3)); NQ[w]=N
rng=np.random.default_rng(7)
# dart throwing on vertices for evenly spaced curl centres
order=rng.permutation(n); kd=cKDTree(Q); taken=np.zeros(n,bool); centers=[]
for v in order:
    if taken[v]: continue
    centers.append(v); taken[kd.query_ball_point(Q[v],spacing)]=True
C=Q[centers]; print('curls',len(C))
kc=cKDTree(C); d,ii=kc.query(Q,k=6)
h=np.exp(-(d/rad)**2).max(1)   # round dome per curl
h=h-h.mean()
x,y,z=Q[:,0],Q[:,1],Q[:,2]
face=np.clip(1-np.maximum(np.abs(x)/0.2, np.maximum(np.abs(y-0.1)/0.17, (0.42-z)/0.15)),0,1)
face=np.clip(face*3,0,1)
sole=np.clip((y+0.47)/0.03,0,1)
mask=(1-face)*sole
Q2=Q+NQ*(amp*h*mask)[:,None]
P2=Q2[w].astype(np.float32)
b=open(src,'rb').read(); jl=struct.unpack('<I',b[12:16])[0]; bo=20+jl
pv=J['bufferViews'][J['accessors'][J['meshes'][0]['primitives'][0]['attributes']['POSITION']]['bufferView']]
B=bytearray(b); off=bo+8+pv.get('byteOffset',0); B[off:off+P2.nbytes]=P2.tobytes()
# update bounds
jj=json.loads(b[20:20+jl]); open(out,'wb').write(bytes(B)); print('ok')
