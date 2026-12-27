// 알파카 모험: 주민(NPC)과 새 몬스터 움직이기·눈 깜박임 도우미(three.js r128). props.js 다음에 읽어요(mob.js가 있으면 그다음). 쓰는 법은 README.md
// beach/, sea/에 같은 파일이 들어 있어요. 한 번만 읽으면 돼요.
(function () {
  'use strict';
  const S = Math.sin, PI = Math.PI, cl = v => Math.max(0, Math.min(1, v || 0));
  // 눈 깜박임: t초에 감은 정도 0~1. seed를 다르게 주면 서로 다른 때에 깜박여요(3~5초마다, 가끔 두 번)
  function lid(t, seed) { const P = 3.1 + (seed * 1.7) % 1.9, u = ((t + seed * 2.3) % P + P) % P, k = Math.floor((t + seed * 2.3) / P), one = x => cl(1 - Math.abs(x - 0.08) / 0.08) * 1.6; return cl(Math.max(one(u), k % 4 === 1 ? one(u - 0.26) : 0)); }
  function blink(p, u) { const n = p.nodes.lids; if (!n) return; if (n.userData.z0 == null) n.userData.z0 = n.position.z; n.visible = u > 0.02; n.position.z = n.userData.z0 + (p.info.blink || 0) * (0.72 + 0.28 * cl(u)) * (u > 0.02 ? 1 : 0); }
  // 걷기 공통
  const legs = (set, t, walk, f, a) => { const w = t * (f || 9), k = (a || 0.55) * walk; set('legL', S(w) * k, 0, 0); set('legR', S(w + PI) * k, 0, 0); return Math.abs(S(w)) * 0.03 * walk; };
  // 자세: set(노드, x, y, z)는 회전. 돌려주는 값 { y 뜨는 높이, rx 기울기, s 크기 }
  const pose = {
    // 주민: t 시간, talk 0~1 말하기, walk 0~1 걷기, look 머리 돌리기(라디안)
    otter(set, { t = 0, talk = 0, walk = 0, look = 0 }) { const y = legs(set, t, walk); set('head', 0.03 * S(t * 1.6) + 0.06 * talk * S(t * 9), look, 0.03 * S(t * 1.1)); set('armR', -0.5 * talk * cl(0.5 + 0.5 * S(t * 3)), 0, 0.10 * S(t * 1.6) + 0.45 * talk * cl(0.5 + 0.5 * S(t * 3))); set('armL', 0.03 * S(t * 1.6) - 0.05 * walk * S(t * 9), 0, 0); set('tail', 0.08 * S(t * 2), 0.18 * S(t * 2.3), 0); return { y, rx: 0.02 * walk, s: 1 + 0.008 * S(t * 1.6) }; },
    pelican(set, { t = 0, talk = 0, walk = 0, look = 0 }) { const y = legs(set, t, walk, 10, 0.5), f = 0.06 * S(t * 1.8) + 0.10 * talk * S(t * 7); set('head', 0.03 * S(t * 1.8), look, 0.03 * S(t * 1.2)); set('beak', 0.05 + 0.16 * talk * cl(0.5 + 0.5 * S(t * 13)), 0, 0); set('armL', 0, 0, -0.05 - f - 0.25 * walk * cl(S(t * 10))); set('armR', 0, 0, 0.05 + f + 0.25 * walk * cl(S(t * 10))); return { y, rx: 0, s: 1 + 0.008 * S(t * 1.8) }; },
    seal(set, { t = 0, talk = 0, walk = 0, look = 0 }) { const y = legs(set, t, walk, 11, 0.5), f = 0.10 * S(t * 2.4), h = Math.abs(S(t * 6)) * 0.06 * talk; set('head', 0.03 * S(t * 2), look, 0.05 * S(t * 1.5)); set('armL', 0, 0, -f - 0.55 * talk * cl(0.5 + 0.5 * S(t * 8))); set('armR', 0, 0, f + 0.55 * talk * cl(0.5 + 0.5 * S(t * 8 + 1))); set('ring', 0.03 * S(t * 2.4), 0, 0.03 * S(t * 2.1)); return { y: y + h, rx: 0, s: 1 + 0.01 * S(t * 2) }; },
    // 소라게: walk 옆걸음, hit 0~1 집게 들기
    hermit(set, { t = 0, walk = 0, hit = 0 }) { const w = t * 13, h = cl(hit); for (let i = 1; i < 4; i++) { const a = S(w + i * 2.1) * 0.35 * walk; set('legL' + i, a, 0, -Math.abs(a) * 0.6); set('legR' + i, -a, 0, Math.abs(a) * 0.6); } const c = 0.06 * S(t * 2.2); set('clawL', -c - 0.9 * h, -0.10 * h, 0); set('clawR', c - 0.9 * h, 0.10 * h, 0); return { y: Math.abs(S(w)) * 0.02 * walk, rx: 0.02 * S(t * 2.2) - 0.10 * h, s: 1 + 0.01 * S(t * 2.2) }; },
    // 왕 문어(대장): walk 기어가기, hit 0~1 앞다리 들어 내려치기 전, hurt 0~1 맞음
    octoking(set, { t = 0, walk = 0, hit = 0, hurt = 0 }) { const h = cl(hit), AZ = [21, 67, 112, 158]; for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const q = AZ[i] * PI / 180 * s, u = 0.07 * S(t * 2 + i * 1.4 + s) + 0.16 * walk * S(t * 7 + i * 1.7 + (s > 0 ? 0 : PI)) - (i < 2 ? 0.75 - i * 0.25 : 0) * h, v = Math.max(-1, u); set('arm' + (s < 0 ? 'L' : 'R') + (i + 1), Math.cos(q) * Math.min(0.03, v), 0, -S(q) * Math.min(0.03, v)); } set('head', 0.03 * S(t * 2) - 0.12 * h, 0.05 * S(t * 1.3), 0.04 * S(t * 1.7) + 0.12 * cl(hurt) * S(t * 40)); set('crown', 0, 0, 0.03 * S(t * 3)); return { y: 0.02 * (1 + S(t * 2)), rx: 0, s: 1 + 0.012 * S(t * 2) }; }
  };
  // 한 마리·한 명: OXFolk.one(p, 'otter', { t, talk, walk, look, seed }) - p는 OXProps.make()가 준 것. 눈도 알아서 깜박여요(eyes: 0~1을 주면 그만큼 감겨요)
  function one(p, kind, o) {
    o = o || {}; const r = pose[kind]((n, x, y, z) => { const q = p.nodes[n]; if (q) q.rotation.set(x, y, z); }, o), b = p.nodes.body; if (b) { if (b.userData.y0 == null) b.userData.y0 = b.position.y; b.position.y = b.userData.y0 + r.y; b.rotation.x = r.rx; b.scale.setScalar(r.s); }
    blink(p, o.eyes != null ? o.eyes : lid(o.t || 0, o.seed || 0));
  }
  if (window.OXMob) for (const k in pose) if (!window.OXMob.pose[k]) window.OXMob.pose[k] = pose[k]; // 여러 마리는 OXMob.many(수, 'hermit', '../rpg/beach/hermit-lo')
  window.OXFolk = { pose, one, blink, lid };
})();
