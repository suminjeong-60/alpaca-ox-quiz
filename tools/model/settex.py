import sys,json,struct,io; import os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from glb import load; import numpy as np
from PIL import Image
src,texp,out=sys.argv[1:4]
J,P,UV,I,img=load(src); used=np.unique(I); remap=np.full(len(P),-1); remap[used]=np.arange(len(used)); P=P[used]; UV=UV[used]; I=remap[I]; bio=io.BytesIO(); Image.open(texp).convert('RGB').save(bio,'PNG'); png=bio.getvalue()
def pad(x): return x+b'\0'*((4-len(x)%4)%4)
P=P.astype(np.float32); ind=I.astype(np.uint32).tobytes(); parts=[pad(ind),pad(P.tobytes()),pad(UV.astype(np.float32).tobytes()),pad(png)]; offs=np.cumsum([0]+[len(p) for p in parts])
J2=json.loads(json.dumps(J)); J2['bufferViews']=[{'buffer':0,'byteOffset':int(offs[i]),'byteLength':len(x)} for i,x in enumerate([ind,P.tobytes(),UV.astype(np.float32).tobytes(),png])]
J2['accessors']=[{'componentType':5125,'type':'SCALAR','bufferView':0,'count':int(I.size),'max':[int(I.max())],'min':[0]},{'componentType':5126,'type':'VEC3','bufferView':1,'count':len(P),'max':P.max(0).tolist(),'min':P.min(0).tolist()},{'componentType':5126,'type':'VEC2','bufferView':2,'count':len(P)}]
J2['images'][0]['bufferView']=3; BIN=b''.join(parts); J2['buffers']=[{'byteLength':len(BIN)}]
js=json.dumps(J2,separators=(',',':')).encode(); js+=b' '*((4-len(js)%4)%4)
open(out,'wb').write(b'glTF'+struct.pack('<II',2,12+8+len(js)+8+len(BIN))+struct.pack('<I',len(js))+b'JSON'+js+struct.pack('<I',len(BIN))+b'BIN\0'+BIN)
