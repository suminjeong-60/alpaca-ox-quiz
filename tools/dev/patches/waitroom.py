p='/home/user/aq2/game.js'; g=open(p).read()
h='/home/user/aq2/index.html'; H=open(h).read()
def rep(old,new,cnt=1,s='g'):
    global g,H
    src=g if s=='g' else H
    n=src.count(old); assert n==cnt,(n,old[:90])
    src=src.replace(old,new)
    if s=='g': g=src
    else: H=src
rep('<button id="quit" class="hide">대기실로</button>','<button id="quit" class="hide">대기실로</button><button id="toWait" class="hide" style="background:#ffe08a">대기실로 가기</button><button id="forceEnd" class="hide" style="background:#ffc2c2">강제 퇴장</button>',s='h')
rep('<div id="mRes" class="modal hide"><div class="panel" id="res"></div></div>','<div id="mRes" class="modal hide"><div class="panel" id="res"></div></div>\n<div id="mWait" class="modal hide"><div class="panel" id="waitBox"></div></div>',s='h')
rep('.modal{position:fixed;','#waitBox ul{list-style:none;padding:0;margin:10px 0;text-align:left}#waitBox li{display:flex;justify-content:space-between;gap:8px;padding:7px 4px;border-bottom:1px solid #eee}#waitBox li small{color:#777}#waitBox li b.on{color:#2a8f4a}#waitBox .wbtn{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:10px}\n.modal{position:fixed;',s='h')
# roster wait flag
rep("rp: p.rep || null, tm: p.team || 'B' })), bots: P.bots,","rp: p.rep || null, tm: p.team || 'B', w: p.wait ? 1 : 0 })), bots: P.bots,")
rep("rep: cleanRep(p.rp), team: p.tm === 'W' ? 'W' : 'B' }));","rep: cleanRep(p.rp), team: p.tm === 'W' ? 'W' : 'B', wait: !!p.w }));")
rep("  for (const p of roster) p.ready = false; // 다음 판은 다시 레디","  for (const p of roster) { p.ready = false; p.wait = false; } // 다음 판은 다시 레디\n  waitRoom = false; $('mWait').classList.add('hide');")
rep("  if (m.t === 'ready') {","  if (m.t === 'wait') { const p = roster.find(x => x.pid === pid); if (p) { p.wait = !!m.on; sendRoster(); } return; }\n  if (m.t === 'ready') {")
rep("  else if (m.t === 'start') { myReady = false; for (const p of roster) p.ready = false; clientStart(m); }","  else if (m.t === 'start') { myReady = false; for (const p of roster) p.ready = false; waitRoom = false; $('mWait').classList.add('hide'); clientStart(m); }\n  else if (m.t === 'tolobby') { if (phase !== 'lobby') { $('mRes').classList.add('hide'); backFromWait(true); } }")
rep("function leaveRoom(msg) {\n  closeNet();","function leaveRoom(msg) {\n  waitRoom = false; $('mWait').classList.add('hide');\n  closeNet();")
rep("  $('mRes').classList.remove('hide');\n  $('toLobby').onclick","  $('mRes').classList.remove('hide');\n  if (waitRoom || forcing) { $('mRes').classList.add('hide'); setTimeout(() => backFromWait(mode === 'client'), 0); }\n  $('toLobby').onclick")
rep("function closeNet() {","""// ---------- 친구 방 대기실: 탈락하면 대기실에서 기다렸다가 다음 게임을 이어서 ----------
let waitRoom = false, forcing = false, forceArm = 0;
const roomOn = () => !!net && (mode === 'host' ? hostOpen : roster.length > 0);
const roomGame = () => roomOn() && phase !== 'lobby' && phase !== 'result';
function waitBtns() {
  $('toWait').classList.toggle('hide', !(roomGame() && me && !me.alive && !waitRoom));
  $('forceEnd').classList.toggle('hide', !(mode === 'host' && roomGame() && roster.length > 1));
}
function goWait() {
  if (!roomGame() || !me || me.alive) return;
  waitRoom = true; if (mode === 'client') net.send({ t: 'wait', on: 1 }); else { if (roster[0]) roster[0].wait = true; sendRoster(); }
  $('mWait').classList.remove('hide'); renderWait(); waitBtns(); beep(620, 0.1, 'triangle', 0.05);
  if (mode === 'host' && !ents.some(e => e.alive && e.remote)) quickFinish(); // 살아 있는 친구가 없으면 남은 판은 바로 끝내요
}
function watchGame() { waitRoom = false; $('mWait').classList.add('hide'); if (mode === 'client' && net) net.send({ t: 'wait', on: 0 }); else if (roster[0]) { roster[0].wait = false; sendRoster(); } waitBtns(); }
function forceEnd(now) {
  if (!(mode === 'host' && roomGame())) return;
  if (!now && Date.now() - forceArm > 3000) { forceArm = Date.now(); $('forceEnd').textContent = '한 번 더 누르면 모두 대기실로'; setTimeout(() => { if (Date.now() - forceArm >= 2900) $('forceEnd').textContent = '강제 퇴장'; }, 3000); return; }
  forceArm = 0; $('forceEnd').textContent = '강제 퇴장'; forcing = true; sayAll('방장이 게임을 끝내고 모두 대기실로 돌아가요', 2);
  finishGame(); // 지금까지의 결과로 끝내요(살아 있는 캐릭터는 생존으로)
}
function backFromWait(auto) { // 기다리던 사람은 결과 화면 없이 바로 대기실로
  const f = forcing; waitRoom = false; forcing = false; $('mWait').classList.add('hide');
  if (phase !== 'lobby') openLobby();
  if (mode === 'host' && net) { if (f) net.all({ t: 'tolobby' }); for (const p of roster) p.wait = false; sendRoster(); }
  if (mode === 'client' && net && auto && !myReady) { myReady = true; net.send({ t: 'ready', on: true }); }
  view = 'room'; renderRoom(); waitBtns();
  netNote(mode === 'host' ? '대기실로 돌아왔어요. 친구가 레디하면 바로 다음 게임을 시작할 수 있어요.' : '대기실로 돌아왔어요. 레디해 두었어요. 방장이 시작하면 바로 이어서 해요.');
}
function renderWait() {
  if (!waitRoom) return;
  const alive = ents.filter(e => e.alive).length, q = Math.max(1, round);
  const row = p => { const e = ents.find(x => x.human && x.name === p.name), st = p.wait ? '대기실에서 기다리는 중' : e && e.alive ? '<b class="on">게임 중</b>' : '탈락해서 구경 중';
    return `<li><span>${(SPECIES[p.sp] || SPECIES.alpaca).i} ${esc(p.name)}${p.host || p.pid === 'host' ? ' <small>방장</small>' : ''}</span><span>${st}</span></li>`; };
  $('waitBox').innerHTML = `<h2>대기실</h2><p class="cash">방 코드 ${esc(roomCode)} · 게임이 아직 진행 중이에요 (${q}/${ROUNDS}번 문제, 살아 있는 캐릭터 ${alive}마리)</p><ul>${roster.map(row).join('')}</ul>
    <p class="cash">${mode === 'host' ? '게임이 끝나면 바로 이 방 대기실로 돌아와요. 친구가 레디하면 다음 게임을 시작할 수 있어요.' : '게임이 끝나면 바로 이 방 대기실로 돌아가 레디돼요. 방장이 시작하면 이어서 해요.'}</p>
    <div class="wbtn"><button id="wWatch">게임 구경하기</button>${mode === 'host' ? '<button id="wForce" class="main">강제 퇴장 (모두 대기실로)</button>' : '<button id="wLeave">방 나가기</button>'}</div>`;
  $('wWatch').onclick = watchGame;
  if ($('wForce')) $('wForce').onclick = () => forceEnd(true);
  if ($('wLeave')) $('wLeave').onclick = () => leaveRoom('방에서 나왔어요');
}
$('toWait').onclick = goWait; $('forceEnd').onclick = () => forceEnd(false);
setInterval(() => { try { waitBtns(); if (waitRoom && roomGame()) renderWait(); } catch (e) {} }, 500);
function closeNet() {""")
open(p,'w').write(g); open(h,'w').write(H); print('ok')
