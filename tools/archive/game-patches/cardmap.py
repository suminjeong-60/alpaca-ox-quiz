import sys
g, h = sys.argv[1], sys.argv[2]
s = open(g, encoding='utf-8').read()
def rep(a, b, cnt=1):
    global s
    assert s.count(a) == cnt, (a[:80], s.count(a)); s = s.replace(a, b)
# 1) 보물상자: 3번 맞아야 열려요
rep("마비 효과 2번에 열려 하트가 나와요.", "마비 효과 3번에 열려 하트가 나와요.")
rep("마비 효과 2번 맞으면 열려 하트", "마비 효과 3번 맞으면 열려 하트")
rep("if (c.hits >= 2) { c.open = true; sayAll('보물상자가 열렸어요! 하트를 먼저 가져가면 이번 문제는 무조건 살아남아요', 2);",
    "if (c.hits >= CHEST_HITS) { c.open = true; sayAll('보물상자가 열렸어요! 하트를 먼저 가져가면 이번 문제는 무조건 살아남고 카드도 한 장 받아요', 2);")
rep("let chests = [], chestSeq = 0;", "const CHEST_HITS = 3; let chests = [], chestSeq = 0;")
# 2) 맵 선택 카드
rep("  blank: { n: '꽝', d: '아무 일도 일어나지 않아요.', w: 20 },",
    "  map: { n: '맵 선택', d: '다음 문제부터 경기장을 직접 골라요. 게임이 끝날 때까지 그 경기장이에요.', w: 12, map: true },\n  blank: { n: '꽝', d: '아무 일도 일어나지 않아요.', w: 20 },")
rep("const drawCard = () => { const ks = Object.keys(CARDS); let s = ks.reduce((a, k) => a + CARDS[k].w, 0) * Math.random(); for (const k of ks) { s -= CARDS[k].w; if (s <= 0) return k; } return 'blank'; };",
    "const drawCard = (blankX = 1) => { const ks = Object.keys(CARDS), wt = k => CARDS[k].w * (k === 'blank' ? blankX : 1); let s = ks.reduce((a, k) => a + wt(k), 0) * Math.random(); for (const k of ks) { s -= wt(k); if (s <= 0) return k; } return 'blank'; }; // 하트 카드는 꽝 확률 2배(blankX 2)")
# 카드 효과를 함수로: 1등 카드와 하트 카드 모두
a = s.index("  // 카드 효과 발동\n  const msgs = [];\n  if (pending) {")
b = s.index("    pending = null;\n  }\n", a) + len("    pending = null;\n  }\n")
old = s[a:b]
inner_start = old.index("    const h = ents[pending.holder]")
inner_end = old.index("    pending = null;\n")
body = old[inner_start:inner_end]
body = body.replace("pending.", "p.")
new = "  // 카드 효과 발동 (1등이 고른 카드, 하트에서 나온 카드)\n  const msgs = [];\n  for (const p of [pending, ...heartCards]) if (p && ents[p.holder]) {\n" + body + "  }\n  pending = null; heartCards = [];\n"
s = s[:a] + new + s[b:]
rep("      else if (p.type === 'cat') msgs.push(`${esc(h.name)}의 <b>종목 고르기</b>!<br>이번 문제는 '${esc(q.cat)}' 종목이에요`);",
    "      else if (p.type === 'cat') msgs.push(`${esc(h.name)}의 <b>종목 고르기</b>!<br>이번 문제는 '${esc(q.cat)}' 종목이에요`);\n      else if (p.type === 'map') { const k = ARENA_KEYS[p.target] || pick(ARENA_KEYS.filter(x => x !== arena)); setArenaAll(k); msgs.push(`${esc(h.name)}의 <b>맵 선택</b>! 이번 문제부터 <b>${ARENAS[k].n}</b> 경기장이에요<br>${ARENAS[k].tip}`); }")
# 종목 고르기는 1등 카드에만(하트 카드 종목은 무작위로 이미 정해져 있어요)
rep("  if (pending && pending.type === 'cat' && ents[pending.holder] && ents[pending.holder].alive) {\n    const cat = CATS[pending.target] || pick(CATS)",
    "  const catP = [pending, ...heartCards].find(p => p && p.type === 'cat' && ents[p.holder] && ents[p.holder].alive);\n  if (catP) {\n    const cat = CATS[catP.target] || pick(CATS)")
# 전역
rep("let pending = null, roundFx = {}", "let heartCards = []; // 하트에서 나온 카드: 다음 문제 시작에 발동\nlet pending = null, roundFx = {}")
# 하트 줍기 → 카드 한 장
rep("      c.taken = true; e.heart = true; addSilver(e); sayAll(`${esc(e.name)}이(가) 하트를 얻었어요! 이번 문제는 무조건 살아남아요`, 1.8); if (e === me) beep(1046, 0.3, 'triangle', 0.06, 1568); break; } }",
    "      c.taken = true; e.heart = true; addSilver(e); const ck = drawCard(2), cc = CARDS[ck], others = ents.filter(f => f.alive && f !== e);\n      heartCards.push({ holder: e.id, type: ck, target: cc.cat ? Math.floor(Math.random() * CATS.length) : cc.map ? ARENA_KEYS.indexOf(pick(ARENA_KEYS.filter(x => x !== arena))) : cc.t && others.length ? pick(others).id : null });\n      sayAll(`${esc(e.name)}이(가) 하트를 얻었어요! 이번 문제는 무조건 살아남아요<br>하트에서 <b>${cc.n}</b> 카드가 나왔어요${ck === 'blank' ? '' : '. 다음 문제에 발동해요'}`, 2.2); if (e === me) beep(1046, 0.3, 'triangle', 0.06, 1568); break; } }")
# 새 게임에서 비우기
rep("goldE = null; spits.length = 0; spitPool.forEach(m => m.visible = false); fxClear(); setShrink(0); storms = []; chests = []; clearSilver();\n  occ.fill(-1); ents = []; clock = 0; round = 0; pending = null;",
    "goldE = null; spits.length = 0; spitPool.forEach(m => m.visible = false); fxClear(); setShrink(0); storms = []; chests = []; clearSilver();\n  occ.fill(-1); ents = []; clock = 0; round = 0; pending = null; heartCards = [];")
# 경기장 바꾸기(방장 → 손님)
rep("function preloadArenas() {", "function setArenaAll(k) { applyArena(k); if (mode === 'host' && net) net.all({ t: 'arena', a: k }); }\nfunction preloadArenas() {")
rep("  else if (m.t === 'afx') afFromMsg(m);", "  else if (m.t === 'afx') afFromMsg(m);\n  else if (m.t === 'arena' && ARENAS[m.a]) applyArena(m.a);")
# 1등 카드 고르기: 맵 고르기 창
rep("setTimeout(() => { $('mCard').classList.add('hide'); if (c.cat) openCats(k, done); else done(k, null); }, 1400);",
    "setTimeout(() => { $('mCard').classList.add('hide'); if (c.cat) openCats(k, done); else if (c.map) openMaps(k, done); else done(k, null); }, 1400);")
rep("function openTargets(k, done, noAuto) {",
    "function openMaps(k, done) { // 맵 선택 카드: 지금 경기장을 뺀 6곳 중에서\n  $('tgtTitle').textContent = '다음 문제부터 쓸 경기장을 골라요';\n  const box = $('tgt'), list = ARENA_KEYS.filter(x => x !== arena);\n  box.innerHTML = list.map(x => `<button data-k=\"${x}\">${ARENAS[x].n}</button>`).join('');\n  $('mTgt').classList.remove('hide');\n  let left = 10, fin = false;\n  const set = x => { if (fin) return; fin = true; clearInterval(pickTimer); $('mTgt').classList.add('hide'); banner(`다음 문제부터 '${ARENAS[x].n}' 경기장이에요`, 1.4); done(k, ARENA_KEYS.indexOf(x)); };\n  [...box.children].forEach(b => b.onclick = () => set(b.dataset.k));\n  $('tgtLeft').textContent = `${left}초 안에 고르지 않으면 무작위로 정해요`;\n  clearInterval(pickTimer);\n  pickTimer = setInterval(() => { left--; $('tgtLeft').textContent = `${left}초 안에 고르지 않으면 무작위로 정해요`; if (left <= 0) set(pick(list)); }, 1000);\n}\nfunction openTargets(k, done, noAuto) {")
# AI 1등이 맵 카드를 뽑으면 무작위
rep("pending = { holder: h.id, type, target: CARDS[type].cat ? Math.floor(Math.random() * CATS.length) : CARDS[type].t && others.length ? pick(others).id : null };",
    "pending = { holder: h.id, type, target: CARDS[type].cat ? Math.floor(Math.random() * CATS.length) : CARDS[type].map ? ARENA_KEYS.indexOf(pick(ARENA_KEYS.filter(x => x !== arena))) : CARDS[type].t && others.length ? pick(others).id : null };", 2)
# 손님 1등이 고른 맵
rep("pending = { holder: e.id, type, target: CARDS[type].cat ? (m.target >= 0 && m.target < CATS.length ? m.target | 0 : 0) : null };",
    "pending = { holder: e.id, type, target: CARDS[type].cat ? (m.target >= 0 && m.target < CATS.length ? m.target | 0 : 0) : CARDS[type].map ? (m.target >= 0 && m.target < ARENA_KEYS.length ? m.target | 0 : -1) : null };")
rep("window.__ox = { ", "window.__ox = { get heartCards() { return heartCards; }, drawCard, CARDS, setPending2(p) { pending = p; }, startRound, ")
open(g, 'w', encoding='utf-8').write(s)
t = open(h, encoding='utf-8').read()
a = "종목 고르기, 얼음, 보물상자 5개, 공포, 꽝.</li>"
assert t.count(a) == 1
t = t.replace(a, "종목 고르기, 얼음, 보물상자 5개, 공포, 맵 선택(다음 문제부터 경기장을 골라요), 꽝.</li>\n    <li>문제마다 보물상자가 나와요. 마비 효과를 3번 맞으면 열려 하트가 나오고, 하트를 먼저 얻으면 그 문제는 무조건 살아남고 카드도 한 장 받아요(꽝이 나올 확률은 두 배). 그 카드는 다음 문제에 발동해요.</li>")
open(h, 'w', encoding='utf-8').write(t)
