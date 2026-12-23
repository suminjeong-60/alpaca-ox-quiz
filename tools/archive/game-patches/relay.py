import sys
g = sys.argv[1]
s = open(g, encoding='utf-8').read()
def rep(a, b, cnt=1):
    global s
    assert s.count(a) == cnt, (a[:90], s.count(a)); s = s.replace(a, b)
mq = open('/home/user/relay/mqtt-lite.js', encoding='utf-8').read()
a = s.index("function peerTransport() {"); b = s.index("function netNote(")
new = mq + r'''
// 친구 방 연결: 먼저 직접 연결(PeerJS), 5초 안에 안 되면 무료 공개 중계 서버(MQTT)로 이어요
const RELAYS = () => window.__oxRelays || ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
const RELAY_NS = 'aox1/';
function peerTransport() {
  const T = { conns: {}, peer: null, relays: [], sn: 0 };
  T.host = (code, cb) => {
    const rt = RELAY_NS + code.toLowerCase(); let opened = false, peerFail = null, rFail = 0;
    const open = () => { if (!opened) { opened = true; cb.open(); } };
    const failCheck = () => { if (!opened && peerFail && rFail >= RELAYS().length) cb.error(peerFail); };
    if (window.Peer) {
      try {
        const peer = T.peer = new Peer('alpacaox-' + code.toLowerCase(), { debug: 0 });
        peer.on('open', open);
        peer.on('error', er => { const t = er && er.type || 'error'; if (t === 'unavailable-id') { cb.error(t); return; } if (!peerFail) peerFail = t; failCheck(); });
        peer.on('disconnected', () => { try { if (!T.closed) peer.reconnect(); } catch (e) {} });
        peer.on('connection', c => {
          c.on('open', () => { T.conns[c.peer] = c; });
          c.on('data', d => cb.msg(c.peer, d));
          c.on('close', () => { if (T.conns[c.peer] === c) { delete T.conns[c.peer]; cb.leave(c.peer); } });
          c.on('error', () => {});
        });
      } catch (e) { peerFail = 'browser-incompatible'; }
    } else peerFail = 'browser-incompatible';
    const relayIn = (R, p) => {
      let o; try { o = JSON.parse(p); } catch (e) { return; }
      if (!o || typeof o.f !== 'string' || o.f.length > 24) return; const pid = 'r-' + o.f; let c = T.conns[pid];
      if (o.hi) { if (!c) c = T.conns[pid] = { open: true, relay: true, send: m => c.R.pub(rt + '/c/' + o.f, JSON.stringify(m)), close: () => { if (T.conns[pid] === c) { delete T.conns[pid]; cb.leave(pid); } } }; c.R = R; c.last = Date.now(); c.send({ t: '_ok' }); return; }
      if (!c) return; c.R = R; c.last = Date.now();
      if (o.bye) { c.close(); return; }
      if (o.m && typeof o.m === 'object' && o.m.t !== '_p') cb.msg(pid, o.m);
    };
    for (const u of RELAYS()) { const R = mqttLite(u, () => { R.sub(rt + '/h'); open(); }, () => { rFail++; failCheck(); }); R.onmsg = (tp, p) => relayIn(R, p); T.relays.push(R); }
    T.rTimer = setInterval(() => { const now = Date.now(); for (const k in T.conns) { const c = T.conns[k]; if (!c.relay) continue; if (now - c.last > 15000) c.close(); else if (now - (c.lp || 0) > 3000) { c.lp = now; c.send({ t: '_p' }); } } }, 1000);
    setTimeout(failCheck, 0);
  };
  T.join = (code, cb) => { // 방장이 잠깐 다른 앱에 가 있어도 붙을 때까지 몇 번 다시 시도해요
    const rt = RELAY_NS + code.toLowerCase(); let done = false, tries = 0, relayOn = false;
    const startRelay = () => { // 직접 연결이 안 되면 중계 서버로
      if (done || relayOn || T.closed) return; relayOn = true; cb.status && cb.status(-1);
      const me = Math.random().toString(36).slice(2, 12);
      for (const u of RELAYS()) {
        const R = mqttLite(u, () => { if (done) { R.close(); return; } R.sub(rt + '/c/' + me); const hi = () => { if (!done && !R.closed) { R.pub(rt + '/h', JSON.stringify({ f: me, hi: 1 })); setTimeout(hi, 2500); } }; hi(); }, () => {});
        R.onmsg = (tp, p) => {
          let m; try { m = JSON.parse(p); } catch (e) { return; } if (!m || typeof m !== 'object') return;
          if (!done && m.t === '_ok') {
            done = true; T.R = R; T.last = Date.now(); for (const o of T.relays) if (o !== R) o.close();
            if (T.peer) { try { T.peer.destroy(); } catch (e) {} }
            T.conns.host = { open: true, relay: true, send: x => R.pub(rt + '/h', JSON.stringify({ f: me, m: x })) };
            T.bye = () => R.pub(rt + '/h', JSON.stringify({ f: me, bye: 1 }));
            T.rTimer = setInterval(() => { if (T.closed) return; if (Date.now() - T.last > 15000 || R.closed) { clearInterval(T.rTimer); if (T.conns.host && T.conns.host.relay) { T.conns.host = null; cb.close(); } } else R.pub(rt + '/h', JSON.stringify({ f: me, m: { t: '_p' } })); }, 3000);
            cb.open(); return;
          }
          if (T.R === R) { T.last = Date.now(); if (m.t !== '_ok' && m.t !== '_p') cb.msg('host', m); }
        };
        T.relays.push(R);
      }
    };
    let peer = null;
    try { if (window.Peer) peer = T.peer = new Peer({ debug: 0 }); } catch (e) { peer = null; }
    if (!peer) { startRelay(); return; }
    const attempt = () => {
      if (done || T.closed || peer.destroyed) return;
      tries++; cb.status && cb.status(tries);
      const c = peer.connect('alpacaox-' + code.toLowerCase(), { reliable: true, serialization: 'json' });
      const to = setTimeout(() => { if (!done && !c.open) { try { c.close(); } catch (e) {} attempt(); } }, 6000);
      c.on('open', () => { if (done) { try { c.close(); } catch (e) {} return; } clearTimeout(to); done = true; for (const o of T.relays) o.close(); T.conns.host = c; cb.open(); });
      c.on('data', d => { if (T.conns.host === c) cb.msg('host', d); });
      c.on('close', () => { if (T.conns.host === c) cb.close(); });
      c.on('error', () => {});
    };
    peer.on('open', attempt);
    peer.on('error', () => { if (!done) startRelay(); }); // 직접 연결 서버가 안 되면 바로 중계 서버로
    peer.on('disconnected', () => { try { if (!T.closed && !done) peer.reconnect(); } catch (e) {} });
    setTimeout(startRelay, 5000);
  };
  T.send = m => { const c = T.conns.host; if (c && c.open) c.send(m); };
  T.to = (pid, m) => { const c = T.conns[pid]; if (c && c.open) c.send(m); };
  T.all = m => { const sn = m && m.t === 's' ? ++T.sn : 0; for (const k in T.conns) { const c = T.conns[k]; if (!c.open) continue; if (c.relay && sn && sn % 2) continue; c.send(m); } }; // 중계로 붙은 손님은 장면을 절반만 보내요
  T.kick = pid => { const c = T.conns[pid]; if (c) c.close(); };
  T.close = () => { T.closed = true; try { T.bye && T.bye(); } catch (e) {} clearInterval(T.rTimer); for (const R of T.relays) R.close(); try { T.peer && T.peer.destroy(); } catch (e) {} };
  return T;
}
'''
s = s[:a] + new + s[b:]
# 원래 함수는 위에서 바꿨으니 transport()는 그대로
rep("  if (!window.Peer) { netNote(", "  if (false) { netNote(") # 직접 연결 도구가 없어도 중계 서버로 들어가요
rep("    status: n => { if (n > 1)", "    status: n => { if (n === -1) netNote('직접 연결이 안 돼서 중계 서버로 연결하는 중… 잠시만 기다려 주세요'); else if (n > 1)")
# 대기실: 들어가는 중엔 내 이름에 '방장' 표시 안 해요
rep("  const list = roster.length ? roster : [{ pid: 'host', name: myName()", "  const list = roster.length ? roster : [{ pid: mode === 'client' ? 'me' : 'host', name: myName()")
open(g, 'w', encoding='utf-8').write(s)
