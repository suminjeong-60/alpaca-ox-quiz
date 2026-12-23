# grey mask on the texture atlas: 1 = takes the player's colour, 0 = keeps its own colour (eyes)
import sys,io,json,struct,re; import os; RIG_DIR=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,RIG_DIR); sys.path.insert(0,RIG_DIR+'/..'); GAME=os.path.abspath(RIG_DIR+'/../../..'); import numpy as np
from PIL import Image; from scipy import ndimage as nd
from rast import raster
from gridviews import H
sp,src,out=sys.argv[1:4]; T=512
EY=json.loads(re.search(r'const EYES = (\{.*?\});',open(RIG_DIR+'/eyes.js').read()).group(1))[sp]
b=open(src,'rb').read(); jl=struct.unpack('<I',b[12:16])[0]; J=json.loads(b[20:20+jl]); B=b[20+jl+8:]
def vb(i): v=J['bufferViews'][i]; return B[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]
def acc(i):
    a=J['accessors'][i]; n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]; dt={5125:np.uint32,5126:np.float32,5121:np.uint8}[a['componentType']]
    return np.frombuffer(vb(a['bufferView']),dtype=dt,count=a['count']*n).reshape(-1,n)
mask=np.ones((T,T),np.float32); cov=np.zeros((T,T),bool)
pr0=J['meshes'][0]['primitives'][0]; P0=acc(pr0['attributes']['POSITION']).astype(float); mn,mx=P0.min(0),P0.max(0); k=H[sp]/(mx[1]-mn[1]); off=np.array([(mn[0]+mx[0])/2,mn[1],(mn[2]+mx[2])/2])
for m in J['meshes']:
    pr=m['primitives'][0]; P=(acc(pr['attributes']['POSITION']).astype(float)-off)*k; UV=acc(pr['attributes']['TEXCOORD_0']); I=acc(pr['indices']).reshape(-1,3).astype(np.int64)
    _,tid,b0,b1=raster(UV[:,0].astype(np.float64)*T,UV[:,1].astype(np.float64)*T,np.zeros(len(P)),I,T,T)
    c=tid>=0; t=tid[c]; w0=b0[c]; w1=b1[c]; w2=1-w0-w1
    pos=P[I[t,0]]*w0[:,None]+P[I[t,1]]*w1[:,None]+P[I[t,2]]*w2[:,None]
    mm=np.ones(len(pos))
    for x,y,z,rx,ry,dp,nx,ny,nz in EY['e']:
        d=np.sqrt(((pos[:,0]-x)/rx)**2+((pos[:,1]-y)/ry)**2)
        front=pos[:,2]>z-dp-0.04  # only the eye surface, not the back of the head
        e=np.clip((d-0.74)/0.12,0,1); mm=np.minimum(mm,np.where(front,e,1))
    sub=mask[c]; mask[c]=np.minimum(sub,mm) if m is not J['meshes'][0] else mm; cov|=c
idx=nd.distance_transform_edt(~cov,return_distances=False,return_indices=True); mask=mask[idx[0],idx[1]]
Image.fromarray((mask*255).astype(np.uint8),'L').save(out); print(sp,'eye texels',(mask<0.5).sum())
