// 알파카 모험: 광화문의 주민과 새 몬스터 움직이기(three.js r128). props.js → mob.js → beach/folk.js 다음에 읽어요. 쓰는 법은 README-2.md
(function () {
  'use strict';
  const S = Math.sin, PI = Math.PI, cl = v => Math.max(0, Math.min(1, v || 0));
  const legs = (set, t, walk, f, a) => { const w = t * (f || 9), k = (a || 0.5) * walk; set('legL', S(w) * k, 0, 0); set('legR', S(w + PI) * k, 0, 0); return Math.abs(S(w)) * 0.03 * walk; };
  // 두 발로 서는 주민 공통: wave 말할 때 드는 팔('armL' | 'armR'), up 얼마나 드는지
  const folk = (wave, up, f, idle) => (set, { t = 0, talk = 0, walk = 0, look = 0 }) => {
    const y = legs(set, t, walk, f), b = 0.05 * S(t * 1.7), g = cl(0.5 + 0.5 * S(t * 3)), w = S(t * (f || 9)) * 0.35 * walk; set('head', 0.02 * S(t * 1.7) + 0.05 * talk * S(t * 8), look, 0.03 * S(t * 1.1));
    set('armL', -w, 0, -b - (wave === 'armL' ? up * talk * g : 0.10 * talk * g)); set('armR', w, 0, b + (wave === 'armR' ? up * talk * g : 0.10 * talk * g)); set('tail', 0.08 * S(t * 2), 0.18 * S(t * 2.2) + 0.12 * walk * S(t * 9), 0); if (idle) idle(set, t, talk, walk); return { y, rx: 0.03 * walk, s: 1 + 0.008 * S(t * 1.7) };
  };
  const pose = {
    // ── 광화문 ── 주민: { t, talk, walk, look }
    tiger: folk('armR', 0.55), magpie: folk('armR', 0.8, 11), crane: folk('armL', 0.55, 8),
    // 도깨비: hit 0~1 방망이를 치켜들었다(0.5까지) 내려쳐요
    goblin(set, { t = 0, walk = 0, hit = 0 }) { const y = legs(set, t, walk, 11, 0.6), h = cl(hit), a = h < 0.5 ? h * 2 : 1 - (h - 0.5) * 2.6; set('armL', -1.5 * a + 0.05 * S(t * 2), 0, -0.05 * S(t * 2)); set('armR', 0.25 * walk * S(t * 11), 0, 0.05 * S(t * 2)); set('head', 0.03 * S(t * 2) - 0.12 * a, 0.06 * S(t * 1.3), 0.05 * S(t * 11) * walk); return { y: y + 0.10 * S(h * PI), rx: 0.05 * walk + 0.12 * (h > 0.5 ? S(h * PI) : -S(h * PI)), s: 1 + 0.012 * S(t * 2) }; },
    // 돌 해태 대장: walk 쿵쿵 걷기, hit 0~1 앞발 들어 내려찍기, hurt 0~1 맞음
    haetae(set, { t = 0, walk = 0, hit = 0, hurt = 0 }) { const w = t * 6, k = 0.30 * walk, h = cl(hit), up = S(Math.min(1, h * 1.25) * PI); set('legFL', S(w) * k - 0.75 * up, 0, 0); set('legFR', S(w + PI) * k - 0.75 * up, 0, 0); set('legBL', S(w + PI) * k + 0.22 * up, 0, 0); set('legBR', S(w) * k + 0.22 * up, 0, 0); set('head', 0.02 * S(t * 1.6) + 0.10 * up, 0.05 * S(t * 0.9), 0.10 * cl(hurt) * S(t * 40)); set('tail', 0.05 * S(t * 2), 0.14 * S(t * 2.2), 0); set('bell', 0.10 * S(t * 3) + 0.25 * walk * S(w * 2), 0, 0.15 * walk * S(w)); return { y: Math.abs(S(w)) * 0.03 * walk + 0.10 * up, rx: -0.22 * up, s: 1 + 0.006 * S(t * 1.6) }; }
  };
  if (window.OXFolk) Object.assign(window.OXFolk.pose, pose); if (window.OXMob) for (const k in pose) if (!window.OXMob.pose[k]) window.OXMob.pose[k] = pose[k];
})();
