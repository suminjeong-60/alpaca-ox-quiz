from lib import *
from view import *
# 코인: 반지름 0.2, 앞뒤 모두 네 잎 클로버. 색 없는 회색 그림 → 금·은·동은 색을 곱해요. coin=자세한 것, coin-lo=한꺼번에 쏟아지는 것
k = 0.2 / 274; T = 49
t = np.linspace(0, 2 * np.pi, 80, endpoint=False); HX = 98 * np.sin(t) ** 3; HY = ((13 * np.cos(t) - 5 * np.cos(2 * t) - 2 * np.cos(3 * t) - np.cos(4 * t)) + 17) * 178 / 29
heart_d = lambda x, y: poly_d(np.stack([HX, HY], -1), x, y)
S = np.linspace(-280, 280, 561); GX, GY = np.meshgrid(S, S)
D = np.full(GX.shape, -1e9)
for a in range(4): c, s = math.cos(a * math.pi / 2), math.sin(a * math.pi / 2); D = np.maximum(D, heart_d(GX * c + GY * s - 0, -GX * s + GY * c - 3))
Hm = np.where(D > 0, 30 * np.sqrt(1 - (1 - np.clip(D / 30, 0, 1)) ** 2) + 5 * np.clip(D / 60, 0, 1), 0)
st = np.stack([GX, GY, 0 * GX], -1); ds = poly(st, [(2, -125, 0), (3, -165, 0), (-8, -193, 0), (-24, -212, 0)], [9, 13, 16, 17]); Hm = np.maximum(Hm, np.where(ds < 0, 24 * np.sqrt(np.clip(1 - (1 - np.clip(-ds / 15, 0, 1)) ** 2, 0, 1)), 0))
from scipy import ndimage as nd
r = np.hypot(GX, GY); q = (r - 246) / 29; rim = np.where(np.abs(q) < 1, 26 * np.sqrt(np.clip(1 - q * q, 0, 1)), 0); Hg = nd.gaussian_filter(Hm, 1.5); Hm = np.maximum(Hm, rim)
from scipy import ndimage as nd
Hs = nd.gaussian_filter(Hm, 1.5); cav = nd.gaussian_filter(Hm, 9) - Hm; cav2 = nd.gaussian_filter(Hm, 4) - Hm; gy, gx = np.gradient(Hs)
def smp(M, x, y): return nd.map_coordinates(M, [y / 1 + 280, x + 280], order=1, mode='nearest')
def shade(p, n):
    f = n[:, 2]; sg = np.sign(p[:, 2]); x, y = p[:, 0] / k * sg, p[:, 1] / k; face = ss(0.35, 0.6, np.abs(p[:, 2]) / k / T + 0.0) * (r_ := (np.hypot(x, y) < 262))
    nx, ny = -smp(gx, x, y), -smp(gy, x, y); L = 1 / np.sqrt(1 + nx ** 2 + ny ** 2)
    a = 0.80 + 0.17 * ny * L - 0.05 * nx * L - np.clip(smp(cav, x, y), 0, 30) * 0.0125 - np.clip(smp(cav2, x, y), 0, 20) * 0.012 + np.clip(-smp(cav, x, y), 0, 20) * 0.004
    b = 0.84 + 0.10 * n[:, 1]; s = a * face + b * (1 - face); return np.repeat((s * (1 + 0.018 * felt(p, 0.0021)))[:, None], 3, 1)
def Hf(x, y): return smp(Hg, x, y)
def sd(p): # 자세한 모양
    q = p / k; r = np.hypot(q[..., 0], q[..., 1]); sg = np.where(q[..., 2] < 0, -1, 1); z = np.abs(q[..., 2]); h = T - 20 + Hf((q[..., 0] * sg).ravel(), q[..., 1].ravel()).reshape(z.shape)
    return np.maximum((z - h) * 0.6, r - 230) * k
for nm in ('coin', 'coin-lo'):
    P = Prop(nm)
    if nm == 'coin':
        P.add(sdf_mesh(sd, A(-236, -236, -92) * k, A(236, 236, 92) * k, 130, 1100, ne=2.2 * k), shade, ao=0); V, N, F = lathe([(208, -T + 30), (221, -T + 6), (234, -T - 4), (250, -T - 5), (264, -T + 4), (273, -T + 22), (274, 0), (273, T - 22), (264, T - 4), (250, T + 5), (234, T + 4), (221, T - 6), (208, T - 30)], 48, 80)
    else: V, N, F = lathe([(0, -T + 9), (190, -T + 12), (244, -T - 3), (274, -T + 24), (274, T - 24), (244, T + 3), (190, T - 12), (0, T - 9)], 28, 80)
    Rm = rot('x', 90); P.add(((V * k) @ Rm.T, N @ Rm.T, F), shade, ao=0)
    P.mats['main'] = dict(emissive=0.25); P.extras = dict(tints=dict(g='#efb32c', s='#c3c2c6', b='#d98048'))
    P.build(256, sky=(0.75, 1.0), samples=4, q=88, pad=2)
    pr, tx = gather(f'out/{nm}.glb'); ref = '../ref/17-Coins.png'
    compare(ref, [(q, *render(pr, tx, yaw=y, pitch=0, tint=rgb(c))) for q, y, c in ((0, 0, '#efb32c'), (1, 0, '#c3c2c6'), (2, 0, '#d98048'), (3, 90, '#efb32c'))], f'out/cmp_{nm}.png')
