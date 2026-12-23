# Repaint only the nose/mouth area of the original cat texture from the front drawing. Geometry untouched.
import os, sys, json; import os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from glb import load; from rast import raster, view, vnormals; import numpy as np; from PIL import Image
from scipy import ndimage as nd; from scipy.spatial import cKDTree
src,out=sys.argv[1],sys.argv[2]
J,P,UV,I,img=load(src); P=P.astype(float); I64=I.astype(np.int64); N=vnormals(P,I)
tex0=np.array(img).astype(np.float32); T=tex0.shape[0]
a=json.load(open('cat_align.json'))['front']; ref=np.array(Image.open(os.environ.get('REFS','refs')+'/cat.png')).astype(np.float32)[:627,:627]; Q=627
su=UV[:,0].astype(np.float64)*T; sv=UV[:,1].astype(np.float64)*T
_,tid,b0,b1=raster(su,sv,np.zeros(len(P)),I64,T,T); cov=tid>=0; t=tid[cov]; w0=b0[cov]; w1=b1[cov]; w2=1-w0-w1
A,B,C=I64[t,0],I64[t,1],I64[t,2]
pos=P[A]*w0[:,None]+P[B]*w1[:,None]+P[C]*w2[:,None]
nrm=N[A]*w0[:,None]+N[B]*w1[:,None]+N[C]*w2[:,None]; nrm/=np.linalg.norm(nrm,axis=1,keepdims=True)+1e-9
V=view(P,0,a['pitch']); s=a['s']; sx=(V[:,0]-a['cx'])*s+Q/2; sy=Q/2-(V[:,1]-a['cy'])*s
zv,_,_,_=raster(sx,sy,V[:,2],I64,Q,Q); zv=nd.minimum_filter(np.where(np.isfinite(zv),zv,1e9),size=3)
Vp=view(pos,0,a['pitch']); px=(Vp[:,0]-a['cx'])*s+Q/2; py=Q/2-(Vp[:,1]-a['cy'])*s
ix=np.clip(px.astype(int),0,Q-1); iy=np.clip(py.astype(int),0,Q-1)
vis=(Vp[:,2]<=zv[iy,ix]+0.01)&(-view(nrm,0,a['pitch'])[:,2]>0.25)
def bil(im,x,y):
    x=np.clip(x,0,im.shape[1]-1.001); y=np.clip(y,0,im.shape[0]-1.001); x0=x.astype(int); y0=y.astype(int); fx=(x-x0)[:,None]; fy=(y-y0)[:,None]
    return im[y0,x0]*(1-fx)*(1-fy)+im[y0,x0+1]*fx*(1-fy)+im[y0+1,x0]*(1-fx)*fy+im[y0+1,x0+1]*fx*fy
ox_,oy_=[float(v) for v in os.environ.get('OFF','0,0').split(',')]
col=bil(ref,px+ox_,py+oy_)  # the drawing's nose sits higher than the model's nose bump: shift the drawing onto it
# region: muzzle (nose + mouth + whisker pads), feathered edge
cx,cy,cz=[float(v) for v in os.environ.get('C','0,-0.035,0.47').split(',')]; rx,ry=[float(v) for v in os.environ.get('R','0.2,0.12').split(',')]
d=np.sqrt(((pos[:,0]-cx)/rx)**2+((pos[:,1]-cy)/ry)**2); m=np.clip((1-d)/0.35,0,1)*(pos[:,2]>cz-0.2)*np.clip((float(os.environ.get('TOP','0.05'))-pos[:,1])/0.025,0,1)  # stop below the eyes
inreg=m>0
# region texels the front drawing can't see (folds, whisker shards): nearest visible region colour
good=inreg&vis; kd=cKDTree(pos[good]); _,ii=kd.query(pos[inreg&~vis]); col2=col.copy(); col2[np.where(inreg&~vis)[0]]=col[good][ii]
fin=tex0[cov]*(1-m[:,None])+col2*m[:,None]
outt=tex0.copy(); outt[cov]=fin
Image.fromarray(np.clip(outt,0,255).astype(np.uint8)).save(out); print('region texels',inreg.sum(),'unseen filled',(inreg&~vis).sum())
