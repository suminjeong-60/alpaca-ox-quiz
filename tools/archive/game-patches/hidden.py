import sys
g, h = sys.argv[1], sys.argv[2]
s = open(g, encoding='utf-8').read()
def rep(a, b, cnt=1):
    global s
    assert s.count(a) == cnt, (a[:90], s.count(a)); s = s.replace(a, b)

# ---- AI는 모두 알파카 ----
rep("const botSp = () => Math.random() < 0.4 ? 'alpaca' : pick(SP_KEYS.slice(1)); // AI 캐릭터는 섞어서", "const botSp = () => 'alpaca'; // AI는 모두 알파카")

# ---- 카드: 컨닝페이퍼, 부활 / 하트 카드엔 무적 없음 ----
rep("  blank: { n: '꽝', d: '아무 일도 일어나지 않아요.', w: 20 },",
    "  cheat: { n: '컨닝페이퍼', d: '다음 문제가 나올 때 정답을 나만 미리 봐요.', w: 10 },\n  revive: { n: '부활', d: '다음 문제 동안 탈락해서 관전 중인 캐릭터 한 명을 골라 살려요. 나간 사람은 못 살리고, 그 문제가 끝날 때까지 안 쓰면 사라져요.', w: 10, t: true, v: '살릴', dead: true },\n  blank: { n: '꽝', d: '아무 일도 일어나지 않아요.', w: 20 },")
rep("const drawCard = (blankX = 1) => { const ks = Object.keys(CARDS), wt = k => CARDS[k].w * (k === 'blank' ? blankX : 1);",
    "const drawCard = (blankX = 1, no = '') => { const ks = Object.keys(CARDS).filter(k => k !== no), wt = k => CARDS[k].w * (k === 'blank' ? blankX : 1);")
rep("const ck = drawCard(2), cc = CARDS[ck]", "const ck = drawCard(2, 'shield'), cc = CARDS[ck]") # 하트 카드: 꽝 2배, 1회 무적은 안 나와요
rep("      else if (p.type === 'blank') msgs.push(`${esc(h.name)}의 카드는 <b>꽝</b>이었어요`);",
    "      else if (p.type === 'blank') msgs.push(`${esc(h.name)}의 카드는 <b>꽝</b>이었어요`);\n      else if (p.type === 'cheat') { h.cheatR = round; h.cheatA = q.a; if (h.bot) h.bot.knows = true; if (h.remote && net) net.to(h.remote, { t: 'cheat', r: round, a: q.a }); msgs.push(`${esc(h.name)}의 <b>컨닝페이퍼</b>! 이번 문제 정답은 ${esc(h.name)}만 봐요`); }")
rep("  $('qtext').textContent = q.q; $('qans').textContent = '';\n}",
    "  $('qtext').textContent = q.q; $('qans').textContent = '';\n  if (me && me.alive && me.cheatR === round && me.cheatA) $('qans').innerHTML = `컨닝페이퍼: 정답은 <b>${me.cheatA === 'O' ? 'O' : 'X'}</b>`;\n}")
rep("  else if (m.t === 'afx') afFromMsg(m);", "  else if (m.t === 'afx') afFromMsg(m);\n  else if (m.t === 'cheat' && me && (m.a === 'O' || m.a === 'X')) { me.cheatR = m.r | 0; me.cheatA = m.a; if (Q[round - 1] && (phase === 'read' || phase === 'answer') && round === me.cheatR) showQuestion(Q[round - 1]); }")
# 부활 카드 쓰기
rep("  if (!h || !t || !h.ice || !h.alive || !t.alive || t === h || (phase !== 'read' && phase !== 'answer' && phase !== 'cards')) return false;",
    "  if (!h || !t || !h.ice || !h.alive || t === h || (phase !== 'read' && phase !== 'answer' && phase !== 'cards')) return false;\n  if (h.ice === 'revive' ? t.alive || t.left : !t.alive) return false; // 부활: 탈락해서 관전 중인 캐릭터만, 나간 사람은 안 돼요")
rep("  } else return false;\n  h.ice = false; iceNotify(h, false);",
    "  } else if (k === 'revive') {\n    const spot = freeCellNear(t, 11 + (t.id % 2), 7, 'N') || freeCellNear(t, h.gx, h.gy, null); if (!spot) return fail('살아날 빈자리가 없어요');\n    t.alive = true; t.fall = null; t.fallAfterJump = false; t.outRound = 0; t.size = 1; t.dance = false; t.frozen = false; place(t, spot[0], spot[1]); t.rx = wx(t.gx); t.rz = wz(t.gy); t.jump = { fx: t.rx, fz: t.rz, t: 0, d: 0.6, h: 2.2 }; t.jc = (t.jc || 0) + 1; if (t.mesh) t.mesh.root.visible = true;\n    if (!t.human) { const q = Q[round - 1]; t.bot = { knows: q ? Math.random() < KNOW[q.stars] : true, react: rnd(0.2, 1), follower: false, flipper: false, decided: false, side: null, tx: t.gx, ty: t.gy, stuck: 0, cd: rnd(0.14, 0.24) }; }\n    if (t === me) revivedMe();\n    if (t.human) say(t, `${esc(h.name)}이(가) 부활시켜 줬어요! 다시 달려요`, 2);\n    sayAll(`${esc(h.name)}의 <b>부활</b>! ${esc(t.name)}이(가) 다시 살아났어요`, 2); beep(990, 0.3, 'triangle', 0.05, 1480);\n  } else return false;\n  h.ice = false; iceNotify(h, false);")
rep("function iceNotify(h, on) {", "function revivedMe() { camMode = 'follow'; specE = null; $('quit').classList.add('hide'); $('spd').classList.add('hide'); }\nfunction iceNotify(h, on) {")
rep("$('iceBtn').textContent = `${CARDS[myCard].n} 쓰기: 알파카 누르기`; banner(`<b>${CARDS[myCard].n}</b> 카드를 쓸 수 있어요!<br>${CARDS[myCard].v} 알파카를 화면에서 눌러 주세요`, 2.4);",
    "$('iceBtn').textContent = CARDS[myCard].dead ? `${CARDS[myCard].n} 쓰기: 살릴 캐릭터 고르기` : `${CARDS[myCard].n} 쓰기: 알파카 누르기`; banner(CARDS[myCard].dead ? `<b>${CARDS[myCard].n}</b> 카드를 쓸 수 있어요!<br>버튼을 눌러 살릴 캐릭터를 골라 주세요` : `<b>${CARDS[myCard].n}</b> 카드를 쓸 수 있어요!<br>${CARDS[myCard].v} 알파카를 화면에서 눌러 주세요`, 2.4);")
rep("  const list = ents.filter(e => e.alive && e !== me);", "  const list = CARDS[k] && CARDS[k].dead ? ents.filter(e => !e.alive && !e.left) : ents.filter(e => e.alive && e !== me);")
rep("  if (!myCard || !me || !me.alive || (phase !== 'read' && phase !== 'answer' && phase !== 'cards')) return;",
    "  if (!myCard || !me || !me.alive || (phase !== 'read' && phase !== 'answer' && phase !== 'cards') || (CARDS[myCard] && CARDS[myCard].dead)) return;")
rep("  if (e.ice && pt > (e.iceAt || 3)) {", "  if (e.ice === 'revive' && pt > (e.iceAt || 3)) { const d = ents.filter(f => !f.alive && !f.left); if (d.length) useIce(e, pick(d)); }\n  if (e.ice && e.ice !== 'revive' && pt > (e.iceAt || 3)) {")
rep("  if (e) { e.remote = null; e.human = false; e.inp = null;", "  if (e) { e.remote = null; e.human = false; e.inp = null; e.left = true;")
rep("else if (!e.alive && alive) { e.alive = true; e.fall = null; }", "else if (!e.alive && alive) { e.alive = true; e.fall = null; if (e === me) revivedMe(); }")

# ---- 히든 스테이지 ----
a = s.index("\nlet bannerT = 0;")
s = s[:a] + r'''
// ---------- 히든 스테이지: 4·5번 문제 사이 반타작, 9·10번 사이 거대 보물상자 ----------
const HID1_AFTER = 4, HID2_AFTER = 9, HID1_T = 12, HID2_T = 26, COIN_T = 8, GS = 9, GIANT_HITS = 20, COIN_XP = { g: 5, s: 3, b: 1 };
let hidden = 0, hidL = 0, hidDone = {}, giant = null, coins = null; const hidWhite = new Set();
function hidReset() { hidden = 0; hidL = 0; hidDone = {}; giant = null; coins = null; hidWhite.clear(); }
const inGiant = (x, y) => giant && !giant.open && x >= giant.x && x < giant.x + GS && y >= giant.y && y < giant.y + GS;
function hidLim() { if (mode === 'client') return hidL || ANSWER; return hidden === 1 ? HID1_T : giant && giant.openT != null ? giant.openT + COIN_T : HID2_T; }
function hidText() {
  $('qmeta').style.visibility = 'hidden';
  if (hidden === 1) { $('qtext').innerHTML = `히든 스테이지: 반타작!<br>흰 타일 위에 서야 살아남아요 (흰 타일 ${hidWhite.size}칸)`; $('qans').textContent = '퀴즈는 없어요'; }
  else { $('qtext').innerHTML = `히든 스테이지: 거대 보물상자!<br>${GIANT_HITS}번 공격하면 금·은·동 코인이 쏟아져요`; $('qans').textContent = '금 5 · 은 3 · 동 1 경험치'; }
}
function nextStage() { // 문제 사이: 히든 스테이지가 있으면 먼저
  if (hidden) { hidden = 0; hidWhite.clear(); giant = null; coins = null; if (!ents.some(e => e.alive)) { finishGame(); return; } }
  else if (round === HID1_AFTER && !hidDone[1]) { startHidden(1); return; }
  else if (round === HID2_AFTER && !hidDone[2]) { startHidden(2); return; }
  startRound();
}
function startHidden(k) {
  hidDone[k] = true; hidden = k; giant = null; coins = null; hidWhite.clear();
  roundFx = {}; roundFirst = null; judgeStage = 0; setGold(null); storms = []; af = afNew(); chests = []; lblFirst.visible = false;
  for (const e of ents) { e.dance = false; e.shock = 0; e._gk = e.kc || 0; e._gs = e.sc || 0; if (!e.human && e.alive) e.bot = { cd: rnd(0.15, 0.26), stuck: 0 }; }
  if (k === 1) { // 체스판 흰 칸 중 살아남은 수의 절반(반올림)만 열려요
    const want = Math.max(1, Math.round(ents.filter(e => e.alive).length / 2)), cand = [];
    for (const f of ['O', 'X']) { const [x0, y0, n] = fieldBox(f); for (let y = y0; y < y0 + n; y++) for (let x = x0; x < x0 + n; x++) if ((x + y) % 2 === 0) cand.push(y * W + x); }
    for (const i of shuffle(cand).slice(0, want)) hidWhite.add(i);
    sayAll(`히든 스테이지: <b>반타작</b>!<br>흰 타일 ${hidWhite.size}칸 위에 서야 살아남아요`, 3);
  } else { // 가운데 9×9 거대 보물상자: 그 자리의 캐릭터는 밀려나요
    giant = { x: Math.floor((W - GS) / 2), y: Math.floor((H - GS) / 2), hits: 0, open: false, openT: null, shake: 0 };
    for (const e of ents) { if (!e.alive) continue; if (!cellsOf(e).some(([x, y]) => inGiant(x, y))) continue;
      if (e.ride >= 0) dismount(e); if (e.rideC) dismountC(e); if (e.under) { e.under = 0; }
      const spot = freeCellNear(e, e.gx, e.gy, null, e.size); if (!spot) continue; const fx = e.rx, fz = e.rz; place(e, spot[0], spot[1]); e.jump = { fx, fz, t: 0, d: 0.45, h: 1.2 }; e.jc = (e.jc || 0) + 1; }
    sayAll(`히든 스테이지: <b>거대 보물상자</b>!<br>${GIANT_HITS}번 공격하면 금·은·동 코인이 쏟아져요`, 3);
  }
  setPhase('answer'); lastBeep = -1; hidText(); beep(523, 0.25, 'triangle', 0.06, 1046);
}
function giantNear(e) { // 상자 바로 옆(8방향)이거나, 바라보는 방향 3칸 안에 상자가 있으면 공격으로 쳐요
  if (!giant) return false;
  for (const [x, y] of cellsOf(e)) for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) if (inGiant(x + dx, y + dy)) return true;
  for (let k = 1; k <= 3; k++) if (inGiant(e.gx + e.fx * k, e.gy + e.fy * k)) return true;
  return false;
}
function hidTick(dt) { // 방장: 히든 스테이지 판정
  if (hidden === 2 && giant) {
    if (!giant.open) {
      for (const e of ents) { const n = Math.max(0, (e.kc || 0) - (e._gk || 0)) + Math.max(0, (e.sc || 0) - (e._gs || 0)); e._gk = e.kc || 0; e._gs = e.sc || 0;
        if (n && e.alive && pt > 1.2 && giantNear(e)) { giant.hits += n; giant.shake = 0.3; if (e === me) beep(300, 0.08, 'square', 0.04); } }
      if (giant.hits >= GIANT_HITS) { giant.open = true; giant.openT = pt; coins = Array.from({ length: W * H }, () => { const r = Math.random(); return r < 0.1 ? 'g' : r < 0.4 ? 's' : 'b'; });
        sayAll('거대 보물상자가 열렸어요! 금·은·동 코인이 쏟아져요<br>코인 위를 지나가면 주워요', 2.4); beep(880, 0.4, 'triangle', 0.06, 1760); }
    }
    if (coins && pt > giant.openT + 0.9) for (const e of ents) { if (!e.alive || e.under || e.fly) continue; for (const [x, y] of cellsOf(e)) { const i = y * W + x, c = coins[i]; if (!c) continue; coins[i] = 0; e.coinXp = (e.coinXp || 0) + COIN_XP[c]; e.coinN = (e.coinN || 0) + 1; if (e === me && e.coinN % 3 === 1) beep(c === 'g' ? 1568 : c === 's' ? 1318 : 1046, 0.06, 'triangle', 0.03); } }
  }
}
function hidEnd() {
  if (hidden === 1) {
    let out = 0;
    for (const e of ents) { if (!e.alive) continue; const [cx, cy] = centerCell(e); if (hidWhite.has(cy * W + cx) && !e.under) continue; out++; e.heart = false; eliminate(e, '검은 타일에 있어서 떨어졌어요!<br>반타작에서 탈락이에요'); }
    sayAll(`반타작 끝! ${out}마리가 떨어졌어요`, 2.4); for (const hh of humans()) if (hh.alive) say(hh, `흰 타일에서 살아남았어요! ${out}마리가 떨어졌어요`, 2.4); judgeSounds(out);
  } else {
    if (!giant || !giant.open) sayAll('시간 안에 거대 보물상자를 열지 못했어요', 2.2);
    for (const hh of humans()) say(hh, giant && giant.open ? `코인 ${hh.coinN || 0}개, 경험치 +${hh.coinXp || 0}을 모았어요<br>게임이 끝나면 더해 줘요` : '시간 안에 거대 보물상자를 열지 못했어요', 2.4);
    if (giant) giant.gone = true; coins = null;
  }
  for (const e of ents) if (e.ice) { e.ice = false; iceNotify(e, false); }
  setPhase('pick'); pickWait = 2.6; timerShow('', 'read');
}
function hidBot(e, dt) { // AI: 반타작은 가까운 흰 칸으로, 보물상자는 옆에 붙어 침 뱉기, 열리면 코인 줍기
  if (e.leashBy >= 0 || e.fly || e.moveCd > 0) return;
  const b = e.bot || (e.bot = { cd: 0.2, stuck: 0 }); e.moveCd = (b.cd || 0.2) * cdMul(e);
  let want = null;
  if (hidden === 1) { if (pt < 0.4 + (e.id % 7) * 0.12) return; const [cx, cy] = centerCell(e); if (hidWhite.has(cy * W + cx)) return; want = i => hidWhite.has(i) && occ[i] < 0; }
  else if (giant && !giant.open) {
    if (giantNear(e) && pt > 1.2) { if (e.gx + e.size <= giant.x) { e.fx = 1; e.fy = 0; } else if (e.gx >= giant.x + GS) { e.fx = -1; e.fy = 0; } else if (e.gy + e.size <= giant.y) { e.fx = 0; e.fy = 1; } else { e.fx = 0; e.fy = -1; }
      if (e.spitCd <= 0 && e.spitBan <= 0 && Math.random() < 0.6) skillB(e); return; }
    want = i => { const x = i % W, y = (i / W) | 0; return occ[i] < 0 && !inGiant(x, y) && (inGiant(x + 1, y) || inGiant(x - 1, y) || inGiant(x, y + 1) || inGiant(x, y - 1)); };
  } else if (coins) want = i => coins[i] && occ[i] < 0;
  if (!want) return;
  let best = null, bd = 1e9; for (let i = 0; i < W * H; i++) { if (!want(i)) continue; const d = Math.abs(i % W - e.gx) + Math.abs(((i / W) | 0) - e.gy) + Math.random() * 1.5; if (d < bd) { bd = d; best = i; } }
  if (best == null) return; const dx = Math.sign(best % W - e.gx), dy = Math.sign(((best / W) | 0) - e.gy);
  const dirs = Math.abs(best % W - e.gx) >= Math.abs(((best / W) | 0) - e.gy) ? [[dx, 0], [0, dy]] : [[0, dy], [dx, 0]];
  for (const [mx, my] of dirs) if ((mx || my) && tryMove(e, mx, my)) { b.stuck = 0; return; }
  b.stuck += b.cd || 0.2; if (b.stuck > 0.6) { const [mx, my] = pick([[1, 0], [-1, 0], [0, 1], [0, -1]]); tryMove(e, mx, my); }
}
function hidSnap() { return hidden ? { hd: hidden, hl: +hidLim().toFixed(2), hw: hidden === 1 ? [...hidWhite] : undefined, gc: giant ? [giant.x, giant.y, giant.hits, giant.open ? 1 : 0, giant.openT == null ? -1 : +giant.openT.toFixed(2), giant.gone ? 1 : 0] : undefined, cn: coins ? coins.map(c => c || '-').join('') : undefined } : { hd: 0 }; }
function hidFromSnap(m) {
  const was = hidden; hidden = m.hd === 1 || m.hd === 2 ? m.hd : 0; hidL = +m.hl || 0;
  if (!hidden) { if (was) { hidWhite.clear(); giant = null; coins = null; } return; }
  if (Array.isArray(m.hw)) { hidWhite.clear(); for (const i of m.hw.slice(0, W * H)) hidWhite.add(i | 0); }
  if (Array.isArray(m.gc)) { const [x, y, hits, op, ot, gone] = m.gc; if (!giant) giant = { x: x | 0, y: y | 0, hits: 0, open: false, openT: null, shake: 0 }; if ((hits | 0) > giant.hits) giant.shake = 0.3; giant.hits = hits | 0; giant.open = !!op; giant.openT = ot >= 0 ? +ot : null; giant.gone = !!gone; }
  coins = typeof m.cn === 'string' && m.cn.length === W * H ? [...m.cn].map(c => c === 'g' || c === 's' || c === 'b' ? c : 0) : (giant && giant.open && !giant.gone ? coins : null);
  if (!was) hidText();
}
// 그리기
let hidTiles = null, giantObj = null, coinMesh = null; const _hm = new THREE.Matrix4(), _hq = new THREE.Quaternion(), _hs = new THREE.Vector3(), _hp = new THREE.Vector3(), _hc = new THREE.Color();
function hidDraw(now, dt) {
  const show = hidden && (phase === 'answer' || phase === 'pick' || phase === 'judge');
  // 반타작 타일
  if (show && hidden === 1) {
    if (!hidTiles) { hidTiles = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.94, 0.94).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff' }), 2 * FS * FS); hidTiles.frustumCulled = false; scene.add(hidTiles); }
    let n = 0; for (const f of ['O', 'X']) { const [x0, y0, m] = fieldBox(f); for (let y = y0; y < y0 + m; y++) for (let x = x0; x < x0 + m; x++) { const wht = hidWhite.has(y * W + x), pulse = wht ? 1 : 1;
      _hm.makeTranslation(wx(x), 0.018, wz(y)); hidTiles.setMatrixAt(n, _hm); hidTiles.setColorAt(n, _hc.set(wht ? '#ffffff' : '#1f1c27')); n++; } }
    hidTiles.count = n; hidTiles.instanceMatrix.needsUpdate = true; if (hidTiles.instanceColor) hidTiles.instanceColor.needsUpdate = true; hidTiles.visible = true;
  } else if (hidTiles) hidTiles.visible = false;
  // 거대 보물상자
  if (show && hidden === 2 && giant && !giant.gone && !(giant.open && giant.openT != null && pt > giant.openT + 1.2)) {
    if (!giantObj) { const G = new THREE.Group(), body = new THREE.Mesh(new THREE.BoxGeometry(GS - 0.2, 2.2, GS - 0.2), chestWood); body.position.y = 1.1; G.add(body);
      for (const x of [-2.6, 2.6]) { const band = new THREE.Mesh(new THREE.BoxGeometry(0.5, 2.25, GS), chestGold); band.position.set(x, 1.1, 0); G.add(band); }
      const lidG = new THREE.Group(), lid = new THREE.Mesh(new THREE.CylinderGeometry(GS / 2 - 0.1, GS / 2 - 0.1, GS - 0.2, 24, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), chestWood); lid.scale.set(1, 0.45, 1); lid.position.z = GS / 2 - 0.1; lidG.add(lid);
      const lock = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.3, 0.3), chestGold); lock.position.set(0, -0.2, GS - 0.05); lidG.add(lock); lidG.position.set(0, 2.2, -GS / 2 + 0.1); G.add(lidG);
      scene.add(G); giantObj = { G, lidG }; }
    const o = giantObj, drop = Math.max(0, 1 - pt / 1.2); if (giant.shake > 0) giant.shake = Math.max(0, giant.shake - dt);
    o.G.visible = true; o.G.position.set(wx(giant.x) + (GS - 1) / 2 + Math.sin(now / 25) * 0.12 * (giant.shake / 0.3), 14 * drop * drop, wz(giant.y) + (GS - 1) / 2);
    const op = giant.open && giant.openT != null ? Math.min(1, (pt - giant.openT) / 0.6) : 0; o.lidG.rotation.x = -1.9 * op; o.G.scale.setScalar(1 - 0.6 * Math.max(0, (pt - (giant.openT || 0) - 0.6) / 0.6) * (giant.open ? 1 : 0));
  } else if (giantObj) giantObj.G.visible = false;
  // 코인
  if (show && hidden === 2 && coins && giant && giant.openT != null) {
    if (!coinMesh) { coinMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 14).rotateX(Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#3a2a00' }), W * H); coinMesh.frustumCulled = false; scene.add(coinMesh); }
    const cx = wx(giant.x) + (GS - 1) / 2, cz = wz(giant.y) + (GS - 1) / 2, a = pt - giant.openT;
    for (let i = 0; i < W * H; i++) { const c = coins[i], x = wx(i % W), z = wz((i / W) | 0), u = Math.max(0, Math.min(1, (a - 0.3 - ((i * 37) % 60) / 100) / 0.6));
      if (!c || u <= 0) { _hs.set(0, 0, 0); } else _hs.set(1, 1, 1);
      _hp.set(cx + (x - cx) * u, 0.3 + Math.sin(u * Math.PI) * 2.5, cz + (z - cz) * u); _hq.setFromAxisAngle(_up, now / 300 + i); _hm.compose(_hp, _hq, _hs); coinMesh.setMatrixAt(i, _hm);
      coinMesh.setColorAt(i, _hc.set(c === 'g' ? '#ffcf3a' : c === 's' ? '#e3e9f2' : '#cd7f45')); }
    coinMesh.instanceMatrix.needsUpdate = true; if (coinMesh.instanceColor) coinMesh.instanceColor.needsUpdate = true; coinMesh.visible = true;
    if (hidden === 2 && giant) $('qans').textContent = '코인 위를 지나가면 주워요';
  } else { if (coinMesh) coinMesh.visible = false; if (show && hidden === 2 && giant && !giant.open) $('qans').textContent = `공격 ${giant.hits}/${GIANT_HITS}`; }
}
''' + s[a:]

# 칸 차지: 거대 보물상자
rep("function canPlace(e, x, y, s = e.size) {\n", "function canPlace(e, x, y, s = e.size) {\n  if (giant && !giant.open) for (const [cx, cy] of cellsOf(e, x, y, s)) if (inGiant(cx, cy)) return false; // 거대 보물상자 자리는 못 가요\n")
# 흐름: 문제 사이에 히든 스테이지
rep("pickWait -= dt; if (pickWait <= 0) startRound();", "pickWait -= dt; if (pickWait <= 0) nextStage();")
rep("    const left = Math.max(0, ANSWER - pt); timerShow(Math.ceil(left), left <= 3 ? 'hurry' : '');\n    const s = Math.ceil(left);",
    "    const LIM = hidden ? hidLim() : ANSWER, left = Math.max(0, LIM - pt); timerShow(Math.ceil(left), left <= 3 ? 'hurry' : '');\n    const s = Math.ceil(left);")
rep("    for (const e of ents) if (!e.human && e.alive) botTick(e, dt);", "    for (const e of ents) if (!e.human && e.alive) { if (hidden) hidBot(e, dt); else botTick(e, dt); }")
rep("    setGold(firstIn(Q[round - 1].a, -1));", "    if (!hidden) setGold(firstIn(Q[round - 1].a, -1));")
rep("    if (pt < ANSWER && !ents.some(e => e.alive)) pt = ANSWER;", "    if (hidden) hidTick(dt);\n    if (pt < LIM && !ents.some(e => e.alive)) pt = LIM;")
rep("    if (pt >= ANSWER) for (const e of ents) if (e.under && e.alive) emerge(e);", "    if (pt >= LIM) for (const e of ents) if (e.under && e.alive) emerge(e);")
rep("    if (pt >= ANSWER) { setPhase('judge');", "    if (pt >= LIM && hidden) hidEnd();\n    else if (pt >= LIM) { setPhase('judge');")
# 손님
rep("    const left = Math.max(0, ANSWER - pt); timerShow(Math.ceil(left), left <= 3 ? 'hurry' : '');\n    const s2", "    const left = Math.max(0, (hidden ? hidLim() : ANSWER) - pt); timerShow(Math.ceil(left), left <= 3 ? 'hurry' : '');\n    const s2")
rep("  else if (phase === 'answer') { if (q && prev !== 'read') showQuestion(q);", "  else if (phase === 'answer') { if (hidden) hidText(); else if (q && prev !== 'read') showQuestion(q);")
rep("  if (m.ph !== phase || newRound) { const prev = phase;", "  hidFromSnap(m);\n  if (m.ph !== phase || newRound) { const prev = phase;")
rep(" pd: [...puddles.keys()],", " ...hidSnap(), pd: [...puddles.keys()],")
rep("fxTick(dt); stormDraw(now); arenaDraw(now);", "fxTick(dt); stormDraw(now); arenaDraw(now); hidDraw(now, dt);")
# 초기화
rep("occ.fill(-1); ents = []; clock = 0; round = 0; pending = null; heartCards = [];", "occ.fill(-1); ents = []; clock = 0; round = 0; pending = null; heartCards = []; hidReset();")
rep("applyArena(ARENAS[m.ar] ? m.ar : 'jungle'); af = afNew();", "applyArena(ARENAS[m.ar] ? m.ar : 'jungle'); af = afNew(); hidReset();")
rep("lobbyAng = 0; applyArena(''); af = afNew();", "lobbyAng = 0; applyArena(''); af = afNew(); hidReset();")
# 코인 경험치: 게임 끝에 더해요(탈락해도)
rep("xpm.set(e.id, i < 3 ? XP_TOP[i] : XP_LAST); });", "xpm.set(e.id, (i < 3 ? XP_TOP[i] : XP_LAST) + (e.coinXp || 0)); }); // 거대 보물상자 코인 경험치는 탈락해도 더해요")
rep("xpm.get(e.id) || XP_LAST, e.correct || 0, e.hits || 0]) });", "xpm.get(e.id) || XP_LAST, e.correct || 0, e.hits || 0, e.coinXp || 0]) });")
rep("xpm.set(i, Math.max(0, Math.min(XP_TOP[0], a[4] | 0)) || XP_LAST); e.correct = a[5] | 0; e.hits = a[6] | 0; });",
    "xpm.set(i, Math.max(0, Math.min(XP_TOP[0] + 5 * W * H, a[4] | 0)) || XP_LAST); e.correct = a[5] | 0; e.hits = a[6] | 0; e.coinXp = Math.max(0, Math.min(5 * W * H, a[7] | 0)); });")
rep("const xpLine = `<p class=\"xpres\">${cloverImg(lv1)} 경험치 +${gain.toLocaleString()}", "const xpLine = `<p class=\"xpres\">${cloverImg(lv1)} 경험치 +${gain.toLocaleString()}${me.coinXp ? `(코인 +${me.coinXp})` : ''}")
rep("window.__ox = { ", "window.__ox = { get hidden() { return hidden; }, get giant() { return giant; }, get coins() { return coins; }, hidWhite, startHidden, useIce, ")
open(g, 'w', encoding='utf-8').write(s)

t = open(h, encoding='utf-8').read()
a = "공포, 맵 선택(다음 문제부터 경기장을 골라요), 꽝.</li>"
assert t.count(a) == 1
t = t.replace(a, "공포, 맵 선택(다음 문제부터 경기장을 골라요), 컨닝페이퍼(다음 문제 정답을 나만 미리 봐요), 부활(탈락한 캐릭터 한 명 살리기), 꽝.</li>\n    <li>히든 스테이지: 4번과 5번 문제 사이엔 반타작(체스판 흰 타일 위에 서야 살아남아요. 흰 타일은 살아남은 수의 절반), 9번과 10번 문제 사이엔 거대 보물상자(20번 공격하면 금·은·동 코인이 쏟아져요. 금 5, 은 3, 동 1 경험치를 게임이 끝나면 더해 줘요. 탈락해도 받아요). 히든 스테이지엔 퀴즈가 없어요.</li>\n    <li>AI는 모두 알파카예요.</li>")
b = "하트를 먼저 얻으면 그 문제는 무조건 살아남고 카드도 한 장 받아요(꽝이 나올 확률은 두 배)."
assert t.count(b) == 1
t = t.replace(b, "하트를 먼저 얻으면 그 문제는 무조건 살아남고 카드도 한 장 받아요(꽝이 나올 확률은 두 배, 1회 무적은 안 나와요).")
open(h, 'w', encoding='utf-8').write(t)
