import sys
p=sys.argv[1] if len(sys.argv)>1 else '/home/user/site2/game.js'; s=open(p).read()
def R(old,new,n=1):
    global s
    c=s.count(old); assert c==n,(c,old[:90]); s=s.replace(old,new)
# ---- 두더지 튀어나오기 ----
old=s[s.index("function emerge(e) {"):s.index("function specialTick(dt) {")]
new=r'''function flyOne(e) { // 무작위 방향으로 1칸, 그 칸에 누가 있으면 그다음 빈 칸까지. 벽 밖으로만 나가는 방향은 피하고, 모두 막히면 떨어져요
  let land = null, fallL = null;
  for (const [dx, dy] of shuffle([[1, 0], [-1, 0], [0, 1], [0, -1]])) {
    for (let k = 1; k < W + H; k++) {
      const x = e.gx + dx * k, y = e.gy + dy * k;
      if (x < 0 || y < 0 || x + e.size > W || y + e.size > H) { fallL = fallL || { fall: true, dx, dy, k, x, y }; break; }
      if (canPlace(e, x, y)) { land = { fall: false, dx, dy, k, x, y }; break; }
    }
    if (land) break;
  }
  return land || fallL;
}
function emerge(e) {
  if (!e.under) return;
  e.under = 0; e.kickCd = 3;
  if (canPlace(e, e.gx, e.gy)) { setOcc(e, e.id); e.hop = 1; updateRegion(e); return; }
  // 위에 있던 캐릭터와 두더지가 각각 무작위 방향으로 1칸(막히면 그다음 빈 칸) 날아가요. 날아간 캐릭터는 5초 마비, 두더지는 마비 없어요
  const o0 = occ[e.gy * W + e.gx], v = o0 >= 0 ? ents[o0] : null;
  if (v && v.alive) {
    if (v.shield || v.frozen) v.knock = 0.3; // 무적·얼음은 안 날아가요
    else {
      const L = flyOne(v), fx = v.rx, fz = v.rz; v.fx = L.dx; v.fy = L.dy; v.jc = (v.jc || 0) + 1;
      if (L.fall) { setOcc(v, -1); v.gx = L.x; v.gy = L.y; v.jump = { fx, fz, t: 0, d: 0.3 + L.k * 0.09, h: 1.1 + L.k * 0.15 }; v.fallAfterJump = true; eliminate(v, `${esc(e.name)}이(가) 땅에서 튀어나와 벽 밖으로 날아갔어요!<br>탈락이에요`); }
      else {
        place(v, L.x, L.y); v.jump = { fx, fz, t: 0, d: 0.3 + L.k * 0.09, h: 1.1 + L.k * 0.15 };
        v.spitBan = SPIT_BAN; v.banBy = '두더지'; // 날아간 캐릭터는 5초 마비
        if (v.human) say(v, `${esc(e.name)}이(가) 발밑에서 튀어나와 날아갔어요!<br>5초 동안 모든 기술과 점프를 못 해요`, 1.6);
      }
    }
  }
  const L = canPlace(e, e.gx, e.gy) ? flyOne(e) : flyOne(e), fx = e.rx, fz = e.rz; e.fx = L.dx; e.fy = L.dy; e.jc = (e.jc || 0) + 1;
  if (L.fall) { e.gx = L.x; e.gy = L.y; e.jump = { fx, fz, t: 0, d: 0.3 + L.k * 0.09, h: 1.2 + L.k * 0.15 }; e.fallAfterJump = true; eliminate(e, '땅에서 튀어 올라 벽 밖으로 떨어졌어요!<br>탈락이에요'); return; }
  place(e, L.x, L.y); e.jump = { fx, fz, t: 0, d: 0.3 + L.k * 0.09, h: 1.2 + L.k * 0.15 };
  if (e.human) say(e, '위에 누가 있어서 같이 튀어 올랐어요!', 1);
}
'''
s=s.replace(old,new)
R("const L = canPlace(e, e.gx, e.gy) ? flyOne(e) : flyOne(e),","const L = flyOne(e),")
# ---- 하트가 있으면 벽 밖으로도 안 떨어져요 ----
R("function eliminate(e, why) {\n","function eliminate(e, why) {\n  if (e.heart && e.alive) { const spot = freeCellNear(e, Math.max(0, Math.min(W - e.size, e.gx)), Math.max(0, Math.min(H - e.size, e.gy)), null, e.size); if (spot) { e.fallAfterJump = false; place(e, spot[0], spot[1]); if (e.human) say(e, '하트 덕분에 떨어지지 않았어요!', 1.6); return; } }\n")
R("        if (e.shield) { e.shield = false; setBubble(e, false); saved++;","        if (e.heart) { saved++; if (e.human) { say(e, '하트 덕분에 살아남았어요!', 2); e.savedR = round; } continue; }\n        if (e.shield) { e.shield = false; setBubble(e, false); saved++;")
# ---- 보물상자: 마비 효과를 맞는 칸 ----
R("    const o = occ[y * W + x]; if (o >= 0 && o !== e.id) return { t: ents[o], x, y };\n  }\n  return { t: null, x: x - e.fx, y: y - e.fy };\n}\nfunction spit(e) {",
  "    const o = occ[y * W + x]; if (o >= 0 && o !== e.id) return { t: ents[o], x, y };\n    if (chestAt(x, y)) return { t: null, chest: true, x, y }; // 보물상자도 맞혀요\n  }\n  return { t: null, x: x - e.fx, y: y - e.fy };\n}\nfunction spit(e) {")
R("function hitLater(e, t, delay) { if (t) spits.push({ m: null, t: -delay, d: 0, target: t.id, from: e.id }); }",
  "function hitLater(e, t, delay) { if (t) spits.push({ m: null, t: -delay, d: 0, target: t.id, from: e.id }); }\nfunction chestLater(e, delay) { spits.push({ m: null, t: -delay, d: 0, target: -1, from: e.id, chest: true }); }\nfunction chestNear(e, cells) { return chest && !chest.open && cells.some(([x, y]) => x === chest.x && y === chest.y); }\nfunction ringCells(e) { const s = e.size, c = []; for (let x = e.gx - 1; x <= e.gx + s; x++) for (let y = e.gy - 1; y <= e.gy + s; y++) if (!(x >= e.gx && x < e.gx + s && y >= e.gy && y < e.gy + s)) c.push([x, y]); return c; }\nfunction lineCells(e, n) { const c = []; for (let k = 1; k <= n; k++) for (const [x0, y0] of edgeCells(e, e.fx, e.fy)) c.push([x0 + e.fx * (k - 1), y0 + e.fy * (k - 1)]); return c; }\nfunction peckCell(e) { const [cx, cy] = centerCell(e), h = Math.floor(e.size / 2); return [cx + e.fx * (h + 1), cy + e.fy * (h + 1)]; }")
R("  if (sp === 'cat') { if (real) for (const id of ringHits(e)) { hit.push(ents[id]); hitLater(e, ents[id], 0.25); } hissFx(e); }",
  "  if (sp === 'cat') { if (real) { for (const id of ringHits(e)) { hit.push(ents[id]); hitLater(e, ents[id], 0.25); } if (chestNear(e, ringCells(e))) chestLater(e, 0.25); } hissFx(e); }")
R("  else if (sp === 'bichon') { if (real) for (const o of lineHits(e, SPIT_RANGE)) { hit.push(o.t); hitLater(e, o.t, 0.12 + o.k * 0.09); } barkFx(e); }",
  "  else if (sp === 'bichon') { if (real) { for (const o of lineHits(e, SPIT_RANGE)) { hit.push(o.t); hitLater(e, o.t, 0.12 + o.k * 0.09); } if (chestNear(e, lineCells(e, SPIT_RANGE))) chestLater(e, 0.3); } barkFx(e); }")
R("  else if (sp === 'bird') { const t = real ? peckTarget(e) : null; if (t) { hit.push(t); hitLater(e, t, 0.2); } }",
  "  else if (sp === 'bird') { const t = real ? peckTarget(e) : null; if (t) { hit.push(t); hitLater(e, t, 0.2); } else if (real && chestNear(e, [peckCell(e)])) chestLater(e, 0.2); }")
R("if (real && f.t) { hit.push(f.t); hitLater(e, f.t, 0.35); } }","if (real && f.t) { hit.push(f.t); hitLater(e, f.t, 0.35); } if (real && f.chest) chestLater(e, 0.35); }")
R("  spits.push({ m, a, b, t: -0.18, d: 0.22 + a.distanceTo(b) * 0.04, target: real && f.t ? f.t.id : -1, from: e.id });",
  "  spits.push({ m, a, b, t: -0.18, d: 0.22 + a.distanceTo(b) * 0.04, target: real && f.t ? f.t.id : -1, from: e.id, chest: !!(real && f.chest) });")
R("      if (sp.m) sp.m.visible = false; spits.splice(i, 1);","      if (sp.m) sp.m.visible = false; spits.splice(i, 1);\n      if (sp.chest) chestHit(ents[sp.from]);")
# ---- 보물상자·하트 상태 ----
R("let storms = [];","""let storms = [];
let chest = null, silverE = null; // 퀴즈마다 보물상자 1개: 마비 효과 2번 맞으면 열려 하트, 하트를 얻으면 그 퀴즈는 무조건 살아남아요
const chestAt = (x, y) => !!chest && !chest.open && chest.x === x && chest.y === y;
function chestNew() {
  const k = Math.random() < 0.5 ? 'O' : 'X', [x0, y0, n] = fieldBox(k); let x, y, g = 0;
  do { x = x0 + Math.floor(Math.random() * n); y = y0 + Math.floor(Math.random() * n); } while (occ[y * W + x] >= 0 && g++ < 40);
  chest = { x, y, hits: 0, open: false, taken: false, shake: 0, openT: 0 };
}
function chestHit(from) {
  if (!chest || chest.open) return; chest.hits++; chest.shake = 0.4;
  if (chest.hits >= 2) { chest.open = true; sayAll('보물상자가 열렸어요! 하트를 먼저 가져가면 이번 문제는 무조건 살아남아요', 2); beep(880, 0.25, 'triangle', 0.05, 1320); }
  else if (from && from.isPlayer) beep(300, 0.12, 'square', 0.04);
}
function heartTick() { // 하트 칸을 지나가거나 그 칸에 있으면 얻어요
  if (!chest || !chest.open || chest.taken || !(phase === 'cards' || phase === 'read' || phase === 'answer')) return;
  for (const e of ents) { if (!e.alive || e.under || e.fly || e.fall || chest.x < e.gx || chest.x >= e.gx + e.size || chest.y < e.gy || chest.y >= e.gy + e.size) continue;
    chest.taken = true; e.heart = true; setSilver(e); sayAll(`${esc(e.name)}이(가) 하트를 얻었어요! 이번 문제는 무조건 살아남아요`, 1.8); if (e === me) beep(1046, 0.3, 'triangle', 0.06, 1568); break; }
}
function setSilver(e) { // 하트를 얻은 캐릭터: 1등 금색과 같은 반짝임, 색만 은색
  e = e || null; if (e === silverE) return;
  const old = silverE; silverE = e;
  if (old && old.mesh && old !== goldE) { old.mesh.mat.color.set(old.isPlayer ? P.color : old.baseColor || '#ffffff'); old.mesh.mat.emissive.setRGB(0, 0, 0); }
  if (e && e.mesh) { if (!e.baseColor) e.baseColor = '#' + e.mesh.mat.color.getHexString(); if (e !== goldE) e.mesh.mat.color.set('#dfe7f2'); }
}""")
R("spitTick(dt); specialTick(dt); stormTick();","spitTick(dt); specialTick(dt); stormTick(); heartTick();")
R("  roundFx = {}; roundFirst = null; judgeStage = 0; setGold(null); storms = [];","  roundFx = {}; roundFirst = null; judgeStage = 0; setGold(null); storms = []; setSilver(null); for (const e of ents) e.heart = false;")
R("  const shrunk = setShrink(Math.floor((round - 1) / SHR_EVERY)),","  const shrunk = setShrink(Math.floor((round - 1) / SHR_EVERY)); chestNew(); const")
R("  lblCard.visible = false; puddles.clear();","  lblCard.visible = false; puddles.clear(); chest = null; for (const e of ents) e.heart = false; if (silverE !== goldE) setSilver(null); else silverE = null;")
# 금색이 은색 캐릭터에서 풀릴 때는 은색으로
R("  if (goldE && goldE !== e && goldE.mesh) { goldE.mesh.mat.color.set(goldE.isPlayer ? P.color : goldE.baseColor || '#ffffff'); goldE.mesh.mat.emissive.setRGB(0, 0, 0); }",
  "  if (goldE && goldE !== e && goldE.mesh) { goldE.mesh.mat.color.set(goldE === silverE ? '#dfe7f2' : goldE.isPlayer ? P.color : goldE.baseColor || '#ffffff'); goldE.mesh.mat.emissive.setRGB(0, 0, 0); }")
# 새 게임
R("setShrink(0); storms = [];","setShrink(0); storms = []; chest = null; setSilver(null);",2)
# 봇: 앞에 보물상자가 있어도 가끔
R("sp === 'bird' ? peckTarget(e) : frontTarget(e).t) skillB(e); }","sp === 'bird' ? peckTarget(e) : (frontTarget(e).t || frontTarget(e).chest)) skillB(e); }")
# 네트워크
R("| (e.shock > 0 ? 512 : 0), e.score,","| (e.shock > 0 ? 512 : 0) | (e.heart ? 1024 : 0), e.score,")
R("e.shock = fl & 512 ? 1 : 0;","e.shock = fl & 512 ? 1 : 0; e.heart = !!(fl & 1024);")
R("pd: [...puddles.keys()] };","pd: [...puddles.keys()], ch: chest ? [chest.x, chest.y, chest.open ? (chest.taken ? 3 : 2) : chest.hits] : null };")
R("  if (Array.isArray(m.pd)) { puddles.clear();","""  if (Array.isArray(m.ch) && m.ch.length === 3) { const [cx, cy, st] = m.ch.map(v => v | 0); if (!chest || chest.x !== cx || chest.y !== cy) chest = { x: cx, y: cy, hits: 0, open: false, taken: false, shake: 0 }; if (st < 2 && st > chest.hits) chest.shake = 0.4; chest.hits = Math.min(2, st); chest.open = st >= 2; chest.taken = st === 3; } else chest = null;
  { const sv = ents.find(e => e.heart && e.alive); if ((sv || null) !== silverE) setSilver(sv); }
  if (Array.isArray(m.pd)) { puddles.clear();""")
# ---- 그리기 ----
R("  fxTick(dt); stormDraw(now);","  fxTick(dt); stormDraw(now); chestDraw(dt, now);")
R("  } else sparkle.visible = false;","""  } else sparkle.visible = false;
  if (silverE && silverE.alive && silverE !== goldE && silverE.mesh.root.visible && phase !== 'lobby') { // 하트 얻은 캐릭터: 은색 반짝이
    const sz = silverE.size > 1 ? 2.7 : 1; silverSpark.visible = true; silverSpark.position.set(silverE.rx, silverE.mesh.root.position.y + 0.7 * sz, silverE.rz); silverSpark.scale.setScalar(sz);
    silverSpark.rotation.y += dt * 1.6; silverMat.size = 0.16 + Math.abs(Math.sin(now / 160)) * 0.14; silverMat.opacity = 0.65 + Math.sin(now / 90) * 0.3;
    if (!(silverE.shock > 0)) { const v = 0.28 + Math.sin(now / 150) * 0.14; silverE.mesh.mat.emissive.setRGB(v, v * 1.02, v * 1.1); }
  } else silverSpark.visible = false;""")
R("const sparkle = new THREE.Points(new THREE.BufferGeometry().setFromPoints(sparkPts), sparkMat); sparkle.visible = false; scene.add(sparkle);",
  "const sparkle = new THREE.Points(new THREE.BufferGeometry().setFromPoints(sparkPts), sparkMat); sparkle.visible = false; scene.add(sparkle);\nconst silverMat = sparkMat.clone(); silverMat.color.set('#eef4ff'); const silverSpark = new THREE.Points(sparkle.geometry, silverMat); silverSpark.visible = false; scene.add(silverSpark);")
fx=r'''// 보물상자와 하트 그리기
const chestG = new THREE.Group(), chestLid = new THREE.Group(); {
  const wood = lam('#9a5b2c'), gold = new THREE.MeshLambertMaterial({ color: '#ffcf3a', emissive: '#5a3a00' });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.38, 0.5), wood); body.position.y = 0.19; chestG.add(body);
  for (const x of [-0.24, 0.24]) { const band = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.4, 0.52), gold); band.position.set(x, 0.19, 0); chestG.add(band); }
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.66, 14, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), wood); lid.position.set(0, 0, 0.25); chestLid.add(lid);
  const lock = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.05), gold); lock.position.set(0, -0.02, 0.51); chestLid.add(lock);
  chestLid.position.set(0, 0.38, -0.25); chestG.add(chestLid); chestG.visible = false; scene.add(chestG);
}
const heartShape = new THREE.Shape(); heartShape.moveTo(0, -0.3); heartShape.bezierCurveTo(-0.05, -0.2, -0.35, -0.05, -0.35, 0.12); heartShape.bezierCurveTo(-0.35, 0.3, -0.1, 0.36, 0, 0.18); heartShape.bezierCurveTo(0.1, 0.36, 0.35, 0.3, 0.35, 0.12); heartShape.bezierCurveTo(0.35, -0.05, 0.05, -0.2, 0, -0.3);
const heartM = new THREE.Mesh(new THREE.ExtrudeGeometry(heartShape, { depth: 0.12, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2, curveSegments: 10 }).translate(0, 0, -0.06), new THREE.MeshLambertMaterial({ color: '#ff4d7a', emissive: '#7a0a2a' }));
heartM.visible = false; scene.add(heartM);
function chestDraw(dt, now) {
  const show = !!chest && phase !== 'lobby' && phase !== 'result' && phase !== 'loading';
  chestG.visible = show && !chest.taken; heartM.visible = show && chest.open && !chest.taken;
  if (!show) return;
  if (chest.shake > 0) chest.shake = Math.max(0, chest.shake - dt);
  chest.lidA = (chest.lidA || 0) + ((chest.open ? 1 : 0) - (chest.lidA || 0)) * Math.min(1, dt * 6);
  chestG.position.set(wx(chest.x) + Math.sin(now / 25) * 0.05 * (chest.shake / 0.4), 0.02, wz(chest.y)); chestG.rotation.y = Math.PI / 8;
  chestLid.rotation.x = -1.9 * chest.lidA + (chest.shake > 0 ? Math.sin(now / 20) * 0.08 : 0);
  if (heartM.visible) { heartM.position.set(wx(chest.x), 0.75 + 0.35 * chest.lidA + Math.sin(now / 300) * 0.08, wz(chest.y)); heartM.rotation.y = now / 500; heartM.scale.setScalar(0.4 + 0.6 * chest.lidA); }
}
'''
R("function spitTick(dt) {",fx+"function spitTick(dt) {")
open(p,'w').write(s); print('ok')
s=open(p).read()
if 'get chest()' not in s:
    s=s.replace("window.__ox = {","window.__ox = { get chest() { return chest; }, get silverE() { return silverE; }, emerge, eliminate,",1); open(p,'w').write(s)
