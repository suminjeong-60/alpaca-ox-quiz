from lib import *
from view import *
# 집게: 원본 벌린 폭 567px = 2.0칸. y=0이 몸통 아랫면(캐릭터 머리 위), 팔 3개가 관절에서 돌아요
k = 1.9 / 567; cx = 325; by = 325
X = lambda x: (x - cx) * k; Y = lambda y: (by - y) * k
P = Prop('claw'); P.warm = 0; GR = rgb('#b9b1b4'); PK = rgb('#ff69c9'); PD = rgb('#fa4f8f')
def paint(c, a=0.10, sp=0.16):
    c = rgb(c) if isinstance(c, str) else c
    def f(p, n): h = unit(A(0.0, 0.75, 0.55)); hr = np.maximum(n[:, 1] * 0.75 + np.hypot(n[:, 0], n[:, 2]) * 0.55, 0); return c * (1 - a + a * n[:, 1] + 0.012 * felt(p, 0.01))[:, None] + sp * (np.clip(hr, 0, 1) ** 10)[:, None]
    return f
# 몸통
P.add(lathe([(x * k, Y(y)) for x, y in ((0, 318), (90, 318), (97, 312), (99, 300), (99, 256))], 28, 50), paint(GR))
P.add(lathe([(x * k, Y(y)) for x, y in ((96, 262), (103, 259), (106, 253), (106, 200), (103, 194), (96, 192))], 28, 60), paint(PK, 0.05, 0.06), mat='neon')
P.add(lathe([(x * k, Y(y)) for x, y in ((90, 196), (102, 192), (104, 180), (104, 160), (99, 143), (88, 130), (70, 122), (40, 119), (0, 119))], 28, 60), paint(GR))
P.add(lathe([(x * k, Y(y)) for x, y in ((41, 124), (41, 101), (37, 95), (0, 95))], 18, 60), paint(GR))
P.add(lathe([(x * k, Y(y)) for x, y in ((0, 80), (10, 82), (14, 90), (14, 97))], 10, 80), paint(GR))
th = np.linspace(0, np.pi, 9); P.add(sweep([(-23 * k, Y(98), 0), (-23 * k, Y(80), 0)] + [(-23 * k * math.cos(t), Y(66) + 21 * k * math.sin(t), 0) for t in th] + [(23 * k, Y(80), 0), (23 * k, Y(98), 0)], 8.5 * k, 8, False), paint(GR))
# 리벳, 파란 불빛
for a in (60, 180, 300):
    R = rot('y', a); P.add(xf(ball((0, 0, 0), (16 * k, 10 * k, 15 * k), 2, rot('x', 25)), R, R @ A(0, Y(126), 76 * k)), paint(GR), den=1.2)
    P.add(xf(xf(lathe([(17 * k, -6 * k), (20 * k, 2 * k), (18 * k, 7 * k), (13 * k, 6 * k)], 16, 70), rot('x', 90)), R, R @ A(0, Y(227), 104 * k)), paint(GR))
    P.add(xf(ball((0, 0, 0), (15.5 * k, 17 * k, 15 * k), 2), R, R @ A(0, Y(227), 107 * k)), paint('#4fb4f2', 0.1, 0.5), mat='neon', den=1.3)
# 아래 중심축
P.add(lathe([(x * k, Y(y)) for x, y in ((0, 384), (34, 384), (40, 378), (40, 345), (36, 338), (26, 336), (26, 316))], 14, 55), paint(GR))
JR, JY = 116, 334  # 관절 자리(반지름, 높이 px)
def arc(pts, n=11):  # 부드러운 곡선(Catmull-Rom)
    pts = np.array(pts, float); q = np.vstack([2 * pts[0] - pts[1], pts, 2 * pts[-1] - pts[-2]]); out = []
    for t in np.linspace(0, len(pts) - 1 - 1e-6, n): i = int(t); f = t - i; a, b, c, d = q[i:i + 4]; out.append(0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3))
    return np.array(out)
for i, a in enumerate((0, 120, 240)):
    R = rot('y', a); L = lambda m: xf(m, R)
    n = f'arm{i}'; P.node(n, R @ A(0, Y(JY), JR * k), rot=R)
    # 고정된 팔 뿌리와 두 겹 고리판
    P.add(L(sweep([(0, Y(360), 24 * k), (0, Y(350), 80 * k), (0, Y(340), 112 * k)], np.array([15, 17, 20]) * k, 8)), paint(GR), node='body')
    P.add(L(stadium((86 * k, Y(294)), (JR * k, Y(JY)), 25 * k, 29 * k, 7 * k)), paint(GR), node='body')
    for s in (-1, 1):
        for yy, zz in ((294, 86), (JY, JR)): P.add(L(ball((s * 29 * k, Y(yy), zz * k), (7 * k, 13 * k, 13 * k), 1)), paint(GR), node='body', den=1.2)
    # 움직이는 팔: 벌린 자세(각도 0)로 만들어요
    c = arc([(JR - 4, 336), (152, 326), (200, 332), (240, 360), (266, 404)], 11)
    P.add(L(sweep([(0, Y(y), r * k) for r, y in c], np.linspace(25, 30, 11) * k, 10, True)), paint(GR), node=n)
    d = unit(A(0, -(478 - 404), 290 - 266)); ang = math.degrees(math.atan2(d[2], -d[1]))
    tp = lathe([(r * k, -h * k) for r, h in ((0, 84), (14, 82), (25, 72), (32, 52), (36, 14), (36, 5), (33, 0), (20, 0))], 14, 70); tp = xf(tp, rot('x', -ang), (0, Y(400), 264.5 * k)); P.add(L(tp), paint(PD, 0.05, 0.05), node=n)
P.mats['main'] = dict(emissive=0.28, spec=0.22, shine=24); P.mats['neon'] = dict(emissive=0.3, spec=0.2, shine=30)
P.extras = dict(arms=['arm0', 'arm1', 'arm2'], openAngle=0, closeAngle=1.18)
P.build(512, aopow=0.65, sky=(0.75, 1.0), samples=48)
ref = '../ref/02-Claw.png'; v = []
for q, y, p, c in ((0, 0, 9, 0), (1, 0, 3, 1.18), (2, 112, 9, 0), (3, 6, 24, 0)):
    pr, tx = gather('out/claw.glb', {f'arm{i}': Rx(c) for i in range(3)}); v.append((q, *render(pr, tx, yaw=y, pitch=p)))
compare(ref, v, 'out/cmp_claw.png')
