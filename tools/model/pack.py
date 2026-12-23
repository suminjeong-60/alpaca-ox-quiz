# hi + lo meshes, welded smooth normals, jpeg texture -> one game glb
import sys; import os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from glb import load; import numpy as np, json, struct, io
from PIL import Image
def normals(P,I):
    key=np.round(P/1e-5).astype(np.int64); _,w=np.unique(key,axis=0,return_inverse=True); w=w.ravel()
    fn=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]])
    acc=np.zeros((w.max()+1,3));
    for k in range(3): np.add.at(acc,w[I[:,k]],fn)
    n=acc[w]; return (n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-12)).astype(np.float32)
meshes=[]
for p in sys.argv[1:3]:
    J,P,UV,I,img=load(p); meshes.append((P.astype(np.float32),normals(P.astype(np.float64),I).astype(np.float32),UV.astype(np.float32),I.astype(np.uint32)))
bio=io.BytesIO(); img.save(bio,'JPEG',quality=90); jpg=bio.getvalue(); print('jpg',len(jpg))
parts=[];views=[];accs=[];prims=[]
def add(data):
    off=sum(len(x) for x in parts); parts.append(data+b'\0'*((4-len(data)%4)%4)); views.append({'buffer':0,'byteOffset':off,'byteLength':len(data)}); return len(views)-1
for P,N,UV,I in meshes:
    a=len(accs)
    accs+= [{'componentType':5125,'type':'SCALAR','bufferView':add(I.tobytes()),'count':int(I.size)},
            {'componentType':5126,'type':'VEC3','bufferView':add(P.tobytes()),'count':len(P),'max':P.max(0).tolist(),'min':P.min(0).tolist()},
            {'componentType':5126,'type':'VEC3','bufferView':add(N.tobytes()),'count':len(N)},
            {'componentType':5126,'type':'VEC2','bufferView':add(UV.tobytes()),'count':len(UV)}]
    prims.append({'primitives':[{'attributes':{'POSITION':a+1,'NORMAL':a+2,'TEXCOORD_0':a+3},'indices':a,'mode':4,'material':0}]})
iv=add(jpg); BIN=b''.join(parts)
J={'asset':{'version':'2.0','generator':'alpaca-ox pack (TRELLIS model, retextured)'},'scene':0,'scenes':[{'nodes':[0,1]}],
 'nodes':[{'name':'hi','mesh':0},{'name':'lo','mesh':1}],'meshes':[dict(name='hi',**prims[0]),dict(name='lo',**prims[1])],
 'accessors':accs,'bufferViews':views,'buffers':[{'byteLength':len(BIN)}],'images':[{'bufferView':iv,'mimeType':'image/jpeg'}],
 'textures':[{'source':0}],'materials':[{'pbrMetallicRoughness':{'baseColorTexture':{'index':0},'roughnessFactor':1.0}}]}
js=json.dumps(J,separators=(',',':')).encode(); js+=b' '*((4-len(js)%4)%4)
out=b'glTF'+struct.pack('<II',2,12+8+len(js)+8+len(BIN))+struct.pack('<I',len(js))+b'JSON'+js+struct.pack('<I',len(BIN))+b'BIN\0'+BIN
open(sys.argv[3],'wb').write(out); print('bytes',len(out), [m[3].shape[0] for m in meshes])
