const { JSDOM } = require('jsdom');
const fs = require('fs');
const G = process.env.G || (require('path').resolve(__dirname, '../../..') + '/');
const Q = JSON.parse(fs.readFileSync(G + 'questions.json', 'utf8'));
const three = fs.readFileSync(require.resolve('three/build/three.min.js'), 'utf8');
const game = fs.readFileSync(G + 'game.js', 'utf8');
// 메모리 연결
const hub = { hosts: {} }, LOG = [];
const defer = f => setTimeout(f, 0), clone = m => JSON.parse(JSON.stringify(m));
let nextId = 1;
function memTransport() {
  const T = { conns: {} };
  T.host = (code, cb) => { hub.hosts[code.toLowerCase()] = { cb, T }; defer(() => cb.open()); };
  T.join = (code, cb) => { const h = hub.hosts[code.toLowerCase()]; if (!h) { defer(() => cb.error('peer-unavailable')); return; } const pid = 'p' + nextId++; T.pid = pid; T.cb = cb; T.h = h; h.T.conns[pid] = { send: m => defer(() => { LOG.push(JSON.stringify(m)); cb.msg('host', clone(m)); }), close: () => defer(() => cb.close()) }; T.send = m => defer(() => h.cb.msg(pid, clone(m))); defer(() => cb.open()); };
  T.to = (pid, m) => { const c = T.conns[pid]; if (c) c.send(m); };
  T.all = m => { for (const k in T.conns) T.conns[k].send(m); };
  T.close = () => { if (T.h) { delete T.h.T.conns[T.pid]; const hc = T.h.cb; defer(() => hc.leave(T.pid)); } else { for (const k in T.conns) T.conns[k].close(); } };
  if (!T.send) T.send = () => {};
  return T;
}
const bus = new Set();
function memBoard() { const B = { onmsg: null }; bus.add(B); B.pub = s => { LOG.push(s); for (const o of bus) defer(() => o.onmsg && o.onmsg(s)); }; B.close = () => bus.delete(B); return B; }
const PZH = { ps: new Map(), rooms: new Map(), n: 0 };
function fakePlaza(o) { // 서버(cf/worker.js /plaza)를 흉내: 들어오면 a, 움직이면 s, 나가면 g, 방 목록 rooms
  const id = 'u' + (++PZH.n), P = { ok: false, id, o, x: o.x, z: o.z, d: o.d, me: o.me, room: null, others: new Map() };
  { const on0 = o.on; o = Object.assign({}, o, { on: Object.assign({}, on0, { add: (i, info, x, z, d) => { P.others.set(i, { info, x, z, d }); on0.add(i, info, x, z, d); }, move: (i, x, z, d) => { const q = P.others.get(i); if (q) Object.assign(q, { x, z, d }); on0.move(i, x, z, d); }, gone: i => { P.others.delete(i); on0.gone(i); } }) }); P.o = o; }
  const others = () => [...PZH.ps.values()].filter(q => q !== P && q.o.ns === o.ns);
  const roomsOf = () => [...PZH.rooms.values()].filter(r => r.ns === o.ns).map(r => r.r);
  const bcastRooms = () => { for (const q of PZH.ps.values()) if (q.o.ns === o.ns) defer(() => q.o.on.rooms && q.o.on.rooms(roomsOf())); };
  defer(() => { PZH.ps.set(id, P); P.ok = true; o.on.status && o.on.status('open'); o.on.welcome && o.on.welcome(id, roomsOf());
    for (const q of others()) { o.on.add(q.id, q.me, q.x, q.z, q.d); defer(() => q.o.on.add(id, P.me, P.x, P.z, P.d)); } });
  P.move = (x, z, d) => { if (P.x === x && P.z === z && P.d === d) return; P.x = x; P.z = z; P.d = d; for (const q of others()) defer(() => q.o.on.move(id, x, z, d)); };
  P.setMe = m => { P.me = Object.assign({}, P.me, m); for (const q of others()) defer(() => q.o.on.add(id, P.me, P.x, P.z, P.d)); };
  P.emo = () => {};
  P.announceRoom = r => { PZH.rooms.set(id, { ns: o.ns, r: Object.assign({}, r, { by: P.me.n }) }); bcastRooms(); };
  P.removeRoom = () => { PZH.rooms.delete(id); bcastRooms(); };
  P.close = () => { PZH.ps.delete(id); PZH.rooms.delete(id); P.ok = false; for (const q of others().concat([...PZH.ps.values()])) defer(() => q.o.on.gone(id)); bcastRooms(); };
  return P;
}
function mkWin(name, url) {
  const html = fs.readFileSync(G + 'index.html', 'utf8').replace(/<script src="https:[^"]+"><\/script>/g, '').replace('<script src="game.js"></script>', '');
  const dom = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: url || 'https://x.test/alpaca/' });
  const w = dom.window; w.errs = []; w.addEventListener('error', e => w.errs.push(name + ': ' + e.message));
  w.requestAnimationFrame = () => 0; w.matchMedia = () => ({ matches: false });
  const ctx = new Proxy({}, { get: (t, k) => k === 'measureText' ? () => ({ width: 10 }) : (typeof k === 'string' ? (t[k] ?? (() => {})) : undefined), set: (t, k, v) => (t[k] = v, true) });
  w.HTMLCanvasElement.prototype.getContext = () => ctx;
  w.fetch = async (u) => { u = String(u).split('?')[0]; if (u.endsWith('questions.json')) return { ok: true, json: async () => Q }; const f = G + u.split('/').pop(); if (!fs.existsSync(f)) return { ok: false, status: 404 }; const b = fs.readFileSync(f); return { ok: true, headers: { get: () => b.length }, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length), json: async () => JSON.parse(b) }; };
  w.TextDecoder = TextDecoder; w.TextEncoder = TextEncoder; w.Image.prototype.decode = async function () {}; w.URL.createObjectURL = () => 'blob:x'; w.URL.revokeObjectURL = () => {};
  w.__oxTransport = memTransport; w.__oxBoard = memBoard; w.__oxPlazaUrl = 'https://x.test'; w.AoxPlaza = { connect: o => fakePlaza(o) };
  w.eval(three); w.eval(`THREE.WebGLRenderer = class { constructor(){ this.domElement = document.createElement('canvas'); this.shadowMap = {}; this.capabilities = {}; } setPixelRatio(){} setSize(){} render(){} setClearColor(){} getPixelRatio(){return 1} };`); try { w.eval(game); } catch (e) { w.errs.push('eval ' + e.message); }
  return w;

  return w;
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
const vis = (d, id) => !d.getElementById(id).classList.contains('hide');
(async () => {
  const W = { A: mkWin('A'), B: mkWin('B') }, R = {}, d = k => W[k].document, ox = k => W[k].__ox;
  await sleep(4500);
  for (const [k, nm] of [['A', '광장A'], ['B', '광장B']]) { const i = d(k).getElementById('nm'); if (i) { i.value = nm; i.dispatchEvent(new W[k].Event('input')); } }
  const ents = k => ox(k).ents, meOf = k => ox(k).me, tick = (k, n) => { for (let i = 0; i < n; i++) ox(k).pzTick(0.05); };
  for (let i = 0; i < 10; i++) { tick('A', 1); tick('B', 1); await sleep(30); }

  R.connected = { A: ox('A').pzOn(), B: ox('B').pzOn() };
  R.seenByA = ents('A').filter(e => e.pz).map(e => [e.name, e.sp, e.gx, e.gy]);
  // B 가 오른쪽으로 3칸 걸어요(방향키)
  const key = (k, t, key) => W[k].dispatchEvent(new W[k].KeyboardEvent(t, { key }));
  const b0 = [meOf('B').gx, meOf('B').gy]; key('B', 'keydown', 'ArrowRight');
  for (let i = 0; i < 40; i++) { tick('B', 1); tick('A', 1); await sleep(5); }
  key('B', 'keyup', 'ArrowRight'); await sleep(50);
  R.bMoved = [b0, [meOf('B').gx, meOf('B').gy]];
  R.aSeesB = ents('A').filter(e => e.pz).map(e => [e.name, e.gx, e.gy]);
  // B 가 캐릭터를 바꿔도 A 가 계속 보이고 자리 그대로
  const bpos = [meOf('B').gx, meOf('B').gy]; ox('B').P.ownSp.push('cat'); d('B').querySelector('#spk button[data-k=cat]').click(); await sleep(30); for (let i = 0; i < 50; i++) { tick('B', 1); tick('A', 1); await sleep(3); }
  R.afterSwap = { bSeesA: ents('B').filter(e => e.pz).map(e => e.name), bPos: [bpos, [meOf('B').gx, meOf('B').gy]], aSeesBsp: ents('A').filter(e => e.pz).map(e => e.sp) };
  // 숨김: 광장이 켜지면 꾸밈 AI 안 보이고, 광장 사람만
  for (let i = 0; i < 5; i++) ox('A').step(0.016); await sleep(50); R.visA = ents('A').filter(e => e.mesh.root.visible).map(e => e.name);
  R.tagShown = ents('A').filter(e => e.pz).map(e => e.mesh.tag && e.mesh.tag.visible);
  // A 가 방을 열면 B 의 방 찾기 목록에 광장 방이 떠요
  d('A').getElementById('mkRoom').click(); await sleep(10); d('A').getElementById('rName').value = '광장 퀴즈방'; d('A').querySelector('#rMode button[data-g=solo]').click(); await sleep(60);
  for (let i = 0; i < 5; i++) { tick('A', 1); await sleep(10); }
  d('B').getElementById('findRoom').click(); await sleep(80);
  R.listB = [...d('B').querySelectorAll('#roomList li')].map(li => li.textContent.replace(/\s+/g, ' ').trim());
  // 방 창이 열려 있으면 방향키로 안 움직여요
  const b1 = [meOf('B').gx, meOf('B').gy]; key('B', 'keydown', 'ArrowLeft'); for (let i = 0; i < 10; i++) { tick('B', 1); await sleep(5); } key('B', 'keyup', 'ArrowLeft'); R.noMoveWhileWindow = JSON.stringify(b1) === JSON.stringify([meOf('B').gx, meOf('B').gy]);
  // B 들어가기
  d('B').querySelector('#roomList button[data-c]').click(); await sleep(150); R.bJoined = { a: ox('A').roster ? ox('A').roster.length : null, title: d('B').getElementById('roomTitle').textContent };
  // 주소 없으면 광장 꺼짐(지금 로비 그대로)
  const C = mkWin('C'); C.__oxPlazaUrl = ''; await sleep(4500); C.__ox.pzTick(0.05); R.noUrl = { on: C.__ox.pzOn(), pz: !!C.__ox.PZ, bots: C.__ox.ents.filter(e => !e.pz).length };
  console.log(JSON.stringify(R, null, 1));
  console.log('errors', Object.values(W).concat([C]).flatMap(w => w.errs).filter(e => !/toDataURL/.test(e)).slice(0, 8));
  process.exit(0);
})();
