import sys, json; import os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from glb import load; from rast import raster, view; import numpy as np; from PIL import Image
from scipy.optimize import minimize
from scipy import ndimage as nd
name=sys.argv[1]; J,P,UV,I,img=load(name+'.glb'); P=P.astype(float); I64=I.astype(np.int64)
ref=np.array(Image.open(os.environ.get('REFS','refs')+f'/{name}.png')).astype(np.float32)
Q=627; quads={'front':(0,0,0.0),'left_side':(0,Q,np.pi/2),'right_side':(Q,0,-np.pi/2),'back':(Q,Q,np.pi)}
res={}
for k,(oy,ox,yaw) in quads.items():
    q=ref[oy:oy+Q,ox:ox+Q]; m=(255-q).max(2)>12; m=nd.binary_fill_holes(nd.binary_opening(m,iterations=2))
    lab,nl=nd.label(m); big=np.argmax(np.bincount(lab.ravel())[1:])+1; m=lab==big
    # drop thin floor shadow: rows below lowest row where mask width is large and colored
    ys_,xs_=np.where(m); cut=int(ys_.max()-0.07*(ys_.max()-ys_.min())); m[cut:]=False
    S=2; mh=m[::S,::S]; W=mh.shape[1]; ch=cut//S
    def sil(p):
        s,cx,cy,pt=p; V=view(P,yaw,pt)
        sx=(V[:,0]-cx)*s/S+W/2; sy=W/2-(V[:,1]-cy)*s/S
        zb,tid,_,_=raster(sx,sy,V[:,2],I64,W,W); return tid>=0
    def loss(p):
        a=sil(p); a[ch:]=False; return 1-(a&mh).sum()/((a|mh).sum()+1)
    ys,xs=np.where(m); V=view(P,yaw,0); h=V[:,1].max()-V[:,1].min()
    s0=(ys.max()-ys.min())/h/0.93; cy0=(V[:,1].max()+V[:,1].min())/2; cx0=(V[:,0].max()+V[:,0].min())/2
    # image center of mask -> center param: center maps to W/2; shift so model center maps to mask center
    mcx=(xs.min()+xs.max())/2; mcy=(ys.min()+ys.max())/2
    p0=np.array([s0, cx0-(mcx-Q/2)/s0, cy0+(mcy-Q/2)/s0, 0.0])
    PT=float(sys.argv[2]) if len(sys.argv)>2 else 0.1
    r=minimize(lambda q: loss([q[0],q[1],q[2],PT]),p0[:3],method='Nelder-Mead',options=dict(xatol=1e-4,fatol=1e-5,maxiter=400))
    class B: pass
    best=B(); best.fun=r.fun; best.x=np.array([*r.x,PT])
    print(k,'iou',1-best.fun,best.x)
    res[k]=dict(oy=oy,ox=ox,yaw=yaw,s=float(best.x[0]),cx=float(best.x[1]),cy=float(best.x[2]),pitch=float(best.x[3]),iou=float(1-best.fun))
    a=sil(best.x); a[ch:]=False; ov=np.zeros(mh.shape+(3,),np.uint8); ov[...,0]=mh*255; ov[...,1]=a*255
    Image.fromarray(ov).save(f'{name}_al_{k}.png')
json.dump(res,open(name+'_align.json','w'),indent=1)
