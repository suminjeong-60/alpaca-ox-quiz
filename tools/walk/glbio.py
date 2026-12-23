import json,struct,numpy as np
CT={5121:np.uint8,5123:np.uint16,5125:np.uint32,5126:np.float32}; NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
class Glb:
    def __init__(s,f):
        b=open(f,'rb').read(); jl=struct.unpack('<I',b[12:16])[0]; s.J=json.loads(b[20:20+jl]); bo=28+jl; s.b=b
        s.views=[b[bo+v.get('byteOffset',0):bo+v.get('byteOffset',0)+v['byteLength']] for v in s.J['bufferViews']]
    def acc(s,i):
        a=s.J['accessors'][i]; t=CT[a['componentType']]; n=NC[a['type']]
        return np.frombuffer(s.views[a['bufferView']],t,a['count']*n,a.get('byteOffset',0)).reshape(-1,n).copy()
    def attr(s,m,k): 
        p=s.J['meshes'][m]['primitives'][0]; return s.acc(p['indices'] if k=='I' else p['attributes'][k])
    def norm(s,H):
        P=s.attr(0,'POSITION').astype(float); lo,hi=P.min(0),P.max(0); s.off=np.array([(lo[0]+hi[0])/2,lo[1],(lo[2]+hi[2])/2]); s.k=H/(hi[1]-lo[1]); return s.off,s.k
    def P(s,m): return (s.attr(m,'POSITION').astype(float)-s.off)*s.k
    def setview(s,acci,data):  # replace data of an accessor that owns its view
        a=s.J['accessors'][acci]; v=a['bufferView']; assert sum(q.get('bufferView')==v for q in s.J['accessors'])==1; s.views[v]=data
    def setimg(s,i,data,mime): s.views[s.J['images'][i]['bufferView']]=data; s.J['images'][i]['mimeType']=mime
    def save(s,f):
        BIN=b''; bv=[]
        for d,v in zip(s.views,s.J['bufferViews']):
            nv={k:x for k,x in v.items() if k not in('byteOffset','byteLength')}; nv.update(byteOffset=len(BIN),byteLength=len(d)); bv.append(nv); BIN+=d+b'\0'*((4-len(d)%4)%4)
        s.J['bufferViews']=bv; s.J['buffers']=[{'byteLength':len(BIN)}]
        js=json.dumps(s.J,separators=(',',':')).encode(); js+=b' '*((4-len(js)%4)%4)
        out=b'glTF'+struct.pack('<II',2,28+len(js)+len(BIN))+struct.pack('<I',len(js))+b'JSON'+js+struct.pack('<I',len(BIN))+b'BIN\0'+BIN; open(f,'wb').write(out); return len(out)
