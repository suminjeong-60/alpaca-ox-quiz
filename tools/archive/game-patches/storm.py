import sys
p=sys.argv[1] if len(sys.argv)>1 else '/home/user/site2/game.js'; s=open(p).read()
def R(old,new,n=1):
    global s
    c=s.count(old); assert c==n,(c,old[:90]); s=s.replace(old,new)
# 줄어드는 땅
R("const ROUNDS = 20,","let SHR = 0; const SHR_MAX = 3, SHR_EVERY = 3; // 3라운드마다 O·X 땅이 위·아래·왼쪽·오른쪽에서 한 줄씩 줄어요(10×10 → 8×8 → 6×6 → 4×4, 4×4가 가장 작아요)\nconst STORM_N = 5, SHOCK = 3; // 라운드마다 O·X 땅 위에 먹구름 5개씩, 번개 맞으면 3초 동안 못 움직여요\nconst ROUNDS = 20,")
R("const regionAt = (x, y) => (y >= F_Y0 && y < F_Y0 + FS) ? (x >= O_X0 && x < O_X0 + FS ? 'O' : x >= X_X0 && x < X_X0 + FS ? 'X' : 'N') : 'N';",
  "const regionAt = (x, y) => (y >= F_Y0 + SHR && y < F_Y0 + FS - SHR) ? (x >= O_X0 + SHR && x < O_X0 + FS - SHR ? 'O' : x >= X_X0 + SHR && x < X_X0 + FS - SHR ? 'X' : 'N') : 'N';\nconst fieldBox = k => [(k === 'O' ? O_X0 : X_X0) + SHR, F_Y0 + SHR, FS - 2 * SHR]; // 지금 땅의 왼쪽 위 칸과 한 변 칸 수")
R("""function fieldTex(color, letter) {
  return tex(1024, 1024, (g, w, h) => {
    g.fillStyle = color; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 4;
    for (let i = 0; i <= 10; i++) { g.beginPath(); g.moveTo(i * w / 10, 0); g.lineTo(i * w / 10, h); g.stroke(); g.beginPath(); g.moveTo(0, i * h / 10); g.lineTo(w, i * h / 10); g.stroke(); }""","""function fieldTex(color, letter, n = 10) {
  return tex(1024, 1024, (g, w, h) => {
    g.fillStyle = color; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 4;
    for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * w / n, 0); g.lineTo(i * w / n, h); g.stroke(); g.beginPath(); g.moveTo(0, i * h / n); g.lineTo(w, i * h / n); g.stroke(); }""")
R("  fields[k] = { grp, drop: 0 };","  fields[k] = { grp, drop: 0, top, pit, col, texs: { [FS]: top.material[2].map }, sc: 1 };")
# 땅 크기 바꾸기 함수와 먹구름
R("function setPhase(p) { phase = p; pt = 0; }","""function setPhase(p) { phase = p; pt = 0; }
function setShrink(n) { // 땅 크기: n줄씩 안쪽으로
  n = Math.max(0, Math.min(SHR_MAX, n | 0)); if (n === SHR) return false; SHR = n;
  const m = FS - 2 * n;
  for (const k in fields) { const f = fields[k], mt = f.top.material[2]; mt.map = f.texs[m] || (f.texs[m] = fieldTex(f.col, k, m)); mt.needsUpdate = true; f.sc = m / FS; }
  for (const e of ents) updateRegion(e); return true;
}
let storms = [];
function planStorm() { // O·X 땅마다 먹구름 5개, 서로 다른 칸
  storms = [];
  for (const k of ['O', 'X']) { const [x0, y0, n] = fieldBox(k), used = new Set();
    for (let i = 0; i < STORM_N; i++) { let x, y, g = 0; do { x = x0 + Math.floor(Math.random() * n); y = y0 + Math.floor(Math.random() * n); } while (used.has(y * W + x) && g++ < 40); used.add(y * W + x); storms.push({ x, y, t0: rnd(1, ANSWER - 3.2), hit: false }); } }
  if (mode === 'host' && net) net.all({ t: 'storm', c: storms.map(c => [c.x, c.y, Math.round(c.t0 * 100)]) });
}
const STRIKE = 1.8; // 먹구름이 나온 뒤 번개가 치기까지(초)
function stormTick() { // 방장 화면: 번개 맞은 칸의 캐릭터 감전
  if (phase !== 'answer') return;
  for (const c of storms) { if (c.hit || pt < c.t0 + STRIKE) continue; c.hit = true;
    for (const e of ents) { if (!e.alive || e.under || e.ride >= 0 || e.fly || c.x < e.gx || c.x >= e.gx + e.size || c.y < e.gy || c.y >= e.gy + e.size) continue;
      e.shock = SHOCK; e.knock = 0.3; if (e.human) say(e, '번개에 맞아 감전됐어요!<br>3초 동안 움직일 수 없어요', 1.6); if (e === me) beep(160, 0.4, 'sawtooth', 0.06, 60); }
  }
}""")
R("function tryMove(e, dx, dy) {\n  if (e.frozen || e.stun > 0) return false;","function tryMove(e, dx, dy) {\n  if (e.frozen || e.stun > 0 || e.shock > 0) return false;")
R("if (phase !== 'answer' || !e.alive || e.fly || e.jumpCd > 0 || e.frozen || e.stun > 0 || e.leashBy >= 0 || e.ride >= 0) return;","if (phase !== 'answer' || !e.alive || e.fly || e.jumpCd > 0 || e.frozen || e.stun > 0 || e.shock > 0 || e.leashBy >= 0 || e.ride >= 0) return;")
R("if (e.size !== 1 || e.ghost || e.under || e.ride >= 0 || e.stun > 0) return false;","if (e.size !== 1 || e.ghost || e.under || e.ride >= 0 || e.stun > 0 || e.shock > 0) return false;")
R("o.rider >= 0 || o.stun > 0) return false;","o.rider >= 0 || o.stun > 0 || o.shock > 0) return false;")
R("if (e.slow > 0) e.slow -= dt; }","if (e.slow > 0) e.slow -= dt; if (e.shock > 0) e.shock -= dt; }")
R("spitTick(dt); specialTick(dt);","spitTick(dt); specialTick(dt); stormTick();")
R("if (pt >= READ) { setPhase('answer'); beep(1046, 0.15, 'triangle'); lastBeep = -1; } }","if (pt >= READ) { setPhase('answer'); planStorm(); beep(1046, 0.15, 'triangle'); lastBeep = -1; } }")
# 라운드 시작: 땅 줄이기, 먹구름 지우기
R("  roundFx = {}; roundFirst = null; judgeStage = 0; setGold(null); for (const e of ents) e.dance = false;",
  "  roundFx = {}; roundFirst = null; judgeStage = 0; setGold(null); storms = []; for (const e of ents) { e.dance = false; e.shock = 0; }\n  const shrunk = setShrink(Math.floor((round - 1) / SHR_EVERY)), shrMsg = shrunk ? `O·X 땅이 네 방향에서 한 줄씩 줄었어요! 이제 ${FS - 2 * SHR}×${FS - 2 * SHR}칸이에요` : '';")
R("  if (msgs.length) { sayAll(msgs.join('<br>'), 2.4);","  if (shrMsg) { if (msgs.length) msgs.unshift(shrMsg); else sayAll(shrMsg, 2.4); }\n  if (msgs.length) { sayAll(msgs.join('<br>'), 2.4);")
# 봇: 줄어든 땅 안쪽을 목표로
R("const x = (b.side === 'O' ? O_X0 : X_X0) + Math.floor(Math.random() * (FS - e.size + 1)), y = F_Y0 + Math.floor(Math.random() * (FS - e.size + 1));",
  "const [fx0, fy0, fn] = fieldBox(b.side), x = fx0 + Math.floor(Math.random() * Math.max(1, fn - e.size + 1)), y = fy0 + Math.floor(Math.random() * Math.max(1, fn - e.size + 1));")
R("const [cx, cy] = centerCell(e), x0 = b.side === 'O' ? O_X0 : X_X0, mx = x0 + (FS - 1) / 2, my = F_Y0 + (FS - 1) / 2;\n      const ex = cx - x0 <= 1 || cx - x0 >= FS - 2, ey = cy - F_Y0 <= 1 || cy - F_Y0 >= FS - 2;",
  "const [cx, cy] = centerCell(e), [x0, y0, fn] = fieldBox(b.side), mx = x0 + (fn - 1) / 2, my = y0 + (fn - 1) / 2;\n      const ex = fn > 4 && (cx - x0 <= 1 || cx - x0 >= fn - 2), ey = fn > 4 && (cy - y0 <= 1 || cy - y0 >= fn - 2);")
# 네트워크
R("| (e.slow > 0 ? 256 : 0), e.score,","| (e.slow > 0 ? 256 : 0) | (e.shock > 0 ? 512 : 0), e.score,")
R("e.slow = fl & 256 ? 1 : 0;","e.slow = fl & 256 ? 1 : 0; e.shock = fl & 512 ? 1 : 0;")
R("  else if (m.t === 'drop' && fields[m.k]) fields[m.k].drop = 1;","  else if (m.t === 'drop' && fields[m.k]) fields[m.k].drop = 1;\n  else if (m.t === 'storm' && Array.isArray(m.c)) storms = m.c.slice(0, 20).filter(Array.isArray).map(a => ({ x: a[0] | 0, y: a[1] | 0, t0: (a[2] | 0) / 100, hit: true }));")
R("const newRound = (m.r | 0) !== round; round = Math.max(0, Math.min(ROUNDS, m.r | 0)); judgeStage = m.js | 0;",
  "const newRound = (m.r | 0) !== round; round = Math.max(0, Math.min(ROUNDS, m.r | 0)); judgeStage = m.js | 0; setShrink(Math.floor((Math.max(1, round) - 1) / SHR_EVERY)); if (newRound) storms = [];")
# 새 게임: 땅 원래 크기
R("goldE = null; spits.length = 0; spitPool.forEach(m => m.visible = false); fxClear();","goldE = null; spits.length = 0; spitPool.forEach(m => m.visible = false); fxClear(); setShrink(0); storms = [];")
R("goldE = null; spits.length = 0; spitPool.forEach(x => x.visible = false); fxClear();","goldE = null; spits.length = 0; spitPool.forEach(x => x.visible = false); fxClear(); setShrink(0); storms = [];")
# 그리기: 땅 크기 부드럽게, 먹구름·비·번개, 감전 캐릭터
R("  for (const k2 of ['O', 'X']) { const f = fields[k2];","  for (const k2 of ['O', 'X']) { const f = fields[k2], g2 = f.grp.scale.x + (f.sc - f.grp.scale.x) * Math.min(1, dt * 3); f.grp.scale.set(g2, 1, g2); f.pit.scale.set(g2, 1, g2);")
R("  fxTick(dt);\n","  fxTick(dt); stormDraw(now);\n")
R("    if (e.stun > 0 && e.alive && !e.dance) ms.pose.rotation.z = Math.sin(now / 55) * 0.14; // 뒷발에 맞아 비틀",
  "    if (e.stun > 0 && e.alive && !e.dance) ms.pose.rotation.z = Math.sin(now / 55) * 0.14; // 뒷발에 맞아 비틀\n    if (e.shock > 0 && e.alive) { ms.pose.rotation.z = Math.sin(now / 25) * 0.1; if (e !== goldE) { const f = (now / 70 | 0) % 2; ms.mat.emissive.setRGB(0.55 * f, 0.5 * f, 0.05 * f); } ms.shocked = true; } // 감전: 지지직 떨며 번쩍\n    else if (ms.shocked) { ms.shocked = false; if (e !== goldE) ms.mat.emissive.setRGB(0, 0, 0); }")
fx=r'''// 먹구름·비·번개 그리기 (방장·손님 모두 phase 시간으로)
const cloudMat = new THREE.MeshLambertMaterial({ color: '#4b4f5e', transparent: true, opacity: 0.9, depthWrite: false }), cloudGeo = new THREE.SphereGeometry(1, 10, 8);
const shadeMat = new THREE.MeshBasicMaterial({ color: '#10131c', transparent: true, opacity: 0.3, depthWrite: false }), shadeGeo = new THREE.CircleGeometry(0.45, 20).rotateX(-Math.PI / 2);
const rainMat = new THREE.MeshBasicMaterial({ color: '#9fd3ff', transparent: true, opacity: 0.85 }), rainGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.35, 4);
const boltMat = new THREE.MeshBasicMaterial({ color: '#fff27a' }), glowMat = new THREE.MeshBasicMaterial({ color: '#ffe95c', transparent: true, depthWrite: false }), glowGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const CLOUD_Y = 4.2, boltGeos = [0, 1, 2].map(v => { const pts = [], n = 7; for (let i = 0; i <= n; i++) pts.push(new THREE.Vector3(i === 0 || i === n ? 0 : (((i * 7 + v * 3) % 5) - 2) * 0.12, CLOUD_Y - 0.4 - (CLOUD_Y - 0.45) * i / n, i === 0 || i === n ? 0 : (((i * 3 + v * 5) % 5) - 2) * 0.08)); const path = new THREE.CurvePath(); for (let i = 0; i < n; i++) path.add(new THREE.LineCurve3(pts[i], pts[i + 1])); return new THREE.TubeGeometry(path, 28, 0.06, 5, false); });
const stormObjs = [];
function stormObj(i) {
  if (stormObjs[i]) return stormObjs[i];
  const g = new THREE.Group(), cloud = new THREE.Group();
  for (const [x, y, z, r] of [[0, 0, 0, 0.55], [0.5, -0.05, 0.1, 0.42], [-0.5, -0.05, -0.05, 0.42], [0.2, 0.25, -0.1, 0.4], [-0.25, 0.2, 0.15, 0.38]]) { const m = new THREE.Mesh(cloudGeo, cloudMat); m.position.set(x, y, z); m.scale.setScalar(r); cloud.add(m); }
  cloud.position.y = CLOUD_Y; g.add(cloud);
  const shade = new THREE.Mesh(shadeGeo, shadeMat); shade.position.y = 0.03; g.add(shade);
  const rain = new THREE.Group(); for (let k = 0; k < 7; k++) { const d = new THREE.Mesh(rainGeo, rainMat); d.userData = { x: Math.cos(k * 2.4) * 0.35, z: Math.sin(k * 2.4) * 0.3, ph: k / 7 }; rain.add(d); } g.add(rain);
  const bolt = new THREE.Mesh(boltGeos[i % 3], boltMat); g.add(bolt);
  const glow = new THREE.Mesh(glowGeo, glowMat.clone()); glow.position.y = 0.04; g.add(glow);
  g.visible = false; scene.add(g); return (stormObjs[i] = { g, cloud, shade, rain, bolt, glow });
}
let thunderN = 0;
function stormDraw(now) {
  const on = phase === 'answer' ? storms.length : 0;
  for (let i = 0; i < Math.max(on, stormObjs.length); i++) {
    const c = i < on ? storms[i] : null, a = c ? pt - c.t0 : -1;
    if (!c || a < 0 || a > STRIKE + 0.9) { if (stormObjs[i]) stormObjs[i].g.visible = false; continue; }
    const o = stormObj(i), inA = Math.min(1, a / 0.5), outA = a > STRIKE + 0.5 ? Math.max(0, 1 - (a - STRIKE - 0.5) / 0.4) : 1;
    o.g.visible = true; o.g.position.set(wx(c.x), 0, wz(c.y));
    o.cloud.scale.setScalar(0.6 + 0.4 * inA * outA); o.cloud.position.x = Math.sin(now / 400 + i) * 0.06;
    o.shade.material.opacity = 0.3; o.shade.visible = inA * outA > 0.3;
    const raining = a > 0.4 && a < STRIKE + 0.4; o.rain.visible = raining;
    if (raining) for (const d of o.rain.children) { const u = (a * 1.6 + d.userData.ph) % 1; d.position.set(d.userData.x, CLOUD_Y - 0.35 - u * (CLOUD_Y - 0.4), d.userData.z); }
    const b = a - STRIKE; o.bolt.visible = b >= 0 && b < 0.28 && ((now / 45 | 0) % 3 !== 0);
    o.glow.visible = b >= 0 && b < 0.8; if (o.glow.visible) { o.glow.material.opacity = 0.75 * (1 - b / 0.8); }
    if (b >= 0 && !c.boom) { c.boom = true; if (thunderN++ % 2 === 0) beep(70, 0.35, 'sawtooth', 0.035, 35); }
  }
}
'''
R("function spitTick(dt) {",fx+"function spitTick(dt) {")
open(p,'w').write(s); print('ok')
s=open(p).read()
if 'get storms()' not in s:
    s=s.replace("window.__ox = {","window.__ox = { get storms() { return storms; }, fieldBox, fields,",1); open(p,'w').write(s)
