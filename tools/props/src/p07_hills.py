from lib import *
from view import *
# 언덕 4가지: 폭 10(게임에서 크게 키워 써요), 바닥 y=0, 앞 +z
k = 10 / 394; REF = '../ref/07-Hills.png'
from scipy.interpolate import PchipInterpolator
DEF = [ # 왼끝x, 바닥y, 윤곽(x,y), 길(x,y,폭), 꽃(x,y,색), 풀(x,y,크기)
 (12, 314, [(12, 300), (30, 278), (70, 238), (115, 205), (160, 190), (212, 184), (262, 190), (310, 208), (350, 235), (388, 275), (405, 300)], [(212, 316, 23), (188, 285, 15), (182, 268, 14), (205, 252, 12.5), (243, 238, 11.5), (256, 224, 9.5), (235, 208, 7.5), (215, 200, 6), (228, 194, 5), (240, 188, 4)], [(154, 218, 'v'), (290, 216, 'y'), (130, 260, 'w'), (338, 262, 'v'), (91, 284, 'p'), (291, 282, 'w')], [(118, 206, 7), (106, 238, 9), (62, 260, 10), (260, 262, 12), (46, 293, 11), (157, 297, 12), (255, 295, 8), (330, 296, 11), (380, 291, 12), (306, 208, 7), (355, 240, 9)]),
 (430, 314, [(430, 300), (442, 270), (470, 228), (505, 193), (550, 180), (590, 190), (622, 210), (648, 218), (680, 207), (720, 198), (760, 210), (790, 238), (815, 275), (830, 300)], [(582, 316, 26), (578, 292, 20), (596, 276, 15), (640, 260, 12), (668, 246, 10), (664, 234, 8), (644, 227, 6), (660, 220, 4)], [(553, 216, 'y'), (568, 252, 'w'), (493, 266, 'p'), (727, 230, 'w'), (709, 282, 'v'), (782, 263, 'w')], [(502, 217, 10), (531, 250, 9), (457, 265, 8), (456, 293, 10), (529, 289, 13), (673, 297, 11), (757, 290, 13), (806, 297, 10)]),
 (8, 677, [(8, 662), (20, 635), (50, 590), (85, 556), (128, 545), (165, 552), (205, 578), (245, 602), (290, 617), (335, 626), (370, 640), (395, 658), (405, 668)], [(165, 679, 30), (172, 655, 19), (190, 636, 13), (180, 620, 12.5), (145, 603, 12), (118, 586, 10.5), (122, 572, 8), (145, 562, 6), (152, 555, 5), (142, 549, 4)], [(78, 600, 'y'), (124, 626, 'w'), (87, 649, 'p'), (224, 617, 'v'), (322, 643, 'y'), (281, 656, 'w')], [(187, 592, 9), (248, 600, 9), (50, 628, 7), (35, 658, 12), (242, 659, 13), (368, 657, 11), (283, 628, 6)]),
 (430, 677, [(430, 664), (442, 642), (470, 615), (500, 602), (530, 601), (565, 607), (600, 614), (640, 609), (680, 590), (720, 582), (760, 586), (795, 610), (820, 645), (832, 666)], [(632, 679, 24), (622, 658, 18), (604, 645, 13), (612, 632, 10), (640, 622, 8.5), (665, 613, 6.5), (674, 607, 5)], [(557, 626, 'y'), (487, 641, 'p'), (529, 650, 'w'), (755, 608, 'w'), (700, 638, 'v'), (783, 651, 'y')], [(453, 660, 10), (505, 664, 7), (582, 664, 11), (739, 657, 13), (820, 660, 9), (527, 624, 6)]),
]
COL = dict(v='#9b7ddb', y='#f4c22a', w='#ece6da', p='#ee7a92')
def make(i):
    x0, by, prof, path, fl, tuft = DEF[i]; P = Prop(f'hill-{i + 1}'); P.warm = 0.5; x1 = prof[-1][0]; cx = (x0 + x1) / 2; HH = PchipInterpolator([p[0] for p in prof], [by - p[1] for p in prof]); Dz = 0.36 * (x1 - x0)
    h = lambda x: np.maximum(HH(np.clip(x, x0, x1)), 1); dz = lambda x: Dz * np.sqrt(np.clip(1 - (np.abs(x - cx) / ((x1 - x0) / 2 + 2)) ** 2.4, 0.02, 1)); pw = 0.80
    xs = cx + (x1 - x0) / 2 * np.sin(np.linspace(-np.pi / 2, np.pi / 2, 30)) ; nphi = 11; V = []
    for x in xs:
        for t in np.linspace(0, math.pi, nphi): V.append(((x - cx) * k, h(x) * k * math.sin(t) ** pw, dz(x) * k * math.cos(t)))
    F = [];  m = nphi
    for a in range(len(xs) - 1):
        for j in range(m - 1): q = a * m + j; F += [[q, q + m, q + m + 1], [q, q + m + 1, q + 1]]
    for a, s in ((0, 1), (len(xs) - 1, -1)): F += [[a * m, a * m + j, a * m + j + 1][::s] for j in range(1, m - 1)]
    m_ = clean(np.array(V), np.array(F), 85); V, N, F = m_
    if (N[:, 1] > 0).mean() < 0.5: m_ = (V, -N, F[:, ::-1])
    zf = lambda x, y: dz(x) * np.sqrt(np.clip(1 - (y / h(x)) ** (2 / pw), 0, 1))
    pp = [(a, b, 0) for a, b, _ in path]; pr = [c / 1.0 for *_, c in path]
    # 길을 매끈하게
    tt = np.arange(len(path)); TT = np.linspace(0, len(path) - 1, 40); PX, PY, PR = (PchipInterpolator(tt, [q[j] for q in path])(TT) for j in range(3)); from scipy.interpolate import CubicSpline; PX, PY = CubicSpline(tt, [q[0] for q in path])(TT), CubicSpline(tt, [q[1] for q in path])(TT)
    def col(p, n):
        X, Yy = p[:, 0] / k + cx, by - p[:, 1] / k; f = fur(p, n, unit(A(0.1, 1, 0.1)), 0.03, 0.10, curl=1.2, seed=i); b = noise(p / 0.9 + i) - 0.5; c = mix(rgb('#74942b'), rgb('#a3bd50'), np.clip(0.42 + 0.16 * f + 0.4 * b + 0.25 * ss(0, 130, p[:, 1] / k) , 0, 1)); d = poly(np.stack([X, Yy, 0 * X], -1), list(zip(PX, PY, 0 * PX)), PR) + 1.2 * (noise(p / 0.10) - 0.5); fr = p[:, 2] > 0
        s = rgb('#d6a864') * (1 + 0.03 * felt(p, 0.03) + 0.05 * (noise(p / 0.5) - 0.5))[:, None]; s = s * (1 - 0.20 * (1 - ss(0, 5, -d)))[:, None]; return mix(c * (1 - 0.18 * np.exp(-np.maximum(d, 0) / 2.5) * fr)[:, None], s, (1 - ss(-0.7, 0.7, d)) * fr)
    P.add(m_, col, ao=0.5)
    def at(x, y): Yy = by - y; z = float(zf(x, Yy)); e = 1.0; n = unit(A(-(float(h(x + e)) - float(h(x - e))) / 2 * (Yy / float(h(x))) * 0.8, 0.55, 0.85)); return A((x - cx) * k, Yy * k, z * k), n
    from p06_flower import flower
    for x, y, c in fl: q, n = at(x, y); flower(P, q + n * 0.03, unit(n * A(0.7, 0.5, 1)), 0.19, COL[c])
    for x, y, s in tuft:
        q, n = at(x, min(y + s * 0.6, by - 1)); V_, N_, F_, o = [], [], [], 0
        for a, l in ((-52, 0.75), (-26, 0.95), (0, 1.1), (26, 0.95), (52, 0.75)):
            d = unit(A(math.sin(math.radians(a)), math.cos(math.radians(a)), 0.25)); m = sweep([q, q + d * s * l * 0.55 * k * 1.3, q + d * s * l * k * 1.6], np.array([0.10, 0.17, 0.05]) * s * k * 1.6, 4, False); V_.append(m[0]); N_.append(m[1]); F_.append(m[2] + o); o += len(m[0])
        P.add((np.vstack(V_), np.vstack(N_), np.vstack(F_)), lambda p, n, y0=q[1], H=s * k * 1.4: mix(rgb('#5f9f18'), rgb('#b4df4e'), np.clip((p[:, 1] - y0) / H, 0, 1)), ao=0.2, den=0.6)
    P.mats['main'] = dict(emissive=0.25); P.build(512, sky=(0.75, 1), samples=12, q=80)
import sys
for i in ([int(a) for a in sys.argv[1:]] or range(4)): make(i)
if len(sys.argv) < 2:
    v, b = [], []
    for q in range(4): pr, tx = gather(f'out/hill-{q + 1}.glb'); v.append((q, *render(pr, tx, 0, 0))); b.append((None, *render(pr, tx, 35, 25)))
    compare(REF, v, 'out/cmp_hills.png'); compare(REF, b, 'out/hills_back.png')
