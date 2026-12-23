import numpy as np, sys
from seg import masks
name=sys.argv[1]; im,m,bg,mr=masks(name)
for k in (0,2):
    a,b=mr[k]; sub=m[:,a:b]; rows=np.where(sub.any(1))[0]; cols=np.where(sub.any(0))[0]; g=rows.max()-2; c=(cols.min()+cols.max())/2+a
    print('front' if k==0 else 'side (z)')
    for y in range(0,int(g-rows.min())+1,20):
        r=int(g-y); row=m[r,a:b]; d=np.diff(np.r_[0,row.astype(int),0]); s=np.where(d==1)[0]; e=np.where(d==-1)[0]
        print(f'  y={y:4d}', ' '.join(f'[{int(x+a-c)},{int(z+a-c)}]' for x,z in zip(s,e)))
