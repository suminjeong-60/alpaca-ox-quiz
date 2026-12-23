import sys,numpy as np,paint
from PIL import Image
paint.H.update(mole=1.0,rabbit=1.3,wolf=1.2,turtle=.92)
def grid(u,v,c,U,V,W,HH,sel):
    im=np.zeros((HH,W,3)); n=np.zeros((HH,W)); i=((u-U[0])/(U[1]-U[0])*W).astype(int); j=((V[1]-v)/(V[1]-V[0])*HH).astype(int); ok=sel&(i>=0)&(i<W)&(j>=0)&(j<HH); np.add.at(im,(j[ok],i[ok]),c[ok]); np.add.at(n,(j[ok],i[ok]),1); im=im/np.maximum(n,1)[...,None]; im[n==0]=(255,0,255); im=im.astype(np.uint8)
    return im
def ticks(im,U,V,du,dv):
    from PIL import ImageDraw
    p=Image.fromarray(im).resize((im.shape[1]*2,im.shape[0]*2),0); d=ImageDraw.Draw(p); W,HH=p.size
    x=np.ceil(U[0]/du)*du
    while x<U[1]: q=(x-U[0])/(U[1]-U[0])*W; d.line((q,0,q,HH),fill=(0,255,255)); d.text((q+2,2),f'{x:.2f}',fill=(255,255,0)); x+=du
    y=np.ceil(V[0]/dv)*dv
    while y<V[1]: q=(V[1]-y)/(V[1]-V[0])*HH; d.line((0,q,W,q),fill=(0,255,255)); d.text((2,q+2),f'{y:.2f}',fill=(255,255,0)); y+=dv
    return p
if __name__=='__main__':
    t=paint.Tex('pt2/squirrel-game.glb','walk/squirrel-game.glb','squirrel'); c=t.c; b=(t.bone('tail','tail2')<.4)&(t.bone('FL','FR')<.3)&(t.bone('BLf','BRf')<.5)&(t.bone('earL','earR')<.3); psi=np.degrees(np.arctan2(t.x,-(t.z-.0)))
    ticks(grid(psi,t.y,c,(-180,180),(0,1.15),480,360,b),(-180,180),(0,1.15),20,.1).save('out/u_sq.png')
    t=paint.Tex('src/turtle-game.glb','walk/turtle-game.glb','turtle'); c=t.c; print('turtle',t.x.min(),t.x.max(),t.z.min(),t.z.max(),t.y.max()); s=(t.bone('head','FL','FR','BL','BR','tail')<.5)&(t.ny>-.1)
    ticks(grid(t.x,-t.z,c,(-.5,.5),(-.6,.6),400,480,s),(-.5,.5),(-.6,.6),.1,.1).save('out/u_tu.png')
