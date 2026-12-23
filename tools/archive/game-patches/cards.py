import sys,re
p=sys.argv[1] if len(sys.argv)>1 else '/home/user/site2/game.js'; s=open(p).read()
def R(old,new,n=1):
    global s
    c=s.count(old); assert c==n,(c,old[:90]); s=s.replace(old,new)
def B(a,b,new):  # a부터 b 직전까지 바꾸기
    global s
    i=s.index(a); j=s.index(b,i); s=s[:i]+new+s[j:]
# ===== 1. 알파카 뒷발차기 2칸 =====
R("""    t.stun = 1; // 맞으면 1초 동안 굳어요
    if (canPlace(t, t.gx + bx, t.gy + by)) { place(t, t.gx + bx, t.gy + by); t.knock = 0.3; pushed = true; }""","""    t.stun = 1; // 맞으면 1초 동안 굳어요
    if (canPlace(t, t.gx + bx, t.gy + by)) { const two = canPlace(t, t.gx + 2 * bx, t.gy + 2 * by) ? 2 : 1; place(t, t.gx + bx * two, t.gy + by * two); t.knock = 0.3; pushed = true; } // 2칸, 뒤가 막히면 1칸""")
R("d: '뒷발로 뒤에 있는 캐릭터를 1칸 밀고,","d: '뒷발로 뒤에 있는 캐릭터를 2칸 밀고(뒤가 막히면 1칸),")
R("t.human) say(t, `${esc(e.name)}에게 뒷발로 차였어요!<br>1초 동안 굳었어요`","t.human) say(t, `${esc(e.name)}에게 뒷발로 차여 밀려났어요!<br>1초 동안 굳었어요`")
# ===== 2. 뱁새 2단 점프 =====
R("function jump(e) {\n  if (phase !== 'answer' || !e.alive || e.fly || e.jumpCd > 0 ||",
  "function jump(e) {\n  const dj = e.sp === 'bird' && !!e.jump && !e.dj && !e.fallAfterJump && e.alive; // 뱁새: 점프 중에 한 번 더\n  if (phase !== 'answer' || !e.alive || e.fly || (e.jumpCd > 0 && !dj) ||")
R("  const L = jumpLanding(e); if (!L) return;\n  e.jumpCd = JUMP_CD; e.jc = (e.jc || 0) + 1;\n  const fx = e.rx, fz = e.rz;",
  "  const L = jumpLanding(e); if (!L) return;\n  e.jumpCd = JUMP_CD; e.jc = (e.jc || 0) + 1; if (dj) e.dj = true;\n  const fx = e.rx, fz = e.rz, y0 = dj && e.mesh ? e.mesh.root.position.y : 0;")
R("    setOcc(e, -1); e.gx = L.x; e.gy = L.y; e.jump = { fx, fz, t: 0, d: 0.25 + L.k * 0.09, h: 0.9 + L.k * 0.15 }; e.fallAfterJump = true;\n    eliminate(e, '벽 밖으로 떨어졌어요!<br>탈락이에요');",
  "    setOcc(e, -1); e.gx = L.x; e.gy = L.y; e.jump = { fx, fz, t: 0, d: 0.25 + L.k * 0.09, h: 0.9 + L.k * 0.15, y0 }; e.fallAfterJump = true;\n    eliminate(e, '벽 밖으로 떨어졌어요!<br>탈락이에요');")
R("  place(e, L.x, L.y); e.jump = { fx, fz, t: 0, d: 0.25 + L.k * 0.09, h: 0.9 + L.k * 0.15 };\n  if (e.leashOn >= 0) pull(ents[e.leashOn]);",
  "  place(e, L.x, L.y); e.jump = { fx, fz, t: 0, d: 0.25 + L.k * 0.09, h: 0.9 + L.k * 0.15 + (dj ? 0.3 : 0), y0 };\n  if (e.leashOn >= 0) pull(ents[e.leashOn]);")
R("y = Math.sin(u * Math.PI) * J.h; if (u >= 1) { e.jump = null;","y = (J.y0 || 0) * (1 - u) + Math.sin(u * Math.PI) * J.h; if (u >= 1) { e.jump = null; e.dj = false;")
R("if (e.flcSeen && jc !== e.jc) e.jump = { fx: e.rx, fz: e.rz, t: 0, d: 0.35, h: 1.1 };","if (e.flcSeen && jc !== e.jc) e.jump = { fx: e.rx, fz: e.rz, t: 0, d: 0.35, h: 1.1, y0: e.jump && e.mesh ? e.mesh.root.position.y : 0 };")
R("d: '양 날개 옆 캐릭터를 1칸씩 밀고,","d: '점프 중에 한 번 더 점프할 수 있어요(2단 점프). 양 날개 옆 캐릭터를 1칸씩 밀고,")
# ===== 3·4. 새 카드 =====
R("  blank: { n: '꽝', d: '아무 일도 일어나지 않아요.', w: 20 },",
  "  chest5: { n: '보물상자 5개', d: '다음 판에 보물상자 5개가 하늘에서 떨어져요. 마비 효과 2번에 열려 하트가 나와요.', w: 12 },\n  fear: { n: '공포', d: '다음 판 동안 내 정면 바로 앞 캐릭터가 뒷걸음질로 밀려나요. 뒤에 붙은 캐릭터도 같이 밀려요.', w: 12 },\n  blank: { n: '꽝', d: '아무 일도 일어나지 않아요.', w: 20 },")
R("      else if (pending.type === 'blank') msgs.push(",
  "      else if (pending.type === 'chest5') { for (let i = 0; i < 5; i++) chestNew(true); msgs.push(`${esc(h.name)}의 <b>보물상자 5개</b>! 하늘에서 보물상자가 떨어져요`); }\n      else if (pending.type === 'fear') { h.fear = true; h.fearCd = 0; msgs.push(`${esc(h.name)}의 <b>공포</b>! 이번 문제 동안 정면 앞 캐릭터가 뒷걸음질쳐요`); }\n      else if (pending.type === 'blank') msgs.push(")
R("    e.frozen = false; e.fast = false;","    e.frozen = false; e.fast = false; e.fear = false;")
R("stormTick(); heartTick();","stormTick(); heartTick(); fearTick(dt);")
# ===== 보물상자 여러 개 =====
B("let chest = null, silverE = null;","function planStorm() {",r'''let chests = [], chestSeq = 0; const silvers = new Set(); // 퀴즈마다 보물상자(카드로 5개 더): 마비 효과 2번 맞으면 열려 하트, 하트를 얻으면 그 퀴즈는 무조건 살아남아요
const chestAtC = (x, y) => chests.find(c => !c.open && c.x === x && c.y === y) || null, chestAt = (x, y) => !!chestAtC(x, y);
function chestNew(drop) {
  let x, y, g = 0;
  do { const [x0, y0, n] = fieldBox(Math.random() < 0.5 ? 'O' : 'X'); x = x0 + Math.floor(Math.random() * n); y = y0 + Math.floor(Math.random() * n); } while ((occ[y * W + x] >= 0 || chests.some(c => c.x === x && c.y === y)) && g++ < 60);
  const c = { x, y, hits: 0, open: false, taken: false, shake: 0, drop: drop ? 1 : 0, id: ++chestSeq }; chests.push(c); return c;
}
function chestHit(from, c) {
  if (!c || c.open || !chests.includes(c)) return; c.hits++; c.shake = 0.4;
  if (c.hits >= 2) { c.open = true; sayAll('보물상자가 열렸어요! 하트를 먼저 가져가면 이번 문제는 무조건 살아남아요', 2); beep(880, 0.25, 'triangle', 0.05, 1320); }
  else if (from && from.isPlayer) beep(300, 0.12, 'square', 0.04);
}
function heartTick() { // 하트 칸을 지나가거나 그 칸에 있으면 얻어요
  if (!(phase === 'cards' || phase === 'read' || phase === 'answer')) return;
  for (const c of chests) { if (!c.open || c.taken) continue;
    for (const e of ents) { if (!e.alive || e.under || e.fly || e.fall || e.heart || c.x < e.gx || c.x >= e.gx + e.size || c.y < e.gy || c.y >= e.gy + e.size) continue;
      c.taken = true; e.heart = true; addSilver(e); sayAll(`${esc(e.name)}이(가) 하트를 얻었어요! 이번 문제는 무조건 살아남아요`, 1.8); if (e === me) beep(1046, 0.3, 'triangle', 0.06, 1568); break; } }
}
function addSilver(e) { // 하트를 얻은 캐릭터: 1등 금색과 같은 반짝임, 색만 은색
  if (!e || !e.mesh || silvers.has(e)) return; silvers.add(e);
  if (!e.baseColor) e.baseColor = '#' + e.mesh.mat.color.getHexString(); if (e !== goldE) e.mesh.mat.color.set('#dfe7f2');
}
function dropSilver(e) { if (!silvers.delete(e) || !e.mesh || e === goldE) return; e.mesh.mat.color.set(e.isPlayer ? P.color : e.baseColor || '#ffffff'); e.mesh.mat.emissive.setRGB(0, 0, 0); }
function clearSilver() { for (const e of [...silvers]) dropSilver(e); }
''')
# 공포: 1등 정면 앞에 붙은 줄을 통째로 한 칸 뒤로
R("function planStorm() {","""function fearTick(dt) {
  if (phase !== 'answer') return;
  for (const h of ents) { if (!h.fear || !h.alive || h.fly || h.under) continue;
    if (h.fearCd > 0) { h.fearCd -= dt; continue; }
    let any = false;
    for (const [x0, y0] of edgeCells(h, h.fx, h.fy)) {
      const line = []; let x = x0, y = y0, ok = true;
      while (x >= 0 && y >= 0 && x < W && y < H) { const o = occ[y * W + x], t = o >= 0 ? ents[o] : null; if (!t || t === h) break;
        if (t.size !== 1 || t.shield || t.frozen || !t.alive) { ok = false; break; } line.push(t); x += h.fx; y += h.fy; }
      if (!line.length || !ok || x < 0 || y < 0 || x >= W || y >= H) continue; // 줄 끝이 벽이면 못 밀어요
      for (let i = line.length - 1; i >= 0; i--) { const t = line[i]; place(t, t.gx + h.fx, t.gy + h.fy); t.fx = -h.fx; t.fy = -h.fy; t.hop = 1; } // 1등을 바라본 채 뒷걸음질
      any = true; if (line.some(t => t.human)) for (const t of line) if (t.human) say(t, `${esc(h.name)}의 공포에 뒷걸음질쳤어요!`, 1);
    }
    if (any) h.fearCd = 0.3;
  }
}
function planStorm() {""")
R("goldE.mesh.mat.color.set(goldE === silverE ? '#dfe7f2' :","goldE.mesh.mat.color.set(silvers.has(goldE) ? '#dfe7f2' :")
R("    if (chestAt(x, y)) return { t: null, chest: true, x, y }; // 보물상자도 맞혀요","    if (chestAt(x, y)) return { t: null, chest: chestAtC(x, y), x, y }; // 보물상자도 맞혀요")
R("function chestLater(e, delay) { spits.push({ m: null, t: -delay, d: 0, target: -1, from: e.id, chest: true }); }\nfunction chestNear(e, cells) { return chest && !chest.open && cells.some(([x, y]) => x === chest.x && y === chest.y); }",
  "function chestLater(e, delay, c) { for (const k of [].concat(c)) spits.push({ m: null, t: -delay, d: 0, target: -1, from: e.id, chest: k }); }\nfunction chestNear(e, cells) { return chests.filter(c => !c.open && cells.some(([x, y]) => x === c.x && y === c.y)); }")
R("if (chestNear(e, ringCells(e))) chestLater(e, 0.25);","chestLater(e, 0.25, chestNear(e, ringCells(e)));")
R("if (chestNear(e, lineCells(e, SPIT_RANGE))) chestLater(e, 0.3);","chestLater(e, 0.3, chestNear(e, lineCells(e, SPIT_RANGE)));")
R("else if (real && chestNear(e, [peckCell(e)])) chestLater(e, 0.2);","else if (real) chestLater(e, 0.2, chestNear(e, [peckCell(e)]));")
R("if (real && f.chest) chestLater(e, 0.35);","if (real && f.chest) chestLater(e, 0.35, f.chest);")
R("target: real && f.t ? f.t.id : -1, from: e.id, chest: !!(real && f.chest) });","target: real && f.t ? f.t.id : -1, from: e.id, chest: real && f.chest ? f.chest : null });")
R("      if (sp.chest) chestHit(ents[sp.from]);","      if (sp.chest) chestHit(ents[sp.from], sp.chest);")
R("setShrink(0); storms = []; chest = null; setSilver(null);","setShrink(0); storms = []; chests = []; clearSilver();",2)
R("  roundFx = {}; roundFirst = null; judgeStage = 0; setGold(null); storms = []; setSilver(null);","  roundFx = {}; roundFirst = null; judgeStage = 0; setGold(null); storms = []; chests = []; clearSilver();")
R("chestNew(); const shrMsg","chestNew(false); const shrMsg")
R("chest = null; for (const e of ents) e.heart = false; if (silverE !== goldE) setSilver(null); else silverE = null;","chests = []; for (const e of ents) e.heart = false; clearSilver();")
# 손님 동기화
R("ch: chest ? [chest.x, chest.y, chest.open ? (chest.taken ? 3 : 2) : chest.hits] : null };","ch: chests.map(c => [c.x, c.y, c.open ? (c.taken ? 3 : 2) : c.hits]) };")
old=s[s.index("  if (Array.isArray(m.ch) && m.ch.length === 3)"):s.index("  if (Array.isArray(m.pd)) { puddles.clear();")]
s=s.replace(old,"""  if (Array.isArray(m.ch)) { const nc = []; for (const a of m.ch.slice(0, 12)) { if (!Array.isArray(a)) continue; const [cx, cy, st] = a.map(v => v | 0); let c = chests.find(k => k.x === cx && k.y === cy); if (!c) c = { x: cx, y: cy, hits: 0, open: false, taken: false, shake: 0, drop: chests.length || nc.length ? 1 : 0, id: ++chestSeq }; if (st < 2 && st > c.hits) c.shake = 0.4; c.hits = Math.min(2, st); c.open = st >= 2; c.taken = st === 3; nc.push(c); } chests = nc; } else chests = [];
  for (const e of ents) { if (e.heart && e.alive) addSilver(e); else if (silvers.has(e)) dropSilver(e); }
""")
# 은색 반짝이: 여러 명
old=s[s.index("  if (silverE && silverE.alive && silverE !== goldE"):s.index("  } else silverSpark.visible = false;")+len("  } else silverSpark.visible = false;")]
s=s.replace(old,"""  { let si = 0; for (const e of silvers) { if (!e.alive || e === goldE || !e.mesh.root.visible || phase === 'lobby') continue; // 하트 얻은 캐릭터: 은색 반짝이
    const sp2 = silverSparks[si] || (silverSparks[si] = (() => { const pt2 = new THREE.Points(sparkle.geometry, silverMat); scene.add(pt2); return pt2; })()); si++;
    const sz = e.size > 1 ? 2.7 : 1; sp2.visible = true; sp2.position.set(e.rx, e.mesh.root.position.y + 0.7 * sz, e.rz); sp2.scale.setScalar(sz); sp2.rotation.y += dt * 1.6;
    if (!(e.shock > 0)) { const v = 0.28 + Math.sin(now / 150) * 0.14; e.mesh.mat.emissive.setRGB(v, v * 1.02, v * 1.1); } }
    silverMat.size = 0.16 + Math.abs(Math.sin(now / 160)) * 0.14; silverMat.opacity = 0.65 + Math.sin(now / 90) * 0.3;
    for (let k = si; k < silverSparks.length; k++) silverSparks[k].visible = false; }""")
R("const silverSpark = new THREE.Points(sparkle.geometry, silverMat); silverSpark.visible = false; scene.add(silverSpark);","const silverSparks = [];")
# 상자 그리기: 여러 개, 하늘에서 떨어지기
B("// 보물상자와 하트 그리기","function spitTick(dt) {",r'''// 보물상자와 하트 그리기 (여러 개)
const chestWood = lam('#9a5b2c'), chestGold = new THREE.MeshLambertMaterial({ color: '#ffcf3a', emissive: '#5a3a00' });
const chestBodyG = new THREE.BoxGeometry(0.66, 0.38, 0.5), chestBandG = new THREE.BoxGeometry(0.06, 0.4, 0.52), chestLidG = new THREE.CylinderGeometry(0.25, 0.25, 0.66, 14, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), chestLockG = new THREE.BoxGeometry(0.12, 0.14, 0.05);
const heartShape = new THREE.Shape(); heartShape.moveTo(0, -0.3); heartShape.bezierCurveTo(-0.05, -0.2, -0.35, -0.05, -0.35, 0.12); heartShape.bezierCurveTo(-0.35, 0.3, -0.1, 0.36, 0, 0.18); heartShape.bezierCurveTo(0.1, 0.36, 0.35, 0.3, 0.35, 0.12); heartShape.bezierCurveTo(0.35, -0.05, 0.05, -0.2, 0, -0.3);
const heartGeo = new THREE.ExtrudeGeometry(heartShape, { depth: 0.12, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2, curveSegments: 10 }).translate(0, 0, -0.06), heartMat = new THREE.MeshLambertMaterial({ color: '#ff4d7a', emissive: '#7a0a2a' });
const chestObjs = [];
function chestObj(i) {
  if (chestObjs[i]) return chestObjs[i];
  const g = new THREE.Group(), lidG = new THREE.Group();
  const body = new THREE.Mesh(chestBodyG, chestWood); body.position.y = 0.19; g.add(body);
  for (const x of [-0.24, 0.24]) { const band = new THREE.Mesh(chestBandG, chestGold); band.position.set(x, 0.19, 0); g.add(band); }
  const lid = new THREE.Mesh(chestLidG, chestWood); lid.position.set(0, 0, 0.25); lidG.add(lid);
  const lock = new THREE.Mesh(chestLockG, chestGold); lock.position.set(0, -0.02, 0.51); lidG.add(lock);
  lidG.position.set(0, 0.38, -0.25); g.add(lidG); scene.add(g);
  const heart = new THREE.Mesh(heartGeo, heartMat); scene.add(heart);
  return (chestObjs[i] = { g, lidG, heart });
}
function chestDraw(dt, now) {
  const show = phase !== 'lobby' && phase !== 'result' && phase !== 'loading', n = show ? chests.length : 0;
  for (let i = 0; i < Math.max(n, chestObjs.length); i++) {
    const c = i < n ? chests[i] : null; if (!c) { if (chestObjs[i]) chestObjs[i].g.visible = chestObjs[i].heart.visible = false; continue; }
    const o = chestObj(i); o.g.visible = !c.taken; o.heart.visible = c.open && !c.taken;
    if (c.shake > 0) c.shake = Math.max(0, c.shake - dt);
    if (c.drop > 0) c.drop = Math.max(0, c.drop - dt * 1.6); // 하늘에서 떨어지기
    c.lidA = (c.lidA || 0) + ((c.open ? 1 : 0) - (c.lidA || 0)) * Math.min(1, dt * 6);
    o.g.position.set(wx(c.x) + Math.sin(now / 25) * 0.05 * (c.shake / 0.4), 0.02 + 7 * c.drop * c.drop, wz(c.y)); o.g.rotation.y = Math.PI / 8 + c.drop * 3;
    o.lidG.rotation.x = -1.9 * c.lidA + (c.shake > 0 ? Math.sin(now / 20) * 0.08 : 0);
    if (o.heart.visible) { o.heart.position.set(wx(c.x), 0.75 + 0.35 * c.lidA + Math.sin(now / 300 + i) * 0.08, wz(c.y)); o.heart.rotation.y = now / 500 + i; o.heart.scale.setScalar(0.4 + 0.6 * c.lidA); }
  }
}
''')
# 시험용
R("window.__ox = { get chest() { return chest; }, get silverE() { return silverE; },","window.__ox = { get chests() { return chests; }, silvers, chestNew, fearTick, jump,")
R("b.classList.add('open'); b.innerHTML = `${c.n}<small>${c.d}</small>`; beep(780, 0.18, 'triangle');","b.classList.add('open'); b.innerHTML = `${c.n}<small>${c.d}</small>`; fitCard(b); beep(780, 0.18, 'triangle');")
R("function openCards(hand, done) {","function fitCard(b) { // 설명이 카드 밖으로 넘치지 않게 글씨를 줄여요\n  const sm = b.querySelector('small'); let f = 20, g = 13;\n  b.style.fontSize = f + 'px'; if (sm) sm.style.fontSize = g + 'px';\n  for (let i = 0; i < 14 && b.scrollHeight > b.clientHeight + 1; i++) { f = Math.max(13, f - 1); g = Math.max(9, g - 0.5); b.style.fontSize = f + 'px'; if (sm) sm.style.fontSize = g + 'px'; }\n}\nfunction openCards(hand, done) {")
open(p,'w').write(s); print('ok')
