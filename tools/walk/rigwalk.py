# 걷기용 뼈대: 원본 glb + 부위 정의 -> 부드러운 가중치(망 위에서 퍼뜨리기)와 뼈 17개까지. 사용: python3 rigwalk.py <in dir> <out dir> [이름...]
import sys,os,numpy as np,scipy.sparse as sp,scipy.sparse.linalg as sl
from scipy.spatial import cKDTree
from glbio import Glb
from rigspec import SPEC,BONES,PARENT
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def harmonic(L,one,zero):
    n=L.shape[0]; one=one&~zero; free=~(one|zero); u=one.astype(float)
    if free.any() and one.any():
        A=L[free][:,free]+sp.eye(free.sum())*1e-7; u[free]=sl.spsolve(A.tocsc(),-L[free][:,one]@np.ones(one.sum()))
    return np.clip(u,0,1)
def lap(P,I):
    key=np.round(P/2e-4).astype(np.int64); _,first,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); inv=inv.ravel(); Q=P[first]; T=inv[I]; n=len(Q)
    e=np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]); e=e[e[:,0]!=e[:,1]]; w=1/np.maximum(np.linalg.norm(Q[e[:,0]]-Q[e[:,1]],axis=1),2e-3)
    W=sp.coo_matrix((w,(e[:,0],e[:,1])),(n,n)).tocsr(); W=W.maximum(W.T)
    nc,lab=sp.csgraph.connected_components(W,False)
    if nc>1: # 떨어진 조각은 가장 가까운 큰 조각에 붙여요
        cnt=np.bincount(lab); big=cnt.argmax(); t=cKDTree(Q[lab==big]); ids=np.where(lab==big)[0]; o=np.where(lab!=big)[0]; d,j=t.query(Q[o]); r=[];c=[];v=[]
        for q,dd,jj in zip(o,d,j): r+= [q,ids[jj]]; c+=[ids[jj],q]; v+=[1/max(dd,2e-3)]*2
        W=W+sp.coo_matrix((v,(r,c)),(n,n)).tocsr(); print('   pieces',nc,'small',cnt.sum()-cnt[big])
    return sp.diags(np.asarray(W.sum(1)).ravel())-W,Q,inv
def cut(g,m,cuts):
    # 붙어 있는 두 발 사이를 자르고 둥글게 막아요. cuts: (상자 안인지, 어느 쪽인지, 막는 면이 볼록한 방향)
    pr=g.J['meshes'][m]['primitives'][0]; A={k:g.acc(i) for k,i in pr['attributes'].items()}; I=g.acc(pr['indices']).reshape(-1,3).astype(int); tot=0
    for box,side,bul in cuts:
        P=(A['POSITION'].astype(float)-g.off)*g.k; x,y,z=P.T; ib=box(x,y,z); sd=side(x,y,z)
        fi=ib[I].all(1); mix=fi&(sd[I].any(1))&~(sd[I].all(1)); R=I[mix]; K=I[~mix]
        key=np.round(P/2e-4).astype(np.int64); _,wid=np.unique(key,axis=0,return_inverse=True); wid=wid.ravel()
        E={}; 
        for t in R:
            for a,b in ((t[0],t[1]),(t[1],t[2]),(t[2],t[0])): E[(wid[a],wid[b])]=(a,b)
        bd=[v for k,v in E.items() if (k[1],k[0]) not in E]; newI=[]; tot+=len(R)
        for s in (True,False):
            es=[(a,b) for a,b in bd if sd[a]==s and sd[b]==s]
            if not es: continue
            ids=np.array(sorted({q for e in es for q in e})); c=P[ids].mean(0)+np.array(bul if s else [-q for q in bul]); n=len(A['POSITION'])
            # 이어진 사슬의 두 끝도 막아요
            out={wid[a]:(a,b) for a,b in es}; st=[a for a,b in es if wid[a] not in {wid[q] for _,q in es}]; en=[b for a,b in es if wid[b] not in out]
            for a,b in es: newI.append([a,b,n])
            if len(st)==1 and len(en)==1: newI.append([en[0],st[0],n])
            else: print('   chain ends',len(st),len(en))
            for k in A:
                v=A[k][ids].astype(float).mean(0)
                if k=='POSITION': v=c/g.k+g.off
                if k=='NORMAL': v=np.array(bul if s else [-q for q in bul],float); v/=np.linalg.norm(v)
                if k in('JOINTS_0','WEIGHTS_0'): v=A[k][ids[0]]
                if k=='TEXCOORD_0': v=A[k][ids[np.linalg.norm(P[ids]-c,axis=1).argmin()]]
                A[k]=np.vstack([A[k],np.asarray(v).astype(A[k].dtype)[None]])
        I=np.vstack([K,np.array(newI,int)])
    for k,i in pr['attributes'].items(): g.J['accessors'][i]['count']=len(A[k]); g.setview(i,A[k].tobytes())
    ac=g.J['accessors'][pr['indices']]; I=I.astype(np.uint32 if ac['componentType']==5125 else np.uint16); ac['count']=I.size; g.setview(pr['indices'],I.tobytes()); print('   cut faces',tot)
def build(name,src,dst):
    S=SPEC[name]; g=Glb(src); g.norm(S['h'])
    if S.get('cut'):
        for m in range(len(g.J['meshes'])): cut(g,m,S['cut'])
    if S.get('paint'): S['paint'](g)
    P=g.P(0); I=g.attr(0,'I').reshape(-1,3).astype(int)
    L,Q,inv=lap(P,I); x,y,z=Q.T; n=len(Q); parts={}
    for k,d in S['parts'].items(): parts[k]=harmonic(L,d['one'](x,y,z),d['zero'](x,y,z)|~np.isfinite(x))
    keep={}
    if S.get('keep'): # 기술에서 크게 움직이는 팔·날개는 원래 가중치 그대로
        JJ=g.attr(0,'JOINTS_0').astype(int); WW=g.attr(0,'WEIGHTS_0')/255.
        for k in S['keep']: u=(WW*(JJ==BONES.index(k))).sum(1); q=np.zeros(n); q[inv]=u; keep[k]=q; S['piv'].setdefault(k,S['keep'][k])
        for k,u in keep.items():
            for p in parts: parts[p]=parts[p]*(1-u)
        parts={**keep,**parts}
    tot=sum(parts.values()); s=np.maximum(tot,1); W=np.zeros((n,len(BONES)))
    for k,u in parts.items():
        u=u/s; f=None if k in keep else S['parts'][k].get('split')
        if f is None: W[:,BONES.index(k)]+=u
        else:
            rest=u
            for sub,fn in f: # 부위 안에서 다음 마디로 나누기
                q=np.clip(fn(x,y,z),0,1)*rest; W[:,BONES.index(sub)]+=q; rest=rest-q
            W[:,BONES.index(k)]+=rest
    body=1-W.sum(1)
    if S.get('hips'): h=S['hips'](x,y,z); W[:,9]+=body*h; W[:,0]+=body*(1-h)
    else: W[:,0]+=body
    np.save(os.path.join(os.path.dirname(dst),name+'_W.npy'),W[inv]) if os.environ.get('DBG') else None
    tree=cKDTree(P); Wv=W[inv]; J=g.J
    for m in range(len(J['meshes'])):
        if m==0: w=Wv
        else: d,i=tree.query(g.P(m),k=6); q=1/(d+1e-4)**2; q/=q.sum(1,keepdims=True); w=(Wv[i]*q[...,None]).sum(1)
        idx=np.argsort(-w,1,kind='stable')[:,:4]; ww=np.take_along_axis(w,idx,1); ww/=ww.sum(1,keepdims=True); b8=np.floor(ww*255+.5).astype(int); b8[:,0]+=255-b8.sum(1); assert b8.min()>=0
        a=J['meshes'][m]['primitives'][0]['attributes']; idx[b8==0]=0; g.setview(a['JOINTS_0'],idx.astype(np.uint8).tobytes()); g.setview(a['WEIGHTS_0'],b8.astype(np.uint8).tobytes())
    piv=[list(map(float,S['piv'].get(b,[0,0,0]))) for b in BONES]
    nb=max(i for i,b in enumerate(BONES) if b in S['piv'] or i==8)+1
    par=[(PARENT[b] if (PARENT[b]!=9 or S.get('hips')) else 0) for b in BONES]
    J['asset']['extras']={'rig':{'bones':BONES[:nb],'pivots':piv[:nb],'parents':par[:nb],'has':[i for i,b in enumerate(BONES[:nb]) if i==0 or b in S['piv']],'h':S['h'],'v':2}}
    sz=g.save(dst); print(name,'verts',len(P),'welded',n,'bytes',sz,'root%',round(W[:,0].mean(),2))
if __name__=='__main__':
    a,b=sys.argv[1:3]
    for nm in (sys.argv[3:] or list(SPEC)): build(nm,f'{a}/{nm}-game.glb',f'{b}/{nm}-game.glb')
