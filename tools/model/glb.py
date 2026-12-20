import json,struct,numpy as np,io,sys
from PIL import Image
def load(p):
    b=open(p,'rb').read(); jl=struct.unpack('<I',b[12:16])[0]; J=json.loads(b[20:20+jl]); bo=20+jl; bl=struct.unpack('<I',b[bo:bo+4])[0]; B=b[bo+8:bo+8+bl]
    def acc(i):
        a=J['accessors'][i]; v=J['bufferViews'][a['bufferView']]; o=v.get('byteOffset',0)+a.get('byteOffset',0)
        n={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']]; dt={5125:np.uint32,5126:np.float32,5123:np.uint16}[a['componentType']]
        return np.frombuffer(B,dtype=dt,count=a['count']*n,offset=o).reshape(-1,n) if n>1 else np.frombuffer(B,dtype=dt,count=a['count'],offset=o)
    pr=J['meshes'][0]['primitives'][0]; P=acc(pr['attributes']['POSITION']); UV=acc(pr['attributes']['TEXCOORD_0']); I=acc(pr['indices']).reshape(-1,3)
    v=J['bufferViews'][J['images'][0]['bufferView']]; img=Image.open(io.BytesIO(B[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']])).convert('RGB')
    return J,P,UV,I,img
