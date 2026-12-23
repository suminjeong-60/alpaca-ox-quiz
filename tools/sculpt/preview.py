import numpy as np, sys
from PIL import Image
from rast import render, vnormals
def shots(v,f,uv=None,tex=None,yaws=(0,np.pi/2,-np.pi/2,np.pi,0.6),S=300,pitch=0.0):
    if uv is None: uv=np.zeros((len(v),2)); tex=np.full((4,4,3),200,np.uint8)
    ims=[render(v,f.astype(np.int64),uv,tex,y,S,S,pitch=pitch)[0] for y in yaws]
    return np.concatenate(ims,1)
if __name__=='__main__':
    d=np.load(sys.argv[1]); v=d['v']; f=d['f']
    Image.fromarray(shots(v,f)).save(sys.argv[2])
