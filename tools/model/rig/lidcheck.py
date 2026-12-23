import sys,json,re; import os; RIG_DIR=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,RIG_DIR); sys.path.insert(0,RIG_DIR+'/..'); GAME=os.path.abspath(RIG_DIR+'/../../..'); import numpy as np
from gridviews import gload,norm,H; from rast import render,vnormals
from PIL import Image
MARG=float(sys.argv[1]); NB=float(sys.argv[2]); ZK=float(sys.argv[3])
EY=json.loads(re.search(r'const EYES = (\{.*?\});',open(RIG_DIR+'/eyes.js').read()).group(1))
def sphere(nu=24,nv=12):
    V=[];F=[]
    for i in range(nv+1):
        th=np.pi*i/nv
        for j in range(nu): ph=2*np.pi*j/nu; V.append([np.sin(th)*np.cos(ph),np.cos(th),np.sin(th)*np.sin(ph)])
    for i in range(nv):
        for j in range(nu):
            a=i*nu+j;b=i*nu+(j+1)%nu;c=a+nu;d=b+nu; F+= [[a,c,b],[b,c,d]]
    return np.array(V),np.array(F)
SV,SF=sphere()
def rotz_to(n):
    z=np.array([0,0,1.0]); n=n/np.linalg.norm(n); v=np.cross(z,n); c=z@n
    if np.linalg.norm(v)<1e-9: return np.eye(3)
    vx=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); return np.eye(3)+vx+vx@vx/(1+c)
rows=[]
for sp in ['alpaca','cat','bird','lizard','bichon','mole']:
    P,UV,I,tex=gload(f'{GAME}/{sp}-game.glb'); P=norm(P,H[sp]); E=EY[sp]
    ims=[]
    for closed in (False,True):
        PP=[P]; II=[I]; UU=[UV]; off=len(P)
        col=np.array([int(E['c'][k:k+2],16) for k in (1,3,5)],np.uint8); tex2=tex.copy(); tex2[0:4,0:4]=col
        if closed:
            for x,y,z,rx,ry,dp,nx,ny,nz in E['e']:
                n=np.array([nx,ny,nz])*NB+np.array([0,0,1.0])*(1-NB); rz=dp+ZK*min(rx,ry); R=rotz_to(n)
                V=(SV*np.array([rx*MARG,ry*MARG,rz]))@R.T+np.array([x,y,z-dp])
                PP.append(V); II.append(SF+off); UU.append(np.full((len(V),2),1/2048,np.float32)); off+=len(V)
        Pa=np.concatenate(PP); Ia=np.concatenate(II); Ua=np.concatenate(UU)
        N=vnormals(Pa,Ia); ey=np.mean([e[1] for e in E['e']]); ex=np.mean([e[0] for e in E['e']])
        for yaw in (0,0.6):
            ims.append(render(Pa,Ia,Ua,tex2,yaw,300,170,N=N,pitch=-0.25,scale=480,center=np.array([ex+0.05*(yaw>0),ey-0.12]))[0])
    rows.append(np.concatenate([ims[0],ims[2],ims[3]],1))
Image.fromarray(np.concatenate(rows,0)).save('lids.png')
