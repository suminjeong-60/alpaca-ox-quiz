const { JSDOM } = require('/home/user/deps/node_modules/jsdom');
const fs = require('fs');
const G = '/home/user/site2/';
const Q = JSON.parse(fs.readFileSync(G + 'questions.json', 'utf8'));
const three = fs.readFileSync('/home/user/deps/node_modules/three/build/three.min.js', 'utf8');
const game = fs.readFileSync(G + 'game.js', 'utf8');
// 메모리 연결
const hub = { hosts: {} };
const defer = f => setTimeout(f, 0), clone = m => JSON.parse(JSON.stringify(m));
let nextId = 1;
function memTransport() {
  const T = { conns: {} };
  T.host = (code, cb) => { hub.hosts[code.toLowerCase()] = { cb, T }; defer(() => cb.open()); };
  T.join = (code, cb) => { const h = hub.hosts[code.toLowerCase()]; if (!h) { defer(() => cb.error('peer-unavailable')); return; } const pid = 'p' + nextId++; T.pid = pid; T.cb = cb; T.h = h; h.T.conns[pid] = { send: m => defer(() => cb.msg('host', clone(m))), close: () => defer(() => cb.close()) }; T.send = m => defer(() => h.cb.msg(pid, clone(m))); defer(() => cb.open()); };
  T.to = (pid, m) => { const c = T.conns[pid]; if (c) c.send(m); };
  T.all = m => { for (const k in T.conns) T.conns[k].send(m); };
  T.close = () => { if (T.h) { delete T.h.T.conns[T.pid]; const hc = T.h.cb; defer(() => hc.leave(T.pid)); } else { for (const k in T.conns) T.conns[k].close(); } };
  if (!T.send) T.send = () => {};
  return T;
}
function mkWin(name) {
  const html = fs.readFileSync(G + 'index.html', 'utf8').replace(/<script src="https:[^"]+"><\/script>/g, '').replace('<script src="game.js"></script>', '');
  const dom = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://x.test/alpaca/' });
  const w = dom.window; w.errs = []; w.addEventListener('error', e => w.errs.push(name + ': ' + e.message));
  w.requestAnimationFrame = () => 0; w.matchMedia = () => ({ matches: false });
  const ctx = new Proxy({}, { get: (t, k) => k === 'measureText' ? () => ({ width: 10 }) : (typeof k === 'string' ? (t[k] ?? (() => {})) : undefined), set: (t, k, v) => (t[k] = v, true) });
  w.HTMLCanvasElement.prototype.getContext = () => ctx;
  w.fetch = async u => { if (String(u).endsWith('.json')) return { json: async () => Q }; const B = require('fs').readFileSync('/home/user/site2/' + u); return { ok: true, arrayBuffer: async () => B.buffer.slice(B.byteOffset, B.byteOffset + B.length) }; };
  w.HTMLImageElement.prototype.decode = function () { return Promise.resolve(); }; w.URL.createObjectURL = () => 'blob:x'; w.URL.revokeObjectURL = () => {};
  w.WebSocket = globalThis.WebSocket; w.TextEncoder = TextEncoder; w.TextDecoder = TextDecoder; w.__oxRelays = OPT[name].relays; if (OPT[name].steam) w.aoxSteam = mkSteam(OPT[name].steam); // 첫 중계는 죽은 곳, 둘째가 진짜
  w.eval(three); w.eval(steamnet); w.eval('THREE.WebGLRenderer = class { setPixelRatio(){} setSize(){} render(){} };'); w.eval(game);
  return w;
}

// Steam 흉내(메모리): 로비 = 방 코드, P2P = 같은 로비 안에서만
const SH = { lobbies: {}, steam: {} };
function mkSteam(id) {
  const cb = { packet: [], members: [], invited: [] }; let lob = null;
  const notify = code => { const L = SH.lobbies[code]; const mem = L ? [...L.members] : []; for (const m of (L ? L.members : [])) SH.steam[m] && SH.steam[m].cb.members.forEach(f => f({ members: mem, owner: L.owner })); };
  const S = { on: true, me: id, name: id, cb,
    host: async code => { S.leave(); SH.lobbies[code] = { owner: id, members: new Set([id]) }; lob = code; return { lobby: code, owner: id }; },
    find: async code => { S.leave(); await new Promise(r => setTimeout(r, 300)); const L = SH.lobbies[code]; if (!L) return null; L.members.add(id); lob = code; notify(code); return { lobby: code, owner: L.owner, members: [...L.members] }; },
    joinInvite: async () => null,
    send: (to, s) => { const L = SH.lobbies[lob]; if (!L || !L.members.has(to)) return; SH.sent = (SH.sent || 0) + 1; setTimeout(() => SH.steam[to] && SH.steam[to].cb.packet.forEach(f => f({ from: id, data: s })), 2); },
    leave: () => { if (!lob) return; const L = SH.lobbies[lob], code = lob; lob = null; if (!L) return; L.members.delete(id); if (L.owner === id) { const left = [...L.members]; delete SH.lobbies[code]; for (const m of left) SH.steam[m] && SH.steam[m].cb.members.forEach(f => f({ members: left.filter(x => x !== id), owner: '' })); } else notify(code); },
    invite: () => {}, onPacket: f => cb.packet.push(f), onMembers: f => cb.members.push(f), onInvited: f => cb.invited.push(f) };
  SH.steam[id] = S; return S;
}
const MODE = process.env.MODE || 'steam-steam';
const CF = [{ cf: 'http://127.0.0.1:8799' }];
const OPT = { 'steam-steam': { host: { steam: '7656111', relays: [] }, guest: { steam: '7656222', relays: [] } },
  'steam-web': { host: { steam: '7656111', relays: CF }, guest: { relays: CF } },
  'web-steam': { host: { relays: CF }, guest: { steam: '7656222', relays: CF } } }[MODE];
const steamnet = fs.readFileSync('/mnt/project-files/alpaca-ox/pc/source/src/steamnet.js', 'utf8');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  console.log('MODE', MODE);

  const A = mkWin('host'), B = mkWin('guest');
  for (let i = 0; i < 300 && !(A.__ox.phase === 'lobby' && B.__ox.phase === 'lobby'); i++) await sleep(50);
  console.log('both loaded', A.__ox.phase, B.__ox.phase, Object.keys(A.__ox.models).length);
  const a = A.__ox, b = B.__ox, dA = A.document, dB = B.document;
  dA.getElementById('nm').value = '방장'; dA.getElementById('nm').dispatchEvent(new A.Event('input'));
  dB.getElementById('nm').value = '친구'; dB.getElementById('nm').dispatchEvent(new B.Event('input'));
  dA.getElementById('bots').value = process.env.BOTS || '20'; dA.getElementById('bots').dispatchEvent(new A.Event('input'));
  dA.getElementById('mkRoom').click(); await sleep(400);
  const code = dA.getElementById('roomTitle').textContent.replace('방 코드 ', '');
  console.log('code', code, 'invite', dA.getElementById('invite').value);
  dB.getElementById('code').value = code; dB.getElementById('joinRoom').click(); for (let i = 0; i < 100 && !dB.getElementById('roster').textContent.includes('방장'); i++) await sleep(100); await sleep(6500); console.log('guest note', dB.getElementById('netNote').textContent);
  console.log('host roster', dA.getElementById('roster').textContent, '| guest roster', dB.getElementById('roster').textContent, '| guest start', dB.getElementById('start').textContent, dB.getElementById('roomNote').textContent);
  console.log('before ready: host start', dA.getElementById('start').disabled, dA.getElementById('start').textContent, '| guest btn', dB.getElementById('readyBtn').textContent, dB.getElementById('readyBtn').classList.contains('hide'));
  dA.getElementById('start').click(); await sleep(30); console.log('host phase after early click', a.phase);
  dB.getElementById('readyBtn').click(); await sleep(30);
  console.log('after ready: host roster', dA.getElementById('roster').textContent, '| host start', dA.getElementById('start').disabled, dA.getElementById('start').textContent, '| guest start', dB.getElementById('start').textContent, '| guest roster', dB.getElementById('roster').textContent);
  dA.getElementById('start').click(); await sleep(30);
  console.log('host ents', a.ents.length, 'guest ents', b.ents.length, 'guest me', b.me.name, b.me.id, 'host sees', a.ents[1].name, a.ents[1].remote);
  let iceUsed = 0, guard = 0, moved = 0, lastPos = '', kicks = 0, picks = 0, desync = 0, sawCardsB = 0;
  while (a.phase !== 'result' && guard++ < 40000) {
    // 손님: 정답 쪽으로 방향키
    if (b.phase === 'answer' && b.me.alive && !globalThis.turnTested && a.ents[1].alive && !a.ents[1].frozen) { globalThis.turnTested = 1; B.dispatchEvent(new B.KeyboardEvent('keydown', { key: '2' })); dA.getElementById('emoBtn').click(); dA.querySelector('#emoBar button[data-k="5"]').click(); await sleep(20); console.log('emoji: host sees guest', a.ents[1].emoK, a.ents[1].emoT > 0, '| guest sees host', b.ents[0].emoK, b.ents[0].emoT > 0, '| tags', !!a.ents[1].mesh.tag, a.ents[1].mesh.tag && a.ents[1].mesh.tag.visible); const h = a.ents[1], d0 = [h.fx, h.fy]; B.dispatchEvent(new B.KeyboardEvent('keydown', { key: 'b' })); await sleep(20); console.log('guest turn: host sees', d0, '->', [h.fx, h.fy]); }
    if (b.phase === 'answer' && b.me.alive) {
      const q = b.Q[b.round - 1]; const want = q.a === 'O' ? 5 : 18;
      const key = b.me.gx < want ? 'ArrowRight' : b.me.gx > want ? 'ArrowLeft' : (b.me.gy < 6 ? 'ArrowDown' : 'ArrowUp');
      for (const k of ['ArrowRight','ArrowLeft','ArrowUp','ArrowDown']) if (k !== key) B.dispatchEvent(new B.KeyboardEvent('keyup', { key: k }));
      B.dispatchEvent(new B.KeyboardEvent('keydown', { key }));
      if (Math.random() < 0.01) { B.dispatchEvent(new B.KeyboardEvent('keydown', { key: ' ' })); kicks++; }
      if (Math.random() < 0.01) B.dispatchEvent(new B.KeyboardEvent('keydown', { key: 'j' })); if (Math.random() < 0.01) B.dispatchEvent(new B.KeyboardEvent('keydown', { key: 'l' }));
    } else for (const k of ['ArrowRight','ArrowLeft','ArrowUp','ArrowDown']) B.dispatchEvent(new B.KeyboardEvent('keyup', { key: k }));
    // 방장: 정답 쪽으로 직접
    if (process.env.IDLE && a.phase === 'pick' && a.pending && a.round === 2 && !a.forcedIce) { a.forcedIce = true; a.setPending({ holder: 1, type: 'ice', target: null }); }
    if (!dB.getElementById('iceBtn').classList.contains('hide') && b.phase === 'answer') { dB.getElementById('iceBtn').click(); const bt = dB.querySelector('#tgt button'); if (bt) { bt.click(); iceUsed++; } }
    if (!process.env.IDLE && a.phase === 'answer' && a.me.alive && a.me.moveCd <= 0) { const q = a.Q[a.round - 1]; const tx = q.a === 'O' ? 4 : 19; const dx = Math.sign(tx - a.me.gx); if (!(dx && a.tryMove(a.me, dx, 0))) a.tryMove(a.me, 0, a.me.gy < 6 ? 1 : -1); a.me.moveCd = 0.12; }
    const mc = dB.getElementById('mCard'); if (!mc.classList.contains('hide')) { sawCardsB++; const bt = dB.querySelector('#cards button'); if (bt && !bt.classList.contains('open')) { bt.click(); picks++; } }
    const mt = dB.getElementById('mTgt'); if (!mt.classList.contains('hide')) { const bt = dB.querySelector('#tgt button'); bt && bt.click(); }
    const mca = dA.getElementById('mCard'); if (!mca.classList.contains('hide')) { const bt = dA.querySelector('#cards button'); if (bt && !bt.classList.contains('open')) bt.click(); }
    const mta = dA.getElementById('mTgt'); if (!mta.classList.contains('hide')) { const bt = dA.querySelector('#tgt button'); bt && bt.click(); }
    a.step(1 / 30); b.step(1 / 30);
    await sleep(0);
    if (a.phase === 'pick') await sleep(15);
    const pos = b.me.gx + ',' + b.me.gy; if (pos !== lastPos) { moved++; lastPos = pos; }
    if (guard % 30 === 0) { await sleep(2); const he = a.ents[1]; if (he.alive && b.me.alive && (he.gx !== b.me.gx || he.gy !== b.me.gy)) desync++; }
  }
  await sleep(100);
  console.log('host phase', a.phase, 'round', a.round, '| guest phase', b.phase, 'round', b.round);
  console.log('ice used by guest', iceUsed, 'frozen on host now?', a.ents.filter(e=>e.frozen).length, 'guest cards seen', sawCardsB); console.log('guest moved', moved, 'kick presses', kicks, 'guest card picks', picks, 'desync samples', desync);
  console.log('guest result:', dB.getElementById('res').textContent.slice(0, 90));
  console.log('host result:', dA.getElementById('res').textContent.slice(0, 90));
  const stB = JSON.parse(B.localStorage.getItem('alpacaOX.v1')); console.log('guest rank @me', stB.rank['@me'], 'games', stB.games);
  // 대기실로, 다시 방 상태
  dB.getElementById('toLobby').click(); dA.getElementById('toLobby').click(); await sleep(80);
  console.log('after: guest roomBox hidden?', dB.getElementById('roomBox').classList.contains('hide'), 'roster', dB.getElementById('roster').textContent, '| host start', dA.getElementById('start').textContent, '| guest btn', dB.getElementById('readyBtn').textContent);
  { const bt = dA.querySelector('#roster .addFr'); if (bt) bt.click(); await sleep(20); console.log('host friends after add:', dA.getElementById('frList').textContent, '| card:', (dA.querySelector('#frList .fr') && (dA.querySelector('#frList .fr').click(), dA.getElementById('frCard').textContent.slice(0, 60)))); }
  // 손님 나가기 → 방장 목록
  dB.getElementById('backLobby').click(); await sleep(50);
  console.log('host roster after leave', dA.getElementById('roster').textContent, '| guest mode', b.mode, '| guest view main?', !dB.getElementById('vMain').classList.contains('hide'));
  console.log('errors', A.errs, B.errs, 'steam packets', SH.sent || 0);
  process.exit(0);
})().catch(e => { console.error('FAIL', e.stack); process.exit(1); });
