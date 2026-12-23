from chest import *
k = 8.9 / 697
def lock(P, G, k, X, Y, HZ, bd):
    from scipy.spatial import ConvexHull
    # 네 잎 클로버: 잎마다 둥근 혹 두 개
    cx, cy = X(378), Y(352); L = []
    for a in (45, 135, 225, 315):
        for d in (-1, 1): t = math.radians(a + d * 21); L.append((cx + 69 * k * math.cos(t), cy + 69 * k * math.sin(t)))
    def d2(p, g): 
        e = np.full(p.shape[:-1], 1e9)
        for i, (x, y) in enumerate(L): e = np.minimum(e, np.hypot(p[..., 0] - x, p[..., 1] - y) - (35 - g) * k)
        e = np.minimum(e, np.hypot(p[..., 0] - cx, p[..., 1] - cy) - 46 * k); q = np.abs(np.stack([p[..., 0] - cx, p[..., 1] - cy], -1)); u = np.abs(q[..., 0] - q[..., 1]) / math.sqrt(2); v = (q[..., 0] + q[..., 1]) / math.sqrt(2); return np.minimum(e, np.maximum(u - np.minimum(v * 0.75, 50 * k) + g * k, v - 82 * k))
    f = lambda p: smax(d2(p, 0), np.abs(p[..., 2] - HZ - 16 * k) - 16 * k, 14 * k)
    m = sdf_mesh(f, A(X(270), Y(460), HZ - 4 * k), A(X(486), Y(244), HZ + 36 * k), 110, 800)
    def col(p, n):
        d = keyhole(p, X(378), Y(337), k, 1.02); f = n[:, 2] > 0.5; e = -d2(p, 0) / k; c = G(p, n); g = 1 - 0.20 * np.exp(-((e - 13) / 1.9) ** 2) * f; a = np.arctan2(p[:, 1] - cy, p[:, 0] - cx); cr = np.abs(((a / (math.pi / 4)) + 0.5) % 1 - 0.5) * 0  
        s = np.minimum(np.abs(p[:, 0] - cx), np.abs(p[:, 1] - cy)) / k; g = g * (1 - 0.16 * np.exp(-(s / 3) ** 2) * f); return np.where((f & (d < 0))[:, None], rgb('#3a1f08'), c * (g * np.where(f, 1 - 0.4 * (1 - ss(0, 5, d)), 1))[:, None])
    P.add(m, col, den=1.5, **bd)
def glow(k): return lambda p, n: mix(rgb('#ffd83a'), rgb('#e88a10'), np.clip(0.25 + 0.55 * np.abs(p[:, 0]) / (330 * k) + 0.25 * np.abs(p[:, 2]) / (190 * k) - 0.2 * n[:, 1], 0, 1)) * (1 + 0.015 * felt(p, 5 * k))[:, None]
make('giant-chest', dict(k=k, cx=375, by=513, hx=338, hz=197, rim=(300, 347), seam=323, gold='#eca534', goldhi='#fccb58', w0='#6e1b18', w1='#9a3029', lines=[393, 444], inner=glow, imat='glow', iao=0.35, rw=34, floor=20, post=46, postgold=True, bot=477, lh=140,
    st=[(0, 1, 1), (120, 1, 1), (190, 0.98, 1), (245, 0.91, 0.99), (285, 0.79, 0.97), (310, 0.66, 0.95), (324, 0.50, 0.92)], garc=280, lidplanks=7, endlines=[0.32, 0.62], ilid=(0.955, 0.88, 0.86), sw=40, so=12, sx=158, arch=25, hgx=158, hgw=38, hgh=24,
    cty=323, ct=[(34, 28, 58), (76, 2, 26), (10, 56, 26)], ctc=(242, 347), cby=513, cb=[(34, 36, 60), (80, 26, 28), (24, 74, 24)], cbc=(420, 515), cthk=14, ctris=250, gems=dict(t=(309, 296, 20), b=(308, 473, 20)), gemc=dict(t=('#d41c3a', '#2268d8'), b=('#3a9a2c', '#8a2cb4')), lock=lock, oyaw=33, boxes=[(0, 0, 748, 627), (748, 0, 1254, 627), (0, 640, 640, 1254), (640, 627, 1254, 1254)]), '../ref/04-Giant-Chest.png', 1024)
