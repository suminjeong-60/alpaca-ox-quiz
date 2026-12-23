from PIL import Image
import numpy as np, base64, io, json
out={}
def enc(c,sp):
    c.save(sp+'.jpg',quality=85); b=io.BytesIO(); c.save(b,'JPEG',quality=80); out[sp]='data:image/jpeg;base64,'+base64.b64encode(b.getvalue()).decode()
def fin(im,sp):
    im=im.convert('RGB'); a=np.array(im).astype(int); bg=np.median(np.concatenate([a[:4].reshape(-1,3),a[:, :4].reshape(-1,3)]),0)
    d=np.abs(a-bg).sum(2)>36
    col=d.sum(0)>2; xs=np.where(col)[0]; x0=xs[0]; x1=x0; gap=0
    for x in range(x0,len(col)):
        if col[x]: x1=x; gap=0
        else:
            gap+=1
            if gap>12: break
    rows=np.where(d[:,x0:x1+1].sum(1)>2)[0]; y0,y1=rows[0],rows[-1]
    a2=np.array(im); a2[:, :max(0,x0-3)]=bg; a2[:, x1+4:]=bg; im=Image.fromarray(a2)
    cx,cy=(x0+x1)//2,(y0+y1)//2; s=int(max(x1-x0,y1-y0)*1.1)//2
    c=Image.new('RGB',(2*s,2*s),tuple(int(v) for v in bg)); c.paste(im.crop((max(0,cx-s),max(0,cy-s),min(im.width,cx+s),min(im.height,cy+s))),(max(0,s-cx),max(0,s-cy)))
    enc(c.resize((96,96),Image.LANCZOS),sp)
for sp in ['penguin','fox','wolf','rabbit','kangaroo','camel','snake','turtle','squirrel']: fin(Image.open(f'/home/user/m3d/refs/{sp}.png'),sp)
for sp in ['cat','bichon','bird','lizard','mole']: fin(Image.open(f'/mnt/project-files/alpaca-ox/models/refs/{sp}.png').crop((0,0,627,627)),sp)
fin(Image.open('/tmp/alp.png'),'alpaca')
json.dump(out,open('icons.json','w')); print(sum(len(v) for v in out.values()))
ims=[Image.open(k+'.jpg') for k in out]; s=Image.new('RGB',(96*len(ims),96)); [s.paste(im,(i*96,0)) for i,im in enumerate(ims)]; s.save('/tmp/icons.png')
