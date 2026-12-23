import sys; import os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from glb import load; import numpy as np, fast_simplification as fs, json, struct
J,P,UV,I,img=load(sys.argv[1]); tgt=int(sys.argv[3])
pts,tris,col=fs.simplify(P.astype(np.float64),I.astype(np.int32),target_count=tgt,return_collapses=True,preserve_border=True,agg=5)
surv=np.setdiff1d(np.arange(len(P)),col[:,1]) if len(col) else np.arange(len(P))
print('faces',len(tris),'pts',len(pts),'surv',len(surv))
if len(surv)!=len(pts):
    from scipy.spatial import cKDTree
    _,surv=cKDTree(P).query(pts); print('surv by nearest')
if len(surv)==len(pts): err=np.abs(P[surv]-pts).max(axis=1); print('max moved',err.max(),'median',np.median(err))
uv=UV[surv].copy()
# charts = connected components of original indexed mesh
par=np.arange(len(P))
def f(x):
    while par[x]!=x: par[x]=par[par[x]]; x=par[x]
    return x
for a,b_,c in I:
    for u,v in ((a,b_),(a,c)):
        ru,rv=f(u),f(v)
        if ru!=rv: par[ru]=rv
chart=np.array([f(i) for i in range(len(P))]); tchart=chart[I[:,0]]
A=P[I[:,0]].astype(float);Bv=P[I[:,1]].astype(float);C=P[I[:,2]].astype(float);cen=(A+Bv+C)/3
def closest(p,a,b,c):
    ab=b-a;ac=c-a;ap=p-a
    d1=(ab*ap).sum(1);d2=(ac*ap).sum(1);d00=(ab*ab).sum(1);d01=(ab*ac).sum(1);d11=(ac*ac).sum(1)
    den=d00*d11-d01*d01+1e-12; v=(d11*d1-d01*d2)/den; w=(d00*d2-d01*d1)/den
    v=np.clip(v,0,1); w=np.clip(w,0,1); s=v+w; m=s>1; v[m]/=s[m]; w[m]/=s[m]
    q=a+ab*v[:,None]+ac*w[:,None]; return q,1-v-w,v,w
moved=np.abs(P[surv]-pts).max(1)>1e-6
for k in np.where(moved)[0]:
    c=chart[surv[k]]; ti=np.where(tchart==c)[0]
    dd=((cen[ti]-pts[k])**2).sum(1); ti=ti[np.argsort(dd)[:24]]
    q,u0,u1,u2=closest(np.repeat(pts[k][None],len(ti),0),A[ti],Bv[ti],C[ti]); j=np.argmin(((q-pts[k])**2).sum(1)); t=I[ti[j]]
    uv[k]=u0[j]*UV[t[0]]+u1[j]*UV[t[1]]+u2[j]*UV[t[2]]
print('charts',len(np.unique(chart)),'moved',moved.sum())
# write glb reusing image bytes
b=open(sys.argv[1],'rb').read(); jl=struct.unpack('<I',b[12:16])[0]; bo=20+jl; B=b[bo+8:]
iv=J['bufferViews'][J['images'][0]['bufferView']]; png=B[iv.get('byteOffset',0):iv.get('byteOffset',0)+iv['byteLength']]
ind=tris.astype(np.uint32).tobytes(); pos=pts.astype(np.float32).tobytes(); uvb=uv.astype(np.float32).tobytes()
def pad(x): return x+b'\0'*((4-len(x)%4)%4)
parts=[pad(ind),pad(pos),pad(uvb),pad(png)]; offs=np.cumsum([0]+[len(p) for p in parts])
J2=json.loads(json.dumps(J)); p32=pts.astype(np.float32)
J2['bufferViews']=[{'buffer':0,'byteOffset':int(offs[i]),'byteLength':len(x)} for i,x in enumerate([ind,pos,uvb,png])]
J2['accessors']=[{'componentType':5125,'type':'SCALAR','bufferView':0,'count':int(tris.size),'max':[int(tris.max())],'min':[0]},
 {'componentType':5126,'type':'VEC3','bufferView':1,'count':len(pts),'max':p32.max(0).tolist(),'min':p32.min(0).tolist()},
 {'componentType':5126,'type':'VEC2','bufferView':2,'count':len(pts)}]
J2['images'][0]['bufferView']=3; BIN=b''.join(parts); J2['buffers']=[{'byteLength':len(BIN)}]
js=json.dumps(J2,separators=(',',':')).encode(); js+=b' '*((4-len(js)%4)%4)
out=b'glTF'+struct.pack('<II',2,12+8+len(js)+8+len(BIN))+struct.pack('<I',len(js))+b'JSON'+js+struct.pack('<I',len(BIN))+b'BIN\0'+BIN
open(sys.argv[2],'wb').write(out); print('bytes',len(out))
