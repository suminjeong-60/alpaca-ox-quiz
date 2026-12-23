// ---------- 알파카 모델 ----------
function M(x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) { return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)); }
function part(geo, m, c) { const g = geo.toNonIndexed(); g.applyMatrix4(m); const n = g.attributes.position.count, col = new Float32Array(n * 3), cc = new THREE.Color(c); for (let i = 0; i < n; i++) { col[i * 3] = cc.r; col[i * 3 + 1] = cc.g; col[i * 3 + 2] = cc.b; } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g; }
function merge(list) {
  const out = new THREE.BufferGeometry(); let n = 0; list.forEach(g => n += g.attributes.position.count);
  for (const name of ['position', 'normal', 'color']) { const arr = new Float32Array(n * 3); let o = 0; for (const g of list) { arr.set(g.attributes[name].array, o); o += g.attributes[name].array.length; } out.setAttribute(name, new THREE.BufferAttribute(arr, 3)); }
  return out;
}
const SPH = new THREE.SphereGeometry(1, 14, 10), CYL = new THREE.CylinderGeometry(1, 1, 1, 8), CONE = new THREE.ConeGeometry(1, 1, 8);
const WH = '#ffffff', DK = '#2a2330', SN = '#fff1dc', PK = '#ff9db5';
const CR = '#fff0dc', EAR = new THREE.SphereGeometry(1, 10, 8);
const bodyGeo = merge([
  // 몸통(예전 매끈한 모양)
  part(SPH, M(0, 0.5, 0, 0.36, 0.32, 0.42), WH),
  part(SPH, M(0.18, 0.62, 0.05, 0.2, 0.18, 0.22), WH), part(SPH, M(-0.18, 0.62, -0.05, 0.2, 0.18, 0.22), WH), part(SPH, M(0, 0.7, -0.15, 0.22, 0.17, 0.22), WH),
  part(CYL, M(0, 0.8, 0.24, 0.12, 0.42, 0.12, 0.25), WH),
  part(SPH, M(0, 0.56, -0.42, 0.09, 0.09, 0.09), WH),
  // 얼굴(새 얼굴): 둥근 머리와 볼살, 작은 앞머리 한 송이
  part(SPH, M(0, 1.05, 0.3, 0.2, 0.19, 0.19), WH),
  part(SPH, M(0.12, 1.0, 0.32, 0.1, 0.1, 0.1), WH), part(SPH, M(-0.12, 1.0, 0.32, 0.1, 0.1, 0.1), WH),
  part(SPH, M(0, 1.2, 0.28, 0.12, 0.08, 0.11), WH),
  // 주둥이, 코, 입
  part(SPH, M(0, 0.975, 0.45, 0.115, 0.085, 0.1), CR),
  part(SPH, M(0, 1.005, 0.545, 0.026, 0.018, 0.014), DK),
  part(SPH, M(0.022, 0.948, 0.537, 0.022, 0.009, 0.01, 0, 0, 0.5), DK), part(SPH, M(-0.022, 0.948, 0.537, 0.022, 0.009, 0.01, 0, 0, -0.5), DK),
  // 눈과 반짝이, 분홍 볼
  part(SPH, M(0.092, 1.075, 0.455, 0.036, 0.044, 0.026), DK), part(SPH, M(-0.092, 1.075, 0.455, 0.036, 0.044, 0.026), DK),
  part(SPH, M(0.082, 1.09, 0.478, 0.012, 0.014, 0.008), WH), part(SPH, M(-0.102, 1.09, 0.478, 0.012, 0.014, 0.008), WH),
  part(SPH, M(0.145, 1.0, 0.425, 0.042, 0.026, 0.02), PK), part(SPH, M(-0.145, 1.0, 0.425, 0.042, 0.026, 0.02), PK),
  // 바나나 모양 귀와 분홍 속귀
  part(EAR, M(0.135, 1.27, 0.24, 0.045, 0.1, 0.035, -0.15, 0, -0.35), WH), part(EAR, M(-0.135, 1.27, 0.24, 0.045, 0.1, 0.035, -0.15, 0, 0.35), WH),
  part(EAR, M(0.138, 1.27, 0.268, 0.025, 0.07, 0.012, -0.15, 0, -0.35), PK), part(EAR, M(-0.138, 1.27, 0.268, 0.025, 0.07, 0.012, -0.15, 0, 0.35), PK),
]);
// 앞다리 하나(어깨를 축으로 매달아 춤출 때 팔처럼 움직여요). 몸통 안까지 올라가 끊김 없이 이어져요
const armGeo = merge([
  part(CYL, M(0, 0.21, 0.2, 0.065, 0.42, 0.065), WH),
  part(SPH, M(0, 0.3, 0.2, 0.085, 0.085, 0.085), WH),
  part(SPH, M(0, 0.0, 0.22, 0.07, 0.035, 0.08), DK),
]).translate(0, -0.42, -0.2);
const legGeo = merge([ // 엉덩이를 축으로 매단 뒷다리, 몸통 안까지 올라가 이어져요
  part(CYL, M(0.16, -0.07, 0, 0.065, 0.42, 0.065), WH), part(CYL, M(-0.16, -0.07, 0, 0.065, 0.42, 0.065), WH),
  part(SPH, M(0.16, -0.01, 0, 0.085, 0.085, 0.085), WH), part(SPH, M(-0.16, -0.01, 0, 0.085, 0.085, 0.085), WH),
  part(SPH, M(0.16, -0.28, 0.02, 0.07, 0.035, 0.08), DK), part(SPH, M(-0.16, -0.28, 0.02, 0.07, 0.035, 0.08), DK),
]);
