// 알파카 모험: 사이버펑크·정글·사막의 둘째 몬스터·대장, 마을 사람 움직이기. props.js, rpg-maps.js 다음에 읽어요. 쓰는 법은 각 폴더 README.md
(function () {
  'use strict';
  const S = Math.sin, C = Math.cos, cl = v => Math.max(0, Math.min(1, v || 0)), M = window.OXMaps;
  // 몬스터 자세: OXMaps.pose(종류, p, 상태)와 OXMaps.herd(종류, 최대 수, 이름)에서 그대로 써요. 돌려주는 값 [위로, 앞으로 기울기, 옆으로 기울기]
  const walkLegs = (set, w, a, walk) => { set('footL', S(w) * a * walk, 0, 0); set('footR', -S(w) * a * walk, 0, 0); };
  Object.assign(M.POSE, {
    // 해킹 박쥐 로봇: 늘 날아요. walk 앞으로 기울기, hit 0~1 날개를 모으며 들이받기
    batbot(set, { t = 0, walk = 0, hit = 0 }) { const h = cl(hit), f = S(t * (9 + 4 * walk)) * 0.45 * (1 - h) - 0.5 * h; set('wingL', 0, 0.25 * f, -f); set('wingR', 0, -0.25 * f, f); return [0.35 + S(t * 2.3) * 0.07, 0.14 * walk + 0.35 * h, 0.03 * S(t * 1.7)]; },
    // 대장 청소 로봇: hit 0~1 두 팔을 들었다가(0~0.5) 내려치기(0.5~1). siren은 늘 돌아요
    cleaner(set, { t = 0, walk = 0, hit = 0 }) { const h = cl(hit), u = h < 0.5 ? h * 2 : 1 - (h - 0.5) * 2.6, a = 0.06 * S(t * 2) + 0.10 * S(t * 7) * walk; set('armL', -1.5 * u + a, 0, 0); set('armR', -1.5 * u - a, 0, 0); set('siren', 0, t * 4, 0); return [0, 0.04 * walk + (h > 0.5 ? 0.10 * (1 - Math.abs(h - 0.75) * 4) : 0), 0.012 * S(t * 9) * walk]; },
    // 독버섯 병정: armL 창, armR 방패. hit 0~1 창 찌르기
    shroom(set, { t = 0, walk = 0, hit = 0 }) { const w = t * 9, h = S(cl(hit) * Math.PI); walkLegs(set, w, 0.5, walk); set('armL', -0.9 * h + 0.05 * S(t * 2), 0, 0); set('armR', 0.06 * S(t * 2 + 1) + 0.25 * h, 0, 0); return [Math.abs(S(w)) * 0.05 * walk, 0.05 * walk + 0.10 * h, 0.05 * S(w) * walk]; },
    // 덩굴 고릴라: hit 0~1 두 주먹을 들었다가 땅 치기
    gorilla(set, { t = 0, walk = 0, hit = 0 }) { const w = t * 6, h = cl(hit), u = h < 0.5 ? h * 2 : 1 - (h - 0.5) * 2; set('armL', S(w) * 0.30 * walk - 1.3 * u, 0, 0); set('armR', -S(w) * 0.30 * walk - 1.3 * u, 0, 0); set('footL', -S(w) * 0.30 * walk, 0, 0); set('footR', S(w) * 0.30 * walk, 0, 0); set('head', 0.05 * S(t * 1.8) - 0.18 * u, 0.05 * S(t * 0.9), 0); return [0.03 * Math.abs(S(w)) * walk, -0.10 * u, 0.03 * S(w) * walk]; },
    // 모래 유령: 떠다녀요. hit 0~1 앞으로 덮치기
    ghost(set, { t = 0, walk = 0, hit = 0 }) { const h = S(cl(hit) * Math.PI); set('armL', -1.1 * h - 0.15 * S(t * 2.6), 0, -0.25 * h); set('armR', -1.1 * h - 0.15 * S(t * 2.6 + 0.6), 0, 0.25 * h); set('tail', 0.20 * S(t * 3), 0, 0.25 * S(t * 2.2)); return [0.22 + 0.06 * S(t * 2.2), 0.12 * walk + 0.30 * h, 0.05 * S(t * 1.6)]; },
    // 붕대 하마: hit 0~1 고개를 들었다가 물기
    hippo(set, { t = 0, walk = 0, hit = 0 }) { const w = t * 7, a = 0.35 * walk, h = cl(hit), u = h < 0.5 ? h * 2 : 1 - (h - 0.5) * 3; set('footFL', S(w) * a, 0, 0); set('footBR', S(w) * a, 0, 0); set('footFR', -S(w) * a, 0, 0); set('footBL', -S(w) * a, 0, 0); set('head', 0.03 * S(t * 2) - 0.35 * u, 0, 0); return [Math.abs(S(w)) * 0.03 * walk, 0, 0.025 * S(w) * walk]; }
  });
  // 눈 깜박임: 평소에는 얼굴 안에 숨은 blink 노드를 앞으로 꺼내요. on = 감음
  function eyes(p, on) { const b = p.nodes.blink; if (!b || !p.info.blink) return; const o = b.parent && b.parent.name === 'blink' ? b.parent : b; if (o.userData.z0 == null) o.userData.z0 = o.position.z; o.position.z = o.userData.z0 + (on ? p.info.blink : 0); }
  const shut = (t, seed) => { const a = (t + seed * 1.7) % (3.1 + (seed * 0.37) % 1.3); return a < 0.13; };   // 3~4초에 한 번 0.13초
  function blink(p, t, seed) { eyes(p, shut(t, seed || 0)); }
  // 마을 사람: 매 프레임 npc(p, { t, talk, walk, seed }). talk 0~1 말하는 중(고개 끄덕, 손짓), walk 0~1 걷기. 깜박임도 알아서 해요
  function npc(p, { t = 0, talk = 0, walk = 0, seed = 0 } = {}) {
    const a = t + seed * 2.1, w = t * 9, N = p.nodes, r = (n, x, y, z) => { const q = N[n]; if (q) q.rotation.set(x, y, z); }, sw = S(w) * 0.55 * walk;
    r('head', 0.025 * S(a * 1.7) + 0.07 * S(a * 6) * talk, 0.06 * S(a * 0.6) * (1 - talk), 0.03 * S(a * 1.1) + 0.04 * S(a * 3.1) * talk);
    r('armL', sw - 0.25 * talk * (1 + S(a * 5)), 0, -0.05 * S(a * 1.7)); r('armR', -sw - 0.45 * talk * (1 + S(a * 5 + 1.3)), 0, 0.05 * S(a * 1.7) + 0.25 * talk);
    r('footL', S(w) * 0.5 * walk, 0, 0); r('footR', -S(w) * 0.5 * walk, 0, 0); r('tail', 0.05 * S(a * 2), 0.18 * S(a * 1.6), 0);
    const y = Math.abs(S(w)) * 0.05 * walk; p.g.children.forEach(c => { if (/^foot/.test(c.name)) return; if (c.userData.y0 == null) c.userData.y0 = c.position.y; c.position.y = c.userData.y0 + y; }); blink(p, t, seed);
  }
  window.OXNpc = { npc, blink, eyes };
})();
