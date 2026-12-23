// 100명 방 연결(게임의 친구 방 연결을 갈아 끼우는 파일). Cloudflare 주소에서 쓰면 돼요.
// 방장이 장면을 한 번 보내면 서버가 방 사람 모두에게 나눠 줘요. 손님은 방장에게만 보내요.
// 게임 쪽: game.js 앞에 <script src="square/room.js"></script> 넣고,
//   if (AoxRoom.usable()) window.__oxTransport = () => AoxRoom.transport({ ns: 'aox1' + NET_TAG });
// 그러면 game.js 의 net.host / net.join / net.send / net.to / net.all / net.close 가 그대로 이걸 써요.
(function () {
  const SNAP_GAP = 150;   // 장면('s')은 0.15초에 한 번까지(게임은 0.08초마다 만들지만 절반은 건너뛰어요. 중계 손님이 받던 빠르기와 같아요)
  const IN_KEEP = 5000;   // 같은 입력('in')을 되풀이할 때는 5초에 한 번만 보내요(방장은 마지막 입력을 계속 써요)
  const rid = () => Math.random().toString(36).slice(2, 12);
  function usable() { try { return /\.workers\.dev$/.test(location.hostname) || !!window.__oxRoomServer; } catch (e) { return false; } }
  function transport(o) {
    o = o || {};
    const base = (o.url || window.__oxRoomServer || location.origin).replace(/^http/, 'ws').replace(/\/+$/, '');
    const ns = o.ns || 'aox1';
    const T = { peer: null, closed: false, role: '', id: '' };
    let ws = null, cb = null, code = '', opened = false, lastSnap = 0, lastIn = '', lastInT = 0, tries = 0, pingT = 0, last = 0;
    const raw = s => { try { if (ws && ws.readyState === 1) { ws.send(s); return true; } } catch (e) {} return false; };
    const url = () => `${base}/room?ns=${encodeURIComponent(ns)}&room=${encodeURIComponent(code.toLowerCase())}&role=${T.role}&id=${T.id}`;
    function connect() {
      if (T.closed) return;
      try { ws = new WebSocket(url()); } catch (e) { fail('ws'); return; }
      const me = ws;
      ws.onopen = () => { tries = 0; last = Date.now(); clearInterval(pingT); pingT = setInterval(() => { if (Date.now() - last > 70000) { try { me.close(); } catch (e) {} } else raw('ping'); }, 25000); if (T.role === 'host' && !opened) { opened = true; cb.open(); cb.relay && cb.relay(1, 0, 1, true); } };
      ws.onmessage = ev => {
        last = Date.now(); if (ev.data === 'pong') return;
        let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
        if (m.q) { cb.quota && cb.quota(m.q, !!m.full || m.q >= 100); if (m.full) { if (!T.closed) { T.closed = true; clearInterval(pingT); cb.error && cb.error('quota'); } return; } return; } // 하루 무료 사용량 80·90·100%. full: 오늘은 새로 못 들어와요
        if (T.role === 'host') {
          if (m.f && typeof m.d === 'string') { let x; try { x = JSON.parse(m.d); } catch (e) { return; } cb.msg('m-' + m.f, x); }
          else if (m.l) cb.leave('m-' + m.l);
          return;
        }
        if (m.ok) { if (!opened) { opened = true; cb.open(); } return; }
        if (m.wait) { cb.status && cb.status(-1); return; }
        if (typeof m.d === 'string') { let x; try { x = JSON.parse(m.d); } catch (e) { return; } cb.msg('host', x); return; }
        if (m.hw) { cb.status && cb.status(-3); return; } // 방장 연결이 잠깐 끊김
        if (m.hl) { // 방장이 안 돌아옴
          if (m.nh === T.id && typeof cb.promote === 'function') { cb.promote(m.members || []); return; } // 게임이 이어받을 수 있으면
          if (m.nh && m.nh !== T.id) { cb.status && cb.status(-3); return; } // 다른 손님이 새 방장이 돼요: 기다리면 새 방장 글이 와요
          end(); return;
        }
        if (m.kicked) { end(); return; }
      };
      ws.onclose = ev => {
        clearInterval(pingT); if (T.closed || me !== ws) return;
        if (ev.code === 4000 || ev.code === 4001) { end(); return; }
        if (ev.code === 4003) { if (opened) end(); else { if (T.closed) return; T.closed = true; clearInterval(pingT); cb && cb.error && cb.error('quota'); } return; } // 오늘 무료 사용량이 다 차서 새로 못 들어옴(한국 오전 9시에 풀려요)
        if (tries < 6) { tries++; setTimeout(connect, Math.min(8000, 500 * 2 ** tries)); return; } // 잠깐 끊기면 같은 자리로 다시 붙어요(서버가 15초 기다려 줘요)
        if (opened) end(); else fail('unavailable');
      };
      ws.onerror = () => {};
    }
    function end() { if (T.closed) return; T.closed = true; clearInterval(pingT); try { ws && ws.close(1000); } catch (e) {} cb && cb.close && cb.close(); }
    function fail(why) { if (T.closed) return; T.closed = true; clearInterval(pingT); cb && cb.error && cb.error(T.role === 'host' ? 'unavailable-id' : 'peer-unavailable'); } // 방장이 못 붙으면 대개 같은 방 코드가 이미 있어서예요
    T.host = (c, callbacks) => { code = String(c); cb = callbacks; T.role = 'host'; T.id = 'host' + rid().slice(0, 6); connect(); };
    T.join = (c, callbacks) => { code = String(c); cb = callbacks; T.role = 'guest'; T.id = rid(); cb.status && cb.status(-1); connect(); };
    T.becomeHost = () => { T.role = 'host'; opened = true; try { ws && ws.close(1000); } catch (e) {} T.closed = false; connect(); }; // 새 방장이 되기(promote 뒤에)
    T.send = m => { // 손님 → 방장
      if (m && m.t === 'in') { const k = JSON.stringify(m), now = Date.now(); if (k === lastIn && now - lastInT < IN_KEEP) return; lastIn = k; lastInT = now; }
      raw(JSON.stringify({ d: JSON.stringify(m) }));
    };
    T.to = (pid, m) => raw(JSON.stringify({ to: String(pid).replace(/^m-/, ''), d: JSON.stringify(m) })); // 방장 → 한 사람
    T.all = m => { // 방장 → 모두(한 번만 보내요)
      if (m && m.t === 's') { const now = Date.now(); if (now - lastSnap < SNAP_GAP) return; lastSnap = now; }
      raw(JSON.stringify({ b: JSON.stringify(m) }));
    };
    T.kick = pid => raw(JSON.stringify({ kick: String(pid).replace(/^m-/, '') }));
    T.close = () => { T.closed = true; clearInterval(pingT); try { ws && ws.close(1000); } catch (e) {} };
    return T;
  }
  window.AoxRoom = { transport, usable };
})();
