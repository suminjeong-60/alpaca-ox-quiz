import numpy as np, json, sys
from skimage import measure
from scipy import ndimage as nd
def rotm(r):
    rx,ry,rz=np.radians(r)
    Rx=np.array([[1,0,0],[0,np.cos(rx),-np.sin(rx)],[0,np.sin(rx),np.cos(rx)]])
    Ry=np.array([[np.cos(ry),0,np.sin(ry)],[0,1,0],[-np.sin(ry),0,np.cos(ry)]])
    Rz=np.array([[np.cos(rz),-np.sin(rz),0],[np.sin(rz),np.cos(rz),0],[0,0,1]])
    return Rz@Ry@Rx
def prim_sdf(p,P):
    t=P['t']
    if t=='part':
        dF,gF,cF,dS,gS,cS=P['_d']
        def samp(D,g,c,u,y):
            H,W=D.shape; col=np.clip(c+u,0,W-1.001); row=np.clip(g-y,0,H-1.001); c0=col.astype(int); r0=row.astype(int); fc=col-c0; fr=row-r0
            return D[r0,c0]*(1-fc)*(1-fr)+D[r0,c0+1]*fc*(1-fr)+D[r0+1,c0]*(1-fc)*fr+D[r0+1,c0+1]*fc*fr
        return np.maximum(samp(dF,gF,cF,p[...,0],p[...,1]),samp(dS,gS,cS,p[...,2],p[...,1]))-P.get('grow',0)
    if t=='ell':
        q=(p-np.array(P['c']))@rotm(P.get('rot',[0,0,0])); r=np.array(P['r'],float)
        k0=np.linalg.norm(q/r,axis=-1); k1=np.linalg.norm(q/(r*r),axis=-1)
        return k0*(k0-1)/np.maximum(k1,1e-9)
    if t=='cap':  # round cone a->b radii ra->rb, optional non-uniform scale around a
        a=np.array(P['a'],float); b=np.array(P['b'],float); sc=np.array(P.get('s',[1,1,1]),float)
        q=(p-a)/sc; ba=(b-a)/sc; L=np.linalg.norm(ba); u=ba/L
        h=np.clip(q@u/L,0,1); ra,rb=P['ra'],P['rb']
        d=np.linalg.norm(q-h[...,None]*ba,axis=-1)-(ra+(rb-ra)*h)
        return d*sc.min()
    if t=='tube':  # polyline of points with radii, optional scale
        pts=np.array(P['p'],float); rs=np.array(P['r'],float); sc=np.array(P.get('s',[1,1,1]),float); d=None
        for i in range(len(pts)-1):
            di=prim_sdf(p,{'t':'cap','a':pts[i],'b':pts[i+1],'ra':rs[i],'rb':rs[i+1],'s':sc})
            d=di if d is None else np.minimum(d,di)
        return d
def smin(a,b,k):
    if k<=0: return np.minimum(a,b)
    h=np.clip(0.5+0.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def mirror(prims):
    out=[]
    for P in prims:
        out.append(P)
        if P.get('mirror'):
            Q=json.loads(json.dumps(P)); Q.pop('mirror')
            for key in ('c','a','b'):
                if key in Q: Q[key][0]=-Q[key][0]
            if 'p' in Q: Q['p']=[[-x,y,z] for x,y,z in Q['p']]
            if 'rot' in Q: Q['rot']=[Q['rot'][0],-Q['rot'][1],-Q['rot'][2]]
            if 'bone' in Q: Q['bone']={'FL':'FR','BL':'BR','WL':'WR'}.get(Q['bone'],Q['bone'])
            out.append(Q)
    return out
def part_mask(im,rule):
    r,g,b=im[...,0],im[...,1],im[...,2]
    if rule=='orange': return (r>185)&(g>100)&(g<215)&(b<125)&(r-b>90)
    if rule=='dark': return im.mean(2)<80
    if rule=='brown': return (im.mean(2)<120)&(r>g)
    raise ValueError(rule)
_cache={}
def prep_parts(prims,name):
    from seg import masks
    if name not in _cache: _cache[name]=masks(name)
    im,m,bg,mr=_cache[name]
    for P in prims:
        if P['t']!='part': continue
        pm=part_mask(im,P['rule'])&m
        out=[]
        for k,box in ((0,P['fbox']),(2,P['sbox'])):
            a,b=mr[k]; sub=m[:,a:b]; rows=np.where(sub.any(1))[0]; cols=np.where(sub.any(0))[0]; g=float(rows.max())-2; c=float(cols.min()+cols.max())/2+a
            u0,u1,y0,y1=box  # in model units (u = x for front, z for side)
            sel=np.zeros_like(pm); r0=int(g-y1); r1=int(g-y0); c0=int(c+u0); c1=int(c+u1); sel[r0:r1,c0:c1]=True
            q=nd.binary_opening(pm&sel,iterations=1); q=nd.binary_fill_holes(nd.binary_closing(q,iterations=2))
            D=nd.distance_transform_edt(~q)-nd.distance_transform_edt(q)
            out+= [D,g,c]
        P['_d']=tuple(out)
def build(spec,step=2.5,name_=None):
    prims=mirror(spec['prims'])
    if any(P['t']=='part' for P in prims): prep_parts(prims,name_)
    lo=np.array(spec['lo'],float); hi=np.array(spec['hi'],float)
    xs=np.arange(lo[0],hi[0]+step,step); ys=np.arange(lo[1],hi[1]+step,step); zs=np.arange(lo[2],hi[2]+step,step)
    G=np.stack(np.meshgrid(xs,ys,zs,indexing='ij'),-1)
    d=None
    for P in prims:
        di=prim_sdf(G,P)
        if P.get('sub'): d=-smin(-d,di,P.get('k',8)); continue  # carve (hollow ear)
        d=di if d is None else smin(d,di,P.get('k',spec.get('k',15)))
    d=d-spec.get('dilate',0)
    if spec.get('blur',6)>0: d=nd.gaussian_filter(d,spec.get('blur',6)/step)  # rounds creases between parts
    d=np.maximum(d,-G[...,1]+spec.get('floor',-1e9))  # flat cut at floor
    if spec.get('carve',False) and name_ is not None:
        from seg import masks
        im,m,bg,mr=masks(name_)
        def panel(k):
            a,b=mr[k]; sub=m[:,a:b]; rows=np.where(sub.any(1))[0]; cols=np.where(sub.any(0))[0]
            return float(rows.max())-2,float(cols.min()+cols.max())/2+a
        sd=nd.distance_transform_edt(~m)-nd.distance_transform_edt(m)
        def samp(g,c,u,yv):
            H,W=m.shape; col=np.clip(np.round(c+u).astype(int),0,W-1); row=np.clip(np.round(g-yv).astype(int),0,H-1)
            return sd[row,col]
        gF,cF=panel(0); gS,cS=panel(2)
        dh=np.maximum(samp(gF,cF,G[...,0],G[...,1]),samp(gS,cS,G[...,2],G[...,1]))
        kk=spec.get('carve_k',14.0); a_=d; b_=dh-spec.get('carve_margin',1.0)
        h_=np.clip(0.5-0.5*(b_-a_)/kk,0,1); d=b_*(1-h_)+a_*h_+kk*h_*(1-h_)
    v,f,n,_=measure.marching_cubes(d,0.0,spacing=(step,step,step))
    v=v+lo; f=f.copy()
    if spec.get('warp',False) and name_ is not None:
        from seg import masks
        import warp
        im,m,bg,mr=masks(name_); H,W=m.shape
        for k,axis in ((0,0),(2,2),(0,0),(2,2)):
            a,b=mr[k]; sub=m[:,a:b]; rows=np.where(sub.any(1))[0]; cols=np.where(sub.any(0))[0]
            g=float(rows.max())-2; c=float(cols.min()+cols.max())/2+a
            mk=np.zeros_like(m); mk[:,a:b]=m[:,a:b]
            v,_=warp.warp_axis(v,f,mk,g,c,axis,H,W)
    # per-vertex bone weights from primitive distances
    names=['root','head','FL','FR','BL','BR','tail','WL','WR']
    D=np.stack([prim_sdf(v,P) for P in prims],1)
    bones=np.array([names.index(P.get('bone','root')) for P in prims])
    return v,f,D,bones,prims
if __name__=='__main__':
    name=sys.argv[1]; spec=json.load(open(f'spec/{name}.json'))
    v,f,D,bones,prims=build(spec,name_=name)
    np.savez(f'out/{name}_raw.npz',v=v,f=f,D=D,bones=bones)
    print(name,len(f),v.min(0).round(),v.max(0).round())
