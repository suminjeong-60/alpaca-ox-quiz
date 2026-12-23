import sys
g, h = sys.argv[1], sys.argv[2]
s = open(g, encoding='utf-8').read()
def rep(a, b, cnt=1):
    global s
    assert s.count(a) == cnt, (a[:90], s.count(a)); s = s.replace(a, b)
# 1) 초대 링크로 들어오면 캐릭터를 불러오는 동안 바로 방에 붙어요(방장 목록에 바로 보여요)
rep("  await modelP; clearInterval(slowT);", "  let rcJoined = false;\n  try { const rc = new URLSearchParams(location.search).get('room'); if (rc && !(inClaude && !window.__oxTransport)) { $('code').value = rc.toUpperCase().slice(0, 6); view = 'room'; joinRoom(rc); rcJoined = true; } } catch (e) {}\n  await modelP; clearInterval(slowT);")
rep("  try { const rc = new URLSearchParams(location.search).get('room'); if (rc) { $('code').value = rc.toUpperCase().slice(0, 6); setTimeout(() => { view = 'room'; joinRoom(rc); renderRoom(); }, 400); } } catch (e) {}",
    "  try { const rc = new URLSearchParams(location.search).get('room'); if (rc && !rcJoined) { $('code').value = rc.toUpperCase().slice(0, 6); setTimeout(() => { view = 'room'; joinRoom(rc); renderRoom(); }, 400); } else if (rcJoined) { view = 'room'; renderRoom(); } } catch (e) {}")
# 2) 불러오는 화면에도 방 연결 상태를 보여요
rep("function netNote(t, warn) { $('netNote').textContent = t; $('netNote').classList.toggle('warn', !!warn); }",
    "function netNote(t, warn) { $('netNote').textContent = t; $('netNote').classList.toggle('warn', !!warn); const l = $('lnet'); if (l) { l.textContent = t; l.classList.toggle('warn', !!warn); } }")
# 3) 방에 있는 동안 화면이 꺼지지 않게(꺼지면 방장 연결이 끊겨 친구가 못 들어와요)
rep("function transport() {", "let wakeLock = null;\nfunction keepAwake(on) { try { if (on && navigator.wakeLock && !wakeLock && document.visibilityState === 'visible') navigator.wakeLock.request('screen').then(w => { wakeLock = w; w.addEventListener('release', () => { wakeLock = null; }); }, () => {}); else if (!on && wakeLock) { wakeLock.release(); wakeLock = null; } } catch (e) {} }\nfunction transport() {")
rep("  try { if (document.visibilityState === 'visible' && net && net.peer && net.peer.disconnected && !net.peer.destroyed) net.peer.reconnect(); } catch (e) {}",
    "  try { if (document.visibilityState === 'visible' && net && net.peer && net.peer.disconnected && !net.peer.destroyed) net.peer.reconnect(); } catch (e) {}\n  if (document.visibilityState === 'visible' && net) keepAwake(true);")
rep("    open: () => { opened = true; hostOpen = true; clearTimeout(netTimer); netNote(''); renderRoom(); },",
    "    open: () => { opened = true; hostOpen = true; clearTimeout(netTimer); netNote('방이 열렸어요. 친구에게 초대를 보낸 뒤 이 게임 화면으로 돌아와 켜 두세요.'); keepAwake(true); renderRoom(); },")
rep("    open: () => { netNote('방장과 연결됐어요. 대기실 정보를 받는 중…'); net.send(helloMsg()); },",
    "    open: () => { netNote('방장과 연결됐어요. 대기실 정보를 받는 중…'); net.send(helloMsg()); keepAwake(true); },")
rep("function closeNet() { if (net) net.close();", "function closeNet() { keepAwake(false); if (net) net.close();")
# 손님은 2분까지 기다려요(방장이 초대를 보내러 다른 앱에 가 있어도)
rep("closeNet(); netNote('방장에게 연결하지 못했어요. 방장이 게임 화면을 켜 둔 채인지 확인하고 들어가기를 다시 눌러 주세요. 계속 안 되면 와이파이나 데이터를 바꿔 보세요.', true); } }, 60000);",
    "closeNet(); netNote('방장에게 연결하지 못했어요. 방장이 게임 화면을 켜 둔 채인지 확인하고 들어가기를 다시 눌러 주세요. 계속 안 되면 와이파이나 데이터를 바꿔 보세요.', true); } }, 120000);")
# 초대를 보낸 뒤 돌아오라고 알려요
rep("navigator.share({ title: '알파카 OX 퀴즈', text, url }).then(() => done(`${f.name}에게 보낼 초대를 열었어요.`), () => {});",
    "navigator.share({ title: '알파카 OX 퀴즈', text, url }).then(() => done(`${f.name}에게 보낼 초대를 열었어요. 보낸 뒤 이 화면으로 돌아와 켜 두세요.`), () => {});")
open(g, 'w', encoding='utf-8').write(s)
t = open(h, encoding='utf-8').read()
a = '<p class="lrow"><b id="lpct">0%</b> <span id="lcnt"></span></p></div></div>'
assert t.count(a) == 1
t = t.replace(a, '<p class="lrow"><b id="lpct">0%</b> <span id="lcnt"></span></p><p id="lnet"></p></div></div>')
b = ".lrow{font-size:20px}"
assert t.count(b) == 1
t = t.replace(b, ".lrow{font-size:20px}#lnet{font-size:15px;color:#4b4560;margin:4px 0 0;line-height:1.35}#lnet:empty{display:none}#lnet.warn{color:#c0392b}")
open(h, 'w', encoding='utf-8').write(t)
