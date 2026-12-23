# add JOINTS_0 / WEIGHTS_0 to both meshes of a *-game.glb, and the bone pivots in asset.extras.rig
import sys,io,json,struct; import os; RIG_DIR=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,RIG_DIR); sys.path.insert(0,RIG_DIR+'/..'); GAME=os.path.abspath(RIG_DIR+'/../../..'); import numpy as np
from PIL import Image
from skin import weights,pivots,BONES; from gridviews import H
sp,src,out=sys.argv[1:4]
b=open(src,'rb').read(); jl=struct.unpack('<I',b[12:16])[0]; J=json.loads(b[20:20+jl]); B=b[20+jl+8:]
def view_bytes(i): v=J['bufferViews'][i]; return B[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]
def acc(i):
    a=J['accessors'][i]; n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]; dt={5125:np.uint32,5126:np.float32,5121:np.uint8}[a['componentType']]
    return np.frombuffer(view_bytes(a['bufferView']),dtype=dt,count=a['count']*n).reshape(-1,n)
tex=np.array(Image.open(io.BytesIO(view_bytes(J['images'][0]['bufferView']))).convert('RGB')); th,tw=tex.shape[:2]
P0=acc(J['meshes'][0]['primitives'][0]['attributes']['POSITION']).astype(float); mn,mx=P0.min(0),P0.max(0); k=H[sp]/(mx[1]-mn[1]); off=np.array([(mn[0]+mx[0])/2,mn[1],(mn[2]+mx[2])/2])
parts=[]; views=[]
for i,v in enumerate(J['bufferViews']): parts.append(view_bytes(i))
def add(data):
    parts.append(data); return len(parts)-1
for m in J['meshes']:
    pr=m['primitives'][0]; P=(acc(pr['attributes']['POSITION']).astype(float)-off)*k; UV=acc(pr['attributes']['TEXCOORD_0'])
    col=tex[np.clip((UV[:,1]*th).astype(int),0,th-1),np.clip((UV[:,0]*tw).astype(int),0,tw-1)]
    jt,wt=weights(sp,P,col)
    J['accessors'].append({'componentType':5121,'type':'VEC4','bufferView':add(jt.tobytes()),'count':len(P)}); pr['attributes']['JOINTS_0']=len(J['accessors'])-1
    w8=np.round(wt*255).astype(int); w8[:,0]+=255-w8.sum(1); w8=np.clip(w8,0,255).astype(np.uint8)
    J['accessors'].append({'componentType':5121,'normalized':True,'type':'VEC4','bufferView':add(w8.tobytes()),'count':len(P)}); pr['attributes']['WEIGHTS_0']=len(J['accessors'])-1
off2=0; bvs=[]; BIN=b''
for p in parts:
    pad=p+b'\0'*((4-len(p)%4)%4); bvs.append({'buffer':0,'byteOffset':len(BIN),'byteLength':len(p)}); BIN+=pad
J['bufferViews']=bvs; J['buffers']=[{'byteLength':len(BIN)}]
J['asset']['extras']={'rig':{'bones':BONES,'pivots':pivots(sp),'h':H[sp]}}
js=json.dumps(J,separators=(',',':')).encode(); js+=b' '*((4-len(js)%4)%4)
open(out,'wb').write(b'glTF'+struct.pack('<II',2,12+8+len(js)+8+len(BIN))+struct.pack('<I',len(js))+b'JSON'+js+struct.pack('<I',len(BIN))+b'BIN\0'+BIN)
print(sp,'bytes',len(b),'->',12+8+len(js)+8+len(BIN))
