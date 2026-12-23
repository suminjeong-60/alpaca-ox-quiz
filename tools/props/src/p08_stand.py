from lib import *
from view import *
# 관중석 한 칸: 좌석 6×4. 폭 5.1(372px), 앞쪽 아래 가운데가 원점, 앉는 쪽 +z, 뒤로 갈수록 -z
k = 5.1 / 372; REF = '../ref/08-Grandstand.png'; P = Prop('grandstand'); P.warm = 0.3
Zp = lambda x: -(x - 491) * k; Yp = lambda y: (394 - y) * k; HW = 186 * k; CR = rgb('#eadbc0')
felt_ = lambda c, a=0.02: (lambda p, n: rgb(c) * (1 + a * felt(p, 0.02) + 0.05 * n[:, 1])[:, None])
def cream(p, n):  # 계단 줄과 뒤쪽 판자 줄
    c = CR * (1 + 0.015 * felt(p, 0.02) + 0.02 * n[:, 1])[:, None]; back = n[:, 2] < -0.7; L = np.array([Yp(v) for v in (342, 290, 238)]); d = np.abs(p[:, 1:2] - L).min(1) / k; return c * (1 - 0.20 * (1 - ss(0.4, 1.8, d)) * back)[:, None]
st = [(491, 394), (491, 347), (575, 347), (575, 294), (632, 294), (632, 239), (690, 239), (690, 185), (748, 185), (748, 148), (798, 148), (798, 394)]
P2 = np.array([(-Zp(a), Yp(b)) for a, b in st]); 
def body():
    o = P2[::-1]; m = extrude(o, 0, HW - 6 * k, 3 * k, 1, 40)  # 앞면이 +z → 옆면(+x)
    V, N, F = m; g = lambda v: np.stack([v[:, 2], v[:, 1], -v[:, 0]], -1); a = (g(V), g(N), F); b = (a[0] * A(-1, 1, 1), a[1] * A(-1, 1, 1), F[:, ::-1]); return np.vstack([a[0], b[0]]), np.vstack([a[1], b[1]]), np.vstack([a[2], b[2] + len(V)])
B = body(); fn = np.cross(B[0][B[2][:, 1]] - B[0][B[2][:, 0]], B[0][B[2][:, 2]] - B[0][B[2][:, 0]]); print('body ok', ((fn * B[1][B[2]].mean(1)).sum(1) > 0).mean())
P.add(B, cream, ao=0.55)
# 의자: 등받이(둥근 윗면)와 방석
def seat(cx, ytop, zf, col):
    w = 25.5 * k; o = [(-w, 0), (w, 0), (w, 26 * k)] + [(w - 17 * k * (1 - math.cos(t)), 34 * k + 16 * k * math.sin(t)) for t in (0.35, 0.9, 1.4)] + [(-w + 17 * k * (1 - math.cos(t)), 34 * k + 16 * k * math.sin(t)) for t in (1.4, 0.9, 0.35)] + [(-w, 26 * k)]
    m = extrude(np.array(o), -9 * k, 8 * k, 6 * k, 1, 75); bk = np.array([(a, b, -9 * k) for a, b in o]); n0 = len(m[0]); m = (np.vstack([m[0], bk]), np.vstack([m[1], np.tile(A(0, 0, -1), (len(bk), 1))]), np.vstack([m[2], [[n0, n0 + i + 1, n0 + i] for i in range(1, len(bk) - 1)]])); P.add(xf(m, rot('x', -5), (cx, ytop + 2 * k, zf - 38 * k)), col, ao=0.7, den=0.7)
    b = rbox((0, 0, 0), (26.5 * k, 9.5 * k, 23 * k), 7 * k, 1, 75); V, N, F = b; F = F[N[F].mean(1)[:, 1] > -0.85]; P.add((V + A(cx, ytop + 9 * k, zf - 23 * k), N, F), col, ao=0.7, den=0.7)
C6 = ['#c8272e', '#f2b90e', '#2f8f2c', '#2467c9', '#8b3fb4', '#dcd7d8']
for r, (yt, xf_) in enumerate(((347, 514), (294, 572), (239, 630), (185, 690))):
    for i in range(6): seat((-2.5 + i) * 54.5 * k, Yp(yt), Zp(xf_), felt_(C6[i], 0.03))
# 난간
wood_ = cream; X = HW - 9 * k
for s in (-1, 1):
    P.add(sweep([(s * X, Yp(347), Zp(500)), (s * X, Yp(280), Zp(500))], 9.5 * k, 8), cream, ao=0.5, den=0.6); P.add(sweep([(s * X, Yp(150), Zp(784)), (s * X, Yp(70), Zp(784))], 10.5 * k, 8), cream, ao=0.5, den=0.6)
    P.add(sweep([(s * X, Yp(280), Zp(502)), (s * X, Yp(78), Zp(780))], 6.5 * k, 6, False), cream, ao=0.4, den=0.6)
    for xx, yb in ((533, 347), (571, 347), (612, 294), (656, 239), (697, 185), (740, 185)): P.add(sweep([(s * X, Yp(yb), Zp(xx)), (s * X, Yp(280 - (xx - 502) * 202 / 278), Zp(xx))], 5 * k, 6, False), cream, ao=0.4, den=0.6)
P.add(sweep([(-X, Yp(84), Zp(784)), (X, Yp(84), Zp(784))], 6.5 * k, 6, False), cream, ao=0.4, den=0.6)
for i in range(7): x = (-3 + i) * 49 * k; P.add(sweep([(x, Yp(148), Zp(784)), (x, Yp(84), Zp(784))], 5.5 * k, 6, False), cream, ao=0.4, den=0.6)
P.mats['main'] = dict(emissive=0.25); P.build(512, sky=(0.7, 1), samples=24, q=82)
pr, tx = gather('out/grandstand.glb'); compare(REF, [(q, *render(pr, tx, y, p)) for q, y, p in ((0, 0, 12), (1, 90, 2), (2, 180, 2), (3, 30, 18))], 'out/cmp_grandstand.png')
