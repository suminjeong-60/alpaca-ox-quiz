import sys,io; import os; RIG_DIR=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,RIG_DIR); sys.path.insert(0,RIG_DIR+'/..'); GAME=os.path.abspath(RIG_DIR+'/../../..'); import numpy as np
from gridviews import gload,norm,H; from rast import render,vnormals; from skin import weights,pivots,BONES
from PIL import Image
cols=np.array([[230,230,230],[255,80,80],[60,160,255],[0,90,200],[60,220,80],[0,140,40],[255,180,0],[200,80,255],[120,0,200]])
def texcol(P,UV,tex):
    h,w=tex.shape[:2]; return tex[np.clip((UV[:,1]*h).astype(int),0,h-1),np.clip((UV[:,0]*w).astype(int),0,w-1)]
rows=[]
for sp in sys.argv[1:]:
    P,UV,I,tex=gload(f'{GAME}/{sp}-game.glb'); P=norm(P,H[sp]); N=vnormals(P,I)
    J,W=weights(sp,P,texcol(P,UV,tex))
    vc=np.zeros((len(P),3))
    for k in range(4): vc+=cols[J[:,k]]*W[:,k:k+1]
    # paint via a 1-pixel-per-vertex trick: make a texture where each vertex has its own uv
    n=len(P); side=int(np.ceil(np.sqrt(n))); t2=np.zeros((side,side,3),np.uint8); t2.reshape(-1,3)[:n]=vc.astype(np.uint8)
    uv2=np.stack([(np.arange(n)%side+0.5)/side,(np.arange(n)//side+0.5)/side],1)
    ims=[render(P,I,uv2,t2,y,300,300,N=N,pitch=p,scale=190,center=np.array([0,0.7]))[0] for y,p in [(0,0),(np.pi/2,0),(0.8,-0.4),(np.pi*0.8,-0.4)]]
    rows.append(np.concatenate(ims,1))
Image.fromarray(np.concatenate(rows,0)).save('rig_'+'_'.join(sys.argv[1:])+'.png')
