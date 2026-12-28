// 알파카 모험: 깊은 바다·수정 동굴·광화문 모델 움직이기 도우미(three.js r128). props.js 다음에 읽어요. 쓰는 법은 각 폴더 README.md
// sea/, crystal/, palace/에 같은 파일이 들어 있어요. 한 번만 읽으면 돼요.
(function () {
  'use strict';
  const T = window.THREE, S = Math.sin, PI = Math.PI, cl = v => Math.max(0, Math.min(1, v || 0));
  // 자세: set(노드, x, y, z)는 회전, 돌려주는 값 { y: 위로 뜨는 높이, rx: 앞으로 기울기, s: 부풀기 }
  const pose = {
    // 가시 복어: walk 헤엄 세기, hit 0~1 때리기 전 부풀기
    puffer(set, { t = 0, walk = 0, hit = 0 }) {
      const w = t * (5 + 7 * walk); set('tail', 0, S(w) * (0.22 + 0.25 * walk), 0); const a = S(w * 1.1) * (0.20 + 0.25 * walk); set('finL', 0, 0, a); set('finR', 0, 0, -a);
      return { y: S(t * 2.1) * 0.05 + 0.08, rx: 0.06 * S(t * 2.1 + 1) + 0.12 * walk, s: 1 + 0.18 * cl(hit) };
    },
    // 수정 고슴도치: walk 걷기, hit 0~1 웅크렸다 들이받기
    hedgehog(set, { t = 0, walk = 0, hit = 0 }) {
      const w = t * 11, a = 0.55 * walk; set('legFL', S(w) * a, 0, 0); set('legBR', S(w) * a, 0, 0); set('legFR', S(w + PI) * a, 0, 0); set('legBL', S(w + PI) * a, 0, 0);
      return { y: Math.abs(S(w)) * 0.035 * walk, rx: 0.30 * cl(hit), s: 1 + 0.012 * S(t * 2.4) };
    },
    // 꼬마 도깨비불: walk 날기, hit 0~1 두 손 들기
    wisp(set, { t = 0, walk = 0, hit = 0 }) {
      const h = cl(hit), b = S(t * 3) * 0.12; set('armL', 0, 0, -b - 0.2 * walk - 1.5 * h); set('armR', 0, 0, b + 0.2 * walk + 1.5 * h); set('flame', 0.07 * S(t * 7) - 0.18 * walk, 0.05 * S(t * 5.3), 0.09 * S(t * 6.1));
      return { y: S(t * 2.4) * 0.06 + 0.12, rx: 0.14 * walk, s: 1 };
    }
  };
  // 가까이 있는 한 마리: OXMob.one(p, 'puffer', { t, walk, hit }) - p는 OXProps.make()가 준 것
  function one(p, kind, o) {
    const r = pose[kind]((n, x, y, z) => { const q = p.nodes[n]; if (q) q.rotation.set(x, y, z); }, o || {}), b = p.nodes.body; if (!b) return; if (b.userData.y0 == null) b.userData.y0 = b.position.y;
    b.position.y = b.userData.y0 + r.y; b.rotation.x = r.rx; b.scale.setScalar(r.s);
  }
  // 여러 마리: OXMob.many(최대 수, 'puffer', '../rpg/sea/puffer-lo') → { g, set(i, { x, y, z, ry, s, t, walk, hit, hide }), commit() }. 아직 안 읽혔으면 null
  function many(max, kind, name) {
    const p = window.OXProps.make(name); if (!p) return null; const g = new T.Group(), parts = [], par = {};
    (function walk(o, up) { for (const c of o.children) { if (c.isMesh) continue; const q = { n: c.name, up, pos: c.position.clone(), rot: new T.Euler(), m: new T.Matrix4(), Ms: [] }; for (const { g: ge, m } of window.OXProps.geo(name, c.name) || []) { const M = new T.InstancedMesh(ge, m, max); M.frustumCulled = false; M.instanceMatrix.setUsage(T.DynamicDrawUsage); g.add(M); q.Ms.push(M); } parts.push(q); par[c.name] = q; walk(c, q); } })(p.g, null);
    const A = new T.Matrix4(), Q = new T.Quaternion(), v = new T.Vector3(), sc = new T.Vector3(), E = new T.Euler(), zero = new T.Matrix4().makeScale(0, 0, 0); for (const q of parts) for (const M of q.Ms) for (let i = 0; i < max; i++) M.setMatrixAt(i, zero);
    return { g, set(i, o) {
      if (o.hide) { for (const q of parts) for (const M of q.Ms) M.setMatrixAt(i, zero); return; }
      const r = pose[kind]((n, x, y, z) => { if (par[n]) par[n].rot.set(x, y, z); }, o); A.compose(v.set(o.x || 0, o.y || 0, o.z || 0), Q.setFromEuler(E.set(0, o.ry || 0, 0)), sc.set((o.s || 1) * (o.sx || 1), (o.s || 1) * (o.sy || 1), (o.s || 1) * (o.sx || 1)));
      for (const q of parts) { const b = q.n === 'body'; v.copy(q.pos); if (b) { v.y += r.y; q.rot.set(r.rx, 0, 0); } q.m.compose(v, Q.setFromEuler(q.rot), sc.setScalar(b ? r.s : 1)); q.m.premultiply(q.up ? q.up.m : A); for (const M of q.Ms) M.setMatrixAt(i, q.m); }
    }, commit() { for (const q of parts) for (const M of q.Ms) M.instanceMatrix.needsUpdate = true; } };
  }
  // 스핑크스 방 입구: u 0 닫힘 → 1 열림(두 문짝이 안쪽으로). 닫혀 있을 때는 금빛을 숨겨요
  function gate(p, u) { u = cl(u); const e = u * u * (3 - 2 * u) * (p.info.doorOpen || 1.2); p.nodes.doorL.rotation.y = e; p.nodes.doorR.rotation.y = -e; p.nodes.glow.visible = u > 0.01; }
  // 모으는 물건·장식 파일에서 하나만 꺼내기: OXMob.pick('../rpg/sea/decor', 'clam') → THREE.Group, 아직 안 읽혔으면 null
  function pick(name, node) { const a = window.OXProps.geo(name, node); if (!a) return null; const g = new T.Group(); for (const { g: ge, m } of a) g.add(new T.Mesh(ge, m)); return g; }
  // 같은 것 여러 개: OXMob.scatter('../rpg/sea/decor', 'coral', [{ x, y, z, ry, s }, ...]) → THREE.Group(그리기 부름 1~2번)
  function scatter(name, node, list) {
    const a = window.OXProps.geo(name, node); if (!a) return null; const g = new T.Group(), M4 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), v = new T.Vector3(), sc = new T.Vector3();
    for (const { g: ge, m } of a) { const M = new T.InstancedMesh(ge, m, list.length); M.frustumCulled = false; list.forEach((o, i) => M.setMatrixAt(i, M4.compose(v.set(o.x || 0, o.y || 0, o.z || 0), Q.setFromEuler(E.set(0, o.ry || 0, 0)), sc.setScalar(o.s || 1)))); g.add(M); } return g;
  }
  window.OXMob = { pose, one, many, gate, pick, scatter };
})();
