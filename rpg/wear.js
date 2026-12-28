// 알파카 모험: 보상으로 받는 착용 소품 붙이기 도우미(three.js r128). props.js 다음에 읽어요. 쓰는 법은 README.md
// beach/, sea/에 같은 파일이 들어 있어요. 한 번만 읽으면 돼요.
(function () {
  'use strict';
  const T = window.THREE;
  const pick = (file, node) => { const a = window.OXProps.geo(file, node); if (!a) return null; const g = new T.Group(); for (const { g: ge, m } of a) g.add(new T.Mesh(ge, m)); return g; };
  // 모자·왕관: 게임의 _hatC[id]에 그대로 넣을 수 있는 그룹(meta 포함). info=(await OXProps.load(file)).info
  function hat(file, node, info) { const g = pick(file, node); if (!g) return null; g.userData.meta = Object.assign({}, info && info[node]); return g; }
  // 안경: F는 게임의 glassesFit() 결과. glassesMesh2()와 같은 자리에 붙이면 돼요
  function glasses(file, F) {
    const g = new T.Group(), k = F.k, put = (n, x, y, z, ry) => { const m = pick(file, n); if (!m) return; m.scale.setScalar(k); m.position.set(x, y, z); m.rotation.y = ry || 0; g.add(m); }, yw = Math.min(0.35, F.yaw || 0);
    put('glassL', -k, F.y, F.z + 0.05 * k, -yw); put('glassR', k, F.y, F.z + 0.05 * k, yw); put('bridge', 0, F.y, Math.max(F.z, (F.bz || 0) - 0.10 * k) + 0.05 * k); put('arms', 0, F.y, F.z - 0.12 * k * (yw > 0.1 ? 1 : 0)); return g.children.length ? g : null;
  }
  // 목걸이: 목이 가장 가는 방향(기울기)을 찾아 그 둘레에 꽃을 둘러요. V=게임의 accVerts() 점들, tie=게임의 tieFit() 결과. ms.pose에 붙여요
  // opt: seq 옆으로 가며 쓰는 차례 [[조각, 폭, 크기], ...], front 앞 가운데, back 뒤 가운데, leaf 사이에 끼울 잎, size 크기, dy 높이 조절, th 기울기(라디안, 안 주면 알아서)
  function garland(file, V, tie, opt) {
    const n = V.length / 3, UV = a => (a.normalized ? { Uint16Array: 65535, Int16Array: 32767, Uint8Array: 255, Int8Array: 127 }[a.array.constructor.name] || 1 : 1), PI = Math.PI;
    let fz = -9; for (let i = 0; i < n; i++) if (Math.abs(V[i * 3]) < 0.06 && Math.abs(V[i * 3 + 1] - tie.y) < 0.03) fz = Math.max(fz, V[i * 3 + 2]); if (fz < -8) fz = tie.z;
    const sect = th => { // 앞 가운데를 지나고 뒤가 th만큼 올라간 평면으로 자른 테두리: 각도 24칸의 반지름
      const c = Math.cos(th), s = Math.sin(th), A = []; let d1 = 0; for (let i = 0; i < n; i++) { const y = V[i * 3 + 1] - tie.y, z = V[i * 3 + 2] - fz, h = y * c + z * s; if (Math.abs(h) < 0.03) { const d = y * s - z * c; if (d > -0.05) { A.push([V[i * 3], d]); if (Math.abs(V[i * 3]) < 0.06) d1 = Math.max(d1, d); } } }
      if (A.length < 30 || d1 < 0.1) return null; const cd = d1 / 2, r = new Array(24).fill(0); for (const [x, d] of A) { const a = Math.atan2(x, cd - d), k = Math.round(a / PI * 12 + 24) % 24; r[k] = Math.max(r[k], Math.hypot(x, d - cd)); }
      const q = r.filter(v => v > 0).sort((a, b) => a - b), md = q[q.length >> 1]; return { th, c, s, cd, r: r.map(v => Math.max(md * 0.75, Math.min(md * 1.18, v || md))), md, sz: md + 0.5 * cd };
    };
    let B = null; if (opt.th != null) B = sect(opt.th); else for (let a = 0.08; a <= 0.73; a += 0.08) { const q = sect(a); if (q) q.sz *= 1 + 0.45 * a; if (q && (!B || q.sz < B.sz * 0.985)) B = q; } if (!B) return null;
    const rA = a => { const k = ((a / PI * 12) % 24 + 24) % 24, i = Math.floor(k), f = k - i, g = j => (B.r[(j + 23) % 24] + 2 * B.r[j % 24] + B.r[(j + 1) % 24]) / 4; return Math.max(g(i) * (1 - f) + g(i + 1) * f, 0); };
    const rP = (a, up, w) => { let m = 0; for (let i = 0; i < n; i++) { const y = V[i * 3 + 1] - tie.y, z = V[i * 3 + 2] - fz, h = y * B.c + z * B.s - lift - up; if (Math.abs(h) > w) continue; const x = V[i * 3], d = B.cd - (y * B.s - z * B.c), q = Math.abs(((Math.atan2(x, d) - a) % (2 * PI) + 3 * PI) % (2 * PI) - PI); if (q < 0.16) m = Math.max(m, Math.hypot(x, d)); } return Math.cos(a) < -0.3 ? Math.min(rA(a), B.md * 1.05) : Math.min(Math.max(m, rA(a) * 0.9), B.md * 1.45); }; // 꽃이 몸이나 턱에 묻히지 않는 거리
    const f = Math.min(B.md * 1.9, 0.72 * tie.s, 0.6) * (opt.size || 1), lift = 0.085 * tie.s * 0.5 - opt.front[1] * f * 0.32 + (opt.dy || 0), half = PI * B.md, L = [[opt.front, 0, 0.05, 0.1]], wd = q => q[1] * f; let arc = wd(opt.front) / 2, seq = [], k = 0; // 앞에서 뒤로 채워 넣기
    while (k < 40) { const q = opt.seq[k % opt.seq.length]; if (arc + wd(q) > half - wd(opt.back) / 2 + wd(q) * 0.45) break; seq.push([q, arc + wd(q) / 2]); arc += wd(q); k++; } const sc = half / (arc + wd(opt.back) / 2);
    for (const sd of [-1, 1]) { seq.forEach(([q, a], i) => L.push([q, sd * a * sc / B.md, i % 2 ? 0.02 : 0, 0.5 * sd + i * 0.7])); if (opt.leaf) { const E = [0, ...seq.map(q => q[1] * sc), half]; for (let i = 0; i + 1 < E.length; i++) L.push([opt.leaf, sd * (E[i] + E[i + 1]) / 2 / B.md, -0.03, sd * (i % 2 ? -0.9 : -2.3), i % 2 ? 0.10 : -0.08]); } } L.push([opt.back, PI, 0, 0]);
    const P = [], N = [], U = [], I = [], M = new T.Matrix4(), v = new T.Vector3(), nm = new T.Matrix3(), ef = new T.Vector3(0, -B.s, B.c), en = new T.Vector3(0, B.c, B.s), O = new T.Vector3(0, tie.y, fz).addScaledVector(ef, -B.cd).addScaledVector(en, lift); let mat = null;
    for (const [q, a, out, spin, up] of L) for (const { g: ge, m } of window.OXProps.geo(file, q[0]) || []) {
      mat = m; const o = new T.Vector3(Math.sin(a), 0, 0).addScaledVector(ef, Math.cos(a)), z = o.clone().addScaledVector(en, 0.42).normalize(), x = new T.Vector3().crossVectors(en, z).normalize(), y = new T.Vector3().crossVectors(z, x); M.makeBasis(x, y, z).multiply(new T.Matrix4().makeRotationZ(spin)); M.scale(v.set(1, 1, 1).multiplyScalar(f * q[2])); M.setPosition(v.copy(O).addScaledVector(o, rP(a, (up || 0) * f, q[1] ? q[1] * f * 0.45 : 0.03) + (out + (q[1] && q[1] < 0.3 ? 0.03 : 0)) * f).addScaledVector(en, (up || 0) * f)); nm.getNormalMatrix(M);
      const p = ge.attributes.position, no = ge.attributes.normal, uv = ge.attributes.uv, uk = UV(uv), b = P.length / 3; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M); P.push(v.x, v.y, v.z); v.fromBufferAttribute(no, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); U.push(uv.getX(i) / uk, uv.getY(i) / uk); } for (let i = 0; i < ge.index.count; i++) I.push(b + ge.index.getX(i));
    }
    if (!mat) return null; const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); G.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); G.setIndex(I); const g = new T.Group(); g.add(new T.Mesh(G, mat)); g.userData.fit = { th: B.th, r: B.md, f, n: L.length }; return g;
  }
  // 해변 꽃목걸이: 그림과 같은 차례(앞 가운데 분홍 무궁화, 옆으로 흰 꽃, 노란 꽃, 흰 꽃, 분홍 꽃, 뒤에 흰 꽃) + 잎
  const hib = ['hib', 0.40, 1], hiby = ['hiby', 0.38, 1], plu = ['plu', 0.27, 1];
  const lei = (file, V, tie, opt) => garland(file, V, tie, Object.assign({ front: hib, seq: [plu, hiby, plu, hib], back: plu, leaf: ['leaf', 0, 0.9] }, opt));
  // 한 장짜리 물안경: 두 눈 사이의 반이 1인 파일을 눈 자리에 맞추고, 주둥이와 얼굴 옆에 닿지 않게 가로로 휘어요
  function goggles(file, F) {
    const g = new T.Group(), k = F.k, tn = Math.tan(Math.min(0.5, F.yaw || 0)), z1 = F.z / k + 0.06, z0 = Math.max(z1, (F.bz || 0) / k + 0.02), sm = x => x * x * (3 - 2 * x);
    const zb = x => { const a = Math.abs(x); return a < 1 ? z0 + (z1 - z0) * sm(Math.max(0, (a - 0.12) / 0.88)) : z1 - tn * (a - 1); };
    for (const n of ['goggle', 'strap']) for (const { g: ge, m } of window.OXProps.geo(file, n) || []) {
      const G = ge.clone(), p = ge.attributes.position, no = ge.attributes.normal, P = new Float32Array(p.count * 3), N = new Float32Array(p.count * 3), v = new T.Vector3();
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), sl = (zb(x + 0.02) - zb(x - 0.02)) / 0.04; P[i * 3] = x * k; P[i * 3 + 1] = F.y + p.getY(i) * k; P[i * 3 + 2] = (p.getZ(i) + zb(x)) * k; v.fromBufferAttribute(no, i); v.x -= sl * v.z; v.normalize(); N[i * 3] = v.x; N[i * 3 + 1] = v.y; N[i * 3 + 2] = v.z; }
      G.setAttribute('position', new T.BufferAttribute(P, 3)); G.setAttribute('normal', new T.BufferAttribute(N, 3)); G.computeBoundingSphere(); g.add(new T.Mesh(G, m));
    } return g.children.length ? g : null;
  }
  // 바다 진주 목걸이: 앞 가운데 조개 장식, 그 옆에 금구슬, 나머지는 진주
  const prl = ['pearl', 0.205, 1], bead = ['bead', 0.10, 1];
  const pearls = (file, V, tie, opt) => garland(file, V, tie, Object.assign({ front: ['pend', 0.07, 0.82], seq: [bead].concat(Array(20).fill(prl)), back: prl }, opt));
  window.OXWear = { pick, hat, glasses, goggles, garland, lei, pearls };
})();
