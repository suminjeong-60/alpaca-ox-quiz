from lib import *
from view import *
# 보물상자(작은 것·거대한 것) 공용. 뚜껑은 뒤쪽 위 모서리에서 -x 방향으로 돌아 열려요
def wood(c0, c1, planks, ax, k, seed=0):
    """판자: planks(p)->(판자 번호, 홈까지 거리 px), ax=결 방향"""
    def f(p, n):
        i, d = planks(p); D = np.zeros_like(p); D[:, ax] = 1; q = p + np.stack([i * 0.37, i * 1.31, i * 0.77], -1) * 40 * k
        wob = (noise(q / (70 * k)) - 0.5); q2 = q.copy(); q2[:, 1] += wob * 26 * k; q2[:, 2] += wob * 10 * k
        sc = np.ones(3) / (6.5 * k); sc[ax] = 1 / (120 * k); g = noise(q2 * sc) * 0.6 + noise(q2 * sc * 2.1 + 7) * 0.4; sc2 = np.ones(3) / (2.6 * k); sc2[ax] = 1 / (30 * k); h = noise(q2 * sc2)
        t = 0.5 + (g - 0.5) * 1.1 + (h - 0.5) * 0.5 + (((i * 7) % 5) / 5 - 0.4) * 0.25; c = mix(c0, c1, t); return c * (1 - 0.62 * (1 - ss(0.6, 3.4, d)))[:, None] * (1 + 0.07 * n[:, 1])[:, None]
    return f
def goldp(c, hi, k):
    def f(p, n): h = np.clip(n @ unit(A(-0.25, 0.85, 0.45)), 0, 1); h2 = np.clip(np.abs(n[:, 2]) * 0.55 + n[:, 1] * 0.8, 0, 1); return mix(c * (0.95 + 0.07 * n[:, 1])[:, None], hi, 0.75 * h ** 5 + 0.25 * h2 ** 4) * (1 + 0.015 * felt(p, 2.6 * k))[:, None]
    return f
def ring(hx, hz, rc, y0, y1, wout, win, bev, n=4, b0=None, b1=None):
    """둥근 사각 테: 바깥이 (hx,hz), 안쪽으로 win만큼"""
    b0 = bev if b0 is None else b0; b1 = bev if b1 is None else b1; pts, nr = [], []
    for sx, sz, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
        for t in np.linspace(a0, a0 + 90, n): a = math.radians(t); o = A(math.cos(a), math.sin(a)); pts.append((sx, sz)); nr.append(o)
    pr = [(wout - b0, y0), (wout, y0 + b0), (wout, y1 - b1), (wout - b1, y1), (-win + b1, y1), (-win, y1 - b1), (-win, y0 + b0), (-win + b0, y0)]; V, F = [], []; m, M = len(pr), len(pts)
    for p, o in zip(pts, nr):
        for w, y in pr: r_ = max(rc + w, rc * 0.45); V.append((p[0] * (hx + w - r_) + o[0] * r_, y, p[1] * (hz + w - r_) + o[1] * r_))
    for i in range(M):
        for j in range(m): a, b = i * m + j, i * m + (j + 1) % m; c, d = (a + m) % (M * m), (b + m) % (M * m); F += [[a, b, d], [a, d, c]]
    return clean(np.array(V), np.array(F), 50)
def make(name, c, ref, size):
    k = c['k']; X = lambda x: (x - c['cx']) * k; Y = lambda y: (c['by'] - y) * k; HX, HZ = c['hx'] * k, c['hz'] * k; P = Prop(name); P.warm = 1.5; yr = c['rim']; ys = c['seam']  # 테(위, 아래), 갈라지는 높이
    P.node('body'); P.node('lid', (0, Y(ys), -HZ)); G = goldp(rgb(c['gold']), rgb(c['goldhi']), k); W0, W1 = rgb(c['w0']), rgb(c['w1']); ld, bd = dict(node='lid'), dict(node='body')
    # 몸통: 바깥 상자, 안쪽(빨간 벨벳 / 금빛)
    hy = (Y(yr[1]) - 0) / 2 + 4 * k
    def pl(p):
        L = np.array([Y(y) for y in c['lines']] ); i = (p[:, 1:2] > L).sum(1); return i + 10 * (np.abs(p[:, 2]) > HZ * 0.97), np.abs(p[:, 1:2] - L).min(1) / k
    V, N, F = rbox((0, hy, 0), (HX - 3 * k, hy, HZ - 3 * k), 5 * k, 1); up = np.abs(N[F].mean(1)[:, 1]) > 0.9; wx_ = wood(W0, W1, pl, 0, k); wz_ = wood(W0, W1, pl, 2, k)
    wp = wood(W0 * 1.1, W1 * 1.14, lambda p: (np.sign(p[:, 0]) * 3 + np.sign(p[:, 2]) + 5, np.full(len(p), 99.)), 1, k)
    def walls(p, n):
        fz = np.abs(n[:, 2]) > 0.6; q = np.where(fz, HX - np.abs(p[:, 0]), HZ - np.abs(p[:, 2])) / k; w = np.where(fz[:, None], wx_(p, n), wz_(p, n)) * (1 - 0.35 * (1 - ss(0, 9, q - c['post'])))[:, None]
        return w if c['postgold'] else np.where((q < c['post'])[:, None], wp(p, n) * (1 - 0.5 * (1 - ss(0, 2.5, np.abs(q - c['post']))))[:, None], w)
    P.add((V, N, F[~(N[F].mean(1)[:, 1] > 0.9)]), walls, **bd)
    vel = c['inner']
    ihx, ihz = HX - (c['rw'] - 4) * k, HZ - (c['rw'] - 4) * k; fl = c['floor'] * k
    V, N, F = rbox((0, (Y(ys) + fl) / 2, 0), (ihx, (Y(ys) - fl) / 2, ihz), 14 * k, 2); keep = ~(N[F].mean(1)[:, 1] > 0.6); P.add((V, -N, F[keep][:, ::-1]), vel(k), mat=c.get('imat', 'main'), den=0.6, ao=c.get('iao', 0.4), **bd)
    # 기둥
    pw = c['post'] * k
    for sx in (-1, 1):
        for sz in (-1, 1):
            if c['postgold']:
                t = 9 * k; h = Y(yr[1]) / 2; P.add(rbox((sx * (HX - pw / 2), h, sz * (HZ - t / 2)), (pw / 2 + 1.5 * k, h - 2 * k, t / 2 + 3 * k), 1.5 * k, 1), G, ao=0.25, **bd); P.add(rbox((sx * (HX - t / 2), h, sz * (HZ - pw / 2)), (t / 2 + 3 * k, h - 2 * k, pw / 2 + 1.5 * k), 1.5 * k, 1), G, ao=0.25, **bd)
    # 테
    P.add(ring(HX, HZ, 16 * k, Y(yr[1]), Y(ys) - 0.3 * k, 6 * k, c['rw'] * k, 6 * k, b1=1.5 * k), G, **bd); P.add(ring(HX, HZ, 16 * k, Y(ys) + 0.3 * k, Y(yr[0]), 6 * k, c['rw'] * k, 6 * k, b0=1.5 * k), G, **ld)
    if c.get('bot'): P.add(ring(HX, HZ, 16 * k, 0, Y(c['bot']), 5 * k, 12 * k, 7 * k), G, **bd)
    # 뚜껑: 반원통에 양 끝을 둥글게
    y0, LH, LZ = Y(yr[0]), c['lh'] * k, HZ - 2 * k; st = c['st']; nt = 12
    def lidsurf(sx, so=0.0, x_=None): # x(px) → (높이 배율, 깊이 배율)
        return np.interp(np.abs(sx), [s[0] for s in st], [s[1] for s in st]), np.interp(np.abs(sx), [s[0] for s in st], [s[2] for s in st])
    def shell(scale, flip):
        xs = [-s[0] for s in st[::-1]] + [s[0] for s in st[1:]] if st[0][0] == 0 else [-s[0] for s in st[::-1]] + [s[0] for s in st]; V, F = [], []
        for x in xs:
            h, z = lidsurf(x)
            for t in np.linspace(0, math.pi, nt + 1): V.append((x * k * scale[0], y0 - 6 * k + (LH + 6 * k) * h * scale[1] * math.sin(t) ** 0.92, LZ * z * scale[2] * math.cos(t)))
        m = nt + 1; n = len(xs)
        for i in range(n - 1):
            for j in range(nt): a, b = i * m + j, i * m + j + 1; F += [[a, b, b + m], [a, b + m, a + m]]
        for i in (0, n - 1): F += [[i * m, i * m + j, i * m + j + 1] for j in range(1, nt)]
        F += [[i * m, i * m + m, i * m + nt] for i in range(n - 1)] + [[i * m + m, i * m + m + nt, i * m + nt] for i in range(n - 1)]  # 바닥(뒤에서 뺌)
        V, N, F = clean(np.array(V), np.array(F), 48); kp = ~((N[F].mean(1)[:, 1] < -0.95)); F = F[kp]; return (V, -N, F[:, ::-1]) if flip else (V, N, F)
    npl = c['lidplanks']
    def lpl(p):
        end = np.abs(p[:, 0]) > (st[-1][0] - 3) * k; hs, zs = lidsurf(p[:, 0] / k); t = np.arctan2((p[:, 1] - y0) / (LH * hs), p[:, 2] / (LZ * zs)) / math.pi * npl; i = np.floor(t); d = np.minimum(t - i, i + 1 - t) * math.pi / npl * (LH + LZ) / 2 / k; d = np.where((i < 0.5) & (t - i < 0.5) | (i > npl - 1.5) & (t - i > 0.5), 9, d)
        d = np.where(np.abs(p[:, 0]) / k > c['garc'] - 22, 9, d)
        L = np.array([y0 + v * LH for v in c['endlines']]); e = np.abs(p[:, 1:2] - L).min(1) / k; ie = (p[:, 1:2] > L).sum(1) + 20; return np.where(end, ie, i), np.where(end, e, d)
    lx, lz = wood(W0, W1, lpl, 0, k), wood(W0, W1, lpl, 2, k); P.add(shell((1, 1, 1), False), lambda p, n: np.where((np.abs(p[:, 0]) > (st[-1][0] - 3) * k)[:, None], lz(p, n), lx(p, n)), **ld)
    il = c['ilid']; P.add(shell(il, True), vel(k), mat=c.get('imat', 'main'), den=0.6, ao=c.get('iao', 0.4), **ld)
    # 띠 두 줄
    sw, so = c['sw'], c['so']
    for s in (-1, 1):
        V, F = [], []; pr = [(-sw, -4), (-sw, so - 5), (-sw + 5, so), (sw - 5, so), (sw, so - 5), (sw, -4)]; ts = np.linspace(0.0, math.pi, 15)
        for t in ts:
            for u, o in pr:
                o = min(o, so * (0.45 + 0.55 * min(1, math.sin(t) * 4)))
                x = s * c['sx'] + u; hs, zs = lidsurf(x); yy = (LH + 6 * k) * hs * math.sin(t) ** 0.92; zz = LZ * zs * math.cos(t); nn = unit(A(0, math.sin(t) / LH, math.cos(t) / LZ)); V.append((x * k, max(y0 - 6 * k + yy + nn[1] * o * k, y0 - 5 * k), zz + nn[2] * o * k))
        m = len(pr)
        for i in range(len(ts) - 1):
            for j in range(m - 1): a, b = i * m + j, i * m + j + 1; F += [[a, b, b + m], [a, b + m, a + m]]
        V, N, F = clean(np.array(V), np.array(F), 50)
        if ((N[F].mean(1) * (V[F].mean(1) - A(0, y0, 0)) * A(0, 1, 1)).sum(1) > 0).mean() < 0.5: N, F = -N, F[:, ::-1]
        P.add((V, N, F), G, **ld)
        # 옆면 금테: 둥근 끝을 따라 납작하게 감싸요
        xe = st[-1][0]; g0 = c['garc']; V, F = [], []; pr = [(g0 - 1, -4), (g0, 4), ((g0 + xe) / 2, 6), (xe, 3), (xe + 4, -4), (xe + 4, -c['arch']), (xe - 3, -c['arch'] - 4)]; ts = np.linspace(0, math.pi, 17); m = len(pr)
        for t in ts:
            for u, o in pr: hs, zs = lidsurf(min(u, xe)); nn = unit(A(0, math.sin(t) / LH, math.cos(t) / LZ)); V.append((s * u * k, max(y0 - 6 * k + (LH + 6 * k) * hs * math.sin(t) ** 0.92 + nn[1] * o * k, y0 - 5 * k), LZ * zs * math.cos(t) + nn[2] * o * k))
        for i in range(len(ts) - 1):
            for j in range(m - 1): a, b = i * m + j, i * m + j + 1; F += [[a, b, b + m], [a, b + m, a + m]]
        V, N, F = clean(np.array(V), np.array(F), 60); q = V[F].mean(1); fn = N[F].mean(1); out = (fn * (q - A(s * (xe - 30) * k, y0, 0))).sum(1); 
        if (out > 0).mean() < 0.5: N, F = -N, F[:, ::-1]
        P.add((V, N, F), G, **ld)
        # 경첩
        P.add(rbox((s * c['hgx'] * k, Y(ys), -HZ - 7 * k), (c['hgw'] * k, c['hgh'] * k, 9 * k), 6 * k, 2), G, **bd)
    # 모서리 장식
    def corner(cy, r, lobes, clip, t):
        ctr = A(HX, cy, HZ)
        def f(p):
            d = sph(p, ctr + A(-lobes[0][0], lobes[0][1], -lobes[0][0]) * k, lobes[0][2] * k)
            for a_, b_, r_ in lobes[1:]: d = np.minimum(d, np.minimum(sph(p, ctr + A(-a_, b_, 0) * k, r_ * k), sph(p, ctr + A(0, b_, -a_) * k, r_ * k)))
            d = smax(d, -box(p, (0, cy, 0), (HX - 26 * k, 9, HZ - 26 * k), 0), 4 * k)
            return smax(d, box(p, (0, Y(clip[0]) / 2 + Y(clip[1]) / 2, 0), (HX + t * k, (Y(clip[0]) - Y(clip[1])) / 2, HZ + t * k), 24 * k), 7 * k)
        q = max(l[0] + l[2] for l in lobes) + 6; lo = A(HX - q * k, Y(clip[1]) - 3 * k, HZ - q * k); hi = A(HX + (t + 4) * k, Y(clip[0]) + 3 * k, HZ + (t + 4) * k); return sdf_mesh(f, lo, hi, 84, c['ctris'])
    M = {}
    for nm, cy, lob, clip, nd in (('t', Y(c['cty']), c['ct'], c['ctc'], 'lid'), ('b', Y(c['cby']), c['cb'], c['cbc'], 'body')):
        m = corner(cy, 0, lob, clip, c['cthk'])
        for sx in (-1, 1):
            for sz in (-1, 1):
                P.add(xf(m, s=(sx, 1, sz)), G, node=nd, ao=0.5)
                if c.get('gems'):
                    gx, gy, gr = c['gems'][nm]
                    for face in (0, 1): # 앞뒤 면, 옆면
                        left = (sx < 0) == (sz > 0) if face == 0 else (sz > 0) == (sx > 0); col = c['gemc'][nm][0 if left else 1]; q = (sx * gx * k, Y(gy), sz * (HZ + (c['cthk'] - 1) * k)) if face == 0 else (sx * (HX + (c['cthk'] - 1) * k), Y(gy), sz * (HZ - (c['hx'] - gx) * k)); R = rot('y', (0 if sz > 0 else 180) if face == 0 else sx * 90)
                        P.add(xf(xf(lathe([((gr + 4) * k, -3 * k), ((gr + 3) * k, 2 * k), ((gr - 1) * k, 3 * k)], 14, 80), rot('x', 90)), R, q), rgb(c['gold']) * 0.62, node=nd)
                        gc = rgb(col); P.add(xf(ball((0, 0, 0), (gr * k, gr * k, 11 * k), 2), R, q), lambda p, n, gc=gc, q=np.array(q), R=R: (lambda u: mix(mix(gc * 0.62, gc * 1.15, 0.5 + 0.5 * u[:, 1] / (gr * k)), rgb('#ffffff'), 0.85 * (1 - ss(3.0, 6.5, np.hypot(u[:, 0] / k + 6, u[:, 1] / k - 8)))))((p - q) @ R), node=nd, den=1.4)
    # 자물쇠
    c['lock'](P, G, k, X, Y, HZ, bd)
    P.mats['main'] = dict(emissive=0.25)
    if 'imat' in c: P.mats[c['imat']] = dict(emissive=0.5)
    P.extras = dict(open=-1.2, lid='lid', size=[round(2 * HX, 3), round(y0 + LH, 3), round(2 * HZ, 3)]); P.build(size, sky=(0.8, 1.0), samples=32, pad=2)
    pc, tx = gather(f'out/{name}.glb'); po, _ = gather(f'out/{name}.glb', {'lid': Rx(-1.2)})
    compare(ref, [(0, *render(pc, tx, 0, 4)), (1, *render(pc, tx, 90, 4)), (2, *render(pc, tx, 180, 4)), (3, *render(po, tx, c['oyaw'], 24))], f'out/cmp_{name}.png', boxes=c.get('boxes'))
def keyhole(p, x0, y0, k, s=1.0):  # 열쇠 구멍(px 거리: 안쪽이 음수)
    x, y = (p[:, 0] - x0) / k / s, (p[:, 1] - y0) / k / s; a = np.hypot(x, y) - 17; w = 7.5 + np.clip((-y - 8) / 34, 0, 1) * 5; b = np.maximum(np.abs(x) - w, np.maximum(y, -y - 46)); return np.minimum(a, b)
def hearto(n=30, w=82, h=150):
    t = np.linspace(0, 2 * np.pi, n, endpoint=False); x = 16 * np.sin(t) ** 3; y = 13 * np.cos(t) - 5 * np.cos(2 * t) - 2 * np.cos(3 * t) - np.cos(4 * t); return np.stack([x * w / 16, (y - (12 - 17) / 2) * h / 29], -1)[::-1]
