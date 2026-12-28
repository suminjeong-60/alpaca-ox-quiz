// 알파카 모험: 광화문 노리개처럼 가슴에 매달리는 장식 붙이기(three.js r128). common/rpg-gear.js 다음에 읽어요. OXGear.pendant를 더해요. 쓰는 법은 README-2.md
(function () {
  'use strict';
  const T = window.THREE;
  // V=게임의 accVerts() 점들, tie=게임의 tieFit() 결과(기준). 목 앞에 걸고, 배가 나온 만큼 앞으로 기울여 몸에 묻히지 않게 해요. ms.pose에 붙여요
  // opt: size 크기, dy 높이 조절, h 모델의 길이(기본 info[node].h), r 옆으로 볼 폭
  function pendant(file, node, V, tie, opt) {
    opt = opt || {}; const a = window.OXProps.geo(file, node); if (!a) return null; const g = new T.Group(); for (const { g: ge, m } of a) g.add(new T.Mesh(ge, m));
    const H = opt.h || 0.55, y0 = tie.y + 0.035 * tie.s + (opt.dy || 0), s = Math.min(Math.max(0.6, Math.min(1.35, tie.s)) * 0.62, Math.max(0.12, y0 - 0.14) / H) * (opt.size || 1), h = H * s, /* 키가 작으면 땅에 안 닿게 짧게 */ n = V.length / 3, w = opt.r || 0.07, Z = new Float32Array(12).fill(-9);
    for (let i = 0; i < n; i++) { const x = V[i * 3], y = V[i * 3 + 1]; if (Math.abs(x) > w) continue; const k = Math.floor((y0 + 0.02 - y) / h * 11); if (k >= 0 && k < 12) Z[k] = Math.max(Z[k], V[i * 3 + 2]); }
    const z0 = Math.max(Z[0], Z[1], tie.z - 0.02) + 0.012; let t = 0; for (let k = 2; k < 12; k++) if (Z[k] > -8) t = Math.max(t, (Z[k] + 0.022 - z0) / (k / 11 * h)); const rx = -Math.min(0.75, Math.atan(Math.max(0, t)));
    g.scale.setScalar(s); g.rotation.x = rx; g.position.set(0, y0, z0); g.userData.fit = { s, rx, y: y0, z: z0 }; return g;
  }
  window.OXGear = Object.assign(window.OXGear || {}, { pendant });
})();
