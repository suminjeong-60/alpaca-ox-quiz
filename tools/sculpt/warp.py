import numpy as np
from scipy import ndimage as nd
from rast import raster
def ivals(row):
    d=np.diff(np.r_[0,row.astype(np.int8),0]); s=np.where(d==1)[0]; e=np.where(d==-1)[0]; return list(zip(s,e))
def warp_axis(v,f,mk,g,c,axis,H,W,sm=6.0):
    """warp coordinate `axis` (0=x,2=z) so the model silhouette in this panel matches mask mk exactly (row by row)"""
    u=v[:,axis]; sx=c+u; sy=g-v[:,1]
    zb,tid,_,_=raster(sx.astype(np.float64),sy.astype(np.float64),np.zeros(len(v)),f.astype(np.int64),W,H)
    model=tid>=0
    rows=np.arange(H); K=6  # control points per row (sorted u -> u')
    src=np.full((H,K),np.nan); dst=np.full((H,K),np.nan)
    for r in rows:
        mi=ivals(model[r]); ti=ivals(mk[r])
        if not mi or not ti: continue
        if False:
            s=[p for a,b in mi for p in (a,b)]; t=[p for a,b in ti for p in (a,b)]
        else:
            s=[mi[0][0],mi[-1][1]]; t=[ti[0][0],ti[-1][1]]
        n=len(s); src[r,:n]=s; dst[r,:n]=t
    # displacement field per row as function of image x: build dense map
    disp=np.zeros((H,W)); has=np.zeros(H,bool)
    xs=np.arange(W)
    for r in rows:
        s=src[r]; t=dst[r]; ok=~np.isnan(s)
        if ok.sum()<2: continue
        s=s[ok]; t=t[ok]
        disp[r]=np.interp(xs,s,t-s); has[r]=True
    # fill rows without data from nearest rows, then smooth vertically and horizontally
    if has.any():
        idx=nd.distance_transform_edt(~has,return_distances=False,return_indices=True)[0]
        disp=disp[idx]
    disp=nd.gaussian_filter(disp,(sm,1.0))
    # apply to vertices (bilinear in image coords)
    X=np.clip(sx,0,W-1.001); Y=np.clip(sy,0,H-1.001); x0=X.astype(int); y0=Y.astype(int); fx=X-x0; fy=Y-y0
    dv=disp[y0,x0]*(1-fx)*(1-fy)+disp[y0,x0+1]*fx*(1-fy)+disp[y0+1,x0]*(1-fx)*fy+disp[y0+1,x0+1]*fx*fy
    n=np.zeros_like(v); fn=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]])
    for k in range(3): np.add.at(n,f[:,k],fn)
    n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-12
    vd=2 if axis==0 else 0  # view direction axis
    wgt=np.clip(1-np.abs(n[:,vd]),0,1)**0.7
    v=v.copy(); v[:,axis]+=dv*wgt
    return v,model
