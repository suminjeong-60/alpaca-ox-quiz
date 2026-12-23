from lib import *
from view import *
# 오아시스: 모래판 반지름 1.02칸(원본 그대로 두께 0.25), 윗면이 y=0.25. 게임에서는 g.position.y=-0.2쯤 묻어요
R = 1.02; T = 0.25; P = Prop('oasis'); P.node('body'); P.node('water'); REF = '../ref/12-Oasis.png'
SA = rgb('#e2ba80')
def pr_(a):  # 연못 테두리(각도: +x에서 -z쪽으로)
    d = lambda c, w: np.exp(-(((a - c + np.pi) % (2 * np.pi) - np.pi) / w) ** 2); return 0.60 + 0.05 * np.cos(a - np.pi) - 0.13 * d(math.radians(48), 0.42) + 0.05 * d(math.radians(100), 0.35) + 0.03 * d(math.radians(330), 0.5)
PC = (-0.07, 0.12)
def pond(x, z): dx, dz = x - PC[0], z - PC[1]; return np.hypot(dx, dz) - pr_(np.arctan2(-dz, dx))
def base(p):
    r = np.hypot(p[..., 0], p[..., 2]); q0, q1 = r - (R - 0.07), np.abs(p[..., 1] - T / 2) - (T / 2 - 0.07); d = np.hypot(np.maximum(q0, 0), np.maximum(q1, 0)) + np.minimum(np.maximum(q0, q1), 0) - 0.07; return smax(d, -np.maximum(pond(p[..., 0], p[..., 2]) * 0.8, (T - 0.05) - p[..., 1]), 0.035)
def sand(p, n): return SA * (1 + 0.028 * felt(p, 0.010) + 0.04 * (noise(p / 0.2) - 0.5))[:, None] * top(n, 0.06)
V, N, F = sdf_mesh(base, (-1.08, -0.02, -1.08), (1.08, 0.30, 1.08), 130, 900); P.add((V, N, F[~(N[F].mean(1)[:, 1] < -0.9)]), sand, ao=0.8)
a = np.linspace(0, 2 * np.pi, 40, endpoint=False); rr = pr_(a) + 0.015; W = [(PC[0], T - 0.035, PC[1])] + [(PC[0] + r * s * math.cos(t), T - 0.035, PC[1] - r * s * math.sin(t)) for s in (0.5, 1.0) for t, r in zip(a, rr)]; W = np.array(W); F = [[0, 1 + i, 1 + (i + 1) % 40] for i in range(40)] + [q for i in range(40) for q in ([1 + i, 41 + i, 41 + (i + 1) % 40], [1 + i, 41 + (i + 1) % 40, 1 + (i + 1) % 40])]
def water(p, n):
    d = -pond(p[:, 0], p[:, 2]); c = mix(rgb('#3aa89e'), rgb('#278f89'), ss(0.0, 0.30, d)); arc = lambda cx, cz, r, w, a0, a1: np.exp(-((np.hypot(p[:, 0] - cx, p[:, 2] - cz) - r) / w) ** 2) * ss(0, 0.35, 1 - np.abs((np.arctan2(p[:, 2] - cz, p[:, 0] - cx) - (a0 + a1) / 2) / ((a1 - a0) / 2)))
    return mix(c, rgb('#d2f7ee'), np.clip(0.75 * arc(-0.05, 0.12, 0.42, 0.022, -2.75, -1.6) + 0.6 * arc(-0.05, 0.12, 0.42, 0.02, 1.7, 2.6) + 0.5 * arc(-0.05, 0.1, 0.40, 0.02, 0.35, 1.0), 0, 1))
P.add((W, np.tile(A(0, 1, 0), (len(W), 1)), np.array(F)), water, node='water', ao=0.15, grp='body')
def rock(x, z, r, c, h=0.72): P.add(ball((x, T + r * h * 0.55, z), (r, r * h, r * 0.9), 2), lambda p, n: rgb(c) * (1 + 0.025 * felt(p, 0.012) + 0.06 * n[:, 1])[:, None], ao=0.8)
rock(-0.73, -0.34, 0.165, '#97908a'); rock(-0.70, -0.13, 0.10, '#d3b99a'); rock(-0.56, 0.56, 0.095, '#d3b99a'); rock(0.55, 0.45, 0.165, '#97908a'); rock(0.36, 0.63, 0.115, '#d3b99a')
def palm(P, b, h, lean, s, rot0=0.0, nl=7):
    b = A(*b); tp = b + A(lean, h, 0.02); n = 6; pts, rad = [], []
    for i in range(n):
        for u, q in ((0.04, 0.93), (0.5, 1.06), (0.96, 0.95)): t = (i + u) / n; c = b + (tp - b) * t + A(-lean * 0.35 * math.sin(math.pi * t), 0, 0); pts.append(c); rad.append(s * (0.108 - 0.036 * t) * q)
    def trunk(p, m): t = np.clip((p[:, 1] - b[1]) / h, 0, 1) * n; e = np.abs(t - np.round(t)); return mix(rgb('#99623a'), rgb('#c08650'), 0.5 + 0.12 * felt(p, 0.012) + 0.2 * m[:, 1]) * (1 - 0.42 * np.exp(-(e / 0.09) ** 2) * (t > 0.3) * (t < n - 0.2))[:, None]
    P.add(sweep(pts, rad, 8, False), trunk, ao=0.7)
    for i in range(nl):
        a = 2 * math.pi * i / nl + rot0; D = A(math.sin(a), 0, math.cos(a)); L = s * 0.47; up = 0.62 if i % 2 == 0 else 0.22; us = (0, 0.14, 0.38, 0.62, 0.84, 1.0); c = [tp + D * L * u + A(0, L * (up * math.sin(u * 2.2) * 1.0 - 0.70 * u ** 2.0) + 0.03 * s, 0) for u in us]; w = np.array([0.040, 0.084, 0.120, 0.126, 0.104, 0.058]) * s
        S_ = np.cross(D, A(0, 1, 0)); m = sweep(c, w, 8, False, up=S_); V, N, F = m; C_ = np.array(c); j = np.argmin(np.linalg.norm(V[:, None] - C_[None], axis=2), 1); q = V - C_[j]; sd = (q @ S_)[:, None] * S_; V = C_[j] + sd + (q - sd) * 0.40; N = unit((N @ S_)[:, None] * S_ * 0.42 + (N - (N @ S_)[:, None] * S_))
        def leaf(p, n, D=D, S_=S_, tp=tp, L=L): v = p - tp; f = fur(p, n, unit(D + A(0, -0.4, 0)), 0.008, 0.035, curl=0.7); u = np.clip((v @ D) / L, 0, 1); return mix(rgb('#66941f'), rgb('#a0c241'), np.clip(0.48 + 0.30 * n[:, 1] + 0.09 * f - 0.1 * (1 - u), 0, 1)) * (1 - 0.13 * np.exp(-((v @ S_) / 0.010) ** 2) * (n[:, 1] > 0))[:, None]
        P.add((V, N, F), leaf, ao=0.55)
    for x, z, y in ((-0.055, 0.115, -0.045), (0.060, 0.11, -0.035), (0.0, -0.08, 0)): P.add(ball(tp + A(x, y - 0.01, z) * s, 0.070 * s, 2), lambda p, n: mix(rgb('#8a4a2a'), rgb('#b8704a'), 0.5 + 0.35 * n[:, 1] + 0.1 * felt(p, 0.01)), ao=0.5)
palm(P, (0.12, T - 0.02, -0.66), 0.80, -0.13, 1.0, 0.2); palm(P, (0.50, T - 0.02, -0.50), 0.53, 0.05, 0.74, 0.5)
def tuft(x, z, s):
    for a, l, t in ((-0.45, 0.8, 0), (-0.12, 1.05, 0.2), (0.2, 1.1, -0.1), (0.5, 0.85, 0.15)): b = A(x + a * 0.10 * s, T - 0.01, z + t * 0.1); d = unit(A(a, 1, t)); P.add(sweep([b, b + d * 0.11 * s * l, b + d * 0.21 * s * l], np.array([0.034, 0.046, 0.030]) * s, 6), lambda p, n: mix(rgb('#5a9a1c'), rgb('#98c93a'), np.clip((p[:, 1] - T) / 0.22, 0, 1)), ao=0.4)
tuft(0.25, -0.36, 1.0); tuft(0.62, -0.13, 0.95)
P.mats['main'] = dict(emissive=0.25); P.extras = dict(sink=0.2); P.build(512, sky=(0.68, 1), samples=32, q=84)
pr, tx = gather('out/oasis.glb'); v = [(q, *render(pr, tx, y, p)) for q, y, p in ((0, 0, 58), (1, 0, 38), (2, 0, 14))]; v.append((None, *render(pr, tx, 180, 25))); compare(REF, v, 'out/cmp_oasis.png')
