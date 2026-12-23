// 알파카 OX 퀴즈 광장 연결 (화면 없이 연결만). 게임 화면 어디에든 붙여 쓸 수 있어요.
// 서버(cf/worker.js 의 /plaza)가 0.2초마다 가까운 사람(30칸 안, 최대 40명)만 묶어서 보내 줘요.
//
// 쓰는 법:
//   const P = AoxPlaza.connect({
//     ns: 'aox1p',                                   // 시험판 'aox1p', 웹판 'aox1' (서로 안 섞여요)
//     me: { n: '내이름', sp: 'alpaca', c: '#ffd9a0', h: '모자id', g: '안경id', t: '넥타이id', lv: 3 },
//     x: 0, z: 0, d: 0,                              // 처음 자리와 방향(라디안)
//     on: { welcome(id, rooms) {}, add(id, info, x, z, d) {}, move(id, x, z, d) {}, gone(id) {}, emo(id, k) {}, chat(id, text, name) {}, chatMine(text) {}, chatWarn(why) {}, rooms(list) {}, status(s) {} }
//   });
//   P.move(x, z, d)       // 내 자리(바뀔 때만, 1초에 최대 5번 보내요)
//   P.emo('👍')           // 머리 위 이모지
//   P.chat('안녕')         // 광장 채팅(60글자). 욕설·성 관련 말·전화번호·링크는 서버가 ♡로 바꿔서 다른 사람에게 보내요(내 글은 on.chatMine 으로 거른 모양이 와요)
//                         // 너무 빠르면 on.chatWarn('fast'|'many'|'same')
//   P.setMe({...})        // 이름·옷이 바뀌면
//   P.announceRoom({ c: '방코드', n: '방이름', p: 3, mx: 12, lk: false, md: 'solo', st: 'wait' })  // 방장: 방 목록에 올리기·고치기
//   P.removeRoom()        // 방장: 목록에서 내리기
//   P.close()
(function () {
  const SEND_GAP = 200; // ms
  function connect(o) {
    o = o || {}; const on = o.on || {};
    const base = (o.url || location.origin).replace(/^http/, 'ws').replace(/\/+$/, '');
    const url = base + '/plaza?ns=' + encodeURIComponent(o.ns || 'aox1');
    const P = { id: null, rooms: [], others: new Map(), ok: false, closed: false };
    let ws = null, me = Object.assign({}, o.me || {}), pos = [o.x || 0, o.z || 0, o.d || 0], sent = '', lastSend = 0, pend = 0, tries = 0, pingT = 0, last = 0, room = null;
    const fire = (k, ...a) => { try { on[k] && on[k](...a); } catch (e) { console.error(e); } };
    const raw = s => { try { if (ws && ws.readyState === 1) ws.send(s); } catch (e) {} };
    const send = obj => raw(JSON.stringify(obj));
    const r1 = v => Math.round(v * 10) / 10;
    const flush = () => {
      pend = 0; const k = r1(pos[0]) + ',' + r1(pos[1]) + ',' + r1(pos[2]); if (k === sent || !P.ok) return;
      sent = k; lastSend = Date.now(); send({ m: [r1(pos[0]), r1(pos[1]), r1(pos[2])] });
    };
    function open() {
      if (P.closed) return; fire('status', 'connecting');
      try { ws = new WebSocket(url); } catch (e) { retry(); return; }
      ws.onopen = () => {
        tries = 0; P.ok = true; last = Date.now(); sent = '';
        send({ j: me, x: pos[0], z: pos[1], d: pos[2] });
        if (room) send({ ra: room });
        clearInterval(pingT); pingT = setInterval(() => { if (Date.now() - last > 120000) { try { ws.close(); } catch (e) {} } else raw('ping'); }, 50000);
        fire('status', 'open');
      };
      ws.onmessage = ev => {
        last = Date.now(); if (ev.data === 'pong') return;
        let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
        if (m.w) { P.id = m.w.id; fire('welcome', P.id, m.rooms || []); }
        if (m.a) for (const [id, info, x, z, d] of m.a) { P.others.set(id, { info, x, z, d }); fire('add', id, info, x, z, d); }
        if (m.s) for (const [id, x, z, d] of m.s) { const q = P.others.get(id); if (q) { q.x = x; q.z = z; q.d = d; } fire('move', id, x, z, d); }
        if (m.g) for (const id of m.g) { P.others.delete(id); fire('gone', id); }
        if (m.em) for (const [id, k] of m.em) if (id !== P.id) fire('emo', id, k);
        if (m.ch) for (const [id, n, t] of m.ch) { if (id === P.id) fire('chatMine', t); else fire('chat', id, t, n); }
        if (m.cw) fire('chatWarn', m.cw);
        if (m.rooms) { P.rooms = m.rooms; fire('rooms', m.rooms); }
      };
      ws.onclose = () => { P.ok = false; clearInterval(pingT); for (const id of P.others.keys()) fire('gone', id); P.others.clear(); fire('status', 'closed'); retry(); };
      ws.onerror = () => {};
    }
    function retry() { if (P.closed) return; const w = Math.min(15000, 1000 * 2 ** Math.min(tries++, 4)); setTimeout(open, w); }
    P.move = (x, z, d) => {
      pos = [x, z, d == null ? pos[2] : d];
      const wait = SEND_GAP - (Date.now() - lastSend);
      if (wait <= 0) flush(); else if (!pend) pend = setTimeout(flush, wait);
    };
    P.emo = k => send({ e: String(k).slice(0, 4) });
    P.chat = t => { t = String(t || '').trim().slice(0, 60); if (t) send({ c: t }); };
    P.setMe = info => { me = Object.assign(me, info || {}); send({ j: me, x: pos[0], z: pos[1], d: pos[2] }); };
    P.announceRoom = r => { room = r; send({ ra: r }); };
    P.removeRoom = () => { room = null; send({ rd: 1 }); };
    P.close = () => { P.closed = true; clearInterval(pingT); clearTimeout(pend); try { ws && ws.close(1000); } catch (e) {} };
    open();
    return P;
  }
  window.AoxPlaza = { connect };
})();
