import numpy as np, sys
from PIL import Image
sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from rast import render
def feet(npz,texp,ang):
    d=np.load(npz); tex=np.array(Image.open(texp)); V=d['raw']; f=d['f'].astype(np.int64); uv=d['uv']
    out=[]
    for y in ang:
        im=render(V,f,uv,tex,y,900,900,bg=(236,230,228),pitch=float(__import__('os').environ.get('PITCH','-0.25')),scale=float(__import__('os').environ.get('SC','1.0')))[0]
        rows=np.where((np.abs(im.astype(int)-np.array([236,230,228])).sum(2)>12).any(1))[0]; b=rows.max()+6
        cols=np.where((np.abs(im.astype(int)-np.array([236,230,228])).sum(2)>12).any(0))[0]
        out.append(im[max(b-int(__import__('os').environ.get('CH','220')),0):b+4, max(cols.min()-10,0):cols.max()+10])
    Wm=max(o.shape[1] for o in out); return np.concatenate([np.pad(o,((0,0),(0,Wm-o.shape[1]),(0,0)),constant_values=236) for o in out],0)
ang=[float(x) for x in sys.argv[-2].split(',')]
a=feet(sys.argv[1],sys.argv[2],ang)
if len(sys.argv)>6: b=feet(sys.argv[3],sys.argv[4],ang); H=max(a.shape[0],b.shape[0]); a=np.concatenate([np.pad(a,((0,H-a.shape[0]),(0,0),(0,0)),constant_values=236),np.pad(b,((0,H-b.shape[0]),(0,0),(0,0)),constant_values=236)],1)
Image.fromarray(a).save(sys.argv[-1])
