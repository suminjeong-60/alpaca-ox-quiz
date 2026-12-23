import sys
p=sys.argv[1] if len(sys.argv)>1 else '/home/user/site2/game.js'; s=open(p).read()
def R(old,new,n=1):
    global s
    c=s.count(old); assert c==n,(c,old[:90]); s=s.replace(old,new)
# 경험치: 순위로
R("const lvOf = xp =>","const XP_LAST = Math.ceil(LV_NEED[2] / 20), XP_TOP = [XP_LAST * 3, XP_LAST * 2, Math.round(XP_LAST * 1.5)]; // 4등부터 꼴찌는 모두 같아요: 1레벨에서 꼴찌 20판이면 첫 레벨 업. 1·2·3등은 3배·2배·1.5배\nconst lvOf = xp =>")
# 맞힌 문제 수, 적중 수 세기
R("    for (const e of winners) { e.score += 10 * q.stars; e.dance = true; }","    for (const e of winners) { e.score += 10 * q.stars; e.dance = true; e.correct = (e.correct || 0) + 1; }")
R("    for (const e of win) e.score += 10 * q.stars;","    for (const e of win) { e.score += 10 * q.stars; e.correct = (e.correct || 0) + 1; }")
R("    if (t.shield || t.frozen) { t.knock = 0.25; continue; }\n    t.stun = 1;\n","    if (t.shield || t.frozen) { t.knock = 0.25; continue; }\n    t.stun = 1; e.hits = (e.hits || 0) + 1;\n")
R("    t.stun = 1; // 맞으면 1초 동안 굳어요","    t.stun = 1; e.hits = (e.hits || 0) + 1; // 맞으면 1초 동안 굳어요")
R("        t.spitBan = SPIT_BAN; t.knock = 0.25; t.banBy = fs.B;","        t.spitBan = SPIT_BAN; t.knock = 0.25; t.banBy = fs.B; ents[sp.from].hits = (ents[sp.from].hits || 0) + 1;")
R("        v.spitBan = SPIT_BAN; v.banBy = '두더지';","        v.spitBan = SPIT_BAN; v.banBy = '두더지'; e.hits = (e.hits || 0) + 1;")
# 순위
old=s[s.index("function placeOrder(list) {"):s.index("function finishGame() {")]
s=s.replace(old,"function placeOrder(list) { // 순위: 끝까지 살아남은 캐릭터 먼저(탈락은 늦게 떨어진 순), 같으면 맞힌 문제 수, 그다음 공격 적중 수, 그다음 점수\n  return list.slice().sort((a, b) => (b.alive - a.alive) || (a.alive ? 0 : (b.outRound || 0) - (a.outRound || 0)) || (b.correct || 0) - (a.correct || 0) || (b.hits || 0) - (a.hits || 0) || b.score - a.score || a.id - b.id);\n}\n")
R("""  const surv = ents.filter(e => e.alive).sort((a, b) => b.score - a.score || b.firsts - a.firsts || a.id - b.id);
  const earned = new Map();
  surv.forEach((e, i) => earned.set(e.id, 100 + ([100, 50, 20][i] || 0)));
  if (!surv.length) placeOrder(ents).slice(0, 3).forEach((e, i) => earned.set(e.id, [100, 50, 20][i])); // 모두 탈락하면 가장 오래 버틴 순서로 1·2·3등""",
"""  const order = placeOrder(ents), earned = new Map(), xpm = new Map();
  order.forEach((e, i) => { const v = (e.alive ? 100 : 0) + ([100, 50, 20][i] || 0); if (v) earned.set(e.id, v); xpm.set(e.id, i < 3 ? XP_TOP[i] : XP_LAST); }); // 살아남으면 100P, 1·2·3등은 100·50·20P 더""")
R("net.all({ t: 'end', es: ents.map(e => [e.score, e.alive ? 1 : 0, e.outRound || 0, earned.get(e.id) || 0]) });\n  showResults(earned);",
  "net.all({ t: 'end', es: ents.map(e => [e.score, e.alive ? 1 : 0, e.outRound || 0, earned.get(e.id) || 0, xpm.get(e.id) || XP_LAST, e.correct || 0, e.hits || 0]) });\n  showResults(earned, xpm);")
R("m.es.forEach((a, i) => { const e = ents[i]; if (!e || !Array.isArray(a)) return; e.score = a[0] | 0; if (!a[1] && e.alive) { e.alive = false; } e.outRound = a[2] | 0; earned.set(i, a[3] | 0); });\n    showResults(earned);",
  "const xpm = new Map(); m.es.forEach((a, i) => { const e = ents[i]; if (!e || !Array.isArray(a)) return; e.score = a[0] | 0; if (!a[1] && e.alive) { e.alive = false; } e.outRound = a[2] | 0; earned.set(i, a[3] | 0); xpm.set(i, Math.max(0, Math.min(XP_TOP[0], a[4] | 0)) || XP_LAST); e.correct = a[5] | 0; e.hits = a[6] | 0; });\n    showResults(earned, xpm);")
R("function showResults(earned) {","function showResults(earned, xpm) {")
R("  const surv = ents.filter(e => e.alive).sort((a, b) => b.score - a.score || (earned.get(b.id) || 0) - (earned.get(a.id) || 0) || a.id - b.id);",
  "  const surv = placeOrder(ents).filter(e => e.alive);")
R("const lv0 = myLv(), gain = xpDone ? 0 : Math.max(0, me.score | 0);","const lv0 = myLv(), gain = xpDone ? 0 : (xpm && xpm.get(me.id)) || XP_LAST;")
R("  if (!xpDone) { xpDone = true; P.xp += gain; } // 이번 판 내 점수만큼 경험치","  if (!xpDone) { xpDone = true; P.xp += gain; } // 순위만큼 경험치: 1·2·3등은 더, 4등부터는 모두 같아요")
R("<td>${e.score}점</td><td>+${earned.get(e.id) || 0}P</td></tr>`).join('');","<td>${e.correct || 0}개 맞힘 · 적중 ${e.hits || 0}</td><td>+${earned.get(e.id) || 0}P</td></tr>`).join('');")
R("<td>${me.score}점</td><td>+${myE}P</td></tr>` : '';","<td>${me.correct || 0}개 맞힘 · 적중 ${me.hits || 0}</td><td>+${myE}P</td></tr>` : '';")
R("surv.length ? '살아남으면 100P, 점수 1·2·3등은 100·50·20P를 더 받아요.' :","surv.length ? `순위는 끝까지 살아남은 순서, 같으면 맞힌 문제 수, 그다음 공격 적중 수로 정해요. 살아남으면 100P, 1·2·3등은 100·50·20P를 더 받아요. 경험치는 1등 ${XP_TOP[0]}, 2등 ${XP_TOP[1]}, 3등 ${XP_TOP[2]}, 4등부터 ${XP_LAST}예요.` :")
R("a: `뒤 칸의 캐릭터를 1칸 밀고 1초 굳혀요.","a: `뒤 칸의 캐릭터를 2칸 밀고(뒤가 막히면 1칸) 1초 굳혀요.")
open(p,'w').write(s); print('ok')
s=open(p).read(); s=s.replace("(점수 ${myRank + 1}등)","(${myRank + 1}등)"); open(p,'w').write(s)
