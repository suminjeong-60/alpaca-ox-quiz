from lib import *
from view import *
# 독수리: 원본 날개 폭 597px = 2.6칸. 발톱 끝이 y=-0.10(캐릭터 머리 위), 앞은 +z
k = 2.6 / 597; cx = 315
X = lambda x: (x - cx) * k; Y = lambda y: (517 - y) * k - 0.10
P = Prop('eagle'); BR, BRD, BRL = rgb('#694031'), rgb('#4a281d'), rgb('#875643'); WH = rgb('#ece3dc'); YE = rgb('#f0a412')
P.node('body'); P.node('wingL', (X(222), Y(285), -4 * k)); P.node('wingR', (X(408), Y(285), -4 * k))
def bodyf(p): return smin(ell(p, (0, Y(352), 0), (107 * k, 100 * k, 101 * k)), ell(p, (0, Y(300), 0), (88 * k, 70 * k, 84 * k)), 0.12)
def bodyc(p, n):
    f = fur(p, n, unit(A(0, -1, 0.05)), 0.009, 0.10, curl=0.45); g = fur(p, n, A(0, -1, 0), 0.028, 0.16, curl=0.5, seed=4); return mix(BR, BRL, 0.42 + 0.17 * f + 0.10 * g + 0.10 * n[:, 1])
P.add(sdf_mesh(bodyf, A(-115, 0, -110) * k + A(0, Y(458), 0), A(115, 0, 110) * k + A(0, Y(225), 0), 80, 620), bodyc, ao=0.7)
# 머리 + 물결 모양 목깃
NL = 15; LB = []
for i in range(NL):
    a = 2 * math.pi * (i + 0.0) / NL; fr = ((1 + math.cos(a)) / 2) ** 2.2; yb = 279 + 38 * fr; r = 98 + 3 * math.cos(a); LB.append((a, yb, r))
def headf(p):
    d = ell(p, (0, Y(203), 3 * k), (91 * k, 87 * k, 91 * k)); d = smin(d, cap(p, (0, Y(222), 2 * k), (0, Y(256), 0), 88 * k * 0.98, 96 * k * 0.98), 0.10)
    d = smax(d, -(p[..., 1] - Y(276)), 0.05)
    for a, yb, r in LB:
        R = rot('y', math.degrees(a)) @ rot('x', -10); c = A(r * k * math.sin(a) * 0.985, Y(yb - 34), r * k * math.cos(a) * 0.95); d = smin(d, ell(p, c, (24 * k, 36 * k, 13 * k), R), 0.018)
    return d
def headc(p, n):
    f = fur(p, n, unit(A(0, -1, 0)), 0.0085, 0.075, curl=0.7); a = np.arctan2(p[:, 0], p[:, 2]); 
    # 얇은 깃털 비늘 무늬
    row = (p[:, 1] - Y(320)) / (27 * k); i = np.floor(row); u = (a / (2 * math.pi) * 22 + 0.5 * (i % 2)) % 1 - 0.5; v = row - i; e = v - (np.abs(u) * 1.7) ** 2 * 0.9; sc = np.exp(-(np.minimum(np.abs(e), np.abs(e - 1)) / 0.10) ** 2) * ss(0.2, 0.9, np.abs(a) / 1.0)
    c = WH * top(n, 0.12) * (1 + 0.022 * f - 0.045 * sc)[:, None]
    for s in (-1, 1): q = np.linalg.norm((p - A(s * 63 * k, Y(228), 72 * k)) * A(1, 1.25, 1), axis=1) / k; c = mix(c, rgb('#f98f80'), 0.75 * (1 - ss(5, 21, q)))
    return c
P.add(sdf_mesh(headf, A(-122, 0, -122) * k + A(0, Y(330), 0), A(122, 0, 122) * k + A(0, Y(110), 0), 110, 1500), headc, ao=0.8, den=1.15)
# 눈
for s in (-1, 1):
    n0 = unit(A(s * 0.42, 0, 0.9)); 
    def eye(p, n, s=s): u = (p - A(s * 44 * k, Y(204), 78 * k)) / k; return mix(mix(rgb('#1f0f0b'), rgb('#4a2419'), ss(4, 14, -u[:, 1]) * 0.8), rgb('#ffffff'), 1 - ss(2.6, 4.2, np.hypot(u[:, 0] - s * 0 + 1.0 - s * 1.5, u[:, 1] - 6.5)))
    P.add(ball((s * 44 * k, Y(204), 79 * k), (15 * k, 18.5 * k, 10 * k), 3, rot('y', s * 27)), eye, den=1.9, ao=0.4)
# 부리
def beakf(p):
    z = p[..., 2] / k; q = p.copy(); q[..., 0] = p[..., 0] / np.interp(z, [80, 100, 118, 132], [1.38, 1.25, 0.95, 0.8]); pts = [(0, Y(211), 78 * k), (0, Y(209), 98 * k), (0, Y(213), 115 * k), (0, Y(228), 127 * k), (0, Y(246), 129 * k)]; return poly(q, pts, np.array([24, 22, 18, 11, 5.5]) * k) * 0.75
def beakc(p, n):
    c = YE * (1 + 0.10 * n[:, 1])[:, None]; w = np.abs(p[:, 1] - (Y(224) + (p[:, 2] - 88 * k) * -0.12)) / k; c = c * (1 - 0.45 * np.exp(-(w / 1.8) ** 2) * (p[:, 2] < 112 * k) * (p[:, 2] > 88 * k))[:, None]
    for s in (-1, 1): c = c * (1 - 0.6 * (1 - ss(1.8, 3.8, np.linalg.norm(p - A(s * 13 * k, Y(195), 104 * k), axis=1) / k)))[:, None]
    return mix(c, rgb('#ffdf7a'), 0.6 * np.clip(n @ unit(A(-0.2, 0.9, 0.4)), 0, 1) ** 8)
P.add(sdf_mesh(beakf, (-38 * k, Y(262), 60 * k), (38 * k, Y(178), 150 * k), 80, 420), beakc, den=1.5, ao=0.6)
# 날개: 깃털 세 겹(첫째 날개깃, 가운데 덮깃, 작은 덮깃)
R1 = [((500, 255), (596, 261), 17.5), ((490, 268), (590, 300), 17.5), ((478, 280), (573, 337), 17.5), ((465, 290), (543, 367), 17), ((452, 295), (503, 376), 16), ((438, 298), (468, 378), 15), ((428, 298), (438, 372), 13), ((418, 296), (421, 366), 10)]
R2 = [((462, 256), (528, 255), 14), ((458, 266), (524, 279), 14), ((450, 275), (508, 302), 14), ((442, 281), (485, 320), 13), ((430, 287), (458, 330), 13), ((420, 288), (434, 330), 11)]
R3 = [((432, 262), (488, 253), 13), ((428, 270), (478, 279), 12.5), ((422, 275), (462, 299), 12.5), ((414, 279), (443, 313), 12), ((408, 282), (422, 318), 11)]
ARM = [((398, 285), (450, 254), 15), ((450, 254), (500, 247), 13)]
def seg2(p, a, b, r, zt, z0):  # 납작한 깃털
    a, b = A(X(a[0]), Y(a[1])), A(X(b[0]), Y(b[1])); ba = b - a; q = p[..., :2]; h = np.clip(((q - a) @ ba) / (ba @ ba), 0, 1); e = np.linalg.norm(q - a - h[..., None] * ba, axis=-1); rr = r * k * (0.78 + 0.22 * h); return np.sqrt(e * e + ((p[..., 2] - z0) * r * k / zt) ** 2) - rr, h
ZL = [(R1, 9.0), (R2, 17.0), (R3, 24.0), (ARM, 22.0)]
def sweepz(p): q = p.copy(); q[..., 2] = q[..., 2] + 4 * k + 0.62 * np.maximum(np.abs(p[..., 0]) - X(400), 0); return q  # 살짝 뒤로 젖힘
def wingf(p):
    p = sweepz(p); d = None
    for i, (R, zt) in enumerate(ZL):
        for a, b, r in R: e = seg2(p, a, b, r, zt * k, 0)[0]; d = e if d is None else smin(d, e, 0.006)
    return d * 0.62
def wingc(p, n):
    p = p.copy(); p[:, 0] = np.abs(p[:, 0]); n = n * np.sign(A(1, 1, 1)); q = sweepz(p); best = np.full(len(p), 1e9); dirv = np.zeros((len(p), 3)); edge = np.zeros(len(p)); idn = np.zeros(len(p)); c2 = np.full(len(p), 1e9)
    for i, (R, zt) in enumerate(ZL):
        for j, (a, b, r) in enumerate(R):
            d, h = seg2(q, a, b, r, zt * k, 0); m = d < best; c2 = np.where(m, best, np.minimum(c2, d)); v = unit(A(X(b[0]) - X(a[0]), Y(b[1]) - Y(a[1]), 0)); dirv[m] = v
            ctr = np.abs((q[:, 0] - X(a[0])) * v[1] - (q[:, 1] - Y(a[1])) * v[0]) / k; edge = np.where(m, ctr, edge); idn = np.where(m, i * 7 + j, idn); best = np.where(m, d, best)
    f = fur(p, n, dirv, 0.008, 0.10, curl=0.18, seed=2); g = fur(p, n, dirv, 0.02, 0.2, curl=0.1, seed=6); gap = 1 - ss(0.0, 5.5 * k, c2 - best); c = mix(BR, BRL, 0.40 + 0.20 * f + 0.10 * g + ((idn * 5) % 7 / 7 - 0.5) * 0.12 + 0.12 * n[:, 1])
    return c * (1 - 0.36 * gap)[:, None]
WM = sdf_mesh(wingf, (X(385), Y(400), -170 * k), (X(622), Y(222), 34 * k), 170, 1700)
P.add(WM, wingc, node='wingR', ao=0.8); P.add(xf(WM, s=(-1, 1, 1)), wingc, node='wingL', ao=0.8)
# 꽁지: 뒤로 펼친 흰 깃
TT = [(-62, 430, 141), (-42, 442, 155), (-15, 449, 163), (15, 449, 163), (42, 442, 155), (62, 430, 141)]
def tailf(p):
    d = None
    for x, y, z in TT: e = cap(p, (x * 0.20 * k, Y(377), -74 * k), (x * k, Y(y - 8), -(z - 8) * k), 9 * k, 16.5 * k); d = e if d is None else smin(d, e, 0.01)
    return d
def tailc(p, n): f = fur(p, n, unit(np.stack([p[:, 0], np.full(len(p), -0.22), np.full(len(p), -0.32)], -1)), 0.0085, 0.08, curl=0.3, seed=8); return WH * (1 + 0.025 * f)[:, None]
P.add(sdf_mesh(tailf, A(-85, 0, -188) * k + A(0, Y(472), 0), A(85, 0, -58) * k + A(0, Y(358), 0), 84, 460), tailc, ao=0.9)
# 다리·발가락·발톱
def footf(p):
    d = smin(cap(p, A(-57, 0, 8) * k + A(0, Y(425), 0), A(-74, 0, 12) * k + A(0, Y(458), 0), 19 * k, 16 * k), sph(p, A(-78, 0, 18) * k + A(0, Y(468), 0), 17 * k), 0.03)
    for x, y, z in ((-114, 468, 36), (-101, 484, 52), (-66, 484, 56)): d = smin(d, cap(p, A(-78, 0, 18) * k + A(0, Y(468), 0), A(x, 0, z) * k + A(0, Y(y), 0), 14 * k, 12.5 * k), 0.03)
    return smin(d, cap(p, A(-78, 0, 16) * k + A(0, Y(470), 0), A(-80, 0, -16) * k + A(0, Y(484), 0), 13 * k, 11 * k), 0.03)
def footc(p, n): w = np.sin(p[:, 1] / k * 0.55) * (p[:, 1] > Y(456)); return mix(YE * (0.97 + 0.08 * n[:, 1] - 0.05 * (w > 0.75))[:, None], rgb('#ffd45e'), 0.45 * np.clip(n @ unit(A(-0.2, 0.85, 0.5)), 0, 1) ** 6)
FM = sdf_mesh(footf, A(-134, 0, -34) * k + A(0, Y(504), 0), A(-30, 0, 76) * k + A(0, Y(400), 0), 80, 420)
for s in (1, -1):
    P.add(xf(FM, s=(s, 1, 1)), footc, ao=0.6)
    for (x, y, z), (dx, dz) in zip(((-114, 468, 36), (-101, 484, 52), (-66, 484, 56), (-80, 484, -16)), ((-0.8, 0.5), (-0.35, 0.8), (0.25, 0.85), (-0.05, -1))):
        c0 = A(x, 0, z) * k + A(0, Y(y), 0); D = unit(A(dx, 0, dz)) * k; pts = [c0 + D * 3 + A(0, 4 * k, 0), c0 + D * 15 + A(0, 2 * k, 0), c0 + D * 23 - A(0, 10 * k, 0), c0 + D * 23 - A(0, 25 * k, 0)]
        P.add(xf(sweep(pts, np.array([10, 9.5, 7, 2.2]) * k, 7), s=(s, 1, 1)), lambda p, n: mix(rgb('#4a2f22'), rgb('#8a6450'), np.clip(n @ unit(A(-0.2, 0.8, 0.5)), 0, 1) ** 3), den=1.1, ao=0.5)
P.mats['main'] = dict(emissive=0.25); P.extras = dict(wings=['wingL', 'wingR'], flap='rotation.z')
P.build(1024, sky=(0.68, 1.0), samples=24, q=84)
pr, tx = gather('out/eagle.glb')
compare('../ref/01-Eagle.png', [(q, *render(pr, tx, yaw=y, pitch=p)) for q, y, p in ((0, 0, 2), (1, -90, 2), (2, 180, 2), (3, 30, 6))], 'out/cmp_eagle.png')
