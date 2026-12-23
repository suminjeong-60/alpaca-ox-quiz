from lib import *
from view import *
# 물기둥: 840 그림에서 윗입술 반지름 170px = 1.4칸. 깔때기는 돌고 거품은 제자리
k = 1.4 / 170; by = 384; cx = 208; Y = lambda y: (by - y) * k
P = Prop('waterspout'); P.warm = -0.6; P.node('foam'); P.node('funnel'); P.node('drops')
prof = [(350, 34), (320, 36), (290, 42), (255, 55), (220, 70), (180, 88), (140, 108), (105, 125), (80, 138), (62, 148)]; py = np.array([p[0] for p in prof][::-1], float); pr_ = np.array([p[1] for p in prof][::-1], float)
R0 = lambda y: np.interp(y, py, pr_)
ys = np.linspace(40, 384, 400); sp = np.interp(ys, [60, 200, 350], [100, 76, 56]); ph = np.concatenate([[0], np.cumsum(2 * np.pi / sp[:-1] * np.diff(ys))]); PH = lambda y: np.interp(y, ys, ph)
ST = 3
def band(th, y): u = ((ST * th + PH(y)) / (2 * np.pi)) % 1; return ss(0.0, 0.18, u) * (1 - ss(0.46, 0.68, u)), u  # 0..1 솟은 띠
def lipw(th): return 13 * np.sin(5 * th + 0.6) + 6 * np.sin(3 * th + 2)
def surf(th, y, out=True):
    b, _ = band(th, y); r = R0(y) * (1 + (0.16 * b if out else 0.0)) + (0 if out else -6); w = ss(130, 62, y); return r * (1 + 0.04 * w * np.sin(5 * th + 0.6 + 1.2)), y - w * lipw(th)
def grid(fn, nt, ny, flip=False):
    V = np.array([fn(2 * math.pi * i / nt, j / (ny - 1)) for j in range(ny) for i in range(nt)]); F = []
    for j in range(ny - 1):
        for i in range(nt): a, b = j * nt + i, j * nt + (i + 1) % nt; F += [[a, b, b + nt], [a, b + nt, a + nt]]
    F = np.array(F); F = F[:, ::-1] if flip else F; fn_ = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); N = np.zeros_like(V)
    for c in range(3): np.add.at(N, F[:, c], fn_)
    return V, unit(N), F
def outer(t, u): y = 350 - u * (350 - 66); t = t - PH(y) / ST; r, y = surf(t, y); return (r * k * math.sin(t), Y(y), r * k * math.cos(t))
def inner(t, u): y = 64 + (u ** 0.8) * 235; w = ss(130, 62, y); r = min(158 * (1 - u) ** 0.85, R0(y) + 14 * (1 - min(1, u * 8)) - 7) * (1 + 0.04 * w * math.sin(5 * t + 1.8)) * (0 if u > 0.999 else 1) + 0.5; return (r * k * math.sin(t), Y(y - w * lipw(t)), r * k * math.cos(t))
LB, TE, TD, HI = rgb('#64aef2'), rgb('#22c3c4'), rgb('#1493a4'), rgb('#bfe4ff')
def unp(p): return np.arctan2(p[:, 0], p[:, 2]), by - p[:, 1] / k
def oc(p, n):
    th, y = unp(p); w = ss(130, 62, y); y = y + w * lipw(th); b, u = band(th, y); te = mix(TE, rgb('#45e0cf'), 0.5 + 0.5 * np.sin(th * 2 + y * 0.02)); te = mix(te, TD, 0.55 * np.exp(-((u - 0.72) / 0.06) ** 2) + 0.25 * np.exp(-((u - 0.97) / 0.05) ** 2)); c = mix(te, LB, b); return mix(c, HI, 0.8 * np.exp(-((u - 0.32) / 0.055) ** 2) * (0.55 + 0.45 * np.sin(th * 3 + 1)) + 0.10 * b)
def ic(p, n):
    r = np.hypot(p[:, 0], p[:, 2]) / k; th = np.arctan2(p[:, 0], p[:, 2]); u = ((7 * th + 9 * np.log(np.maximum(r, 4) / 150)) / (2 * np.pi)) % 1; t = np.clip(r / 145, 0, 1); a = mix(rgb('#0b7f8c'), rgb('#3fd9cf'), ss(0.12, 0.62, t)); b = mix(rgb('#0f8f9f'), rgb('#4fb4ee'), ss(0.12, 0.8, t)); c = mix(a, b, ss(0.0, 0.7, u) * (1 - ss(0.90, 1.0, u))); return mix(c, rgb('#a9ecf5'), 0.55 * np.exp(-((u - 0.955) / 0.035) ** 2) * ss(0.15, 0.4, t))
P.add(grid(outer, 48, 30), oc, node='funnel', ao=0.12); P.add(grid(inner, 40, 9), ic, node='funnel', ao=0.12, den=0.8)
nl = 60; T = 2 * np.pi * np.arange(nl) / nl; rl = 156 * (1 + 0.055 * np.sin(5 * T + 1.8) + 0.02 * np.sin(2 * T)); L = np.stack([rl * k * np.sin(T), Y(62 - lipw(T)), rl * k * np.cos(T)], -1); wd = (19 + 4.5 * np.sin(5 * T + 0.6)) * k
P.add(sweep(L, wd, 9, closed=True), lambda p, n: mix(mix(rgb('#58a4ee'), rgb('#7cbcf8'), 0.5 + 0.5 * n[:, 1]), rgb('#e6f5ff'), 0.85 * np.clip(n @ unit(A(-0.2, 0.9, 0.35)), 0, 1) ** 14), node='funnel', ao=0.35)
for i, (r, a, rad) in enumerate([(62, 5, 34), (60, 52, 30), (66, 95, 25), (62, 138, 31), (60, 182, 28), (64, 226, 32), (62, 272, 27), (62, 318, 31)]): t = math.radians(a); P.add(ball((r * k * math.sin(t), rad * 0.72 * k, r * k * math.cos(t)), (rad * k, rad * 0.86 * k, rad * k), 2), lambda p, n: mix(rgb('#a3bfe0'), rgb('#d9e4f1'), 0.6 + 0.6 * n[:, 1]) * top(n, 0.1), node='foam', ao=0.7, den=0.7)
for r, a, y, rad in ((150, 92, 168, 18), (135, 262, 254, 17), (168, 250, 134, 11), (92, 70, 278, 10), (140, 180, 215, 14)): t = math.radians(a); c = A(r * k * math.sin(t), Y(y), r * k * math.cos(t)); P.add(ball(c, rad * k, 2), lambda p, n: mix(mix(rgb('#1fa3c4'), rgb('#5fd0ea'), 0.5 + 0.5 * n[:, 1]), rgb('#f2fdff'), np.clip(n @ unit(A(-0.35, 0.75, 0.5)), 0, 1) ** 18), node='drops', ao=0.0, den=0.8)
P.mats['main'] = dict(emissive=0.3, spec=0.25, shine=45); P.extras = dict(spin='funnel'); P.build(512, sky=(0.8, 1), samples=32)
pr, tx = gather('out/waterspout.glb'); compare('../ref/11-Waterspout.png', [(q, *render(pr, tx, y, p)) for q, y, p in ((0, 0, 8), (1, 40, 8), (2, 0, 88), (3, 0, 34))], 'out/cmp_waterspout.png')
