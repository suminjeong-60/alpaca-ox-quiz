import sys,io,json,struct; import os; RIG_DIR=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,RIG_DIR); sys.path.insert(0,RIG_DIR+'/..'); GAME=os.path.abspath(RIG_DIR+'/../../..'); import numpy as np
from rigdefs import RIG,BONES
def ss(e0,e1,x): t=np.clip((x-e0)/(e1-e0+1e-9),0,1); return t*t*(3-2*t)
def boxw(P,b,f):
    x0,x1,y0,y1,z0,z1=b
    return ss(x0-f,x0+f,P[:,0])*(1-ss(x1-f,x1+f,P[:,0]))*ss(y0-f,y0+f,P[:,1])*(1-ss(y1-f,y1+f,P[:,1]))*ss(z0-f,z0+f,P[:,2])*(1-ss(z1-f,z1+f,P[:,2]))
def mirror(b): x0,x1,y0,y1,z0,z1=b; return (-x1,-x0,y0,y1,z0,z1)
def bones_for(sp):
    R=RIG[sp]; out=[]  # (index, pivot, boxes, feather, extra)
    for k in ['head','FL','BL','tail','WL']:
        if k not in R: continue
        v=R[k]; piv,boxes,f=v[0],v[1],v[2]; ex=v[3] if len(v)>3 else None
        out.append((BONES.index(k),piv,boxes,f,ex))
        if k in ('FL','BL','WL'):
            mk={'FL':'FR','BL':'BR','WL':'WR'}[k]; out.append((BONES.index(mk),[-piv[0],piv[1],piv[2]],[mirror(b) for b in boxes],f,ex))
    return out
def weights(sp,P,col=None):
    W=np.zeros((len(P),len(BONES)))
    for bi,piv,boxes,f,ex in bones_for(sp):
        w=np.zeros(len(P))
        for b in boxes: w=np.maximum(w,boxw(P,b,f))
        if ex=='wing' and col is not None:  # wing feathers are the dark brown parts on the sides
            c=col.astype(float); brown=np.clip(((c[:,0]-c[:,2])-60)/40,0,1)*np.clip((170-c.sum(1)/3)/40,0,1)
            w=w*brown
        W[:,bi]=w
    s=W[:,1:].sum(1); over=s>1; W[over,1:]/=s[over,None]; W[:,0]=1-W[:,1:].sum(1)
    # keep 4 biggest
    idx=np.argsort(-W,1)[:,:4]; ww=np.take_along_axis(W,idx,1); ww/=ww.sum(1,keepdims=True)
    return idx.astype(np.uint8),ww.astype(np.float32)
def pivots(sp):
    piv=[[0,0,0]]*len(BONES)
    for bi,p,_,_,_ in bones_for(sp): piv[bi]=list(map(float,p))
    return piv
