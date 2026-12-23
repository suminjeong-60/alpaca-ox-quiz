from lib import *
from view import *
# 블랙홀: 반지름 0.5칸 원판. 원본 그림의 색을 그대로 입히고 소용돌이 결·별은 볼록하게
im = tex_of('../ref/13-Black-Hole.png'); c0 = A(418.5, 421.0) * 1254 / 840; RP = 369 * 1254 / 840; R = 0.5
from scipy import ndimage as nd
lum = nd.gaussian_filter(im.mean(-1), 14); 
def img(x, z, a=im): u, v = c0[0] + x / R * RP * 0.975, c0[1] + z / R * RP * 0.975; return np.stack([nd.map_coordinates(a[..., i] if a.ndim == 3 else a, [v, u], order=1, mode='nearest') for i in range(3 if a.ndim == 3 else 1)], -1)
def hgt(x, z): r = np.hypot(x, z) / R; return 0.012 + 0.05 * ss(0.38, 0.8, r) * (0.55 + 0.75 * img(x, z, lum)[..., 0]) * (1 - 0.75 * ss(0.93, 1.0, r))
P = Prop('black-hole'); P.warm = 0; nr, nt = 14, 44; V = [(0, hgt(A(0.), A(0.))[0], 0)]
rr = np.r_[np.linspace(0.18, 0.95, nr - 1), 1.0] * R
for r in rr:
    t = 2 * np.pi * np.arange(nt) / nt; x, z = r * np.sin(t), r * np.cos(t); V += list(zip(x, hgt(x, z), z))
t = 2 * np.pi * np.arange(nt) / nt; V += list(zip(R * np.sin(t), 0 * t, R * np.cos(t))); V = np.array(V); F = [[0, 1 + i, 1 + (i + 1) % nt] for i in range(nt)]
for j in range(nr): F += [q for i in range(nt) for a, b in [(1 + j * nt + i, 1 + j * nt + (i + 1) % nt)] for q in ([a, a + nt, b + nt], [a, b + nt, b])]
def cc(p, n):
    c = img(p[:, 0], p[:, 2]); r = np.hypot(p[:, 0], p[:, 2]); t = np.arctan2(p[:, 0], p[:, 2])
    for cx, cy, q in ((617, 187, 52), (732, 452, 26), (194, 644, 42)):  # 그림 속 별은 지우고(양옆 색으로) 입체 별만 남겨요
        x, z = (cx * 1254 / 840 - c0[0]) / RP * R, (cy * 1254 / 840 - c0[1]) / RP * R; q = q * 1254 / 840 / RP * R * 1.5; d = np.hypot(p[:, 0] - x, p[:, 2] - z); dt = 1.15 * q / np.hypot(x, z); tt = t - math.atan2(x, z); tt = (tt + np.pi) % (2 * np.pi) - np.pi; w = np.clip(0.5 + 0.5 * tt / dt, 0, 1)[:, None]; t0 = math.atan2(x, z)
        side = lambda s: img(r * np.sin(t0 + s * dt), r * np.cos(t0 + s * dt)); c = mix(c, side(-1) * (1 - w) + side(1) * w, 1 - ss(q * 0.8, q, d))
    return np.clip(c * 1.02, 0, 1)
P.add(clean(V, np.array(F), 80), cc, ao=0)
def star(cx, cy, r, a0):
    x, z = (cx * 1254 / 840 - c0[0]) / RP * R, (cy * 1254 / 840 - c0[1]) / RP * R; r = r * 1254 / 840 / RP * R; o = []
    for i in range(10): q = r * (1.14 if i % 2 == 0 else 0.68); a = math.radians(a0 + i * 36); o.append((q * math.sin(a), q * math.cos(a)))
    o = np.array(o)[::-1]; m = slab(o, -0.008, 0.018, 0.016, 170, n=60, dome=0.16); V, N, F = m; h = float(hgt(A(x), A(z))[0]); P.add(xf(m, rot('x', -90), (x, h + 0.014, z)), lambda p, n: mix(rgb('#f6a92e'), rgb('#ffe58a'), np.clip(0.35 + 0.5 * n[:, 1] * 0.5 + 0.35 * (-n[:, 2]) - 0.35 * n[:, 0], 0, 1)), ao=0, den=1.6)
star(617, 187, 52, 10); star(732, 452, 26, 0); star(194, 644, 42, -4)
P.mats['main'] = dict(flat=1); P.build(512, samples=2)
pr, tx = gather('out/black-hole.glb'); v = [render(pr, tx, 0, p, shade=False) for p in (89, 35)]
compare('../ref/13-Black-Hole.png', [(-1, *v[0]), (None, *v[1])], 'out/cmp_black-hole.png')
