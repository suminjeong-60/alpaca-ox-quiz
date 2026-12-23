import numpy as np, json, sys, io, struct
from PIL import Image
from scipy import ndimage as nd
import fast_simplification as fs, xatlas
from rast import raster, vnormals
from seg import masks
import sdf, os
SHARP=float(os.environ.get('SHARP','6'))
BACKSPLIT=[]
TUBEPAINT=None
EARPAINT=False
SOLE=None
MUZZLE=False
LEGCLEAN=None
MZ=(0.15,0.5)
BONEGATE=None
TOPG=None
CROWN=None
TOPPLATE=None
COPYBONE=None
DESPECKLE=None
DESPECKLE_=None
PARTPAINT=None
EYES=None
FRONTPATCH=None
FRONTGATE=None
EXT=None
SIDEGATE=0.8
HEADGATE=None
NAMES=['root','head','FL','FR','BL','BR','tail','WL','WR']
def simplify(v,f,n):
    r=1-n/len(f); v2,f2=fs.simplify(v.astype(np.float32),f.astype(np.int32),target_reduction=max(0,r)); return v2.astype(np.float64),f2.astype(np.int64)
def smooth_normals(v,f):
    n=np.zeros_like(v); fn=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]])
    for k in range(3): np.add.at(n,f[:,k],fn)
    return n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-12)
def refs(name):
    im,m,bg,mr=masks(name)
    m2=nd.binary_erosion(m,iterations=int(os.environ.get('ERODE','8')))
    # extend foreground colours outward so slightly-off projections don't pick background
    idx=nd.distance_transform_edt(~m2,return_distances=False,return_indices=True)
    ext=im[idx[0],idx[1]]
    # facial features (eyes, nose, mouth lines): clearly darker than their surroundings
    global FEAT
    L=ext.astype(float)@np.array([.3,.59,.11]); FEAT=np.clip((nd.gaussian_filter(L,8)-L-15)/20,0,1)
    FEAT=nd.grey_dilation(FEAT,size=5)*m2
    P=[]
    for a,b in mr:
        sub=m[:,a:b]; rows=np.where(sub.any(1))[0]; cols=np.where(sub.any(0))[0]
        P.append(dict(g=float(rows.max())-2,c=float(cols.min()+cols.max())/2+a))
    return ext,m2,P
def bilin(im,x,y):
    H,W=im.shape[:2]; x=np.clip(x,0,W-1.001); y=np.clip(y,0,H-1.001); x0=x.astype(int); y0=y.astype(int); fx=(x-x0)[:,None]; fy=(y-y0)[:,None]
    return im[y0,x0]*(1-fx)*(1-fy)+im[y0,x0+1]*fx*(1-fy)+im[y0+1,x0]*(1-fx)*fy+im[y0+1,x0+1]*fx*fy
def views(P):
    # (name, panel, image-x of point, camera direction pointing from model to camera)
    return [('front',P[0],lambda p:P[0]['c']+p[:,0],np.array([0,0,1.0])),
            ('left',P[1],lambda p:P[1]['c']-p[:,2],np.array([1.0,0,0])),
            ('right',P[2],lambda p:P[2]['c']+p[:,2],np.array([-1.0,0,0])),
            ('back',P[3],lambda p:P[3]['c']-p[:,0],np.array([0,0,-1.0]))]
def bake_one(v,f,ext,mk,P,T,FACE=None,LM=None,PRIMS=None,EXCL=None):
    vm,ft,uv=xatlas.parametrize(v.astype(np.float32),f.astype(np.uint32))
    V=v[vm]; F=ft.astype(np.int64); N=smooth_normals(v,f)[vm]
    su=uv[:,0]*T; sv=uv[:,1]*T
    zb,tid,b0,b1=raster(su.astype(np.float64),sv.astype(np.float64),np.zeros(len(V)),F,T,T)
    cov=tid>=0; t=tid[cov]; w0=b0[cov]; w1=b1[cov]; w2=1-w0-w1
    A,B,C=F[t,0],F[t,1],F[t,2]
    pos=V[A]*w0[:,None]+V[B]*w1[:,None]+V[C]*w2[:,None]
    nrm=N[A]*w0[:,None]+N[B]*w1[:,None]+N[C]*w2[:,None]; nrm/=np.linalg.norm(nrm,axis=1,keepdims=True)+1e-9
    WL=[]; CL=[]; CF=[]
    tb=None
    if PRIMS is not None:
        Jv,Wv_=weights(V,PRIMS); vb=Jv[:,0]
        tb=np.where(w0>=np.maximum(w1,w2),vb[A],np.where(w1>=w2,vb[B],vb[C]))
    H,W=mk.shape; DIN=nd.distance_transform_edt(mk); DOUT=nd.distance_transform_edt(~mk)
    facingF=np.clip(nrm[:,2],0,1)
    # parts painted front/back by side: their back half takes only the back picture, their front half never takes it
    split=np.zeros(len(pos),bool); facef=nrm[:,2].copy()
    if BACKSPLIT and PRIMS is not None:
        names=[Pr.get('name') for Pr in PRIMS]
        for s0 in range(0,len(pos),250000):
            D=np.stack([sdf.prim_sdf(pos[s0:s0+250000],Pr) for Pr in PRIMS],1)
            own=np.array([n in BACKSPLIT for n in names])
            split[s0:s0+250000]=(D[:,own].min(1)<=D[:,~own].min(1)+2)&(D[:,own].min(1)<6)
            # the part's own front: its flat face that points most toward the front picture
            oi=np.where(own)[0]; near=oi[np.argmin(D[:,own],1)]
            for i in oi:
                ax=sdf.rotm(PRIMS[i].get('rot',[0,0,0]))[:,2]; ax=ax if ax[2]>=0 else -ax
                sel_=near==i; facef[s0:s0+250000][sel_]=nrm[s0:s0+250000][sel_]@ax
    for k,(nm,pp,fx,dirv) in enumerate(views(P)):
        # depth buffer in image pixels
        sx=fx(V); sy=pp['g']-V[:,1]; depth=-(V@dirv)
        zbv,_,_,_=raster(sx.astype(np.float64),sy.astype(np.float64),depth.astype(np.float64),F,W,H)
        zbv=nd.minimum_filter(np.where(np.isfinite(zbv),zbv,1e9),size=3)
        px=fx(pos); py=pp['g']-pos[:,1]; dp=-(pos@dirv)
        ix=np.clip(px.astype(int),0,W-1); iy=np.clip(py.astype(int),0,H-1)
        vis=dp<=zbv[iy,ix]+4.0
        facing=np.clip(nrm@dirv,0,1); FM=float(os.environ.get('FACEMIN','0.35')); facing=np.where(facing<FM,0,facing)  # grazing views stretch the picture into streaks; leave those to fill
        inside=np.clip((DIN[iy,ix]-5)/12,0,1)
        w=np.where(vis,facing**SHARP,0)*inside
        CF.append(np.where(vis,facing,0)*inside)
        if nm=='front': w=w*float(os.environ.get('FRONTB','1'))
        if nm=='front' and LM:
            for (q,R) in LM: w=w*(1+60*np.exp(-np.sum((pos-q)**2,1)/(R*R))*np.clip((facing-0.55)/0.2,0,1))  # only where the front picture sees the eye squarely
        if tb is not None:
            for bn,vl in (EXCL or {}).items():
                sel=tb==NAMES.index(bn)
                if nm in vl: w=w*(~sel); CF[-1]=CF[-1]*(~sel)
                elif nm in ('left','right'):  # planar side projection for this part: each half takes its side picture
                    side=np.clip(pos[:,0]/15+0.5,0,1) if nm=='left' else np.clip(-pos[:,0]/15+0.5,0,1)
                    ins_t=np.clip(1-DOUT[iy,ix]/12,0,1)  # extended colours are fine for a planar wrap
                    cs=bilin(ext,px,py); Ls=cs@np.array([.3,.59,.11]); hit=sel&(side>0.5)&(ins_t>0.5)
                    p25=np.percentile(Ls[hit],25) if hit.sum()>100 else 0
                    okc=np.clip(1-(p25-50-Ls)/20,0,1)  # much darker than the part itself = another part (a leg) behind it in the picture
                    w=np.where(sel,side*ins_t*okc,w); CF[-1]=np.where(sel,side*ins_t*okc,CF[-1])
        # a face feature is painted from one picture only: the front where it faces the front, the others elsewhere
        fsm=bilin(FEAT[...,None],px,py)[:,0]
        if nm=='front': gate=np.clip((0.6-facing)/0.2,0,1)
        else: gate=np.clip((facingF-0.25)/0.2,0,1)
        w=w*(1-0.98*fsm*gate)
        # a surface that faces the front squarely is never painted from a side picture: there the side picture
        # shows whatever lies in front of it (an arm, the chest) stretched sideways
        if nm in ('left','right'):
            thr=np.full(len(pos),SIDEGATE) if (HEADGATE is None or tb is None) else np.where(tb==1,HEADGATE,SIDEGATE)
            if TOPG is not None: g2_=np.maximum(np.clip((TOPG-nrm[:,1])/0.15,0,1),(tb!=0) if tb is not None else 0); w=w*g2_; CF[-1]=CF[-1]*g2_
            if BONEGATE and tb is not None:
                for bn_,th_ in BONEGATE.items(): thr=np.where(tb==NAMES.index(bn_),th_,thr)
            g_=np.clip((thr-facingF)/0.2,0,1); w=w*g_; CF[-1]=CF[-1]*g_
        if nm=='front' and FRONTGATE and tb is not None:  # lower body sides: the front picture shows the thighs there, the side picture the belly
            fg=FRONTGATE; g_=1-np.isin(tb,fg.get('bones',[0]))*(pos[:,1]<fg.get('ymax',230))*np.clip((np.abs(nrm[:,0])-fg.get('nx',0.55))/0.15,0,1); w=w*g_; CF[-1]=CF[-1]*g_
        if split.any():
            back=split&(facef<0)
            if nm=='back': w=np.where(split&~back,0,w)
            else: w=np.where(back,0,w); CF[-1]=np.where(back,0,CF[-1])
        for vm_ in (SPEC_.get('viewmask',[]) if 'SPEC_' in globals() else []):  # boxes a picture must not paint (e.g. the tail drawn over the rump in the back view)
            if nm!=vm_['view']: continue
            b_=vm_['box']; m_=(pos[:,0]>=b_[0])&(pos[:,0]<=b_[1])&(pos[:,1]>=b_[2])&(pos[:,1]<=b_[3])&(pos[:,2]>=b_[4])&(pos[:,2]<=b_[5])
            if tb is not None and vm_.get('bones') is not None: m_=m_&np.isin(tb,vm_['bones'])
            w=np.where(m_,0,w); CF[-1]=np.where(m_,0,CF[-1])
        WL.append(w); CL.append(bilin(ext,px,py))
    CFm=np.stack(CF,1).max(1); conf=np.clip((CFm-0.2)/0.3,0,1)
    srcw=np.clip((CFm-0.7)/0.1,0,1)  # only squarely seen spots lend their colour to the fill (edges carry rim shading)
    Wv=np.stack(WL,1); conf=conf*np.clip(Wv.max(1)/1e-3,0,1); srcw=srcw*np.clip(Wv.max(1)/1e-3,0,1); ws=conf; Wm=Wv.max(1,keepdims=True)  # no usable picture = fill, never black
    if os.environ.get('GAIN','0')=='1':
        ref=0
        for i in range(1,len(CL)):
            both=(Wv[:,0]>0.05)&(Wv[:,i]>0.05)
            if i==3: both=((Wv[:,1]>0.05)|(Wv[:,2]>0.05))&(Wv[:,3]>0.05)
            if both.sum()<200: continue
            src=CL[i][both]; dst=CL[0][both] if i<3 else np.where((Wv[both,1]>Wv[both,2])[:,None],CL[1][both],CL[2][both])
            g=np.clip(np.median(dst,0)/np.maximum(np.median(src,0),1),0.85,1.18); CL[i]=CL[i]*g
            print('gain',i,g.round(3))
    if os.environ.get('GAIN','0')=='2':  # match each picture to the front one separately for light fur and dark fur
        lw_=np.array([.3,.59,.11]); L0=CL[0]@lw_; thr_=float(SPEC_.get('tonesplit',170)) if 'SPEC_' in globals() else 170
        for i in range(1,len(CL)):
            both=(Wv[:,0]>0.03)&(Wv[:,i]>0.03)
            if both.sum()<300: continue
            Li=CL[i]@lw_; out_=CL[i].copy()
            for lo_,hi_ in ((thr_,999),(-1,thr_)):
                mb=both&(L0>lo_)&(L0<=hi_)&(Li>lo_-25)&(Li<=hi_+25)
                if mb.sum()<150: continue
                g=np.clip(np.median(CL[0][mb],0)/np.maximum(np.median(CL[i][mb],0),1),0.8,1.25)
                sel_=(Li>lo_)&(Li<=hi_) if lo_>=0 else (Li<=hi_)
                tr_=np.clip((Li-thr_)/20+0.5,0,1)[:,None] if lo_>=0 else np.clip((thr_-Li)/20+0.5,0,1)[:,None]
                out_=out_*(1-tr_)+CL[i]*g*tr_; print('tone',i,lo_,hi_,g.round(3))
            CL[i]=out_
    Ws=(Wv/np.maximum(Wm,1e-9))**float(os.environ.get('SEAM','3'))*Wv  # the best view dominates; others only where nearly as good
    col=sum(CL[i]*Ws[:,i:i+1] for i in range(len(CL)))/np.maximum(Ws.sum(1),1e-12)[:,None]
    if os.environ.get('DBG')=='1':
        pal=np.array([[255,0,0],[0,200,0],[0,0,255],[255,255,0]],float); col=pal[Wv.argmax(1)]*(Wv.max(1)>0)[:,None]
    if os.environ.get('DBGS'):
        L_=col@np.array([.3,.59,.11]); s_=srcw>0.5; print('src',s_.sum(),'dark',(L_[s_]<170).sum(), 'Wsum min',Ws.sum(1)[s_].min(), 'cfm',CFm[s_&(L_<170)][:10], 'Wv',Wv[s_&(L_<170)][:3], 'CL',[c[s_&(L_<170)][:2] for c in CL])
    # fill weakly-seen texels with the colour of the nearest squarely-seen spot (no smearing of edge colours)
    from scipy.spatial import cKDTree
    src=srcw>0.5; fill=col.copy(); need=conf<0.999
    if src.sum()>50 and need.any():
        groups=[(np.ones(len(pos),bool),np.ones(len(pos),bool))]
        if tb is not None:  # take the colour from the same body part when it has enough well-seen spots (arm from arm, not belly)
            groups=[]; rest=np.zeros(len(pos),bool)
            gid=tb.astype(int).copy()
            named=[i for i,Pr in enumerate(PRIMS) if Pr.get('name')]
            if named:  # a named part (an ear) is its own colour group, apart from the rest of its bone
                for s0 in range(0,len(pos),250000):
                    D=np.stack([sdf.prim_sdf(pos[s0:s0+250000],Pr) for Pr in PRIMS],1); near=D.argmin(1)
                    nm_=np.array([hash(PRIMS[i].get('name'))%1000+100 if PRIMS[i].get('name') else -1 for i in near])
                    gid[s0:s0+250000]=np.where(nm_>0,nm_,gid[s0:s0+250000])
            for bb in np.unique(gid):
                g=gid==bb
                if (src&g).sum()>400: groups.append((g,g))
                else: rest|=g
            if rest.any(): groups.append((rest,np.ones(len(pos),bool)))
        for tgt,pool in groups:
            q=need&tgt; s_=src&pool
            if not q.any() or s_.sum()<10: continue
            sp=pos[s_][::4]; sc=col[s_][::4]; tree=cKDTree(sp)
            d,ii=tree.query(pos[q],k=8); wt=1/(d+2.0); wt/=wt.sum(1,keepdims=True)
            fill[q]=(sc[ii]*wt[...,None]).sum(1)
    # a view that is not fully trusted may not darken the surface: such dark marks are outlines or shadows
    # of parts that cover this spot in the picture but not on the model
    lum=lambda c:c@np.array([0.3,0.59,0.11])
    dark=np.clip((lum(fill)*0.9-lum(col))/(0.1*lum(fill)+1e-6),0,1)*(conf<0.95)
    a=(conf*(1-dark))[:,None]; fin=col*a+fill*(1-a)
    if os.environ.get('DBG')=='conf': fin=np.repeat(conf[:,None]*255,3,1)
    if os.environ.get('DBG')=='fill': fin=fill
    if TUBEPAINT and PRIMS is not None:  # coiled body: scale pattern from a clean patch, cream belly underneath, no projection streaks
        ids=TUBEPAINT['prims']; idx_=[i for i,Pr in enumerate(PRIMS) if Pr.get('name') in ids]
        if idx_:
            D=np.stack([sdf.prim_sdf(pos,Pr) for Pr in PRIMS],1); near=D.argmin(1); sel=np.isin(near,idx_)
            pt=TUBEPAINT['patch']; ph,pw=pt.shape[:2]
            def samp(u,v):
                u=np.mod(u,2*pw); v=np.mod(v,2*ph); u=np.where(u>=pw,2*pw-1-u,u); v=np.where(v>=ph,2*ph-1-v,v)
                return pt[v.astype(int).clip(0,ph-1),u.astype(int).clip(0,pw-1)]
            P_=pos[sel]; n_=np.abs(nrm[sel])**4; n_/=n_.sum(1,keepdims=True)
            c=samp(P_[:,0],P_[:,2])*n_[:,1:2]+samp(P_[:,2],-P_[:,1])*n_[:,0:1]+samp(P_[:,0],-P_[:,1])*n_[:,2:3]
            bel=np.clip((-nrm[sel,1]-0.55)/0.2,0,1)[:,None]
            fin[sel]=c*(1-bel)+np.array(TUBEPAINT['belly'],float)*bel
            # crease shade where one loop lies against another, so the loops read apart even without lighting
            def field(q): return np.min(np.stack([sdf.prim_sdf(q,Pr) for Pr in PRIMS],1),1)
            ao=np.ones(sel.sum())
            for h in (12,24,40):
                ao=np.minimum(ao,np.clip(field(P_+nrm[sel]*h)/(h*0.9),0,1))
            fin[sel]=fin[sel]*(0.55+0.45*ao[:,None])
    if EARPAINT and PRIMS is not None:  # ears: cream inner ear framed by a rim of fur colour, the same from every side
        idx_=[i for i,Pr in enumerate(PRIMS) if Pr.get('name')=='ear']
        if idx_:
            D=np.stack([sdf.prim_sdf(pos,Pr) for Pr in PRIMS],1); near=D.argmin(1); De=D[:,idx_].min(1); oth=[i for i in range(D.shape[1]) if i not in idx_]; Do=D[:,oth].min(1) if oth else np.full(len(pos),1e9)
            near=np.where(De<=Do,np.array(idx_)[D[:,idx_].argmin(1)],near); sel=(De<14)&(Do-De>-12); bw=np.clip((Do-De+12)/24,0,1)*np.clip((14-De)/8,0,1)  # soft blend where the ear meets the head
            inner=np.zeros(len(pos)); fr=np.zeros(len(pos))
            for i in idx_:
                Pr=PRIMS[i]; m_=sel&(near==i); q=pos[m_]
                if Pr['t']=='ell':
                    R=sdf.rotm(Pr.get('rot',[0,0,0])); l=(q-np.array(Pr['c']))@R/np.array(Pr['r'],float)
                    if R[2,2]<0: l[:,2]*=-1
                    sx,sy,sf=l[:,0],l[:,1],l[:,2]
                    ins=1-np.sqrt((sx/0.74)**2+((sy+0.04)/0.84)**2)
                else:
                    a=np.array(Pr['a'],float); bb=np.array(Pr['b'],float); u=(bb-a)/np.linalg.norm(bb-a); L=np.linalg.norm(bb-a)
                    wv=np.array([0,0,1.0])-u*u[2]; wv/=np.linalg.norm(wv); sv=np.cross(u,wv)
                    t=np.clip((q-a)@u/L,0,1); rad=Pr['ra']+(Pr['rb']-Pr['ra'])*t; rad=rad*np.array(Pr.get('s',[1,1,1]))[2]
                    sx=(q-a)@sv/rad; sf=(q-a)@wv/rad
                    EI_=(SPEC_.get('earinner') or [0.62,0.04,0.88]); wd_=(EI_[0]*(1-t)+EI_[1])*(np.sqrt(np.clip((t-EARB[0])/EARB[1],0,1)) if EARB else 1); ins=(wd_-np.abs(sx))/0.2*np.clip((EI_[2]-t)/0.1,0,1)
                fr[m_]=sf; inner[m_]=np.clip(ins/0.1,0,1)*(np.clip((sf+0.35)/0.2,0,1) if Pr.get('cup') else np.clip((sf-(0.05 if Pr['t']=='ell' else 0.15))/0.18,0,1))
            src=fin[sel]; lw=np.array([.3,.59,.11]); Ls=src@lw
            cream=np.median(src[(fr[sel]>0.4)&(Ls>np.percentile(Ls,70))],0) if ((fr[sel]>0.4)&(Ls>np.percentile(Ls,70))).sum()>50 else np.percentile(src,90,axis=0)
            back=(fr[sel]<-0.2)&(bw[sel]>0.9); rimc=np.median(src[back],0) if back.sum()>50 else np.percentile(src,30,axis=0)
            ring_=(De>16)&(De<34)&(nrm[:,2]<0.2)&((tb==1) if tb is not None else True)
            if SPEC_.get('earrimhead') and ring_.sum()>100: rimc=np.median(fin[ring_],0)  # ear back the same grey as the head around it
            if SPEC_.get('earcol'): cream=np.array(SPEC_['earcol']['inner'],float); rimc=np.array(SPEC_['earcol']['rim'],float)  # fixed colours (pink inner ear)
            a_=inner[sel][:,None]; q_=pos[sel]; rng_=np.random.default_rng(7); nz=np.zeros(len(q_))
            for k_ in range(24):  # fine fur-like variation so the ear is not a flat colour
                d_=rng_.normal(size=3); d_/=np.linalg.norm(d_); f_=rng_.uniform(0.15,0.9); nz+=np.sin(q_@d_*f_+rng_.uniform(0,6.3))/(1+f_*2)
            nz=nz/np.abs(nz).max(); bw_=bw[sel][:,None]; fin[sel]=((cream*a_+rimc*(1-a_))*(1+0.07*nz[:,None]))*bw_+fin[sel]*(1-bw_)
    if MUZZLE and PRIMS is not None:  # muzzle front straight from the front picture (one source, so no seams); sides keep the side pictures
        im_=[i for i,Pr in enumerate(PRIMS) if Pr.get('name')=='muzzle']
        if im_:
            D=np.stack([sdf.prim_sdf(pos,Pr) for Pr in PRIMS],1); Dm=D[:,im_].min(1); Do=np.delete(D,im_,1).min(1)
            wr=np.clip((Do-Dm+18)/26,0,1)*np.clip((nrm[:,2]-MZ[0])/(MZ[1]-MZ[0]),0,1)
            cs=bilin(EXT,P[0]['c']+pos[:,0],P[0]['g']-pos[:,1]); a_=wr[:,None]; fin=fin*(1-a_)+cs*a_
    if LEGCLEAN and tb is not None:  # dark slivers on the legs (another part's colour): use the leg's own colour
        lw=np.array([.3,.59,.11])
        LEGY=float(SPEC_.get('legy',80)) if 'SPEC_' in globals() else 80.0
        for bn in LEGCLEAN:
            sel=(tb==NAMES.index(bn))&(pos[:,1]>8)&(pos[:,1]<LEGY)
            if sel.sum()<100: continue
            L=fin[sel]@lw; med=np.median(fin[sel][L>np.percentile(L,50)],0); Lm=med@lw
            toe=(pos[sel][:,1]<36)&(nrm[sel][:,2]>0.45)  # toe lines on the front of the paw stay
            yy=pos[sel][:,1]; a_=(np.clip((0.82*Lm-L)/(0.12*Lm),0,1)*(~toe)*np.clip((LEGY-yy)/14,0,1))[:,None]; fin[sel]=fin[sel]*(1-a_)+med*a_
    if CROWN and tb is not None:  # crown: one dark centre stripe with a cream stripe each side, unbroken from forehead to the back of the head
        hd=(tb==1)&(nrm[:,1]>0.25)
        if hd.sum()>100:
            lw=np.array([.3,.59,.11]); Lh=fin[hd]@lw
            dark=np.median(fin[hd][Lh<np.percentile(Lh,8)],0); cream=np.median(fin[hd][Lh>np.percentile(Lh,92)],0); base=np.median(fin[hd][(Lh>np.percentile(Lh,35))&(Lh<np.percentile(Lh,65))],0)
            ax_=np.abs(pos[:,0]); w1=CROWN.get('dark',13); w2=CROWN.get('cream',32)
            if 'yend' in CROWN:  # on the forehead the stripes narrow to a point between the eyes
                ws_=np.where(nrm[:,2]>0.25,np.clip((pos[:,1]-CROWN['yend'])/(CROWN['y']-CROWN['yend']),0.0,1),1); ax_=ax_/np.maximum(ws_,0.12)
            col_=np.where((ax_<w1)[:,None],dark,np.where((ax_<w2)[:,None],cream,base))
            for ww_,ca,cb in ((w1,dark,cream),(w2,cream,base)):
                t_=np.clip((ax_-(ww_-5))/10,0,1)[:,None]; near_=(np.abs(ax_-ww_)<5)[:,None]; col_=np.where(near_,ca*(1-t_)+cb*t_,col_)
            rng_=np.random.default_rng(9); nz=np.zeros(len(pos))
            for k_ in range(20):
                d_=rng_.normal(size=3); d_/=np.linalg.norm(d_); f_=rng_.uniform(0.3,1.2); nz+=np.sin(pos@d_*f_+rng_.uniform(0,6.3))/(1+f_*2)
            col_=col_*(1+0.07*(nz/np.abs(nz).max()))[:,None]
            a_=np.clip((nrm[:,1]-0.3)/0.3,0,1)*(tb==1)*np.clip((pos[:,1]-CROWN.get('y',380))/20,0,1)
            if 'yend' in CROWN:
                fr_=(tb==1)*(nrm[:,2]>0.25)*np.clip((pos[:,1]-CROWN['yend'])/12,0,1)*(ax_<w2+8); a_=np.maximum(a_,fr_)
            a_=a_[:,None]
            fin=fin*(1-a_)+col_*a_
    if TOPPLATE is not None:  # one top plate seen the same from every side (turtle shell)
        ny0=TOPPLATE.get('ny',0.84); yy0=TOPPLATE.get('ys',350)
        xs_=np.arange(-12,13,3.0); cs_=np.median(bilin(EXT,P[0]['c']+xs_,P[0]['g']-np.full(len(xs_),float(yy0))),0)
        rng_=np.random.default_rng(11); nz=np.zeros(len(pos))
        for k_ in range(20):
            d_=rng_.normal(size=3); d_/=np.linalg.norm(d_); f_=rng_.uniform(0.3,1.2); nz+=np.sin(pos@d_*f_+rng_.uniform(0,6.3))/(1+f_*2)
        if 'hx' in TOPPLATE:  # plate shape seen from above (an oval), so its edge reads as a curve from the side
            ee=np.sqrt((pos[:,0]/TOPPLATE['hx'])**2+((pos[:,2]-TOPPLATE.get('zc',0))/TOPPLATE['hz'])**2)
            a_=(np.clip((1-ee)/0.08,0,1)*(nrm[:,1]>0.2)*(pos[:,1]>TOPPLATE.get('ymin',250))*((tb==0) if tb is not None else 1))[:,None]
        else:
            a_=(np.clip((nrm[:,1]-ny0)/TOPPLATE.get('soft',0.04),0,1)*(pos[:,1]>TOPPLATE.get('ymin',250))*((tb==0) if tb is not None else 1))[:,None]
        fin=fin*(1-a_)+(cs_*(1+0.06*(nz/np.abs(nz).max()))[:,None])*a_
    def snoise(q,seed=5,lo=0.15,hi=0.9):
        rng_=np.random.default_rng(seed); nz=np.zeros(len(q))
        for k_ in range(24):
            d_=rng_.normal(size=3); d_/=np.linalg.norm(d_); f_=rng_.uniform(lo,hi); nz+=np.sin(q@d_*f_+rng_.uniform(0,6.3))/(1+f_*2)
        return nz/(np.abs(nz).max()+1e-9)
    if COPYBONE and tb is not None:  # small part painted with another part's colour (turtle tail = leg green)
        for dst,srcb in COPYBONE.items():
            sd=tb==NAMES.index(dst); ss=tb==NAMES.index(srcb)
            if sd.any() and ss.sum()>50:
                med=np.median(fin[ss],0); fin[sd]=med*(1+0.05*snoise(pos[sd],5))[:,None]
    for DESPECKLE in ((DESPECKLE_ if isinstance(DESPECKLE_,list) else [DESPECKLE_]) if (DESPECKLE_ and tb is not None) else []):  # small marks inside big colour areas: take the middle colour of the spot's neighbours
        sel=np.isin(tb,DESPECKLE.get('bones',[0]))&(pos[:,1]>DESPECKLE.get('ymin',0))&(pos[:,1]<DESPECKLE.get('ymax',1e9))&(nrm[:,2]<DESPECKLE.get('nzmax',2))
        if sel.sum()>100:
            q=pos[sel]; st_=DESPECKLE.get('stride',1); qs=q[::st_]; tr=cKDTree(qs); out=fin[sel].copy(); src_=fin[sel][::st_]
            for s0 in range(0,len(q),40000):
                dd_,ii=tr.query(q[s0:s0+40000],k=DESPECKLE.get('k',48),distance_upper_bound=DESPECKLE.get('r',14)); ok_=ii<len(qs); ii=np.where(ok_,ii,0)
                G_=src_[ii].astype(float); G_[~ok_]=np.nan; med=np.nanmedian(G_,1); bad=~np.isfinite(med).all(1); med[bad]=out[s0:s0+40000][bad]
                out[s0:s0+40000]=med
            fin[sel]=out
            if DESPECKLE.get('fur'): conf=np.where(sel,conf*0.15,conf)
    MAJ=SPEC_.get('majority') if 'SPEC_' in globals() else None
    if MAJ and tb is not None:  # two-tone fur: each spot takes the tone (light/dark) most of its neighbours have, so thin lines and islands go away
        from scipy.spatial import cKDTree as _KD
        lw_=np.array([.3,.59,.11]); sel=np.isin(tb,MAJ.get('bones',[0,1,2,3,4,5,6]))&(pos[:,1]>MAJ.get('ymin',-1e9))&(pos[:,1]<MAJ.get('ymax',1e9))
        q=pos[sel]; L_=fin[sel]@lw_; lt=L_>MAJ['thr']; tr=_KD(q)
        for _ in range(MAJ.get('iters',2)):
            nl=lt.copy()
            for s0 in range(0,len(q),40000):
                _,ii=tr.query(q[s0:s0+40000],k=MAJ.get('k',60),distance_upper_bound=MAJ.get('r',16)); ok=ii<len(q); ii=np.where(ok,ii,0)
                fr=(lt[ii]&ok).sum(1)/np.maximum(ok.sum(1),1); nl[s0:s0+40000]=np.where(fr>0.6,True,np.where(fr<0.4,False,lt[s0:s0+40000]))
            lt=nl
        cur=fin[sel]; Lc=cur@lw_; wc=np.median(cur[(Lc>MAJ['thr'])&lt],0); dc=np.median(cur[(Lc<=MAJ['thr'])&~lt],0)
        nz=(1+0.05*snoise(q,29))[:,None]
        fix_l=lt&(Lc<=MAJ['thr']); fix_d=(~lt)&(Lc>MAJ['thr'])
        cur=np.where(fix_l[:,None],wc*nz,cur); cur=np.where(fix_d[:,None],dc*nz,cur); fin[sel]=cur
    LF=SPEC_.get('lightfill') if 'SPEC_' in globals() else None
    for LF_ in (LF or []):  # narrow gaps of dark fur between light fur (chest bib and side ruff): close them with the light colour
        if tb is None: break
        lw_=np.array([.3,.59,.11]); b_=LF_.get('box',[-1e9,1e9,-1e9,1e9,-1e9,1e9])
        sel=np.isin(tb,LF_.get('bones',[0]))&(pos[:,0]>=b_[0])&(pos[:,0]<=b_[1])&(pos[:,1]>=b_[2])&(pos[:,1]<=b_[3])&(pos[:,2]>=b_[4])&(pos[:,2]<=b_[5])
        if sel.sum()<200: continue
        q=pos[sel]; cur=fin[sel].copy(); st_=LF_.get('stride',3); tr=cKDTree(q[::st_])
        for _ in range(LF_.get('iters',2)):
            L_=cur@lw_; lt=L_>LF_['thr']; lts=lt[::st_]; cs=cur[::st_]; new=cur.copy()
            for s0 in range(0,len(q),40000):
                _,ii=tr.query(q[s0:s0+40000],k=LF_.get('k',48),distance_upper_bound=LF_.get('r',22)); ok=ii<len(lts); ii=np.where(ok,ii,0)
                frac=(lts[ii]&ok).sum(1)/np.maximum(ok.sum(1),1)
                lc=np.where((lts[ii]&ok)[...,None],cs[ii],np.nan); lc=np.nanmedian(lc,1) if True else None
                w_=np.clip((frac-LF_.get('f0',0.45))/0.2,0,1)*(~lt[s0:s0+40000]); bad=~np.isfinite(lc).all(1); w_[bad]=0; lc[bad]=0
                new[s0:s0+40000]=cur[s0:s0+40000]*(1-w_[:,None])+lc*w_[:,None]
            cur=new
        if LF_.get('nzmin') is not None:  # front-facing chest: one light colour like the front picture, only over the dark fur
            Lc=cur@lw_; lc_=np.median(cur[Lc>LF_['thr']+20],0); nzw=np.clip((nrm[sel,2]-LF_['nzmin'])/0.15,0,1)*np.clip((LF_['thr']-Lc)/20,0,1)
            cur=cur*(1-nzw[:,None])+lc_*(1+0.05*snoise(q,43))[:,None]*nzw[:,None]; conf[np.where(sel)[0]]*=1-nzw
        print('lightfill',int(((fin[sel]@lw_<=LF_['thr'])&(cur@lw_>LF_['thr'])).sum())); fin[sel]=cur
    for DF in ((SPEC_.get('darkfix') or []) if 'SPEC_' in globals() and tb is not None else []):  # small very dark marks (shadow lines): colour of the nearby fur
        lw_=np.array([.3,.59,.11]); b_=DF.get('box',[-1e9,1e9,-1e9,1e9,-1e9,1e9]); L_=fin@lw_
        reg=np.isin(tb,DF.get('bones',[0]))&(pos[:,0]>=b_[0])&(pos[:,0]<=b_[1])&(pos[:,1]>=b_[2])&(pos[:,1]<=b_[3])&(pos[:,2]>=b_[4])&(pos[:,2]<=b_[5])
        dk=reg&(L_<DF['thr']); ok_=reg&(L_>=DF['thr']+15)
        if dk.any() and ok_.sum()>50:
            tr=cKDTree(pos[ok_]); dd,ii=tr.query(pos[dk],k=12); wt=1/(dd+2); wt/=wt.sum(1,keepdims=True)
            fin[dk]=(fin[ok_][ii]*wt[...,None]).sum(1); conf=np.where(dk,conf*0.2,conf); print('darkfix',dk.sum())
    LG=SPEC_.get('legfill') if 'SPEC_' in globals() else None
    if LG and tb is not None:  # leg spots no picture sees squarely (inner sides, backs): the colour that leg has at the same height
        for bn in LG['bones']:
            lg=tb==NAMES.index(bn); good=lg&(CFm>LG.get('c0',0.85))
            if good.sum()<200: continue
            bd=LG.get('band',10); yb=(pos[:,1]//bd).astype(int); w_=np.clip((LG.get('c0',0.85)-CFm)/(LG.get('c0',0.85)-LG.get('c1',0.6)),0,1)*lg*np.clip((LG.get('ymax',1e9)-pos[:,1])/30,0,1)
            gy=yb[good]; gc=fin[good]; ks=np.unique(gy); tv=np.array([np.median(gc[gy==b],0) for b in ks])
            tv=np.array([np.median(tv[max(0,i-2):i+3],0) for i in range(len(ks))])  # smooth along the leg: no bands
            m_=lg&(w_>0); yq=pos[m_,1]/bd-0.5; c_=np.stack([np.interp(yq,ks,tv[:,c]) for c in range(3)],1)
            fin[m_]=fin[m_]*(1-w_[m_,None])+c_*(1+0.04*snoise(pos[m_],41))[:,None]*w_[m_,None]
            conf=np.where(lg,conf*(1-w_),conf); print('legfill',bn,int((w_>0.5).sum()))
    for GF in ((SPEC_.get('grayfix') or []) if 'SPEC_' in globals() and tb is not None else []):  # grey slivers inside coloured fur (another picture's shadow): colour of the nearby fur
        b_=GF.get('box',[-1e9,1e9,-1e9,1e9,-1e9,1e9]); sat=fin.max(1)-fin.min(1)
        reg=np.isin(tb,GF.get('bones',[0,2,3,4,5]))&(pos[:,0]>=b_[0])&(pos[:,0]<=b_[1])&(pos[:,1]>=b_[2])&(pos[:,1]<=b_[3])&(pos[:,2]>=b_[4])&(pos[:,2]<=b_[5])
        Lg_=fin@np.array([.3,.59,.11])
        if 'rbmin' in GF: rb_=fin[:,0]-fin[:,2]; gr=reg&(rb_>GF['rbmin']); ok_=reg&(rb_<GF['rbmin']-40)  # a colour that belongs to another part (orange feet on the body)
        else: gr=reg&(sat<GF['sat'])&(Lg_<GF.get('lmax',999))&(np.abs(pos[:,0])>=GF.get('axmin',0)); ok_=reg&(sat>=GF['sat']+15)
        if SPEC_.get('dbggray'): print('gray bones',[(b,int((tb[gr]==b).sum())) for b in range(9) if (tb[gr]==b).any()], np.percentile(pos[gr],[5,50,95],axis=0).round(0).tolist() if gr.any() else None)
        if gr.any() and ok_.sum()>50:
            grw=nd.gaussian_filter(np.zeros(1),1) if False else None
            tr=cKDTree(pos[ok_][::2]); dd,ii=tr.query(pos[gr],k=16); wt=1/(dd+3); wt/=wt.sum(1,keepdims=True)
            fin[gr]=(fin[ok_][::2][ii]*wt[...,None]).sum(1)*(1+0.04*snoise(pos[gr],53))[:,None]; conf=np.where(gr,conf*0.3,conf); print('grayfix',gr.sum())
    TE=SPEC_.get('toneeven') if 'SPEC_' in globals() else None
    if TE and tb is not None:  # dark fur: even out broad light/dark patches left by different pictures, keep the fine fur grain
        lw_=np.array([.3,.59,.11]); L_=fin@lw_; sel=np.isin(tb,TE.get('bones',[0,1]))&(L_<TE['thr'])&(conf>0.0)
        q=pos[sel]; c_=fin[sel]; sub=np.arange(0,len(q),TE.get('stride',6)); qs=q[sub]; cs=c_[sub]; tr=cKDTree(qs)
        def avg(r,k):
            out=np.zeros((len(qs),3))
            for s0 in range(0,len(qs),30000):
                dd,ii=tr.query(qs[s0:s0+30000],k=k,distance_upper_bound=r); ok=ii<len(qs); ii=np.where(ok,ii,0)
                out[s0:s0+30000]=(cs[ii]*ok[...,None]).sum(1)/np.maximum(ok.sum(1),1)[:,None]
            return out
        small=avg(TE.get('r1',12),32); big=avg(TE.get('r2',60),TE.get('k2',220)); g=np.clip(big/np.maximum(small,1),0.8,1.25)
        dd,ii=tr.query(q,k=6); wt=1/(dd+2.0); wt/=wt.sum(1,keepdims=True); gt=(g[ii]*wt[...,None]).sum(1)
        fin[sel]=c_*(1+(gt-1)*TE.get('amt',1.0)); print('toneeven',sel.sum(),np.percentile(gt,[2,50,98]).round(3))
    BF=SPEC_.get('backfill') if 'SPEC_' in globals() else None
    if BF and tb is not None:  # rump seen from behind: the back picture draws the tail over it; take the body side colour there
        lw_=np.array([.3,.59,.11]); bsel=np.isin(tb,BF.get('bones',[0,4,5]))
        side_=bsel&(np.abs(nrm[:,0])>0.6)&(pos[:,1]>BF['ymin'])&(pos[:,1]<BF['ymax'])
        c_=np.median(fin[side_],0) if side_.sum()>100 else np.median(fin[bsel],0)
        w_=bsel*np.clip((-nrm[:,2]-BF.get('nz',0.3))/0.25,0,1)*np.clip((BF['xmax']-np.abs(pos[:,0]))/25,0,1)*np.clip((pos[:,1]-BF['ymin'])/20,0,1)*np.clip((BF['ymax']-pos[:,1])/20,0,1)
        Lf=fin@lw_; w_=w_*np.clip((c_@lw_-Lf)/25+0.3,0,1)  # only where it is darker than the body (the drawn tail)
        cc=c_*(1+0.05*snoise(pos,37))[:,None]; fin=fin*(1-w_[:,None])+cc*w_[:,None]; conf=conf*(1-w_); print('backfill',c_.round(0),int((w_>0.5).sum()))
    UND=SPEC_.get('under') if 'SPEC_' in globals() else None
    if UND:  # underside (belly between the feet, under the rump): the pictures show shadow there, so give it the body colour
        w_=np.clip((-nrm[:,1]-UND.get('ny',0.2))/0.25,0,1)*np.clip((UND.get('ymax',70)-pos[:,1])/20,0,1)
        if tb is not None and UND.get('skipbones'): w_=w_*(~np.isin(tb,UND['skipbones']))
        c_=np.array(UND['c'],float)*(1+0.04*snoise(pos,31))[:,None]; fin=fin*(1-w_[:,None])+c_*w_[:,None]
    for fp in (FRONTPATCH or []):  # a front area in one colour, e.g. the cream belly behind the arms (the picture's arms would paint it brown)
        ee=np.sqrt((pos[:,0]/fp['rx'])**2+((pos[:,1]-fp['cy'])/fp['ry'])**2)
        w_=np.clip((1-ee)/fp.get('soft',0.12),0,1)*np.clip((nrm[:,2]-fp.get('nz',0.15))/0.15,0,1)*(np.isin(tb,fp.get('bones',[0])) if tb is not None else 1)
        if fp.get('lowconf'): w_=w_*np.clip(1-conf/0.5,0,1)  # only where no picture saw the spot well
        c_=np.array(fp['c'],float)*(1+0.04*snoise(pos,23))[:,None]; a_=w_[:,None]; fin=fin*(1-a_)+c_*a_; conf=conf*(1-w_)
    if PARTPAINT and PRIMS is not None:  # whole named part in one colour with soft fur variation, lighter on top (turtle shell rim)
        D=np.stack([sdf.prim_sdf(pos,Pr) for Pr in PRIMS],1)
        for nm,o in PARTPAINT.items():
            im_=[i for i,Pr in enumerate(PRIMS) if Pr.get('name')==nm]
            if not im_: continue
            Dm=D[:,im_].min(1); Do=np.delete(D,im_,1).min(1); w_=np.clip((Do-Dm+o.get('soft',8))/(2*o.get('soft',8)),0,1)
            if 'ny' in o: w_=w_*np.clip((nrm[:,1]-o['ny'])/0.1,0,1)
            if 'nymax' in o: w_=w_*np.clip((o['nymax']-nrm[:,1])/0.15,0,1)
            top=np.array(o['top'],float); bot=np.array(o.get('bot',o['top']),float); t_=np.clip((nrm[:,1]+0.6)/1.2,0,1)[:,None]
            if 'ygrad' in o: y0_,y1_=o['ygrad']; t_=np.clip((pos[:,1]-y0_)/(y1_-y0_),0,1)[:,None]
            c_=(bot*(1-t_)+top*t_)
            if 'cream' in o:  # light cream toward the side that faces the body and toward the bottom (squirrel tail)
                cr=o['cream']; lo_,hi_=cr.get('nz',[0.1,0.6]); y0_,y1_=cr.get('y',[120,220])
                if cr.get('outer'):  # cream on the lower part, reaching higher on the side away from the body
                    yc=y1_+cr['outer']*np.clip(-nrm[:,2],0,1); wc=np.clip((yc-pos[:,1])/(y1_-y0_),0,1)*cr.get('max',1.0)
                else:
                    wc=np.maximum(np.clip((nrm[:,2]-lo_)/(hi_-lo_),0,1),np.clip((y1_-pos[:,1])/(y1_-y0_),0,1))*cr.get('max',1.0)
                wc=wc*(1+0.25*snoise(pos,21)); wc=np.clip(wc,0,1)[:,None]; c_=c_*(1-wc)+np.array(cr['c'],float)*wc
            if 'core' in o:  # darker core seen from the side and behind, lighter fur toward the edges (squirrel tail)
                f_=np.clip(np.abs(nrm[:,0])+np.maximum(0,-nrm[:,2])*0.9,0,1)**0.8; c_=c_*(1-o['core']*(f_[:,None]-0.5))
            c_=c_*(1+o.get('noise',0.06)*snoise(pos,13))[:,None]; a_=w_[:,None]; fin=fin*(1-a_)+c_*a_
            if o.get('fur',True): conf=conf*(1-w_)  # painted parts get the fine fur detail added below
    if EYES is not None:  # eyes as one clean decal cut from the front picture, laid along the surface; old eye smears around it become skin
        lw=np.array([.3,.59,.11]); c0=P[0]['c']; g0=P[0]['g']
        pts=[np.array(e,float) for e in EYES['pos']]
        if EYES.get('mirror',True): pts+=[p_*np.array([-1,1,1.0]) for p_ in pts]
        for E in pts:
            cand=np.hypot(pos[:,0]-E[0],pos[:,1]-E[1])<4; ctr=pos[cand][np.argmax(pos[cand][:,2])] if cand.sum() else pos[np.argmin(((pos-E)**2).sum(1))]; nb=((pos-ctr)**2).sum(1)<12**2; n=nrm[nb].mean(0); n/=np.linalg.norm(n)
            t1=np.cross([0,1.0,0],n); t1/=np.linalg.norm(t1); t2=np.cross(n,t1)
            ix,iy=c0+E[0],g0-E[1]; yy,xx=np.mgrid[-34:35,-34:35]; s_=bilin(EXT,(ix+xx).ravel(),(iy+yy).ravel()); Ls=(s_@lw).reshape(xx.shape)
            dk=Ls<EYES.get('thr',90)
            lab,nl=nd.label(dk); 
            if nl==0: continue
            k_=lab[34,34] if lab[34,34] else np.bincount(lab.ravel())[1:].argmax()+1; m_=lab==k_
            ey,ex=np.argwhere(m_).mean(0)-34; R=np.sqrt(m_.sum()/np.pi); ix+=ex; iy+=ey; print('eye',E,ctr,round(ex,1),round(ey,1),round(R,1))
            ring=(np.hypot(xx-ex,yy-ey)>R*1.5)&(np.hypot(xx-ex,yy-ey)<R*2.2); skin=np.median(s_[ring.ravel()],0)
            d_=pos-ctr; u=d_@t1; v=d_@t2; r=np.hypot(u,v); sel=(r<R*EYES.get('clean',2.4))&(d_@n>-R)
            if EYES.get('skinsurf',True):  # skin colour from the surface just outside the cleaned disc, so the disc doesn't show
                rim_=(r>=R*EYES.get('clean',2.4))&(r<R*(EYES.get('clean',2.4)+0.8))&(d_@n>-R)
                if rim_.sum()>20: skin=np.median(fin[rim_],0)
            smp=bilin(EXT,ix+u[sel],iy-v[sel]); a_=np.clip((R*1.25-r[sel])/(R*0.2),0,1)
            cur=fin[sel]; Lc=cur@lw; cl=((Lc<0.9*(skin@lw)) if not EYES.get('cleanall') else (Lc>-1))&((r[sel]>=R*1.05)|bool(EYES.get('erase')))
            rep_=np.tile(skin,(sel.sum(),1)).astype(float)
            CR=R*EYES.get('clean',2.4)
            if EYES.get('skinsurf',True) and EYES.get('dirfill',True):  # fill by direction, smoothly: colour of the surface just outside, blended round the circle and toward the middle
                rim_=(r>=CR)&(r<CR+R*0.8)&(d_@n>-R)
                if rim_.sum()>40:
                    th_r=np.arctan2(v[rim_],u[rim_]); col_r=fin[rim_]; NB=36
                    br=((th_r+np.pi)/(2*np.pi)*NB).astype(int)%NB; bm=np.full((NB,3),np.nan)
                    for b_ in range(NB):
                        mb=br==b_
                        if mb.sum()>3: bm[b_]=np.median(col_r[mb],0)
                    ok=~np.isnan(bm[:,0])
                    if ok.sum()>=3:
                        idx=np.arange(NB); 
                        for c_ in range(3): bm[:,c_]=np.interp(idx,np.r_[idx[ok]-NB,idx[ok],idx[ok]+NB],np.r_[bm[ok,c_],bm[ok,c_],bm[ok,c_]])
                        kk=np.array([1,2,3,4,3,2,1],float); kk/=kk.sum(); bm=sum(np.roll(bm,o_-3,0)*kk[o_] for o_ in range(7))
                        tq=(np.arctan2(v[sel],u[sel])+np.pi)/(2*np.pi)*NB-0.5; i0=np.floor(tq).astype(int)%NB; fr_=(tq-np.floor(tq))[:,None]
                        dirc=bm[i0]*(1-fr_)+bm[(i0+1)%NB]*fr_; mid=bm.mean(0); tr_=np.clip(r[sel]/CR,0,1)[:,None]**1.5
                        rep_=mid*(1-tr_)+dirc*tr_
            if EYES.get('fill') is not None: rep_[:]=np.array(EYES['fill'],float)
            cur=np.where(cl[:,None],rep_*(1+0.04*snoise(pos[sel],17))[:,None],cur)
            if EYES.get('erase'): a_=a_*0  # the game puts a separate eyeball here: leave only skin
            if EYES.get('erase'): fe_=np.clip((r[sel]-0.8*CR)/(0.2*CR),0,1)[:,None]; cur=cur*(1-fe_)+fin[sel]*fe_  # soft edge
            fin[sel]=smp*a_[:,None]+cur*(1-a_[:,None])
    PP=SPEC_.get('pawpaint') if 'SPEC_' in globals() else None
    if PP and tb is not None and PRIMS is not None:  # paws: the leg colour just above, so no ring where the paw is wider than the picture's; toe lines kept on the paw front only
        lw_=np.array([.3,.59,.11]); yt=PP.get('ytop',55); fd=PP.get('fade',15)
        for bn in PP.get('bones',['FL','FR','BL','BR']):
            lg=tb==NAMES.index(bn)
            ref_=lg&(pos[:,1]>yt)&(pos[:,1]<yt+PP.get('band',20))
            if ref_.sum()<100: continue
            Lr=fin[ref_]@lw_; cr=np.median(fin[ref_][Lr>=np.percentile(Lr,60)],0); Lcr=cr@lw_
            pw=[Pr for Pr in PRIMS if Pr.get('name')=='paw' and Pr.get('bone')==bn]
            w_=lg*np.clip((yt-pos[:,1])/fd,0,1)
            if pw and PP.get('keep'):
                K=PP['keep']; c_=np.array(pw[0]['c'],float); r_=np.array(pw[0]['r'],float)
                ex=np.abs(pos[:,0]-c_[0])/(r_[0]*K.get('xr',0.75))
                kz=np.clip((nrm[:,2]-K.get('nz',0.5))/0.15,0,1)*np.clip((1-ex)/0.15,0,1)*np.clip((K.get('ymax',42)-pos[:,1])/8,0,1)*(pos[:,2]>c_[2])
                w_=w_*(1-kz)
            if PP.get('keepnz') is not None: w_=w_*(1-np.clip((nrm[:,2]-PP['keepnz'])/0.12,0,1))  # toe tips facing the front keep the picture's toe lines
            if PP.get('lighten',True): Lf_=fin@lw_; w_=w_*np.maximum(np.clip((PP.get('tol',0.92)*Lcr-Lf_)/(0.08*Lcr),0,1),np.clip((Lf_-PP.get('tolhi',9)*Lcr)/(0.05*Lcr),0,1))  # only spots darker than the leg's light fur
            fin=np.where((w_>0)[:,None],fin*(1-w_[:,None])+cr*(1+0.04*snoise(pos,47))[:,None]*w_[:,None],fin); conf=conf*(1-w_*0.9)
        print('pawpaint')
    LB=SPEC_.get('legblur') if 'SPEC_' in globals() else None
    if LB and tb is not None:  # inner side of the legs: soften a straight grey/cream line into a gradual blend
        for bn in LB.get('bones',['BL','BR']):
            lg=tb==NAMES.index(bn); sgn=np.sign(np.median(pos[lg,0])) if lg.any() else 1
            sel=lg&(pos[:,1]>LB.get('y0',40))&(pos[:,1]<LB.get('y1',130))&((nrm[:,0]*sgn)<LB.get('nx',0.3))
            if sel.sum()<200: continue
            q=pos[sel]; c_=fin[sel]; tr=cKDTree(q[::3]); cs=c_[::3]; out=c_.copy()
            for s0 in range(0,len(q),40000):
                dd,ii=tr.query(q[s0:s0+40000],k=40,distance_upper_bound=LB.get('r',16)); ok=ii<len(cs); ii=np.where(ok,ii,0)
                out[s0:s0+40000]=(cs[ii]*ok[...,None]).sum(1)/np.maximum(ok.sum(1),1)[:,None]
            ew=np.clip((pos[sel,1]-LB.get('y0',40))/12,0,1)*np.clip((LB.get('y1',130)-pos[sel,1])/12,0,1)*np.clip((LB.get('nx',0.3)-nrm[sel,0]*sgn)/0.2,0,1)
            fin[sel]=c_*(1-ew[:,None])+out*ew[:,None]; conf[np.where(sel)[0]]*=1-ew*0.8; print('legblur',bn,sel.sum())
    if SOLE is not None:  # thin dark sole edge on the paws
        sh=SOLE.get('h',5.0); a_=np.clip((sh+3-pos[:,1])/3,0,1)*(np.isin(tb,[2,3,4,5]) if tb is not None else 1); a_=a_[:,None]; fin=fin*(1-a_)+np.array(SOLE.get('color',[90,84,84]),float)*a_
    if SPEC_.get('dbgdark') and tb is not None:
        L_=fin@np.array([.3,.59,.11]); dk=(L_<80)&~np.isin(tb,[1,6])
        if dk.any(): print('dark',dk.sum(),[ (b,int((tb[dk]==b).sum())) for b in range(9) if (tb[dk]==b).any()], np.percentile(pos[dk],[5,50,95],axis=0).round(0).tolist())
    tex=np.zeros((T,T,3)); tex[cov]=fin
    # fill areas have no fur: add fine fur detail cut from a well-seen patch of the front picture
    if os.environ.get('FURFILL','1')=='1' and not os.environ.get('DBG'):
        hs=48; best=None; lo_=nd.gaussian_filter(ext.astype(float),(6,6,0))
        for yy in range(hs,ext.shape[0]-hs,16):
            for xx in range(hs,ext.shape[1]-hs,16):
                if not mk[yy-hs:yy+hs,xx-hs:xx+hs].all(): continue
                v_=lo_[yy-hs:yy+hs,xx-hs:xx+hs].reshape(-1,3).std(0).sum()
                if best is None or v_<best[0]: best=(v_,yy,xx)
        if best is not None:
            _,cy,cx=best; pt=ext[cy-hs:cy+hs,cx-hs:cx+hs].astype(float)
            hp=pt-nd.gaussian_filter(pt,(4,4,0)); hp-=hp.mean((0,1))
            # mirror-tile so the tiles join without seams
            tile=np.concatenate([np.concatenate([hp,hp[:,::-1]],1),np.concatenate([hp[::-1],hp[::-1,::-1]],1)],0)
            reps=(T//tile.shape[0]+1,T//tile.shape[1]+1,1); big=np.tile(tile,reps)[:T,:T]
            cT=np.zeros((T,T)); cT[cov]=conf
            tex[cov]=tex[cov]+big[cov]*(1-cT[cov])[:,None]
    idx=nd.distance_transform_edt(~cov,return_distances=False,return_indices=True); tex=tex[idx[0],idx[1]]
    return V,F,N,uv,vm,tex
def weights(V,prims):
    bones=np.array([NAMES.index(Pr.get('bone','root')) for Pr in prims])
    D=np.stack([sdf.prim_sdf(V,Pr) for Pr in prims],1)
    Db=np.full((len(V),9),1e9)
    for i,b in enumerate(bones): Db[:,b]=np.minimum(Db[:,b],D[:,i])
    tau=10.0; w=np.exp(-(Db-Db.min(1,keepdims=True))/tau); w[Db>1e8]=0
    o=np.argsort(-w,1)[:,:4]; ww=np.take_along_axis(w,o,1); ww/=ww.sum(1,keepdims=True)
    q=np.round(ww*255).astype(int); q[:,0]+=255-q.sum(1)
    return o.astype(np.uint8),np.clip(q,0,255).astype(np.uint8)
def glb(meshes,texjpg,maskpng,extras):
    bufs=[]; views=[]; accs=[]; off=0
    def add(data,target=None):
        nonlocal off
        b=data.tobytes(); pad=(-len(b))%4; bufs.append(b+b'\0'*pad); v={'buffer':0,'byteOffset':off,'byteLength':len(b)}
        if target: v['target']=target
        views.append(v); off+=len(b)+pad; return len(views)-1
    def acc(data,ctype,typ,target,minmax=False,norm=False):
        vi=add(data,target); a={'bufferView':vi,'componentType':ctype,'count':int(data.shape[0]),'type':typ}
        if minmax: a['min']=data.min(0).tolist(); a['max']=data.max(0).tolist()
        if norm: a['normalized']=True
        accs.append(a); return len(accs)-1
    J={'asset':{'version':'2.0','generator':'alpaca-ox pack (sdf model from character sheet)','extras':extras},'scene':0,'scenes':[{'nodes':list(range(len(meshes)))}],'nodes':[],'meshes':[]}
    for k,(nm,P,N,UV,I,Jn,Wt) in enumerate(meshes):
        ia=acc(I.astype(np.uint32).ravel(),5125,'SCALAR',34963)
        pa=acc(P.astype(np.float32),5126,'VEC3',34962,True); na=acc(N.astype(np.float32),5126,'VEC3',34962); ua=acc(UV.astype(np.float32),5126,'VEC2',34962)
        ja=acc(Jn,5121,'VEC4',34962); wa=acc(Wt,5121,'VEC4',34962,norm=True)
        J['meshes'].append({'primitives':[{'attributes':{'POSITION':pa,'NORMAL':na,'TEXCOORD_0':ua,'JOINTS_0':ja,'WEIGHTS_0':wa},'indices':ia,'material':0}]})
        J['nodes'].append({'name':nm,'mesh':k})
    i0=add(np.frombuffer(texjpg,np.uint8)); i1=add(np.frombuffer(maskpng,np.uint8))
    J['images']=[{'bufferView':i0,'mimeType':'image/jpeg'},{'bufferView':i1,'mimeType':'image/png'}]
    J['textures']=[{'source':0}]; J['materials']=[{'pbrMetallicRoughness':{'baseColorTexture':{'index':0},'roughnessFactor':1.0}}]
    J['accessors']=accs; J['bufferViews']=views; B=b''.join(bufs); J['buffers']=[{'byteLength':len(B)}]
    js=json.dumps(J,separators=(',',':')).encode(); js+=b' '*((-len(js))%4)
    return struct.pack('<III',0x46546C67,2,12+8+len(js)+8+len(B))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(B),0x004E4942)+B
def run(name):
    spec=json.load(open(f'spec/{name}.json')); d=np.load(f'out/{name}_raw.npz'); v,f=d['v'],d['f']
    TB=int(os.environ.get('TAUBIN',spec.get('taubin',0)))
    if TB:  # soften the creases where shapes join (shading steps) without shrinking the body
        import trimesh as _tm; _m=_tm.Trimesh(v.copy(),f.copy(),process=False); _tm.smoothing.filter_taubin(_m,lamb=0.5,nu=-0.53,iterations=TB); v=np.asarray(_m.vertices)
    prims=[Pr for Pr in sdf.mirror(spec['prims']) if not Pr.get('sub')]
    global BACKSPLIT; BACKSPLIT=spec.get('backsplit',[])
    global TUBEPAINT, EARPAINT; TUBEPAINT=None; EARPAINT=bool(spec.get('earpaint'))
    global HEADGATE, SOLE, SIDEGATE; HEADGATE=spec.get('headgate'); SOLE=spec.get('sole'); SIDEGATE=spec.get('sidegate',0.8)
    global MUZZLE, LEGCLEAN; MUZZLE=bool(spec.get('muzzlepaint')); LEGCLEAN=spec.get('legclean')
    global MZ, BONEGATE; MZ=tuple(spec.get('muzzlez',[0.15,0.5])); BONEGATE=spec.get('bonegate')
    global TOPG, COPYBONE; TOPG=spec.get('topgate'); COPYBONE=spec.get('copybone')
    global CROWN, TOPPLATE, EARB; CROWN=spec.get('crown'); TOPPLATE=spec.get('topplate'); EARB=spec.get('earbase')
    if spec.get('furfill') is False: os.environ['FURFILL']='0'
    global FRONTPATCH, FRONTGATE; FRONTPATCH=spec.get('frontpatch'); FRONTGATE=spec.get('frontgate')
    global DESPECKLE, DESPECKLE_, PARTPAINT, EYES, SPEC_; SPEC_=spec; DESPECKLE=spec.get('despeckle'); DESPECKLE_=DESPECKLE; PARTPAINT=spec.get('partpaint'); EYES=spec.get('eyes')
    if spec.get('tubepaint'):
        tp=spec['tubepaint']; imr,_,_,mrr=masks(name); a_,b_=mrr[tp['panel']]; sub=_[:,a_:b_] if False else None
        P0=refs(name)[2][tp['panel']]; cx=int(P0['c']+tp['dx']); cy=int(P0['g']-tp['y']); hs=tp.get('half',48)
        TUBEPAINT=dict(prims=tp['prims'],patch=np.asarray(imr)[cy-hs:cy+hs,cx-hs:cx+hs].astype(float),belly=tp['belly'])
    if any(p['t']=='part' for p in prims): sdf.prep_parts(prims,name)
    ext,mk,P=refs(name)
    hv,hf=simplify(v,f,spec.get('hi_faces',26000)); lv,lf=simplify(v,f,spec.get('lo_faces',6500))
    TT=int(os.environ.get('TEX','2048')); Th=TT*3//4; Tl=TT//4
    out=[]; big=np.zeros((TT,TT,3))
    import eyes as EY
    LM=[]
    for e in EY.find_eyes(name)[0]:
        if e['y']<60 or e['A']<150: continue
        sel=(np.abs(hv[:,0]-e['x'])<5)&(np.abs(hv[:,1]-e['y'])<5)
        if not sel.any(): continue
        z=hv[sel,2].max(); R=2.2*np.sqrt(e['A']/np.pi)+8
        LM.append((np.array([e['x'],e['y'],z]),R))
    print('landmarks',[(np.round(q).tolist(),round(R)) for q,R in LM])
    global EXT; EXT=ext
    for k,(vv,ff,T) in enumerate(((hv,hf,Th),(lv,lf,Tl))):
        V,F,N,uv,vm,tex=bake_one(vv,ff,ext,mk,P,T,LM=LM,PRIMS=prims,EXCL=spec.get('exclude'))
        if k==0: big[:Th,:Th]=tex
        else: big[:Tl,Th:]=tex
        out.append((V,F,N,uv))
    big[Th:,:]=big[Th-1:Th,:]
    # normalise to game units
    allv=out[0][0]; mn=allv.min(0); mx=allv.max(0); cx=(mn[0]+mx[0])/2; cz=(mn[2]+mx[2])/2; y0=mn[1]; h=spec['h']; s=h/(mx[1]-mn[1])
    meshes=[]
    for k,(V,F,N,uv) in enumerate(out):
        Jn,Wt=weights(V,prims)
        U=uv.copy()
        if k==0: U=U*0.75
        else: U=U*0.25; U[:,0]+=0.75
        Pn=np.c_[(V[:,0]-cx)*s,(V[:,1]-y0)*s,(V[:,2]-cz)*s]
        meshes.append(('hi' if k==0 else 'lo',Pn,N,U,F,Jn,Wt))
    piv=[[0,0,0]]+[[0,0,0]]*8
    for bn,p in spec.get('pivots',{}).items():
        piv[NAMES.index(bn)]=[round((p[0]-cx)*s,3),round((p[1]-y0)*s,3),round((p[2]-cz)*s,3)]
        if spec.get('mirrorPivots',True) and bn in ('FL','BL','WL'):
            piv[NAMES.index({'FL':'FR','BL':'BR','WL':'WR'}[bn])]=[-piv[NAMES.index(bn)][0]]+piv[NAMES.index(bn)][1:]
    # tint mask: keep eyes/nose (dark, low saturation) in original colour
    lum=big.mean(2); sat=big.max(2)-big.min(2); keep=(lum<70)&(sat<60)
    keep=nd.binary_dilation(keep,iterations=2); mask=np.where(keep,0,255).astype(np.uint8)
    mimg=Image.fromarray(mask).resize((512,512)); mb=io.BytesIO(); mimg.save(mb,'PNG')
    tb=io.BytesIO(); Image.fromarray(np.clip(big,0,255).astype(np.uint8)).save(tb,'JPEG',quality=86)
    extras={'rig':{'bones':NAMES,'pivots':piv,'h':h},'tintMask':1}
    data=glb(meshes,tb.getvalue(),mb.getvalue(),extras)
    open(f'out/{name}-game.glb','wb').write(data)
    Image.fromarray(np.clip(big,0,255).astype(np.uint8)).save(f'out/{name}_tex.png')
    np.savez(f'out/{name}_final.npz',v=meshes[0][1],f=meshes[0][4],uv=meshes[0][3],raw=out[0][0])
    print(name,'glb',len(data),'hi',len(hf),'lo',len(lf))
if __name__=='__main__':
    for n in sys.argv[1:]: run(n)
