# Clean repaint of the cat's nose/mouth from the front drawing, on a 2048 texture. Geometry untouched.
import os, sys, json; import os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from glb import load; from rast import raster, view, vnormals; import numpy as np; from PIL import Image
from scipy import ndimage as nd
src,out=sys.argv[1],sys.argv[2]; T=2048
J,P,UV,I,img=load(src); P=P.astype(float); I64=I.astype(np.int64); N=vnormals(P,I)
tex0=np.array(img.resize((T,T),Image.LANCZOS)).astype(np.float32)
a=json.load(open('cat_align.json'))['front']; ref=np.array(Image.open(os.environ.get('REFS','refs')+'/cat.png')).astype(np.float32)[:627,:627]; Q=627
OX,OY=[float(v) for v in os.environ.get('OFF','8,-52').split(',')]
su=UV[:,0].astype(np.float64)*T; sv=UV[:,1].astype(np.float64)*T
_,tid,b0,b1=raster(su,sv,np.zeros(len(P)),I64,T,T); cov=tid>=0; t=tid[cov]; w0=b0[cov]; w1=b1[cov]; w2=1-w0-w1
A,B,C=I64[t,0],I64[t,1],I64[t,2]
pos=P[A]*w0[:,None]+P[B]*w1[:,None]+P[C]*w2[:,None]
nrm=N[A]*w0[:,None]+N[B]*w1[:,None]+N[C]*w2[:,None]; nrm/=np.linalg.norm(nrm,axis=1,keepdims=True)+1e-9
V=view(P,0,a['pitch']); s=a['s']; sx=(V[:,0]-a['cx'])*s+Q/2; sy=Q/2-(V[:,1]-a['cy'])*s
zv,_,_,_=raster(sx,sy,V[:,2],I64,Q,Q); zv=nd.minimum_filter(np.where(np.isfinite(zv),zv,1e9),size=3)
Vp=view(pos,0,a['pitch']); px=(Vp[:,0]-a['cx'])*s+Q/2; py=Q/2-(Vp[:,1]-a['cy'])*s
ix=np.clip(px.astype(int),0,Q-1); iy=np.clip(py.astype(int),0,Q-1)
facing=np.clip(-view(nrm,0,a['pitch'])[:,2],0,1)
vis=(Vp[:,2]<=zv[iy,ix]+0.01)
def bil(im,x,y):
    x=np.clip(x,0,im.shape[1]-1.001); y=np.clip(y,0,im.shape[0]-1.001); x0=x.astype(int); y0=y.astype(int); fx=(x-x0)[:,None]; fy=(y-y0)[:,None]
    return im[y0,x0]*(1-fx)*(1-fy)+im[y0,x0+1]*fx*(1-fy)+im[y0+1,x0]*(1-fx)*fy+im[y0+1,x0+1]*fx*fy
sharp=bil(ref,px+OX,py+OY)
soft=bil(nd.gaussian_filter(ref,(6,6,0)),px+OX,py+OY)    # smooth fur colour, no lines
# drawing detail only where the surface faces the front and the drawing really sees it; elsewhere the smooth colour
dw=np.clip((facing-0.15)/0.2,0,1)*vis
col=sharp*dw[:,None]+soft*(1-dw[:,None])
# thin whisker spikes (shape kept): plain fur colour so they don't show broken colours
import trimesh
from meshfix import comps
w,F,Aadj,nc,lab=comps(P,I); n=w.max()+1; Qv=np.zeros((n,3)); Qv[w]=P
tm=trimesh.Trimesh(Qv,F,process=False); Nv=tm.vertex_normals
loc,ri,ti=tm.ray.intersects_location(Qv-Nv*1e-4,-Nv,multiple_hits=False); dth=np.full(n,np.inf); dth[ri]=np.linalg.norm(loc-Qv[ri],axis=1)
thinv=(dth<0.02)|(np.bincount(lab)[lab]<100)
for _ in range(2): thinv=thinv|((Aadj@thinv.astype(float))>0)
thin_t=(thinv[w[A]]|thinv[w[B]]|thinv[w[C]])
# region: muzzle, solid core with a narrow soft edge
cx,cy=0.0,float(os.environ.get('CY','-0.04')); rx,ry=0.2,0.12
d=np.sqrt(((pos[:,0]-cx)/rx)**2+((pos[:,1]-cy)/ry)**2)
m=np.clip((1-d)/0.2,0,1)*(pos[:,2]>0.27)*np.clip((0.03-pos[:,1])/0.02,0,1)
fur=np.median(soft[(m>0.9)&~thin_t&(dw>0.5)],axis=0)
col[thin_t&~vis]=soft[thin_t&~vis]
m=np.where(thin_t&(d<1.3)&(pos[:,2]>0.2),1.0,m)
fin=tex0[cov]*(1-m[:,None])+col*m[:,None]
outt=tex0.copy(); outt[cov]=fin
idx=nd.distance_transform_edt(~cov,return_distances=False,return_indices=True); outt=outt[idx[0],idx[1]]
Image.fromarray(np.clip(outt,0,255).astype(np.uint8)).save(out); print('fur',fur.round(), 'thin texels',thin_t.sum())
