// ---------- 다른 동물 모델 ----------
const SML = new THREE.SphereGeometry(1, 9, 7), CYL6 = new THREE.CylinderGeometry(1, 1, 1, 6), TCYL = new THREE.CylinderGeometry(0.7, 1, 1, 10);
function chain(pts, rad, col) { return pts.map((p, i) => part(SML, M(p[0], p[1], p[2], rad[i], rad[i], rad[i]), col)); } // 공을 이어 꼬리 같은 곡선
function tube(pts, r0, r1, col) { // 끊김 없이 가늘어지는 꼬리
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2]))), seg = 24, rad = 10;
  const g = new THREE.TubeGeometry(curve, seg, 1, rad, false), pos = g.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3();
  for (let j = 0; j <= seg; j++) { curve.getPointAt(j / seg, c); const r = r0 + (r1 - r0) * (j / seg); for (let k = 0; k <= rad; k++) { const i = j * (rad + 1) + k; v.fromBufferAttribute(pos, i).sub(c).multiplyScalar(r).add(c); pos.setXYZ(i, v.x, v.y, v.z); } }
  g.computeVertexNormals();
  return [part(g, new THREE.Matrix4(), col), part(SML, M(pts[pts.length - 1][0], pts[pts.length - 1][1], pts[pts.length - 1][2], r1, r1, r1), col)];
}
function alpacaFace(cx, cy, cz, k, head, muz) { // 알파카와 같은 얼굴(볼살, 주둥이, 눈과 반짝이, 분홍 볼, 코와 입)
  const P2 = (x, y, z, sx, sy, sz, g = SPH, c = DK, rz = 0) => part(g, M(cx + x * k, cy + y * k, cz + z * k, sx * k, sy * k, sz * k, 0, 0, rz), c);
  return [
    P2(0.12, -0.05, 0.02, 0.1, 0.1, 0.1, SPH, head), P2(-0.12, -0.05, 0.02, 0.1, 0.1, 0.1, SPH, head),
    P2(0, -0.075, 0.15, 0.115, 0.085, 0.1, SPH, muz),
    P2(0, -0.045, 0.245, 0.026, 0.018, 0.014),
    P2(0.022, -0.102, 0.237, 0.022, 0.009, 0.01, SPH, DK, 0.5), P2(-0.022, -0.102, 0.237, 0.022, 0.009, 0.01, SPH, DK, -0.5),
    P2(0.092, 0.025, 0.155, 0.036, 0.044, 0.026), P2(-0.092, 0.025, 0.155, 0.036, 0.044, 0.026),
    P2(0.082, 0.04, 0.178, 0.012, 0.014, 0.008, SPH, WH), P2(-0.102, 0.04, 0.178, 0.012, 0.014, 0.008, SPH, WH),
    P2(0.145, -0.05, 0.125, 0.042, 0.026, 0.02, SPH, PK), P2(-0.145, -0.05, 0.125, 0.042, 0.026, 0.02, SPH, PK),
  ];
}
const EYE = new THREE.SphereGeometry(1, 22, 16), _up = new THREE.Vector3(0, 1, 0), _fw = new THREE.Vector3(0, 0, 1);
function onSurf(c, r, x, y, off = 0) { // 타원체(c 중심, r 반지름) 앞면에서 x, y 위치의 점과 바깥 방향
  const u = (x - c[0]) / r[0], v = (y - c[1]) / r[1], w = Math.sqrt(Math.max(0, 1 - u * u - v * v));
  const n = new THREE.Vector3(u / r[0], v / r[1], w / r[2]).normalize();
  return [new THREE.Vector3(x, y, c[2] + w * r[2]).addScaledVector(n, off), n];
}
function stick(p, n, list) { // 표면에 붙이는 납작한 조각들: [가로, 세로, 앞쪽, 크기x, 크기y, 크기z, 색]
  const q = new THREE.Quaternion().setFromUnitVectors(_fw, n);
  return list.map(([lx, ly, lz, sx, sy, sz, col]) => part(EYE, new THREE.Matrix4().compose(new THREE.Vector3(lx, ly, lz).applyQuaternion(q).add(p), q, new THREE.Vector3(sx, sy, sz)), col));
}
function along(a, b, sx, sy, col, geo = EYE) { // a에서 b까지 길게 늘인 타원체(납작한 꼬리 깃)
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), len = d.length();
  return part(geo, new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(_fw, d.normalize()), new THREE.Vector3(sx, sy, len / 2)), col);
}
function limb(a, b, r0, r1, col) { // 어깨(a)에서 손(b)까지 가늘어지는 팔
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), len = d.length();
  return part(new THREE.CylinderGeometry(r1, r0, len, 10), new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(_up, d.normalize()), new THREE.Vector3(1, 1, 1)), col);
}
function rig(o) { // 몸통·뒷다리·앞다리(하나)를 축 기준으로 정리
  o.arm = merge(o.arm).translate(0, -o.armP[1], -o.armP[2]); // 앞다리는 x=0 기준으로 만들고 양옆에 둬요
  o.legs = merge(o.legs).translate(0, -o.legP[0], -o.legP[1]);
  o.body = merge(o.body); return o;
}
const SPECIES_GEO = {};
// 고양이: 큰 머리, 세모 귀와 분홍 속귀, 수염, 줄무늬, 위로 말린 꼬리
{
  const F = '#f7c28c', FD = '#d9894a', MZ = '#fff6ea', NP = '#ff8fa3';
  SPECIES_GEO.cat = rig({
    body: [
      part(SPH, M(0, 0.42, -0.02, 0.27, 0.25, 0.34), F),
      part(SPH, M(0, 0.48, 0.2, 0.15, 0.17, 0.12), MZ), // 가슴 흰 털
      part(SPH, M(0.12, 0.55, -0.12, 0.08, 0.05, 0.1, 0, 0, 0.4), FD), part(SPH, M(-0.12, 0.55, -0.12, 0.08, 0.05, 0.1, 0, 0, -0.4), FD), // 등 줄무늬
      part(SPH, M(0, 0.66, -0.05, 0.1, 0.03, 0.12), FD),
      part(SPH, M(0, 0.84, 0.2, 0.28, 0.24, 0.24), F), // 머리
      part(SPH, M(0.07, 0.76, 0.4, 0.085, 0.07, 0.07), MZ), part(SPH, M(-0.07, 0.76, 0.4, 0.085, 0.07, 0.07), MZ), // 주둥이 볼
      part(SML, M(0, 0.79, 0.46, 0.03, 0.022, 0.018), NP), // 코
      part(SML, M(0.018, 0.735, 0.455, 0.018, 0.008, 0.01, 0, 0, 0.6), DK), part(SML, M(-0.018, 0.735, 0.455, 0.018, 0.008, 0.01, 0, 0, -0.6), DK), // 입
      ...[1, -1].flatMap(s => stick(...onSurf([0, 0.84, 0.2], [0.28, 0.24, 0.24], s * 0.1, 0.885, -0.003), [[0, 0, 0, 0.047, 0.057, 0.03, '#111111'], [-0.013, 0.02, 0.024, 0.015, 0.017, 0.009, '#ffffff']])), // 비숑과 같은 까만 눈과 하얀 반짝이
      part(SML, M(0.17, 0.8, 0.36, 0.04, 0.022, 0.015), '#ffb3c1'), part(SML, M(-0.17, 0.8, 0.36, 0.04, 0.022, 0.015), '#ffb3c1'),
      part(CONE, M(0.16, 1.07, 0.18, 0.1, 0.17, 0.06, -0.1, 0, -0.35), F), part(CONE, M(-0.16, 1.07, 0.18, 0.1, 0.17, 0.06, -0.1, 0, 0.35), F),
      part(CONE, M(0.155, 1.06, 0.21, 0.06, 0.12, 0.02, -0.1, 0, -0.35), '#ffb3c1'), part(CONE, M(-0.155, 1.06, 0.21, 0.06, 0.12, 0.02, -0.1, 0, 0.35), '#ffb3c1'),
      ...[[1, 0.02], [1, -0.06], [-1, 0.02], [-1, -0.06]].map(([s, dy]) => part(CYL6, M(s * 0.2, 0.77 + dy, 0.42, 0.004, 0.18, 0.004, 0, 0, s * (1.45 + dy * 3)), DK)), // 수염
      ...tube([[0, 0.42, -0.3], [0, 0.5, -0.44], [0, 0.66, -0.5], [0, 0.82, -0.46], [0, 0.93, -0.36]], 0.06, 0.045, F), // 하나로 이어진 꼬리
    ],
    legs: [part(TCYL, M(0.13, 0.15, -0.18, 0.065, 0.3, 0.065), F), part(TCYL, M(-0.13, 0.15, -0.18, 0.065, 0.3, 0.065), F),
      part(SPH, M(0.13, 0.03, -0.15, 0.075, 0.045, 0.09), MZ), part(SPH, M(-0.13, 0.03, -0.15, 0.075, 0.045, 0.09), MZ)],
    legP: [0.3, -0.18],
    arm: [part(TCYL, M(0, 0.17, 0.18, 0.06, 0.34, 0.06), F), part(SPH, M(0, 0.03, 0.21, 0.07, 0.045, 0.085), MZ)],
    armP: [0.13, 0.34, 0.18], tagY: 1.32, hat: [1.08, 0.2], head: [0.88, 0.4], mouth: 0.76,
  });
}
// 비숑: 동그란 솜사탕 머리, 까만 눈코, 늘어진 귀, 분홍 혀
{
  const F = '#fffaf2', FS = '#f1e7da', NP = '#1e1a24';
  const head = [[0, 0.86, 0.18, 0.27], [0.16, 0.95, 0.14, 0.15], [-0.16, 0.95, 0.14, 0.15], [0, 1.06, 0.16, 0.17], [0.12, 1.02, 0.06, 0.14], [-0.12, 1.02, 0.06, 0.14], [0.2, 0.83, 0.12, 0.13], [-0.2, 0.83, 0.12, 0.13]];
  SPECIES_GEO.bichon = rig({
    body: [
      part(SPH, M(0, 0.4, -0.04, 0.29, 0.27, 0.33), F),
      part(SPH, M(0.13, 0.5, 0.06, 0.16, 0.15, 0.16), FS), part(SPH, M(-0.13, 0.5, 0.06, 0.16, 0.15, 0.16), FS), part(SPH, M(0, 0.55, -0.18, 0.18, 0.15, 0.16), FS),
      ...head.map(([x, y, z, r]) => part(SPH, M(x, y, z, r, r * 0.95, r), F)),
      part(SPH, M(0, 0.79, 0.37, 0.12, 0.1, 0.1), F), // 주둥이
      part(SML, M(0, 0.82, 0.465, 0.04, 0.032, 0.026), NP), part(SML, M(0.012, 0.832, 0.488, 0.01, 0.008, 0.005), WH),
      part(SML, M(0, 0.735, 0.43, 0.035, 0.03, 0.02, 0.4), '#ff7b9c'), // 혀
      ...[1, -1].flatMap(s => stick(...onSurf([0, 0.86, 0.18], [0.27, 0.2565, 0.27], s * 0.1, 0.91, -0.003), [[0, 0, 0, 0.047, 0.057, 0.03, '#111111'], [-0.013, 0.02, 0.024, 0.015, 0.017, 0.009, '#ffffff']])), // 두더지와 같은 까만 눈과 하얀 반짝이
      part(SPH, M(0.27, 0.78, 0.14, 0.09, 0.17, 0.1, 0, 0, 0.2), FS), part(SPH, M(-0.27, 0.78, 0.14, 0.09, 0.17, 0.1, 0, 0, -0.2), FS), // 늘어진 귀
      part(SPH, M(0, 0.62, -0.38, 0.12, 0.12, 0.11), F), part(SPH, M(0, 0.74, -0.38, 0.09, 0.09, 0.09), F), // 방울 꼬리
    ],
    legs: [part(TCYL, M(0.13, 0.15, -0.17, 0.075, 0.3, 0.075), F), part(TCYL, M(-0.13, 0.15, -0.17, 0.075, 0.3, 0.075), F),
      part(SPH, M(0.13, 0.04, -0.15, 0.085, 0.05, 0.09), F), part(SPH, M(-0.13, 0.04, -0.15, 0.085, 0.05, 0.09), F)],
    legP: [0.3, -0.17],
    arm: [part(TCYL, M(0, 0.17, 0.15, 0.075, 0.34, 0.075), F), part(SPH, M(0, 0.04, 0.17, 0.085, 0.05, 0.09), F)],
    armP: [0.13, 0.34, 0.15], tagY: 1.4, hat: [1.18, 0.14], head: [0.92, 0.36], mouth: 0.78,
  });
}
// 뱁새: 동글동글 작은 몸, 짧은 부리, 긴 꼬리, 밝은 배
{
  const F = '#c98d66', FB = '#f3d2b3', FW = '#a8694a', BK = '#3a2a22';
  SPECIES_GEO.bird = rig({
    body: [
      part(SPH, M(0, 0.48, 0, 0.3, 0.3, 0.31), F),
      part(SPH, M(0, 0.44, 0.1, 0.24, 0.24, 0.22), FB), // 밝은 배
      part(SPH, M(0, 0.72, 0.08, 0.23, 0.21, 0.22), F), // 머리
      part(SPH, M(0, 0.8, 0.03, 0.18, 0.1, 0.18), FW), // 정수리
      part(CONE, M(0, 0.68, 0.32, 0.045, 0.09, 0.04, Math.PI / 2), '#6b5a52'), // 짧은 부리
      part(SPH, M(0.12, 0.74, 0.24, 0.042, 0.048, 0.03), BK), part(SPH, M(-0.12, 0.74, 0.24, 0.042, 0.048, 0.03), BK),
      part(SML, M(0.133, 0.755, 0.262, 0.013, 0.015, 0.008), WH), part(SML, M(-0.107, 0.755, 0.262, 0.013, 0.015, 0.008), WH),
      part(SML, M(0.17, 0.66, 0.2, 0.04, 0.022, 0.02), '#ffb3c1'), part(SML, M(-0.17, 0.66, 0.2, 0.04, 0.022, 0.02), '#ffb3c1'),
      along([0, 0.45, -0.16], [0, 0.56, -0.63], 0.078, 0.04, FW), // 등 아래에서 이어진 긴 꼬리
      along([0, 0.515, -0.47], [0, 0.57, -0.66], 0.07, 0.044, BK), // 꼬리 끝
    ],
    legs: [part(CYL6, M(0.09, 0.1, 0.02, 0.018, 0.22, 0.018), '#c58b72'), part(CYL6, M(-0.09, 0.1, 0.02, 0.018, 0.22, 0.018), '#c58b72'),
      part(SML, M(0.09, 0.01, 0.06, 0.04, 0.015, 0.07), '#c58b72'), part(SML, M(-0.09, 0.01, 0.06, 0.04, 0.015, 0.07), '#c58b72')],
    legP: [0.22, 0.02],
    arm: [part(SPH, M(0.05, 0.46, -0.03, 0.06, 0.19, 0.23, 0.15), FW), part(SPH, M(0.06, 0.34, -0.13, 0.045, 0.1, 0.13, 0.4), BK)], // 날개
    armP: [0.27, 0.6, -0.02], tagY: 1.12, hat: [0.88, 0.05], head: [0.76, 0.26], mouth: 0.68,
  });
}
// 도마뱀: 두더지와 같은 통통한 몸통, 큰 눈과 볼터치, 머리 뒤 볏, 가늘어지는 꼬리
{
  const F = '#8fd06a', FB = '#eaf7c6', SP = '#5ea83c', BK = '#1f2a18';
  const BC = [0, 0.4, -0.03], BR = [0.31, 0.32, 0.3]; // 두더지와 같은 통통한 몸통
  const hc = [0, 0.8, 0.17], sh = onSurf(BC, BR, 0.25, 0.55, -0.02)[0].toArray(); // 머리 중심, 어깨(몸통 표면)
  SPECIES_GEO.lizard = rig({
    body: [
      part(SPH, M(BC[0], BC[1], BC[2], BR[0], BR[1], BR[2]), F), // 두더지와 같은 둥근 몸통
      part(SPH, M(0, 0.36, 0.12, 0.22, 0.22, 0.17), FB), // 밝은 배(두더지와 같은 자리)
      ...[[0.12, 0.6], [-0.13, 0.47], [0.06, 0.32]].flatMap(([x, y]) => stick(...onSurf(BC, [BR[0], BR[1], -BR[2]], x, y, -0.004), [[0, 0, 0, 0.04, 0.04, 0.015, SP]])), // 등 점무늬
      part(SPH, M(hc[0], hc[1], hc[2], 0.21, 0.2, 0.2), F), // 동그란 머리(둥근 몸통 위에 살짝 앞으로)
      ...alpacaFace(hc[0], hc[1], hc[2], 1.05, F, FB),
      ...[[0.18, -0.09, 0.05], [0.12, -0.18, 0.045], [0.04, -0.23, 0.04]].map(([y, z, r]) => part(CONE, M(0, hc[1] + y, hc[2] + z, r, r * 1.6, r * 0.6, -0.5), SP)), // 머리 뒤 볏
      ...tube([[0, 0.34, -0.05], [0, 0.24, -0.26], [0.03, 0.15, -0.44], [0.1, 0.12, -0.6]], 0.085, 0.025, F), // 뒤로 뻗어 균형 잡는 꼬리
    ],
    legs: [part(TCYL, M(0.09, 0.15, 0, 0.07, 0.28, 0.07), F), part(TCYL, M(-0.09, 0.15, 0, 0.07, 0.28, 0.07), F),
      part(SPH, M(0.1, 0.03, 0.05, 0.08, 0.04, 0.11), SP), part(SPH, M(-0.1, 0.03, 0.05, 0.08, 0.04, 0.11), SP)],
    legP: [0.3, 0],
    // 어깨 공이 몸통 표면에 반쯤 묻혀 있어 팔이 몸통에서 바로 이어져요
    arm: [part(SPH, M(0, sh[1], sh[2], 0.062, 0.062, 0.062), F), limb([0.005, sh[1], sh[2]], [0.04, 0.39, 0.25], 0.054, 0.04, F), part(SPH, M(0.042, 0.375, 0.26, 0.052, 0.046, 0.052), SP)],
    armP: [sh[0], sh[1], sh[2]], tagY: 1.25, hat: [0.98, 0.18], head: [0.85, 0.38], mouth: 0.74,
  });
}
// 두더지: 통통한 몸, 큰 얼굴과 반짝 눈, 분홍 코와 볼, 가슴 앞에 모은 분홍 삽손
{
  const F = '#6b5650', FL = '#d9c3b5', PKN = '#ff9bb0', PDM = '#ff8eaa', PDS = '#ff9db5', BK = '#1a1418';
  SPECIES_GEO.mole = rig({
    body: [
      part(SPH, M(0, 0.4, -0.03, 0.31, 0.32, 0.3), F),
      part(SPH, M(0, 0.36, 0.12, 0.22, 0.22, 0.17), FL), // 밝은 배
      part(SPH, M(0, 0.74, 0.08, 0.22, 0.21, 0.2), F), // 동그란 머리
      ...alpacaFace(0, 0.74, 0.08, 1.1, F, FL),
      part(SML, M(0.17, 0.88, 0.04, 0.05, 0.035, 0.03), F), part(SML, M(-0.17, 0.88, 0.04, 0.05, 0.035, 0.03), F), // 작은 귀
      part(SML, M(0, 0.3, -0.33, 0.035, 0.035, 0.07, -0.4), PKN), // 짧은 꼬리
    ],
    legs: [part(SPH, M(0.13, 0.05, -0.08, 0.08, 0.05, 0.11), PKN), part(SPH, M(-0.13, 0.05, -0.08, 0.08, 0.05, 0.11), PKN)],
    legP: [0.12, -0.08],
    // 배 앞에 붙은 동그란 손, 손바닥에는 고양이 발바닥 같은 분홍 젤리
    arm: [part(EYE, M(0.03, 0.41, 0.235, 0.088, 0.085, 0.072), F),
      ...[[0.03, 0.39, 0.031, 0.025, PDM], [-0.002, 0.445, 0.015, 0.016, PDS], [0.03, 0.457, 0.015, 0.016, PDS], [0.062, 0.445, 0.015, 0.016, PDS]]
        .flatMap(([x, y, sx, sy, c]) => stick(...onSurf([0.03, 0.41, 0.235], [0.088, 0.085, 0.072], x, y, -0.002), [[0, 0, 0, sx, sy, 0.012, c]]))],
    armP: [0.12, 0.42, 0.06], tagY: 1.1, hat: [0.93, 0.08], head: [0.8, 0.26], mouth: 0.68,
  });
}
SPECIES_GEO.alpaca = { body: bodyGeo, legs: legGeo, arm: armGeo, legP: [0.29, -0.2], armP: [0.16, 0.42, 0.2], tagY: 1.72, hat: [1.26, 0.27], head: [1.08, 0.46], mouth: 1.0 };
const TOPS = { alpaca: 0.82, cat: 0.66, bichon: 0.66, bird: 0.76, lizard: 0.72, mole: 0.72 }; // 올라탈 때 등 높이
for (const k in TOPS) SPECIES_GEO[k].top = TOPS[k];
