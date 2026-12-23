import numpy as np, sys, json
from scipy import ndimage as nd
from skimage import measure
from seg import masks
CFG=json.load(open('cfg.json'))
def panels(name):
    im,m,bg,mr=masks(name)
    m=nd.binary_erosion(m,iterations=2)
    P=[]
    for a,b in mr:
        sub=m[:,a:b]; rows=np.where(sub.any(1))[0]; cols=np.where(sub.any(0))[0]
        P.append(dict(a=a,b=b,ground=int(rows.max()),top=int(rows.min()),c=float(cols.min()+cols.max())/2+a))
    return im,m,P
def intervals(row):
    d=np.diff(np.r_[0,row.astype(int),0]); s=np.where(d==1)[0]; e=np.where(d==-1)[0]
    return list(zip(s,e))
def inflate(mask,win,k=1.0):
    d=nd.distance_transform_edt(mask); D=d.copy()
    for r in np.arange(3,d.max()+1,3):
        A=d>=r
        if not A.any(): break
        cov=nd.distance_transform_edt(~A)<=r
        D[cov&mask]=np.maximum(D[cov&mask],r)
    return np.sqrt(np.maximum(2*D*d-d*d,0))*k
def build(name,step=2.5):
    C=CFG.get(name,{}); im,m,P=panels(name)
    F,S=P[0],P[2]; H,W=m.shape
    Fm=np.zeros_like(m); Fm[:,F['a']:F['b']]=m[:,F['a']:F['b']]
    Sm=np.zeros_like(m); Sm[:,S['a']:S['b']]=m[:,S['a']:S['b']]
    win=C.get('win',41)
    tF=inflate(Fm,win,C.get('kz',1.0)); tS=inflate(Sm,win,C.get('kx',1.0))
    gF,gS,cF,cS=F['ground'],S['ground'],F['c'],S['c']
    top=min(F['top'],S['top'])
    ys=np.arange(0,max(gF,gS)-top+8,step)
    fx=np.where(Fm.any(0))[0]; sz=np.where(Sm.any(0))[0]
    xs=np.arange(fx.min()-cF-8,fx.max()-cF+8,step); zs=np.arange(sz.min()-cS-8,sz.max()-cS+8,step)
    X,Z=np.meshgrid(xs,zs,indexing='ij')
    xi=np.clip(np.round(xs+cF).astype(int),0,W-1); zi=np.clip(np.round(zs+cS).astype(int),0,W-1)
    occ=np.zeros((len(xs),len(ys),len(zs)),np.float32)
    for j,y in enumerate(ys):
        rf=int(round(gF-y)); rs=int(round(gS-y))
        if rf<0 or rs<0 or rf>=H or rs>=H: continue
        fi=[(a-cF,b-cF) for a,b in intervals(Fm[rf])]; si=[(a-cS,b-cS) for a,b in intervals(Sm[rs])]
        if not fi or not si: continue
        tFx=tF[rf,xi][:,None]; tSz=tS[rs,zi][None,:]
        sl=np.zeros_like(X,bool)
        for x0,x1 in fi:
            mi=(x0+x1)/2; inX=(X>=x0)&(X<=x1)&(np.abs(X-mi)<=tSz)
            for z0,z1 in si:
                mj=(z0+z1)/2; sl|=inX&(Z>=z0)&(Z<=z1)&(np.abs(Z-mj)<=tFx)
        occ[:,j,:]=sl
    occ=nd.gaussian_filter(occ,C.get('blur',1.2))
    occ=np.pad(occ,2)
    v,f,n,_=measure.marching_cubes(occ,0.5)
    v=(v-2)*step; v[:,0]+=xs[0]; v[:,1]+=ys[0]; v[:,2]+=zs[0]
    f=f[:,::-1].copy()
    np.savez(f'out/{name}_raw.npz',v=v,f=f,cF=cF,cS=cS,gF=gF,gS=gS)
    print(name,'faces',len(f),'bbox',v.min(0).round(),v.max(0).round())
    return v,f
if __name__=='__main__':
    for n in sys.argv[1:]: build(n)
