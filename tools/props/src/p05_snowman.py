from lib import *
from view import *
import sys
# 눈사람: 원본 앞모습 547px = 1.30칸
k = 1.30 / 547; cx, by = 309, 590
X = lambda x: (x - cx) * k; Y = lambda y: (by - y) * k
WHT = rgb('#ffffff')
P = Prop('snowman'); P.warm = 0.35
def bod(p):
    a = box(p, (0, Y(487), 0), (157 * k, 103 * k, 157 * k), 98 * k); b = box(p, (0, Y(322), 0), (136 * k, 88 * k, 134 * k), 84 * k); c = ell(p, (0, Y(140), 0), (114 * k, 97 * k, 112 * k))
    a = np.minimum(a, 9) * 0.5 + 0.5 * ell(p, (0, Y(485), 0), (158 * k, 107 * k, 157 * k)); b = b * 0.5 + 0.5 * ell(p, (0, Y(322), 0), (138 * k, 92 * k, 136 * k))
    return smin(smin(a, b, 0.035), c, 0.02)
def snow(p, n):
    d = unit(np.stack([p[:, 0] * 0.3, np.full(len(p), -1.0), p[:, 2] * 0.3], -1)); f = fur(p, n, d, 0.0048, 0.034, curl=0.9); g = fur(p, n, d, 0.014, 0.05, curl=1.0, seed=5)
    v = 0.865 + 0.016 * f + 0.012 * g; return np.stack([v * 0.995, v * 0.99, v * 0.995], -1) * top(n, 0.16)
P.add(sdf_mesh(bod, (-0.42, -0.02, -0.42), (0.42, 1.34, 0.42), 110, 1500), snow, ao=0.55)
# 눈
for s in (-1, 1): P.add(ball((s * 47 * k, Y(131), 96 * k), (15 * k, 16 * k, 11 * k), 3), lambda p, n: mix(rgb('#1c1c1f'), rgb('#6a6a70'), ss(0.86, 0.97, n @ unit(A(-0.35, 0.6, 0.7)))), den=1.6)
# 당근 코
def nose(p, n):
    t = (p[:, 2] - 98 * k) / (70 * k); c = mix(rgb('#ff9526'), rgb('#ffab48'), 0.5 + 0.5 * n[:, 1]); return c * (1 - 0.22 * ss(0.75, 1.0, np.cos(t * 6 * 2 * np.pi)))[:, None] * (1 + 0.03 * felt(p, 0.006))[:, None]
P.add(sweep([(0, Y(147), z * k) for z in (96, 114, 132, 150, 165)], np.array([23, 21, 17, 12, 7]) * k, 10), nose, den=1.5)
# 입
th = np.linspace(-1.08, 1.08, 11); R = 34 * k
mp = np.array([(R * math.sin(t), Y(158) - R * math.cos(t) * 0.95, 0) for t in th]); 
def headz(x, y): u = 1 - (x / (114 * k)) ** 2 - ((y - Y(140)) / (97 * k)) ** 2; return 112 * k * math.sqrt(max(u, 0))
for q in mp: q[2] = headz(q[0], q[1]) + 1 * k
P.add(sweep(mp, 4.2 * k, 6), '#5a3020', den=1.4)
# 단추 2개(구멍 4개)
def bz(y): return 132 * k * math.sqrt(max(0, 1 - ((y - Y(325)) / (84 * k)) ** 2))
for yy in (303, 357):
    y = Y(yy); z = bz(y); nv = unit(A(0, (y - Y(325)) / (84 * k) ** 2, z / (132 * k) ** 2)); a = math.degrees(math.atan2(-nv[1], nv[2])); Rb = rot('x', a)
    m = lathe([(0, 6 * k), (12.5 * k, 6 * k), (15 * k, 9 * k), (18 * k, 8 * k), (19.5 * k, 3 * k), (19 * k, -6 * k)], 16, 60); m = xf(m, Rb @ rot('x', 90), (0, y, z))
    def but(p, n, c=A(0, y, z), Rb=Rb):
        q = (p - c) @ Rb; h = np.minimum.reduce([np.hypot(q[:, 0] - sx * 5.2 * k, q[:, 1] - sy * 5.2 * k) for sx in (-1, 1) for sy in (-1, 1)]); r = np.hypot(q[:, 0], q[:, 1])
        c = np.full(len(p), 0.20) + 0.10 * ss(13 * k, 16 * k, r) * (1 - ss(17 * k, 19 * k, r)) - 0.16 * (1 - ss(2.6 * k, 3.8 * k, h)); return np.stack([c, c, c * 1.03], -1)
    P.add(m, but, den=2.0)
# 나뭇가지 팔
def bark(p, n): return mix(rgb('#7d4f35'), rgb('#b07a56'), 0.5 + 0.22 * felt(p, 0.006) + 0.15 * felt(p, 0.016))
def arm(s):
    p = lambda x, y, z=0: (s * (x - cx) * k, Y(y), z * k)
    f = lambda q: smin(smin(cap(q, p(425, 312, 8), p(470, 276, 6), 12 * k, 12 * k), cap(q, p(464, 280, 6), p(497, 266, -16), 11.5 * k, 10.5 * k), 8 * k), cap(q, p(464, 280, 6), p(467, 247, 20), 11 * k, 10 * k), 8 * k)
    lo = A(min(s * 100, s * 215) * k, Y(330), -34 * k); hi = A(max(s * 100, s * 215) * k, Y(230), 36 * k); return sdf_mesh(f, lo, hi, 60, 190)
for s in (-1, 1): P.add(arm(s), bark, den=1.2)
# 목도리: 네 줄 뜨개 고리 + 늘어진 자락 + 술
RED, RD2 = rgb('#d8282e'), rgb('#8c1219')
def knit(u, v, nu):  # 꽈배기 코: u 길이 방향(코 수), v 줄(정수=한 줄)
    vv = v - np.floor(v); s = np.where(vv < 0.5, 1, -1); a = (u * nu + s * (vv - 0.5) * 1.1) % 1.0; e = np.minimum(a, 1 - a) * 2; g = np.minimum(np.abs(vv - 0.5), np.minimum(vv, 1 - vv)) * 4
    return ss(0.05, 0.6, e) * ss(0.0, 0.5, np.minimum(vv, 1 - vv) * 4) * 0.5 + 0.5 * ss(0.0, 0.8, np.minimum(vv, 1 - vv) * 4) * (0.8 + 0.2 * ss(0, 0.3, np.abs(vv - 0.5) * 4))
def ringc(p, n):
    t = np.arctan2(p[:, 0], p[:, 2]) / (2 * np.pi); v = (p[:, 1] - Y(269)) / ((269 - 209) * k) * 4 ; q = knit(t, v, 40); return mix(RD2, RED * 1.08, q) * (1 + 0.04 * felt(p, 0.005))[:, None]
prof = [(90 * k, Y(271)), (104 * k, Y(271)), (111 * k, Y(265)), (113 * k, Y(255)), (113 * k, Y(238)), (112 * k, Y(222)), (109 * k, Y(212)), (102 * k, Y(206)), (90 * k, Y(209))]
P.add(lathe(prof, 28, 100), ringc, den=1.25)
TH = 0.60  # 자락이 걸리는 방향(라디안, 앞=0): 몸을 감싸며 내려와요
def surfR(y): u = (Y(322) - y) / (92 * k); return np.maximum(116 * k, 137 * k * np.sqrt(np.clip(1 - u * u * 0.8, 0.05, 1))) + 6 * k
def cyl(p): r = np.hypot(p[..., 0], p[..., 2]); t = np.arctan2(p[..., 0], p[..., 2]); return (t - TH) * 135 * k, p[..., 1], r - surfR(p[..., 1])
def tailf(p):
    x, y, z = cyl(p); x = x - (y - Y(290)) * -0.10; q = np.stack([np.abs(x) - 26 * k, np.abs(y - Y(280)) - 66 * k, np.abs(z) - 1 * k], -1); return (np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - 8 * k) * 0.8
def tailc(p, n):
    x, y, z = cyl(p); x = x - (y - Y(290)) * -0.10; q = knit(y, (x / (68 * k) + 0.5) * 4, 1 / (13 * k)); return mix(RD2, RED * 1.08, q) * (1 + 0.04 * felt(p, 0.005))[:, None]
P.add(sdf_mesh(tailf, (0.0, Y(368), 0.05), (0.36, Y(198), 0.42), 84, 340), tailc, den=1.25)
for i in range(7):
    pts = []
    for yy in (350, 366, 383):
        y = Y(yy); t = TH + ((i - 3) * 10.6 * k + (y - Y(290)) * -0.10) / (135 * k); r = surfR(np.array(y)) - (yy - 350) * 0.05 * k; pts.append((r * math.sin(t), y, r * math.cos(t)))
    P.add(sweep(pts, 5.8 * k, 6), lambda p, n: mix(RD2, RED, 0.75 + 0.25 * np.sin((p[:, 1] + p[:, 0] * 0.8) / k * 0.9)), den=1.2)
P.mats['main'] = dict(gain=1.0, emissive=0.25); P.extras = dict(height=1.3)
P.build(512, sky=(0.78, 1.0), samples=64)
pr, tx = gather('out/snowman.glb')
ref = '../ref/05-Snowman.png'
compare(ref, [(q, *render(pr, tx, yaw=y, pitch=5)) for q, y in ((0, 0), (1, 90), (2, 180), (3, 30))], 'out/cmp_snowman.png')
