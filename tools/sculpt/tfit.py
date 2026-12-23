# gradient fit of primitive parameters to front & side silhouettes + eye landmarks (torch)
import numpy as np, json, sys, copy, torch
from seg import masks
import eyes as EY
torch.set_num_threads(4)
name=sys.argv[1]; iters=int(sys.argv[2]) if len(sys.argv)>2 else 300
spec=json.load(open(f'spec/{name}.json'))
im,m,bg,mr=masks(name)
def panel(k):
    a,b=mr[k]; sub=m[:,a:b]; rows=np.where(sub.any(1))[0]; cols=np.where(sub.any(0))[0]
    return float(rows.max())-2,float(cols.min()+cols.max())/2+a,a,b
gF,cF,aF,bF=panel(0); gS,cS,aS,bS=panel(2)
st=5.0
lo=np.array(spec['lo'],float); hi=np.array(spec['hi'],float)
xs=np.arange(lo[0],hi[0],st); ys=np.arange(0,hi[1],st); zs=np.arange(lo[2],hi[2],st)
def tgt(g,c,a,b,us):
    T=np.zeros((len(us),len(ys)),np.float32)
    for i,u in enumerate(us):
        col=int(round(c+u))
        if not (a<=col<b): continue
        for j,y in enumerate(ys):
            r=int(round(g-y))
            if 0<=r<m.shape[0]: T[i,j]=m[r,col]
    return torch.tensor(T)
mF=tgt(gF,cF,aF,bF,xs); mS=tgt(gS,cS,aS,bS,zs)
G=torch.tensor(np.stack(np.meshgrid(xs,ys,zs,indexing='ij'),-1),dtype=torch.float32)
# landmarks: eye points (front x,y ; side z)
E=EY.find_eyes(name); fe=[e for e in E[0] if e['A']>300 and e['y']>100 and abs(e['x'])>15][:2]; se=[e for e in E[2] if e['A']>300 and e['y']>100][:1]
LM=[[e['x'],e['y'],se[0]['x']] for e in fe] if se else []
LMt=torch.tensor(LM,dtype=torch.float32) if LM else None
print('landmarks',LM)
base=spec['prims']; base0=copy.deepcopy(base)
params=[]; ptrs=[]
def P(v): t=torch.tensor(np.array(v,float),dtype=torch.float32,requires_grad=True); params.append(t); return t
for Pr in base:
    if Pr['t']=='ell': ptrs.append({'c':P(Pr['c']),'r':P(Pr['r']),**({'rot':P(Pr.get('rot',[0,0,0]))} if Pr.get('fitrot') else {})})
    elif Pr['t']=='cap': ptrs.append({'a':P(Pr['a']),'b':P(Pr['b']),'ra':P([Pr['ra']]),'rb':P([Pr['rb']])})
    elif Pr['t']=='tube': ptrs.append({'p':P(Pr['p']),'r':P(Pr['r'])})
    else: ptrs.append({})
init=[p.detach().clone() for p in params]
def rot(rr):
    rx,ry,rz=np.radians(rr)
    Rx=np.array([[1,0,0],[0,np.cos(rx),-np.sin(rx)],[0,np.sin(rx),np.cos(rx)]]); Ry=np.array([[np.cos(ry),0,np.sin(ry)],[0,1,0],[-np.sin(ry),0,np.cos(ry)]]); Rz=np.array([[np.cos(rz),-np.sin(rz),0],[np.sin(rz),np.cos(rz),0],[0,0,1]])
    return torch.tensor(Rz@Ry@Rx,dtype=torch.float32)
def trot(rr):
    rx,ry,rz=rr[0]*np.pi/180,rr[1]*np.pi/180,rr[2]*np.pi/180; o=torch.ones(()); z=torch.zeros(())
    Rx=torch.stack([torch.stack([o,z,z]),torch.stack([z,torch.cos(rx),-torch.sin(rx)]),torch.stack([z,torch.sin(rx),torch.cos(rx)])])
    Ry=torch.stack([torch.stack([torch.cos(ry),z,torch.sin(ry)]),torch.stack([z,o,z]),torch.stack([-torch.sin(ry),z,torch.cos(ry)])])
    Rz=torch.stack([torch.stack([torch.cos(rz),-torch.sin(rz),z]),torch.stack([torch.sin(rz),torch.cos(rz),z]),torch.stack([z,z,o])])
    return Rz@Ry@Rx
def capd(p,a,b,ra,rb,sc):
    q=(p-a)/sc; ba=(b-a)/sc; L=torch.linalg.norm(ba)+1e-6
    h=torch.clamp((q*ba).sum(-1)/(L*L),0,1)
    d=torch.linalg.norm(q-h[...,None]*ba,dim=-1)-(ra+(rb-ra)*h)
    return d*sc.min()
def prim(p,Pr,T,mir):
    sgn=torch.tensor([-1.0,1,1]) if mir else torch.tensor([1.0,1,1])
    t=Pr['t']
    if t=='ell':
        c=T['c']*sgn; r=torch.clamp(T['r'],min=6)
        if 'rot' in T:
            rr=T['rot']*(torch.tensor([1.0,-1,-1]) if mir else 1); R=trot(rr)
        else:
            rr=Pr.get('rot',[0,0,0]); rr=[rr[0],-rr[1],-rr[2]] if mir else rr; R=rot(rr)
        q=(p-c)@R; k0=torch.linalg.norm(q/r,dim=-1); k1=torch.linalg.norm(q/(r*r),dim=-1)
        return k0*(k0-1)/torch.clamp(k1,min=1e-9)
    if t=='cap':
        sc=torch.tensor(Pr.get('s',[1,1,1]),dtype=torch.float32)
        return capd(p,T['a']*sgn,T['b']*sgn,torch.clamp(T['ra'],min=4),torch.clamp(T['rb'],min=3),sc)
    if t=='tube':
        sc=torch.tensor(Pr.get('s',[1,1,1]),dtype=torch.float32); pts=T['p']*sgn; rs=torch.clamp(T['r'],min=3); d=None
        for i in range(len(pts)-1):
            di=capd(p,pts[i],pts[i+1],rs[i],rs[i+1],sc); d=di if d is None else torch.minimum(d,di)
        return d
def smin(a,b,k):
    h=torch.clamp(0.5+0.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def field(p):
    d=None
    for Pr,T in zip(base,ptrs):
        if not T: continue
        for mir in ([False,True] if Pr.get('mirror') else [False]):
            di=prim(p,Pr,T,mir); d=di if d is None else smin(d,di,Pr.get('k',spec.get('k',15)))
    return d
opt=torch.optim.Adam(params,lr=float(spec.get('fit_lr',1.5)))
bce=torch.nn.functional.binary_cross_entropy
for it in range(iters):
    opt.zero_grad()
    d=field(G); o=torch.sigmoid(-d/2.5)
    sF=1-torch.exp(torch.log(torch.clamp(1-o,1e-6,1)).sum(2)); sS=1-torch.exp(torch.log(torch.clamp(1-o,1e-6,1)).sum(0)).T
    sF=torch.clamp(sF,1e-5,1-1e-5); sS=torch.clamp(sS,1e-5,1-1e-5)
    L=bce(sF,mF)+bce(sS,mS)
    if LMt is not None: L=L+0.02*(field(LMt)/10).pow(2).mean()
    reg=sum(((p-q)**2).mean() for p,q in zip(params,init))/len(params); L=L+1e-5*reg
    L.backward(); opt.step()
    with torch.no_grad():  # parts on the centre line stay on it (front view cannot see hidden x drift)
        for Pr,T,Q in zip(base,ptrs,base0):
            if not T: continue
            for k in ('r','ra','rb'):  # sizes stay within a sane range of the hand-made start, so no part collapses into a sliver
                if k in T:
                    r0=torch.tensor(np.atleast_1d(np.array(Q[k],float)),dtype=torch.float32); T[k].copy_(torch.minimum(torch.maximum(T[k],0.6*r0),1.6*r0))
            if Pr['t']=='cap':  # a capsule may not shrink to a blob or turn over
                a0=torch.tensor(Q['a'],dtype=torch.float32); b0=torch.tensor(Q['b'],dtype=torch.float32); L0=torch.linalg.norm(b0-a0)
                ab=T['b']-T['a']; L=torch.linalg.norm(ab)
                if (ab*(b0-a0)).sum()<0: T['a'].copy_(a0); T['b'].copy_(b0)
                elif L<0.7*L0: T['b'].copy_(T['a']+ab/(L+1e-6)*0.7*L0)
            if Pr.get('fixed'):
                for k in T: T[k].copy_(torch.tensor(np.atleast_1d(np.array(Q[k],float)),dtype=torch.float32).reshape(T[k].shape))
            if Pr.get('mirror'): continue
            for k in ('c','a','b','p'):
                if k in T and np.all(np.abs(np.array(Q[k],float)[...,0])<1.0): T[k][...,0]=0
    if it%50==0 or it==iters-1:
        with torch.no_grad():
            ious=[((s>0.5)&(t>0.5)).sum().item()/max(((s>0.5)|(t>0.5)).sum().item(),1) for s,t in ((sF,mF),(sS,mS))]
            lmv=field(LMt).tolist() if LMt is not None else []
        print(it,round(L.item(),4),'IoU front %.3f side %.3f'%tuple(ious),'lm',[round(v,1) for v in lmv],flush=True)
out=copy.deepcopy(spec)
for Pr,T in zip(out['prims'],ptrs):
    for k,v in T.items():
        val=v.detach().numpy().round(1).tolist()
        Pr[k]=val[0] if k in ('ra','rb') else val
json.dump(out,open(f'spec/{name}.json','w'),indent=0)
