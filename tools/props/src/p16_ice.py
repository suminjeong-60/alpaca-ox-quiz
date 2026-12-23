from lib import *
from view import *
# 얼음 덩이: 한 칸(0.98), 눈 윗면이 y=0.5(발 딛는 높이). 여러 칸에 놓으니 가볍게
k = 0.98 / 484
RC = 0.15
def rr(x, z, h, r): qx, qz = np.abs(x) - (h - r), np.abs(z) - (h - r); return np.hypot(np.maximum(qx, 0), np.maximum(qz, 0)) + np.minimum(np.maximum(qx, qz), 0) - r  # 둥근 사각형
def snowf(p):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; a = np.arctan2(x, z); wob = np.abs(np.sin(a * 5.5 + 0.4)) * 0.6 + np.abs(np.sin(a * 9 + 1.3)) * 0.4
    d2 = rr(x, z, 0.497 + 0.006 * wob, RC); low = 0.335 - 0.065 * wob; bump = 0.004 * (noise(p * A(9, 0, 9) + 3) - 0.6) + 0.002 * (noise(p * A(19, 0, 19)) - 0.5); yc, hy = (0.5 + low) / 2, (0.5 - low) / 2; r = np.minimum(hy * 0.98, 0.09)
    q0, q1 = d2 + r, np.abs(y - yc) - (hy - r); return (np.hypot(np.maximum(q0, 0), np.maximum(q1, 0)) + np.minimum(np.maximum(q0, q1), 0) - r - np.where(y > 0.44, bump, 0)) * 0.8
def snowc(p, n): f = fur(p, n, unit(A(0.6, -0.4, 0.5)), 0.006, 0.02, curl=2.0); g = noise(p / 0.055) - 0.5; g2 = noise(p / 0.024 + 5) - 0.5; return rgb('#e9ecf8') * top(n, 0.20) * (1 + 0.012 * f + 0.055 * g + 0.04 * g2)[:, None]
def body():
    pts, nr = [], []; hh = 0.482
    for sx, sz, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
        for t in np.linspace(a0, a0 + 90, 4): o = A(math.cos(math.radians(t)), math.sin(math.radians(t))); pts.append((sx, sz)); nr.append(o)
    lv = [(0.0, 0.045), (0.014, 0.013), (0.045, 0.0), (0.36, 0.0)]; V, F = [], []; M = len(pts)
    for y, w in lv: V += [(q[0] * (hh - RC) + o[0] * (RC - w), y, q[1] * (hh - RC) + o[1] * (RC - w)) for q, o in zip(pts, nr)]
    for j in range(len(lv) - 1):
        for i in range(M): a, b = j * M + i, j * M + (i + 1) % M; F += [[a, b + M, b], [a, a + M, b + M]]
    V, N, F = clean(np.array(V), np.array(F), 80); c = V.mean(0); fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); return (V, N, F) if ((fn * (V[F].mean(1) - c)).sum(1) > 0).mean() > 0.5 else (V, -N, F[:, ::-1])
BUB = [(-0.21, 0.205, 0.024), (-0.13, 0.145, 0.014), (0.27, 0.125, 0.016)]
def icec(crack):
    def f(p, n):
        fz = np.abs(n[:, 2]) > np.abs(n[:, 0]); sg = np.where(fz, np.sign(p[:, 2]), -np.sign(p[:, 0])); u = np.where(fz, p[:, 0], p[:, 2]) * sg; v = p[:, 1]
        c = mix(rgb('#55aee0'), rgb('#7cc8ee'), 0.45 + 0.9 * (noise(np.stack([u * 5, v * 9, sg * 3 + fz * 7], -1)) - 0.5) + 0.25 * np.exp(-((v - 0.09) / 0.05) ** 2)); e = 0.485 - np.abs(u)
        c = mix(c, rgb('#a9e2fb'), 0.75 * np.exp(-((e - 0.055) / 0.013) ** 2) + 0.35 * np.exp(-((e - 0.12) / 0.02) ** 2)); c = mix(c, rgb('#b5e8fc'), 0.7 * np.exp(-((v - 0.035) / 0.014) ** 2)); c = c * (1 - 0.18 * ss(0.22, 0.32, v))[:, None]
        for x, y, r in BUB: d = np.hypot(u - x, v - y); c = mix(c, rgb('#d8f5ff'), 0.8 * np.exp(-((d - r) / 0.0045) ** 2) + 0.9 * np.exp(-((np.hypot(u - x + r * 0.35, v - y - r * 0.35)) / (r * 0.28)) ** 2))
        if crack:
            for pts, w in (([(-0.20, -0.01), (-0.11, 0.09), (-0.05, 0.13), (0.0, 0.20), (0.07, 0.235), (0.11, 0.33)], 0.0065), ([(-0.0, 0.20), (0.09, 0.19), (0.17, 0.205)], 0.0045), ([(-0.11, 0.09), (-0.15, 0.17), (-0.13, 0.22)], 0.0035), ([(0.07, 0.235), (0.02, 0.27), (0.01, 0.33)], 0.0035)):
                q = np.stack([u + 0.012 * (noise(np.stack([u * 40, v * 40, 0 * u], -1)) - 0.5), v, 0 * u], -1); d = poly(q, [(*a, 0) for a in pts], 0.0); c = mix(c, rgb('#3b90c4'), 0.5 * np.exp(-(d / (w * 2.2)) ** 2)); c = mix(c, rgb('#f2fcff'), 0.95 * (1 - ss(w * 0.5, w * 1.1, d)))
        return c
    return f
for nm, cr in (('ice', False), ('ice-cracked', True)):
    P = Prop(nm); P.warm = -0.5; P.add(body(), icec(cr), ao=0.35, den=1.1)
    m = sdf_mesh(snowf, (-0.53, 0.26, -0.53), (0.53, 0.53, 0.53), 110, 560); V, N, F = m; keep = ~((V[F][:, :, 1].max(1) < 0.40) & (N[F].mean(1)[:, 1] < -0.75) & (np.abs(V[F].mean(1)[:, [0, 2]]).max(1) < 0.44)); P.add((V, N, F[keep]), snowc, ao=0.4)
    P.mats['main'] = dict(emissive=0.25); P.build(512, sky=(0.8, 1), samples=32)
pi, ti = gather('out/ice.glb'); pc, tc = gather('out/ice-cracked.glb')
compare('../ref/16-Ice-Block.png', [(0, *render(pi, ti, 0, 0)), (1, *render(pi, ti, 0, 88)), (2, *render(pi, ti, 24, 20)), (3, *render(pc, tc, 24, 20))], 'out/cmp_ice.png')
