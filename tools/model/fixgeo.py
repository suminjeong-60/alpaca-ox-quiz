# remove tiny floating pieces and smooth jagged spots (whisker shards, creases); writes glb with same UV/texture
import sys,json,struct; import os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from glb import load; from meshfix import comps; import numpy as np, scipy.sparse as sp
src,out=sys.argv[1],sys.argv[2]; thr=float(sys.argv[3]); rings=int(sys.argv[4]); iters=int(sys.argv[5]); glob=int(sys.argv[6]) if len(sys.argv)>6 else 0
J,P,UV,I,img=load(src); P=P.astype(float)
w,F,A,nc,lab=comps(P,I); n=w.max()+1; sz=np.bincount(lab)
keepv=sz[lab]>=100; keepf=keepv[F[:,0]]
Q=np.zeros((n,3)); Q[w]=P
A=(A>0).astype(float); deg=np.asarray(A.sum(1)).ravel(); deg[deg==0]=1
def lap(Q): return A@Q/deg[:,None]-Q
# edge length per vertex
E=np.r_[F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]; el=np.linalg.norm(Q[E[:,0]]-Q[E[:,1]],axis=1); ml=np.zeros(n); np.add.at(ml,E[:,0],el); np.add.at(ml,E[:,1],el); cnt=np.zeros(n); np.add.at(cnt,E[:,0],1); np.add.at(cnt,E[:,1],1); ml/=np.maximum(cnt,1)
# roughness: normal-direction laplacian vs neighbours' (curvature variation)
r=np.linalg.norm(lap(Q),axis=1)/np.maximum(ml,1e-9)
c=A@r/deg; rough=np.abs(r-c)
sel=rough>thr
for _ in range(rings): sel=sel|((A@sel.astype(float))>0)
import trimesh
tm=trimesh.Trimesh(Q,F,process=False); Nv=tm.vertex_normals
loc,ri,ti=tm.ray.intersects_location(Q-Nv*1e-4,-Nv,multiple_hits=False); d=np.full(n,np.inf); d[ri]=np.linalg.norm(loc-Q[ri],axis=1)
thin=(d<0.02)&keepv; print('thin',thin.sum(),'ys',np.percentile(Q[thin,1],[0,50,100]).round(3) if thin.any() else '')
for _ in range(3): thin=thin|((A@thin.astype(float))>0)
for it in range(40): Q=Q+0.6*thin[:,None]*lap(Q)
print('selected',sel.sum(),'of',n)
import os
for sph in filter(None,os.environ.get('SMOOTH_SPH','').split(';')):
    cx,cy,cz,rr,it=[float(v) for v in sph.split(',')]
    dd=np.linalg.norm(Q-np.array([cx,cy,cz]),axis=1); wgt=np.clip(1.5-dd/rr,0,1)
    for _ in range(int(it)): Q=Q+0.5*wgt[:,None]*lap(Q)
    print('sphere smooth',(wgt>0).sum())
m=sel.astype(float)
if glob: m=np.maximum(m,0.35)
for it in range(iters):
    for f in (0.5,-0.53): Q=Q+f*m[:,None]*lap(Q)
P2=Q[w].astype(np.float32); I2=I[keepf]
np.save(out+'.sel.npy',sel[w])
# write glb: same structure, new positions/indices
b=open(src,'rb').read(); jl=struct.unpack('<I',b[12:16])[0]; bo=20+jl; B=b[bo+8:]
iv=J['bufferViews'][J['images'][0]['bufferView']]; png=B[iv.get('byteOffset',0):iv.get('byteOffset',0)+iv['byteLength']]
def pad(x): return x+b'\0'*((4-len(x)%4)%4)
ind=I2.astype(np.uint32).tobytes(); pos=P2.tobytes(); uvb=UV.astype(np.float32).tobytes()
parts=[pad(ind),pad(pos),pad(uvb),pad(png)]; offs=np.cumsum([0]+[len(p) for p in parts])
J2=json.loads(json.dumps(J))
J2['bufferViews']=[{'buffer':0,'byteOffset':int(offs[i]),'byteLength':len(x)} for i,x in enumerate([ind,pos,uvb,png])]
J2['accessors']=[{'componentType':5125,'type':'SCALAR','bufferView':0,'count':int(I2.size),'max':[int(I2.max())],'min':[0]},
 {'componentType':5126,'type':'VEC3','bufferView':1,'count':len(P2),'max':P2.max(0).tolist(),'min':P2.min(0).tolist()},
 {'componentType':5126,'type':'VEC2','bufferView':2,'count':len(P2)}]
J2['images'][0]['bufferView']=3; BIN=b''.join(parts); J2['buffers']=[{'byteLength':len(BIN)}]
js=json.dumps(J2,separators=(',',':')).encode(); js+=b' '*((4-len(js)%4)%4)
open(out,'wb').write(b'glTF'+struct.pack('<II',2,12+8+len(js)+8+len(BIN))+struct.pack('<I',len(js))+b'JSON'+js+struct.pack('<I',len(BIN))+b'BIN\0'+BIN)
print('faces',len(I2))
