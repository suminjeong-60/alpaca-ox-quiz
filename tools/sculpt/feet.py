import numpy as np, sys
from PIL import Image
sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from rast import render
def feet(npz,texp,h=None):
    d=np.load(npz); tex=np.array(Image.open(texp)); V=d['raw']; f=d['f'].astype(np.int64); uv=d['uv']
    out=[]
    for y,p in ((0.0,0),(0.7,-0.05),(np.pi/2,0),(2.5,-0.05),(np.pi,0)):
        im=render(V,f,uv,tex,y,700,700,bg=(236,230,228),pitch=p,scale=1.0)[0]
        rows=np.where((np.abs(im.astype(int)-np.array([236,230,228])).sum(2)>12).any(1))[0]; b=rows.max()+6
        out.append(im[max(b-170,0):b+4,40:660])
    return np.concatenate(out,0)
if __name__=='__main__':
    a=feet(sys.argv[1],sys.argv[2]); 
    if len(sys.argv)>4: b=feet(sys.argv[3],sys.argv[4]); a=np.concatenate([a,b],1)
    Image.fromarray(a).save(sys.argv[-1])
