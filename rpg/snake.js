// 뱀 기어가기: 본게임 game.js의 headOnly~snakeCrawl을 그대로 옮겨 왔어요(게임 쪽을 고치면 여기도 같이 고쳐요).
// 움직이면 똬리를 풀고 머리가 지나간 길을 따라 구불구불, 멈추면 다시 똬리
(function () {
  'use strict';
  const THREE = window.THREE, MODEL_SPECS = { snake: { noLo: 0 } }, phase = 'game';
function headOnly(geo, yCut = 0) { // 머리·목(뼈 1)만 남긴 같은 모양(똬리 부분만 숨김), 목은 yCut 높이에서 깔끔하게
  const si = geo.getAttribute('skinIndex'), sw = geo.getAttribute('skinWeight'), ix = geo.index; if (!si || !ix) return geo;
  const dom = i => { let b = 0, w = -1; for (let k = 0; k < 4; k++) { const v = sw.getComponent ? sw.getComponent(i, k) : sw.array[i * 4 + k]; if (v > w) { w = v; b = si.getComponent ? si.getComponent(i, k) : si.array[i * 4 + k]; } } return b; };
  const keep = [], a = ix.array, py = geo.getAttribute('position').clone(); for (let t = 0; t < a.length; t += 3) if (dom(a[t]) === 1 && dom(a[t + 1]) === 1 && dom(a[t + 2]) === 1 && Math.max(py.getY(a[t]), py.getY(a[t + 1]), py.getY(a[t + 2])) >= yCut && Math.min(py.getY(a[t]), py.getY(a[t + 1]), py.getY(a[t + 2])) >= yCut - 0.05) { keep.push(a[t], a[t + 1], a[t + 2]); for (let q = 0; q < 3; q++) if (py.getY(a[t + q]) < yCut) py.setY(a[t + q], yCut); } // 자른 자리를 톱니 없이 한 높이로
  const g = new THREE.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, k === 'position' ? py : geo.attributes[k]); g.setIndex(keep); g.boundingSphere = geo.boundingSphere; return g;
}
function coilOnly(geo, head) { // 머리 부분을 뺀 나머지(똬리)를 몸 뼈 하나에만 붙여요: 풀릴 때 한 덩어리로 줄어들게
  const keep = new Set(), hi = head.index.array; for (let t = 0; t < hi.length; t += 3) keep.add(hi[t] + ',' + hi[t + 1] + ',' + hi[t + 2]);
  const a = geo.index.array, ix = []; for (let t = 0; t < a.length; t += 3) if (!keep.has(a[t] + ',' + a[t + 1] + ',' + a[t + 2])) ix.push(a[t], a[t + 1], a[t + 2]);
  const g = new THREE.BufferGeometry(); for (const k in geo.attributes) if (k !== 'skinIndex' && k !== 'skinWeight') g.setAttribute(k, geo.attributes[k]);
  const n = geo.attributes.position.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4); for (let i = 0; i < n; i++) sw[i * 4] = 1;
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.setIndex(ix); g.boundingSphere = geo.boundingSphere; return g;
}
let snakeTex = null;
function snakeSkin() { // 똬리 모델에서 잰 색: 등 초록 비늘, 진한 띠, 크림색 배
  if (snakeTex) return snakeTex;
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext && c.getContext('2d');
  if (x) try {
    x.fillStyle = '#8e9c68'; x.fillRect(0, 0, 128, 128);
    for (let r = 0; r < 16; r++) for (let q = 0; q < 12; q++) { const cx = q * 11 + (r % 2) * 5.5, cy = r * 8 + 4; x.fillStyle = (q * 7 + r * 3) % 5 ? '#93a26c' : '#8a9864'; x.strokeStyle = 'rgba(70,80,50,.22)'; x.lineWidth = 1; x.beginPath(); x.ellipse(cx, cy, 5.6, 4.4, 0, 0, Math.PI * 2); x.fill(); x.stroke(); }
    x.fillStyle = 'rgba(80,92,58,.16)'; x.fillRect(0, 0, 36, 26); x.fillRect(92, 0, 36, 26); // 옅은 띠(똬리의 줄무늬), 등쪽만
    const gb = x.createLinearGradient(36, 0, 92, 0); gb.addColorStop(0, 'rgba(243,211,153,0)'); gb.addColorStop(0.25, '#f3d399'); gb.addColorStop(0.75, '#f3d399'); gb.addColorStop(1, 'rgba(243,211,153,0)'); x.fillStyle = gb; x.fillRect(36, 0, 56, 128); // 배·목 앞(머리 쪽 크림색과 같게)
    x.strokeStyle = 'rgba(160,130,90,.1)'; x.lineWidth = 1; for (let y = 4; y < 128; y += 10) { x.beginPath(); x.moveTo(44, y); x.lineTo(84, y); x.stroke(); } // 배 비늘 줄
  } catch (e) {}
  snakeTex = new THREE.CanvasTexture(c); snakeTex.wrapS = snakeTex.wrapT = THREE.RepeatWrapping; return snakeTex;
}
const SNK = { top: 1.06, N: 40, M: 14, NB: 18, L: 1.2, A: 0.16, lam: 1.0, r0: 0.138, cut: 0.53, UK: 0.28 }; // 몸 마디 수·둘레·뼈 수, 몸길이(칸), 흔들림 폭·파장, 목 굵기·목 밑 자리
let snakeGeo = null;
function snakeBodyGeo() { // 뼈 14개로 휘는 몸통 관(모양은 한 번만 만들고, 매 프레임 뼈만 옮겨요)
  if (snakeGeo) return snakeGeo;
  const { N, M: R, NB, r0 } = SNK, pos = [], nor = [], uv = [], si = [], sw = [], ix = [];
  let v = 0; const seg = 1 / (N - 1);
  for (let i = 0; i < N; i++) { const u = Math.pow(i / (N - 1), 1.5), rr = u < 0.4 ? r0 + ((SNK.nk ? SNK.nk.r * 1.03 : r0 * SNK.top) - r0) * Math.max(0, 1 - u / 0.16) : r0 * (1 - 0.93 * Math.pow((u - 0.4) / 0.6, 1.3)), f = u * (NB - 1), b0 = Math.min(NB - 2, Math.floor(f)), w = f - b0;
    for (let j = 0; j <= R; j++) { const ph = j / R * Math.PI * 2, x = Math.sin(ph), y = Math.cos(ph), bl = SNK.rim ? Math.max(0, 1 - u / 0.16) : 0; let r2 = rr;
      if (bl) { const RB = SNK.rim.length, a = (Math.atan2(-y, -x) / (Math.PI * 2) + 1) * RB, k0 = Math.floor(a) % RB, f = a - Math.floor(a), rmv = SNK.rim[k0] * (1 - f) + SNK.rim[(k0 + 1) % RB] * f; r2 = rr + (rmv * (0.78 + 0.25 * Math.max(0, Math.min(1, (u - 0.026) / 0.008))) - rr) * bl; } // 목 위쪽은 머리 테두리 모양으로(머리 안쪽 끝은 조금 가늘게 숨겨요)
      pos.push(x * r2, y * r2, u); nor.push(x, y, 0); uv.push(j / R, u * 2.6); si.push(b0, b0 + 1, 0, 0); sw.push(1 - w, w, 0, 0); } }
  for (let i = 0; i < N - 1; i++) for (let j = 0; j < R; j++) { const a = i * (R + 1) + j, b = a + R + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(ix); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 3);
  return (snakeGeo = g);
}
function snakeSetup(ms, M) {
  M.hiHead = M.hiHead || headOnly(M.hi, SNK.cut); M.loHead = M.loHead || (M.lo === M.hi ? M.hiHead : headOnly(M.lo, SNK.cut));
  M.coil = M.coil || coilOnly(M.hi, M.hiHead);
  if (!SNK.nk) { const p = M.hi.getAttribute('position'); let n = 0, cx = 0, cz = 0, x0 = 9, x1 = -9, z0 = 9, z1 = -9; // 자른 높이의 목 단면: 가운데와 굵기
    const hp = M.hiHead.getAttribute('position'), hix = M.hiHead.index.array; // 머리만 남긴 모양의 자른 테두리(한 높이로 맞춘 점)만
    for (let t = 0; t < hix.length; t++) { const i = hix[t]; if (Math.abs(hp.getY(i) - SNK.cut) < 0.004) { const x = hp.getX(i), z = hp.getZ(i); x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } }
    SNK.nk = x1 > x0 ? { x: (x0 + x1) / 2, z: (z0 + z1) / 2, r: Math.min(0.17, (x1 - x0 + z1 - z0) / 4) } : { x: -0.012, z: 0.12, r: 0.14 };
    const RB = 24, rim = new Array(RB).fill(0); // 방향마다 머리 테두리까지 거리: 몸통 위 끝을 테두리 모양 그대로 맞춰 잘린 자국이 안 보이게
    for (let t = 0; t < hix.length; t++) { const i = hix[t]; if (Math.abs(hp.getY(i) - SNK.cut) < 0.004) { const dx = hp.getX(i) - SNK.nk.x, dz = hp.getZ(i) - SNK.nk.z, k = Math.round((Math.atan2(dz, dx) / (Math.PI * 2) + 1) * RB) % RB; rim[k] = Math.max(rim[k], Math.hypot(dx, dz)); } }
    for (let pass = 0; pass < 3; pass++) for (let k = 0; k < RB; k++) if (!rim[k]) rim[k] = Math.max(rim[(k + 1) % RB], rim[(k + RB - 1) % RB]);
    SNK.rim = rim.map((r, k) => (r || SNK.nk.r) * 0.5 + (rim[(k + 1) % RB] || SNK.nk.r) * 0.25 + (rim[(k + RB - 1) % RB] || SNK.nk.r) * 0.25); }
  const NB = SNK.NB, bones = [], inv = [];
  for (let b = 0; b < NB; b++) { const bn = new THREE.Bone(); ms.pose.add(bn); bones.push(bn); inv.push(new THREE.Matrix4().makeTranslation(0, 0, -b / (NB - 1))); }
  const tm = new THREE.MeshLambertMaterial({ map: snakeSkin(), color: ms.mat.color, skinning: true }); // 몸 색(색변경)도 같이
  const coil = new THREE.SkinnedMesh(M.coil, ms.mat); coil.bind(ms.hi.skeleton, new THREE.Matrix4()); coil.position.copy(ms.hi.position); coil.visible = false; coil.frustumCulled = false; ms.pose.add(coil);
  const body = new THREE.SkinnedMesh(snakeBodyGeo(), tm); body.bind(new THREE.Skeleton(bones, inv), new THREE.Matrix4()); body.visible = false; body.frustumCulled = false; ms.pose.add(body);
  const hb0 = ms.bones[1]; hb0.userData.x0 = hb0.position.x; hb0.userData.z0 = hb0.position.z;
  Object.assign(ms, { snk: { coil, body, bones, M, c: 0, hold: 0, trail: [], dist: 0, last: null, sp: [], inv: new THREE.Matrix4(), bm: new THREE.Matrix4() } });
}
const _sv = new THREE.Vector3(), _sT = new THREE.Vector3(), _sS = new THREE.Vector3(), _sU = new THREE.Vector3(), _sUp = new THREE.Vector3(0, 1, 0);
function snakeCrawl(e, ms, dt) {
  const S = ms.snk; if (!S) return;
  const free = e.alive && phase !== 'lobby' && !e.fly && !e.frozen && !(e.stun > 0) && e.ride < 0 && !e.jump && !e.fall && !e.dance && !e.under;
  if (ms.walk > 0) S.hold = 0.7; else S.hold -= dt; // 한 칸씩 멈칫해도 기는 모습 유지
  const tgt = free && S.hold > 0 ? 1 : 0; S.c += Math.sign(tgt - S.c) * Math.min(Math.abs(tgt - S.c), dt * 3.2);
  const rp = ms.root.position;
  if (S.last) { const d = Math.hypot(rp.x - S.last.x, rp.z - S.last.z); if (d > 0.5 * ms.root.scale.x) S.trail.length = 0; S.dist += d; } S.last = { x: rp.x, z: rp.z }; // 순간 이동(밀려남 등)은 길을 새로
  const on = S.c > 0.001;
  const headOnlyOn = S.c >= 0.6, kc = headOnlyOn || !on ? 1 : Math.max(0.02, 1 - S.c / 0.6); // 풀릴 때 똬리는 땅으로 줄어들고, 머리는 그대로
  ms.hi.geometry = on ? S.M.hiHead : S.M.hi; ms.lo.geometry = on ? S.M.loHead : (MODEL_SPECS.snake.noLo ? S.M.hi : S.M.lo); S.body.visible = on && ms.pose.visible; S.coil.visible = on && !headOnlyOn && ms.pose.visible; // 풀리는 동안: 머리는 그대로, 똬리만 땅으로 줄어요
  const rb = ms.bones[0], hb = ms.bones[1]; rb.scale.setScalar(kc); hb.scale.setScalar(1 / kc); hb.position.x = hb.userData.x0 / kc; hb.position.z = hb.userData.z0 / kc; S.kc = kc; // 높이는 머리 동작 뒤에(snakeHeadFix)
  if (!on) { S.trail.length = 0; S.key = null; return; }
  const key = rp.x * 7.1 + rp.z * 3.3 + ms.root.rotation.y * 11 + S.c * 13 + ms.root.scale.x + ms.pose.rotation.x + ms.pose.position.y; if (key === S.key) return; S.key = key; // 그대로면 다시 안 만들어요
  ms.root.updateMatrix(); ms.pose.updateMatrix(); const PW = S.PW || (S.PW = new THREE.Matrix4()); PW.multiplyMatrices(ms.root.matrix, ms.pose.matrix); S.inv.copy(PW).invert();
  const ks = ms.root.scale.x || 1, L = SNK.L * ks;
  _sv.set(0, 0, -0.14).applyMatrix4(PW); // 목 뒤 땅 위 점(월드)
  const T = S.trail; if (!T.length || Math.hypot(_sv.x - T[0].x, _sv.z - T[0].z) > 0.03 * ks) T.unshift({ x: _sv.x, z: _sv.z }); else { T[0].x = _sv.x; T[0].z = _sv.z; }
  let tot = 0; for (let i = 1; i < T.length; i++) { tot += Math.hypot(T[i].x - T[i - 1].x, T[i].z - T[i - 1].z); if (tot > L + 0.3 * ks) { T.length = i + 1; break; } }
  const back = _sU.set(0, 0, -1).transformDirection(ms.root.matrix); const bx = back.x, bz = back.z; // 길이 짧을 땐 몸 뒤로 곧게
  let ci = 1, cacc = 0; const at = s => { let acc = cacc; for (let i = ci; i < T.length; i++) { const a = T[i - 1], b = T[i], l = Math.hypot(b.x - a.x, b.z - a.z); if (acc + l >= s && l > 1e-6) { ci = i; cacc = acc; const u = (s - acc) / l; return [a.x + (b.x - a.x) * u, a.z + (b.z - a.z) * u, (b.x - a.x) / l, (b.z - a.z) / l]; } acc += l; }
    const e0 = T[T.length - 1], r = s - acc; let dx = bx, dz = bz; if (T.length > 1) { const p = T[T.length - 2], l = Math.hypot(e0.x - p.x, e0.z - p.z); if (l > 1e-6) { dx = (e0.x - p.x) / l; dz = (e0.z - p.z) / l; } } return [e0.x + dx * r, e0.z + dz * r, dx, dz]; };
  const NB = SNK.NB, pts = S.sp, r0 = SNK.r0, UK = SNK.UK; // UK: 목 → 땅으로 내려오는 앞부분
  for (let b = 0; b < NB; b++) {
    const u = b / (NB - 1), p = pts[b] || (pts[b] = new THREE.Vector3()), rr = u < 0.4 ? r0 + ((SNK.nk ? SNK.nk.r * 1.03 : r0 * SNK.top) - r0) * Math.max(0, 1 - u / 0.16) : r0 * (1 - 0.93 * Math.pow((u - 0.4) / 0.6, 1.3));
    let cx, cy, cz; // 기는 모습(목 → 땅 → 지나온 길)
    if (u < UK) { const t = u / UK, a = 1 - t, B0 = a * a * a, B1 = 3 * a * a * t, B2 = 3 * a * t * t, B3 = t * t * t; // 목 안(0.56) → 목 밑 자른 곳 → 땅
      const Nk = SNK.nk || { x: -0.012, z: 0.12 }; cx = (B0 + B1) * Nk.x; cy = B0 * (SNK.cut + 0.12) + B1 * (SNK.cut - 0.26) + B2 * r0 + B3 * r0; cz = B0 * Nk.z + B1 * (Nk.z + 0.02) + B2 * (Nk.z + 0.06) + B3 * -0.14; } // 목 단면 가운데에서 곧게 내려와 땅으로
    else { const s = (u - UK) / (1 - UK) * L, q = at(s), amp = SNK.A * ks * Math.min(1, s / (0.35 * ks)) * (1 - 0.3 * s / L), w = Math.sin((S.dist - s) * Math.PI * 2 / (SNK.lam * ks)) * amp;
      _sv.set(q[0] - q[3] * w, 0, q[1] + q[2] * w).applyMatrix4(S.inv); cx = _sv.x; cy = Math.max(rr, r0 * 0.6); cz = _sv.z; }
    const th = -u * Math.PI * 2 * 1.9, R = 0.33 - 0.1 * u, kx = Math.sin(th) * R, kz = Math.cos(th) * R, ky = Math.max(rr, 0.4 - 0.27 * u); // 똬리 모습(풀리기 전) 나선: 줄어드는 똬리 안에 숨어 있다가 풀려 나와요
    const bl = Math.max(0, Math.min(1, S.c * 1.6 - u * 0.6)), bb = bl * bl * (3 - 2 * bl);
    p.set(kx + (cx - kx) * bb, ky + (cy - ky) * bb, kz + (cz - kz) * bb);
  }
  const side = _sS, BM = S.bm; // 배(크림색)가 늘 목에선 머리 앞, 땅에선 아래를 보게 마디마다 맞춰요
  for (let b = NB - 1; b >= 0; b--) {
    _sT.subVectors(pts[Math.min(NB - 1, b + 1)], pts[Math.max(0, b - 1)]).normalize();
    const vy = Math.min(1, Math.abs(_sT.y) * 1.4), up = _sv.set(0, 1 - vy, -vy); up.addScaledVector(_sT, -up.dot(_sT)); if (up.lengthSq() < 1e-6) up.set(0, 1, 0).addScaledVector(_sT, -_sT.y); up.normalize();
    side.crossVectors(up, _sT).normalize(); BM.makeBasis(side, up, _sT);
    const bn = S.bones[b]; bn.quaternion.setFromRotationMatrix(BM); bn.position.copy(pts[b]);
    if (b) { const sl = pts[b].distanceTo(pts[b - 1]) * (NB - 1); bn.scale.set(1, 1, Math.max(0.05, sl)); } else bn.scale.set(1, 1, Math.max(0.05, pts[1].distanceTo(pts[0]) * (NB - 1))); // 마디 사이 길이
  }
}
  window.OXSnake = { setup: snakeSetup, crawl: snakeCrawl, SNK };
})();
