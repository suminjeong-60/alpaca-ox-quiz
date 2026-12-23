import sys
p=sys.argv[1]; s=open(p).read()
def r(a,b):
    global s
    assert a in s, a[:70]
    s=s.replace(a,b,1)
r("  blank: { n: '꽝', d: '아무 일도 일어나지 않아요.', w: 20 },",
  "  cat: { n: '종목 고르기', d: '다음 문제의 종목을 직접 골라요.', w: 12, cat: true },\n  blank: { n: '꽝', d: '아무 일도 일어나지 않아요.', w: 20 },")
r("const KNOW = [","const CATS = ['역사', '수도', '과학', '수학', '상식', '넌센스', '영어', '속담·사자성어'];\nconst KNOW = [")
# 카드 발동: 종목 바꾸기 (startRound 안, msgs 처리 전에 q 다시 읽기)
r("  const q = Q[round - 1];\n  roundFx = {}; roundFirst = null; judgeStage = 0; setGold(null);",
  "  let q = Q[round - 1];\n  roundFx = {}; roundFirst = null; judgeStage = 0; setGold(null);\n  if (pending && pending.type === 'cat' && ents[pending.holder] && ents[pending.holder].alive) {\n    const cat = CATS[pending.target] || pick(CATS), used = new Set(Q.map(x => x.id)), recent = new Set(store.seen.slice(-900));\n    let pool = qs.filter(x => x.cat === cat && !used.has(x.id) && !recent.has(x.id)); if (!pool.length) pool = qs.filter(x => x.cat === cat && !used.has(x.id));\n    if (pool.length) { Q[round - 1] = q = pick(pool); store.seen.push(q.id); }\n  }")
r("      else if (pending.type === 'blank') msgs.push(`${esc(h.name)}의 카드는 <b>꽝</b>이었어요`);",
  "      else if (pending.type === 'blank') msgs.push(`${esc(h.name)}의 카드는 <b>꽝</b>이었어요`);\n      else if (pending.type === 'cat') msgs.push(`${esc(h.name)}의 <b>종목 고르기</b>!<br>이번 문제는 '${esc(q.cat)}' 종목이에요`);")
# 봇: 종목 무작위
r("pending = { holder: h.id, type, target: CARDS[type].t && others.length ? pick(others).id : null }; sayAll(`이번 판 1등",
  "pending = { holder: h.id, type, target: CARDS[type].cat ? Math.floor(Math.random() * CATS.length) : CARDS[type].t && others.length ? pick(others).id : null }; sayAll(`이번 판 1등")
r("if (pickHand && clock > pickDeadline) { const h = roundFirst, type = pick(pickHand), others = ents.filter(e => e.alive && e !== h); pending = { holder: h.id, type, target: CARDS[type].t && others.length ? pick(others).id : null };",
  "if (pickHand && clock > pickDeadline) { const h = roundFirst, type = pick(pickHand), others = ents.filter(e => e.alive && e !== h); pending = { holder: h.id, type, target: CARDS[type].cat ? Math.floor(Math.random() * CATS.length) : CARDS[type].t && others.length ? pick(others).id : null };")
# 원격 pick 검증
r("    const type = pickHand.includes(m.type) ? m.type : pick(pickHand), tg = ents[m.target];\n    pending = { holder: e.id, type, target: CARDS[type].t && tg && tg.alive && tg !== e ? tg.id : null };",
  "    const type = pickHand.includes(m.type) ? m.type : pick(pickHand), tg = ents[m.target];\n    pending = { holder: e.id, type, target: CARDS[type].cat ? (m.target >= 0 && m.target < CATS.length ? m.target | 0 : 0) : CARDS[type].t && tg && tg.alive && tg !== e ? tg.id : null };")
# 카드 고른 뒤 종목 창
r("    setTimeout(() => { $('mCard').classList.add('hide'); if (c.t) openTargets(k, done); else done(k, null); }, 1400);",
  "    setTimeout(() => { $('mCard').classList.add('hide'); if (c.cat) openCats(k, done); else if (c.t) openTargets(k, done); else done(k, null); }, 1400);")
r("function openTargets(k, done) {","""function openCats(k, done) {
  $('tgtTitle').textContent = '다음 문제 종목을 골라요';
  const box = $('tgt');
  box.innerHTML = CATS.map((c, i) => `<button data-i="${i}">${esc(c)}</button>`).join('');
  $('mTgt').classList.remove('hide');
  let left = 10, fin = false;
  const set = i => { if (fin) return; fin = true; clearInterval(pickTimer); $('mTgt').classList.add('hide'); banner(`다음 문제는 '${esc(CATS[i])}' 종목이에요`, 1.4); done(k, i); };
  [...box.children].forEach(b => b.onclick = () => set(+b.dataset.i));
  $('tgtLeft').textContent = `${left}초 안에 고르지 않으면 무작위로 정해요`;
  clearInterval(pickTimer);
  pickTimer = setInterval(() => { left--; $('tgtLeft').textContent = `${left}초 안에 고르지 않으면 무작위로 정해요`; if (left <= 0) set(Math.floor(Math.random() * CATS.length)); }, 1000);
}
function openTargets(k, done) {""")
# 스냅숏에 현재 문제 id
r("  return { t: 's', ph: phase, pt: +pt.toFixed(2), r: round, js: judgeStage,","  return { t: 's', q: Q[round - 1] ? Q[round - 1].id : -1, ph: phase, pt: +pt.toFixed(2), r: round, js: judgeStage,")
r("  const newRound = (m.r | 0) !== round; round = Math.max(0, Math.min(ROUNDS, m.r | 0)); judgeStage = m.js | 0;",
  "  const newRound = (m.r | 0) !== round; round = Math.max(0, Math.min(ROUNDS, m.r | 0)); judgeStage = m.js | 0;\n  if (round > 0 && Q[round - 1] && m.q !== Q[round - 1].id) { const nq = qs.find(x => x.id === m.q); if (nq) { Q[round - 1] = nq; if (phase === 'read' || phase === 'answer') showQuestion(nq); } }")
# 방장 표시 고침
r("${p.host ? '<b>방장</b>' : ''}","${p.host || p.pid === 'host' ? '<b>방장</b>' : ''}")
# Claude 페이지 안에서는 친구 방 숨김
r("function netNote(t) { $('netNote').textContent = t; }","""function netNote(t) { $('netNote').textContent = t; }
const inClaude = (() => { try { return !!window.claude || /claude\\.(ai|site)$|claudeusercontent/.test(location.hostname); } catch (e) { return true; } })();""")
r("  if (!window.Peer && !window.__oxTransport) { netNote('이 화면에서는 친구 방을 쓸 수 없어요. 게임 웹사이트에서 열어 주세요.'); return; }\n  const AB",
  "  if ((inClaude || !window.Peer) && !window.__oxTransport) { netNote('여기서는 친구 방을 쓸 수 없어요. 게임 웹사이트에서 열어 주세요.'); return; }\n  const AB")
r("  if (!window.Peer && !window.__oxTransport) { netNote('이 화면에서는 친구 방을 쓸 수 없어요. 게임 웹사이트에서 열어 주세요.'); return; }\n  mode = 'client';",
  "  if ((inClaude || !window.Peer) && !window.__oxTransport) { netNote('여기서는 친구 방을 쓸 수 없어요. 게임 웹사이트에서 열어 주세요.'); return; }\n  mode = 'client';")
open(p,'w').write(s); print('ok C')
