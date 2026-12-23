# Repaint a TRELLIS GLB texture from the 4 reference views (front/sides/back), keep original where no view sees.
import os, sys, json; import os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from glb import load; from rast import raster, view, vnormals; import numpy as np; from PIL import Image
from scipy import ndimage as nd
name=sys.argv[1]; src=sys.argv[2]; out=sys.argv[3]; PW=float(sys.argv[4]) if len(sys.argv)>4 else 4.0
J,P,UV,I,img=load(src); P=P.astype(float); I64=I.astype(np.int64); N=vnormals(P,I)
tex0=np.array(img).astype(np.float32); T=tex0.shape[0]
AL=json.load(open(name+'_align.json')); ref=np.array(Image.open(os.environ.get('REFS','refs')+f'/{name}.png')).astype(np.float32); Q=627
# texel -> surface point
su=(UV[:,0]*T).astype(np.float64); sv=(UV[:,1]*T).astype(np.float64)
zb,tid,b0,b1=raster(su,sv,np.zeros(len(P)),I64,T,T)
cov=tid>=0; t=tid[cov]; w0=b0[cov]; w1=b1[cov]; w2=1-w0-w1
A,B,C=I64[t,0],I64[t,1],I64[t,2]
pos=P[A]*w0[:,None]+P[B]*w1[:,None]+P[C]*w2[:,None]
nrm=N[A]*w0[:,None]+N[B]*w1[:,None]+N[C]*w2[:,None]; nrm/=np.linalg.norm(nrm,axis=1,keepdims=True)+1e-9
fn=np.cross(P[B]-P[A],P[C]-P[A]); fn/=np.linalg.norm(fn,axis=1,keepdims=True)+1e-12
from meshfix import comps
_w,_F,_A,_nc,_lab=comps(P,I); _A=(_A>0).astype(float); _deg=np.asarray(_A.sum(1)).ravel(); _deg[_deg==0]=1
def smoothv(wv,it):
    n=_w.max()+1; s=np.zeros(n); c=np.zeros(n); np.add.at(s,_w,wv); np.add.at(c,_w,1); s/=np.maximum(c,1)
    for _ in range(it): s=0.5*s+0.5*(_A@s)/_deg
    return s[_w]
def bil(im,x,y):
    x=np.clip(x,0,im.shape[1]-1.001); y=np.clip(y,0,im.shape[0]-1.001); x0=x.astype(int); y0=y.astype(int); fx=(x-x0)[:,None]; fy=(y-y0)[:,None]
    return im[y0,x0]*(1-fx)*(1-fy)+im[y0,x0+1]*fx*(1-fy)+im[y0+1,x0]*(1-fx)*fy+im[y0+1,x0+1]*fx*fy
acc=np.zeros((len(pos),3)); wsum=np.zeros(len(pos)); wmax=np.zeros(len(pos))
import os; FY,FZ=[float(v) for v in os.environ.get('FACE','9,9').split(',')]
FT=float(os.environ.get('FACETOP','0.3'))
face=np.clip((pos[:,2]-FZ)/0.15,0,1)*np.clip((pos[:,1]-FY)/0.05,0,1)*np.clip((FT-pos[:,1])/0.12,0,1); Ws={}
for k,a in AL.items():
    q=ref[a['oy']:a['oy']+Q,a['ox']:a['ox']+Q]; m=(255-q).max(2)>12; m=nd.binary_fill_holes(nd.binary_opening(m,iterations=2)); m=nd.binary_erosion(m,iterations=int(os.environ.get("ERO","3")))
    V=view(P,a['yaw'],a['pitch']); s=a['s']
    sx=(V[:,0]-a['cx'])*s+Q/2; sy=Q/2-(V[:,1]-a['cy'])*s
    zv,_,_,_=raster(sx,sy,V[:,2],I64,Q,Q); zv=nd.minimum_filter(np.where(np.isfinite(zv),zv,1e9),size=3)  # tolerant
    Vp=view(pos,a['yaw'],a['pitch']); px=(Vp[:,0]-a['cx'])*s+Q/2; py=Q/2-(Vp[:,1]-a['cy'])*s
    ix=np.clip(px.astype(int),0,Q-1); iy=np.clip(py.astype(int),0,Q-1)
    vis=Vp[:,2]<=zv[iy,ix]+0.04
    # per-vertex weight (visibility, facing, inside the drawing), smoothed over the surface, then spread to texels
    vx=np.clip(sx.astype(int),0,Q-1); vy=np.clip(sy.astype(int),0,Q-1)
    vv=(V[:,2]<=zv[vy,vx]+0.012)&m[vy,vx]
    edge=np.clip(nd.distance_transform_edt(m)/float(os.environ.get('EDGE','1')),0,1)
    ncv=view(N,a['yaw'],a['pitch']); wv=np.where(vv,np.clip(-ncv[:,2],0,1)**PW*edge[vy,vx],0.0)
    wv=smoothv(wv,3)
    w=np.where(vis,wv[A]*w0+wv[B]*w1+wv[C]*w2,0.0)*np.clip(edge[iy,ix]*2,0,1)
    Ws[k]=(w,bil(q,px,py))
    print(k,'texels seen',(w>0.05).mean())
fw=Ws['front'][0]; dom=face*np.clip((fw-float(os.environ.get('DOM0','0.0')))/0.05,0,1)
for k,(w,col) in Ws.items():
    if k!='front': w=w*(1-0.97*dom)
    acc+=col*w[:,None]; wsum+=w; wmax=np.maximum(wmax,w)
proj=acc/np.maximum(wsum,1e-9)[:,None]
if os.environ.get('DEBUG'):
    cols={'front':(255,0,0),'left_side':(0,255,0),'right_side':(0,0,255),'back':(255,255,0)}
    dbg=np.zeros((len(pos),3))
    for k,(w,col) in Ws.items(): dbg+=np.array(cols[k])*w[:,None]
    dbg/=np.maximum(wsum,1e-9)[:,None]; dbg*=np.clip(wsum,0,1)[:,None]
    dt=np.zeros((T,T,3)); dt[cov]=dbg; idx=nd.distance_transform_edt(~cov,return_distances=False,return_indices=True); Image.fromarray(dt[idx[0],idx[1]].astype(np.uint8)).save(name+'_dbg.png')
orig=tex0[cov]
good=wsum>0.4
# colour-correct original texture toward projected colours (affine 3x3)
X=np.c_[orig[good],np.ones(good.sum())]; M,_,_,_=np.linalg.lstsq(X,proj[good],rcond=None)
corr=np.clip(np.c_[orig,np.ones(len(orig))]@M,0,255)
print('affine',M.round(3).tolist())
# smooth fill for parts no drawing shows: spread seen colours over the surface (vertex graph diffusion)
nV=_w.max()+1; tv=_w[I64]  # welded vertex per corner
ct=np.zeros((nV,3)); cw=np.zeros(nV)
for j,bw in enumerate((w0,w1,w2)):
    ww=bw*np.clip(wsum,0,1); np.add.at(ct,tv[t,j],proj*ww[:,None]); np.add.at(cw,tv[t,j],ww)
known=cw>0.5; vc=np.where(known[:,None],ct/np.maximum(cw,1e-9)[:,None],0)
init=vc[known].mean(0); vc[~known]=init; fix=np.clip(cw,0,1)
for _ in range(400):
    nb=(_A@vc)/_deg[:,None]; vc=fix[:,None]*np.where(known[:,None],ct/np.maximum(cw,1e-9)[:,None],nb)+(1-fix[:,None])*nb
nnc=vc[tv[t,0]]*w0[:,None]+vc[tv[t,1]]*w1[:,None]+vc[tv[t,2]]*w2[:,None]
# keep the original fur detail (luminance high-pass) on unseen parts
img0=tex0.mean(2); bl=nd.gaussian_filter(img0,6); hp=(img0-bl)/np.maximum(bl,1)
fb=np.clip(nnc*(1+0.8*hp[cov])[:,None],0,255)
a0=0.08; fin=(acc+fb*a0)/(wsum+a0)[:,None]
outt=tex0.copy(); outt[cov]=fin
# fill gutters with nearest covered texel
idx=nd.distance_transform_edt(~cov,return_distances=False,return_indices=True); outt=outt[idx[0],idx[1]]
Image.fromarray(np.clip(outt,0,255).astype(np.uint8)).save(out)
np.save(name+'_wsum.npy',np.stack([wsum,wmax]))
mask=np.zeros((T,T),np.float32); mask[cov]=np.clip(wsum,0,1); Image.fromarray((mask*255).astype(np.uint8)).save(name+'_wmask.png')
