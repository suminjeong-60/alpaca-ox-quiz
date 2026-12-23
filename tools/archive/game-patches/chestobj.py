import sys
p=sys.argv[1] if len(sys.argv)>1 else '/home/user/site2/game.js'; s=open(p).read()
def R(old,new,n=1):
    global s
    c=s.count(old); assert c==n,(c,old[:90]); s=s.replace(old,new)
# ===== 팀전 색: 금색·은색이 팀 색을 바꾸지 않게, 원래 색은 팀 색으로 =====
R("goldE.mesh.mat.color.set(silvers.has(goldE) ? '#dfe7f2' : goldE.isPlayer ? P.color : goldE.baseColor || '#ffffff');","goldE.mesh.mat.color.set(silvers.has(goldE) && gameMode !== 'team' ? '#dfe7f2' : goldE.isPlayer ? myColor() : goldE.baseColor || '#ffffff');")
R("goldE.mesh.mat.color.set('#ffc928'); lblFirst.visible = true;","if (gameMode !== 'team') goldE.mesh.mat.color.set('#ffc928'); lblFirst.visible = true; /* 팀전은 팀 색 그대로, 반짝이만 */")
R("    goldE.mesh.mat.emissive.setRGB(0.35 + Math.sin(now / 150) * 0.2, 0.25 + Math.sin(now / 150) * 0.12, 0);","    if (gameMode !== 'team') goldE.mesh.mat.emissive.setRGB(0.35 + Math.sin(now / 150) * 0.2, 0.25 + Math.sin(now / 150) * 0.12, 0);")
R("if (e !== goldE) e.mesh.mat.color.set('#dfe7f2');\n}","if (e !== goldE && gameMode !== 'team') e.mesh.mat.color.set('#dfe7f2');\n}")
R("e.mesh.mat.color.set(e.isPlayer ? P.color : e.baseColor || '#ffffff'); e.mesh.mat.emissive.setRGB(0, 0, 0); }","e.mesh.mat.color.set(e.isPlayer ? myColor() : e.baseColor || '#ffffff'); e.mesh.mat.emissive.setRGB(0, 0, 0); }")
R("    if (!(e.shock > 0)) { const v = 0.28 + Math.sin(now / 150) * 0.14; e.mesh.mat.emissive.setRGB(v, v * 1.02, v * 1.1); } }","    if (!(e.shock > 0) && gameMode !== 'team') { const v = 0.28 + Math.sin(now / 150) * 0.14; e.mesh.mat.emissive.setRGB(v, v * 1.02, v * 1.1); } }")
# ===== 보물상자 = 칸을 차지하는 물건 =====
R("function canPlace(e, x, y, s = e.size) {\n  if (e.ghost || e.under) return x >= 0 && y >= 0 && x + s <= W && y + s <= H; // 관통·땅속은 겹쳐도 돼요\n  for (const [cx, cy] of cellsOf(e, x, y, s)) {\n    if (cx < 0 || cy < 0 || cx >= W || cy >= H) return false;",
  "function canPlace(e, x, y, s = e.size) {\n  if (e.ghost || e.under) return x >= 0 && y >= 0 && x + s <= W && y + s <= H; // 관통·땅속은 겹쳐도 돼요\n  for (const [cx, cy] of cellsOf(e, x, y, s)) {\n    if (cx < 0 || cy < 0 || cx >= W || cy >= H) return false;\n    if (chests.length && chestAt(cx, cy)) return false; // 닫힌 보물상자는 캐릭터처럼 칸을 차지해요")
R("""  do { const [x0, y0, n] = fieldBox(Math.random() < 0.5 ? 'O' : 'X'); x = x0 + Math.floor(Math.random() * n); y = y0 + Math.floor(Math.random() * n); } while ((occ[y * W + x] >= 0 || chests.some(c => c.x === x && c.y === y)) && g++ < 60);
  const c = { x, y, hits: 0, open: false, taken: false, shake: 0, drop: drop ? 1 : 0, id: ++chestSeq }; chests.push(c); return c;
}""","""  do { x = (Math.random() < 0.5 ? O_X0 : X_X0) + Math.floor(Math.random() * FS); y = F_Y0 + Math.floor(Math.random() * FS); } while (!chestFree(x, y, null) && g++ < 80); // 줄어들어 없어진 자리까지 원래 O·X 땅 어디든
  if (!chestFree(x, y, null)) return null; // 빈 칸이 없으면 이번엔 안 나와요
  const c = { x, y, hits: 0, open: false, taken: false, shake: 0, drop: drop ? 1 : 0, id: ++chestSeq, rider: -1 }; chests.push(c); return c;
}
function chestFree(x, y, self) { return x >= 0 && y >= 0 && x < W && y < H && occ[y * W + x] < 0 && !chests.some(c => c !== self && !c.taken && c.x === x && c.y === y) && !ents.some(e => e.alive && (e.ghost || e.under) && e.gx === x && e.gy === y && e.size === 1); }
function chestsIn(cells) { return chests.filter(c => !c.open && cells.some(([x, y]) => x === c.x && y === c.y)); }
function chestMove(c, dx, dy, n) { // 캐릭터처럼 밀려요: n칸, 막히면 거기까지
  let k = 0; while (k < n && chestFree(c.x + dx * (k + 1), c.y + dy * (k + 1), c)) k++;
  if (!k) { c.shake = 0.3; return false; } c.x += dx * k; c.y += dy * k; c.shake = 0.3; return true;
}
function chestFling(c) { // 두더지가 밑에서 튀어나오면 무작위 방향으로 1칸(막히면 그다음 빈 칸)
  for (const [dx, dy] of shuffle([[1, 0], [-1, 0], [0, 1], [0, -1]])) for (let k = 1; k < W + H; k++) {
    const x = c.x + dx * k, y = c.y + dy * k; if (x < 0 || y < 0 || x >= W || y >= H) break;
    if (chestFree(x, y, c)) { c.x = x; c.y = y; c.hop = 1; return true; }
  }
  return false;
}""")
# 뒷발차기·펀치·날개로 밀기
R("  if (e.size > 1 && hit.size > 1 && e.human) say(e, `뒷발차기로 ${hit.size}마리를 한 번에 찼어요!`, 1);","  for (const c of chestsIn(edgeCells(e, bx, by))) if (chestMove(c, bx, by, 2)) pushed = true; // 보물상자도 2칸\n  if (e.size > 1 && hit.size > 1 && e.human) say(e, `뒷발차기로 ${hit.size}마리를 한 번에 찼어요!`, 1);")
R("  if (sp === 'cat') pushHits(e, edgeHits(e, e.fx, e.fy), e.fx, e.fy, '냥냥펀치');","  if (sp === 'cat') { pushHits(e, edgeHits(e, e.fx, e.fy), e.fx, e.fy, '냥냥펀치'); for (const c of chestsIn(edgeCells(e, e.fx, e.fy))) chestMove(c, e.fx, e.fy, 1); }")
R("  else if (sp === 'bird') { pushHits(e, edgeHits(e, e.fy, -e.fx), e.fy, -e.fx, '날개치기'); pushHits(e, edgeHits(e, -e.fy, e.fx), -e.fy, e.fx, '날개치기');",
  "  else if (sp === 'bird') { pushHits(e, edgeHits(e, e.fy, -e.fx), e.fy, -e.fx, '날개치기'); pushHits(e, edgeHits(e, -e.fy, e.fx), -e.fy, e.fx, '날개치기'); for (const c of chestsIn(edgeCells(e, e.fy, -e.fx))) chestMove(c, e.fy, -e.fx, 1); for (const c of chestsIn(edgeCells(e, -e.fy, e.fx))) chestMove(c, -e.fy, e.fx, 1);")
# 공포: 줄에 낀 상자도 같이
R("""      while (x >= 0 && y >= 0 && x < W && y < H) { const o = occ[y * W + x], t = o >= 0 ? ents[o] : null; if (!t || t === h) break;
        if (t.size !== 1 || t.shield || t.frozen || !t.alive) { ok = false; break; } line.push(t); x += h.fx; y += h.fy; }
      if (!line.length || !ok || x < 0 || y < 0 || x >= W || y >= H) continue; // 줄 끝이 벽이면 못 밀어요
      for (let i = line.length - 1; i >= 0; i--) { const t = line[i]; place(t, t.gx + h.fx, t.gy + h.fy); t.fx = -h.fx; t.fy = -h.fy; t.hop = 1; } // 1등을 바라본 채 뒷걸음질
      any = true; if (line.some(t => t.human)) for (const t of line) if (t.human) say(t, `${esc(h.name)}의 공포에 뒷걸음질쳤어요!`, 1);""","""      while (x >= 0 && y >= 0 && x < W && y < H) { const o = occ[y * W + x], t = o >= 0 ? ents[o] : null, c = t ? null : chestAtC(x, y); if ((!t && !c) || t === h) break;
        if (t && (t.size !== 1 || t.shield || t.frozen || !t.alive)) { ok = false; break; } line.push(t || { chest: c }); x += h.fx; y += h.fy; }
      if (!line.length || !ok || x < 0 || y < 0 || x >= W || y >= H || chests.some(c => !c.taken && c.x === x && c.y === y)) continue; // 줄 끝이 벽이면 못 밀어요
      for (let i = line.length - 1; i >= 0; i--) { const t = line[i]; if (t.chest) { t.chest.x += h.fx; t.chest.y += h.fy; continue; } place(t, t.gx + h.fx, t.gy + h.fy); t.fx = -h.fx; t.fy = -h.fy; t.hop = 1; } // 1등을 바라본 채 뒷걸음질
      any = true; if (line.some(t => t.human)) for (const t of line) if (t.human) say(t, `${esc(h.name)}의 공포에 뒷걸음질쳤어요!`, 1);""")
# 두더지가 상자를 날려요
R("  const L = flyOne(e), fx = e.rx, fz = e.rz; e.fx = L.dx; e.fy = L.dy; e.jc = (e.jc || 0) + 1;","  { const cc = chestAtC(e.gx, e.gy); if (cc) chestFling(cc); } // 위에 있던 보물상자도 날아가요\n  const L = flyOne(e), fx = e.rx, fz = e.rz; e.fx = L.dx; e.fy = L.dy; e.jc = (e.jc || 0) + 1;")
# 도마뱀이 상자 위에 올라타기
R("  let t = null; for (const id of edgeHits(e, e.fx, e.fy)) { t = ents[id]; break; }\n  if (!t || t.rider >= 0",
  "  let t = null; for (const id of edgeHits(e, e.fx, e.fy)) { t = ents[id]; break; }\n  if (!t && !e.rideC) { const c = chestsIn(edgeCells(e, e.fx, e.fy)).find(k => k.rider < 0); if (c) { setOcc(e, -1); e.rideC = c; c.rider = e.id; e.rideT = 3; e.gx = c.x; e.gy = c.y; updateRegion(e); e.kickCd = 8; e.kickT = 0.35; e.kc = (e.kc || 0) + 1; if (e.human) say(e, '보물상자 위에 올라탔어요! 3초 동안 앉아 있어요', 1.4); return; } }\n  if (!t || t.rider >= 0")
R("function specialTick(dt) { // 올라타기·땅속 시간 처리\n  for (const e of ents) {",
  "function dismountC(e) { const c = e.rideC; if (c) c.rider = -1; e.rideC = null; if (!e.alive) return; const spot = canPlace(e, e.gx, e.gy) ? [e.gx, e.gy] : freeCellNear(e, e.gx, e.gy, null); if (spot) { const fx = e.rx, fz = e.rz; place(e, spot[0], spot[1]); e.jump = { fx, fz, t: 0, d: 0.3, h: 0.5 }; e.jc = (e.jc || 0) + 1; } e.kickCd = Math.min(e.kickCd, 5); }\nfunction specialTick(dt) { // 올라타기·땅속 시간 처리\n  for (const e of ents) {\n    if (e.rideC) { const c = e.rideC; if (!e.alive || !chests.includes(c) || c.open) dismountC(e); else { e.rideT -= dt; e.gx = c.x; e.gy = c.y; updateRegion(e); if (e.rideT <= 0) dismountC(e); } }")
R("  if (e.ride >= 0) return false; // 올라탄 동안은 업힌 캐릭터를 따라가요","  if (e.ride >= 0 || e.rideC) return false; // 올라탄 동안은 업힌 캐릭터를 따라가요")
R("e.shock > 0 || e.leashBy >= 0 || e.ride >= 0) return;","e.shock > 0 || e.leashBy >= 0 || e.ride >= 0 || e.rideC) return;")
R("    if (e.ride >= 0) dismount(e); if (e.under) emerge(e);","    if (e.ride >= 0) dismount(e); if (e.rideC) dismountC(e); if (e.under) emerge(e);")
R("    if (e.ride >= 0 && ents[e.ride] && ents[e.ride].mesh && !e.fall) {","    if ((e.rideC || e.onChest) && !e.fall && !e.jump) y = 0.42; // 보물상자 위\n    if (e.ride >= 0 && ents[e.ride] && ents[e.ride].mesh && !e.fall) {")
# 손님 동기화: 상자 번호로, 상자 위 도마뱀
R("| (e.heart ? 1024 : 0), e.score,","| (e.heart ? 1024 : 0) | (e.rideC ? 2048 : 0), e.score,")
R("e.heart = !!(fl & 1024);","e.heart = !!(fl & 1024); e.onChest = !!(fl & 2048);")
R("ch: chests.map(c => [c.x, c.y, c.open ? (c.taken ? 3 : 2) : c.hits]) };","ch: chests.map(c => [c.x, c.y, c.open ? (c.taken ? 3 : 2) : c.hits, c.id]) };")
R("const [cx, cy, st] = a.map(v => v | 0); let c = chests.find(k => k.x === cx && k.y === cy); if (!c) c = { x: cx, y: cy, hits: 0, open: false, taken: false, shake: 0, drop: chests.length || nc.length ? 1 : 0, id: ++chestSeq };",
  "const [cx, cy, st, cid] = a.map(v => v | 0); let c = chests.find(k => k.id === cid); if (!c) c = { x: cx, y: cy, hits: 0, open: false, taken: false, shake: 0, drop: chests.length || nc.length ? 1 : 0, id: cid, rider: -1 }; c.x = cx; c.y = cy;")
# 상자 그리기: 밀리면 부드럽게, 날아가면 통
R("    o.g.position.set(wx(c.x) + Math.sin(now / 25) * 0.05 * (c.shake / 0.4), 0.02 + 7 * c.drop * c.drop, wz(c.y));",
  "    if (c.rx == null) { c.rx = wx(c.x); c.rz = wz(c.y); } const kk = Math.min(1, dt * 10); c.rx += (wx(c.x) - c.rx) * kk; c.rz += (wz(c.y) - c.rz) * kk; if (c.hop > 0) c.hop = Math.max(0, c.hop - dt * 3);\n    o.g.position.set(c.rx + Math.sin(now / 25) * 0.05 * (c.shake / 0.4), 0.02 + 7 * c.drop * c.drop + Math.sin((c.hop || 0) * Math.PI) * 1.2, c.rz);")
R("o.heart.position.set(wx(c.x), 0.75","o.heart.position.set(c.rx, 0.75")
R("Math.sin(now / 300 + i) * 0.08, wz(c.y));","Math.sin(now / 300 + i) * 0.08, c.rz);")
open(p,'w').write(s); print('ok')
