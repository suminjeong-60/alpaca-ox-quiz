from lib import *
from view import *
# 화난 먹구름(폭 1.5칸, 가운데 원점, 얼굴 +z)과 번개(높이 1, 아래 끝이 원점)
k = 1.5 / 348; cx, cy = 210, 205; X = lambda x: (x - cx) * k; Y = lambda y: (cy - y) * k
P = Prop('storm-cloud'); P.warm = 0
B = [((210, 158, 0), (92, 92, 108)), ((109, 243, -22), (74, 72, 88)), ((311, 243, -22), (74, 72, 88)), ((210, 252, 14), (68, 72, 84)), ((112, 184, -42), (42, 36, 62)), ((312, 184, -42), (42, 36, 62)), ((150, 262, -52), (55, 58, 55)), ((270, 262, -52), (55, 58, 55))]
def f(p):
    d = None
    for (x, y, z), r in B: e = ell(p, (X(x), Y(y), z * k), np.array(r) * k); d = e if d is None else smin(d, e, 0.055)
    return d
def col(p, n):
    d = unit(np.stack([p[:, 0] * 0.8, p[:, 1] * 0.4 - 0.5, p[:, 2] * 0.6], -1)); a = fur(p, n, d, 0.0060, 0.032, curl=0.75); b = fur(p, n, d, 0.016, 0.05, curl=0.9, seed=3); return rgb('#58545a') * (1 + 0.10 * a + 0.035 * b + 0.14 * n[:, 1])[:, None]
m = sdf_mesh(f, (-0.85, Y(340), -0.62), (0.85, Y(55), 0.56), 96, 1500); P.add(m, col, ao=0.75)
def fz(x, y):  # 앞면 자리
    z = np.linspace(0.6, 0, 400); v = f(np.stack([np.full(400, X(x)), np.full(400, Y(y)), z], -1)); return z[np.argmax(v < 0)]
for s, x in ((-1, 171), (1, 254)): P.add(ball((X(x), Y(204), fz(x, 204) + 1.5 * k), (12 * k, 13 * k, 9 * k), 3, rot('y', s * 18)), lambda p, n: mix(rgb('#1b1a1c'), rgb('#8d8b90'), ss(0.82, 0.98, n @ unit(A(-0.3, 0.6, 0.75)))), den=1.4, ao=0.3)
for a, b in (((151, 174), (186, 190)), ((274, 174), (240, 190))): P.add(sweep([A(X(u), Y(v), fz(u, v) + 3 * k) for u, v in (a, ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), b)], 4.8 * k, 7), '#201d1f', den=1.2, ao=0.3)
P.add(sweep([A(X(u), Y(v), fz(u, v) + 2 * k) for u, v in ((196, 236), (199, 228), (206, 223.5), (214, 223), (222, 225), (229, 230), (232, 236))], 3.3 * k, 6), '#201d1f', den=1.2, ao=0.3)
P.mats['main'] = dict(emissive=0.25); P.build(512, sky=(0.68, 1), samples=32)
Q = Prop('bolt'); Q.warm = 1.5; k2 = 1 / 242
def rnd(pts, r, n=3):  # 모서리 둥글리기
    pts = np.array(pts, float); o = []
    for i in range(len(pts)):
        p0, p1, p2 = pts[i - 1], pts[i], pts[(i + 1) % len(pts)]; q = min(r[i], np.linalg.norm(p0 - p1) * 0.45, np.linalg.norm(p2 - p1) * 0.45); a, b = p1 + unit(p0 - p1) * q, p1 + unit(p2 - p1) * q
        for t in np.linspace(0, 1, n + 1): o.append((1 - t) ** 2 * a + 2 * t * (1 - t) * p1 + t * t * b)
    return np.array(o)
O = rnd([(160, 505), (292, 508), (243, 594), (304, 595), (172, 760), (152, 748), (184, 644), (122, 641)], [34, 32, 8, 26, 26, 26, 8, 30]); O = np.stack([(O[:, 0] - 167) * k2, (749 - O[:, 1]) * k2], -1)[::-1]
Q.add(slab(O, -22 * k2, 22 * k2, 20 * k2, 420, n=100), lambda p, n: mix(rgb('#eda00a'), rgb('#ffc936'), np.clip(0.45 + 0.35 * n[:, 1] + 0.25 * n[:, 2] * 0.6 + 0.35 * np.clip(n @ unit(A(-0.3, 0.7, 0.6)), 0, 1) ** 6, 0, 1)) * (1 + 0.012 * felt(p, 0.008))[:, None], ao=0.4)
Q.mats['main'] = dict(emissive=0.25); Q.build(256, sky=(0.8, 1), samples=24)
pr, tx = gather('out/storm-cloud.glb'); pb, tb = gather('out/bolt.glb'); a, b = render(pb, tb, 0, 0)
compare('../ref/10-Storm-Cloud-Lightning.png', [(0, *render(pr, tx, 0, 0)), (1, *render(pr, tx, 90, 0)), (2, a, b), (None, *render(pr, tx, 30, 25))], 'out/cmp_storm-cloud.png')
