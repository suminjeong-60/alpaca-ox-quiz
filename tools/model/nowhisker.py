# Remove the cat's whisker spikes only: drop tiny floating bits, flatten thin fins near the muzzle/cheeks. Everything else untouched.
import sys,json,struct; import os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from glb import load; from meshfix import comps; import numpy as np, trimesh
src,out=sys.argv[1],sys.argv[2]
J,P,UV,I,img=load(src); P=P.astype(float)
w,F,A,nc,lab=comps(P,I); n=w.max()+1; sz=np.bincount(lab)
keepv=sz[lab]>=100; keepf=keepv[F[:,0]]
Q=np.zeros((n,3)); Q[w]=P; A=(A>0).astype(float); deg=np.asarray(A.sum(1)).ravel(); deg[deg==0]=1
lap=lambda Q: A@Q/deg[:,None]-Q
tm=trimesh.Trimesh(Q,F,process=False); Nv=tm.vertex_normals
loc,ri,ti=tm.ray.intersects_location(Q-Nv*1e-4,-Nv,multiple_hits=False); d=np.full(n,np.inf); d[ri]=np.linalg.norm(loc-Q[ri],axis=1)
face=(Q[:,1]>-0.2)&(Q[:,1]<0.2)&(Q[:,2]>0.0)          # muzzle and cheeks only (ears are higher)
thin=(d<0.03)&keepv&face; print('thin',thin.sum())
for _ in range(4): thin=thin|((A@thin.astype(float))>0)
thin&=face
for it in range(60): Q=Q+0.6*thin[:,None]*lap(Q)
# a few gentle passes on the ring around them so no crease is left
ring=thin.copy()
for _ in range(2): ring=ring|((A@ring.astype(float))>0)
for it in range(10):
    for f in (0.5,-0.53): Q=Q+f*(ring&face)[:,None]*lap(Q)
P2=Q[w].astype(np.float32); I2=I[keepf]
used=np.unique(I2); remap=np.full(len(P2),-1); remap[used]=np.arange(len(used)); P2=P2[used]; UV2=UV[used]; I2=remap[I2]
import io; from PIL import Image
bio=io.BytesIO(); img.save(bio,'PNG'); png=bio.getvalue()
def pad(x): return x+b'\0'*((4-len(x)%4)%4)
ind=I2.astype(np.uint32).tobytes(); parts=[pad(ind),pad(P2.tobytes()),pad(UV2.astype(np.float32).tobytes()),pad(png)]; offs=np.cumsum([0]+[len(p) for p in parts])
J2=json.loads(json.dumps(J)); J2['bufferViews']=[{'buffer':0,'byteOffset':int(offs[i]),'byteLength':len(x)} for i,x in enumerate([ind,P2.tobytes(),UV2.astype(np.float32).tobytes(),png])]
J2['accessors']=[{'componentType':5125,'type':'SCALAR','bufferView':0,'count':int(I2.size),'max':[int(I2.max())],'min':[0]},{'componentType':5126,'type':'VEC3','bufferView':1,'count':len(P2),'max':P2.max(0).tolist(),'min':P2.min(0).tolist()},{'componentType':5126,'type':'VEC2','bufferView':2,'count':len(P2)}]
J2['images'][0]['bufferView']=3; BIN=b''.join(parts); J2['buffers']=[{'byteLength':len(BIN)}]
js=json.dumps(J2,separators=(',',':')).encode(); js+=b' '*((4-len(js)%4)%4)
open(out,'wb').write(b'glTF'+struct.pack('<II',2,12+8+len(js)+8+len(BIN))+struct.pack('<I',len(js))+b'JSON'+js+struct.pack('<I',len(BIN))+b'BIN\0'+BIN)
print('removed tiny pieces faces',(~keepf).sum())
