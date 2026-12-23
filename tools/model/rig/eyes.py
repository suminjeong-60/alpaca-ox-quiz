import sys,json; import os; RIG_DIR=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,RIG_DIR); sys.path.insert(0,RIG_DIR+'/..'); GAME=os.path.abspath(RIG_DIR+'/../../..'); import numpy as np
from gridviews import gload,norm,H; from rast import raster,view,vnormals
from scipy import ndimage as nd
res={}
for sp in ['alpaca','cat','bichon','bird','lizard','mole']:
    P,UV,I,tex=gload(f'{GAME}/{sp}-game.glb'); P=norm(P,H[sp]); N=vnormals(P,I); I64=I
    W=600; s=W/1.6; V=view(P,0,0); sx=V[:,0]*s+W/2; sy=W/2-(V[:,1]-H[sp]*0.55)*s
    zb,tid,b0,b1=raster(sx,sy,V[:,2],I64,W,W)
    th,tw=tex.shape[:2]; m=tid>=0; t=tid[m]; w0=b0[m]; w1=b1[m]; w2=1-w0-w1
    uv=UV[I[t,0]]*w0[:,None]+UV[I[t,1]]*w1[:,None]+UV[I[t,2]]*w2[:,None]
    col=np.zeros((W,W,3)); col[m]=tex[np.clip((uv[:,1]*th).astype(int),0,th-1),np.clip((uv[:,0]*tw).astype(int),0,tw-1)]
    pos=np.zeros((W,W,3)); pos[m]=P[I[t,0]]*w0[:,None]+P[I[t,1]]*w1[:,None]+P[I[t,2]]*w2[:,None]
    nr=np.zeros((W,W,3)); nr[m]=N[I[t,0]]*w0[:,None]+N[I[t,1]]*w1[:,None]+N[I[t,2]]*w2[:,None]
    dark=m&(col.max(2)<70)&(pos[...,1]>H[sp]*0.35)
    lab,n=nd.label(dark); sizes=nd.sum(dark,lab,range(1,n+1)); order=np.argsort(-sizes)[:2]
    eyes=[]
    for o in order:
        mm=lab==o+1; p=pos[mm].mean(0); r=np.sqrt(mm.sum()/np.pi)/s; nn=nr[mm].mean(0); nn/=np.linalg.norm(nn)
        # fur colour: ring just above the eye
        ys,xs=np.where(mm); y0=ys.min()-int(r*s*0.6); band=col[max(0,y0-4):y0+2, xs.min():xs.max()+1].reshape(-1,3); band=band[band.sum(1)>0]
        eyes.append(dict(p=p.round(3).tolist(),r=round(float(r),3),n=nn.round(3).tolist(),c='#%02x%02x%02x'%tuple(np.median(band,0).astype(int)) if len(band) else '#ffffff',px=int(mm.sum())))
    eyes.sort(key=lambda e:-e['p'][0]); res[sp]=eyes; print(sp,eyes)
json.dump(res,open(RIG_DIR+'/eyes.json','w'))
