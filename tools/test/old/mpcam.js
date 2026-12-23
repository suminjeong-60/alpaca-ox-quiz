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
const PZH = { ps: new Map(), rooms: new Map(), n: 0, objs: [[3,2,'box'],[20,2,'box'],[3,11,'box'],[20,11,'box'],[7,4,'ice'],[16,4,'ice'],[7,9,'ice'],[16,9,'ice'],[11,2,'ice'],[12,11,'ice']].map(([x,z,k],i) => ({ i, k, x, z, hp: 3, up: 1 })) };
function fakePlaza(o) { // 서버(cf/worker.js /plaza)를 흉내: 들어오면 a, 움직이면 s, 나가면 g, 방 목록 rooms
  const id = 'u' + (++PZH.n), P = { ok: false, id, o, x: o.x, z: o.z, d: o.d, me: o.me, room: null, others: new Map() };
  { const on0 = o.on; o = Object.assign({}, o, { on: Object.assign({}, on0, { add: (i, info, x, z, d) => { P.others.set(i, { info, x, z, d }); on0.add(i, info, x, z, d); }, move: (i, x, z, d, y) => { const q = P.others.get(i); if (q) Object.assign(q, { x, z, d }); on0.move(i, x, z, d, y); }, gone: i => { P.others.delete(i); on0.gone(i); } }) }); P.o = o; }
  const others = () => [...PZH.ps.values()].filter(q => q !== P && q.o.ns === o.ns);
  const roomsOf = () => [...PZH.rooms.values()].filter(r => r.ns === o.ns).map(r => r.r);
  const bcastRooms = () => { for (const q of PZH.ps.values()) if (q.o.ns === o.ns) defer(() => q.o.on.rooms && q.o.on.rooms(roomsOf())); };
  defer(() => { PZH.ps.set(id, P); P.ok = true; o.on.status && o.on.status('open'); o.on.welcome && o.on.welcome(id, roomsOf(), PZH.objs.map(q => Object.assign({}, q)));
    for (const q of others()) { o.on.add(q.id, q.me, q.x, q.z, q.d); defer(() => q.o.on.add(id, P.me, P.x, P.z, P.d)); } });
  P.move = (x, z, d, y) => { if (P.x === x && P.z === z && P.d === d && P.y === y) return; P.x = x; P.z = z; P.d = d; P.y = y; for (const q of others()) defer(() => q.o.on.move(id, x, z, d, y)); };
  P.setMe = m => { P.me = Object.assign({}, P.me, m); for (const q of others()) defer(() => q.o.on.add(id, P.me, P.x, P.z, P.d)); };
  P.emo = () => {};
  P.objs = PZH.objs;
  P.act = (k, h) => { for (const q of others()) defer(() => q.o.on.act && q.o.on.act(id, k)); const ob = Number.isInteger(h) ? PZH.objs[h] : null; if (!ob || !ob.up) return; if (Math.hypot(ob.x - P.x, ob.z - P.z) > 2) { PZH.far = (PZH.far || 0) + 1; return; } ob.hp--; if (ob.hp <= 0) { ob.up = 0; ob.hp = 3; } for (const q of PZH.ps.values()) defer(() => q.o.on.obj && q.o.on.obj(ob.i, ob.hp, ob.up, id)); };
  P.announceRoom = r => { PZH.rooms.set(id, { ns: o.ns, r: Object.assign({}, r, { by: P.me.n }) }); bcastRooms(); };
  P.removeRoom = () => { PZH.rooms.delete(id); bcastRooms(); };
  P.close = () => { PZH.ps.delete(id); PZH.rooms.delete(id); P.ok = false; for (const q of others().concat([...PZH.ps.values()])) defer(() => q.o.on.gone(id)); bcastRooms(); };
  return P;
}
function mkWin(name, url) {
  const html = fs.readFileSync(G + 'index.html', 'utf8').replace(/<script src="https:[^"]+"><\/script>/g, '').replace('<script src="game.js"></script>', '');
  const dom = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: url || 'https://x.test/alpaca/' });
  const w = dom.window; w.errs = []; w.addEventListener('error', e => w.errs.push(name + ': ' + e.message));
  w.requestAnimationFrame = () => 0; w.matchMedia = q => ({ matches: /coarse/.test(q) && !/desk/.test(url || '') });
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
  const R = {}, W = { A: mkWin('A') }, w = W.A, d = w.document, $ = id => d.getElementById(id), ox = w.__ox;
  const VW = w.innerWidth, VH = w.innerHeight;
  $('bigView').getBoundingClientRect = () => ({ left: 0, top: 0, width: VW, height: VH, right: VW, bottom: VH });
  await sleep(4500); for (let i = 0; i < 10; i++) { ox.pzTick(0.05); await sleep(15); }
  R.pzOn = ox.pzOn();
  // 1) 15마리 버튼 이름
  const keys = [...$('spk').querySelectorAll('button[data-k]')].map(b => b.dataset.k); R.tbl = {};
  for (const k of keys) { if (!ox.P.ownSp.includes(k)) ox.P.ownSp.push(k); $('spk').querySelector(`button[data-k="${k}"]`).click(); await sleep(5); ox.pzTick(0.02); R.tbl[k] = [ox.me.sp, $('pzKick').textContent, $('pzSpit').textContent].join(' / '); }
  // 2) 맵 네 끝에서 내 캐릭터 화면 위치
  const T = w.THREE, me = ox.me, scr = () => { const p = new T.Vector3(); me.mesh.root.getWorldPosition(p); ox.camera.updateMatrixWorld(); p.project(ox.camera); return [Math.round((p.x + 1) / 2 * VW), Math.round((1 - p.y) / 2 * VH)]; };
  const put = (x, y) => { me.gx = x; me.gy = y; me.jump = null; };
  R.pos = {}; for (const [x, y] of [[11, 6], [0, 0], [23, 0], [0, 13], [23, 13]]) { put(x, y); for (let i = 0; i < 60; i++) { ox.pzTick(0.05); ox.step(0.05); } R.pos[x + ',' + y] = scr(); }
  R.view = [VW, VH];
  // 3) 걸으면서 점프: 한 프레임에 움직인 거리
  put(5, 6); for (let i = 0; i < 30; i++) { ox.pzTick(0.016); ox.step(0.016); }
  w.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'ArrowRight', code: 'ArrowRight' }));
  let mx = 0, my = 0, prev = [me.rx, me.mesh.root.position.y], ys = [], scrX = [];
  for (let i = 0; i < 90; i++) { if (i === 10 || i === 50) ox.pzAct('jump'); ox.pzTick(0.016); ox.step(0.016); const dx = Math.abs(me.rx - prev[0]), dy = Math.abs(me.mesh.root.position.y - prev[1]); mx = Math.max(mx, dx); my = Math.max(my, dy); prev = [me.rx, me.mesh.root.position.y]; if (i % 6 === 0) { ys.push(+prev[1].toFixed(2)); scrX.push(scr()[0]); } }
  w.dispatchEvent(new w.KeyboardEvent('keyup', { key: 'ArrowRight', code: 'ArrowRight' }));
  R.walkJump = { maxDxPerFrame: +mx.toFixed(3), maxDyPerFrame: +my.toFixed(3), endGx: me.gx, ys, scrX };
  // 4) 카메라를 돌려도 위 = 화면 안쪽
  ox.lobbyAngV = Math.PI / 2; put(11, 6); for (let i = 0; i < 5; i++) { ox.pzTick(0.05); ox.step(0.05); }
  w.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'ArrowUp', code: 'ArrowUp' })); for (let i = 0; i < 8; i++) { ox.pzTick(0.05); ox.step(0.05); } w.dispatchEvent(new w.KeyboardEvent('keyup', { key: 'ArrowUp', code: 'ArrowUp' }));
  R.rotUp = [me.gx, me.gy]; ox.lobbyAngV = 0;
  console.log(JSON.stringify(R, null, 1)); console.log('errors', Object.values(W).flatMap(w => w.errs).filter(e => !/toDataURL/.test(e)).slice(0, 8)); process.exit(0);
})();
