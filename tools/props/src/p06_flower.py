from lib import *
def flower(P, c, n, s, col):
    n = unit(n); X = unit(np.cross(A(0, 1, 0.01), n)); Yv = np.cross(n, X); R = np.stack([X, Yv, n], -1); V, N, F, o = [], [], [], 0
    for i in range(5): a = 2 * math.pi * i / 5 + math.pi / 2; m = ball((0, 0, 0), (0.55 * s, 0.55 * s, 0.30 * s), 1); m = xf(m, R, c + R @ A(0.62 * s * math.cos(a), 0.62 * s * math.sin(a), 0.05 * s)); V.append(m[0]); N.append(m[1]); F.append(m[2] + o); o += len(m[0])
    P.add((np.vstack(V), np.vstack(N), np.vstack(F)), rgb(col), ao=0.4, den=0.8); P.add(xf(ball((0, 0, 0), (0.36 * s, 0.36 * s, 0.26 * s), 1), R, c + n * 0.22 * s), rgb('#f3b51c'), ao=0.2, den=0.8)
