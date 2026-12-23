from lib import *
from view import *
import sys
# 구름 4가지: 폭 약 9칸, 가운데가 원점
k = 9 / 376; REF = '../ref/09-Clouds.png'
C = [((211, 235), [(212, 197, 0, 93), (86, 266, 0, 63), (92, 285, 10, 60), (338, 268, 0, 62), (332, 286, 10, 58), (212, 285, 25, 64), (150, 285, 10, 60), (275, 285, 10, 60)]),
     ((630, 225), [(645, 147, -5, 80), (560, 206, -5, 66), (718, 222, -5, 58), (645, 278, 45, 80), (486, 300, -15, 42), (766, 300, -15, 48), (535, 312, 35, 53), (600, 325, 40, 46), (665, 328, 45, 45), (712, 318, 35, 45)]),
     ((210, 622), [(196, 613, 0, 74), (102, 618, -15, 42), (60, 658, 0, 44), (235, 668, 38, 62), (120, 662, 20, 45), (300, 622, -15, 40), (358, 650, 0, 46), (180, 672, 22, 38), (310, 660, 20, 36)]),
     ((629, 612), [(632, 547, -5, 62), (545, 575, -5, 54), (715, 577, -5, 50), (498, 636, 0, 51), (760, 638, 0, 50), (629, 625, 6, 92), (555, 678, 10, 48), (632, 688, 20, 48), (706, 677, 10, 47)])]
def mk(i):
    (cx, cy), bl = C[i]; B = [(A((x - cx) * k, (cy - y) * k, z * k), r * k) for x, y, z, r in bl]; B += [(c * A(1, 1, -0.9) - A(0, 0.05, 0), r * 0.96) for c, r in B if c[2] > 0.2]
    def f(p):
        d = None
        for c, r in B: e = sph(p, c, r) ; d = e if d is None else smin(d, e, 0.45)
        return d
    lo = np.min([c - r for c, r in B], 0) - 0.05; hi = np.max([c + r for c, r in B], 0) + 0.05
    def col(p, n):
        a = fur(p, n, unit(np.stack([p[:, 0] * 0.15, np.full(len(p), -0.5), p[:, 2] * 0.3], -1)), 0.055, 0.32, curl=1.1, seed=i); D = np.sort(np.stack([np.linalg.norm(p - c, axis=1) - r for c, r in B], 1), 1); gap = np.exp(-(D[:, 1] - D[:, 0]) / 0.22)
        h = (p[:, 1] - lo[1]) / (hi[1] - lo[1]); bl_ = np.clip(1.15 - h * 3.6 - 0.35 * n[:, 1], 0, 1); c = mix(rgb('#e3dcda'), rgb('#9fcfe8'), 0.80 * bl_); c = mix(c, rgb('#f6dfcf'), 0.45 * np.clip(-n[:, 0], 0, 1) * (1 - bl_)); return c * top(n, 0.14) * (1 + 0.016 * a - 0.07 * gap)[:, None]
    P = Prop(f'cloud-{i + 1}'); P.warm = 0; P.add(sdf_mesh(f, lo, hi, 80, 560), col, ao=0.3); P.mats['main'] = dict(emissive=0.28); P.build(256, sky=(0.8, 1), samples=16, q=84)
for i in range(4): mk(i)
v, b = [], []
for q in range(4): pr, tx = gather(f'out/cloud-{q + 1}.glb'); v.append((q, *render(pr, tx, 0, 0))); b.append((None, *render(pr, tx, 130, -15)))
compare(REF, v, 'out/cmp_clouds.png'); compare(REF, b, 'out/clouds_back.png')
