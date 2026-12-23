# measure the whole visible eye (pupil + iris + white + outline) around each pupil, front render of the game model
import sys,json; import os; RIG_DIR=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,RIG_DIR); sys.path.insert(0,RIG_DIR+'/..'); GAME=os.path.abspath(RIG_DIR+'/../../..'); import numpy as np
from gridviews import gload,norm,H; from rast import raster,view,vnormals
from PIL import Image, ImageDraw
E=json.load(open(RIG_DIR+'/eyes.json'))
LID={'alpaca':'#f3ede4','cat':'#f2cca2','bichon':'#f2eee8','bird':'#efd8bc','lizard':'#f79c56','mole':'#5b5152'}
out={}; crops=[]
for sp in sys.argv[1:]:
    P,UV,I,tex=gload(f'{GAME}/{sp}-game.glb'); P=norm(P,H[sp]); N=vnormals(P,I)
    W=1200; s=W/1.6; V=view(P,0,0); cy=H[sp]*0.55; sx=V[:,0]*s+W/2; sy=W/2-(V[:,1]-cy)*s
    zb,tid,b0,b1=raster(sx,sy,V[:,2],I,W,W); th,tw=tex.shape[:2]; m=tid>=0; t=tid[m]; w0=b0[m]; w1=b1[m]; w2=1-w0-w1
    uv=UV[I[t,0]]*w0[:,None]+UV[I[t,1]]*w1[:,None]+UV[I[t,2]]*w2[:,None]
    col=np.full((W,W,3),255.0); col[m]=tex[np.clip((uv[:,1]*th).astype(int),0,th-1),np.clip((uv[:,0]*tw).astype(int),0,tw-1)]
    pos=np.zeros((W,W,3)); pos[m]=P[I[t,0]]*w0[:,None]+P[I[t,1]]*w1[:,None]+P[I[t,2]]*w2[:,None]
    res=[]
    for e in E[sp]:
        px=e['p'][0]*s+W/2; py=W/2-(e['p'][1]-cy)*s
        from scipy import ndimage as nd
        fur=np.array([int(LID[sp][i:i+2],16) for i in (1,3,5)])
        r0=e['r']*s; win=int(r0*5); x0,y0=int(px)-win,int(py)-win
        sub=col[y0:y0+2*win,x0:x0+2*win]; msub=m[y0:y0+2*win,x0:x0+2*win]
        far=(np.abs(sub-fur).max(2)>48)&msub
        far=nd.binary_opening(far,iterations=2); lab,_=nd.label(far); L=lab[win,win]
        if L==0: L=lab[nd.distance_transform_edt(lab==0,return_distances=False,return_indices=True)[:,win,win][0],nd.distance_transform_edt(lab==0,return_distances=False,return_indices=True)[:,win,win][1]]
        blob=nd.binary_fill_holes(lab==L); ys,xs=np.where(blob)
        ex=(xs.min()+xs.max())/2+x0; ey=(ys.min()+ys.max())/2+y0; rx=(xs.max()-xs.min())/2; ry=(ys.max()-ys.min())/2
        res.append(dict(cx=round(float((ex-W/2)/s),3),cy=round(float(cy-(ey-W/2)/s),3),rx=round(float(rx/s),3),ry=round(float(ry/s),3),z=round(float(pos[int(ey),int(ex),2]),3)))
        pil=Image.fromarray(col.astype(np.uint8)); dr=ImageDraw.Draw(pil)
    for r in res:
        px=r['cx']*s+W/2; py=W/2-(r['cy']-cy)*s; RX=r['rx']*s; RY=r['ry']*s
        dr.ellipse([px-RX,py-RY,px+RX,py+RY],outline=(0,255,0),width=2)
    ys=int(W/2-(np.mean([r['cy'] for r in res])-cy)*s); crops.append(np.array(pil)[max(0,ys-150):ys+150, 300:900])
    out[sp]=res; print(sp,res)
json.dump(out,open(RIG_DIR+'/eyes2.json','w'))
Image.fromarray(np.concatenate(crops,0)).save('eyes_measure.png')
