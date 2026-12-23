import sys
p=sys.argv[1]; s=open(p).read()
def r(a,b):
    global s
    assert a in s, a[:70]
    s=s.replace(a,b,1)
r("  cat: { n: '종목 고르기',","  ice: { n: '얼음', d: '다음 문제가 끝나기 전에 원할 때 한 명을 그 자리에 얼려요. 안 쓰면 사라져요.', w: 12 },\n  cat: { n: '종목 고르기',")
# 발동: 얼음 카드를 손에 쥠
r("      else if (pending.type === 'cat') msgs.push(",
  "      else if (pending.type === 'ice') { h.ice = true; h.iceAt = rnd(1.5, 8); msgs.push(`${esc(h.name)}이(가) <b>얼음</b> 카드를 들고 있어요!<br>이번 문제가 끝나기 전에 한 명을 얼릴 수 있어요`); iceNotify(h, true); }\n      else if (pending.type === 'cat') msgs.push(")
# 이동 막기
r("function tryMove(e, dx, dy) {\n  e.fx = dx; e.fy = dy;","function tryMove(e, dx, dy) {\n  if (e.frozen) return false;\n  e.fx = dx; e.fy = dy;")
r("    if (t.shield) { t.knock = 0.25; continue; }\n    if (canPlace(t, t.gx + bx, t.gy + by))","    if (t.shield || t.frozen) { t.knock = 0.25; continue; }\n    if (canPlace(t, t.gx + bx, t.gy + by))")
r("  const h = ents[t.leashBy]; if (!h || !t.alive) return;","  const h = ents[t.leashBy]; if (!h || !t.alive || t.frozen) return;")
r("if (!o || o.human || o.size !== 1","if (!o || o.human || o.frozen || o.size !== 1")
r("  if (e.leashBy >= 0 || !e.alive || e.fly) return false;\n  if (canPlace(e, e.gx + dx","  if (e.leashBy >= 0 || !e.alive || e.fly) return false;\n  if (canPlace(e, e.gx + dx")
# 원격 플레이어 이동: 얼면 방향도 못 바꿈
r("{ if (e.inp.turn) { e.fx = e.inp.d[0]; e.fy = e.inp.d[1]; }","{ if (e.frozen) {} else if (e.inp.turn) { e.fx = e.inp.d[0]; e.fy = e.inp.d[1]; }")
r("if (d) { if (turnOnly()) { me.fx = d[0]; me.fy = d[1]; }","if (d) { if (me.frozen) {} else if (turnOnly()) { me.fx = d[0]; me.fy = d[1]; }")
# 봇이 얼음 사용
r("function botTick(e, dt) {\n  const b = e.bot, q = Q[round - 1];","function botTick(e, dt) {\n  const b = e.bot, q = Q[round - 1];\n  if (e.ice && pt > (e.iceAt || 3)) { const others = ents.filter(f => f.alive && f !== e && !f.frozen); if (others.length) useIce(e, pick(others)); }")
# 라운드 끝: 얼음 정리
r("    if (e.shield) { e.shield = false; setBubble(e, false); }\n    e.leashBy = -1; e.leashOn = -1;",
  "    if (e.shield) { e.shield = false; setBubble(e, false); }\n    e.leashBy = -1; e.leashOn = -1;\n    if (e.ice) { e.ice = false; iceNotify(e, false); }\n    e.frozen = false;")
# 함수들
r("function judgeTick() {","""function useIce(h, t) {
  if (!h || !t || !h.ice || !h.alive || !t.alive || t === h || (phase !== 'read' && phase !== 'answer' && phase !== 'cards')) return false;
  h.ice = false; iceNotify(h, false); t.frozen = true; t.knock = 0.3;
  sayAll(`${esc(h.name)}이(가) ${esc(t.name)}을(를) 얼렸어요!<br>이번 문제 동안 꼼짝 못 해요`, 2);
  beep(1300, 0.3, 'triangle', 0.05, 600);
  return true;
}
function iceNotify(h, on) { if (h === me) showIceBtn(on); else if (h.remote && net) net.to(h.remote, { t: 'ice', on }); }
function showIceBtn(on) { $('iceBtn').classList.toggle('hide', !on); if (!on && !$('mTgt').classList.contains('hide') && iceChoosing) { $('mTgt').classList.add('hide'); clearInterval(pickTimer); iceChoosing = false; } }
let iceChoosing = false;
function chooseIce() {
  iceChoosing = true;
  openTargets('ice', (k, id) => { iceChoosing = false; if (id == null) return; if (mode === 'client') { if (net) net.send({ t: 'useice', target: id }); showIceBtn(false); } else useIce(me, ents[id]); }, true);
}
function judgeTick() {""")
# openTargets: 얼음은 시간 제한 없이, 고르면 바로
r("function openTargets(k, done) {\n  const list = ents.filter(e => e.alive && e !== me);","function openTargets(k, done, noAuto) {\n  const list = ents.filter(e => e.alive && e !== me);")
r("  const set = id => { if (fin) return; fin = true; clearInterval(pickTimer); $('mTgt').classList.add('hide'); banner(`${CARDS[k].n} 카드를 ${esc(ents[id].name)}에게 다음 판에 써요`, 1.4); done(k, id); };",
  "  const set = id => { if (fin) return; fin = true; clearInterval(pickTimer); $('mTgt').classList.add('hide'); if (!noAuto) banner(`${CARDS[k].n} 카드를 ${esc(ents[id].name)}에게 다음 판에 써요`, 1.4); done(k, id); };")
r("  pickTimer = setInterval(() => { left--; $('tgtLeft').textContent = `${left}초 안에 고르지 않으면 무작위로 정해요`; if (left <= 0) set(pick(list).id); }, 1000);\n}\n\n",
  "  pickTimer = setInterval(() => { left--; $('tgtLeft').textContent = `${left}초 안에 고르지 않으면 무작위로 정해요`; if (left <= 0) set(pick(list).id); }, 1000);\n  if (noAuto) { clearInterval(pickTimer); $('tgtLeft').textContent = '얼릴 알파카를 고르세요. 이번 문제가 끝나면 카드가 사라져요.'; }\n}\n\n")
# 판정 시작 전에 얼음 카드 소멸 (판정 순간까지 쓸 수 있음) -> endRound에서 처리됨. 판정 들어가면 버튼 숨김
r("    if (pt >= ANSWER) { setPhase('judge'); timerShow('0', 'hurry'); }","    if (pt >= ANSWER) { setPhase('judge'); timerShow('0', 'hurry'); for (const e of ents) if (e.ice) { e.ice = false; iceNotify(e, false); } }")
# 네트워크: 손님 얼음 사용 / 알림
r("  else if (m.t === 'spit') { if (phase === 'answer') spit(e); }","  else if (m.t === 'spit') { if (phase === 'answer') spit(e); }\n  else if (m.t === 'useice') useIce(e, ents[m.target | 0]);")
r("  else if (m.t === 'drop' && fields[m.k]) fields[m.k].drop = 1;","  else if (m.t === 'drop' && fields[m.k]) fields[m.k].drop = 1;\n  else if (m.t === 'ice') showIceBtn(!!m.on);")
# 스냅숏 얼음 표시 (bit 4)
r("(e.alive ? 1 : 0) | (e.shield ? 2 : 0)","(e.alive ? 1 : 0) | (e.shield ? 2 : 0) | (e.frozen ? 4 : 0)")
r("    const sh = !!(fl & 2); if (sh !== e.shield) { e.shield = sh; setBubble(e, sh); }","    const sh = !!(fl & 2); if (sh !== e.shield) { e.shield = sh; setBubble(e, sh); }\n    e.frozen = !!(fl & 4);")
# 얼음 덩어리 그리기
r("    if (phase === 'lobby' && !e.isPlayer) ms.pose.rotation.y","    if (e.frozen && e.alive) { if (!ms.ice) { ms.ice = new THREE.Mesh(iceGeo, iceMat); ms.ice.position.y = 0.62; ms.root.add(ms.ice); } ms.ice.visible = true; } else if (ms.ice) ms.ice.visible = false;\n    if (phase === 'lobby' && !e.isPlayer) ms.pose.rotation.y")
r("const spitPool = [], spits = [];","const spitPool = [], spits = [];\nconst iceGeo = new THREE.BoxGeometry(0.95, 1.3, 1.15), iceMat = new THREE.MeshLambertMaterial({ color: '#bfeeff', emissive: '#2a6a8a', transparent: true, opacity: 0.45, depthWrite: false });")
# 상태 문구
r("me.leashBy >= 0 ? '목줄에 묶여 끌려가는 중'","me.frozen ? '얼어서 못 움직여요' : me.leashBy >= 0 ? '목줄에 묶여 끌려가는 중'")
# 버튼 연결
r("$('mkRoom').onclick = () => makeRoom();","$('iceBtn').onclick = () => chooseIce();\n$('mkRoom').onclick = () => makeRoom();")
# 대기실 들어가면 얼음 버튼 숨김
r("function openLobby() {\n  setPhase('lobby');","function openLobby() {\n  showIceBtn(false);\n  setPhase('lobby');")
open(p,'w').write(s); print('ok D')
