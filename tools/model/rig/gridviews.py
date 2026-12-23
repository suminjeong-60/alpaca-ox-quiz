# 게임 크기로 읽기 도우미. 원래 파일이 남아 있지 않아 2026-12-24에 다시 썼어요(쓰는 곳의 식과 게임 불러오기 식에 맞춤).
import io, json, struct, numpy as np
from PIL import Image
H = {'alpaca': 1.35, 'cat': 1.2, 'bichon': 1.2, 'bird': 1.15, 'lizard': 0.95, 'mole': 1.0}  # 게임 속 키(칸) = game.js MODEL_SPECS 의 h
def gload(path, mesh=0):
    b = open(path, 'rb').read(); jl = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + jl]); B = b[20 + jl + 8:]
    def vb(i): v = J['bufferViews'][i]; return B[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]
    def acc(i):
        a = J['accessors'][i]; n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]; t = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}[a['componentType']]
        return np.frombuffer(vb(a['bufferView']), t, a['count'] * n).reshape(-1, n)
    p = J['meshes'][mesh]['primitives'][0]; tex = np.array(Image.open(io.BytesIO(vb(J['images'][0]['bufferView']))).convert('RGB'))
    return acc(p['attributes']['POSITION']).astype(float), acc(p['attributes']['TEXCOORD_0']), acc(p['indices']).reshape(-1, 3).astype(np.int64), tex
def norm(P, h):  # 발바닥 y=0, 키 h, 가로 가운데가 원점
    lo, hi = P.min(0), P.max(0); return (P - [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]) * (h / (hi[1] - lo[1]))
