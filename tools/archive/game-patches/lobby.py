import sys
gp=sys.argv[1] if len(sys.argv)>1 else '/home/user/site2/game.js'; hp=sys.argv[2] if len(sys.argv)>2 else '/home/user/site2/index.html'
s=open(gp).read()
def R(old,new,n=1):
    global s
    c=s.count(old); assert c==n,(c,old[:90]); s=s.replace(old,new)
R("P.sp = P.sp || 'alpaca';","""P.sp = P.sp || 'alpaca';
if (!P.uid) P.uid = Math.random().toString(36).slice(2, 10); // 친구 목록에서 나를 알아보는 번호(이 기기)
P.team = P.team === 'W' ? 'W' : 'B';
store.friends = store.friends || {};
const TEAMS = { B: { n: '흑', c: '#3a3840' }, W: { n: '백', c: '#f7f5f0' } };
let view = 'main', gameMode = 'solo'; // 로비/대기방, 개인전/팀전
const myColor = () => gameMode === 'team' ? TEAMS[P.team].c : P.color;
const myRep = () => P.rep && P.rep.sp ? P.rep : { sp: P.sp || 'alpaca', color: P.color, hat: P.hat };""")
# 인사 메시지
R("net.send({ t: 'hello', name: myName(), color: P.color, hat: P.hat, sp: P.sp, lv: myLv() })","net.send(helloMsg())",3)
R("function roomProfile() { if (mode === 'host' && roster[0]) { Object.assign(roster[0], { name: myName(), color: P.color, hat: P.hat, sp: P.sp, lv: myLv() });",
  "const helloMsg = () => ({ t: 'hello', name: myName(), color: myColor(), hat: P.hat, sp: P.sp, lv: myLv(), u: P.uid, x: P.xp | 0, rp: myRep(), tm: P.team });\nconst cleanRep = r => r && typeof r === 'object' ? { sp: cleanSp(r.sp), color: cleanColor(r.color), hat: cleanHat(r.hat) } : null;\nconst cleanUid = u => String(u || '').replace(/[^a-z0-9]/gi, '').slice(0, 12);\nfunction roomProfile() { if (me && phase === 'lobby') me.mesh.mat.color.set(myColor()); if (mode === 'host' && roster[0]) { Object.assign(roster[0], { name: myName(), color: myColor(), hat: P.hat, sp: P.sp, lv: myLv(), uid: P.uid, xp: P.xp | 0, rep: myRep(), team: P.team });")
R("roster = [{ pid: 'host', name: myName(), color: P.color, hat: P.hat, sp: P.sp, lv: myLv() }]; renderRoom();","roster = [{ pid: 'host', name: myName(), color: myColor(), hat: P.hat, sp: P.sp, lv: myLv(), uid: P.uid, xp: P.xp | 0, rep: myRep(), team: P.team }]; renderRoom();")
R("p.sp = cleanSp(m.sp); p.lv = cleanLv(m.lv);","p.sp = cleanSp(m.sp); p.lv = cleanLv(m.lv); p.uid = cleanUid(m.u); p.xp = Math.max(0, +m.x || 0) | 0; p.rep = cleanRep(m.rp); p.team = m.tm === 'W' ? 'W' : 'B'; if (gameMode === 'team') p.color = TEAMS[p.team].c; touchFriends();")
R("roster.map(p => ({ s: p.sp, n: p.name, c: p.color, h: p.hat, l: p.lv || 0, host: p.pid === 'host' ? 1 : 0, r: p.pid === 'host' || p.ready ? 1 : 0 })), bots: P.bots });",
  "roster.map(p => ({ s: p.sp, n: p.name, c: p.color, h: p.hat, l: p.lv || 0, host: p.pid === 'host' ? 1 : 0, r: p.pid === 'host' || p.ready ? 1 : 0, u: p.uid || '', x: p.xp || 0, rp: p.rep || null, tm: p.team || 'B' })), bots: P.bots, gm: gameMode });")
R("roster = (Array.isArray(m.ps) ? m.ps : []).slice(0, 12).map(p => ({ sp: cleanSp(p.s), name: cleanName(p.n), color: cleanColor(p.c), hat: cleanHat(p.h), lv: cleanLv(p.l), host: !!p.host, ready: !!p.r }));",
  "roster = (Array.isArray(m.ps) ? m.ps : []).slice(0, 12).map(p => ({ sp: cleanSp(p.s), name: cleanName(p.n), color: cleanColor(p.c), hat: cleanHat(p.h), lv: cleanLv(p.l), host: !!p.host, ready: !!p.r, uid: cleanUid(p.u), xp: Math.max(0, +p.x || 0) | 0, rep: cleanRep(p.rp), team: p.tm === 'W' ? 'W' : 'B' })); const gm = m.gm === 'team' ? 'team' : 'solo'; if (gm !== gameMode) { gameMode = gm; if (me && phase === 'lobby') me.mesh.mat.color.set(myColor()); } touchFriends();")
# 새 게임: 팀 색
R("  const nH = 1 + seatsH.length, total = nH + Math.max(0, Math.min(PLAYERS - nH, P.bots | 0));\n  for (let i = 0; i < total; i++) {\n    const isP = i === 0, rm = i > 0 && i < nH ? seatsH[i - 1] : null, sp = isP ? cleanSp(P.sp) : rm ? cleanSp(rm.sp) : botSp(), color = isP ? P.color : rm ? rm.color : sp === 'alpaca' ? pick(PALETTE) : '#ffffff';",
  "  const nH = 1 + seatsH.length, total = nH + Math.max(0, Math.min(PLAYERS - nH, P.bots | 0)); let nB = 0, nW = 0;\n  for (let i = 0; i < total; i++) {\n    const isP = i === 0, rm = i > 0 && i < nH ? seatsH[i - 1] : null, sp = isP ? cleanSp(P.sp) : rm ? cleanSp(rm.sp) : botSp();\n    const tm = gameMode === 'team' ? (isP ? P.team : rm ? (rm.team === 'W' ? 'W' : 'B') : (nB <= nW ? 'B' : 'W')) : null; if (tm === 'B') nB++; else if (tm === 'W') nW++; // 팀전: 흑·백만, AI는 인원 맞춰 나눠요\n    const color = tm ? TEAMS[tm].c : isP ? P.color : rm ? rm.color : sp === 'alpaca' ? pick(PALETTE) : '#ffffff';")
R("mesh: makeAlpacaMesh(color, sp), outRound: 0, lv: isP ? myLv() : rm ? cleanLv(rm.lv) : 0 };","mesh: makeAlpacaMesh(color, sp), outRound: 0, lv: isP ? myLv() : rm ? cleanLv(rm.lv) : 0, team: tm };")
R("hu: f.human ? 1 : 0, x: f.gx, y: f.gy, l: f.lv || 0 })) });","hu: f.human ? 1 : 0, x: f.gx, y: f.gy, l: f.lv || 0, tm: f.team || '' })), gm: gameMode });")
R("mesh: makeAlpacaMesh(cleanColor(st.c), cleanSp(st.s)), outRound: 0, lv: cleanLv(st.l) };","mesh: makeAlpacaMesh(cleanColor(st.c), cleanSp(st.s)), outRound: 0, lv: cleanLv(st.l), team: st.tm === 'B' || st.tm === 'W' ? st.tm : null };")
R("  Q = m.qids.slice(0, ROUNDS).map(id => byId.get(id)).filter(Boolean);\n  m.seats","  Q = m.qids.slice(0, ROUNDS).map(id => byId.get(id)).filter(Boolean); gameMode = m.gm === 'team' ? 'team' : 'solo';\n  m.seats")
# 팀전 점수: 한 판 1등 팀 전원 +10
R("    if (roundFirst) { roundFirst.score += 10; roundFirst.firsts++;","    if (roundFirst && roundFirst.team) for (const e of ents) if (e !== roundFirst && e.team === roundFirst.team) e.score += 10; // 팀전: 1등 팀 전원도 1등 점수\n    if (roundFirst) { roundFirst.score += 10; roundFirst.firsts++;")
# 팀전 결과
R("  if (!surv.length) placeOrder(ents).slice(0, 3).forEach((e, i) => earned.set(e.id, [100, 50, 20][i])); // 모두 탈락하면 가장 오래 버틴 순서로 1·2·3등",
  "  if (!surv.length) placeOrder(ents).slice(0, 3).forEach((e, i) => earned.set(e.id, [100, 50, 20][i])); // 모두 탈락하면 가장 오래 버틴 순서로 1·2·3등\n  if (gameMode === 'team') { const T = teamResult(); earned.clear(); for (const e of ents) earned.set(e.id, e.team === T.win ? 150 : e.alive ? 100 : 0); } // 팀전: 이긴 팀 전원 150P(개인전 2등과 같아요), 진 팀은 살아남으면 100P")
R("function showResults(earned) {","function teamResult() { // 팀 점수 합이 높은 팀이 우승, 같으면 마지막 1등의 팀\n  const tot = { B: 0, W: 0 }; for (const e of ents) if (e.team) tot[e.team] += e.score;\n  const win = tot.B === tot.W ? ((placeOrder(ents)[0] || {}).team || 'B') : tot.B > tot.W ? 'B' : 'W'; return { tot, win };\n}\nfunction showResults(earned) {")
R("  $('res').innerHTML = `<h2>${title}</h2>",
  "  const T = gameMode === 'team' ? teamResult() : null, title2 = T ? `${TEAMS[T.win].n}팀 우승! ${me.team === T.win ? '우리 팀이 이겼어요' : '아쉽게 졌어요'}` : title;\n  const teamLine = T ? `<p class=\"big\">흑팀 ${T.tot.B.toLocaleString()}점 : 백팀 ${T.tot.W.toLocaleString()}점</p>` : '';\n  $('res').innerHTML = `<h2>${title2}</h2>${teamLine}")
R("<p class=\"cash\">${surv.length ? '살아남으면 100P, 점수 1·2·3등은 100·50·20P를 더 받아요.' :","<p class=\"cash\">${T ? '팀전: 팀원 점수를 합해 이긴 팀 전원이 150P(개인전 2등과 같아요)를 받고, 진 팀은 살아남으면 100P를 받아요.' : surv.length ? '살아남으면 100P, 점수 1·2·3등은 100·50·20P를 더 받아요.' :")
R("<td>${cloverImg(e.lv)}${esc(e.name)}${e.alive ? '' : ` <small>(${e.outRound}번 탈락)</small>`}</td>","<td>${e.human ? cloverImg(e.lv) : '<span class=\"ai\">AI</span>'}${esc(e.name)}${e.team ? ` <small>${TEAMS[e.team].n}</small>` : ''}${e.alive ? '' : ` <small>(${e.outRound}번 탈락)</small>`}</td>")
R("<button class=\"main\" id=\"toLobby\">대기실로</button>`;","<button class=\"main\" id=\"toLobby\">대기방으로</button><button id=\"toMain\">로비로</button>`;")
R("  $('toLobby').onclick = () => { $('mRes').classList.add('hide'); openLobby(); };","  $('toLobby').onclick = () => { $('mRes').classList.add('hide'); openLobby(); };\n  $('toMain').onclick = () => { $('mRes').classList.add('hide'); leaveRoom(''); if (phase !== 'lobby') openLobby(); setView('main'); };")
R("<span class=\"bot\">봇</span>","<span class=\"bot\">AI</span>")
# AI 표시: 이름표 클로버 자리에
R("  const c = document.createElement('canvas'), g = c.getContext('2d'), font = '30px Jua, sans-serif', cl = lv ? 38 : 0;","  const ai = kind === 'b', c = document.createElement('canvas'), g = c.getContext('2d'), font = '30px Jua, sans-serif', cl = lv || ai ? 38 : 0;")
R("  if (lv) drawClover(g, 26, 20, 16, lv); // 이름 앞 클로버","  if (ai) { g.fillStyle = '#7a7290'; g.beginPath(); g.roundRect ? g.roundRect(8, 10, 34, 26, 8) : g.rect(8, 10, 34, 26); g.fill(); g.fillStyle = '#fff'; g.font = '20px Jua, sans-serif'; g.fillText('AI', 25, 24); } // AI는 클로버 대신 AI\n  else if (lv) drawClover(g, 26, 20, 16, lv); // 이름 앞 클로버")
# 로비 색
R("  if (me) { me.mesh.mat.color.set(P.color); setHat(me, P.hat); }","  if (me) { me.mesh.mat.color.set(myColor()); setHat(me, P.hat); }\n  { const r = myRep(), S = SPECIES[r.sp] || SPECIES.alpaca; $('repNote').textContent = `대표 캐릭터: ${S.i} ${S.n}${P.rep ? '' : ' (아직 안 정했어요)'}`; }")
R("  me = ents[0]; me.fx = 0; me.fy = 1; me.lv = myLv(); setHat(me, P.hat);","  me = ents[0]; me.fx = 0; me.fy = 1; me.lv = myLv(); me.human = true; me.mesh.mat.color.set(myColor()); setHat(me, P.hat);")
# 로비/게임 전환 때 친구 목록
R("  $('hud').classList.add('hide'); $('lobby').classList.remove('hide');","  $('hud').classList.add('hide'); $('lobby').classList.remove('hide'); $('friends').classList.remove('hide'); placeFriends();")
R("  $('lobby').classList.add('hide'); $('hud').classList.remove('hide'); setKeysHint();","  $('lobby').classList.add('hide'); $('friends').classList.add('hide'); $('hud').classList.remove('hide'); setKeysHint();")
R("setKeysHint(); $('mRes').classList.add('hide'); $('lobby').classList.add('hide'); $('hud').classList.remove('hide');","setKeysHint(); $('mRes').classList.add('hide'); $('lobby').classList.add('hide'); $('friends').classList.add('hide'); $('hud').classList.remove('hide');")
# 방 나가기 → 로비, 팀 색 원래대로
R("function closeNet() { if (net) net.close(); net = null; mode = 'solo'; roster = []; roomCode = ''; myReady = false; hostOpen = false; renderRoom(); }",
  "function closeNet() { if (net) net.close(); net = null; mode = 'solo'; roster = []; roomCode = ''; myReady = false; hostOpen = false; renderRoom(); }\nfunction setView(v) { view = v; if (v === 'main') { gameMode = 'solo'; if (me && phase === 'lobby') me.mesh.mat.color.set(myColor()); } renderRoom(); }")
R("function leaveRoom(msg) {\n  closeNet();","function leaveRoom(msg) {\n  closeNet(); view = 'main'; gameMode = 'solo'; if (me && phase === 'lobby') me.mesh.mat.color.set(myColor());")
# 대기방 그리기
old=s[s.index("function renderRoom() {"):s.index("let roomBots = 0;")]
new=r'''function renderRoom() {
  const inRoom = view === 'room', netOn = !!net && (mode === 'host' ? hostOpen : roster.length > 0);
  $('vMain').classList.toggle('hide', inRoom); $('vRoom').classList.toggle('hide', !inRoom);
  $('roomBox').classList.toggle('hide', !netOn);
  $('botsBox').classList.toggle('hide', mode === 'client');
  [...$('gmSeg').children].forEach(b => { b.classList.toggle('on', b.dataset.g === gameMode); b.disabled = mode === 'client'; });
  $('teamBox').classList.toggle('hide', gameMode !== 'team');
  [...$('teamSeg').children].forEach(b => b.classList.toggle('on', b.dataset.t === P.team));
  const nH = Math.max(1, roster.length);
  $('bots').max = String(PLAYERS - nH); if (P.bots > PLAYERS - nH) { P.bots = PLAYERS - nH; save(); }
  const total = mode === 'client' ? nH + (roomBots | 0) : nH + P.bots;
  const guests = mode === 'host' ? roster.filter(p => p.pid !== 'host') : [], nReady = guests.filter(p => p.ready).length, waitReady = guests.length > 0 && nReady < guests.length;
  $('start').classList.toggle('hide', mode === 'client');
  $('start').disabled = mode === 'client' || waitReady || (mode === 'host' && !hostOpen);
  $('start').textContent = mode === 'host' && !hostOpen ? '방을 여는 중…' : waitReady ? `친구가 모두 레디하면 시작할 수 있어요 (${nReady}/${guests.length}명 준비)` : `게임 시작 (${total}마리, 모자란 자리는 AI)`;
  $('readyBtn').classList.toggle('hide', !(mode === 'client' && netOn));
  $('readyBtn').textContent = myReady ? '레디 취소' : '레디'; $('readyBtn').classList.toggle('on', myReady);
  $('botsLbl').textContent = `· ${P.bots}마리 (사람까지 ${nH + P.bots}마리)`;
  $('roomTitle').textContent = netOn ? `방 코드 ${roomCode}` : mode === 'client' ? '방에 들어가는 중…' : '내 방';
  if (netOn) $('invite').value = location.origin + location.pathname + '?room=' + roomCode;
  const list = roster.length ? roster : [{ pid: 'host', name: myName(), color: myColor(), sp: P.sp, lv: myLv(), uid: P.uid, team: P.team }];
  $('roster').innerHTML = list.map(p => { const fr = p.uid && p.uid !== P.uid ? (store.friends[p.uid] ? '<b class="frd">친구</b>' : `<button class="addFr" data-u="${p.uid}">친구 추가</button>`) : '';
    return `<li><i style="background:${cleanColor(p.color)}"></i><span>${(SPECIES[p.sp] || SPECIES.alpaca).i} ${cloverImg(p.lv)}${esc(p.name)}${gameMode === 'team' ? ` <b class="tm ${p.team === 'W' ? 'W' : 'B'}">${TEAMS[p.team === 'W' ? 'W' : 'B'].n}</b>` : ''}</span>${fr}${p.host || p.pid === 'host' ? '<b>방장</b>' : p.ready ? '<b class="rdy">준비 완료</b>' : '<b class="wt">준비 중</b>'}</li>`; }).join('');
  [...$('roster').querySelectorAll('.addFr')].forEach(b => b.onclick = () => { const p = roster.find(x => x.uid === b.dataset.u); if (p) { addFriend(p); renderRoom(); } });
  $('roomNote').textContent = mode === 'host' ? `친구에게 방 코드나 링크를 보내 주세요. 친구가 들어올 때까지 이 화면을 켜 두세요. 사람 ${nH}명, AI ${P.bots}마리` : mode === 'client' ? `사람 ${nH}명, AI ${roomBots}마리로 시작해요` : `지금은 혼자서 AI ${P.bots}마리와 해요. 모자란 자리는 AI가 채워요.`;
  renderFriends();
}
// ---------- 친구 목록 (이 기기에 저장, 같이 방에서 논 사람만) ----------
const repBadge = r => { r = r || { sp: 'alpaca', color: '#f6ead7' }; return `<i class="rep" style="background:${cleanColor(r.color)}">${(SPECIES[r.sp] || SPECIES.alpaca).i}</i>`; };
function addFriend(p) { if (!p.uid || p.uid === P.uid) return; store.friends[p.uid] = { uid: p.uid, name: p.name, lv: cleanLv(p.lv), xp: p.xp | 0, rep: p.rep || { sp: p.sp, color: p.color, hat: p.hat || 'none' }, last: Date.now() }; save(); }
function touchFriends() { let ch = false; for (const p of roster) { const f = p.uid && store.friends[p.uid]; if (!f) continue; Object.assign(f, { name: p.name, lv: cleanLv(p.lv), xp: p.xp | 0, rep: p.rep || f.rep, last: Date.now() }); ch = true; } if (ch) save(); }
function renderFriends() {
  const inRoomNet = view === 'room' && !!net && (mode === 'host' ? hostOpen : roster.length > 0);
  $('frMe').innerHTML = `<button class="fr" data-me="1">${repBadge(myRep())}<span>${cloverImg(myLv())}${esc(myName())}<small>나 · Lv ${myLv()}</small></span></button>`;
  const L = Object.values(store.friends).sort((a, b) => (b.last || 0) - (a.last || 0));
  $('frList').innerHTML = L.map(f => `<li><button class="fr" data-u="${f.uid}">${repBadge(f.rep)}<span>${cloverImg(f.lv)}${esc(f.name)}<small>Lv ${cleanLv(f.lv)}</small></span></button>${view === 'room' ? `<button class="inv" data-u="${f.uid}">초대</button>` : ''}</li>`).join('');
  $('frNote').textContent = !L.length ? "대기방에서 같이 게임한 사람을 '친구 추가'하면 여기에 나와요." : view === 'room' && !inRoomNet ? '친구 초대는 게임 웹사이트에서 연 방에서 할 수 있어요.' : '친구를 누르면 경험치와 대표 캐릭터를 볼 수 있어요.';
  $('frMe').querySelector('button').onclick = () => openFriend(null);
  [...$('frList').querySelectorAll('.fr')].forEach(b => b.onclick = () => openFriend(b.dataset.u));
  [...$('frList').querySelectorAll('.inv')].forEach(b => b.onclick = () => inviteFriend(store.friends[b.dataset.u]));
}
function inviteFriend(f) {
  const ok = view === 'room' && !!net && (mode === 'host' ? hostOpen : roster.length > 0);
  if (!f) return; if (!ok) { $('frNote').textContent = '친구 초대는 게임 웹사이트에서 연 방에서 할 수 있어요.'; return; }
  const url = $('invite').value, text = `${myName()}의 알파카 OX 퀴즈 방이에요. 방 코드 ${roomCode}`;
  const done = m => { $('frNote').textContent = m; };
  try { if (navigator.share) { navigator.share({ title: '알파카 OX 퀴즈', text, url }).then(() => done(`${f.name}에게 보낼 초대를 열었어요.`), () => {}); return; } } catch (e) {}
  try { navigator.clipboard.writeText(url).then(() => done(`초대 링크를 복사했어요. ${f.name}에게 보내 주세요.`), () => done('링크 복사가 안 돼요. 방 코드를 알려 주세요: ' + roomCode)); } catch (e) { done('방 코드를 알려 주세요: ' + roomCode); }
}
function openFriend(uid) {
  const isMe = !uid, f = isMe ? { name: myName(), lv: myLv(), xp: P.xp | 0, rep: myRep() } : store.friends[uid]; if (!f) return;
  const r = f.rep || { sp: 'alpaca', color: '#f6ead7', hat: 'none' }, S = SPECIES[r.sp] || SPECIES.alpaca, L = cleanLv(f.lv || lvOf(f.xp || 0)), hat = HATS.find(h => h.id === r.hat);
  $('frCard').innerHTML = `<div class="frBig" style="background:${cleanColor(r.color)}">${S.i}</div><h2>${esc(f.name)}${isMe ? ' (나)' : ''}</h2><p class="big">${cloverImg(L)} ${esc(lvName(L))} · Lv ${L}</p><p>누적 경험치 ${(f.xp || 0).toLocaleString()}</p><p>대표 캐릭터: ${S.n}${hat && hat.id !== 'none' ? ' · ' + hat.name : ''}</p>` +
    (isMe ? `<button id="frSetRep" class="main">지금 고른 캐릭터를 대표로 정하기</button><p class="cash">대표 캐릭터는 친구 목록에서 친구에게 보여요.</p>` : `<p class="cash">${f.last ? '마지막으로 같이 논 날 ' + new Date(f.last).toLocaleDateString('ko-KR') + ' · ' : ''}같이 방에 들어올 때마다 정보가 새로 바뀌어요.</p>${view === 'room' ? '<button id="frInv" class="main">초대 링크 보내기</button>' : ''}<button id="frDel">친구 삭제</button>`) + `<button id="frClose">닫기</button>`;
  $('mFriend').classList.remove('hide');
  const close = () => $('mFriend').classList.add('hide'); $('frClose').onclick = close;
  if (isMe) $('frSetRep').onclick = () => { setRep(); openFriend(null); };
  else { if ($('frInv')) $('frInv').onclick = () => { close(); inviteFriend(f); }; $('frDel').onclick = () => { delete store.friends[uid]; save(); close(); renderRoom(); }; }
}
function setRep() { P.rep = { sp: cleanSp(P.sp), color: P.color, hat: P.hat }; save(); renderLobby(); roomProfile(); }
function placeFriends() { // 넓은 화면은 오른쪽, 좁은 화면은 로비 안에
  const fr = $('friends'), wide = innerWidth > 900;
  if (wide && fr.parentNode !== document.body) document.body.insertBefore(fr, $('lobby').nextSibling);
  else if (!wide && fr.parentNode !== $('lobby')) $('lobby').insertBefore(fr, $('rankH'));
}
addEventListener('resize', () => { try { placeFriends(); } catch (e) {} });
'''
s=s.replace(old,new)
# 버튼 연결
R("$('mkRoom').onclick = () => makeRoom();","$('mkRoom').onclick = () => { view = 'room'; gameMode = 'solo'; myReady = false; if (!net) makeRoom(); renderRoom(); }; // 방 만들기: 친구를 부를 수 있는 곳이면 방도 열어요\n$('backLobby').onclick = () => { leaveRoom(''); setView('main'); };\n[...$('gmSeg').children].forEach(b => b.onclick = () => { if (mode === 'client') return; gameMode = b.dataset.g; if (mode === 'host') { for (const p of roster) p.color = gameMode === 'team' ? TEAMS[p.team === 'W' ? 'W' : 'B'].c : p.color; roomProfile(); sendRoster(); } if (me && phase === 'lobby') me.mesh.mat.color.set(myColor()); renderRoom(); });\n[...$('teamSeg').children].forEach(b => b.onclick = () => { P.team = b.dataset.t === 'W' ? 'W' : 'B'; save(); roomProfile(); renderRoom(); });\n$('setRep').onclick = () => setRep();")
R("$('joinRoom').onclick = () => joinRoom($('code').value);","$('joinRoom').onclick = () => { if (!$('code').value.trim()) { netNote('방 코드를 넣어 주세요.'); return; } view = 'room'; joinRoom($('code').value); renderRoom(); };")
R("$('leaveRoom').onclick = () => leaveRoom('');\n","")
R("if (rc) { $('code').value = rc.toUpperCase().slice(0, 6); setTimeout(() => joinRoom(rc), 400); }","if (rc) { $('code').value = rc.toUpperCase().slice(0, 6); setTimeout(() => { view = 'room'; joinRoom(rc); renderRoom(); }, 400); }")
open(gp,'w').write(s)
# ---------- index.html ----------
h=open(hp).read()
def H(old,new,n=1):
    global h
    c=h.count(old); assert c==n,(c,old[:90]); h=h.replace(old,new)
i=h.index('  <h3>친구와 함께</h3>'); j=h.index('<button id="start" class="main">게임 시작</button>')+len('<button id="start" class="main">게임 시작</button>')
h=h[:i]+'''  <div id="vMain">
    <h3>게임하기</h3>
    <button id="mkRoom" class="main">방 만들기</button>
    <div class="rrow" style="margin-top:10px"><input id="code" maxlength="6" placeholder="방 코드" aria-label="방 코드" autocomplete="off"><button id="joinRoom">방 코드로 들어가기</button></div>
  </div>
  <div id="vRoom" class="hide">
    <button id="backLobby">← 로비로 돌아가기</button>
    <p class="big" id="roomTitle">내 방</p>
    <h3>게임 방식</h3>
    <div class="seg" id="gmSeg"><button data-g="solo">개인전</button><button data-g="team">팀전</button></div>
    <div id="teamBox" class="hide"><h3>내 팀</h3><div class="seg" id="teamSeg"><button data-t="B">흑</button><button data-t="W">백</button></div>
      <p class="cash">팀전에는 흑·백 캐릭터만 나오고, 고른 팀 색으로 캐릭터 색이 바뀌어요. 누구든 한 판 1등을 하면 그 팀 전원이 1등 점수를 받아요. 팀원 점수를 합해 이긴 팀 전원은 개인전 2등과 같은 150P를 받아요.</p></div>
    <div id="roomBox" class="hide"><h3>친구 초대</h3><div class="rrow"><input id="invite" readonly aria-label="초대 링크"><button id="copyInv">링크 복사</button></div></div>
    <ul id="roster"></ul>
    <p class="cash" id="roomNote"></p>
    <div id="botsBox"><h3>AI 수 <span class="cash" id="botsLbl"></span></h3>
    <input id="bots" type="range" min="0" max="99" step="1" aria-label="AI 수" style="width:100%;height:44px;accent-color:#ffb703"></div>
    <button id="readyBtn" class="main hide">레디</button>
    <button id="start" class="main">게임 시작</button>
  </div>
  <p class="cash" id="netNote"></p>'''+h[j:]
H('  <div id="spDesc"></div>','  <div id="spDesc"></div>\n  <div class="rrow"><button id="setRep">이 캐릭터를 대표 캐릭터로 정하기</button></div>\n  <p class="cash" id="repNote"></p>')
H('  <h3>누적 랭킹</h3>','  <h3 id="rankH">누적 랭킹</h3>')
H('<div id="mRes" class="modal hide">','<div id="mFriend" class="modal hide"><div class="panel" id="frCard"></div></div>\n<div id="mRes" class="modal hide">')
i=h.index('</section>', h.index('<section id="lobby"'))+len('</section>')
h=h[:i]+'\n<aside id="friends" class="hide"><h3>친구 목록</h3><div id="frMe"></div><ul id="frList"></ul><p class="cash" id="frNote"></p></aside>'+h[i:]
H('#roster b{margin-left:auto}#roster b.rdy{background:#2f9e44}#roster b.wt{background:#adb5bd}',
  '''#roster b{margin-left:auto}#roster b.rdy{background:#2f9e44}#roster b.wt{background:#adb5bd}
#roster b.tm{margin-left:4px}#roster b.tm.B{background:#3a3840}#roster b.tm.W{background:#fff;color:#3a3840;border:1px solid #cfc7dd}#roster b.frd{margin-left:6px;background:#ff8fa3}
#roster .addFr{margin-left:6px;font:12px Jua,sans-serif;padding:3px 8px;border-radius:8px;min-height:0}
.seg{display:flex;gap:8px}.seg button{flex:1;padding:10px;border-radius:12px;font-size:17px;border:2px solid #e3dccb;background:#fff;color:var(--ink)}.seg button.on{background:var(--acc);border-color:var(--acc);color:#fff}.seg button:disabled{opacity:.75}
#backLobby{margin-bottom:6px}
.ai{display:inline-block;font:11px Jua,sans-serif;color:#fff;background:#7a7290;border-radius:5px;padding:0 4px;margin-right:4px;vertical-align:middle}
#friends{background:var(--card);padding:12px;border-radius:18px;margin-top:16px}#friends h3{margin:0 0 8px;font-size:19px}
#frList{list-style:none;margin:8px 0 0;padding:0;display:grid;gap:6px}#frList li{display:flex;gap:6px;align-items:center}
.fr{flex:1;display:flex;align-items:center;gap:8px;text-align:left;background:#fff;border:2px solid #eee6d6;border-radius:12px;padding:6px 8px;color:var(--ink);font-size:15px;min-height:0}
.fr span{display:flex;flex-direction:column;line-height:1.2}.fr small{color:#7a7290;font-size:12px}.fr img{width:18px;height:18px;vertical-align:middle;margin-right:2px}
.inv{font:13px Jua,sans-serif;padding:6px 10px;border-radius:10px;min-height:0}
i.rep{width:34px;height:34px;border-radius:50%;display:inline-grid;place-items:center;font-style:normal;font-size:20px;border:2px solid #d8d0bd;flex:none}
.frBig{width:96px;height:96px;border-radius:50%;display:grid;place-items:center;font-size:56px;margin:0 auto 6px;border:3px solid #d8d0bd}
#frCard{text-align:center}#frCard button{margin-top:8px;width:100%}
@media(min-width:901px){#lobby{left:0;right:auto;box-shadow:6px 0 30px rgba(0,0,0,.15)}#friends{position:fixed;top:12px;right:12px;width:240px;max-height:calc(100vh - 24px);overflow-y:auto;margin:0;z-index:10;box-shadow:-6px 0 30px rgba(0,0,0,.12)}}''')
open(hp,'w').write(h); print('ok')
