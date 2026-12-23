import trimesh, numpy as np, json, sys
from PIL import Image
out={}
for name in sys.argv[1:]:
    sc=trimesh.load(f'{__import__("os").environ["REPO"]}/{name}-game.glb'); geoms=list(sc.geometry.values()); g=max(geoms,key=lambda m:len(m.vertices))
    V=np.array(g.vertices); uv=np.array(g.visual.uv); img=g.visual.material.baseColorTexture if hasattr(g.visual.material,'baseColorTexture') else g.visual.material.image
    T=np.array(img.convert('RGB')).astype(float); H,W=T.shape[:2]
    # sample per face-centroid for density
    F=np.array(g.faces); cen=V[F].mean(1); cuv=uv[F].mean(1); px=np.clip((cuv[:,0]*W).astype(int),0,W-1); py=np.clip(((1-cuv[:,1])*H).astype(int),0,H-1)
    col=T[py,px]; L=col@np.array([.3,.59,.11]); fn=np.array(g.face_normals)
    ymax=V[:,1].max(); dark=(L<float(__import__("os").environ.get("DK","55")))&(fn[:,2]>0.0)&(cen[:,1]>ymax*0.35)&(np.abs(cen[:,0])>0.04)
    res=[]
    for sgn in (1,-1):
        m=dark&(np.sign(cen[:,0])==sgn)
        if m.sum()<5: res=None; break
        p=cen[m]; # largest cluster: keep points within 0.08 of median
        med=np.median(p,0); k=np.linalg.norm(p-med,axis=1)<0.07; p=p[k]; nn=fn[m][k].mean(0); nn/=np.linalg.norm(nn)
        c=p.mean(0); rx=(np.percentile(p[:,0],95)-np.percentile(p[:,0],5))/2; ry=(np.percentile(p[:,1],95)-np.percentile(p[:,1],5))/2
        # surrounding skin colour
        d=np.linalg.norm(cen-c,axis=1); ring=(d>max(rx,ry)*1.8)&(d<max(rx,ry)*2.6)&(fn[:,2]>-0.2); sk=np.median(col[ring],0)
        res.append([c,rx,ry,nn,sk])
    if not res: print(name,'no eyes'); continue
    sk=(res[0][4]+res[1][4])/2
    out[name]={'c':'#%02x%02x%02x'%tuple(int(v) for v in sk),'e':[[*(round(float(v),3) for v in r[0]),round(float(r[1]),3),round(float(r[2]),3),round(float(0.25*min(r[1],r[2])),3),*(round(float(v),3) for v in r[3])] for r in res]}
    print(name,out[name])
json.dump(out,open('/tmp/eyeglb.json','w'))
