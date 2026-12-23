# OX 소품 만들기 공용 도구: 도형 빚기(SDF) + 다듬은 도형, 한 장짜리 그림 입히기, 빛 굽기(Cycles), glb 쓰기
import numpy as np, json, struct, io, math, os, bpy, bmesh, xatlas
from skimage.measure import marching_cubes
from PIL import Image
from mathutils import Vector
A = lambda *v: np.array(v, float)
rng0 = np.random.RandomState(7)
_T = rng0.rand(64, 64, 64).astype(np.float32)
def noise(p):  # 부드러운 3D 잡음 0..1
    q = np.floor(p).astype(int); f = (p - q); f = f * f * (3 - 2 * f); q &= 63; r = (q + 1) & 63
    x0, y0, z0 = q[..., 0], q[..., 1], q[..., 2]; x1, y1, z1 = r[..., 0], r[..., 1], r[..., 2]; u, v, w = f[..., 0], f[..., 1], f[..., 2]
    a = _T[x0, y0, z0] * (1 - u) + _T[x1, y0, z0] * u; b = _T[x0, y1, z0] * (1 - u) + _T[x1, y1, z0] * u
    c = _T[x0, y0, z1] * (1 - u) + _T[x1, y0, z1] * u; d = _T[x0, y1, z1] * (1 - u) + _T[x1, y1, z1] * u
    return (a * (1 - v) + b * v) * (1 - w) + (c * (1 - v) + d * v) * w
def top(n, a=0.20): return (1 - a * np.clip(n[:, 1], 0, 1))[:, None]  # 흰 윗면이 게임 빛에서 하얗게 날아가지 않게
def unit(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def fur(P, N, D, w=0.012, L=0.08, steps=14, curl=0.6, seed=0):
    """털결: 표면 방향 D를 따라 잡음을 늘여요. 평균 0, 표준편차 1쯤"""
    D = np.broadcast_to(D, P.shape); c = (np.stack([noise(P / (L * 1.7) + 11 + seed), noise(P / (L * 1.7) + 37 + seed), noise(P / (L * 1.7) + 53 + seed)], -1) - 0.5) * 2 * curl
    D = D + c; D = unit(D - N * (D * N).sum(-1, keepdims=True))
    s = 0
    for t in np.linspace(-0.5, 0.5, steps): s = s + noise((P + D * (t * L)) / w + seed * 3.1)
    s = s / steps; return (s - s.mean()) / max(s.std(), 1e-6)
def felt(P, w=0.01, seed=0):  # 펠트·모래처럼 고운 결
    s = noise(P / w + seed) + 0.6 * noise(P / (w * 2.3) + 9 + seed); return (s - s.mean()) / max(s.std(), 1e-6)
def mix(a, b, t): t = np.clip(t, 0, 1)[..., None] if np.ndim(t) else t; return a * (1 - t) + b * t
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def rgb(h): h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])
# ---------- SDF ----------
def smin(a, b, k): h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k * 0.25
def smax(a, b, k): return -smin(-a, -b, k)
def rot(ax, deg):
    a = math.radians(deg); c, s = math.cos(a), math.sin(a)
    return {'x': np.array([[1, 0, 0], [0, c, -s], [0, s, c]]), 'y': np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]]), 'z': np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])}[ax]
def sph(p, c, r): return np.linalg.norm(p - np.asarray(c), axis=-1) - r
def ell(p, c, r, R=None):
    q = p - np.asarray(c); q = q @ R if R is not None else q; r = np.asarray(r, float)
    k0 = np.linalg.norm(q / r, axis=-1); k1 = np.linalg.norm(q / (r * r), axis=-1); return k0 * (k0 - 1) / np.maximum(k1, 1e-6)
def cap(p, a, b, r1, r2=None):
    r2 = r1 if r2 is None else r2; a, b = np.asarray(a, float), np.asarray(b, float); ba = b - a; h = np.clip(((p - a) @ ba) / (ba @ ba), 0, 1)
    return np.linalg.norm(p - a - h[..., None] * ba, axis=-1) - (r1 + (r2 - r1) * h)
def box(p, c, b, r, R=None):
    q = p - np.asarray(c); q = q @ R if R is not None else q; q = np.abs(q) - (np.asarray(b, float) - r)
    return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r
def poly(p, pts, r):  # 꺾은선을 따라가는 관
    d = None
    for i in range(len(pts) - 1):
        ra, rb = (r[i], r[i + 1]) if np.ndim(r) else (r, r); e = cap(p, pts[i], pts[i + 1], ra, rb); d = e if d is None else np.minimum(d, e)
    return d
def grad(f, P, e=1e-3):
    g = np.stack([f(P + A(e, 0, 0)) - f(P - A(e, 0, 0)), f(P + A(0, e, 0)) - f(P - A(0, e, 0)), f(P + A(0, 0, e)) - f(P - A(0, 0, e))], -1); return unit(g)
def sdf_mesh(f, lo, hi, n=96, tris=1000, ne=None, flat_y=None):
    """SDF → 삼각형. tris개로 줄이고, 법선은 SDF에서 바로 계산해 이음새 없이 매끈해요"""
    lo, hi = np.asarray(lo, float), np.asarray(hi, float); h = (hi - lo).max() / n; dim = np.ceil((hi - lo) / h).astype(int) + 1
    ax = [lo[i] + np.arange(dim[i]) * h for i in range(3)]; G = np.stack(np.meshgrid(*ax, indexing='ij'), -1).astype(np.float32)
    D = np.concatenate([f(s) for s in np.array_split(G, max(1, G.shape[0] // 24))], 0)
    V, F, _, _ = marching_cubes(D, 0, spacing=(h, h, h)); V = V + lo; F = F[:, ::-1]
    V, F = decimate(V, F, tris)
    for _ in range(2): V = V - grad(f, V) * f(V)[:, None] * 0.9
    N = grad(f, V, ne or h * 0.8)
    fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    if ((fn * N[F].mean(1)).sum(-1) > 0).mean() < 0.5: F = F[:, ::-1]
    return V, N, F
def decimate(V, F, tris):
    me = bpy.data.meshes.new('d'); me.from_pydata(V.tolist(), [], F.tolist()); ob = bpy.data.objects.new('d', me); bpy.context.collection.objects.link(ob)
    if len(F) > tris:
        m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = tris / len(F); dg = bpy.context.evaluated_depsgraph_get(); e = ob.evaluated_get(dg).to_mesh()
        e.calc_loop_triangles(); V = np.array([v.co[:] for v in e.vertices]); F = np.array([t.vertices[:] for t in e.loop_triangles])
    bpy.data.objects.remove(ob); return V, F
# ---------- 다듬은 도형 ----------
def from_bm(bm, ang=50):
    """bmesh → (V,N,F): ang보다 꺾인 모서리만 나누고 나머지는 매끈하게"""
    bmesh.ops.triangulate(bm, faces=bm.faces[:]); bm.normal_update(); V, N, F, key = [], [], [], {}
    c = math.cos(math.radians(ang))
    for f in bm.faces:
        t = []
        for l in f.loops:
            n = Vector((0, 0, 0))
            for g in l.vert.link_faces:
                if g.normal.dot(f.normal) >= c: n += g.normal * g.calc_area() ** 0.5 * [k.calc_angle() for k in g.loops if k.vert == l.vert][0]
            n.normalize(); k = (l.vert.index, round(n.x, 2), round(n.y, 2), round(n.z, 2))
            if k not in key: key[k] = len(V); V.append(l.vert.co[:]); N.append(n[:])
            t.append(key[k])
        F.append(t)
    bm.free(); return np.array(V), np.array(N), np.array(F)
def rbox(c, b, r=0.02, seg=2, ang=50, taper=None):
    """모서리 둥근 상자(b=반지름 크기)"""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=2)
    for v in bm.verts: v.co = Vector((v.co.x * b[0], v.co.y * b[1], v.co.z * b[2]))
    if r > 0: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=r, segments=seg, profile=0.5, affect='EDGES', clamp_overlap=True)
    for v in bm.verts: v.co += Vector(c)
    bm.verts.index_update(); return from_bm(bm, ang)
def sweep(pts, rad, sides=8, capr=True, up=(0, 1, 0), sx=1.0, closed=False, ang=60):
    """점들을 따라가는 관. rad는 숫자나 점마다의 값, 끝은 둥글게"""
    pts = np.asarray(pts, float); rad = np.broadcast_to(rad, len(pts)).astype(float).copy()
    if capr and not closed:
        a, b = unit(pts[0] - pts[1]), unit(pts[-1] - pts[-2]); r0, r1 = rad[0], rad[-1]
        cs = [(0.55, 0.835), (0.9, 0.436)]
        pts = np.vstack([pts[0] + a * r0, *[pts[0] + a * r0 * h for h, _ in cs[::-1]], pts, *[pts[-1] + b * r1 * h for h, _ in cs], pts[-1] + b * r1])
        rad = np.concatenate([[1e-4], [r0 * q for _, q in cs[::-1]], rad, [r1 * q for _, q in cs], [1e-4]])
    n = len(pts); T = unit(np.roll(pts, -1, 0) - np.roll(pts, 1, 0)) if closed else unit(np.gradient(pts, axis=0))
    up = np.asarray(up, float); V = []; X = unit(np.cross(up, T[0]) if abs(T[0] @ unit(up)) < 0.99 else np.cross(A(1, 0, 0.1), T[0]))
    for i in range(n):
        X = unit(np.cross(up, T[i])) if closed else unit(X - T[i] * (X @ T[i])); Y = np.cross(T[i], X)
        for k in range(sides): t = 2 * math.pi * k / sides; V.append(pts[i] + (X * math.cos(t) * sx + Y * math.sin(t)) * rad[i])
    F = []
    for i in range(n if closed else n - 1):
        for k in range(sides): a, b = i * sides + k, i * sides + (k + 1) % sides; c, d = (a + sides) % (n * sides), (b + sides) % (n * sides); F += [[a, b, d], [a, d, c]]
    return clean(np.array(V), np.array(F), ang)
def clean(V, F, ang=60):
    bm = bmesh.new(); vs = [bm.verts.new(v) for v in V.tolist()]
    for f in F.tolist():
        if len(set(f)) == 3:
            try: bm.faces.new([vs[i] for i in f])
            except ValueError: pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=2.5e-4); bmesh.ops.dissolve_degenerate(bm, edges=bm.edges[:], dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); bm.verts.index_update(); return from_bm(bm, ang)
def lathe(prof, seg=20, ang=40, c=(0, 0, 0)):
    """(반지름, 높이) 윤곽을 y축으로 돌려요"""
    V = [[r * math.sin(2 * math.pi * k / seg), y, r * math.cos(2 * math.pi * k / seg)] for r, y in prof for k in range(seg)]; F = []
    for i in range(len(prof) - 1):
        for k in range(seg): a, b = i * seg + k, i * seg + (k + 1) % seg; F += [[a, b, b + seg], [a, b + seg, a + seg]]
    V, N, F = clean(np.array(V), np.array(F), ang); return V + A(*c), N, F
def ball(c, r, sub=2, R=None):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1); V = np.array([v.co[:] for v in bm.verts]); F = np.array([[v.index for v in f.verts] for f in bm.faces]); bm.free()
    r = np.broadcast_to(np.asarray(r, float), 3); n = unit(V / r); V = V * r
    if R is not None: V, n = V @ R.T, n @ R.T
    return V + np.asarray(c), n, F
def extrude(out, z0, z1, bev=0.0, seg=2, ang=50, holes=(), back=False):
    """2D 윤곽(반시계)을 z0→z1로 두껍게, 앞 모서리는 둥글게"""
    from mathutils.geometry import delaunay_2d_cdt
    out = np.asarray(out, float); n = len(out)
    def inset(o, d): e = np.roll(o, -1, 0) - np.roll(o, 1, 0); nn = np.stack([-e[:, 1], e[:, 0]], -1); return o + unit(nn) * d
    rings = [(out, z0)] if not back else []; 
    if back: rings += [(inset(out, bev * (1 - math.cos(t))), z0 + bev * (1 - math.sin(t))) for t in np.linspace(math.pi / 2, 0, seg + 1)][:0]
    if bev: rings += [(inset(out, bev * (1 - math.cos(t))), z1 - bev + bev * math.sin(t)) for t in np.linspace(0, math.pi / 2, seg + 1)]
    else: rings += [(out, z1)]
    V = np.concatenate([np.c_[o, np.full(n, z)] for o, z in rings]); F = []
    for i in range(len(rings) - 1):
        for k in range(n): a, b = i * n + k, i * n + (k + 1) % n; F += [[a, b, b + n], [a, b + n, a + n]]
    last = (len(rings) - 1) * n; r = delaunay_2d_cdt([Vector(q) for q in rings[-1][0]], [], [list(range(n))], 1, 1e-7)
    extra = [v for v in r[0]]; base = len(V); V = np.vstack([V, [[v.x, v.y, rings[-1][1]] for v in extra]])
    F += [[base + i for i in f] for f in r[2]]
    return clean(V, np.array(F), ang)
def xf(m, R=None, t=(0, 0, 0), s=1):
    V, N, F = m; s3 = np.broadcast_to(np.asarray(s, float), 3); V = V * s3; N = unit(N / s3); F = F[:, ::-1] if np.prod(s3) < 0 else F
    if R is not None: V, N = V @ R.T, N @ R.T
    return V + np.asarray(t), N, F
def tex_of(path): return np.asarray(Image.open(path).convert('RGB'), float) / 255
def stadium(a, b, r, hw, bev=0.004, n=7):
    """a→b(yz 평면) 두툼한 알약판, 두께 방향은 x"""
    a, b = np.asarray(a, float), np.asarray(b, float); d = unit(b - a); t0 = math.atan2(d[1], d[0]); o = [a + r * A(math.cos(t), math.sin(t)) for t in np.linspace(t0 + math.pi / 2, t0 + 1.5 * math.pi, n)] + [b + r * A(math.cos(t), math.sin(t)) for t in np.linspace(t0 - math.pi / 2, t0 + math.pi / 2, n)]
    m = extrude(np.array(o), 0, hw, bev, 2, 60); V, N, F = m; f = lambda V: np.stack([V[:, 2], V[:, 1], V[:, 0]], -1); m1 = (f(V), f(N), F[:, ::-1]); m2 = (m1[0] * A(-1, 1, 1), m1[1] * A(-1, 1, 1), F)
    return np.vstack([m1[0], m2[0]]), np.vstack([m1[1], m2[1]]), np.vstack([m1[2], m2[2] + len(V)])
def poly_d(P2, x, y):
    """2D 다각형 안쪽 거리(밖은 음수)"""
    P2 = np.asarray(P2, float); Q = np.roll(P2, -1, 0); d = np.full(x.shape, 1e9); ins = np.zeros(x.shape, bool)
    for a, b in zip(P2, Q):
        bx, by = b - a; px, py = x - a[0], y - a[1]; h = np.clip((px * bx + py * by) / max(bx * bx + by * by, 1e-12), 0, 1); d = np.minimum(d, np.hypot(px - h * bx, py - h * by))
        if by != 0: ins ^= ((a[1] > y) != (b[1] > y)) & (x < bx * (y - a[1]) / by + a[0])
    return np.where(ins, d, -d)
def slab(P2, z0, z1, bev, tris, n=90, dome=0.0):
    """윤곽 다각형을 두께 있는 둥근 판으로(양쪽 모서리 둥글게)"""
    P2 = np.asarray(P2, float); zc, hz = (z0 + z1) / 2, (z1 - z0) / 2; f = lambda p: smax(-poly_d(P2, p[..., 0], p[..., 1]), np.abs(p[..., 2] - zc) - hz - (dome * np.clip(poly_d(P2, p[..., 0], p[..., 1]), 0, 9) if dome else 0), bev * 1.6)
    e = bev * 0.5 + (P2.max(0) - P2.min(0)).max() * 0.03; return sdf_mesh(f, (P2[:, 0].min() - e, P2[:, 1].min() - e, z0 - e), (P2[:, 0].max() + e, P2[:, 1].max() + e, z1 + e + dome), n, tris)
# ---------- 소품 하나 ----------
class Prop:
    def __init__(s, name): s.name, s.pc, s.nodes, s.mats, s.extras = name, [], {}, {}, {}
    def node(s, n, pivot=(0, 0, 0), parent=None, rot=None): s.nodes[n] = dict(pivot=A(*pivot), parent=parent, rot=rot)
    def add(s, m, col, node='body', den=1.0, mat='main', grp=None, ao=1.0, sky=1.0, keep=None):
        """m=(V,N,F), 세계 좌표(움직이기 전 자세). col=색 또는 함수(P,N)->rgb"""
        if node not in s.nodes: s.node(node)
        s.pc.append(dict(V=m[0], N=m[1], F=m[2], col=col, node=node, den=den, mat=mat, grp=grp or node, ao=ao))
        return s.pc[-1]
    def build(s, size=512, out='out', samples=48, sky=(0.5, 1.0), q=86, pad=3, ground=False, aopow=1.0, post=None):
        at = xatlas.Atlas()
        for p in s.pc: at.add_mesh((p['V'] * p['den']).astype(np.float32), p['F'].astype(np.uint32), p['N'].astype(np.float32))
        co, po = xatlas.ChartOptions(), xatlas.PackOptions(); co.max_cost = 3; po.padding = pad; po.resolution = size; po.bilinear = True; po.bruteForce = False
        at.generate(co, po)
        # 한 장에 다 들어가게 크기 맞추기
        tpu = at.texels_per_unit
        for _ in range(12):
            if at.atlas_count <= 1 and max(at.width, at.height) <= size: break
            tpu *= 0.94; at = xatlas.Atlas()
            for p in s.pc: at.add_mesh((p['V'] * p['den']).astype(np.float32), p['F'].astype(np.uint32), p['N'].astype(np.float32))
            po.texels_per_unit = tpu; at.generate(co, po)
        W, H = at.width, at.height; S = size
        for i, p in enumerate(s.pc):
            vm, ix, uv = at[i]; p['v'], p['n'], p['f'], p['uv'] = p['V'][vm], p['N'][vm], ix.astype(int), uv * A(W, H) / S
        # 텍셀마다 위치·법선
        PP = np.zeros((S, S, 3)); NN = np.zeros((S, S, 3)); ID = np.full((S, S), -1)
        for i, p in enumerate(s.pc):
            for t in p['f']:
                u = p['uv'][t] * S; a, b, c = u; d = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
                if abs(d) < 1e-9: continue
                x0, y0 = np.maximum(np.floor(u.min(0) - 1), 0).astype(int); x1, y1 = np.minimum(np.ceil(u.max(0) + 1), S).astype(int)
                X, Y = np.meshgrid(np.arange(x0, x1) + 0.5, np.arange(y0, y1) + 0.5); w1 = ((X - a[0]) * (c[1] - a[1]) - (Y - a[1]) * (c[0] - a[0])) / d; w2 = ((b[0] - a[0]) * (Y - a[1]) - (b[1] - a[1]) * (X - a[0])) / d; w0 = 1 - w1 - w2
                e = 0.75 * max(np.ptp(u[:, 0]), np.ptp(u[:, 1]), 1) / abs(d) ; tol = min(e, 0.6); k = (w0 > -tol) & (w1 > -tol) & (w2 > -tol)
                ins = (w0 >= 0) & (w1 >= 0) & (w2 >= 0); sub = ID[y0:y1, x0:x1]; k &= ins | (sub < 0)
                if not k.any(): continue
                B = np.clip(np.stack([w0, w1, w2], -1), 0, 1); B /= B.sum(-1, keepdims=True)
                PP[y0:y1, x0:x1][k] = (B @ p['v'][t])[k]; NN[y0:y1, x0:x1][k] = (B @ p['n'][t])[k]; sub[k] = i
        NN = unit(NN); C = np.zeros((S, S, 3)) + 0.5; Lt = s.light(S, samples, sky, ground)
        for i, p in enumerate(s.pc):
            m = ID == i
            if not m.any(): continue
            c = p['col']; c = c(PP[m], NN[m]) if callable(c) else np.broadcast_to(rgb(c) if isinstance(c, str) else c, (m.sum(), 3)); l = Lt[m] ** (aopow * p['ao']); C[m] = c * l[:, None] ** (1 + A(-0.18, 0, 0.14) * getattr(s, 'warm', 1))  # 그늘은 따뜻하게
        # 바깥으로 번지게 채우기
        k = ID >= 0
        for _ in range(12):
            if k.all(): break
            acc = np.zeros_like(C); cnt = np.zeros((S, S))
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)): sh = np.roll(k, (dy, dx), (0, 1)); acc += np.roll(C, (dy, dx), (0, 1)) * sh[..., None]; cnt += sh
            nw = ~k & (cnt > 0); C[nw] = acc[nw] / cnt[nw][:, None]; k = k | nw
        if post: C = post(C)
        im = Image.fromarray((np.clip(C, 0, 1) * 255 + 0.5).astype(np.uint8)); os.makedirs(out, exist_ok=True); im.save(f'{out}/{s.name}.tex.png')
        b = io.BytesIO(); im.save(b, 'JPEG', quality=q, subsampling=0, optimize=True); s.write(f'{out}/{s.name}.glb', b.getvalue())
        nt = sum(len(p['f']) for p in s.pc); print(f"{s.name}: tris {nt} verts {sum(len(p['v']) for p in s.pc)} tex {S} jpg {len(b.getvalue())//1024}KB glb {os.path.getsize(f'{out}/{s.name}.glb')//1024}KB use {(ID>=0).mean():.2f}")
    def light(s, S, samples, sky, ground):
        """하늘빛 굽기: 위가 밝고 구석은 어둡게. 움직이는 부분(grp)끼리는 따로 구워요"""
        sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = samples; sc.cycles.use_denoising = False; sc.cycles.max_bounces = 2; sc.cycles.device = 'CPU'; sc.render.bake.margin = 4; sc.render.bake.use_clear = False
        w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; nt = w.node_tree; nt.nodes.clear(); tc = nt.nodes.new('ShaderNodeTexCoord'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); mr = nt.nodes.new('ShaderNodeMapRange'); bg = nt.nodes.new('ShaderNodeBackground'); o = nt.nodes.new('ShaderNodeOutputWorld')
        mr.inputs[1].default_value = -1; mr.inputs[2].default_value = 1; mr.inputs[3].default_value = sky[0]; mr.inputs[4].default_value = sky[1]
        nt.links.new(tc.outputs['Generated'], sp.inputs[0]); nt.links.new(sp.outputs['Y'], mr.inputs[0]); nt.links.new(mr.outputs[0], bg.inputs[1]); nt.links.new(bg.outputs[0], o.inputs[0])
        img = bpy.data.images.new('bake', S, S, float_buffer=True); img.generated_color = (1, 1, 1, 1); mt = bpy.data.materials.new('b'); mt.use_nodes = True; bs = mt.node_tree.nodes['Principled BSDF']; bs.inputs['Base Color'].default_value = (0.6, 0.6, 0.6, 1); bs.inputs['Roughness'].default_value = 1
        for k in ('Specular IOR Level',): bs.inputs[k].default_value = 0
        ti = mt.node_tree.nodes.new('ShaderNodeTexImage'); ti.image = img; mt.node_tree.nodes.active = ti
        obs = {}
        for g in dict.fromkeys(p['grp'] for p in s.pc):
            V, N, F, U, o = [], [], [], [], 0
            for p in s.pc:
                if p['grp'] != g: continue
                V.append(p['v']); N.append(p['n']); F.append(p['f'] + o); U.append(p['uv']); o += len(p['v'])
            V, N, F, U = map(np.concatenate, (V, N, F, U)); me = bpy.data.meshes.new(g); me.from_pydata(V.tolist(), [], F.tolist()); me.uv_layers.new()
            ix = np.array([l.vertex_index for l in me.loops]); uv = U[ix].copy(); uv[:, 1] = 1 - uv[:, 1]; me.uv_layers[0].data.foreach_set('uv', uv.ravel()); me.materials.append(mt)
            me.normals_split_custom_set(N[ix].tolist()); ob = bpy.data.objects.new(g, me); bpy.context.collection.objects.link(ob); obs[g] = ob
        gr = None
        if ground:
            y = min(p['v'][:, 1].min() for p in s.pc) - 1e-3; me = bpy.data.meshes.new('g'); me.from_pydata([(-9, y, -9), (-9, y, 9), (9, y, 9), (9, y, -9)], [], [(0, 1, 2, 3)]); gr = bpy.data.objects.new('g', me); bpy.context.collection.objects.link(gr)
        for g, ob in obs.items():
            for h, o2 in obs.items(): o2.hide_render = h != g
            bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob
            bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'})
        px = np.empty(S * S * 4, np.float32); img.pixels.foreach_get(px); L = px.reshape(S, S, 4)[::-1, :, 0].astype(float)
        for o in [*obs.values()] + ([gr] if gr else []): bpy.data.objects.remove(o)
        bpy.data.images.remove(img)
        # 살짝 고르게(잡티 줄이기)
        K = np.ones(3) / 3; 
        for ax in (0, 1): L = 0.25 * np.roll(L, 1, ax) + 0.5 * L + 0.25 * np.roll(L, -1, ax)
        return np.clip(L / ((sky[0] + sky[1]) / 2), 0.02, 1.3)  # 옆을 보는 트인 면 = 1
    def write(s, path, jpg):
        bin_ = b''; bv, acc, meshes, nodes = [], [], [], []
        def buf(a, tgt=None):
            nonlocal bin_
            bin_ += b'\0' * (-len(bin_) % 4); bv.append(dict(buffer=0, byteOffset=len(bin_), byteLength=len(a), **({'target': tgt} if tgt else {}))); bin_ += a; return len(bv) - 1
        names = list(s.nodes); mats = list(dict.fromkeys(p['mat'] for p in s.pc)); quant = False
        def world(n): # 부모까지 더한 자리
            nd = s.nodes[n]; return nd['pivot']
        for n in names:
            nd = s.nodes[n]; R = nd['rot'] if nd['rot'] is not None else np.eye(3); prims = []
            for mt in mats:
                ps = [p for p in s.pc if p['node'] == n and p['mat'] == mt]
                if not ps: continue
                V, N, U, F, o = [], [], [], [], 0
                for p in ps: V.append((p['v'] - nd['pivot']) @ R); N.append(p['n'] @ R); U.append(p['uv']); F.append(p['f'] + o); o += len(p['v'])
                V, N, U, F = map(np.concatenate, (V, N, U, F)); V = V.astype(np.float32); a = len(acc)
                acc.append(dict(bufferView=buf(V.tobytes(), 34962), componentType=5126, count=len(V), type='VEC3', min=V.min(0).tolist(), max=V.max(0).tolist()))
                n8 = np.zeros((len(N), 4), np.int8); n8[:, :3] = np.round(np.clip(unit(N), -1, 1) * 127); v_ = buf(n8.tobytes(), 34962); bv[v_]['byteStride'] = 4; acc.append(dict(bufferView=v_, componentType=5120, normalized=True, count=len(V), type='VEC3'))
                acc.append(dict(bufferView=buf(np.round(np.clip(U, 0, 1) * 65535).astype(np.uint16).tobytes(), 34962), componentType=5123, normalized=True, count=len(V), type='VEC2'))
                acc.append(dict(bufferView=buf(F.astype(np.uint16).tobytes(), 34963), componentType=5123, count=F.size, type='SCALAR'))
                prims.append(dict(attributes=dict(POSITION=a, NORMAL=a + 1, TEXCOORD_0=a + 2), indices=a + 3, material=mats.index(mt)))
            e = dict(name=n); pp = s.nodes[nd['parent']] if nd['parent'] else None; pr = (pp['rot'] if pp['rot'] is not None else np.eye(3)) if pp else np.eye(3)
            t = (nd['pivot'] - (pp['pivot'] if pp else 0)) @ pr; Rl = pr.T @ R
            if np.abs(t).max() > 1e-9: e['translation'] = [float(x) for x in t]
            if np.abs(Rl - np.eye(3)).max() > 1e-6:
                from mathutils import Matrix
                qq = Matrix(Rl.tolist()).to_quaternion(); e['rotation'] = [qq.x, qq.y, qq.z, qq.w]
            if prims: e['mesh'] = len(meshes); meshes.append(dict(name=n, primitives=prims))
            nodes.append(e)
        for i, n in enumerate(names):
            ch = [j for j, m in enumerate(names) if s.nodes[m]['parent'] == n]
            if ch: nodes[i]['children'] = ch
        iv = buf(jpg); M = []
        for m in mats:
            x = s.mats.get(m, {}); d = dict(name=m, pbrMetallicRoughness=dict(baseColorTexture=dict(index=0), metallicFactor=0, roughnessFactor=0.9), extras=x)
            if x.get('opacity', 1) < 1: d['alphaMode'] = 'BLEND'; d['pbrMetallicRoughness']['baseColorFactor'] = [1, 1, 1, x['opacity']]
            if x.get('double'): d['doubleSided'] = True
            M.append(d)
        J = dict(asset=dict(version='2.0', generator='ox-props', extras=s.extras), extensionsUsed=['KHR_mesh_quantization'], extensionsRequired=['KHR_mesh_quantization'], scene=0, scenes=[dict(nodes=[i for i, n in enumerate(names) if not s.nodes[n]['parent']])], nodes=nodes, meshes=meshes, materials=M,
                 textures=[dict(source=0, sampler=0)], samplers=[dict(magFilter=9729, minFilter=9987)], images=[dict(bufferView=iv, mimeType='image/jpeg')], accessors=acc, bufferViews=bv, buffers=[dict(byteLength=len(bin_) + (-len(bin_) % 4))])
        j = json.dumps(J, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); bin_ += b'\0' * (-len(bin_) % 4)
        open(path, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(bin_)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(bin_), 0x004E4942) + bin_)
def fresh():
    bpy.ops.wm.read_factory_settings(use_empty=True)
fresh()
