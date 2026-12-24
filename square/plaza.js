// 알파카 OX 퀴즈 광장 연결 (화면 없이 연결만). 게임 화면 어디에든 붙여 쓸 수 있어요.
// 서버(cf/worker.js 의 /plaza)가 0.2초마다 가까운 사람(30칸 안, 최대 40명)만 묶어서 보내 줘요.
//
// 쓰는 법:
//   const P = AoxPlaza.connect({
//     ns: 'aox1p',                                   // 시험판 'aox1p', 웹판 'aox1' (서로 안 섞여요)
//     me: { n: '내이름', sp: 'alpaca', c: '#ffd9a0', h: '모자id', g: '안경id', t: '넥타이id', lv: 3 },
//     x: 0, z: 0, d: 0,                              // 처음 자리와 방향(라디안)
//     on: { welcome(id, rooms, objs) {}, add(id, info, x, z, d, y) {}, move(id, x, z, d, y) {}, act(id, kind) {}, obj(i, hp, up, byId, x, z) {}, ball(x, z, vx, vz, byId, airMs, goalSide) {}, fix(x, z) {}, quota(pct, full) {}, gone(id) {}, emo(id, k) {}, chat(id, text, name) {}, chatMine(text) {}, chatWarn(why) {}, rooms(list) {}, status(s) {} }
//   });
//   P.move(x, z, d, y)    // 내 자리(바뀔 때만, 1초에 최대 5번 보내요). y = 올라탄 높이(얼음 위 등, 땅이면 0)
//   P.act('jump')         // 동작을 다른 사람에게 보여 주기: jump push kick spit skill dash shell snow dig fly
//   P.act('push', 3)      // 공격하면서 물건 3번(보물상자·얼음)을 때리기. 서버가 거리(2칸)를 확인하고 3번 맞으면 열리거나 부서져요
//   P.objs                // 물건 목록 [{ i, k:'box'|'ice', x, z, hp, up }] (up 0 = 열림·부서짐, 잠시 뒤 다시 1. 상자는 새 자리 x, z 로)
//   P.ball                // 축구공 { x, z, vx, vz, by, air(떠서 날아가는 남은 ms, 그동안 x,z 는 내려앉을 칸), goal(-1 왼쪽 골대, 1 오른쪽, 0 아님) } — on.ball 은 굴러가는 동안 0.2초마다, 멈추면 vx=vz=0 으로 한 번 와요(사이는 x + vx·t 로 그리기)
//   on.quota(pct, full)   // 하루 무료 사용량이 80·90·100% 가 되면. full 이면 오늘(한국 오전 9시까지)은 새로 못 들어와요(status 'quota')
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
    const P = { id: null, rooms: [], others: new Map(), objs: [], ok: false, closed: false };
    let ws = null, me = Object.assign({}, o.me || {}), pos = [o.x || 0, o.z || 0, o.d || 0, 0], sent = '', lastSend = 0, pend = 0, tries = 0, pingT = 0, last = 0, room = null;
    const fire = (k, ...a) => { try { on[k] && on[k](...a); } catch (e) { console.error(e); } };
    const raw = s => { try { if (ws && ws.readyState === 1) ws.send(s); } catch (e) {} };
    const send = obj => raw(JSON.stringify(obj));
    const r1 = v => Math.round(v * 10) / 10;
    const flush = () => {
      pend = 0; const m = [r1(pos[0]), r1(pos[1]), r1(pos[2])]; if (pos[3]) m.push(r1(pos[3])); const k = m.join(','); if (k === sent || !P.ok) return;
      sent = k; lastSend = Date.now(); send({ m });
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
        if (m.obj) P.objs = m.obj.map(([i, k, x, z, hp, up]) => ({ i, k, x, z, hp, up }));
        if (m.ball) P.ball = { x: m.ball[0], z: m.ball[1], vx: m.ball[2], vz: m.ball[3], by: m.ball[4], air: +m.ball[5] || 0, goal: +m.ball[6] || 0 };
        if (m.q) { P.quota = m.q; if (m.full) P.full = true; fire('quota', m.q, !!m.full || m.q >= 100); }
        if (m.w) { P.id = m.w.id; fire('welcome', P.id, m.rooms || [], P.objs); }
        if (m.a) for (const [id, info, x, z, d, y] of m.a) { P.others.set(id, { info, x, z, d, y: y || 0 }); fire('add', id, info, x, z, d, y || 0); }
        if (m.s) for (const [id, x, z, d, y] of m.s) { const q = P.others.get(id); if (q) { q.x = x; q.z = z; q.d = d; q.y = y || 0; } fire('move', id, x, z, d, y || 0); }
        if (m.ac) for (const [id, k] of m.ac) fire('act', id, k);
        if (m.o) for (const [i, hp, up, by, x, z] of m.o) { const ob = P.objs[i]; if (ob) { ob.hp = hp; ob.up = up; if (x != null) { ob.x = x; ob.z = z; } } fire('obj', i, hp, up, by, ob ? ob.x : x, ob ? ob.z : z); }
        if (m.b) { const [x, z, vx, vz, by, air, goal] = m.b; P.ball = { x, z, vx, vz, by, air: +air || 0, goal: +goal || 0 }; fire('ball', x, z, vx, vz, by, +air || 0, +goal || 0); }
        if (m.g) for (const id of m.g) { P.others.delete(id); fire('gone', id); }
        if (m.em) for (const [id, k] of m.em) if (id !== P.id) fire('emo', id, k);
        if (m.ch) for (const [id, n, t] of m.ch) { if (id === P.id) fire('chatMine', t); else fire('chat', id, t, n); }
        if (m.fq) fire('frq', m.fq); // 친구 요청을 보냈다는 알림(누가)
        if (m.cw) fire('chatWarn', m.cw, m.mu); // mu: 도배 정지가 끝나는 때(ms)
        if (m.fx) { pos[0] = m.fx[0]; pos[1] = m.fx[1]; sent = ''; fire('fix', m.fx[0], m.fx[1]); } // 서버가 자리를 고쳐 줬어요(다른 사람과 겹침·공이 막힘)
        if (m.rooms) { P.rooms = m.rooms; fire('rooms', m.rooms); }
      };
      ws.onclose = ev => { P.ok = false; clearInterval(pingT); for (const id of P.others.keys()) fire('gone', id); P.others.clear(); if (ev && ev.code === 4003) { fire('status', 'quota'); if (!P.closed) setTimeout(open, 10 * 60000); return; } fire('status', 'closed'); retry(); }; // 4003: 오늘 무료 사용량이 다 참(10분마다 다시 봐요)
      ws.onerror = () => {};
    }
    function retry() { if (P.closed) return; const w = Math.min(15000, 1000 * 2 ** Math.min(tries++, 4)); setTimeout(open, w); }
    P.move = (x, z, d, y) => {
      pos = [x, z, d == null ? pos[2] : d, y == null ? pos[3] : Math.max(0, +y || 0)];
      const wait = SEND_GAP - (Date.now() - lastSend);
      if (wait <= 0) flush(); else if (!pend) pend = setTimeout(flush, wait);
    };
    P.emo = k => send({ e: String(k).slice(0, 4) });
    P.frq = ak => send({ fq: String(ak || '').slice(0, 10) }); // 광장에 있는 그 닉네임 사람에게 친구 요청 알림
    P.act = (k, hit) => { const o = { a: String(k || '') }; if (Number.isInteger(hit)) o.h = hit; send(o); };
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
