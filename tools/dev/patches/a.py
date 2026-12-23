import sys
p=sys.argv[1]; s=open(p).read()
def r(a,b):
    global s
    assert a in s, a[:70]
    s=s.replace(a,b,1)
r("let pending = null, roundFx = {}, roundFirst = null, judgeStage = 0, lastBeep = -1;",
  "let pending = null, roundFx = {}, roundFirst = null, judgeStage = 0, lastBeep = -1;\nlet mode = 'solo', net = null, roomCode = '', roster = [], pickDeadline = 0, pickHand = null, sendT = 0;")
r("const esc = s => String(s).replace(",
  """function say(e, html, t) { if (!e) return; if (e === me) banner(html, t); else if (e.remote && net) net.to(e.remote, { t: 'ban', h: html, d: t }); }
function sayAll(html, t) { banner(html, t); if (mode === 'host' && net) net.all({ t: 'ban', h: html, d: t }); }
const humans = () => ents.filter(e => e.human);
const esc = s => String(s).replace(""")
r("function newGame() {\n", "function newGame() {\n  const seatsH = mode === 'host' ? roster.filter(p => p.pid !== 'host') : [];\n")
r("  const total = 1 + Math.max(0, Math.min(PLAYERS - 1, P.bots | 0));\n  for (let i = 0; i < total; i++) {\n    const isP = i === 0, color = isP ? P.color : pick(PALETTE);\n    const e = { id: i, isPlayer: isP, name: isP ? myName() : BOTS[i - 1],",
  "  const nH = 1 + seatsH.length, total = nH + Math.max(0, Math.min(PLAYERS - nH, P.bots | 0));\n  for (let i = 0; i < total; i++) {\n    const isP = i === 0, rm = i > 0 && i < nH ? seatsH[i - 1] : null, color = isP ? P.color : rm ? rm.color : pick(PALETTE);\n    const e = { id: i, isPlayer: isP, human: isP || !!rm, remote: rm ? rm.pid : null, hat: isP ? P.hat : rm ? rm.hat : 'none', inp: null, kc: 0, sc: 0, flc: 0, name: isP ? myName() : rm ? rm.name : BOTS[i - nH],")
r("  setHat(me, P.hat);\n  $('lobby').classList.add('hide');",
  "  for (const e of ents) if (e.human) setHat(e, e.hat);\n  if (mode === 'host' && net) for (const e of ents) if (e.remote) net.to(e.remote, { t: 'start', you: e.id, qids: Q.map(q => q.id), seats: ents.map(f => ({ n: f.name, c: '#' + f.mesh.mat.color.getHexString(), h: f.hat, hu: f.human ? 1 : 0, x: f.gx, y: f.gy })) });\n  $('lobby').classList.add('hide');")
r("  setPhase('intro'); banner(`${ents.length}마리 알파카 입장 완료!<br>문제가 나오면 O 땅이나 X 땅으로 달려가요`, 2.8);",
  "  $('spd').textContent = '빠르게 ×3';\n  setPhase('intro'); sayAll(`${ents.length}마리 알파카 입장 완료!<br>문제가 나오면 O 땅이나 X 땅으로 달려가요`, 2.8);")
r("  for (const e of ents) if (!e.isPlayer && e.alive) {\n    const knows", "  for (const e of ents) if (!e.human && e.alive) {\n    const knows")
r("판정 순간 ${esc(t.name)}${t.isPlayer ? '(나)' : ''}을(를) 반대쪽으로 보내요","판정 순간 ${esc(t.name)}을(를) 반대쪽으로 보내요")
r("${esc(t.name)}${t.isPlayer ? '(나)' : ''}이(가) 끌려다녀요","${esc(t.name)}이(가) 끌려다녀요")
r("  if (msgs.length) { banner(msgs.join('<br>'), 2.4);","  if (msgs.length) { sayAll(msgs.join('<br>'), 2.4);")
r("  if (e.spitBan > 0) { if (e.isPlayer && bannerT <= 0.3) banner(`침을 맞아서 ${Math.ceil(e.spitBan)}초 동안 뒷발차기를 못 해요`, 1); return; }\n  e.kickCd = KICK_CD; e.kickT = 0.35;",
  "  if (e.spitBan > 0) { if (e.human && (e !== me || bannerT <= 0.3)) say(e, `침을 맞아서 ${Math.ceil(e.spitBan)}초 동안 뒷발차기를 못 해요`, 1); return; }\n  e.kickCd = KICK_CD; e.kickT = 0.35; e.kc = (e.kc || 0) + 1;")
r("pushed = true; if (t.isPlayer) banner(`${esc(e.name)}에게 뒷발로 차였어요!`, 1.2); }","pushed = true; if (t.human) say(t, `${esc(e.name)}에게 뒷발로 차였어요!`, 1.2); }")
r("""  e.spitCd = SPIT_CD; e.spitT = 0.4;
  const f = frontTarget(e), sz = e.size > 1 ? 2.7 : 1;""","""  e.spitCd = SPIT_CD; e.sc = (e.sc || 0) + 1;
  spitFx(e, frontTarget(e), true);
}
function spitFx(e, f, real) {
  e.spitT = 0.4;
  const sz = e.size > 1 ? 2.7 : 1;""")
r("  spits.push({ m, a, b, t: -0.18, d: 0.22 + a.distanceTo(b) * 0.04, target: f.t ? f.t.id : -1, from: e.id });",
  "  spits.push({ m, a, b, t: -0.18, d: 0.22 + a.distanceTo(b) * 0.04, target: real && f.t ? f.t.id : -1, from: e.id });")
r("        if (t.isPlayer) { banner(`${esc(ents[sp.from].name)}의 침에 맞았어요!<br>5초 동안 뒷발차기를 못 해요`, 1.6); beep(250, 0.25, 'sine', 0.06, 120); }\n        else if (sp.from === 0) banner(`${esc(t.name)}에게 침 명중! 5초 동안 뒷발차기 금지`, 1.2);",
  "        if (t.human) { say(t, `${esc(ents[sp.from].name)}의 침에 맞았어요!<br>5초 동안 뒷발차기를 못 해요`, 1.6); if (t === me) beep(250, 0.25, 'sine', 0.06, 120); }\n        else if (ents[sp.from].human) say(ents[sp.from], `${esc(t.name)}에게 침 명중! 5초 동안 뒷발차기 금지`, 1.2);")
r("    for (const e of ents) if (!e.isPlayer && e.alive) botTick(e, dt);",
  """    for (const e of ents) if (!e.human && e.alive) botTick(e, dt);
    for (const e of ents) if (e.remote && e.alive && e.inp && e.inp.d && e.moveCd <= 0) { if (e.inp.turn) { e.fx = e.inp.d[0]; e.fy = e.inp.d[1]; } else { tryMove(e, e.inp.d[0], e.inp.d[1]); e.moveCd = MOVE_CD; } }""")
r("if (!o || o.isPlayer || o.size !== 1","if (!o || o.human || o.size !== 1")
r("  e.fly = { fx, fz, t: 0, d: 0.75 };\n  beep(500, 0.5, 'sawtooth', 0.05, 1200);","  e.fly = { fx, fz, t: 0, d: 0.75 }; e.flc = (e.flc || 0) + 1;\n  beep(500, 0.5, 'sawtooth', 0.05, 1200);")
r("if (flyOpposite(t)) banner(`${esc(t.name)}${t.isPlayer ? '(나)' : ''}이(가) 반대쪽으로 날아가요!`, 1.4); }","if (flyOpposite(t)) sayAll(`${esc(t.name)}이(가) 반대쪽으로 날아가요!`, 1.4); }")
r("if (f && flyOpposite(f)) banner(`정답 칸 1등 ${esc(f.name)}${f.isPlayer ? '(나)' : ''}이(가) 날아가요!`, 1.4); }","if (f && flyOpposite(f)) sayAll(`정답 칸 1등 ${esc(f.name)}이(가) 날아가요!`, 1.4); }")
r("        if (e.shield) { e.shield = false; setBubble(e, false); saved++; if (e.isPlayer) banner('1회 무적 덕분에 살아남았어요!', 2); continue; }",
  "        if (e.shield) { e.shield = false; setBubble(e, false); saved++; if (e.human) { say(e, '1회 무적 덕분에 살아남았어요!', 2); e.savedR = round; } continue; }")
r("      if (out) fields[wrong].drop = 1;","      if (out) { fields[wrong].drop = 1; if (mode === 'host' && net) net.all({ t: 'drop', k: wrong }); }")
old_j = """    const meOut = !me.alive && me.outRound === round;
    $('qans').innerHTML = `정답은 <b style="color:${q.a === 'O' ? 'var(--o)' : 'var(--x)'}">${q.a}</b>${q.note ? ' · ' + esc(q.note) : ''}`;
    if (meOut) { banner(`앗, 떨어졌어요!<br>${round}번 문제에서 탈락했어요`, 2.6); beep(400, 0.8, 'sine', 0.08, 90); $('spd').classList.remove('hide'); $('quit').classList.remove('hide'); camMode = 'over'; }
    else if (roundFx.all) banner(`전체 생존 카드! 이번 판은 아무도 떨어지지 않아요`, 2.2);
    else if (me.alive && me.region === q.a) { banner(`정답! ${losers.length ? `${out}마리가 떨어졌어요` : '모두 맞혔어요'}${roundFirst === me ? '<br>내가 이번 판 1등!' : ''}`, 2.2); beep(880, 0.15, 'triangle'); setTimeout(() => beep(1175, 0.2, 'triangle'), 120); }
    else if (out) banner(`${out}마리가 떨어졌어요`, 1.8);
    if (out) setTimeout(() => beep(300, 0.6, 'sine', 0.04, 80), 50);"""
new_j = """    showAnswer(q);
    for (const h of humans()) {
      if (h.savedR === round) continue;
      if (!h.alive && h.outRound === round) say(h, `앗, 떨어졌어요!<br>${round}번 문제에서 탈락했어요`, 2.6);
      else if (roundFx.all) say(h, `전체 생존 카드! 이번 판은 아무도 떨어지지 않아요`, 2.2);
      else if (h.alive && h.region === q.a) say(h, `정답! ${losers.length ? `${out}마리가 떨어졌어요` : '모두 맞혔어요'}${roundFirst === h ? '<br>내가 이번 판 1등!' : ''}`, 2.2);
      else if (out) say(h, `${out}마리가 떨어졌어요`, 1.8);
    }
    judgeSounds(out);"""
r(old_j,new_j)
r("function judgeTick() {","""function showAnswer(q) { $('qans').innerHTML = `정답은 <b style="color:${q.a === 'O' ? 'var(--o)' : 'var(--x)'}">${q.a}</b>${q.note ? ' · ' + esc(q.note) : ''}`; }
function judgeSounds(out) { // 이 기기의 내 알파카 기준 소리와 버튼
  const q = Q[round - 1];
  if (!me.alive && me.outRound === round) { beep(400, 0.8, 'sine', 0.08, 90); if (mode === 'solo') $('spd').classList.remove('hide'); $('quit').textContent = mode === 'solo' ? '대기실로' : '방 나가기'; $('quit').classList.toggle('hide', mode === 'host'); camMode = 'over'; }
  else if (me.alive && me.region === q.a) { beep(880, 0.15, 'triangle'); setTimeout(() => beep(1175, 0.2, 'triangle'), 120); }
  if (out) setTimeout(() => beep(300, 0.6, 'sine', 0.04, 80), 50);
}
function judgeTick() {""")
r("""    if (roundFirst.isPlayer) openCards();
    else { const type = drawCard(); const others = ents.filter(e => e.alive && e !== roundFirst); pending = { holder: roundFirst.id, type, target: CARDS[type].t && others.length ? pick(others).id : null }; banner(`이번 판 1등 ${esc(roundFirst.name)}이(가) 카드를 뽑았어요<br>다음 판에 공개돼요`, 1.6); pickWait = 1.8; }""",
"""    const hand = [drawCard(), drawCard(), drawCard()], h = roundFirst;
    const others = ents.filter(e => e.alive && e !== h);
    if (h.isPlayer) { pickWait = 1e9; openCards(hand, (type, target) => { pending = { holder: me.id, type, target }; pickWait = target != null ? 1.2 : 0.3; }); }
    else if (h.remote && net) { pickWait = 1e9; pickHand = hand; pickDeadline = clock + 22; net.to(h.remote, { t: 'cards', hand }); sayAll(`이번 판 1등 ${esc(h.name)}이(가) 카드를 고르고 있어요`, 2); }
    else { const type = pick(hand); pending = { holder: h.id, type, target: CARDS[type].t && others.length ? pick(others).id : null }; sayAll(`이번 판 1등 ${esc(h.name)}이(가) 카드를 뽑았어요<br>다음 판에 공개돼요`, 1.6); pickWait = 1.8; }""")
r("""function openCards() {
  pickWait = 1e9;
  const hand = [drawCard(), drawCard(), drawCard()], box = $('cards');""","""function openCards(hand, done) {
  const box = $('cards');""")
r("  let done = false;\n  const choose = i => {\n    if (done) return; done = true;","  let chosen = false;\n  const choose = i => {\n    if (chosen) return; chosen = true;")
r("    setTimeout(() => { $('mCard').classList.add('hide'); if (c.t) openTargets(k); else { pending = { holder: me.id, type: k, target: null }; pickWait = 0.3; } }, 1400);",
  "    setTimeout(() => { $('mCard').classList.add('hide'); if (c.t) openTargets(k, done); else done(k, null); }, 1400);")
r("""function openTargets(k) {
  const list = ents.filter(e => e.alive && e !== me);
  if (!list.length) { pending = { holder: me.id, type: k, target: null }; pickWait = 0.3; return; }""","""function openTargets(k, done) {
  const list = ents.filter(e => e.alive && e !== me);
  if (!list.length) { done(k, null); return; }""")
r("  let left = 10, done = false;\n","  let left = 10, fin = false;\n")
r("  const set = id => { if (done) return; done = true; clearInterval(pickTimer); $('mTgt').classList.add('hide'); pending = { holder: me.id, type: k, target: id }; banner(`${CARDS[k].n} 카드를 ${esc(ents[id].name)}에게 다음 판에 써요`, 1.4); pickWait = 1.2; };",
  "  const set = id => { if (fin) return; fin = true; clearInterval(pickTimer); $('mTgt').classList.add('hide'); banner(`${CARDS[k].n} 카드를 ${esc(ents[id].name)}에게 다음 판에 써요`, 1.4); done(k, id); };")
open(p,'w').write(s); print('ok A')
