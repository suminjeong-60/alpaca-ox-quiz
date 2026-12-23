from chest import *
k = 0.78 / 540
def lock(P, G, k, X, Y, HZ, bd):
    o = hearto(50) * k + A(X(314.5), Y(345)); z0, z1 = HZ + 2 * k, HZ + 32 * k
    def col(p, n): d = keyhole(p, X(316), Y(337), k); f = n[:, 2] > 0.5; c = G(p, n); return np.where((f & (d < 0))[:, None], rgb('#43250c'), c * np.where(f, 1 - 0.35 * (1 - ss(0, 6, d)), 1)[:, None])
    P.add(slab(o, z0, z1, 13 * k, 420), col, den=1.5, **bd)
def velvet(k): return lambda p, n: rgb('#b01229') * (1.0 + 0.05 * felt(p, 5 * k) + 0.1 * n[:, 1])[:, None]
make('chest', dict(k=k, cx=313, by=534, hx=251, hz=180, rim=(286, 334), seam=310, gold='#e6a634', goldhi='#f2c64e', w0='#96482a', w1='#c26c45', lines=[402, 470], inner=velvet, rw=34, floor=20, post=46, postgold=False, lh=200,
    st=[(0, 1, 1), (140, 1, 1), (185, 0.97, 1), (214, 0.90, 0.99), (234, 0.79, 0.97), (246, 0.64, 0.93)], garc=222, lidplanks=7, endlines=[0.18, 0.55, 0.8], ilid=(0.90, 0.86, 0.86), sw=37, so=12, sx=131, arch=21, hgx=118, hgw=33, hgh=26,
    cty=310, ct=[(28, 26, 50), (62, 0, 27), (6, 50, 27)], ctc=(234, 334), cby=534, cb=[(30, 32, 52), (66, 26, 26), (24, 66, 26)], cbc=(440, 536), cthk=16, ctris=260, lock=lock, oyaw=33), '../ref/03-Small-Chest.png', 512)
