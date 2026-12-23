// 알파카 OX 퀴즈: 동물마다 다른 걸음걸이 (walk.js)
// 발은 땅을 디딘 동안 제자리에 붙어 있고(움직인 거리로 걸음을 셈), 몸은 동물마다 다르게 흔들려요.
// 쓰는 법은 README.md. game.js보다 먼저, three.js보다 뒤에 불러와요.
(function (W) {
  'use strict';
  const T3 = W.THREE, PI2 = Math.PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max;
  const HIP = [2, 3, 4, 5], FOOT = [10, 11, 12, 13]; // 앞왼, 앞오, 뒤왼, 뒤오
  // off: 발마다 땅을 디디는 때(0~1), S: 디딘 채 뒤로 가는 길이, h: 발 드는 높이, C: 1초에 몇 걸음 바퀴(빠르면 보폭이 늘어요)
  // body(p, o): 한 바퀴 p(0~1)에서 몸·머리·꼬리. s=sin, c=cos, c2=cos 두 배
  const TROT = [0, 0.5, 0.5, 0], PACE = [0, 0.5, 0, 0.5];
  const GAIT = {
    // 알파카: 통통 튀며 고개를 끄덕끄덕, 왼쪽·오른쪽 다리끼리(라마·낙타의 실제 걸음)
    alpaca: { off: [0, 0.5, 0.92, 0.42], S: 0.3, h: 0.13, C: 4.4, pitch: 0.32, py: 0.35, body(o, s, c, c2, s2) { o.y = 0.055 * (1 - c2) / 2; o.x = 0.018 * c; o.rz = -0.035 * c; o.rx = 0.03 * s2 + 0.03; o.hx = -0.11 * s2 - 0.02; o.hz = 0.02 * c; o.tx = 0.18 * s2; o.ty = 0.25 * s; o.py = 0.05 * s; } },
    // 고양이: 엉덩이를 살랑이며 사뿐사뿐, 머리는 흔들리지 않게
    cat: { off: [0.04, 0.54, 0.5, 0], S: 0.22, h: 0.075, C: 4.4, pitch: 0.24, py: 0.25, body(o, s, c, c2, s2) { o.y = 0.03 * (1 - c2) / 2; o.rz = -0.03 * c; o.ry = 0.05 * s; o.hx = -0.02 * s2; o.hy = -0.05 * s; o.hz = 0.03 * c; o.py = -0.16 * s; o.pz = 0.04 * c; o.ty = 0.3 * s; o.tx = 0.1 + 0.06 * s2; o.t2y = 0.35 * sin2(s, c, 0.9); } },
    // 비숑: 짧은 다리로 신나게 통통, 꼬리는 쉴 새 없이
    bichon: { off: TROT, S: 0.24, h: 0.1, C: 4.4, pitch: 0.24, py: 0.3, body(o, s, c, c2, s2) { o.y = 0.075 * (1 - c2) / 2; o.rz = -0.05 * c; o.rx = 0.04 * s2; o.hx = 0.05 * s2 - 0.03; o.hz = 0.05 * s; o.ty = 0.55 * s2; o.py = 0.06 * s; } },
    // 도마뱀: 배를 낮추고 몸을 좌우로 휘며
    lizard: { off: TROT, S: 0.28, h: 0.055, C: 4.4, pitch: 0.165, py: 0.15, body(o, s, c, c2, s2) { o.y = -0.012 + 0.012 * (1 - c2) / 2; o.ry = 0.17 * s; o.rz = -0.03 * c; o.hy = -0.13 * s; o.hz = 0.03 * c; o.py = -0.42 * s; o.ty = -0.3 * sin2(s, c, 0.6); o.t2y = -0.25 * sin2(s, c, 1.3); o.t3y = -0.25 * sin2(s, c, 2); } },
    // 여우: 가볍고 길게, 큰 꼬리가 뒤로 물결치듯
    fox: { off: [0.06, 0.56, 0.5, 0], S: 0.26, h: 0.1, C: 4.4, pitch: 0.32, py: 0.3, body(o, s, c, c2, s2) { o.y = 0.055 * (1 - c2) / 2; o.rx = 0.05 + 0.025 * s2; o.rz = -0.025 * c; o.hx = -0.06 - 0.04 * s2; o.py = -0.08 * s; o.tx = 0.12 + 0.12 * sin2(s2, c2, 0.8); o.ty = 0.16 * s; o.t2x = 0.14 * sin2(s2, c2, 1.8); o.t2y = 0.22 * sin2(s, c, 0.9); } },
    // 늑대: 뒷발로 박차고 앞발로 받는 달리기, 몸이 앞뒤로 넘실
    wolf: { off: [0.58, 0.46, 0, 0.1], S: 0.32, h: 0.13, C: 4.4, pitch: 0.36, py: 0.45, body(o, s, c, c2, s2) { o.y = 0.05 * (1 - c2) / 2 + 0.02; o.rx = -0.1 * c + 0.02; o.hx = 0.09 * c; o.rz = 0.02 * s; o.px = 0.09 * c; o.tx = 0.35 + 0.15 * sin2(c, -s, 0.8); o.t2x = 0.15 * sin2(c, -s, 1.6); o.ty = 0.08 * s; } },
    // 낙타: 같은 쪽 다리끼리 느긋하게, 몸이 좌우로 출렁이고 긴 목이 앞뒤로
    camel: { off: [0, 0.5, 0.94, 0.44], S: 0.34, h: 0.12, C: 3.6, pitch: 0.32, py: 0.5, body(o, s, c, c2, s2) { o.y = 0.045 * (1 - c2) / 2; o.x = 0.035 * c; o.rz = -0.075 * c; o.rx = 0.03 * s2; o.hx = -0.14 * s2 + 0.02; o.hz = 0.06 * c; o.hy = 0.03 * s; o.pz = 0.03 * c; o.py = 0.05 * s; o.tx = 0.2 * s2; o.tz = 0.25 * s; } },
    // 거북이: 한 발씩 묵직하게, 등껍질이 뒤뚱
    turtle: { off: [0, 0.5, 0.75, 0.25], S: 0.24, h: 0.07, C: 2.6, pitch: 0.16, py: 0.3, body(o, s, c, c2, s2) { o.y = 0.014 * (1 - c2) / 2; o.x = 0.022 * c; o.rz = -0.085 * c; o.ry = 0.06 * s; o.rx = 0.02 * s2; o.hx = 0.1 * s2; o.hz = 0.075 * c; o.hy = -0.05 * s; o.ty = 0.5 * s; } },
    // 펭귄: 두 발로 뒤뚱뒤뚱, 날개는 옆으로 벌려 균형
    penguin: { off: [0, 0, 0, 0.5], S: 0.2, h: 0.05, C: 4.4, pitch: 0.2, py: 0.05, wing: 1, body(o, s, c, c2, s2) { o.y = 0.035 * (1 - c2) / 2; o.x = 0.03 * c; o.rz = -0.17 * c; o.ry = 0.13 * s; o.rx = 0.03; o.hz = 0.1 * c; o.hy = -0.07 * s; o.wz = 0.42 + 0.12 * c2; o.ty = 0.35 * s; } },
    // 뱁새: 고개를 콕콕 하며 종종종, 꼬리를 까딱
    bird: { off: [0, 0, 0, 0.5], S: 0.2, h: 0.05, C: 4.4, pitch: 0.2, py: 0.1, wing: 1, body(o, s, c, c2, s2) { o.y = 0.05 * (1 - c2) / 2; o.rz = -0.06 * c; o.rx = 0.07 + 0.03 * s2; o.hx = 0.07 * sin2(s2, c2, 0.7) - 0.05; o.hz = 0.03 * c; o.wz = 0.16 + 0.12 * c2; o.tx = 0.3 * sin2(s2, c2, 1); o.ty = 0.15 * s; } },
    // 두더지: 둥근 몸을 좌우로 굴리며 앞발로 허우적
    mole: { off: [0, 0, 0, 0.5], S: 0.2, h: 0.05, C: 4.4, pitch: 0.2, py: 0.05, body(o, s, c, c2, s2) { o.y = 0.03 * (1 - c2) / 2; o.x = 0.02 * c; o.rz = -0.1 * c; o.ry = 0.1 * s; o.rx = 0.05; o.al = -0.3 - 0.35 * s; o.ar = -0.3 + 0.35 * s; o.hx = 0.04 * s2; o.ty = 0.4 * s; } },
    // 다람쥐: 몸을 숙이고 쪼르르, 큰 꼬리가 물결
    squirrel: { off: [0, 0, 0, 0.5], S: 0.24, h: 0.07, C: 4.4, pitch: 0.3, py: 0.1, body(o, s, c, c2, s2) { o.y = 0.045 * (1 - c2) / 2; o.rx = 0.16 + 0.025 * s2; o.rz = -0.05 * c; o.ry = 0.05 * s; o.hx = -0.14 - 0.03 * s2; o.al = -0.15 - 0.3 * s; o.ar = -0.15 + 0.3 * s; o.tx = -0.1 + 0.07 * sin2(s2, c2, 0.8); o.ty = 0.1 * s; o.t2x = 0.16 * sin2(s2, c2, 1.8); o.t2y = 0.2 * sin2(s, c, 1); } },
    // 토끼: 뒷발로 차고 앞발로 받으며 깡충, 귀가 뒤로 휘날림
    rabbit: { hopper: 1, long: 0.5, hang: 1, ext: 0.05, off: [0, 0, 0, 0], S: 0.2, over: 0.35, h: 0.03, C: 4.4, dmax: 0.16, pitch: -0.12, py: 0.3, body(o, s, c, c2, s2, p) { const f = sin(Math.PI * p); o.y = 0.2 * f - 0.03 * dip(c); o.rx = -0.2 * s; o.hx = 0.12 * s; o.px = -0.16 * c - 0.02; o.ex = -0.35 * f - 0.25 * sin2(s, c, 0.9); o.tx = 0.2 * s; } },
    // 캥거루: 두 발로 높이 껑충, 꼬리가 위아래로 균형
    kangaroo: { hopper: 1, long: 0.5, hang: 0.8, ext: 0.09, off: [0, 0, 0, 0], S: 0.4, h: 0.05, C: 4.4, dmax: 0.16, pitch: 0.55, py: 0.45, body(o, s, c, c2, s2, p) { const f = sin(Math.PI * p); o.y = 0.27 * f - 0.05 * dip(c); o.rx = 0.12 - 0.1 * s + 0.05 * c; o.hx = -0.1 + 0.08 * s; o.al = o.ar = -0.25 - 0.2 * s; o.tx = 0.2 + 0.28 * sin2(s, c, 0.4); o.t2x = 0.3 * sin2(s, c, 1.3); o.ex = -0.12 - 0.18 * sin2(s, c, 0.9); } },
  };
  const dip = c => { const q = max(0, c); return q * q * q * q * q * q; }; // 땅에 닿을 때 살짝 웅크리기
  function sin2(s, c, lag) { return s * cos(lag) - c * sin(lag); } // sin(각 - lag): 뒤따라 오는 흔들림
  const O = { x: 0, y: 0, rx: 0, ry: 0, rz: 0, hx: 0, hy: 0, hz: 0, px: 0, py: 0, pz: 0, tx: 0, ty: 0, tz: 0, t2x: 0, t2y: 0, t3y: 0, wz: 0, wx: 0, al: 0, ar: 0, ex: 0 }, KEYS = Object.keys(O);
  const F = { a: 0, y: 0, r: 0 }; // 발: 앞뒤 자리(움직이는 쪽 +), 높이, 발끝 기울기
  function foot(u, rate, G, S, d) { // u: 디딤 가운데에서 지난 만큼(-0.5~0.5)
    u -= Math.round(u);
    if (abs(u) <= d) { F.a = -u / rate; F.y = 0; F.r = 0; F.sw = 0; return; }
    const t = (u > 0 ? u - d : u + 1 - d) / (1 - 2 * d), t2 = t * t, t3 = t2 * t, m = -(G.over || 0.85) * S; // 들어서 앞으로: 끝 속도를 땅과 비슷하게
    F.a = (2 * t3 - 3 * t2 + 1) * (-S / 2) + (t3 - 2 * t2 + t) * m + (-2 * t3 + 3 * t2) * (S / 2) + (t3 - t2) * m;
    const l = sin(Math.PI * Math.pow(t, 0.85)); F.y = G.h * l; F.sw = l;
    F.r = G.pitch * (t < 0.6 ? sin(t / 0.6 * Math.PI) : -0.45 * sin((t - 0.6) / 0.4 * Math.PI));
  }
  const _q = new T3.Quaternion(), _q2 = new T3.Quaternion(), _qi = new T3.Quaternion(), _qh = new T3.Quaternion(), _v = new T3.Vector3(), _d0 = new T3.Vector3(), _d = new T3.Vector3(), _e = new T3.Euler(), _p = new T3.Vector3(), _ax = new T3.Vector3();
  function has(ms) { return !!(ms && ms.gait); }
  // 캐릭터를 만들 때 한 번: root와 pose 사이에 걸음 흔들림을 맡는 칸을 하나 넣어요(기술·춤이 쓰는 pose는 그대로)
  function setup(ms, rig) {
    if (!rig || rig.v !== 2 || !GAIT[ms.sp]) return;
    const g = new T3.Group(); ms.root.add(g); g.add(ms.pose);
    for (const b of ms.bones) b.userData.r = new T3.Vector3();
    ms.gait = { g, G: GAIT[ms.sp], rig, p: 0, w: 0, v: 0, lx: 0, lz: 1, idle: 9, busy: 0, x: null, z: null, hop: 0, n: 0 };
  }
  // 자리를 옮긴 바로 뒤: 움직인 거리만큼 걸음을 진행. moving이 아니면 천천히 서요
  function track(e, ms, dt, moving) {
    const A = ms.gait; if (!A) return;
    const k = ms.root.scale.x || 1, dx = A.x == null ? 0 : e.rx - A.x, dz = A.x == null ? 0 : e.rz - A.z, dist = Math.hypot(dx, dz); A.x = e.rx; A.z = e.rz;
    const G = A.G, tele = dist > 2.5 * k;
    if (dist > 1e-4 && !tele && moving !== false) {
      const v = dist / Math.max(dt, 1e-3) / k; A.v = A.idle > 0.25 ? v : max(v, A.v + (v - A.v) * min(1, dt * 6)); A.idle = 0;
      const r = ms.root.rotation.y, lx = (dx * cos(r) - dz * sin(r)) / dist, lz = (dx * sin(r) + dz * cos(r)) / dist, q = min(1, dt * 25); A.lx += (lx - A.lx) * q; A.lz += (lz - A.lz) * q;
      if (G.hopper) { // 깡충: 첫 걸음은 한 칸에 한 번, 계속 가면 두 칸에 한 번
        if (A.p === 0 || !A.rate) A.rate = A.n > 0 ? G.long : 1;
        const p = A.p + dist / k * A.rate; if (p >= 0.999) { A.n++; A.rate = A.v > 13 ? G.long / 2 : G.long; A.p = p > 1.02 ? p - 1 : 0; } else A.p = p;
      } else { A.rate = Math.pow(2, Math.round(Math.log2(max(0.2, min(2, G.C / max(A.v, 0.5)))))); A.p = (A.p + dist / k * A.rate) % 1; }
    } else A.idle += dt;
    const on = A.idle < 0.045 ? 1 : 0; A.w += (on - A.w) * (1 - Math.exp(-dt * (on ? 34 : 15))); if (!on && A.w < 0.02) { A.w = 0; A.p = 0; A.n = 0; }
  }
  // 뼈 자세를 정한 뒤(animRig 다음): 걸음을 더해요. busy: 기술·춤·점프처럼 다른 동작 중
  function pose(e, ms, dt, now, busy) {
    const A = ms.gait; if (!A) return; const b = ms.bones, G = A.G, g = A.g; if (e.frozen) { g.position.y *= 0.8; return; } // 얼음: 그 자세 그대로, 떠 있던 만큼만 내려와요
    A.busy += ((busy ? 1 : 0) - A.busy) * min(1, dt * (busy ? 30 : 12)); const w = A.w * (1 - A.busy);
    if (w < 0.004) { if (A.was) { A.was = false; g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); if (b[9]) b[9].quaternion.identity(); for (let i = 0; i < 4; i++) { const f = b[FOOT[i]]; if (b[HIP[i]].userData.y0 != null) b[HIP[i]].position.y = b[HIP[i]].userData.y0; if (f && f.userData.rest) { f.position.fromArray(f.userData.rest); f.quaternion.identity(); } } for (let i = 14; i < b.length; i++) b[i].quaternion.identity(); } return; }
    A.was = true;
    const p = A.p, a = p * PI2, s = sin(a), c = cos(a); for (const k of KEYS) O[k] = 0; G.body(O, s, c, 2 * c * c - 1, 2 * s * c, p, A);
    g.rotation.set(O.rx * w, O.ry * w, O.rz * w); _v.set(0, G.py, 0); _p.copy(_v).applyQuaternion(g.quaternion); g.position.set(_v.x - _p.x + O.x * w, _v.y - _p.y + O.y * w, _v.z - _p.z); // 몸 가운데(py)를 축으로
    const add = (i, x, y, z) => { if (b[i]) { _q.setFromEuler(_e.set(x * w, y * w, z * w)); b[i].quaternion.multiply(_q); } };
    add(1, O.hx, O.hy, O.hz); add(6, O.tx, O.ty, O.tz); if (b[7] && G.wing) { add(7, O.wx, 0, O.wz); add(8, O.wx, 0, -O.wz); }
    if (O.al || O.ar) { add(2, O.al, 0, 0); add(3, O.ar, 0, 0); } // 앞발을 팔처럼 쓰는 동물
    if (b[14]) b[14].quaternion.setFromEuler(_e.set(O.t2x * w, O.t2y * w, 0)); if (b[15]) b[15].quaternion.setFromEuler(_e.set(0, O.t3y * w, 0));
    if (b[16]) { b[16].quaternion.setFromEuler(_e.set(O.ex * w, 0, 0)); b[17].quaternion.copy(b[16].quaternion); }
    const H = b[9]; if (H) H.quaternion.setFromEuler(_e.set(O.px * w, O.py * w, O.pz * w));
    // 발: 땅 위의 자리를 정하고, 몸이 기울어도 그 자리에 닿게 다리를 맞춰요
    if (b.length <= 10) return;
    const rate = A.rate || 1, d = min(G.dmax || 0.3, G.S * rate / 2), S = 2 * d / rate, L = Math.hypot(A.lx, A.lz) || 1, dx = A.lx / L, dz = A.lz / L; _qi.copy(g.quaternion).invert();
    for (let i = 0; i < 4; i++) { const hb = b[HIP[i]], fb = b[FOOT[i]]; if (!fb || !fb.userData.rest) continue; const rest = fb.userData.rest, hp = hb.userData.piv;
      foot(p - G.off[i], rate, G, S, d);
      _v.set(hp.x + rest[0] + F.a * dx * w, hp.y + rest[1] + (F.y + F.sw * max(0, O.y)) * w, hp.z + rest[2] + F.a * dz * w); // 땅 기준 자리
      _v.sub(g.position).applyQuaternion(_qi); _qh.identity(); // 몸 기준으로
      if (H && i > 1) { _qh.copy(H.quaternion).invert(); _v.sub(H.position).applyQuaternion(_qh).add(H.position); }
      if (G.hang && F.sw > 0) { const q = min(1, F.sw * 1.6) * G.hang; _v.x += (hp.x + rest[0] + F.a * dx * w - _v.x) * q; _v.y += (hp.y + rest[1] + (F.y - G.ext * F.sw) * w - _v.y) * q; _v.z += (hp.z + rest[2] + F.a * dz * w - _v.z) * q; } // 깡충: 뜬 동안 발은 몸에 매달려 따라가요
      _d0.fromArray(rest); _d.copy(_v).sub(hp); // 엉덩이에서 발목까지
      const up = max(0, _d.y - _d0.y) * (G.tuck || 0.6); hb.position.y = hb.userData.y0 + up; _d.y -= up; // 든 만큼 다리도 몸속으로 살짝 당겨서 발목이 접히지 않게
      _q.setFromUnitVectors(_ax.copy(_d0).normalize(), _p.copy(_d).normalize()); hb.quaternion.multiply(_q);
      _q2.copy(hb.quaternion).invert(); fb.position.copy(_d).applyQuaternion(_q2);
      fb.quaternion.copy(_q2).multiply(_qh).multiply(_qi); // 디딘 발바닥은 늘 땅과 나란히
      if (F.sw > 0) { _q2.setFromAxisAngle(_ax.set(dz, 0, -dx), F.r * w); fb.quaternion.slerp(_q2, min(1, F.sw * 1.3) * 0.85); } // 든 발은 다리를 따라 기울며 발끝만 살짝
    }
  }
  
  // 뼈대 만들기: 새 glb(rig.v 2)는 부모가 있는 뼈. 옛 glb면 null을 돌려줘서 게임이 하던 대로 해요
  function bones(rig) {
    if (!rig || rig.v !== 2) return null;
    const P = rig.pivots, bs = P.map(() => new T3.Bone()), inv = P.map(q => new T3.Matrix4().makeTranslation(-q[0], -q[1], -q[2]));
    P.forEach((q, i) => { const b = bs[i], pa = rig.parents[i]; if (i === 0) return; const o = pa > 0 ? P[pa] : [0, 0, 0]; b.position.set(q[0] - o[0], q[1] - o[1], q[2] - o[2]); b.userData.y0 = b.position.y; b.userData.piv = new T3.Vector3(q[0], q[1], q[2]); if (i > 9 && i < 14 && rig.has.includes(i)) b.userData.rest = b.position.toArray(); bs[pa].add(b); });
    return { bones: bs, inv };
  }
  W.OXWalk = { setup, track, pose, bones, has, GAIT };
})(typeof window !== 'undefined' ? window : globalThis);
