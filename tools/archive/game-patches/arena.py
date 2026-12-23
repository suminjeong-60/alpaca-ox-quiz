import sys
g, h = sys.argv[1], sys.argv[2]
s = open(g, encoding='utf-8').read()
def rep(a, b, cnt=1):
    global s
    assert s.count(a) == cnt, (a[:70], s.count(a))
    s = s.replace(a, b)

# --- 기본 풍경을 테마에 따라 숨길 수 있게 ---
rep("scene.add(flat(500, 500, lam('#7cc95a'), 0, -0.05, 0));",
    "const groundM = flat(500, 500, lam('#7cc95a'), 0, -0.05, 0); scene.add(groundM);\nconst decoL = []; function addDeco(o) { scene.add(o); decoL.push(o); return o; } // 기본 목장(대기실) 풍경: 경기장 테마에선 숨겨요")
rep("scene.add(track);", "addDeco(track);")
rep("scene.add(new THREE.LineLoop(", "addDeco(new THREE.LineLoop(")
rep("m.position.set(-14.3 + i * 2.2, 0.3 + r * 0.65, side * (11.2 + r * 1.15)); scene.add(m);", "m.position.set(-14.3 + i * 2.2, 0.3 + r * 0.65, side * (11.2 + r * 1.15)); addDeco(m);")
rep("t.position.set(x, 0, z); scene.add(t);", "t.position.set(x, 0, z); addDeco(t);")
rep("h.scale.y = 0.55; scene.add(h); }", "h.scale.y = 0.55; addDeco(h); }")

# --- 경기장 테마(배경 그림, 바닥색) ---
a = s.index("const clouds = []; const cMat")
b = s.index("\n", a) + 1
s = s[:b] + r'''// ---------- 경기장 테마 ----------
const ARENAS = {
  jungle: { n: '정글', sky: '#a9d98a', ground: '#e8b784', tip: '먹구름에서 번개가 떨어져요. 맞으면 3초 동안 못 움직여요' },
  sea: { n: '심해', sky: '#52ced7', ground: '#f0c9b6', clouds: false, tip: '물기둥이 옆에서 쓸고 지나가요. 맞으면 3초 마비에 1칸 밀려나요' },
  desert: { n: '사막', sky: '#f4b19a', ground: '#f0b176', tip: '오아시스가 생겼다 사라져요. 밟으면 3초 마비예요' },
  cave: { n: '동굴', sky: '#6f6796', ground: '#e9bb93', clouds: false, tip: '블랙홀에 들어가면 다른 블랙홀로 나오고 3초 동안 느려져요' },
  beach: { n: '바닷가', sky: '#8fd3f5', ground: '#f0c592', tip: '햇빛이 내리쬐는 곳을 지나가면 5초 동안 느려져요' },
  gate: { n: '광화문', sky: '#8cc9f4', ground: '#ebc09c', tip: '독수리가 한 명을 낚아채 9×9칸 안 아무 데나 떨어뜨려요' },
  cyber: { n: '사이버펑크', sky: '#8c9ad6', ground: '#e3a996', tip: '인형뽑기 집게가 한 명을 집어 9×9칸 안 아무 데나 내려놓아요' },
};
const ARENA_KEYS = Object.keys(ARENAS); let arena = ''; // '' = 기본 목장(대기실)
const BD_R = 40, BD_A = 1.75, BD_H = BD_R * BD_A / 5.8; // 운동장 뒤로 둥글게 두른 배경 그림
const backdrop = new THREE.Mesh(new THREE.CylinderGeometry(BD_R, BD_R, BD_H, 48, 1, true, Math.PI - BD_A / 2, BD_A), new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.BackSide, fog: false }));
backdrop.position.set(0, BD_H / 2 - 0.3, BD_R - 11); backdrop.visible = false; scene.add(backdrop);
const arenaTexs = {};
function arenaTex(k) {
  if (arenaTexs[k]) return arenaTexs[k];
  const t = new THREE.TextureLoader().load('arena-' + k + '.jpg', () => { t.ok = true; if (arena === k) applyArena(k); });
  t.repeat.set(-1, 1); t.offset.set(1, 0); // 원통 안쪽에서 보면 좌우가 뒤집혀서 되돌려요
  return (arenaTexs[k] = t);
}
function applyArena(k) {
  const A = ARENAS[k] || null; arena = A ? k : '';
  for (const o of decoL) o.visible = !A;
  for (const c of clouds) c.visible = !A || A.clouds !== false;
  groundM.material.color.set(A ? A.ground : '#7cc95a'); scene.background.set(A ? A.sky : '#9fdcff'); scene.fog.color.set(A ? A.sky : '#9fdcff');
  railMat.color.set(A ? '#d8a46a' : '#ffffff');
  backdrop.visible = !!A;
  if (A) { const t = arenaTex(k), mt = backdrop.material; if (t.ok) { mt.map = t; mt.color.set('#ffffff'); } else { mt.map = null; mt.color.set(A.sky); } mt.needsUpdate = true; }
}
function preloadArenas() { for (const k of ARENA_KEYS) arenaTex(k); }
''' + s[b:]

# --- 효과 ---
a = s.index("\nlet bannerT = 0;")
s = s[:a] + r'''
// ---------- 경기장 효과 (정글은 위의 먹구름 번개) ----------
const AF_BAN = 3, AF_WARN = 0.6, SUN_SLOW = 5, HOLE_SLOW = 3, GRAB_D = 3.2, GRAB_LIFT = 4.2;
function afNew() { return { spout: null, oases: [], holes: [], suns: [], grabs: [] }; }
let af = afNew();
function boxCell(k, m = 1) { const [x0, y0, n] = fieldBox(k); return [x0 + Math.floor(Math.random() * (n - m + 1)), y0 + Math.floor(Math.random() * (n - m + 1))]; }
function planArena() { // 방장: 답 고르기가 시작될 때 이번 문제의 효과를 정해요
  af = afNew(); if (mode === 'client') return;
  if (arena === 'sea') { // 물기둥: 왼쪽이나 오른쪽 밖에서 들어와 반대쪽 밖으로, 위·가운데·아래 3칸이 들쭉날쭉
    const dir = Math.random() < 0.5 ? 1 : -1, cys = []; let cy = 1 + Math.floor(Math.random() * (H - 2));
    for (let i = 0; i < W + 6; i++) { cys.push(cy); cy = Math.max(1, Math.min(H - 2, cy + pick([-1, 0, 0, 1]))); }
    af.spout = { dir, t0: 0.4, d: 8.6, cys, hit: new Set() };
  } else if (arena === 'desert') { for (const t0 of [0.3, 5]) for (const k of ['O', 'X']) { const [x, y] = boxCell(k, 2); af.oases.push({ x, y, t0, d: 4.4, hit: new Set() }); } }
  else if (arena === 'cave') { for (const k of ['O', 'X']) { let c, n = 0; do c = boxCell(k); while ((occ[c[1] * W + c[0]] >= 0 || chestAt(c[0], c[1])) && n++ < 60); af.holes.push({ x: c[0], y: c[1] }); } }
  else if (arena === 'beach') { for (const t0 of [0.3, 5]) { const [x, y] = boxCell(Math.random() < 0.5 ? 'O' : 'X', 3); af.suns.push({ x, y, t0, d: 4.5, hit: new Set() }); } }
  else if (arena === 'gate' || arena === 'cyber') af.grabs = [rnd(0.6, 2.8), rnd(3.4, ANSWER - GRAB_D - 0.4)].map(t0 => ({ t0, done: false }));
  if (mode === 'host' && net) net.all({ t: 'afx', sp: af.spout && [af.spout.dir, af.spout.t0, af.spout.d, af.spout.cys], oa: af.oases.map(o => [o.x, o.y, o.t0, o.d]), ho: af.holes.map(o => [o.x, o.y]), su: af.suns.map(o => [o.x, o.y, o.t0, o.d]) });
}
function afFromMsg(m) { // 손님: 방장이 정한 효과를 그리기만 해요
  af = afNew(); const num = v => +v || 0, L = v => Array.isArray(v) ? v.filter(Array.isArray) : [];
  if (Array.isArray(m.sp) && Array.isArray(m.sp[3])) af.spout = { dir: m.sp[0] < 0 ? -1 : 1, t0: num(m.sp[1]), d: Math.max(1, num(m.sp[2])), cys: m.sp[3].slice(0, W + 6).map(v => Math.max(1, Math.min(H - 2, v | 0))), hit: new Set() };
  af.oases = L(m.oa).slice(0, 8).map(a => ({ x: a[0] | 0, y: a[1] | 0, t0: num(a[2]), d: num(a[3]), hit: new Set() }));
  af.holes = L(m.ho).slice(0, 2).map(a => ({ x: a[0] | 0, y: a[1] | 0 }));
  af.suns = L(m.su).slice(0, 4).map(a => ({ x: a[0] | 0, y: a[1] | 0, t0: num(a[2]), d: num(a[3]), hit: new Set() }));
}
const spoutX = S => { const u = (pt - S.t0) / S.d; return S.dir > 0 ? -2.5 + (W + 4) * u : W + 1.5 - (W + 4) * u; };
const inBox = (e, x, y, w, h) => e.gx < x + w && e.gx + e.size > x && e.gy < y + h && e.gy + e.size > y;
const afOk = e => e.alive && !e.under && !e.fly && !(e.ride >= 0) && !e.rideC;
function pushChain(e, dx, dy) { // e를 1칸 밀어요. 그 칸에 누가 있으면 줄줄이 함께 1칸씩
  const line = [e]; let x = e.gx + dx, y = e.gy + dy;
  for (;;) {
    if (x < 0 || y < 0 || x >= W || y >= H) return false;
    const o = occ[y * W + x], t = o >= 0 ? ents[o] : null, c = t ? null : chestAtC(x, y);
    if (!t && !c) break;
    if (t) { if (t === e || t.size !== 1 || !t.alive || t.shield || t.frozen || t.fly) return false; line.push(t); } else line.push({ chest: c });
    x += dx; y += dy;
  }
  for (let i = line.length - 1; i >= 0; i--) { const t = line[i]; if (t.chest) { t.chest.x += dx; t.chest.y += dy; t.chest.shake = 0.3; continue; }
    const fx = t.rx, fz = t.rz; place(t, t.gx + dx, t.gy + dy); t.jump = { fx, fz, t: 0, d: 0.3, h: 0.5 }; t.jc = (t.jc || 0) + 1; }
  return true;
}
function spoutHit(e) { // 물기둥: 3초 마비 + 무작위 1칸 밀림(밀린 자리의 캐릭터들은 마비 없이 같이 밀려요)
  if (e.shield || e.frozen) { e.knock = 0.3; return; }
  e.spitBan = Math.max(e.spitBan || 0, AF_BAN); e.banBy = '물기둥'; e.knock = 0.3;
  if (e.size === 1) for (const [dx, dy] of shuffle([[1, 0], [-1, 0], [0, 1], [0, -1]])) if (pushChain(e, dx, dy)) break;
  if (e.human) say(e, '물기둥에 휩쓸렸어요!<br>3초 동안 모든 기술과 점프를 못 해요', 1.5);
  if (e === me) beep(330, 0.35, 'sine', 0.06, 140);
}
function holeWarp(e, i) { // 블랙홀: 다른 블랙홀 옆으로 나오고 3초 느려져요
  const o = af.holes[1 - i]; let spot = null;
  for (const [dx, dy] of shuffle([[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]])) { const x = o.x + dx, y = o.y + dy; if (x >= 0 && y >= 0 && x < W && y < H && canPlace(e, x, y)) { spot = [x, y]; break; } }
  if (spot) e.holeIn = -1; else if (canPlace(e, o.x, o.y)) { spot = [o.x, o.y]; e.holeIn = 1 - i; } else { e.holeIn = i; return; }
  place(e, spot[0], spot[1]); e.jump = { fx: wx(o.x), fz: wz(o.y), t: 0, d: 0.35, h: 0.9 }; e.jc = (e.jc || 0) + 1; e.slow = Math.max(e.slow || 0, HOLE_SLOW);
  if (e.human) say(e, '블랙홀에 빨려 들어가 다른 블랙홀로 나왔어요!<br>3초 동안 느려져요', 1.4);
  if (e === me) beep(220, 0.35, 'sine', 0.06, 880);
}
function grabOne(k) { // 독수리(광화문)·인형뽑기 집게(사이버펑크): 한 명을 들어 원래 자리 9×9칸 안에 내려놓아요
  const L = ents.filter(e => afOk(e) && e.size === 1 && !e.jump && !e.shield && !e.frozen && !(e.leashBy >= 0) && !(e.leashOn >= 0));
  if (!L.length) return null; const e = pick(L);
  const tx = Math.max(0, Math.min(W - 1, e.gx + Math.floor(Math.random() * 9) - 4)), ty = Math.max(0, Math.min(H - 1, e.gy + Math.floor(Math.random() * 9) - 4));
  const spot = canPlace(e, tx, ty) ? [tx, ty] : freeCellNear(e, tx, ty, null); if (!spot) return null; // 떨어진 자리에 누가 있으면 튕겨서 가까운 빈자리로
  const fx = e.rx, fz = e.rz; place(e, spot[0], spot[1]); e.fly = { fx, fz, t: 0, d: GRAB_D, c: k, tx: wx(tx), tz: wz(ty) };
  if (mode === 'host' && net) net.all({ t: 'grab', i: e.id, k, x: tx, y: ty });
  sayAll(k === 'eagle' ? `독수리가 ${esc(e.name)}을(를) 낚아챘어요!` : `인형뽑기 집게가 ${esc(e.name)}을(를) 집었어요!`, 1.4);
  if (e === me) beep(660, 0.3, 'triangle', 0.06, 1200);
  return e;
}
function arenaTick() { // 방장 화면: 효과 판정
  if (phase !== 'answer' || mode === 'client') return;
  const S = af.spout;
  if (S && pt >= S.t0 && pt <= S.t0 + S.d) { const ci = Math.round(spoutX(S)), cy = S.cys[ci + 3];
    if (cy != null) for (const e of ents) { if (!afOk(e) || e.jump || S.hit.has(e.id) || !inBox(e, ci, cy - 1, 1, 3)) continue; S.hit.add(e.id); spoutHit(e); } }
  for (const o of af.oases) { if (pt < o.t0 + AF_WARN || pt > o.t0 + o.d) continue;
    for (const e of ents) { if (!afOk(e) || e.jump || o.hit.has(e.id) || !inBox(e, o.x, o.y, 2, 2)) continue; o.hit.add(e.id);
      if (e.shield) { e.knock = 0.2; continue; }
      e.spitBan = Math.max(e.spitBan || 0, AF_BAN); e.banBy = '오아시스'; e.knock = 0.25; if (e.human) say(e, '오아시스를 밟았어요!<br>3초 동안 모든 기술과 점프를 못 해요', 1.4); } }
  for (const o of af.suns) { if (pt < o.t0 + AF_WARN || pt > o.t0 + o.d) continue;
    for (const e of ents) { if (!afOk(e) || !inBox(e, o.x, o.y, 3, 3)) continue; e.slow = Math.max(e.slow || 0, SUN_SLOW);
      if (!o.hit.has(e.id)) { o.hit.add(e.id); if (e.human) say(e, '따가운 햇빛! 5초 동안 느려져요', 1.2); } } }
  if (af.holes.length === 2) for (const e of ents) { if (!afOk(e) || e.jump || e.size !== 1) continue; const i = af.holes.findIndex(o => o.x === e.gx && o.y === e.gy); if (i < 0) { e.holeIn = -1; continue; } if (e.holeIn !== i) holeWarp(e, i); }
  for (const G of af.grabs) if (!G.done && pt >= G.t0) { G.done = true; grabOne(arena === 'gate' ? 'eagle' : 'claw'); }
}
// 효과 그리기 (방장·손님 모두)
const sm3 = u => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
const basic = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o, depthWrite: o >= 1, side: THREE.DoubleSide });
let spoutObj = null;
function makeSpout() {
  const g = new THREE.Group(), outer = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 0.42, 4.6, 22, 8, true), basic('#7fe3ff', 0.45)), inner = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.25, 4.4, 18, 8, true), basic('#e9fbff', 0.5));
  outer.position.y = inner.position.y = 2.3; g.add(outer, inner);
  const foam = new THREE.Mesh(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), basic('#ffffff', 0.55)); foam.scale.set(0.55, 1, 1.55); foam.position.y = 0.04; g.add(foam);
  const drops = new THREE.Group(); for (let k = 0; k < 10; k++) { const d = new THREE.Mesh(SML, basic('#b9f1ff', 0.8)); d.scale.setScalar(0.07); d.userData.k = k; drops.add(d); } g.add(drops);
  g.visible = false; scene.add(g); return { g, outer, inner, drops };
}
const oasisObjs = [], holeObjs = [], sunObjs = [], carrierObjs = [];
function makeOasis() {
  const g = new THREE.Group();
  const sand = new THREE.Mesh(new THREE.CircleGeometry(1.02, 28).rotateX(-Math.PI / 2), basic('#ffe3a6', 0.95)); sand.position.y = 0.025;
  const water = new THREE.Mesh(new THREE.CircleGeometry(0.85, 28).rotateX(-Math.PI / 2), basic('#3ec9e6', 0.9)); water.position.y = 0.035;
  const shine = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.45, 24).rotateX(-Math.PI / 2), basic('#dffaff', 0.7)); shine.position.y = 0.04;
  const palm = new THREE.Group(), tr = new THREE.Mesh(CYL, lam('#a0703f')); tr.scale.set(0.06, 1.1, 0.06); tr.position.y = 0.55; palm.add(tr);
  for (let k = 0; k < 5; k++) { const lf = new THREE.Mesh(SML, lam('#3fb54a')); lf.scale.set(0.42, 0.05, 0.13); lf.position.set(Math.cos(k * 1.26) * 0.3, 1.08, Math.sin(k * 1.26) * 0.3); lf.rotation.y = -k * 1.26; lf.rotation.z = -0.35; palm.add(lf); }
  palm.position.set(0.72, 0, -0.72); g.add(sand, water, shine, palm); g.visible = false; scene.add(g); return { g, water, shine };
}
function makeHole() {
  const g = new THREE.Group(), disc = new THREE.Mesh(new THREE.CircleGeometry(0.46, 28).rotateX(-Math.PI / 2), basic('#0b0716')); disc.position.y = 0.03;
  const r1 = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.5, 28, 1, 0, Math.PI * 1.4).rotateX(-Math.PI / 2), basic('#b26bff', 0.9)), r2 = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.3, 24, 1, 0, Math.PI * 1.2).rotateX(-Math.PI / 2), basic('#ff7de9', 0.85));
  r1.position.y = 0.04; r2.position.y = 0.045; g.add(disc, r1, r2); g.visible = false; scene.add(g); return { g, r1, r2 };
}
function makeSun() {
  const g = new THREE.Group(), ball = new THREE.Mesh(SML, basic('#fff2a8')); ball.scale.setScalar(0.65); ball.position.y = 7.5;
  const halo = new THREE.Mesh(SML, basic('#ffd34d', 0.35)); halo.scale.setScalar(1.05); halo.position.y = 7.5;
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 2.05, 7.3, 4, 1, true).rotateY(Math.PI / 4), basic('#ffe066', 0.16)); beam.position.y = 3.7;
  const spot = new THREE.Mesh(new THREE.PlaneGeometry(3, 3).rotateX(-Math.PI / 2), basic('#ffb52e', 0.38)); spot.position.y = 0.035;
  g.add(ball, halo, beam, spot); g.visible = false; scene.add(g); return { g, ball, halo, beam, spot };
}
function makeCarrier(k) {
  const g = new THREE.Group(), parts = {};
  if (k === 'eagle') {
    const brown = lam('#6b4426'), white = lam('#fbf7ee'), gold = lam('#f2b632');
    const body = new THREE.Mesh(SML, brown); body.scale.set(0.3, 0.26, 0.5); g.add(body);
    const head = new THREE.Mesh(SML, white); head.scale.setScalar(0.19); head.position.set(0, 0.16, 0.48); g.add(head);
    const beak = new THREE.Mesh(CONE, gold); beak.scale.set(0.07, 0.16, 0.07); beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.13, 0.68); g.add(beak);
    const tail = new THREE.Mesh(SML, white); tail.scale.set(0.2, 0.05, 0.25); tail.position.set(0, 0.02, -0.55); g.add(tail);
    for (const s of [-1, 1]) { const w = new THREE.Group(), wm = new THREE.Mesh(SML, brown); wm.scale.set(0.75, 0.04, 0.28); wm.position.x = s * 0.7; w.add(wm); w.position.set(s * 0.2, 0.08, 0); g.add(w); parts[s < 0 ? 'wl' : 'wr'] = w; }
    for (const s of [-1, 1]) { const leg = new THREE.Mesh(CYL, gold); leg.scale.set(0.035, 0.3, 0.035); leg.position.set(s * 0.12, -0.32, 0.05); g.add(leg); }
  } else {
    const steel = new THREE.MeshLambertMaterial({ color: '#c9d2e3', emissive: '#22283a' }), neon = basic('#ff4fd8');
    const cable = new THREE.Mesh(CYL, lam('#59607a')); cable.scale.set(0.035, 1, 0.035); g.add(cable); parts.cable = cable;
    const hub = new THREE.Mesh(CYL, steel); hub.scale.set(0.3, 0.22, 0.3); hub.position.y = 0.35; g.add(hub);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.035, 8, 24).rotateX(Math.PI / 2), neon); ring.position.y = 0.3; g.add(ring);
    parts.fingers = [];
    for (let k = 0; k < 3; k++) { const f = new THREE.Group(), seg = new THREE.Mesh(CYL, steel); seg.scale.set(0.04, 0.55, 0.04); seg.position.y = -0.27; f.add(seg); f.position.set(Math.cos(k * 2.09) * 0.24, 0.25, Math.sin(k * 2.09) * 0.24); f.rotation.y = -k * 2.09; g.add(f); parts.fingers.push(f); }
  }
  g.visible = false; scene.add(g); return { g, k, ...parts };
}
function arenaDraw(now) {
  const on = phase === 'answer';
  const S = on ? af.spout : null, sa = S ? pt - S.t0 : -1;
  if (S && sa >= 0 && sa <= S.d) { const o = spoutObj || (spoutObj = makeSpout()), xg = spoutX(S), c0 = Math.floor(xg), f = xg - c0, ya = S.cys[Math.max(0, Math.min(S.cys.length - 1, c0 + 3))], yb = S.cys[Math.max(0, Math.min(S.cys.length - 1, c0 + 4))];
    o.g.visible = true; o.g.position.set(wx(xg), 0, wz(ya + (yb - ya) * sm3(f)));
    o.outer.rotation.y = now / 160; o.inner.rotation.y = -now / 110; o.outer.position.x = Math.sin(now / 230) * 0.15; o.inner.position.x = Math.sin(now / 170 + 1) * 0.1;
    for (const d of o.drops.children) { const u = (now / 700 + d.userData.k / 10) % 1, a = d.userData.k * 0.63 + now / 300; d.position.set(Math.cos(a) * (0.5 + u), 0.2 + u * 3.6, Math.sin(a) * (0.5 + u) * 1.2); }
  } else if (spoutObj) spoutObj.g.visible = false;
  const oa = on ? af.oases : [];
  for (let i = 0; i < Math.max(oa.length, oasisObjs.length); i++) { const o = oa[i], a = o ? pt - o.t0 : -1;
    if (!o || a < 0 || a > o.d) { if (oasisObjs[i]) oasisObjs[i].g.visible = false; continue; }
    const O = oasisObjs[i] || (oasisObjs[i] = makeOasis()), grow = sm3(a / AF_WARN) * (a > o.d - 0.3 ? sm3((o.d - a) / 0.3) : 1);
    O.g.visible = true; O.g.position.set(wx(o.x) + 0.5, 0, wz(o.y) + 0.5); O.g.scale.setScalar(Math.max(0.01, grow));
    O.water.material.opacity = a < AF_WARN ? 0.35 + 0.35 * Math.abs(Math.sin(now / 90)) : 0.9; O.shine.scale.setScalar(1 + 0.2 * Math.sin(now / 250)); }
  const ho = on ? af.holes : [];
  for (let i = 0; i < Math.max(ho.length, holeObjs.length); i++) { const o = ho[i]; if (!o) { if (holeObjs[i]) holeObjs[i].g.visible = false; continue; }
    const O = holeObjs[i] || (holeObjs[i] = makeHole()); O.g.visible = true; O.g.position.set(wx(o.x), 0, wz(o.y)); O.r1.rotation.y = now / 250; O.r2.rotation.y = -now / 160; O.g.scale.setScalar(1 + 0.06 * Math.sin(now / 200 + i)); }
  const su = on ? af.suns : [];
  for (let i = 0; i < Math.max(su.length, sunObjs.length); i++) { const o = su[i], a = o ? pt - o.t0 : -1;
    if (!o || a < 0 || a > o.d) { if (sunObjs[i]) sunObjs[i].g.visible = false; continue; }
    const O = sunObjs[i] || (sunObjs[i] = makeSun()), k = sm3(a / AF_WARN) * (a > o.d - 0.3 ? sm3((o.d - a) / 0.3) : 1);
    O.g.visible = true; O.g.position.set(wx(o.x) + 1, 0, wz(o.y) + 1); O.ball.position.y = O.halo.position.y = 7.5 + (1 - k) * 3;
    O.beam.material.opacity = 0.18 * k; O.spot.material.opacity = (a < AF_WARN ? 0.15 : 0.32 + 0.08 * Math.sin(now / 120)) * k; O.halo.scale.setScalar(1 + 0.12 * Math.sin(now / 200)); }
  let n = 0;
  for (const e of ents) { const F = e.fly; if (!F || !F.c || !e.mesh) continue;
    const O = carrierObjs[n] && carrierObjs[n].k === F.c ? carrierObjs[n] : (carrierObjs[n] && scene.remove(carrierObjs[n].g), carrierObjs[n] = makeCarrier(F.c)); n++;
    const a = F.t, rel = F.c === 'eagle' ? 2.4 : 2.9, top = (e.mesh.root.position.y || 0) + 1.05, P = new THREE.Vector3(e.rx, top, e.rz);
    if (a < 0.7) { const u = sm3(a / 0.7); P.set(e.rx + (F.c === 'eagle' ? 7 : 0) * (1 - u), top + 9 * (1 - u), e.rz - (F.c === 'eagle' ? 3 : 0) * (1 - u)); }
    else if (a > rel) { const u = a - rel; P.set(e.rx + (F.c === 'eagle' ? u * 7 : 0), (F.c === 'eagle' ? GRAB_LIFT + 1.05 : top) + u * 12, e.rz - (F.c === 'eagle' ? u * 3 : 0)); }
    O.g.visible = true; O.g.position.copy(P);
    if (F.c === 'eagle') { const dx = (F.tx != null ? F.tx : e.rx) - F.fx, dz = (F.tz != null ? F.tz : e.rz) - F.fz; O.g.rotation.y = Math.abs(dx) + Math.abs(dz) > 0.01 ? Math.atan2(dx, dz) : 0; const fl = Math.sin(now / 70) * 0.6; O.wl.rotation.z = fl; O.wr.rotation.z = -fl; }
    else { const len = Math.max(0.5, 16 - P.y); O.cable.scale.y = len; O.cable.position.y = 0.45 + len / 2; const open = a < 0.6 || a > rel ? 0.55 : 0.12; for (const f of O.fingers) f.rotation.z = open; O.g.rotation.y = now / 900; }
  }
  for (let i = n; i < carrierObjs.length; i++) if (carrierObjs[i]) carrierObjs[i].g.visible = false;
}
''' + s[a:]

# 정글에서만 먹구름 번개
rep("function planStorm() { // O·X 땅마다 먹구름 5개, 서로 다른 칸\n  storms = [];", "function planStorm() { // 정글 경기장: O·X 땅마다 먹구름 5개, 서로 다른 칸\n  storms = []; if (arena !== 'jungle') return;")
# 흐름 연결
rep("spitTick(dt); specialTick(dt); stormTick(); heartTick(); fearTick(dt);", "spitTick(dt); specialTick(dt); stormTick(); arenaTick(); heartTick(); fearTick(dt);")
rep("setPhase('answer'); planStorm();", "setPhase('answer'); planStorm(); planArena();")
rep("fxTick(dt); stormDraw(now); chestDraw(dt, now);", "fxTick(dt); stormDraw(now); arenaDraw(now); chestDraw(dt, now);")
rep("roundFx = {}; roundFirst = null; judgeStage = 0; setGold(null); storms = []; chests = [];", "roundFx = {}; roundFirst = null; judgeStage = 0; setGold(null); storms = []; af = afNew(); chests = [];")
rep("function newGame() {\n  const seatsH = mode === 'host' ? roster.filter(p => p.pid !== 'host') : [];",
    "function newGame() {\n  const seatsH = mode === 'host' ? roster.filter(p => p.pid !== 'host') : [];\n  applyArena(window.__oxArena && ARENAS[window.__oxArena] ? window.__oxArena : pick(ARENA_KEYS)); af = afNew(); // 경기장 7곳 중 무작위")
rep("tm: f.team || '' })), gm: gameMode });", "tm: f.team || '' })), gm: gameMode, ar: arena });")
rep("setPhase('intro'); sayAll(`${ents.length}마리 알파카 입장 완료!<br>문제가 나오면 O 땅이나 X 땅으로 달려가요`, 2.8);",
    "setPhase('intro'); sayAll(`${ents.length}마리 입장 완료! 이번 경기장은 <b>${ARENAS[arena].n}</b><br>${ARENAS[arena].tip}`, 3);")
rep("Q = m.qids.slice(0, ROUNDS).map(id => byId.get(id)).filter(Boolean); gameMode = m.gm === 'team' ? 'team' : 'solo';",
    "Q = m.qids.slice(0, ROUNDS).map(id => byId.get(id)).filter(Boolean); gameMode = m.gm === 'team' ? 'team' : 'solo'; applyArena(ARENAS[m.ar] ? m.ar : 'jungle'); af = afNew();")
rep("if (newRound) storms = [];", "if (newRound) { storms = []; af = afNew(); }")
rep("  else if (m.t === 'ice') showIceBtn(m.on);",
    "  else if (m.t === 'afx') afFromMsg(m);\n  else if (m.t === 'grab') { const e = ents[m.i | 0]; if (e && (m.k === 'eagle' || m.k === 'claw')) e.fly = { fx: e.rx, fz: e.rz, t: 0, d: GRAB_D, c: m.k, tx: wx(Math.max(0, Math.min(W - 1, m.x | 0))), tz: wz(Math.max(0, Math.min(H - 1, m.y | 0))) }; }\n  else if (m.t === 'ice') showIceBtn(m.on);")
rep("function openLobby() {\n  lobbyAng = 0;", "function openLobby() {\n  lobbyAng = 0; applyArena(''); af = afNew();")
# 들어 옮기기 그리기
rep("    else if (e.fly) { e.fly.t += dt;",
    "    else if (e.fly && e.fly.c) { // 독수리·집게에 들려 옮겨지는 중: 들어 올리고, 옮기고, 떨어뜨리거나 내려놓아요\n      const F = e.fly; F.t += dt; const a = F.t, ex = F.tx != null ? F.tx : tx, ez = F.tz != null ? F.tz : tz; let px = F.fx, pz = F.fz;\n      if (a >= 0.7 && a < 1.3) y = GRAB_LIFT * sm3((a - 0.7) / 0.6);\n      else if (a >= 1.3 && a < 2.4) { const u = sm3((a - 1.3) / 1.1); px = F.fx + (ex - F.fx) * u; pz = F.fz + (ez - F.fz) * u; y = GRAB_LIFT; }\n      else if (a >= 2.4) { px = ex; pz = ez; if (F.c === 'eagle') { const u = Math.min(1, (a - 2.4) / 0.45); y = GRAB_LIFT * (1 - u * u); } else y = GRAB_LIFT * (1 - sm3((a - 2.4) / 0.5)); }\n      e.rx = px; e.rz = pz;\n      if (a >= F.d) { e.fly = null; if (Math.hypot(ex - tx, ez - tz) > 0.1) e.jump = { fx: ex, fz: ez, t: 0, d: 0.35, h: 0.8 }; else e.hop = 1; } }\n    else if (e.fly) { e.fly.t += dt;")
rep("window.__ox = { ", "window.__ox = { get arena() { return arena; }, get af() { return af; }, applyArena, planArena, grabOne, pushChain, ARENAS, ")
# 배경 그림은 캐릭터를 다 불러온 뒤 미리 받아 둬요
rep("newPreview(); openLobby(); booted = true;", "newPreview(); openLobby(); booted = true; preloadArenas();")
open(g, 'w', encoding='utf-8').write(s)

t = open(h, encoding='utf-8').read()
old = "    <li>친구와 함께:"
assert t.count(old) == 1
t = t.replace(old, "    <li>경기장 7곳 중 하나가 무작위로 나와요. 정글은 먹구름 번개(3초 못 움직임), 심해는 옆에서 쓸고 가는 물기둥(3초 마비, 1칸 밀림), 사막은 오아시스(밟으면 3초 마비), 동굴은 블랙홀(다른 블랙홀로 나오고 3초 느려짐), 바닷가는 따가운 햇빛(5초 느려짐), 광화문은 독수리, 사이버펑크는 인형뽑기 집게(한 명을 9×9칸 안 아무 데나 옮겨요).</li>\n" + old, 1)
open(h, 'w', encoding='utf-8').write(t)
