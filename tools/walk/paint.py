# 텍스처 다듬기: 표면 자리(3D)로 고른 곳의 색을 주변 털색으로 메워요. 모양은 그대로.
import io,sys,os,numpy as np
from PIL import Image
from scipy.spatial import cKDTree
from scipy import ndimage as nd
from glbio import Glb
H=dict(kangaroo=1.45,squirrel=1.15,penguin=1.05,camel=1.4,snake=1.2,fox=1.15,mole=1.0,rabbit=1.3,wolf=1.2,turtle=.92)
B={b:i for i,b in enumerate(['root','head','FL','FR','BL','BR','tail','WL','WR','hips','FLf','FRf','BLf','BRf','tail2','tail3','earL','earR'])}
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
class Tex:
    def __init__(s,src,rigged,sp):
        s.name=sp; s.g=Glb(src); s.g.norm(H[sp]); g=s.g; s.img=np.array(Image.open(io.BytesIO(g.views[g.J['images'][0]['bufferView']])).convert('RGB')).astype(np.float32); h,w=s.img.shape[:2]; s.h,s.w=h,w
        s.P=np.full((h,w,3),np.nan,np.float32); s.N=np.zeros((h,w,3),np.float32); r=Glb(rigged); s.W=np.zeros((h,w,18),np.float32)
        for m in range(len(g.J['meshes'])):
            P=g.P(m); N=g.attr(m,'NORMAL'); UV=g.attr(m,'TEXCOORD_0')*[w,h]; I=g.attr(m,'I').reshape(-1,3).astype(int); J=r.attr(m,'JOINTS_0').astype(int); Wt=r.attr(m,'WEIGHTS_0')/255.; V=np.zeros((len(P),18)); 
            for k in range(4): np.add.at(V,(np.arange(len(P)),J[:,k]),Wt[:,k])
            A=np.hstack([P,N,V])
            for t in I:
                q=UV[t]; x0,y0=np.floor(q.min(0)-.5).astype(int); x1,y1=np.ceil(q.max(0)+.5).astype(int); x0=max(x0,0);y0=max(y0,0);x1=min(x1,w-1);y1=min(y1,h-1)
                if x1<x0 or y1<y0: continue
                X,Y=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5); a,b,c=q; d=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
                if abs(d)<1e-9: continue
                l0=((b[1]-c[1])*(X-c[0])+(c[0]-b[0])*(Y-c[1]))/d; l1=((c[1]-a[1])*(X-c[0])+(a[0]-c[0])*(Y-c[1]))/d; l2=1-l0-l1; e=-.02; ok=(l0>=e)&(l1>=e)&(l2>=e)
                if not ok.any(): continue
                v=l0[ok][:,None]*A[t[0]]+l1[ok][:,None]*A[t[1]]+l2[ok][:,None]*A[t[2]]; yy,xx=Y[ok].astype(int),X[ok].astype(int); s.P[yy,xx]=v[:,:3]; s.N[yy,xx]=v[:,3:6]; s.W[yy,xx]=v[:,6:]
        s.occ=np.isfinite(s.P[...,0]); s.ids=np.argwhere(s.occ); s.x,s.y,s.z=s.P[s.occ].T; n=s.N[s.occ]; n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9; s.nx,s.ny,s.nz=n.T; s.w_=s.W[s.occ]; s.touched=np.zeros(s.occ.shape,bool)
        oc=s.occ.astype(np.float32)[...,None]; bl=lambda a,q:nd.gaussian_filter(a,(q,q,0)); im=np.where(s.occ[...,None],s.img,0); s.low=bl(im,5)/np.maximum(bl(oc,5),1e-3); s.det=np.where(s.occ[...,None],s.img-s.low,0)
    def bone(s,*n): return s.w_[:,[B[k] for k in n]].sum(1)
    @property
    def c(s): return s.img[s.occ]
    def lowc(s): return s.low[s.occ]
    def tile(s,good,n=56):
        m=np.zeros(s.occ.shape,np.float32); m[s.occ]=good; c=nd.uniform_filter(m,n+8); hp=np.where(s.occ[...,None],s.img-nd.gaussian_filter(np.where(s.occ[...,None],s.img,s.low),(2.2,2.2,0)),0)
        while n>12 and (c>.999).sum()<50: n=int(n*.75); c=nd.uniform_filter(m,n+6)
        cand=np.argwhere(c>.999) if (c>.999).any() else np.argwhere(c>=c.max()-1e-6); rs=np.random.RandomState(1); best=None
        for y,x in cand[rs.randint(0,len(cand),160)]:
            y=min(max(y-n//2,0),s.h-n); x=min(max(x-n//2,0),s.w-n); t=hp[y:y+n,x:x+n]; q=np.abs(nd.gaussian_filter(t.mean(2),1.5)).max()-.25*t.std()
            if best is None or q<best[0]: best=(q,t)
        t=np.clip(best[1],-14,14); return np.concatenate([np.concatenate([t,t[:,::-1]],1),np.concatenate([t[::-1],t[::-1,::-1]],1)],0)
    def write(s,mask,low,good,alpha=None):
        t=s.tile(good); yx=s.ids[mask]; d=t[yx[:,0]%t.shape[0],yx[:,1]%t.shape[1]]; new=low+d; old=s.img[yx[:,0],yx[:,1]]
        if alpha is not None: a=alpha[mask][:,None]; new=old*(1-a)+new*a
        s.img[yx[:,0],yx[:,1]]=np.clip(new,0,255); s.touched[yx[:,0],yx[:,1]]=True
    def near(s,mask,good,sig=.03,k=40,seed=0,cap=30000):
        gi=np.where(good)[0]; rs=np.random.RandomState(seed); gi=gi if len(gi)<cap else rs.choice(gi,cap,False); Q=np.c_[s.x,s.y,s.z]; T=cKDTree(Q[gi]); d,i=T.query(Q[mask],k=k); d=d-d[:,:1]; w=np.exp(-(d/sig)**2/2)+1e-6; C=s.lowc()[gi]; return (C[i]*w[...,None]).sum(1)/w.sum(1,keepdims=True)
    def grow(s,mask,r):  # 3D로 r만큼 넓히기
        Q=np.c_[s.x,s.y,s.z]; T=cKDTree(Q[mask][::3] if mask.sum()>3000 else Q[mask]); d,_=T.query(Q,distance_upper_bound=r); s.gd=np.where(np.isfinite(d),d,r); return np.isfinite(d)
    def fill(s,bad,good,sig=.03,grow=.008,within=None):
        if bad.sum()==0: print('   (없음)'); return
        b=s.grow(bad,grow) if grow else bad
        if within is not None: b&=within
        good=good&~b; a=1-ss({'fox':.35,'camel':.95}.get(s.name,.72)*grow,grow,s.gd) if grow else None; s.write(b,s.near(b,good,sig),good,a); print('   fill',int(b.sum()))
    def relow(s): # 다음 단계가 고친 색을 보게
        oc=s.occ.astype(np.float32)[...,None]; bl=lambda a,q:nd.gaussian_filter(a,(q,q,0)); im=np.where(s.occ[...,None],s.img,0); s.low=bl(im,5)/np.maximum(bl(oc,5),1e-3)
    def smooth(s,mask,sig,alpha=None): # 낮은 주파수만 3D로 고르게
        s.write(mask,s.near(mask,mask,sig,k=200),mask,alpha)
    def close(s,ymin): # 귀 끝 구멍 막기: 가장자리 고리를 부채꼴로
        g=s.g
        for m in range(len(g.J['meshes'])):
            P=g.P(m); I=g.attr(m,'I').reshape(-1,3).astype(int); _,inv=np.unique(np.round(P/2e-4).astype(int),axis=0,return_inverse=True); inv=inv.ravel(); T=inv[I]; E={}
            for f,(a,b,c) in enumerate(T):
                for u,v,i,j in ((a,b,0,1),(b,c,1,2),(c,a,2,0)): E[(u,v)]=(I[f][i],I[f][j])
            nx={u:v for u,v in E if (v,u) not in E and u!=v and P[E[(u,v)][0]][1]>ymin}; seen=set(); pa=g.J['meshes'][m]['primitives'][0]['attributes']; R=g.attr(m,'POSITION'); N=g.attr(m,'NORMAL'); hit=0
            for u0 in list(nx):
                if u0 in seen: continue
                loop=[]; u=u0
                while u in nx and u not in seen: seen.add(u); loop.append(u); u=nx[u]
                if u==u0 and 3<=len(loop)<60:
                    q=np.isin(inv,loop); c=R[q].astype(float).mean(0); c[1]=R[q][:,1].max()+.004/g.k; R[q]=c.astype(R.dtype); n=np.array([0,1.,0]); N[q]=(n*(127 if N.dtype==np.int8 else 32767 if N.dtype==np.int16 else 1)).astype(N.dtype); hit+=1; print('   막음',m,len(loop),(( c-g.off)*g.k).round(3),R.dtype,N.dtype)
            if hit: g.setview(pa['POSITION'],R.tobytes()); g.setview(pa['NORMAL'],N.tobytes())
    def softn(s,sel,sig,k=60): # 겉면의 자국: 빛 받는 방향만 고르게
        g=s.g
        for m in range(len(g.J['meshes'])):
            P=g.P(m); N=g.attr(m,'NORMAL'); q=sel(P); f=N.astype(float); f/=np.linalg.norm(f,axis=1,keepdims=True)+1e-9; T=cKDTree(P); d,i=T.query(P[q],k=min(k,len(P))); w=np.exp(-(d/sig)**2/2); n=(f[i]*w[...,None]).sum(1); n/=np.linalg.norm(n,axis=1,keepdims=True); N[q]=(n*(127 if N.dtype==np.int8 else 32767 if N.dtype==np.int16 else 1)).astype(N.dtype); g.setview(g.J['meshes'][m]['primitives'][0]['attributes']['NORMAL'],N.tobytes()); print('   면',m,q.sum(),N.dtype)
    def save(s,out,q=90):
        d,(iy,ix)=nd.distance_transform_edt(~s.occ,return_indices=True); pad=(~s.occ)&(d<9)&s.touched[iy,ix]; s.img[pad]=s.img[iy[pad],ix[pad]]
        o=io.BytesIO(); Image.fromarray(np.round(s.img).astype(np.uint8)).save(o,'JPEG',quality=q,subsampling=0 if q>=95 else 2); s.g.setimg(0,o.getvalue(),'image/jpeg'); print('  saved',s.g.save(out),'jpg',len(o.getvalue()))
def warm(c): return c[:,0]-c[:,2]
def lum(c): return c.mean(1)
def noise(t,f=60): return (np.sin(t.x*f*1.7+t.y*f)+np.sin(t.y*f*2.3-t.z*f*1.3)+np.sin(t.z*f*1.9+t.x*f*.7))/3
def fox(t):
    c=t.lowc(); x,y,z=t.x,t.y,t.z; org=(warm(c)>85)&(c[:,0]>120); tail=t.bone('tail','tail2')
    bad=((~org)|(c[:,2]>70))&(lum(c)>98)&(z<.0)&(z>-.27)&(y<.52)&(tail<.6)&(t.bone('BLf','BRf')<.6); t.fill(bad,(warm(c)>112)&(c[:,2]<62)&(z<.1)&(z>-.3)&(tail<.5),.05,.032,within=(tail<.6)&(t.bone('BLf','BRf')<.75)&(lum(c)>75))
    bad=(lum(c)>150)&(tail>.4)&(y<.36)&(t.ny<-.2); t.fill(bad,org&(tail>.5),.05,.02)
    t.relow(); c=t.lowc(); nb=(z<.04)&(z>-.1)&(y>.585)&(y<.70)&(abs(x)>.05)&(abs(x)<.31); t.fill(nb&(c[:,1]>116),(warm(c)>112)&(z<.12)&(z>-.12)&(y>.585)&(c[:,1]<112),.05,.012,within=(y>.57)&(z>-.13)&(tail<.3))
    t.relow(); c=t.lowc(); d=(y<.12)&(lum(c)<100); t.smooth(d&(y<.09),.09); g=(lum(t.lowc())>125)&(tail>.5)&(y<.30); t.fill(g,(tail>.5)&org&(y<.42),.05,.02)
def camel(t):
    c=t.lowc(); x,y,z=t.x,t.y,t.z; org=(warm(c)>65)&(c[:,0]>140); tl=t.bone('tail'); dk=lum(c)<100
    tuft=(z<-.69)&(y<.43)&(abs(x)<.13)&(tl>.6); t.fill((~dk)&tuft&(warm(c)<60),dk&tuft&(y<.4),.03,.012,within=tuft)
    t.relow(); c=t.lowc(); bad=(warm(c)<62)&(lum(c)>105)&(z<-.52)&(y<.64)&(y>.12); t.fill(bad,(warm(c)>75)&(z<-.45)&(lum(c)>105),.04,.016,within=~(tuft&(y<.40)))
    hd=t.bone('BL','BR','BLf','BRf')>.35; fd=t.bone('FL','FR','FLf','FRf')>.35; t.relow(); c=t.lowc()
    for L in (hd,fd):
        line=.094+.0025*noise(t,150); hoof=L&(y<line+.004); up=L&(y>=line)
        base=np.median(c[L&(y<.07)&(t.nx**2>.3)&(lum(c)<100)],0); m=hoof; lo=np.repeat(base[None],m.sum(),0)*(1-.12*ss(.3,.9,-t.ny[m])[:,None]); t.write(m,lo,L&(y<.08)&(lum(c)<100),1-ss(-.004,.004,y-line))
        bad=up&((lum(c)<112)|((t.nz>.25)&hd&(z>-.55)&(y<.36)))&(y<.40); good=(L|(z<-.3))&(y>.115)&(y<.5)&(warm(c)>75)&(lum(c)>120)&~bad&(t.nz<.2); t.fill(bad,good,.05,.006,within=up); t.relow(); sm=L&(y>line+.012)&(y<.34); t.smooth(sm,.06,1-ss(.26,.34,y)); t.relow(); c=t.lowc()
    t.relow(); c=t.lowc(); crm=(warm(c)<75)&(lum(c)>120)
    bad=crm&(abs(x)>.185)&(z>.05)&(z<.34)&(y>.3)&(y<.54); t.fill(bad,(warm(c)>75)&(lum(c)>110)&(y<.7)&(z<.35),.05,.034,within=abs(x)>.165)
    f=(ax_:=abs(x))>.175; f&=(y>.35)&(y<.515)&(ax_<.30)&(z>.08)&(z<.34); t.relow(); c=t.lowc(); gd=(warm(c)>75)&(lum(c)>110)&(y>.3)&(y<.7)&(z>0)&(z<.4)&(ax_>.17)&~f; al=ss(.175,.20,ax_)*(1-ss(.27,.30,ax_))*ss(.35,.38,y)*(1-ss(.49,.515,y)); t.write(f,t.near(f,gd,.05),gd,al)
    t.relow(); c=t.lowc(); hd=t.bone('head')>.4; f=hd&(z<.33)&(y<1.12)&(y>.84)&(ax_<.215)&(t.nz<.1); gd=hd&(z<.34)&((y>1.12)&(y<1.24)|(y<.83)&(y>.76)|(ax_>.215)&(y>.95)&(y<1.2))&(warm(c)>72)&(t.nz<.2); al=(1-ss(1.09,1.12,y))*(1-ss(.19,.215,ax_))*(1-ss(.27,.33,z)); t.write(f,t.near(f,gd,.09,k=150),gd,al)
    t.relow(); c=t.lowc(); f=(~hd)&(y>.98)&(z<-.2)&(t.nz<.15); gd=(~hd)&(y>.86)&(y<1.02)&(z<-.1); t.write(f,t.near(f,gd,.09,k=150),gd,ss(.98,1.04,y)*(1-ss(-.30,-.22,z)))
    # 배: 네모난 크림 조각을 부드러운 타원으로
    t.relow(); c=t.lowc(); body=(t.bone('root','hips')>.25)&(y<.5)&(z>-.46)&(z<.08)&(y>.2); E=np.sqrt(((z+.19)/.25)**2+((y-.2)/(.165))**2); a=1-ss(.62,1.12,E+.02*noise(t,45))
    crm=(warm(c)<75)&(lum(c)>115); C=np.median(c[crm&body],0); og=(warm(c)>75)&(lum(c)>95)&(y>.2)&(y<.62)&(z>-.5)&(z<.12)&(E>1.05); m=body&(E<1.75)&(t.bone('FL','FR','BL','BR')<.6); lo=t.near(m,og,.05); sh=(.97+.03*ss(-1,.3,t.ny[m]))[:,None]; t.write(m,lo*(1-a[m][:,None])+C*sh*a[m][:,None],og)
def penguin(t):
    c=t.lowc(); x,y,z=t.x,t.y,t.z; org=(warm(c)>75)&(c[:,0]>110); ft=t.bone('BLf','BRf')
    foot=(abs(abs(x)-.17)<.105)&(z>-.035)&(z<.205)&(y<.078)&(ft>.3); bad=org&~foot&(y<.2)&(z<.3); bad|=(y<.15)&(z<-.01)&~foot; t.fill(bad,~org&(y<.4)&(y>.15)&(ft<.05),.05,0,within=~foot)
    t.relow(); c=t.lowc(); org=(warm(c)>75)&(c[:,0]>110); sole=foot&(y<.05); t.fill(sole&(~org),org&foot,.03,.012,within=foot)
    t.relow(); s=foot&(t.ny<-.6); t.smooth(s,.09)
def kangaroo(t):
    c=t.lowc(); x,y,z=t.x,t.y,t.z; org=(warm(c)>70)&(c[:,0]>130); ax=abs(x)
    bad=((warm(c)<94)|(lum(c)<92))&(y<.27)&((ax>.14)|(z<.2)); t.fill(bad,(warm(c)>104)&(y<.4)&(lum(c)>105),.05,.028,within=(ax>.13)|(z<.22))
    t.relow(); c=t.lowc(); foot=(t.bone('BLf','BRf')>.35)&(ax>.08)
    m=foot&(z<.4)&(y<.2); a=(1-ss(.33,.40,z)); t.smooth(m,.07,a)
    t.relow(); s=foot&(t.ny<-.55); t.smooth(s,.09)
    t.relow(); c=t.lowc(); m=(y>.16)&(y<.95)&(warm(c)>70)&(t.bone('head','FL','FR')<.4)&(z<.24); t.smooth(m,.10,ss(.16,.24,y)*(1-ss(.85,.95,y))*(1-ss(.12,.24,z)))
def sdpoly(px,py,V):
    V=np.array(V,float); d=np.full(len(px),9.); ins=np.zeros(len(px),bool); n=len(V)
    for i in range(n):
        a,b=V[i],V[(i+1)%n]; e=b-a; w=np.c_[px-a[0],py-a[1]]; h=np.clip((w@e)/(e@e),0,1); d=np.minimum(d,np.hypot(*(w-h[:,None]*e).T)); c=((a[1]>py)!=(b[1]>py)); xx=np.where(c,(b[0]-a[0])*(py-a[1])/np.where(b[1]-a[1]==0,1e-9,b[1]-a[1])+a[0],9e9); ins^=c&(px<xx)
    return np.where(ins,-d,d)
def polyline(px,py,V): # 가장 가까운 거리(왼쪽 +)
    V=np.array(V,float); D=np.full(len(px),9.); S=np.zeros(len(px))
    for a,b in zip(V[:-1],V[1:]):
        e=b-a; w=np.c_[px-a[0],py-a[1]]; h=np.clip((w@e)/(e@e),0,1); d=np.hypot(*(w-h[:,None]*e).T); q=d<D-1e-9; D[q]=d[q]; S[q]=np.sign(e[0]*w[q,1]-e[1]*w[q,0])
    return D*np.where(S==0,1,S)
def flat(t,mask,C,shade=.1): # 한 색 + 아래쪽만 살짝 어둡게
    C=np.asarray(C,float); C=np.repeat(C[None],mask.sum(),0) if C.ndim==1 else C; return C*(1-shade*ss(.2,.95,-t.ny[mask]))[:,None]
def mole(t):
    c=t.lowc(); x,y,z=t.x,t.y,t.z; dark=(lum(c)<85)&(t.bone('FL','FR')<.3); side=(x>.2)&(y>.2)&(y<.8)&(z<.14)&(z>-.32); bad=side&(lum(c)>84)&(t.bone('FL')<.35); print('  disc',bad.sum())
    t.fill(bad,dark&(z<.2),.07,.055,within=t.bone('FL')<.6); t.relow(); c=t.lowc(); tl=(z<-.36)&(y<.45); bad=tl&((lum(c)>90)|(warm(c)>30)); print('  tail',bad.sum()); t.fill(bad,(lum(c)<85)&(z<-.1),.08,.03,within=z<-.33); t.softn(lambda P:(P[:,0]>.2)&(P[:,1]>.2)&(P[:,1]<.72)&(P[:,2]<.17)&(P[:,2]>-.3),.06,200)
def rabbit(t):
    x,y,z=t.x,t.y,t.z; ax=abs(x); sg=np.sign(x); Y=[.9,.92,1.0,1.1,1.2,1.27,1.31]; cx=np.interp(y,Y,[.135,.138,.145,.152,.159,.163,.165]); cz=np.interp(y,Y,[.178,.176,.175,.173,.171,.170,.170])
    c=t.lowc(); pk=(y>.83)&(y<.97)&(c[:,0]-c[:,1]>26)&(ax>.05); t.fill(pk,(y>.78)&(y<1.0)&(c[:,0]-c[:,1]<20)&(lum(c)>195),.05,.03,within=y>.82); t.relow(); c=t.lowc()
    ph=np.degrees(np.arctan2(ax-cx,z-cz)); ear=(y>.93)&(t.bone('earL','earR')>.1)|((y>.90)&(ax>.09)); cream=np.array([250,236,214.]); back=ear&(abs(ph)>120)&(y>1.0); cream=np.median(c[(y>.80)&(y<.88)&(ax<.12)&(z>.1)],0); print('  cream',cream.round()); pink=np.array([246,196,168.])
    q=np.clip((y-1.065)/.165,-1,1); w=52*np.sqrt(1-q*q); a=1-ss(-5,6,abs((ph-30+180)%360-180)-w); a*=(abs(y-1.065)<.165); rim=np.exp(-((abs((ph-30+180)%360-180)-w-9)/8)**2)*(abs(y-1.065)<.16)
    lo=flat(t,ear,cream,.04)*(1-a[ear][:,None])+pink*(1-.05*(1-abs(q[ear])))[:,None]*a[ear][:,None]; lo*=(1-.05*rim[ear])[:,None]; t.write(ear,lo,back&(lum(c)>150),ss(.90,.955,y))
    # 등 자국, 턱 밑
    t.relow(); m=(y>.45)&(y<.86)&(z<.02)&(t.bone('head')<.9); mk=(y>.62)&(ax<.2)&(z<-.02)&(z>-.36); t.write(m,t.near(m,m&~mk,.15,k=500,cap=2500),m,ss(.45,.55,y)*(1-ss(-.05,.02,z)))
    # 발가락 선: 앞발·뒷발에 두 줄씩
    P=np.c_[x,y,z]; dim=np.zeros(len(x))
    for sx in (1,-1):
        for cx_,z0,yt,lo_ in ((.115,.30,.115,.2),(.243,.12,.085,.03)):
            f=(x*sx>0)&(y<yt+.02)&(z>lo_)&(t.nz>-.1); 
            q=f&(abs(x*sx-cx_)<(.09 if cx_<.2 else .055))
            if q.sum()<50: continue
            xs=x[q]*sx; mid=(np.percentile(xs,2)+np.percentile(xs,98))/2; hw=(np.percentile(xs,98)-np.percentile(xs,2))/2; zt=np.percentile(z[q],99.5); print('  toe',sx,round(mid,3),round(hw,3),round(zt,3))
            for o in (-.30,.30): l=mid+o*hw; dim=np.maximum(dim,q*np.exp(-((x*sx-l)/.0065)**2)*ss(zt-.085,zt-.05,z)*ss(.012,.03,y))
    m=dim>.02; t.img[t.ids[m][:,0],t.ids[m][:,1]]*=(1-dim[m][:,None]*np.array([.16,.23,.32])); t.touched[t.ids[m][:,0],t.ids[m][:,1]]=True
    t.relow(); m=(y>.36)&(y<.60)&(z>-.05)&(t.bone('FLf','FRf')<.3); t.smooth(m,.07,ss(.36,.42,y)*(1-ss(.54,.60,y))*ss(-.05,.03,z)); t.close(1.2)
def wolf(t):
    c=t.lowc(); x,y,z=t.x,t.y,t.z; ax=abs(x); gray=(warm(c)<26)&(lum(c)<175); ear=(y>.86)&(ax>.08)
    f=(y>.85)&(y<.99)&(z<.275)&(z>.06)&(ax>.17); gd=gray&(y>.8)&(y<1.05)&(ax>.12)&(z<.31)&(z>.02)&~((y>.88)&(y<.96)&(z>.09)&(z<.24)); t.write(f,t.near(f,gd,.05,k=300,cap=4000),gray&(ax>.2)&(y>.5)&(z<-.1),ss(.85,.885,y)*(1-ss(.95,.99,y))*(1-ss(.235,.275,z))*ss(.06,.10,z))
    t.relow(); c=t.lowc(); beige=np.median(c[(y>.94)&(y<1.05)&(warm(c)>30)&(z>.31)&ear],0); V=[(.222,1.130),(.266,.95),(.225,.955),(.15,.995),(.175,1.06)]; d=sdpoly(ax,y,V)-.028; front=(t.nz>-.02)&(z>.2)&(y>.88)
    og=np.median(c[ear&(y>1.08)&gray],0); m=front&(d<.05); a=1-ss(-.007,.005,d); lo=flat(t,m,og,0)*(1-.10*np.exp(-(d[m]/.018)**2))[:,None]*(1-a[m][:,None])+beige*(1-.10*ss(-.035,-.0,d[m]))[:,None]*a[m][:,None]; t.write(m,lo,ear&gray,1-ss(.03,.05,d))
    # 등·머리 위 네모 자국과 꼬리 줄
    t.relow(); m=(y>.5)&(z<.10)&(z>-.42)&(ax<.27)&(t.ny>.15)&(t.bone('tail','tail2')<.3)&(t.bone('head')<.6); c=t.lowc(); g=m&~((ax<.20)&(z<.02)&(z>-.34)); t.write(m,t.near(m,g,.12,k=400,cap=2500),(ax>.2)&(y>.5)&(z<-.1)&(z>-.4)&gray,(1-ss(.20,.27,ax))*(1-ss(.03,.09,z))*ss(-.42,-.36,z))
    t.relow(); m=(y>.90)&(ax<.16)&(z<.44)&(t.ny>.15); g=(y>.84)&(ax<.20)&(z<.44)&(t.ny>.1)&~((ax<.11)&(z>.20)&(z<.375))&(warm(t.lowc())<30)&(lum(t.lowc())>105); t.write(m,t.near(m,g,.10,k=400,cap=2500),gray&(ax>.2)&(y>.5)&(z<-.1),(1-ss(.09,.15,ax))*(1-ss(.36,.42,z)))
    t.relow(); tl=t.bone('tail','tail2')>.3; m=tl&(y>.33); t.write(m,t.near(m,m,.05,k=200),gray&(ax>.2)&(y>.5)&(z<-.1),ss(.33,.38,y))
def turtle(t):
    c=t.lowc(); x,y,z=t.x,t.y,t.z; ax=abs(x); v=-z; sh=(t.bone('head','FL','FR','BL','BR','tail')<.4)&(t.ny>.05)&(y>.5)
    V=[(-.14,.485),(.14,.485),(.365,.30),(.385,.03),(.17,-.250),(-.17,-.250),(-.385,.03),(-.365,.30)]; k=np.maximum(t.ny,.35); d=sdpoly(x,v,V)/k
    top=sh&(d<.13)&~((v<-.235)&(d>0)); org=np.median(c[(ax<.15)&(abs(z)<.15)&(y>.8)],0)*[.93,.90,.84]; olv=np.median(c[sh&(warm(c)>35)&(c[:,0]<165)&(d>.02)&(d<.2)],0)
    ol=sh&(c[:,0]-c[:,1]<28)&(d>.0); print('  olive',ol.sum(),olv.round(),org.round())
    n=top; lo=t.near(n,ol,.05); a=1-ss(-.006,.006,d); q=np.minimum(1,1.06-.10*ss(-.10,-.0,d)); L=lo*(1-a[n][:,None])+(org*q[n][:,None])*a[n][:,None]
    gr=np.exp(-(d/.011)**2)
    L*=(1-.42*gr[n])[:,None]; t.write(n,L,sh&(d<-.05),1-ss(.10,.13,d))
def nape(t): # 다람쥐 목덜미·등 줄무늬
    t.relow(); c=t.lowc(); x,y,z=t.x,t.y,t.z; ax=abs(x); psi=np.degrees(np.arctan2(ax,-z)); body=(t.bone('tail','tail2')<.38)&(t.bone('FL','FR')<.3)&(t.bone('earL','earR')<.3)
    P=[(130,.725),(100,.627),(80,.562),(64,.500),(54,.430),(48,.345),(45,.25),(44,.08)]; K=.0045; d=-polyline(psi*K,y,[(a*K,b) for a,b in P]) ; d*=np.sign(np.median(d[(psi>80)&(psi<90)&(y<.45)&(y>.3)]))
    dk=np.median(c[body&(lum(c)<95)&(psi>40)&(psi<100)&(y>.45)&(y<.68)],0); cr=np.median(c[body&(lum(c)>175)&(psi>50)&(psi<95)&(y>.45)&(y<.7)],0); rust=np.median(c[(y>.95)&(z<.2)&(ax>.09)&(ax<.18)&(warm(c)>60)],0); print('  colors',dk.round(),cr.round(),rust.round())
    j=.004*noise(t,90); dd=d+j; og=(warm(c)>82)&(lum(c)>95)&(lum(c)<165)&body&(psi>75)&(y<.4)&(y>.1); m=body&(psi<100)&(y<.56)&(y>.035)&(z>-.147-.05*ss(.30,.42,y))
    tan=t.near(m,og,.07); e=.007; A=1-ss(-e,e,abs(dd)-.030); Dk=1-ss(-e*1.6,e*1.6,dd-.086); L=tan*(1-Dk[m][:,None])+dk*Dk[m][:,None]; L=L*(1-A[m][:,None])+cr*A[m][:,None]
    A2=1-ss(-e,e,abs(dd+.128)-.030); L=L*(1-A2[m][:,None])+cr*A2[m][:,None]; al=(1-ss(.44,.53,y))*(1-ss(78,98,psi+0*y)); t.write(m,L,og,np.where(d>.16,np.minimum(al,1-ss(.16,.22,d)),al))
    # 목덜미: 머리 뒤에서 꼬리까지 적갈색 바탕, 머리 줄무늬를 이어서
    t.relow(); c=t.lowc(); yb=.752-2.2*ax**2; m=body&(z<.13)&(y<1.0)&(y>yb-.09)&(ax<.24)&(z>-.16)&(t.nz<.35); rg=(y>.86)&(ax>.10)&(warm(c)>75)&(lum(c)<150)&(z<.2)&body
    w=np.clip((.98-y)/.24,0,1); s0=.034+.012*w; s1=.080+.030*w; a=ax+.004*noise(t,80); D=1-ss(-.008,.008,a-s0); C=(1-ss(-.008,.008,a-s1))*(1-D); low=1-ss(0,.03,y-yb+.006*noise(t,70)); L=np.repeat(rust[None],m.sum(),0)*(1-.10*w[m])[:,None]
    L=L*(1-C[m][:,None])+cr*.97*C[m][:,None]; L=L*(1-D[m][:,None])+dk*D[m][:,None]; L=L*(1-low[m][:,None])+dk*.94*low[m][:,None]
    lim=np.interp(y,[.66,.76,.80,.84,.92,.96],[.140,.165,.165,.170,.165,.13]); al=(1-ss(lim-.012,lim+.022,ax))*(1-ss(.945,.985,y))*ss(-.09,-.075,y-yb)*(1-ss(.06,.13,z)); t.write(m,L,rg,al)
def squirrel(t):
    c=t.lowc(); x,y,z=t.x,t.y,t.z; ax=abs(x); arm=t.bone('FL','FR'); tail=t.bone('tail','tail2'); hd=t.bone('head'); fw=t.bone('BLf','BRf')
    foot=((ax-.158)/.088)**2+((z-.13)/.165)**2<1; foot&=(y<.078+.012*ss(.05,.25,z)); 
    # 몸통: 배는 크림, 옆은 황갈색으로 한 번에
    body=~foot&(arm<.25)&(tail<.3)&(hd<.25)&(y<.56)&(z>-.12); th=np.degrees(np.arctan2(ax,np.maximum(z+.12,.0)+.001)); th2=th+3*noise(t,55)
    dk=lum(c)<85; cr=(warm(c)<72)&(lum(c)>140); og=(warm(c)>82)&(lum(c)>95)&(lum(c)<165)
    cg=cr&body&(th<24)&(y>.05)&(z>.1); ogg=og&body&(th>52)&(y>.08)&(z<.16)
    reg=body&((th<70)|(y<.13)); a=ss(30,37,th2)[reg][:,None]; al=np.ones(len(x)); al*=1-ss(.50,.56,y); al*=np.where(y>.13,1-ss(60,70,th),1); al*=ss(-.12,-.06,z)
    lo=t.near(reg,cg,.05)*(1-a)+t.near(reg,ogg,.06)*a; lo*=(1-.10*ss(.3,.95,-t.ny[reg]))[:,None]; t.write(reg,lo,cg,al)
    F=np.array([116,80,57.]); m=foot; lo=np.repeat(F[None],m.sum(),0)*(1-.18*ss(.2,.9,-t.ny[m])[:,None]); t.write(m,lo,foot)
    nape(t)
def snake(t):
    x,y,z=t.x,t.y,t.z; r=np.hypot(x,z); neck=(y>.40)&(y<.66)&(z<.13)&(t.bone('head')>.25); t.smooth(neck,.05)
    # 똬리 맨 아래: 끊긴 진한 초록 조각을 둘레 방향으로 고르게(같은 높이끼리만 섞기)
    t.relow(); m=(y<.1)&(t.ny>-.93); Q=np.c_[x,y*7,z]; gi=np.where(m)[0]; gi=np.random.RandomState(0).choice(gi,min(len(gi),40000),False); T=cKDTree(Q[gi]); d,i=T.query(Q[m],k=260); w=np.exp(-(d/.09)**2/2); C=t.lowc()[gi]; lo=(C[i]*w[...,None]).sum(1)/w.sum(1,keepdims=True); t.write(m,lo,(y>.1)&(y<.16),1-ss(.075,.1,y))
if __name__=='__main__':
    src,rig,out=sys.argv[1:4]
    for n in sys.argv[4:]: print(n); t=Tex(f'{src}/{n}-game.glb',f'{rig}/{n}-game.glb',n); globals()[n](t); t.save(f'{out}/{n}-game.glb')
