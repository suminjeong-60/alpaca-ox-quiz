import numpy as np, scipy.sparse as sp
from scipy.sparse.csgraph import connected_components
def weld(P):
    key=np.round(P/1e-5).astype(np.int64); _,w,cnt=np.unique(key,axis=0,return_inverse=True,return_counts=True); return w.ravel()
def comps(P,I):
    w=weld(P); n=w.max()+1; F=w[I]
    A=sp.coo_matrix((np.ones(F.size*2),(np.r_[F[:,0],F[:,1],F[:,2],F[:,1],F[:,2],F[:,0]],np.r_[F[:,1],F[:,2],F[:,0],F[:,0],F[:,1],F[:,2]])),shape=(n,n)).tocsr()
    nc,lab=connected_components(A,directed=False); return w,F,A,nc,lab
def smooth(P,I,mask_fn=None,iters=10,lam=0.5,mu=-0.53,vmask=None):
    w,F,A,nc,lab=comps(P,I); n=w.max()+1
    Q=np.zeros((n,3)); np.add.at(Q,w,0); Q[w]=P
    A=(A>0).astype(float); deg=np.asarray(A.sum(1)).ravel(); deg[deg==0]=1
    m=np.ones(n) if vmask is None else vmask(Q)
    for it in range(iters):
        for f in (lam,mu):
            L=A@Q/deg[:,None]-Q; Q=Q+f*m[:,None]*L
    return Q[w]
