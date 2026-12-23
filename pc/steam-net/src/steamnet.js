// Steam판 친구 방 연결: Steam 친구끼리는 Steam 로비·P2P(밸브 중계망, 무료)로 붙고,
// 웹판 친구는 지금처럼 직접 연결(PeerJS)·중계(Cloudflare·Supabase·MQTT)로 붙어요. 둘이 같은 방에 함께 들어올 수 있어요.
// Steam이 꺼져 있으면(aoxSteam.on === false) 아무것도 바꾸지 않아요.
(() => {
  const S = window.aoxSteam; if (!S || !S.on) return;
  const TO = 25000; // 25초 동안 소식이 없으면 끊긴 걸로 봐요
  let sink = null, msink = null;
  S.onPacket(v => { if (sink) sink(v); });
  S.onMembers(v => { if (msink) msink(v); });
  window.__oxTransport = () => {
    const W = peerTransport(); // 웹판과 같은 연결(game.js)
    const T = { steam: {}, closed: false };
    Object.defineProperty(T, 'peer', { get: () => W.peer });
    let code = '', host = '', mode = '', pingT = 0, last = 0;
    const pk = o => JSON.stringify(Object.assign({ r: code }, o));
    const parse = v => { let o; try { o = JSON.parse(v.data); } catch (e) { return null; } return o && typeof o === 'object' && o.r === code ? o : null; };

    T.host = (code0, cb) => {
      code = String(code0).toUpperCase(); let opened = false, steamOk = false, steamDone = false, pendErr = null;
      const open = () => { if (!opened && !T.closed) { opened = true; cb.open(); } };
      const drop = pid => { if (T.steam[pid]) { delete T.steam[pid]; cb.leave(pid); } };
      W.host(code0, Object.assign({}, cb, { open, error: e => { if (e === 'unavailable-id') { cb.error(e); return; } if (steamOk) return; if (!steamDone) { pendErr = e; return; } cb.error(e); } }));
      sink = v => {
        if (T.closed) return; const o = parse(v); if (!o) return;
        const pid = 's-' + v.from; let c = T.steam[pid];
        if (o.c === 'hi') { if (!c) c = T.steam[pid] = { id: v.from, last: 0, send: m => S.send(v.from, pk({ m })) }; c.last = Date.now(); S.send(v.from, pk({ c: 'ok' })); return; }
        if (!c) return; c.last = Date.now();
        if (o.c === 'bye') { drop(pid); return; }
        if (o.m && typeof o.m === 'object') cb.msg(pid, o.m);
      };
      msink = v => { for (const pid in T.steam) if (!(v.members || []).includes(T.steam[pid].id)) drop(pid); };
      pingT = setInterval(() => { const now = Date.now(); for (const pid in T.steam) { const c = T.steam[pid]; if (now - c.last > TO) drop(pid); else S.send(c.id, pk({ c: 'p' })); } }, 3000);
      S.host(code).then(() => { steamDone = true; steamOk = true; open(); }, () => { steamDone = true; if (pendErr && !opened) cb.error(pendErr); });
    };

    T.join = (code0, cb) => {
      code = String(code0).toUpperCase(); let done = false, webOn = false, steamFail = false, webErr = null;
      const closeSteam = () => { clearInterval(pingT); S.leave(); };
      const startWeb = () => {
        if (done || webOn || T.closed) return; webOn = true;
        W.join(code0, {
          status: (...a) => { if (!done && cb.status) cb.status(...a); },
          open: () => { if (done) return; done = true; mode = 'web'; closeSteam(); cb.open(); },
          msg: (p, m) => { if (mode === 'web') cb.msg(p, m); },
          close: () => { if (mode === 'web') cb.close(); },
          error: e => { if (mode === 'web' || (!done && steamFail)) cb.error(e); else webErr = e; }
        });
      };
      const steamFailed = () => { steamFail = true; if (!done) { if (webErr) cb.error(webErr); else startWeb(); } };
      S.find(code).then(r => {
        if (T.closed || done) return;
        if (!r) { steamFailed(); return; }
        host = r.owner;
        sink = v => {
          if (T.closed || v.from !== host) return; const o = parse(v); if (!o) return;
          if (o.c === 'ok' && !done) {
            done = true; mode = 'steam'; last = Date.now(); if (webOn) W.close();
            pingT = setInterval(() => { if (T.closed) return; if (Date.now() - last > TO) { closeSteam(); cb.close(); } else S.send(host, pk({ c: 'p' })); }, 3000);
            cb.open(); return;
          }
          if (mode !== 'steam') return; last = Date.now();
          if (o.m && typeof o.m === 'object') cb.msg('host', o.m);
        };
        msink = v => { if (mode === 'steam' && !(v.members || []).includes(host)) { closeSteam(); cb.close(); } };
        const hi = () => { if (done || T.closed) return; S.send(host, pk({ c: 'hi' })); setTimeout(hi, 1000); }; hi();
        setTimeout(() => { if (!done) startWeb(); }, 4000); // Steam으로 4초 안에 안 붙으면 웹 연결도 같이 해 봐요
      }, steamFailed);
      setTimeout(() => { if (!done && !host) startWeb(); }, 6000); // Steam 로비 찾기가 늦으면 웹 연결로
    };

    T.send = m => { if (mode === 'steam') S.send(host, pk({ m })); else W.send(m); };
    T.to = (pid, m) => { const c = T.steam[pid]; if (c) c.send(m); else W.to(pid, m); };
    T.all = m => { W.all(m); for (const pid in T.steam) T.steam[pid].send(m); };
    T.kick = pid => { if (T.steam[pid]) { delete T.steam[pid]; } else if (W.kick) W.kick(pid); };
    T.close = () => {
      if (T.closed) return; T.closed = true; clearInterval(pingT);
      if (mode === 'steam' && host) S.send(host, pk({ c: 'bye' }));
      S.leave(); W.close(); sink = msink = null;
    };
    return T;
  };
  // Steam 친구 초대로 들어오면 그 방 코드로 바로 들어가요
  S.onInvited(async v => {
    try {
      const r = await S.joinInvite(v.lobby); S.leave(); if (!r || !r.code) return;
      const box = document.getElementById('code'), btn = document.getElementById('joinRoom');
      if (box && btn) { box.value = r.code; btn.click(); }
    } catch (e) {}
  });
  // 대기실에 'Steam 친구 초대' 버튼(방장이 Steam 오버레이 초대 창을 열어요)
  window.addEventListener('load', () => setTimeout(() => {
    const inv = document.getElementById('invite'); if (!inv || document.getElementById('steamInv')) return;
    const b = document.createElement('button'); b.id = 'steamInv'; b.type = 'button'; b.textContent = 'Steam 친구 초대';
    b.onclick = ev => { ev.preventDefault(); S.invite(); };
    inv.insertAdjacentElement('afterend', b);
  }, 0));
})();
