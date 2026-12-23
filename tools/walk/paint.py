# 텍스처 다듬기: 표면 자리(3D)로 고른 곳의 색을 주변 털색으로 메워요. 모양은 그대로.
import io,sys,os,numpy as np
from PIL import Image
from scipy.spatial import cKDTree
from scipy import ndimage as nd
from glbio import Glb
H=dict(kangaroo=1.45,squirrel=1.15,penguin=1.05,camel=1.4,snake=1.2,fox=1.15)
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
    def near(s,mask,good,sig=.03,k=40,seed=0):
        gi=np.where(good)[0]; rs=np.random.RandomState(seed); gi=gi if len(gi)<30000 else rs.choice(gi,30000,False); Q=np.c_[s.x,s.y,s.z]; T=cKDTree(Q[gi]); d,i=T.query(Q[mask],k=k); d=d-d[:,:1]; w=np.exp(-(d/sig)**2/2)+1e-6; C=s.lowc()[gi]; return (C[i]*w[...,None]).sum(1)/w.sum(1,keepdims=True)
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
    # 배: 네모난 크림 조각을 부드러운 타원으로
    t.relow(); c=t.lowc(); body=(t.bone('root','hips')>.25)&(y<.5)&(z>-.46)&(z<.08)&(y>.2); E=np.sqrt(((z+.19)/.25)**2+((y-.2)/(.165))**2)+.05*noise(t,70); a=1-ss(.86,1.0,E)
    crm=(warm(c)<75)&(lum(c)>115); C=np.median(c[crm&body],0); og=(warm(c)>75)&(lum(c)>95)&(y>.2)&(y<.62)&(z>-.5)&(z<.12)&(E>1.05); m=body&(E<1.5)&(t.bone('FL','FR','BL','BR')<.6); lo=t.near(m,og,.05); sh=(.97+.03*ss(-1,.3,t.ny[m]))[:,None]; t.write(m,lo*(1-a[m][:,None])+C*sh*a[m][:,None],og)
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
def snake(t):
    x,y,z=t.x,t.y,t.z; r=np.hypot(x,z); neck=(y>.40)&(y<.66)&(z<.13)&(t.bone('head')>.25); t.smooth(neck,.05)
    # 똬리 맨 아래: 끊긴 진한 초록 조각을 둘레 방향으로 고르게(같은 높이끼리만 섞기)
    t.relow(); m=(y<.1)&(t.ny>-.93); Q=np.c_[x,y*7,z]; gi=np.where(m)[0]; gi=np.random.RandomState(0).choice(gi,min(len(gi),40000),False); T=cKDTree(Q[gi]); d,i=T.query(Q[m],k=260); w=np.exp(-(d/.09)**2/2); C=t.lowc()[gi]; lo=(C[i]*w[...,None]).sum(1)/w.sum(1,keepdims=True); t.write(m,lo,(y>.1)&(y<.16),1-ss(.075,.1,y))
if __name__=='__main__':
    src,rig,out=sys.argv[1:4]
    for n in sys.argv[4:]: print(n); t=Tex(f'{src}/{n}-game.glb',f'{rig}/{n}-game.glb',n); globals()[n](t); t.save(f'{out}/{n}-game.glb')
