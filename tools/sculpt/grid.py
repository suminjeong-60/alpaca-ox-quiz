import numpy as np, sys
from PIL import Image, ImageDraw
import build
name=sys.argv[1]
im,m,P=build.panels(name)
out=[]
for k in (0,2):
    p=P[k]; a,b=p['a'],p['b']; g=p['ground']; c=p['c']
    top=max(p['top']-20,0); crop=Image.fromarray(im[top:g+15, a-15:b+15].astype(np.uint8)).convert('RGB')
    d=ImageDraw.Draw(crop); W,H=crop.size
    ox=c-(a-15); oy=g-top
    for v in range(-400,401,25):
        x=ox+v
        if 0<=x<W: d.line([(x,0),(x,H)],fill=(255,0,0) if v%100==0 else (0,160,255) if v%50==0 else (200,200,200),width=1)
        if v%50==0 and 0<=x<W: d.text((x+2,2),str(v),fill=(255,0,0))
    for v in range(0,800,25):
        y=oy-v
        if 0<=y<H: d.line([(0,y),(W,y)],fill=(255,0,0) if v%100==0 else (0,160,255) if v%50==0 else (200,200,200),width=1)
        if v%50==0 and 0<=y<H: d.text((2,y-12),str(v),fill=(255,0,0))
    out.append(crop)
Wt=sum(o.size[0] for o in out)+10; Ht=max(o.size[1] for o in out)
c=Image.new('RGB',(Wt,Ht),'white'); x=0
for o in out: c.paste(o,(x,0)); x+=o.size[0]+10
c.save(f'out/{name}_grid.png'); print(c.size)
