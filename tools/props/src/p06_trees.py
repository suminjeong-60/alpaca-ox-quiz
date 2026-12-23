from lib import *
from view import *
import sys
# 나무·덤불: 840 그림 411px = 4.4칸(둥근 나무 키). 여러 그루 놓으니 삼각형을 적게
k = 4.4 / 411; REF = '../ref/06-Trees-Bush.png'
def leafc(lo, hi, y0, y1, B=None, seed=0, kk=0.1):
    """덩이마다 위가 밝고 덩이 사이 골은 어둡게 칠해서, 삼각형이 적어도 뭉게뭉게해 보여요"""
    lo, hi = rgb(lo), rgb(hi)
    def f(p, n):
        a = fur(p, n, unit(A(0.25, -0.7, 0.35)), 0.017, 0.05, curl=1.8, seed=seed); b = noise(p / 0.35 + seed) - 0.5; h = np.clip((p[:, 1] - y0) / (y1 - y0), 0, 1)
        if B is not None:
            D = np.stack([np.linalg.norm(p - c, axis=1) - r for c, r in B], 1); o = np.argsort(D, 1); d1, d2 = D[np.arange(len(p)), o[:, 0]], D[np.arange(len(p)), o[:, 1]]; C = np.array([c for c, _ in B])[o[:, 0]]; bn = unit(p - C); gap = np.exp(-np.maximum(d2 - d1, 0) / 0.085); ny = 0.65 * bn[:, 1] + 0.35 * n[:, 1]
        else: gap, ny = 0, n[:, 1]
        return mix(lo, hi, np.clip(0.34 + 0.26 * h + 0.30 * ny + 0.075 * a + 0.12 * b - 0.42 * gap, 0, 1)) * (1 + 0.03 * a)[:, None]
    return f
def barkc(p, n): return mix(rgb('#8a4a22'), rgb('#b56a36'), 0.5 + 0.12 * felt(p, 0.035) + 0.10 * n[:, 1] + 0.25 * (noise(p * A(4, 0.8, 4)) - 0.5))
def trunk(P, cx, by, y0, r0, r1, seg=10): P.add(lathe([(0, 0), ((r1 - 8) * k, 0), (r1 * k, 9 * k), ((r1 - 3) * k, 26 * k), (r0 * k, 62 * k), (r0 * k, (by - y0) * k)], seg, 60), barkc, ao=0.8, den=0.8)
def blobs(bl, cx, by, kk):
    B = [(A((x - cx) * k, (by - y) * k, z * k), r * k) for x, y, z, r in bl]
    def f(p):
        d = None
        for c, r in B: e = sph(p, c, r); d = e if d is None else smin(d, e, kk)
        return d
    lo = np.min([c - r for c, r in B], 0) - 0.05; hi = np.max([c + r for c, r in B], 0) + 0.05; f.B = B; return f, lo, hi
def both(bl, cx): return bl + [(2 * cx - x + 6, y - 4, -z * 0.95, r) for x, y, z, r in bl if z > 14]  # 뒤쪽도 비슷하게
def flower(P, c, n, s, col):
    n = unit(n); X = unit(np.cross(A(0, 1, 0.01), n)); Yv = np.cross(n, X); R = np.stack([X, Yv, n], -1); V, N, F, o = [], [], [], 0
    for i in range(5): a = 2 * math.pi * i / 5 + math.pi / 2; m = ball((0, 0, 0), (0.55 * s, 0.55 * s, 0.30 * s), 1); m = xf(m, R, c + R @ A(0.62 * s * math.cos(a), 0.62 * s * math.sin(a), 0.05 * s)); V.append(m[0]); N.append(m[1]); F.append(m[2] + o); o += len(m[0])
    P.add((np.vstack(V), np.vstack(N), np.vstack(F)), rgb(col), ao=0.4, den=0.8); P.add(xf(ball((0, 0, 0), (0.36 * s, 0.36 * s, 0.26 * s), 1), R, c + n * 0.22 * s), rgb('#f3b51c'), ao=0.2, den=0.8)
which = sys.argv[1:] or ['tree-round', 'tree-pine', 'tree-small', 'bush']
if 'tree-round' in which:
    P = Prop('tree-round'); P.warm = 0.6; cx, by = 218, 441; trunk(P, cx, by, 300, 48, 61)
    bl = both([(220, 185, 0, 130), (225, 97, 10, 66), (128, 128, 0, 56), (180, 132, 62, 56), (76, 212, 0, 52), (112, 232, 58, 66), (322, 124, 0, 52), (358, 212, 0, 57), (288, 205, 70, 84), (98, 292, 10, 48), (205, 268, 74, 70), (325, 278, 40, 62), (250, 305, 40, 48), (155, 300, 45, 45)], cx)
    f, lo, hi = blobs(bl, cx, by, 0.05); P.add(sdf_mesh(f, lo, hi, 90, 1050), leafc('#3f8208', '#93cc33', 1.0, 4.4, f.B), ao=0.55); P.mats['main'] = dict(emissive=0.25); P.build(512, sky=(0.6, 1), samples=24, q=80)
if 'tree-pine' in which:
    P = Prop('tree-pine'); P.warm = 0.6; cx, by = 628, 438; trunk(P, cx, by, 320, 50, 59)
    T = [(28, 160, 95, 7), (112, 256, 128, 8), (205, 362, 156, 9)]; pf = [(0, 0), (0.10, 0.01), (0.19, 0.06), (0.36, 0.25), (0.60, 0.52), (0.86, 0.78), (0.985, 0.90), (1.0, 0.955), (0.92, 1.0), (0.70, 0.97), (0.30, 0.90)]
    for ti, (a, b, R, nl) in enumerate(T):
        seg = nl * 4; V, F = [], []
        for r, u in pf:
            for i in range(seg): t = 2 * math.pi * i / seg; g = abs(math.cos(nl * t / 2 + ti)) ** 0.55; w = ss(0.1, 0.8, np.array(u)); rr = r * R * (1 - 0.17 * (1 - g) * w); y = a + (b - a) * (u - 0.13 * (1 - g) * w); V.append((rr * k * math.sin(t), (by - y) * k, rr * k * math.cos(t)))
        for j in range(len(pf) - 1):
            for i in range(seg): q, z = j * seg + i, j * seg + (i + 1) % seg; F += [[q, q + seg, z + seg], [q, z + seg, z]]
        base = leafc('#1f6d14', '#55b432', 0.4, 5.0, seed=3 + ti)
        def col(p, n, a=a, b=b, nl=nl, ti=ti, base=base): t = np.arctan2(p[:, 0], p[:, 2]); g = np.abs(np.cos(nl * t / 2 + ti)); u = np.clip((by - p[:, 1] / k - a) / (b - a), 0, 1); return base(p, n) * (1 - 0.34 * np.exp(-g / 0.16) * ss(0.25, 0.7, u) + 0.10 * ss(0.4, 1, g) * ss(0.3, 0.8, u) - 0.12 * (1 - ss(0.0, 0.3, u)) * (ti > 0))[:, None]
        P.add(clean(np.array(V), np.array(F), 85), col, ao=0.7)
    P.mats['main'] = dict(emissive=0.25); P.build(512, sky=(0.6, 1), samples=24, q=80)
if 'tree-small' in which:
    P = Prop('tree-small'); P.warm = 0.6; cx, by = 624, 795; trunk(P, cx, by, 690, 52, 67)
    bl = both([(624, 610, 0, 98), (626, 560, 8, 70), (530, 578, 0, 46), (722, 580, 0, 45), (512, 640, 5, 50), (555, 645, 48, 62), (738, 642, 5, 50), (672, 635, 55, 78), (545, 690, 15, 38), (610, 680, 45, 42), (708, 690, 20, 40)], cx)
    f, lo, hi = blobs(bl, cx, by, 0.05); P.add(sdf_mesh(f, lo, hi, 84, 800), leafc('#478a0b', '#98cf38', 0.7, 3.3, f.B, seed=6), ao=0.55); P.mats['main'] = dict(emissive=0.25); P.build(512, sky=(0.6, 1), samples=24, q=80)
if 'bush' in which:
    P = Prop('bush'); P.warm = 0.6; cx, by = 214, 789
    bl = [(214, 660, 0, 92), (214, 625, 5, 66), (125, 655, 5, 58), (308, 660, 5, 58), (88, 728, 0, 46), (342, 728, 0, 46), (150, 720, 40, 66), (270, 720, 40, 68), (214, 730, 48, 62), (150, 700, -40, 66), (270, 700, -40, 66)]
    f0, lo, hi = blobs(bl, cx, by, 0.07); f = lambda p: smax(f0(p), -(p[..., 1] - 0.0), 0.10); P.add(sdf_mesh(f, lo * A(1, 0, 1) - A(0, 0.03, 0), hi, 84, 700), leafc('#478a0b', '#98cf38', 0.0, 2.4, f0.B, seed=9), ao=0.5)
    for x, y, c in ((162, 630, '#ec6a86'), (281, 641, '#f0b91c'), (223, 687, '#e9e2d6'), (133, 728, '#a678cc'), (299, 731, '#74bfe0')):
        z = np.linspace(2, 0, 500); X, Yv = (x - cx) * k, (by - y) * k; v = f(np.stack([np.full(500, X), np.full(500, Yv), z], -1)); q = A(X, Yv, z[np.argmax(v < 0)]); flower(P, q + A(0, 0, 0.02), grad(f, q[None])[0] * A(0.6, 0.6, 1), 0.165, c)
    P.mats['main'] = dict(emissive=0.25); P.build(512, sky=(0.6, 1), samples=24, q=80)
if len(sys.argv) < 2 or which[-1] == 'view':
    v = []
    for q, n in enumerate(('tree-round', 'tree-pine', 'bush', 'tree-small')): pr, tx = gather(f'out/{n}.glb'); v.append((q, *render(pr, tx, 0, 0)))
    compare(REF, v, 'out/cmp_trees.png', boxes=[(0, 0, 627, 680), (627, 0, 1254, 680), (0, 800, 627, 1254), (627, 690, 1254, 1254)]); v2 = []
    for n in ('tree-round', 'tree-pine', 'bush', 'tree-small'): pr, tx = gather(f'out/{n}.glb'); v2.append((None, *render(pr, tx, 140, 20)))
    compare(REF, v2, 'out/trees_back.png')
