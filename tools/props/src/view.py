# glb 파일을 다시 읽어 게임과 같은 빛(반구광 0.85 + 햇빛 0.32, 감마 없음)으로 그려요
import numpy as np, json, struct, io, math, sys
from PIL import Image
def load(path):
    b = open(path, 'rb').read(); jl = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + jl]); bo = 28 + jl; BV = J['bufferViews']
    def acc(i):
        a = J['accessors'][i]; v = BV[a['bufferView']]; T = {5120: np.int8, 5123: np.uint16, 5126: np.float32}[a['componentType']]; n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]; st = v.get('byteStride', 0) // T().nbytes or n
        d = np.frombuffer(b, T, a['count'] * st, bo + v.get('byteOffset', 0)).reshape(-1, st)[:, :n].astype(float); return d / {5120: 127, 5123: 65535}[a['componentType']] if a.get('normalized') else d
    v = BV[J['images'][0]['bufferView']]; tex = np.asarray(Image.open(io.BytesIO(b[bo + v['byteOffset']:bo + v['byteOffset'] + v['byteLength']])).convert('RGB'), float) / 255
    return J, acc, tex
def q2m(q): x, y, z, w = q; return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
def Rx(a): c, s = math.cos(a), math.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
def Ry(a): c, s = math.cos(a), math.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
def Rz(a): c, s = math.cos(a), math.sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
def gather(path, pose=None, hide=()):
    """pose={노드: 회전행렬} → 재료별 삼각형 목록"""
    J, acc, tex = load(path); out = []; pose = pose or {}
    def go(i, R, t):
        n = J['nodes'][i]
        if n['name'] in hide: return
        t2 = t + R @ np.array(n.get('translation', [0, 0, 0])); R2 = R @ q2m(n.get('rotation', [0, 0, 0, 1])); R2 = R2 @ pose.get(n['name'], np.eye(3))
        if 'mesh' in n:
            for p in J['meshes'][n['mesh']]['primitives']:
                a = p['attributes']; out.append((acc(a['POSITION']) @ R2.T + t2, acc(a['NORMAL']) @ R2.T, acc(a['TEXCOORD_0']), acc(p['indices']).astype(int).reshape(-1, 3), J['materials'][p['material']].get('extras', {})))
        for c in n.get('children', []): go(c, R2, t2)
    for i in J['scenes'][0]['nodes']: go(i, np.eye(3), np.zeros(3))
    return out, tex
def render(prims, tex, yaw=0, pitch=0, size=600, dist=None, fov=16, bg=(0.925, 0.905, 0.89), center=None, span=None, aa=2, shade=True, tint=(1, 1, 1)):
    """yaw: 카메라가 도는 각(0=앞, 90=모델의 +x쪽), pitch: 위에서 내려다보는 각"""
    S = size * aa; allV = np.concatenate([p[0] for p in prims]); c = (allV.min(0) + allV.max(0)) / 2 if center is None else np.asarray(center, float); sp = np.linalg.norm(allV - c, axis=1).max() * 2.05 if span is None else span
    R = Rx(math.radians(pitch)) @ Ry(math.radians(-yaw)); d = sp / 2 / math.tan(math.radians(fov / 2)); img = np.zeros((S, S, 3)) + bg; Z = np.full((S, S), 1e9); mask = np.zeros((S, S), bool)
    L = np.array([-20, 40, 25]) / np.linalg.norm([-20, 40, 25]); th = tex.shape[0]
    cam = R.T @ np.array([0, 0, d]) + c
    for V, N, U, F, ex in sorted(prims, key=lambda p: p[4].get('opacity', 1) < 1):
        q = (V - c) @ R.T; z = d - q[:, 2]; f = S / 2 / math.tan(math.radians(fov / 2)); X = S / 2 + q[:, 0] / z * f; Y = S / 2 - q[:, 1] / z * f; op = ex.get('opacity', 1); g = ex.get('gain', 1.0); em = ex.get('emissive', 0); sh = ex.get('spec', 0); pw = ex.get('shine', 30)
        tri = np.stack([X[F], Y[F]], -1); ar = (tri[:, 1, 0] - tri[:, 0, 0]) * (tri[:, 2, 1] - tri[:, 0, 1]) - (tri[:, 1, 1] - tri[:, 0, 1]) * (tri[:, 2, 0] - tri[:, 0, 0])
        order = np.argsort(-z[F].mean(1)) if op < 1 else range(len(F))
        for i in order:
            t = F[i]; a, b_, c_ = tri[i]; A2 = ar[i]
            if A2 >= -1e-9 and not ex.get('double'): continue
            if abs(A2) < 1e-9: continue
            x0, y0 = np.maximum(np.floor(tri[i].min(0)), 0).astype(int); x1, y1 = np.minimum(np.ceil(tri[i].max(0)) + 1, S).astype(int)
            if x1 <= x0 or y1 <= y0: continue
            xs, ys = np.meshgrid(np.arange(x0, x1) + 0.5, np.arange(y0, y1) + 0.5); w1 = ((xs - a[0]) * (c_[1] - a[1]) - (ys - a[1]) * (c_[0] - a[0])) / A2; w2 = ((b_[0] - a[0]) * (ys - a[1]) - (b_[1] - a[1]) * (xs - a[0])) / A2; w0 = 1 - w1 - w2
            k = (w0 >= -1e-6) & (w1 >= -1e-6) & (w2 >= -1e-6)
            if not k.any(): continue
            iz = w0 / z[t[0]] + w1 / z[t[1]] + w2 / z[t[2]]; zz = 1 / iz; k &= zz < Z[y0:y1, x0:x1]
            if not k.any(): continue
            B = np.stack([w0[k] / z[t[0]], w1[k] / z[t[1]], w2[k] / z[t[2]]], -1) * zz[k][:, None]; n = B @ N[t]; n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
            if A2 > 0: n = -n
            uv = B @ U[t] * th - 0.5; u0 = np.clip(np.floor(uv).astype(int), 0, th - 2); fr = np.clip(uv - u0, 0, 1); T = lambda dx, dy: tex[u0[:, 1] + dy, u0[:, 0] + dx]
            col = (T(0, 0) * (1 - fr[:, :1]) + T(1, 0) * fr[:, :1]) * (1 - fr[:, 1:]) + (T(0, 1) * (1 - fr[:, :1]) + T(1, 1) * fr[:, :1]) * fr[:, 1:]; col = col * tint
            if shade:
                h = 0.5 + 0.5 * n[:, 1:2]; li = 0.85 * (np.array([0.741, 0.714, 0.667]) * (1 - h) + h) + 0.32 * np.maximum(n @ L, 0)[:, None]; lit = col * g * (li + em)
                if sh: P = B @ V[t]; vd = cam - P; vd /= np.linalg.norm(vd, axis=1, keepdims=True); H = vd + L; H /= np.linalg.norm(H, axis=1, keepdims=True); lit = lit + sh * 0.32 * (pw * 0.5 + 1) * 0.3183 * 3.1416 * 0.25 * (np.maximum((n * H).sum(1), 0) ** pw)[:, None] * (n @ L > 0)[:, None]
            else: lit = col
            I = img[y0:y1, x0:x1]; I[k] = np.clip(lit, 0, 1) * op + I[k] * (1 - op); mask[y0:y1, x0:x1][k] = True
            Z[y0:y1, x0:x1][k] = zz[k]
    im = Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8)).resize((size, size), Image.LANCZOS); return im, mask
def refquad(path, q, box=None):
    im = Image.open(path).convert('RGB')
    if box: c = im.crop(box); n = max(c.size); o = Image.new('RGB', (n, n), im.getpixel((4, 4))); o.paste(c, ((n - c.width) // 2, (n - c.height) // 2)); return o
    W = im.width // 2; x, y = q % 2 * W, q // 2 * W; return im.crop((x, y, x + W, y + W))
def rmask(im):
    a = np.asarray(im, float); bg = np.median(np.concatenate([a[:6].reshape(-1, 3), a[-6:].reshape(-1, 3)]), 0); 
    from scipy import ndimage as nd
    m = nd.gaussian_filter(np.abs(a - bg).max(-1), 1.2) > 7; m = nd.binary_fill_holes(nd.binary_closing(m, iterations=3)); l, n = nd.label(m); c = np.bincount(l.ravel()); c[0] = 0; return np.isin(l, np.where(c > 0.01 * c.max())[0])
def compare(ref, views, out, w=560, bg=None, crop=True, boxes=None):
    """views=[(사분면 번호 또는 None, 그림, 마스크)] : 윗줄 원본, 아랫줄 모델. 크기와 자리를 원본에 맞춰 놓고 겹침(IoU)을 재요"""
    n = len(views); sheet = Image.new('RGB', (w * n, w * 2), (236, 231, 227)); ious = []
    for i, (q, im, mk) in enumerate(views):
        r = refquad(ref, q, boxes[q] if boxes else None) if q is not None and q >= 0 else (Image.open(ref).convert('RGB') if q == -1 else None)
        if r is None: sheet.paste(im.resize((w, w)), (i * w, w)); continue
        s = r.width; m = rmask(r); ys, xs = np.where(m); bx = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1); my, mx = np.where(mk); a = im.width / mk.shape[0]; mb = (mx.min() * a, my.min() * a, (mx.max() + 1) * a, (my.max() + 1) * a)
        k = (bx[2] - bx[0]) / (mb[2] - mb[0]) * 0.5 + (bx[3] - bx[1]) / (mb[3] - mb[1]) * 0.5; cx, cy = (bx[0] + bx[2]) / 2, (bx[1] + bx[3]) / 2; ox, oy = cx - (mb[0] + mb[2]) / 2 * k, cy - (mb[1] + mb[3]) / 2 * k
        can = Image.new('RGB', (s, s), (236, 231, 227)); big = im.resize((int(im.width * k),) * 2, Image.LANCZOS); can.paste(big, (int(ox), int(oy))); mm = Image.new('L', (s, s)); mm.paste(Image.fromarray(mk.astype(np.uint8) * 255).resize(big.size), (int(ox), int(oy))); mm = np.asarray(mm) > 127
        ious.append(round(float((m & mm).sum() / (m | mm).sum()), 3)); sheet.paste(r.resize((w, w), Image.LANCZOS), (i * w, 0)); sheet.paste(can.resize((w, w), Image.LANCZOS), (i * w, w))
    sheet.save(out); print(out, 'IoU', ious)
