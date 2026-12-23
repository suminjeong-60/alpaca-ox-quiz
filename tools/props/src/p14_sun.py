from lib import *
from view import *
# 화난 해: 840 그림에서 몸 반지름 117px = 0.75칸, 가운데가 원점, 얼굴 +z
k = 0.75 / 117; cx, cy = 210, 198; X = lambda x: (x - cx) * k; Y = lambda y: (cy - y) * k; RZ = 108
P = Prop('sun'); P.node('body'); P.node('rays', (0, 0, 0)); YL = rgb('#f8bd1e')
sz = lambda x, y: RZ * k * math.sqrt(max(0, 1 - (X(x) / (117 * k)) ** 2 - (Y(y) / (119 * k)) ** 2))
MO = [(181, 211), (195, 214), (211, 215), (227, 213), (241, 208), (240, 222), (233, 235), (222, 244), (210, 246), (197, 243), (187, 234), (182, 223)]
mo = np.array([(X(a), Y(b)) for a, b in MO])
def face(p, n):
    c = YL * (1 + 0.012 * fur(p, n, unit(A(0.3, -1, 0.2)), 0.009, 0.014, curl=2.0) + 0.02 * n[:, 1])[:, None]; fr = p[:, 2] > 0
    for x in (138, 281): d = np.hypot(p[:, 0] - X(x), (p[:, 1] - Y(219))) / k; c = mix(c, rgb('#f5881e'), 0.85 * (1 - ss(12.5, 16, d)) * fr)
    d = poly_d(mo, p[:, 0], p[:, 1]) / k; ins = ss(-0.8, 0.8, d) * fr; tg = 1 - ss(17.5, 19.5, np.hypot((p[:, 0] - X(211)) / k / 1.25, (p[:, 1] - Y(243)) / k)); m = mix(rgb('#a01f14') * (0.75 + 0.25 * ss(0, 6, d))[:, None], rgb('#ee6a55'), tg); return mix(c, m, ins)
P.add(ball((0, 0, 0), (117 * k, 119 * k, RZ * k), 4), face, den=1.15, ao=0.6, node='body')
for i in range(10):
    a = 36 * i; s = sweep([(0, 104 * k, 0), (0, 125 * k, 0), (0, 149 * k, 0)], np.array([25, 26.5, 25]) * k, 12); V, N, F = s; V = V * A(1, 1, 0.98); P.add(xf((V, N, F), rot('z', a), (0, 0, -8 * k)), lambda p, n: rgb('#ef7a12') * (1 + 0.015 * fur(p, n, unit(A(0.3, -1, 0.2)), 0.009, 0.014, curl=2.0) + 0.03 * n[:, 1])[:, None], node='rays', ao=0.35, grp='body')
for s, x in ((-1, 165), (1, 256)):
    P.add(ball((X(x), Y(194), sz(x, 194) - 1.5 * k), (11 * k, 11.5 * k, 7 * k), 3, rot('y', s * 20)), lambda p, n: mix(rgb('#1d1b1e'), rgb('#6b6a70'), ss(0.80, 0.98, n @ unit(A(-0.3, 0.6, 0.75)))), den=1.5, node='body', ao=0.3)
for a, b in (((154, 161), (181, 176)), ((267, 162), (241, 177))):
    pts = [A(X(u), Y(v), sz(u, v) + 1.5 * k) for u, v in (a, ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.5), b)]; P.add(sweep(pts, 3.4 * k, 7), '#5a2a12', den=1.3, node='body', ao=0.3)
# 땀방울
def drop(p):
    c = A(X(271), Y(140), sz(271, 138)); T = rot('y', 28) @ rot('x', -27); q = (p - c) @ T; q = q @ rot('z', 8); h = np.clip((q[..., 1] + 0) / (29 * k), 0, 1); r = 13 * k * np.sqrt(np.clip(1 - h ** 1.25, 0.004, 1)); return (np.sqrt(q[..., 0] ** 2 + (q[..., 2] * 1.7) ** 2 + np.where(q[..., 1] < 0, q[..., 1], 0) ** 2 + np.where(q[..., 1] > 29 * k, q[..., 1] - 29 * k, 0) ** 2) - r) * 0.55
P.add(sdf_mesh(drop, A(X(240), Y(165), 0.2), A(X(300), Y(98), 0.85), 90, 220), lambda p, n: mix(rgb('#74bcd8'), rgb('#e4f6fc'), np.clip(n @ unit(A(-0.35, 0.65, 0.7)), 0, 1) ** 7), den=1.3, node='body', ao=0.3)
P.mats['main'] = dict(emissive=0.33); P.extras = dict(rays='rays'); P.build(512, sky=(0.9, 1), samples=32)
pr, tx = gather('out/sun.glb'); compare('../ref/14-Sun.png', [(q, *render(pr, tx, y, p)) for q, y, p in ((0, 0, 0), (1, 90, 0), (2, 180, 0), (3, 30, 0))], 'out/cmp_sun.png')
