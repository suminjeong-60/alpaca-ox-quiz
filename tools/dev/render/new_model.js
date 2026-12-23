// ---------- 알파카 모델 ----------
function M(x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) { return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)); }
function hash3(x, y, z) { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); }
// 부품 하나: 모양을 옮기고, 털 울퉁불퉁함·털빛 얼룩·아래쪽 그늘을 꼭짓점 색에 굽는다
function part(geo, m, c, o = {}) {
  const g = geo.clone();
  const p = g.attributes.position;
  if (o.fluff) for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + (hash3(Math.round(x * 50), Math.round(y * 50), Math.round(z * 50)) - 0.5) * o.fluff; p.setXYZ(i, x * k, y * k, z * k); }
  g.applyMatrix4(m);
  const n = p.count, col = new Float32Array(n * 3), cc = new THREE.Color(c), nr = g.attributes.normal;
  for (let i = 0; i < n; i++) {
    const ny = nr.getY(i), y = p.getY(i);
    let k = o.flat ? 1 : 0.8 + 0.2 * (ny * 0.5 + 0.5); // 아래를 향한 면은 살짝 어둡게
    if (!o.flat && y < 0.42) k *= 0.86 + 0.14 * Math.max(0, y / 0.42); // 배·다리 안쪽 그늘
    if (o.fluff) k *= 0.93 + 0.07 * hash3(Math.round(p.getX(i) * 40), Math.round(y * 40), Math.round(p.getZ(i) * 40)); // 털빛 얼룩
    col[i * 3] = cc.r * k; col[i * 3 + 1] = cc.g * k; col[i * 3 + 2] = cc.b * k;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
function merge(list) {
  const out = new THREE.BufferGeometry(); let n = 0, ni = 0; list.forEach(g => { n += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; });
  for (const name of ['position', 'normal', 'color']) { const arr = new Float32Array(n * 3); let o = 0; for (const g of list) { arr.set(g.attributes[name].array, o); o += g.attributes[name].array.length; } out.setAttribute(name, new THREE.BufferAttribute(arr, 3)); }
  const idx = new (n > 65535 ? Uint32Array : Uint16Array)(ni); let o = 0, base = 0;
  for (const g of list) { if (g.index) for (let i = 0; i < g.index.count; i++) idx[o++] = g.index.array[i] + base; else for (let i = 0; i < g.attributes.position.count; i++) idx[o++] = i + base; base += g.attributes.position.count; }
  out.setIndex(new THREE.BufferAttribute(idx, 1)); out.computeBoundingSphere();
  return out;
}
const SPH = new THREE.SphereGeometry(1, 18, 14), PUF = new THREE.SphereGeometry(1, 12, 9), SML = new THREE.SphereGeometry(1, 10, 8);
const LEG = new THREE.CylinderGeometry(1, 0.8, 1, 12, 1), NECK = new THREE.CylinderGeometry(0.75, 1, 1, 14, 3), EAR = new THREE.SphereGeometry(1, 10, 8);
const WH = '#ffffff', CR = '#fff0dc', DK = '#2a2330', HF = '#5a463c', PK = '#ff9db5', EYEW = '#ffffff';
const F = { fluff: 0.07 }, F2 = { fluff: 0.04 };
const fleece = [];
// 몸통 털 뭉치: 타원 몸통 위를 덮는 둥근 송이들
for (let ring = 0; ring < 3; ring++) for (let k = 0; k < [8, 7, 4][ring]; k++) {
  const a = (k / [8, 7, 4][ring]) * Math.PI * 2 + ring * 0.45, lat = [0.3, 0.85, 1.35][ring];
  const x = Math.sin(a) * Math.cos(lat - 0.4) * 0.3, z = Math.cos(a) * Math.cos(lat - 0.4) * 0.36 - 0.02, y = 0.5 + Math.sin(lat - 0.4) * 0.26;
  if (y < 0.36) continue;
  const r = [0.15, 0.15, 0.13][ring] + hash3(ring, k, 1) * 0.03;
  fleece.push(part(PUF, M(x, y, z, r, r * 0.9, r), WH, F));
}
const bodyGeo = merge([
  part(SPH, M(0, 0.5, -0.02, 0.34, 0.3, 0.42), WH, F2),
  ...fleece,
  part(PUF, M(0, 0.58, 0.3, 0.2, 0.2, 0.16), WH, F),             // 가슴 털
  part(PUF, M(0, 0.62, -0.44, 0.1, 0.1, 0.09), WH, F),           // 꼬리
  part(SML, M(0, 0.67, -0.5, 0.07, 0.07, 0.06), WH, F),
  // 목과 목털
  part(NECK, M(0, 0.82, 0.25, 0.13, 0.46, 0.13, 0.22), WH, F2),
  part(PUF, M(0, 0.72, 0.31, 0.13, 0.12, 0.11), WH, F), part(PUF, M(0, 0.86, 0.32, 0.11, 0.1, 0.09), WH, F),
  // 머리
  part(SPH, M(0, 1.05, 0.3, 0.2, 0.19, 0.19), WH, F2),
  part(PUF, M(0.12, 1.0, 0.32, 0.1, 0.1, 0.1), WH, F2), part(PUF, M(-0.12, 1.0, 0.32, 0.1, 0.1, 0.1), WH, F2), // 볼살
  // 머리 위 복슬 앞머리
  part(PUF, M(0, 1.21, 0.27, 0.12, 0.09, 0.11), WH, F), part(PUF, M(0.08, 1.18, 0.34, 0.08, 0.07, 0.07), WH, F),
  part(PUF, M(-0.08, 1.18, 0.34, 0.08, 0.07, 0.07), WH, F), part(PUF, M(0, 1.17, 0.39, 0.07, 0.06, 0.06), WH, F),
  part(PUF, M(0, 1.2, 0.17, 0.09, 0.08, 0.08), WH, F),
  // 주둥이, 코, 입
  part(SPH, M(0, 0.975, 0.45, 0.115, 0.085, 0.1), CR),
  part(SML, M(0, 1.005, 0.545, 0.026, 0.018, 0.014), DK, { flat: 1 }),
  part(SML, M(0.022, 0.948, 0.537, 0.022, 0.009, 0.01, 0, 0, 0.5), DK, { flat: 1 }), part(SML, M(-0.022, 0.948, 0.537, 0.022, 0.009, 0.01, 0, 0, -0.5), DK, { flat: 1 }),
  // 눈과 반짝이
  part(SML, M(0.092, 1.075, 0.455, 0.036, 0.044, 0.026), DK, { flat: 1 }), part(SML, M(-0.092, 1.075, 0.455, 0.036, 0.044, 0.026), DK, { flat: 1 }),
  part(SML, M(0.082, 1.09, 0.478, 0.012, 0.014, 0.008), EYEW, { flat: 1 }), part(SML, M(-0.102, 1.09, 0.478, 0.012, 0.014, 0.008), EYEW, { flat: 1 }),
  part(SML, M(0.145, 1.0, 0.425, 0.042, 0.026, 0.02), PK, { flat: 1 }), part(SML, M(-0.145, 1.0, 0.425, 0.042, 0.026, 0.02), PK, { flat: 1 }),
  // 바나나 모양 귀
  part(EAR, M(0.135, 1.27, 0.24, 0.045, 0.1, 0.035, -0.15, 0, -0.35), WH), part(EAR, M(-0.135, 1.27, 0.24, 0.045, 0.1, 0.035, -0.15, 0, 0.35), WH),
  part(EAR, M(0.138, 1.27, 0.268, 0.025, 0.07, 0.012, -0.15, 0, -0.35), PK, { flat: 1 }), part(EAR, M(-0.138, 1.27, 0.268, 0.025, 0.07, 0.012, -0.15, 0, 0.35), PK, { flat: 1 }),
]);
// 앞다리 하나(어깨를 축으로 매달아 춤출 때 팔처럼 움직여요). 몸통 안쪽까지 올라가고 어깨 털로 이음
const armGeo = merge([
  part(LEG, M(0, 0.24, 0.2, 0.072, 0.42, 0.072), WH),
  part(PUF, M(0, 0.34, 0.2, 0.105, 0.11, 0.105), WH, F),
  part(SML, M(0, 0.035, 0.215, 0.078, 0.045, 0.088), HF),
]).translate(0, -0.42, -0.2);
const legGeo = merge([ // 엉덩이를 축으로 매단 뒷다리
  part(LEG, M(0.15, 0.23, -0.2, 0.072, 0.4, 0.072), WH), part(LEG, M(-0.15, 0.23, -0.2, 0.072, 0.4, 0.072), WH),
  part(PUF, M(0.15, 0.33, -0.21, 0.11, 0.12, 0.11), WH, F), part(PUF, M(-0.15, 0.33, -0.21, 0.11, 0.12, 0.11), WH, F),
  part(SML, M(0.15, 0.035, -0.185, 0.078, 0.045, 0.088), HF), part(SML, M(-0.15, 0.035, -0.185, 0.078, 0.045, 0.088), HF),
]).translate(0, -0.29, 0.2);
