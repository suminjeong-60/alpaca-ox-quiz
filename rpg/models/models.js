// 알파카 모험 모델 움직이기 도우미(three.js r128). props.js 다음에 읽어요. 쓰는 법은 같은 폴더의 README.md
(function () {
  'use strict';
  const T = window.THREE, S = Math.sin, HP = Math.PI / 2;
  const LEG = []; for (const [c, s] of [['L', -1], ['R', 1]]) for (let i = 1; i <= 4; i++) LEG.push(['leg' + c + i, s, (i % 2 ? 0 : Math.PI) + (s > 0 ? Math.PI : 0)]);
  // 꽃게 자세: walk 0~1 걷는 세기, t 시간(초), claw 0~1 집게 들기, snap 0~1 집게 조이기
  function crabPose(set, { t = 0, walk = 0, claw = 0, snap = 0 }) {
    const w = t * 11; for (const [n, s, ph] of LEG) { const a = S(w + ph); set(n, S(w + ph + HP) * 0.18 * walk, 0, s * (0.10 + 0.24 * a) * walk); }
    const b = S(t * 2.2) * 0.04; for (const [n, s] of [['clawL', -1], ['clawR', 1]]) set(n, -0.75 * claw + b, s * (0.30 * claw - 0.42 * snap), 0);
    return Math.abs(S(w)) * 0.03 * walk; // 몸이 위로 들리는 높이
  }
  const node = p => (n, x, y, z) => { const o = p.nodes[n]; if (o) o.rotation.set(x, y, z); };
  function crab(p, o) { p.g.children[0].position.y = 0; const h = crabPose(node(p), o); p.g.children.forEach(c => { if (c.userData.y0 == null) c.userData.y0 = c.position.y; if (!c.name.startsWith('leg')) c.position.y = c.userData.y0 + h; }); }
  // 여러 마리: 몇 마리든 그리기 부름이 11번이에요. crabs(최대 수, 'crab-lo') → { g, set(i, {x,y,z,ry,s,t,walk,claw,snap,hide}), commit() }
  function crabs(max, name) {
    name = name || 'crab-lo'; const p = window.OXProps.make(name); if (!p) return null;
    const g = new T.Group(), parts = p.g.children.map(c => { const { g: ge, m } = window.OXProps.geo(name, c.name)[0], M = new T.InstancedMesh(ge, m, max); M.frustumCulled = false; M.instanceMatrix.setUsage(T.DynamicDrawUsage); M.count = max; g.add(M); return { n: c.name, M, pos: c.position.clone(), rot: new T.Euler() }; });
    const by = {}; parts.forEach(q => { by[q.n] = q; }); const A = new T.Matrix4(), B = new T.Matrix4(), Q = new T.Quaternion(), v = new T.Vector3(), sc = new T.Vector3(), one = new T.Vector3(1, 1, 1), E = new T.Euler(), zero = new T.Matrix4().makeScale(0, 0, 0); for (const q of parts) for (let i = 0; i < max; i++) q.M.setMatrixAt(i, zero);
    return { g, set(i, o) {
      if (o.hide) { for (const q of parts) q.M.setMatrixAt(i, zero); return; }
      const h = crabPose((n, x, y, z) => by[n].rot.set(x, y, z), o); A.compose(v.set(o.x || 0, o.y || 0, o.z || 0), Q.setFromEuler(E.set(0, o.ry || 0, 0)), sc.setScalar(o.s || 1));
      for (const q of parts) { v.copy(q.pos); if (!q.n.startsWith('leg')) v.y += h; B.compose(v, Q.setFromEuler(q.rot), one); q.M.setMatrixAt(i, B.premultiply(A)); }
    }, commit() { for (const q of parts) q.M.instanceMatrix.needsUpdate = true; } };
  }
  // 스핑크스: 숨 쉬듯 끄덕이고 꼬리를 살랑. look = 좌우로 볼 각도(-0.35~0.35), nod = 고개 숙임(0~0.15)
  function sphinx(p, t, look, nod) { p.nodes.head.rotation.set(0.02 * S(t * 1.6) + (nod || 0), (look || 0), 0.012 * S(t * 0.9)); p.nodes.tail.rotation.set(0, 0.05 * S(t * 2.1), 0); }
  // 동굴 돌문: u 0 닫힘 → 1 원본 그림처럼 열림
  function door(p, u) { const k = Math.max(0, Math.min(1, u)), e = k * k * (3 - 2 * k); p.nodes.door.rotation.y = (p.info.doorOpen || 1.1) * e; if (p.nodes.glow) p.nodes.glow.visible = e > 0.01; }
  window.OXRpg = { crab, crabs, sphinx, door };
})();
