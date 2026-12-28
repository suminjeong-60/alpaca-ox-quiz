// 알파카 모험: 사이버펑크·정글·사막·수정 동굴·모험 클리어 보상 소품 씌우기 도우미(three.js r128). props.js 다음에 읽어요. 전역 이름 OXGear
// 게임의 자리 계산(hatFit·glassesFit·tieFit·accVerts) 결과를 그대로 받아요. 쓰는 법은 cyber·jungle·desert의 README-2.md
(function () {
  'use strict';
  const T = window.THREE;
  const pick = (file, node) => { const a = window.OXProps.geo(file, node); if (!a) return null; const g = new T.Group(); for (const { g: ge, m } of a) g.add(new T.Mesh(ge, m)); return g; };
  // 모자: 게임의 _hatC[id]에 넣을 그룹(meta 포함). info=(await OXProps.load(file)).info. part에 다른 조각(파라오 두건의 nemes_collar)도 더할 수 있어요
  function hat(file, node, info, part) { const g = pick(file, node); if (!g) return null; if (part) { const p = pick(file, part); if (p) g.add(p); } g.userData.meta = Object.assign({}, info && info.gear && info.gear[node], META[node]); return g; }
  const META = {}, FACE = {}, NECK = {};
  // 얼굴: F=glassesFit(ms, sp). 고개 뼈가 있으면 게임 안경처럼 뼈에 붙여요
  function face(file, node, F, sp) { const g = new T.Group(), m = pick(file, node); if (!m || !F) return null; const c = Object.assign({ dz: 0, nose: 0.5 }, FACE[node], (FACE[node] && FACE[node].sp || {})[sp]), k = F.k * (c.k || 1); m.scale.set(k, k, k * (c.flat || 1)); m.position.set(0, F.y + (c.dy || 0) * k, Math.max(F.z, (F.bz || 0) - c.nose * k) + c.dz * k); g.add(m); return g; }
  // 목 둘레: 앞 가운데를 지나고 뒤가 th만큼 올라간 평면으로 잘라 가장 가는 곳을 찾아요
  function girth(V, tie) {
    const n = V.length / 3, PI = Math.PI; let fz = -9; for (let i = 0; i < n; i++) if (Math.abs(V[i * 3]) < 0.06 && Math.abs(V[i * 3 + 1] - tie.y) < 0.03) fz = Math.max(fz, V[i * 3 + 2]); if (fz < -8) return null; let B = null;
    for (let th = 0; th <= 0.73; th += 0.08) {
      const c = Math.cos(th), s = Math.sin(th), A = []; let d1 = 0; for (let i = 0; i < n; i++) { const y = V[i * 3 + 1] - tie.y, z = V[i * 3 + 2] - fz; if (Math.abs(y * c + z * s) < 0.03) { const d = y * s - z * c; if (d > -0.05) { A.push([V[i * 3], d]); if (Math.abs(V[i * 3]) < 0.06) d1 = Math.max(d1, d); } } }
      if (A.length < 30 || d1 < 0.1) continue; const cd = d1 / 2, r = new Array(24).fill(0); for (const [x, d] of A) { const k = Math.round(Math.atan2(x, cd - d) / PI * 12 + 24) % 24; r[k] = Math.max(r[k], Math.hypot(x, d - cd)); }
      const q = r.filter(v => v > 0).sort((a, b) => a - b), md = q[q.length >> 1], sz = (md + 0.5 * cd) * (1 + 0.45 * th); if (!B || sz < B.sz * 0.985) { const e = [5, 6, 7, 17, 18, 19].map(k => r[k]).filter(v => v > 0).sort((a, b) => a - b); B = { th, cd, md, sz, f: fz, w: e.length ? e[Math.floor(e.length * 0.6)] : md }; }
    } return B;
  }
  // 넥타이 고리: 목 단면을 재서 고리 점을 몸 겉면에 맞춰 옮겨요(캐릭터마다 새 모양). 몸속으로 들어간 뒤쪽은 저절로 가려져요
  function wrapRing(r, V, tie, q, c, at, s) {
    const n = V.length / 3, PI = Math.PI, N = 32, th = c.th != null ? c.th : q.th, C = Math.cos(th), S = Math.sin(th), f = q.f, dm = Math.min(2 * q.cd, c.deep || 2.1 * q.w), cd = dm / 2, R = new Array(N).fill(0);
    for (let i = 0; i < n; i++) { const x = V[i * 3], y = V[i * 3 + 1] - tie.y, z = V[i * 3 + 2] - f; if (Math.abs(y * C + z * S) > 0.028) continue; const d = y * S - z * C; if (d < -0.05 || d > dm + 0.02) continue; const k = Math.round(Math.atan2(x, cd - d) / PI * N / 2 + N) % N; R[k] = Math.max(R[k], Math.hypot(x, d - cd)); }
    const g = R.filter(v => v > 0).sort((a, b) => a - b), md = g[g.length >> 1] || cd, cap = (c.wide || 1.22) * md; for (let k = 0; k < N; k++) if (!R[k]) { let a = 1, b = 1; while (!R[(k + N - a) % N] && a < N) a++; while (!R[(k + b) % N] && b < N) b++; R[k] = -((R[(k + N - a) % N] * b + R[(k + b) % N] * a) / (a + b)); } 
    let Q = R.map(v => Math.min(cap, Math.abs(v))); for (let t = 0; t < 2; t++) Q = Q.map((v, k) => Math.max(v * 0.7 + 0.3 * v, (Q[(k + N - 1) % N] + 2 * v + Q[(k + 1) % N]) / 4)); const at_ = a => { const u = ((a / PI * N / 2) % N + N) % N, k = Math.floor(u), w = u - k; return Q[k] * (1 - w) + Q[(k + 1) % N] * w; };
    r.traverse(o => { if (!o.isMesh) return; const G = o.geometry = o.geometry.clone(), p = G.attributes.position, A = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i) + c.r0, a = Math.atan2(x, z), e = Math.hypot(x, z) - c.r0, h = (y + (z - c.r0) * Math.tan(c.tilt || 0)) * s, L = at_(a) + 0.006 + e * s, X = L * Math.sin(a), d = cd - L * Math.cos(a); A[i * 3] = X - at.x; A[i * 3 + 1] = tie.y + d * S + h * C - at.y; A[i * 3 + 2] = f - d * C + h * S - at.z; } G.setAttribute('position', new T.BufferAttribute(A, 3)); G.deleteAttribute('normal'); G.computeVertexNormals(); G.computeBoundingSphere(); });
    return { wrap: 1, tilt: +th.toFixed(2), deep: +dm.toFixed(2), wide: +Math.max(...Q).toFixed(2) };
  }
  // 목: V=accVerts(ms, key), tie=tieFit(ms, sp). 고리(ring)는 목 둘레에 맞춰 늘리고 기울이고, 앞 장식은 넥타이 크기를 따라가요
  function neck(file, node, V, tie, sp) {
    const m = pick(file, node), c = Object.assign({ s: 1, min: 0.75, max: 1.15, dy: 0, dz: 0, up: 1 }, NECK[node], (NECK[node] && NECK[node].sp || {})[sp]); if (!m) return null; const g = new T.Group(), q = girth(V, tie), s = Math.min(Math.max(c.min, Math.min(c.max, tie.s * c.s)), c.len ? Math.max(0.5, (tie.y - 0.03) / c.len) : 9), fit = { s: +s.toFixed(2) };
    m.scale.setScalar(s); g.add(m); const z = c.front && q ? q.f : tie.z; g.position.set(0, tie.y + c.dy * s, z + c.dz * s);
    if (c.wrap && c.ring && q) { const r = pick(file, c.ring); Object.assign(fit, wrapRing(r, V, tie, q, c, g.position, s)); g.add(r); } else if (c.rx && q) { const r = c.ring ? pick(file, c.ring) : m, fx = c.fix, th = fx ? fx[2] : Math.max(c.thMin || 0, q.th), kx = fx ? fx[0] : (q.w + 0.006) / c.rx, kz = fx ? fx[1] : (2 * q.cd + 0.02) / c.dep, u = (kx + kz) / 2, t = v => Math.max(u * 0.72, Math.min(u * 1.28, v)); r.scale.set(t(kx), c.ring ? s : u * c.up, t(kz)); r.rotation.x = th - (c.tilt || 0); if (c.ring) { r.position.z = (q.f - z - c.dz * s) + 0.004; g.add(r); } Object.assign(fit, { ringX: +r.scale.x.toFixed(2), ringZ: +r.scale.z.toFixed(2), tilt: +th.toFixed(2) }); }
    g.userData.fit = Object.assign(fit, { y: +g.position.y.toFixed(3), z: +g.position.z.toFixed(3) }); return g;
  }
  // 등: 등판 가운데 높이의 뒤 표면에 붙여요
  const BACK = {};
  function back(file, node, V, tie, sp) {
    const m = pick(file, node), c = Object.assign({ s: 1, dy: 0, dz: 0.03 }, BACK[node], (BACK[node] && BACK[node].sp || {})[sp]); if (!m) return null; const n = V.length / 3, q = girth(V, tie), s = Math.max(0.72, Math.min(1.0, (q ? q.md : 0.3) * 2.3)) * c.s, y = Math.max(0.06 + 0.27 * s, tie.y - 0.02 + c.dy), z = [];
    for (let i = 0; i < n; i++) if (Math.abs(V[i * 3]) < 0.12 * s && Math.abs(V[i * 3 + 1] - y) < 0.16 * s) z.push(V[i * 3 + 2]); if (!z.length) return null; z.sort((a, b) => a - b);
    const g = new T.Group(); m.scale.setScalar(s); g.add(m); g.position.set(0, y, z[Math.floor(z.length * 0.03)] + c.dz * s); g.userData.fit = { s: +s.toFixed(2), y: +y.toFixed(3), z: +g.position.z.toFixed(3) }; return g;
  }
  Object.assign(NECK, {
    tie: { max: 1.3, len: 0.30 },
    lei: { rx: 0.182, dep: 0.36, tilt: 0.56, thMin: 0.34, front: 1, dz: 0.005, up: 0.95, sp: { turtle: { fix: [1.35, 1.2, 0.4], dy: -0.07 }, fox: { dy: -0.09 }, wolf: { dy: -0.09 }, squirrel: { dy: -0.06, fix: [1.75, 1.7, 0.34] }, rabbit: { dy: -0.04 } } },
    scarf: { ring: 'scarf_ring', rx: 0.186, dep: 0.31, min: 0.95, len: 0.22, front: 1, dz: 0.02, sp: { turtle: { fix: [1.2, 1.1, 0.3], dy: -0.03 }, squirrel: { fix: [1.55, 1.75, 0.1], dy: -0.03 }, fox: { dy: -0.05 }, wolf: { dy: -0.05 } } },
    wavetie: { ring: 'wavetie_ring', wrap: 1, r0: 0.1292, tilt: 0.2, len: 0.285, max: 1.3, front: 1, dz: 0.012, sp: { turtle: { th: 0.3, deep: 0.34 }, squirrel: { th: 0.1, deep: 0.4 } } },
    gemneck: { ring: 'gemneck_ring', rx: 0.182, dep: 0.335, len: 0.25, front: 1, dz: 0.012, sp: { turtle: { fix: [1.25, 1.1, 0.3] }, squirrel: { fix: [1.75, 1.75, 0.1] } } },
    scarab: { ring: 'scarab_ring', rx: 0.174, dep: 0.335, len: 0.24, front: 1, dz: 0.012, sp: { turtle: { fix: [1.25, 1.1, 0.3] }, squirrel: { fix: [1.75, 1.75, 0.1] } } },
  });
  // 모자를 씌운 뒤 캐릭터마다 조금 더 키울 것: setHat(e, id) 다음에 OXGear.fitHat(e.mesh, id, sp)
  const HATK = { nemes: { bichon: 1.18, bird: 1.22, mole: 1.25, penguin: 1.08, rabbit: 1.22, camel: 1.1 }, mushcap: { alpaca: 1.14, wolf: 1.2, squirrel: 1.14 }, pharaohcap: { bichon: 1.3, bird: 1.32, mole: 1.32, penguin: 1.22, lizard: 1.08, camel: 1.12, snake: 1.1, turtle: 1.05, alpaca: 1.3, wolf: 1.35, squirrel: 1.12 }, captainhat: { bichon: 1.15, bird: 1.15, mole: 1.15, penguin: 1.1, alpaca: 1.12, wolf: 1.12, squirrel: 1.1 } }, HATY = { nemes: { alpaca: 0.05, cat: 0.06, fox: 0.055, wolf: 0.06, squirrel: 0.07, snake: 0.01, lizard: 0.01 }, miner: { bichon: -0.05, bird: -0.04, mole: -0.04, penguin: -0.03, lizard: -0.02 }, mushcap: { alpaca: 0.022, wolf: 0.04, squirrel: 0.035, bichon: -0.055, bird: -0.045, mole: -0.045, penguin: -0.035, lizard: -0.03, camel: -0.02 }, pharaohcap: { bichon: -0.07, bird: -0.08, mole: -0.08, penguin: -0.065, lizard: -0.04, camel: -0.03, snake: -0.04, turtle: -0.03, alpaca: -0.005, wolf: 0.015 }, captainhat: { bichon: -0.05, bird: -0.045, mole: -0.045, penguin: -0.04, lizard: -0.03, snake: -0.025, camel: -0.02, alpaca: 0.02, wolf: 0.03, squirrel: 0.025 } };
  function fitHat(ms, id, sp) { const k = HATK[id] && HATK[id][sp]; if (k && ms.hat) ms.hat.scale.multiplyScalar(k); const y = HATY[id] && HATY[id][sp]; if (y && ms.hat) ms.hat.position.y += y * ms.hat.scale.y; }
  window.OXGear = { pick, hat, face, neck, back, META, FACE, NECK, BACK, HATK, HATY, fitHat };
})();
