from lib import *
from view import *
# 축구공: 반지름 0.34. 굴러가니까 빛은 굽지 않고 바느질 골만 그려요
R = 0.34; g = (1 + 5 ** 0.5) / 2; P = Prop('soccer-ball'); P.warm = 0
I = [(0, s, t * g) for s in (-1, 1) for t in (-1, 1)]; I = unit(np.array(I + [(b, c, a) for a, b, c in I] + [(c, a, b) for a, b, c in I], float))
# 오각형 하나가 앞(+z), 꼭짓점이 위로
f = I[0]; up = I[np.argsort(-(I @ f))[1]]; y = unit(up - f * (up @ f)); M = np.stack([np.cross(y, f), y, f]); I = I @ M.T
H = np.array([unit(I[a] + I[b] + I[c]) for a in range(12) for b in range(a) for c in range(b) if min(I[a] @ I[b], I[b] @ I[c], I[a] @ I[c]) > 0.4])
C = np.vstack([I, H]); D = np.r_[np.full(12, 2.327438), np.full(20, 2.267284)]
def col(p, n):
    d = unit(p); s = d @ C.T / D; o = np.argsort(-s, 1); a = s[np.arange(len(p)), o[:, 0]]; b = s[np.arange(len(p)), o[:, 1]]; e = (a - b) * 2.3 * R / 1.0; pent = o[:, 0] < 12
    fd = unit(C[o[:, 0]] * 0.4 + A(0.3, -0.8, 0.2)); f = fur(p, d, fd, 0.0042, 0.013, curl=1.5); g2 = felt(p, 0.02)
    puff = 0.90 + 0.10 * ss(0, 0.05, e); seam = 1 - 0.30 * (1 - ss(0.0006, 0.0050, e)); st = 1 - 0.10 * (1 - ss(0.004, 0.010, e)) * (np.sin(np.arctan2(*np.moveaxis(d @ np.linalg.qr(np.random.RandomState(1).rand(3, 3))[0][:, :2], 1, 0)) * 240) > 0.2)
    c = np.where(pent[:, None], rgb('#182650') * (1 + 0.10 * f + 0.03 * g2)[:, None], rgb('#cdc9c7') * (1 + 0.026 * f + 0.008 * g2)[:, None]); return c * (puff * seam * st)[:, None]
P.add(ball((0, 0, 0), R, 4), col, ao=0); P.mats['main'] = dict(emissive=0.25)
P.build(512, sky=(0.8, 1), samples=2)
pr, tx = gather('out/soccer-ball.glb'); compare('../ref/15-Soccer-Ball.png', [(q, *render(pr, tx, y, p)) for q, y, p in ((0, 0, 0), (1, 90, 0), (2, 0, 0), (3, 30, 8))], 'out/cmp_soccer-ball.png')
