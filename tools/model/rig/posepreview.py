import sys,io; import os; RIG_DIR=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,RIG_DIR); sys.path.insert(0,RIG_DIR+'/..'); GAME=os.path.abspath(RIG_DIR+'/../../..'); import numpy as np
from gridviews import gload,norm,H; from rast import render,vnormals; from skin import weights,pivots,BONES
from PIL import Image, ImageDraw
def eul(x,y,z):
    cx,sx,cy,sy,cz,sz=np.cos(x),np.sin(x),np.cos(y),np.sin(y),np.cos(z),np.sin(z)
    Rx=np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]]); Ry=np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]]); Rz=np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]])
    return Rx@Ry@Rz
BI={b:i for i,b in enumerate(BONES)}
POSES={
 'alpaca':{'walk':{'FL':(0.6,0,0),'BR':(0.6,0,0),'FR':(-0.6,0,0),'BL':(-0.6,0,0)},'A 뒷발차기':{'BL':(1.4,0,0),'BR':(1.4,0,0),'head':(-0.2,0,0),'tail':(-0.6,0,0)},'B 침':{'head':(0.55,0,0)},'dance':{'FL':(-1.75,0,0),'FR':(-0.85,0,0),'tail':(0,0.6,0)}},
 'cat':{'walk':{'FL':(0.6,0,0),'BR':(0.6,0,0),'FR':(-0.6,0,0),'BL':(-0.6,0,0)},'A 펀치':{'FL':(-1.7,0,0.25),'head':(0.15,0,0)},'B 하악':{'head':(0.35,0,0),'FL':(-1.1,0,0.3),'FR':(-1.1,0,-0.3)},'dance':{'FL':(-2.0,0,0.3),'FR':(-1.2,0,-0.3),'tail':(0,0,0.5)}},
 'bichon':{'walk':{'FL':(0.42,0,0),'BR':(0.42,0,0),'FR':(-0.42,0,0),'BL':(-0.42,0,0)},'A 오줌':{'BL':(0.2,0,1.2)},'B 짖기':{'head':(0.3,0,0),'tail':(0,0.6,0)},'dance':{'FL':(-1.0,0,0),'FR':(-1.0,0,0),'tail':(0,0.7,0),'head':(0,0,0.2)}},
 'bird':{'walk':{'BL':(-0.7,0,0),'WL':(0,0,0.35),'WR':(0,0,-0.35)},'A 날개':{'WL':(0,0,1.4),'WR':(0,0,-1.4)},'B 쪼기':{'head':(0.35,0,0)},'dance':{'WL':(0,0,1.7),'WR':(0,0,-1.7),'BL':(-0.6,0,0)}},
 'lizard':{'walk':{'FL':(0.5,0,0.2),'BR':(0.5,0,0),'FR':(-0.5,0,-0.2),'BL':(-0.5,0,0)},'A 올라타기':{'FL':(-1.0,0,0.5),'FR':(-1.0,0,-0.5),'BL':(0.6,0,0),'BR':(0.6,0,0),'tail':(-0.5,0.5,0)},'B 낼름':{'head':(0.4,0,0)},'dance':{'FL':(-1.7,0,0.4),'FR':(-0.7,0,-0.4),'tail':(0,0.9,0)}},
 'mole':{'walk':{'BL':(-0.7,0,0),'FL':(-0.5,0,0),'FR':(0.5,0,0)},'A 땅파기':{'FL':(-1.7,0,0.2),'FR':(-0.1,0,-0.2),'head':(0.3,0,0)},'B 나오기':{'FL':(-1.8,0,0.4),'FR':(-1.8,0,-0.4)},'dance':{'FL':(-1.3,-0.6,0.2),'FR':(-1.3,0.6,-0.2)}},
}
rows=[]
for sp in sys.argv[1:]:
    P,UV,I,tex=gload(f'{GAME}/{sp}-game.glb'); P=norm(P,H[sp])
    th,tw=tex.shape[:2]; col=tex[np.clip((UV[:,1]*th).astype(int),0,th-1),np.clip((UV[:,0]*tw).astype(int),0,tw-1)]
    J,W=weights(sp,P,col); piv=np.array(pivots(sp))
    ims=[]
    for name,pose in [('rest',{})]+list(POSES[sp].items()):
        Q=np.zeros_like(P)
        for k in range(4):
            out=P.copy()
            for bn,(rx,ry,rz) in pose.items():
                bi=BI[bn]; m=J[:,k]==bi
                out[m]=(P[m]-piv[bi])@eul(rx,ry,rz).T+piv[bi]
            Q+=out*W[:,k:k+1]
        N=vnormals(Q,I)
        im=render(Q,I,UV,tex,0.9,260,260,N=N,pitch=-0.25,scale=150,center=np.array([0.05,0.62]))[0]
        pil=Image.fromarray(im); ImageDraw.Draw(pil).text((4,4),name.split(' ')[0],fill=(0,0,0)); ims.append(np.array(pil))
    rows.append(np.concatenate(ims,1))
Image.fromarray(np.concatenate(rows,0)).save('poses_'+'_'.join(sys.argv[1:])+'.png')
