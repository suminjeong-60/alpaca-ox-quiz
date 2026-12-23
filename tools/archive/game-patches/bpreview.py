import sys; sys.path.insert(0,'/home/user/rig'); sys.path.insert(0,'/home/user/scripts'); import numpy as np
from gridviews import gload,norm,H; from rast import render,vnormals; from skin import weights,pivots,BONES
from PIL import Image, ImageDraw
from posepreview import eul
BI={b:i for i,b in enumerate(BONES)}
def bEnv(u): return np.sin(u/0.2*np.pi/2) if u<0.2 else np.sin((1-u)/0.2*np.pi/2) if u>0.8 else 1
def bThrust(u): return 0 if (u<0.1 or u>0.9) else max(0,np.sin((u-0.1)/0.8*2*np.pi*2-np.pi/2)*0.5+0.5)
def motion(sp,u):
    T={}; env=bEnv(u); prx=0; pz=0; arch=0
    if sp=='cat': T['tail']=(1.45*env,0,0); T['FL']=(0.22*env,0,0); T['FR']=(0.22*env,0,0); T['BL']=(-0.25*env,0,0); T['BR']=(-0.25*env,0,0); T['head']=(0.22*env,0,0); arch=0.2*env; prx=0.05*env; pz=-0.06*env
    if sp=='bichon':
        p=(u*2)%1; T['head']=((-0.4*(p/0.35)) if p<0.35 else (-0.4+0.65*np.sin((p-0.35)/0.65*np.pi)),0,0); T['FL']=(-0.25*env,0,0); T['FR']=(-0.25*env,0,0)
        prx=-0.18*(p/0.35) if p<0.35 else -0.18+0.32*np.sin((p-0.35)/0.65*np.pi); pz=0.06*env
    if sp=='bird': th=bThrust(u); T['head']=(0.55*th,0,0); T['WL']=(0,0,0.3*env); T['WR']=(0,0,-0.3*env); T['tail']=(-0.4*env,0,0); prx=0.32*env+0.15*th; pz=0.18*th
    if sp=='lizard':
        w=u/0.3 if u<0.3 else 1 if u<0.65 else (1-u)/0.35; sw=0 if u<0.3 else (u-0.3)/0.35 if u<0.65 else 1
        T['head']=((0.25-0.6*sw)*w,0,0); T['FL']=(-0.3*w,0,0.2*w); T['FR']=(-0.3*w,0,-0.2*w); prx=0.08*env; pz=0.1*env
    return T,prx,pz,arch
rows=[]
for sp in sys.argv[1:]:
    P,UV,I,tex=gload(f'/home/user/site/{sp}-game.glb'); P=norm(P,H[sp])
    th,tw=tex.shape[:2]; col=tex[np.clip((UV[:,1]*th).astype(int),0,th-1),np.clip((UV[:,0]*tw).astype(int),0,tw-1)]
    J,W=weights(sp,P,col); piv=np.array(pivots(sp)); w0=(W*(J==0)).sum(1)
    ims=[]
    for u in [0,0.15,0.3,0.45,0.6,0.75]:
        T,prx,pz,arch=motion(sp,u)
        Pa=P.copy(); fz=np.maximum(0,1-((P[:,2]-0.06)/0.5)**2); Pa[:,1]+=arch*w0*fz*np.clip((P[:,1]-0.12)/0.25,0,1)
        hl=arch*0.98
        Q=np.zeros_like(P)
        for k in range(4):
            out=Pa.copy()
            for bn,(rx,ry,rz) in T.items():
                bi=BI[bn]; m=J[:,k]==bi; pv=piv[bi].copy()
                if bi==1: pv[1]+=hl
                out[m]=(P[m]-piv[bi])@eul(rx,ry,rz).T+pv
            if 'head' not in T: m=J[:,k]==1; out[m]=P[m]+[0,hl,0]
            Q+=out*W[:,k:k+1]
        Q=Q@eul(prx,0,0).T; Q[:,2]+=pz; Q[:,1]-=min(0,Q[:,1].min())
        N=vnormals(Q,I)
        im=render(Q,I,UV,tex,1.35,240,240,N=N,pitch=-0.15,scale=140,center=np.array([0.0,0.62]))[0]
        pil=Image.fromarray(im); ImageDraw.Draw(pil).text((4,4),f'{sp} u={u}',fill=(0,0,0)); ims.append(np.array(pil))
    rows.append(np.concatenate(ims,1))
Image.fromarray(np.concatenate(rows,0)).save('/home/user/shots/bskills.png'); print('ok')
