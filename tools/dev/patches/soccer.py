p='/home/user/aq2/game.js'; g=open(p).read()
def rep(old,new,cnt=1):
    global g
    n=g.count(old); assert n>=1, ('MISSING',old[:90]); assert cnt==0 or n==cnt, ('COUNT',n,old[:90])
    g=g.replace(old,new)
# card
rep("  blank: { n: '꽝', d: '아무 일도 일어나지 않아요.', w: 20 },",
    "  hidden: { n: '히든 스테이지', d: '다음 판이 히든 스테이지가 돼요. 올라타자·거대 보물상자·축구 중 하나가 랜덤으로 나와요.', w: 12 },\n  blank: { n: '꽝', d: '아무 일도 일어나지 않아요.', w: 20 },")
# constants and state
rep("const HID1_AFTER = 4, HID2_AFTER = 9, HID1_T = 15,", "const HID3_T = 20; // 축구(초)\nconst HID1_T = 15,")
rep("let hidden = 0, hidL = 0, hidDone = {}, giant = null, coins = null, hidOut = 0;",
    "let ball = null, hidBy = -1; const FB = { x0: O_X0, x1: X_X0 + FS - 1, y0: F_Y0, y1: F_Y0 + FS - 1, mid: (O_X0 + FS - 1 + X_X0) / 2 }; // 축구: 공, 이어 붙인 경기장\nconst ballAt = (x, y) => hidden === 3 && !!ball && ball.x === x && ball.y === y;\nconst fbNames = () => gameMode === 'team' ? { R: { n: '흑', c: '#3a3840' }, B: { n: '백', c: '#f7f5f0' } } : { R: { n: '빨강', c: '#ff5c5c' }, B: { n: '파랑', c: '#4aa3ff' } };\nlet hidden = 0, hidL = 0, hidDone = {}, giant = null, coins = null, hidOut = 0;")
rep("function hidReset() { hidden = 0;", "function hidReset() { ball = null; hidBy = -1; for (const e of ents) e.fbt = null; hidden = 0;")
# canPlace and chestFree block the ball cell
rep("  if (hidden === 1 && iceBlocked(e, x, y, s)) return false; // 올라타자: 얼음 덩이는 점프로만 올라가요\n",
    "  if (hidden === 1 && iceBlocked(e, x, y, s)) return false; // 올라타자: 얼음 덩이는 점프로만 올라가요\n  if (hidden === 3 && ball && ball.x >= x && ball.x < x + s && ball.y >= y && ball.y < y + s) return false; // 축구공 자리는 못 들어가요\n")
rep("function chestFree(x, y, self) { return x >= 0 && y >= 0 && x < W && y < H && occ[y * W + x] < 0 &&",
    "function chestFree(x, y, self) { return x >= 0 && y >= 0 && x < W && y < H && occ[y * W + x] < 0 && !ballAt(x, y) &&")
# kicking the ball by walking into it
rep("  if (canPlace(e, e.gx + dx, e.gy + dy)) { place(e, e.gx + dx, e.gy + dy); e.hop = 1; slip(e, dx, dy); if (e.leashOn >= 0) pull(ents[e.leashOn]); return true; }\n  return false;\n}",
    "  if (hidden === 3 && ball && phase === 'answer' && cellsOf(e, e.gx + dx, e.gy + dy).some(([x, y]) => x === ball.x && y === ball.y)) { kickBall(e, dx, dy, 2); return false; }\n  if (canPlace(e, e.gx + dx, e.gy + dy)) { place(e, e.gx + dx, e.gy + dy); e.hop = 1; slip(e, dx, dy); if (e.leashOn >= 0) pull(ents[e.leashOn]); return true; }\n  return false;\n}\nconst ballFree = (x, y) => x >= FB.x0 && x <= FB.x1 && y >= FB.y0 && y <= FB.y1 && occ[y * W + x] < 0 && !chestAt(x, y);\nfunction kickBall(e, dx, dy, n) { // 공을 차면 차는 방향으로 n칸(막히면 거기까지). 공을 움직인 횟수가 터치 수예요\n  if (!ball || pt < 1.2 || mode === 'client') return false;\n  let k = 0; while (k < n && ballFree(ball.x + dx * (k + 1), ball.y + dy * (k + 1))) k++;\n  if (!k) { ball.shake = 0.3; return false; }\n  ball.x += dx * k; ball.y += dy * k; ball.kc = (ball.kc || 0) + 1; ball.hop = 1; e.fbTouch = (e.fbTouch || 0) + 1; if (e === me || e.isPlayer) beep(520, 0.06, 'square', 0.04); return true;\n}\nfunction ballHit(e, cells, dx, dy, n) { if (hidden === 3 && ball && cells.some(([x, y]) => x === ball.x && y === ball.y)) kickBall(e, dx, dy, n); } // 밀기 기술로도 공을 차요")
rep("function frontPush(e, how) { // 바로 앞 캐릭터와 보물상자·눈사람을 1칸 밀어요\n  pushHits(e, edgeHits(e, e.fx, e.fy), e.fx, e.fy, how); for (const c of chestsIn(edgeCells(e, e.fx, e.fy))) chestMove(c, e.fx, e.fy, 1);",
    "function frontPush(e, how) { // 바로 앞 캐릭터와 보물상자·눈사람을 1칸 밀어요\n  pushHits(e, edgeHits(e, e.fx, e.fy), e.fx, e.fy, how); for (const c of chestsIn(edgeCells(e, e.fx, e.fy))) chestMove(c, e.fx, e.fy, 1); ballHit(e, edgeCells(e, e.fx, e.fy), e.fx, e.fy, 2);")
rep("  for (const c of chestsIn(edgeCells(e, bx, by))) if (chestMove(c, bx, by, 2)) pushed = true; // 보물상자도 2칸",
    "  for (const c of chestsIn(edgeCells(e, bx, by))) if (chestMove(c, bx, by, 2)) pushed = true; // 보물상자도 2칸\n  ballHit(e, edgeCells(e, bx, by), bx, by, 3); // 축구공은 3칸")
rep("  if (sp === 'cat') { pushHits(e, edgeHits(e, e.fx, e.fy), e.fx, e.fy, '냥냥펀치'); for (const c of chestsIn(edgeCells(e, e.fx, e.fy))) chestMove(c, e.fx, e.fy, 1); }",
    "  if (sp === 'cat') { pushHits(e, edgeHits(e, e.fx, e.fy), e.fx, e.fy, '냥냥펀치'); for (const c of chestsIn(edgeCells(e, e.fx, e.fy))) chestMove(c, e.fx, e.fy, 1); ballHit(e, edgeCells(e, e.fx, e.fy), e.fx, e.fy, 2); }")
# flow: hidden stage comes from the card, kind at random
rep("""  if (hidden) { hidden = 0; hidWhite.clear(); giant = null; coins = null; if (!ents.some(e => e.alive)) { finishGame(); return; } }
  else if (round === HID1_AFTER && !hidDone[1]) { startHidden(1); return; }
  else if (round === HID2_AFTER && !hidDone[2]) { startHidden(2); return; }
  startRound();""",
"""  if (hidden) { hidden = 0; hidWhite.clear(); giant = null; coins = null; ball = null; for (const e of ents) e.fbt = null; if (!ents.some(e => e.alive)) { finishGame(); return; } }
  else { const hc = [pending, ...heartCards].find(p => p && p.type === 'hidden'); // 히든 스테이지 카드: 다음 판이 히든 스테이지, 종류는 랜덤
    if (hc && round < ROUNDS && ents.some(e => e.alive)) { if (pending === hc) pending = null; heartCards = heartCards.filter(p => p !== hc); hidBy = hc.holder; startHidden(1 + Math.floor(Math.random() * 3)); return; } }
  startRound();""")
rep("function startHidden(k) {\n  hidDone[k] = true; hidden = k; giant = null; coins = null; hidWhite.clear(); hidOut = 0;",
    "function startHidden(k) {\n  hidDone[k] = true; hidden = k; giant = null; coins = null; hidWhite.clear(); hidOut = 0; ball = null; const byE = ents[hidBy]; hidBy = -1; const by = byE ? `${esc(byE.name)}의 히든 스테이지 카드!<br>` : '';")
rep("    sayAll(`히든 스테이지: <b>올라타자</b>!<br>", "    sayAll(`${by}히든 스테이지: <b>올라타자</b>!<br>")
rep("    sayAll(`히든 스테이지: <b>거대 보물상자</b>!<br>${GIANT_HITS}번", "    sayAll(`${by}히든 스테이지: <b>거대 보물상자</b>!<br>${GIANT_HITS}번")
rep("  } else { // 가운데 9×9 거대 보물상자: 그 자리의 캐릭터는 밀려나요",
"""  } else if (k === 3) { // 축구: O·X 땅을 이어 붙이고, 가운데에 공이 떨어져요. 캐릭터를 절반씩 두 팀으로
    for (const e of ents) { if (e.ride >= 0) dismount(e); if (e.rideC) dismountC(e); e.fbt = null; e.fbTouch = 0; }
    const al = shuffle(ents.filter(e => e.alive));
    if (gameMode === 'team') for (const e of al) e.fbt = e.team === 'B' ? 'R' : 'B';
    else al.forEach((e, i) => { e.fbt = i % 2 ? 'B' : 'R'; });
    ball = { x: Math.random() < 0.5 ? Math.floor(FB.mid) : Math.ceil(FB.mid), y: F_Y0 + Math.floor(FS / 2) - (Math.random() < 0.5 ? 1 : 0), kc: 0, shake: 0, hop: 0 };
    const o = occ[ball.y * W + ball.x]; if (o >= 0 && ents[o]) { const e = ents[o], spot = freeCellNear(e, e.gx, e.gy, null, e.size); if (spot) place(e, spot[0], spot[1]); }
    const N = fbNames(); sayAll(`${by}히든 스테이지: <b>축구</b>!<br>${N.R.n} 팀은 공을 X 쪽으로, ${N.B.n} 팀은 O 쪽으로 차요. ${HID3_T}초 뒤 공이 우리 쪽에 있으면 져요`, 3.2);
  } else { // 가운데 9×9 거대 보물상자: 그 자리의 캐릭터는 밀려나요""")
rep("function hidLim() { if (mode === 'client') return hidL || ANSWER; return hidden === 1 ? HID1_T :",
    "function hidLim() { if (mode === 'client') return hidL || ANSWER; return hidden === 3 ? HID3_T : hidden === 1 ? HID1_T :")
rep("  else { $('qtext').innerHTML = `히든 스테이지: 거대 보물상자!<br>",
    "  else if (hidden === 3) { const N = fbNames(), my = me && me.fbt ? N[me.fbt].n : ''; $('qtext').innerHTML = `히든 스테이지: 축구!<br>${N.R.n} 팀은 X 쪽으로, ${N.B.n} 팀은 O 쪽으로 공을 차요`; $('qans').textContent = my ? `나는 ${my} 팀이에요. ${me.fbt === 'R' ? 'X' : 'O'} 쪽으로 차요` : '공이 있는 쪽 팀이 져요'; }\n  else { $('qtext').innerHTML = `히든 스테이지: 거대 보물상자!<br>")
# end: losing team, fewest touches first, a tenth (rounded) out
rep("""function hidEnd() {
  if (hidden === 1) {""",
"""function hidEnd() {
  if (hidden === 3 && ball) {
    const N = fbNames(), side = ball.x < FB.mid ? 'O' : 'X', lose = side === 'O' ? 'R' : 'B', win = lose === 'R' ? 'B' : 'R';
    const losers = shuffle(ents.filter(e => e.alive && e.fbt === lose)).sort((a, b) => (a.fbTouch || 0) - (b.fbTouch || 0)), k = Math.round(losers.length / 10);
    for (const e of losers.slice(0, k)) { e.heart = false; eliminate(e, `${N[lose].n} 팀이 졌어요. 공을 ${e.fbTouch || 0}번만 차서 탈락이에요`); }
    sayAll(`축구 끝! 공이 ${side} 쪽에 있어서 <b>${N[win].n} 팀</b> 승리!<br>${N[lose].n} 팀에서 공을 적게 찬 ${k}마리가 탈락했어요`, 2.6); judgeSounds(k);
    for (const hh of humans()) if (hh.alive && hh.fbt) say(hh, `${hh.fbt === win ? '우리 팀이 이겼어요!' : '우리 팀이 졌지만 살아남았어요!'} 공을 ${hh.fbTouch || 0}번 찼어요`, 2.6);
  } else if (hidden === 1) {""")
# bots
rep("""  else if (giant && !giant.open) {
    if (giantNear(e) && pt > 1.2) {""",
"""  else if (hidden === 3 && ball) { if (!e.fbt || e.stun > 0 || pt < 1.2) return;
    const d = e.fbt === 'R' ? 1 : -1, bx = ball.x - d, by = ball.y; // 공 뒤에서 상대 쪽으로 차요
    if (e.gx === bx && e.gy === by) { tryMove(e, d, 0); return; }
    const tgt = ballFree(bx, by) || (e.gx === bx && e.gy === by) ? [bx, by] : [bx - d * (1 + (e.id % 2)), by + ((e.id % 3) - 1)];
    const mx = Math.sign(tgt[0] - e.gx), my = Math.sign(tgt[1] - e.gy);
    const dirs = Math.abs(tgt[0] - e.gx) >= Math.abs(tgt[1] - e.gy) ? [[mx, 0], [0, my]] : [[0, my], [mx, 0]];
    for (const [ax, ay] of dirs) { if (!ax && !ay) continue; const nx = e.gx + ax, ny = e.gy + ay; if (nx === ball.x && ny === ball.y && ax !== d) continue; if (tryMove(e, ax, ay)) { b.stuck = 0; return; } }
    b.stuck += b.cd || 0.2; if (b.stuck > 0.6) { const [ax, ay] = pick([[0, 1], [0, -1], [-d, 0]]); tryMove(e, ax, ay); b.stuck = 0; } return; }
  else if (giant && !giant.open) {
    if (giantNear(e) && pt > 1.2) {""")
# snapshot for friend rooms
rep("function hidSnap() { return hidden ? { hd: hidden, hl: +hidLim().toFixed(2),",
    "function hidSnap() { return hidden ? { hd: hidden, bl: hidden === 3 && ball ? [ball.x, ball.y, ball.kc % 1000] : undefined, ft: hidden === 3 ? ents.map(e => e.fbt || '-').join('') : undefined, hl: +hidLim().toFixed(2),")
rep("  const was = hidden; hidden = m.hd === 1 || m.hd === 2 ? m.hd : 0; hidL = +m.hl || 0;\n  if (!hidden) { if (was) { hidWhite.clear(); giant = null; coins = null; } return; }",
    "  const was = hidden; hidden = m.hd === 1 || m.hd === 2 || m.hd === 3 ? m.hd : 0; hidL = +m.hl || 0;\n  if (!hidden) { if (was) { hidWhite.clear(); giant = null; coins = null; ball = null; for (const e of ents) e.fbt = null; } return; }\n  if (hidden === 3 && Array.isArray(m.bl)) { const [x, y, kc] = m.bl.map(v => v | 0); if (!ball) ball = { x, y, kc, shake: 0, hop: 0 }; if (kc !== ball.kc) ball.hop = 1; ball.x = x; ball.y = y; ball.kc = kc; }\n  if (hidden === 3 && typeof m.ft === 'string') ents.forEach((e, i) => { const c = m.ft[i]; e.fbt = c === 'R' || c === 'B' ? c : null; });")
# drawing: joined field and ball
rep("""  // 거대 보물상자
  if (show && hidden === 2 && giant""",
"""  // 축구: 이어 붙인 초록 경기장, 가운데 선, 공
  if (show && hidden === 3) {
    if (!fbObj) { const G = new THREE.Group(), w = FB.x1 - FB.x0 + 1, h = FB.y1 - FB.y0 + 1;
      const turf = new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#58b85c' })); turf.position.set(wx(FB.x0) + (w - 1) / 2, 0.022, wz(FB.y0) + (h - 1) / 2); G.add(turf);
      for (let i = 0; i < w; i += 2) { const s = new THREE.Mesh(new THREE.PlaneGeometry(1, h).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#4fa953' })); s.position.set(wx(FB.x0 + i), 0.024, turf.position.z); G.add(s); }
      const lineM = new THREE.MeshBasicMaterial({ color: '#ffffff' }), mid = new THREE.Mesh(new THREE.PlaneGeometry(0.12, h).rotateX(-Math.PI / 2), lineM); mid.position.set(wx(FB.mid), 0.03, turf.position.z); G.add(mid);
      const ring = new THREE.Mesh(new THREE.RingGeometry(1.8, 1.95, 40).rotateX(-Math.PI / 2), lineM); ring.position.set(wx(FB.mid), 0.03, turf.position.z); G.add(ring);
      const ballG = new THREE.Group(), bm = new THREE.Mesh(new THREE.SphereGeometry(0.34, 20, 14), new THREE.MeshLambertMaterial({ color: '#ffffff' })); ballG.add(bm);
      const pm = new THREE.MeshLambertMaterial({ color: '#222222' }); for (let i = 0; i < 12; i++) { const ph = Math.acos(1 - 2 * (i + 0.5) / 12), th = i * 2.4, p = new THREE.Mesh(new THREE.CircleGeometry(0.1, 5), pm); p.position.setFromSphericalCoords(0.342, ph, th); p.lookAt(0, 0, 0); p.rotateY(Math.PI); ballG.add(p); }
      scene.add(G); scene.add(ballG); fbObj = { G, ballG }; }
    fbObj.G.visible = true;
    if (ball) { const kk = Math.min(1, dt * 12); if (ball.rx == null) { ball.rx = wx(ball.x); ball.rz = wz(ball.y); } const ox = ball.rx, oz = ball.rz; ball.rx += (wx(ball.x) - ball.rx) * kk; ball.rz += (wz(ball.y) - ball.rz) * kk;
      if (ball.hop > 0) ball.hop = Math.max(0, ball.hop - dt * 3); const drop = Math.max(0, 1 - pt / 1.2);
      fbObj.ballG.visible = true; fbObj.ballG.position.set(ball.rx, 0.36 + 9 * drop * drop + Math.sin(ball.hop * Math.PI) * 0.5, ball.rz); fbObj.ballG.rotation.x += (ball.rz - oz) * 3; fbObj.ballG.rotation.z -= (ball.rx - ox) * 3; }
  } else if (fbObj) { fbObj.G.visible = false; fbObj.ballG.visible = false; }
  // 거대 보물상자
  if (show && hidden === 2 && giant""")
rep("let hidTiles = null, giantObj = null, coinMesh = null;", "let hidTiles = null, giantObj = null, coinMesh = null, fbObj = null;")
# team shading on name tags
rep("function nameTag(text, kind, lv) {", "function nameTag(text, kind, lv, team) {")
rep("""  g.fillStyle = bg; g.beginPath(); g.roundRect ? g.roundRect(2, 2, c.width - 4, 42, 20) : g.rect(2, 2, c.width - 4, 42); g.fill();
  g.font = font;""",
"""  g.fillStyle = team && kind === 'b' ? team : bg; g.beginPath(); g.roundRect ? g.roundRect(2, 2, c.width - 4, 42, 20) : g.rect(2, 2, c.width - 4, 42); g.fill();
  if (team) { g.lineWidth = 5; g.strokeStyle = team; g.beginPath(); g.roundRect ? g.roundRect(3, 3, c.width - 6, 40, 19) : g.rect(3, 3, c.width - 6, 40); g.stroke(); } // 축구 팀 음영
  g.font = font;""")
rep("""  g.font = font; g.fillStyle = kind === 'b' ? '#2b2340' : '#fff'; g.textAlign = 'center';""",
    """  g.font = font; g.fillStyle = kind === 'b' ? (team && team !== '#f7f5f0' ? '#fff' : '#2b2340') : '#fff'; g.textAlign = 'center';""")
rep("const ms = e.mesh, kind = e === me ? 'm' : e.human ? 'h' : 'b', lv = cleanLv(e.lv), key = e.name + '|' + kind + '|' + lv;",
    "const ms = e.mesh, kind = e === me ? 'm' : e.human ? 'h' : 'b', lv = cleanLv(e.lv), tc = hidden === 3 && e.fbt ? fbNames()[e.fbt].c : '', key = e.name + '|' + kind + '|' + lv + '|' + tc;")
rep("ms.tag = nameTag(e.name, kind, lv);", "ms.tag = nameTag(e.name, kind, lv, tc);")
# test hook
rep("window.__ox = { get hidden() { return hidden; },", "window.__ox = { get ball() { return ball; }, kickBall, get hidBy() { return hidBy; }, set hidBy(v) { hidBy = v; }, nextStage, get FB() { return FB; }, get hidden() { return hidden; },")
open(p,'w').write(g); print('ok')
