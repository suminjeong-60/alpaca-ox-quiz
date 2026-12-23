import time,sys,lib
t0=time.time()
def wrap(o,n):
    f=getattr(o,n)
    def g(*a,**k):
        t=time.time(); r=f(*a,**k); T[n]=T.get(n,0)+time.time()-t; return r
    setattr(o,n,g)
T={}
import xatlas; wrap(lib,'sdf_mesh'); wrap(lib.Prop,'light'); wrap(lib,'clean'); wrap(lib,'fur')
G=xatlas.Atlas.generate
import view; wrap(view,'render'); wrap(lib.Prop,'build')
exec(open(sys.argv[1]).read()); print({k:round(v,1) for k,v in T.items()}, round(time.time()-t0,1))
