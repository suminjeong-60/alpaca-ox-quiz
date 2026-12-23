import numpy as np, sys, json
from PIL import Image
from scipy import ndimage as nd
def masks(name):
    im=np.array(Image.open(f'refs/{name}.png').convert('RGB')).astype(float)
    H,W,_=im.shape
    # background: median of border
    b=np.concatenate([im[:8].reshape(-1,3),im[-8:].reshape(-1,3),im[:,:8].reshape(-1,3),im[:,-8:].reshape(-1,3)])
    bg=np.median(b,0); g=nd.gaussian_filter(im,(1.5,1.5,0)); d=np.abs(g-bg).max(2)
    gm=g.mean(2); ls=np.sqrt(np.maximum(nd.uniform_filter(gm**2,7)-nd.uniform_filter(gm,7)**2,0))
    bgs=np.median(np.concatenate([ls[:8].ravel(),ls[-8:].ravel()]))
    m=(d>9)|(ls>bgs+1.8); m=nd.binary_opening(m,iterations=2); m=nd.binary_closing(m,iterations=3); m=nd.binary_fill_holes(m)
    lab,n=nd.label(m); sizes=nd.sum(m,lab,range(1,n+1))
    keep=[i+1 for i,s in enumerate(sizes) if s>3000]
    m=np.isin(lab,keep)
    # split into 4 panels by column gaps
    col=m.any(0); runs=[]; x=0
    while x<W:
        if col[x]:
            s=x
            while x<W and col[x]: x+=1
            runs.append([s,x])
        else: x+=1
    # merge runs separated by small gaps (<25px)
    mr=[runs[0]]
    for r in runs[1:]:
        if r[0]-mr[-1][1]<25: mr[-1][1]=r[1]
        else: mr.append(r)
    return im,m,bg,mr
if __name__=='__main__':
    for n in sys.argv[1:]:
        im,m,bg,mr=masks(n)
        info=[]
        for a,b in mr:
            sub=m[:,a:b]; ys=np.where(sub.any(1))[0]; info.append((a,b,int(ys.min()),int(ys.max())))
        print(n, im.shape, bg.round(), info)
