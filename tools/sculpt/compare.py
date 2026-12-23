import numpy as np, sys
from PIL import Image
from rast import render
import rast, os
if os.environ.get('LIT','0')=='0':
    _orig=rast.render

from seg import masks
name=sys.argv[1]
d=np.load(f'out/{name}_final.npz'); tex=np.array(Image.open(f'out/{name}_tex.png')); V=d['raw']; f=d['f'].astype(np.int64); uv=d['uv']
im,m,bg,mr=masks(name)
rows=np.where(m.any(1))[0]; t0=max(rows.min()-int(os.environ.get("TOPPAD","70")),0); t1=min(rows.max()+15,m.shape[0])
yaws=[0,np.pi/2,-np.pi/2,np.pi]
top=[]; bot=[]
for k,(a,b) in enumerate(mr):
    sub=m[:,a:b]; r=np.where(sub.any(1))[0]; cols=np.where(sub.any(0))[0]; g=r.max()-2; c=(cols.min()+cols.max())/2+a
    W=b-a+30; H=t1-t0
    # model centre in view coords must land at panel centre: view x of point = c_img - (a-15)
    ref=im[t0:t1,a-15:b+15].astype(np.uint8)
    rimg,_=render(V,f,uv,tex,yaws[k],W,H,scale=1.0,center=(W/2-(c-(a-15)),(g-t0)-H/2) if False else None,bg=tuple(int(x) for x in bg))
    # explicit placement: center param is in view units; screen x = (vx-cx)*1+W/2 -> want vx=0 at c-(a-15)
    cx=W/2-(c-(a-15)); cy=(g-t0)-H/2
    rimg,_=render(V,f,uv,tex,yaws[k],W,H,scale=1.0,center=(cx,cy),bg=tuple(int(x) for x in bg))
    top.append(ref); bot.append(rimg)
# three-quarter views of the model (no reference exists for these angles)
    pass
tq=[render(V,f,uv,tex,y,360,360,bg=tuple(int(x) for x in bg),pitch=p)[0] for y,p in ((0.7,-0.2),(-0.7,-0.2),(2.4,-0.2))]
tq=np.concatenate(tq,1)
c=np.concatenate([np.concatenate(top,1),np.concatenate(bot,1)],0)
pad=np.full((tq.shape[0],c.shape[1],3),int(bg[0]),np.uint8); pad[:,:tq.shape[1]]=tq[:,:c.shape[1]]
c=np.concatenate([c,pad],0)  # three-quarter
Image.fromarray(c).save(sys.argv[2] if len(sys.argv)>2 else f'out/{name}_cmp.png'); print(c.shape)
