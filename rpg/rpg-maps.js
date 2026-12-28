// 알파카 모험 사이버·정글·사막 모델 움직이기 도우미(three.js r128). props.js 다음에 읽어요. 쓰는 법은 cyber/jungle/desert/common 폴더의 README.md
(function () {
  'use strict';
  const T = window.THREE, S = Math.sin, C = Math.cos;
  // 자세 함수: (set(노드, x, y, z 회전), 상태) → [몸이 들리는 높이, 앞뒤 기울기, 좌우 기울기]
  const POSE = {
    // 드론: walk 0~1 구르기, dist 지금까지 간 거리(칸, 바퀴를 굴려요), hit 0~1 팔로 때리기
    drone(set, { t = 0, walk = 0, dist = 0, hit = 0 }) {
      const a = S(t * 2.4) * 0.07; set('wheel', dist / 0.207, 0, 0); set('armL', -1.15 * hit + a, 0.35 * hit, 0); set('armR', -1.15 * hit - a, -0.35 * hit, 0);
      return [0, 0.10 * walk + 0.16 * hit, S(t * 2.1) * 0.03];
    },
    // 덤불 몬스터: walk 0~1 뒤뚱뒤뚱 걷기, hit 0~1 몸으로 들이받기
    bushling(set, { t = 0, walk = 0, hit = 0 }) {
      const w = t * 9; set('footL', S(w) * 0.55 * walk, 0, 0); set('footR', -S(w) * 0.55 * walk, 0, 0); set('flower', S(t * 2.3) * 0.05, 0, S(t * 1.7) * 0.06); set('vineL', 0, 0, S(t * 2.0) * 0.08); set('vineR', 0, 0, -S(t * 2.0 + 0.6) * 0.08);
      return [Math.abs(S(w)) * 0.05 * walk, 0.34 * hit, S(w) * 0.07 * walk];
    },
    // 전갈: walk 걷기, claw 집게 들기, snap 집게 조이기, sting 0~1 꼬리로 찌르기
    scorpion(set, { t = 0, walk = 0, claw = 0, snap = 0, sting = 0 }) {
      const w = t * 11; for (const [c, s] of [['L', -1], ['R', 1]]) for (let i = 1; i <= 3; i++) { const p = w + (i % 2 ? 0 : Math.PI) + (s > 0 ? Math.PI : 0); set('leg' + c + i, 0, C(p) * 0.22 * walk, s * (0.05 + 0.20 * S(p)) * walk); }
      const b = S(t * 2.2) * 0.05; set('clawL', -0.7 * claw + b, 0.35 * claw - 0.40 * snap, 0); set('clawR', -0.7 * claw + b, -0.35 * claw + 0.40 * snap, 0);
      set('tail', 0.05 * S(t * 1.9) + 0.62 * sting, 0, 0.06 * S(t * 1.4)); set('bell', 0.25 * S(t * 3.8) * (0.3 + walk), 0, 0.18 * S(t * 3.1));
      return [Math.abs(S(w)) * 0.025 * walk, 0, 0];
    }
  };
  const LEGLIKE = /^(leg|wheel|foot)/; // 몸이 들리거나 기울어도 바닥에 남는 부분
  // 한 마리: pose('drone', p, 상태). p = OXProps.make(...)
  function pose(kind, p, o) {
    const r = POSE[kind]((n, x, y, z) => { const q = p.nodes[n]; if (q) q.rotation.set(x, y, z); }, o || {});
    if (!p.body0) { const mv = new T.Group(), kids = p.g.children.filter(c => !LEGLIKE.test(c.name)); kids.forEach(c => mv.add(c)); p.g.add(mv); p.body0 = mv; }
    p.body0.position.y = r[0]; p.body0.rotation.set(r[1], 0, r[2]);
  }
  // 여러 마리: 몇 마리든 그리기 부름은 노드 수만큼. herd('drone', 최대 수, '../rpg/cyber/drone-lo') → { g, set(i, {x,y,z,ry,s,...상태, hide}), commit() }. 아직 안 읽혔으면 null
  function herd(kind, max, name) {
    const p = window.OXProps.make(name); if (!p) return null; const J = p.g.children;
    const g = new T.Group(), by = {}, parts = []; const add = (o, parent) => { const ge = window.OXProps.geo(name, o.name), q = { n: o.name, pos: o.position.clone(), rot: new T.Euler(), parent, M: [], m: new T.Matrix4() }; by[o.name] = q; parts.push(q);
      if (ge) for (const { g: gg, m } of ge) { const M = new T.InstancedMesh(gg, m, max); M.frustumCulled = false; M.instanceMatrix.setUsage(T.DynamicDrawUsage); g.add(M); q.M.push(M); }
      o.children.forEach(c => { if (c.isGroup && c.name) add(c, q); }); }; J.slice().forEach(o => add(o, null));
    const W = new T.Matrix4(), Bd = new T.Matrix4(), L = new T.Matrix4(), Q = new T.Quaternion(), v = new T.Vector3(), sc = new T.Vector3(), one = new T.Vector3(1, 1, 1), E = new T.Euler(), zero = new T.Matrix4().makeScale(0, 0, 0);
    const setR = (n, x, y, z) => { if (by[n]) by[n].rot.set(x, y, z); }; for (const q of parts) for (const M of q.M) for (let i = 0; i < max; i++) M.setMatrixAt(i, zero);
    return { g, set(i, o) {
      if (o.hide) { for (const q of parts) for (const M of q.M) M.setMatrixAt(i, zero); return; }
      const r = POSE[kind](setR, o); W.compose(v.set(o.x || 0, o.y || 0, o.z || 0), Q.setFromEuler(E.set(0, o.ry || 0, 0)), sc.set((o.s || 1) * (o.sx || 1), (o.s || 1) * (o.sy || 1), (o.s || 1) * (o.sx || 1))); Bd.compose(v.set(0, r[0], 0), Q.setFromEuler(E.set(r[1], 0, r[2])), one).premultiply(W);
      for (const q of parts) { L.compose(q.pos, Q.setFromEuler(q.rot), one); q.m.multiplyMatrices(q.parent ? q.parent.m : LEGLIKE.test(q.n) ? W : Bd, L); for (const M of q.M) M.setMatrixAt(i, q.m); }
    }, commit() { for (const q of parts) for (const M of q.M) M.instanceMatrix.needsUpdate = true; } };
  }
  // 신전 문: u 0 닫힘 → 1 열림. 옆으로 미는 문(info.slide)과 여닫이문(info.swing)을 알아서 나눠요. 닫히면 안쪽 빛은 숨겨요
  function door(p, u) {
    const k = Math.max(0, Math.min(1, u)), e = k * k * (3 - 2 * k), I = p.info, L = p.nodes.doorL, R = p.nodes.doorR;
    if (I.slide) { L.position.x = -I.slide * e; R.position.x = I.slide * e; } else { L.rotation.y = -I.swing * e; R.rotation.y = I.swing * e; }
    if (p.nodes.glow) p.nodes.glow.visible = e > 0.01;
  }
  // 횃불 불꽃: 매 프레임 부르면 일렁여요. seed로 기둥마다 다르게
  function flame(p, t, seed) { const f = p.nodes.flame, a = t * 7 + (seed || 0) * 2.4; f.scale.set(1 + 0.05 * S(a * 1.3), 1 + 0.09 * S(a) + 0.05 * S(a * 2.3), 1 + 0.05 * C(a * 1.1)); f.rotation.set(0.04 * S(a * 0.9), 0.25 * S(a * 0.4), 0.05 * S(a * 0.7)); }
  window.OXMaps = { POSE, pose, herd, door, flame };
})();
