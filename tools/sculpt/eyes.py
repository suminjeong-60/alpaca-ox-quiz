import numpy as np, sys, json
from scipy import ndimage as nd
from seg import masks
def find_eyes(name):
    im,m,bg,mr=masks(name); lum=im.mean(2); sat=im.max(2)-im.min(2)
    out=[]
    for k,(a,b) in enumerate(mr):
        sub=m[:,a:b]; rows=np.where(sub.any(1))[0]; cols=np.where(sub.any(0))[0]; g=rows.max()-2; c=(cols.min()+cols.max())/2+a
        dark=(lum<70)&m; dark[:,:a]=0; dark[:,b:]=0
        dark=nd.binary_fill_holes(nd.binary_closing(dark,iterations=2))
        lab,n=nd.label(dark); res=[]
        for i in range(1,n+1):
            ys,xs=np.where(lab==i); A=len(ys)
            if A<150 or A>6000: continue
            h=ys.max()-ys.min()+1; w=xs.max()-xs.min()+1
            if not (0.5<h/w<2.2): continue
            fill=A/(h*w)
            if fill<0.55: continue
            res.append(dict(x=float(xs.mean()-c),y=float(g-ys.mean()),A=A,h=int(h),w=int(w)))
        out.append(res)
    return out
if __name__=='__main__':
    for n in sys.argv[1:]:
        r=find_eyes(n); print(n); [print(' ',k,[ (round(e['x']),round(e['y']),e['A']) for e in v]) for k,v in enumerate(r)]
