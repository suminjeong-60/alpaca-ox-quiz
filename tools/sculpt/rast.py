import numpy as np, numba
@numba.njit(cache=True)
def raster(sx,sy,sz,T,W,H):
    zb=np.full((H,W),np.inf,np.float32); tid=np.full((H,W),-1,np.int32); b0=np.zeros((H,W),np.float32); b1=np.zeros((H,W),np.float32)
    for f in range(T.shape[0]):
        a,b,c=T[f,0],T[f,1],T[f,2]
        ar=(sx[b]-sx[a])*(sy[c]-sy[a])-(sx[c]-sx[a])*(sy[b]-sy[a])
        if abs(ar)<1e-12: continue
        x0=max(0,int(np.floor(min(sx[a],sx[b],sx[c])))); x1=min(W-1,int(np.ceil(max(sx[a],sx[b],sx[c]))))
        y0=max(0,int(np.floor(min(sy[a],sy[b],sy[c])))); y1=min(H-1,int(np.ceil(max(sy[a],sy[b],sy[c]))))
        for py in range(y0,y1+1):
            Y=py+0.5
            for px in range(x0,x1+1):
                X=px+0.5
                w0=((sx[b]-X)*(sy[c]-Y)-(sx[c]-X)*(sy[b]-Y))/ar; w1=((sx[c]-X)*(sy[a]-Y)-(sx[a]-X)*(sy[c]-Y))/ar; w2=1-w0-w1
                if w0<-1e-6 or w1<-1e-6 or w2<-1e-6: continue
                z=w0*sz[a]+w1*sz[b]+w2*sz[c]
                if z<zb[py,px]:
                    zb[py,px]=z; tid[py,px]=f; b0[py,px]=w0; b1[py,px]=w1
    return zb,tid,b0,b1
def view(P,yaw,pitch=0.0):
    # camera orbits around y; yaw=0 looks at the +z face (front). returns cam-space coords: x right, y up, z depth(away)
    c,s=np.cos(yaw),np.sin(yaw)
    x= c*P[:,0]-s*P[:,2]; z=-(s*P[:,0]+c*P[:,2]); y=P[:,1]
    if pitch:
        cp,sp=np.cos(pitch),np.sin(pitch); y,z=cp*y-sp*z, sp*y+cp*z
    return np.stack([x,y,z],1)
def vnormals(P,I):
    key=np.round(P/1e-5).astype(np.int64); _,w=np.unique(key,axis=0,return_inverse=True); w=w.ravel()
    fn=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]); n=np.zeros((w.max()+1,3))
    for k in range(3): np.add.at(n,w[I[:,k]],fn)
    n=n[w]; return n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-12)
def render(P,I,UV,tex,yaw,W=512,H=512,scale=None,center=None,pitch=0.0,bg=(255,255,255),N=None):
    V=view(P,yaw,pitch); 
    if center is None: center=(V[:,:2].min(0)+V[:,:2].max(0))/2
    if scale is None: scale=0.9*min(W,H)/ (V[:,:2].max(0)-V[:,:2].min(0)).max()
    sx=((V[:,0]-center[0])*scale+W/2).astype(np.float64); sy=(H/2-(V[:,1]-center[1])*scale).astype(np.float64)
    zb,tid,b0,b1=raster(sx,sy,V[:,2].astype(np.float64),I.astype(np.int64),W,H)
    if N is None: N=vnormals(P,I)
    out=np.empty((H,W,3)); out[:]=bg; m=tid>=0; t=tid[m]; w0=b0[m]; w1=b1[m]; w2=1-w0-w1
    A,B,C=I[t,0],I[t,1],I[t,2]
    uv=UV[A]*w0[:,None]+UV[B]*w1[:,None]+UV[C]*w2[:,None]
    th,tw=tex.shape[:2]; col=tex[np.clip((uv[:,1]*th).astype(int),0,th-1),np.clip((uv[:,0]*tw).astype(int),0,tw-1)].astype(float)
    n=N[A]*w0[:,None]+N[B]*w1[:,None]+N[C]*w2[:,None]; n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9
    L=np.array([-0.4,0.8,0.5]); L/=np.linalg.norm(L); hw=n[:,1]*0.5+0.5
    import os
    sh=np.ones(len(n)) if os.environ.get('FLAT','1')=='1' else 0.55+0.25*hw+0.35*np.clip(n@L,0,1)
    out[m]=np.clip(col*sh[:,None],0,255)
    return out.astype(np.uint8),dict(sx=sx,sy=sy,zb=zb,tid=tid,b0=b0,b1=b1,scale=scale,center=center)
