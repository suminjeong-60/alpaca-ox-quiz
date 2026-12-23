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
  P.chat = t => { t = String(t).replace(/씨발/g, '♡♡'); defer(() => o.on.chatMine && o.on.chatMine(t)); for (const q of others()) defer(() => q.o.on.chat && q.o.on.chat(id, t, P.me.n)); };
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
  const R = {}, W = { A: mkWin('A'), B: mkWin('B') }, d = W.A.document, $ = id => d.getElementById(id), ox = W.A.__ox, ob = W.B.__ox;
  for (const x of [W.A, W.B]) x.document.getElementById('bigView').getBoundingClientRect = () => ({ left: 0, top: 0, width: 400, height: 700, right: 400, bottom: 700 });
  const tick = async n => { for (let i = 0; i < n; i++) { ox.pzTick(0.05); ob.pzTick(0.05); ox.step(0.02); ob.step(0.02); await sleep(15); } };
  await sleep(4500); await tick(10);
  R.objsA = ox.pzObjs.length; R.objsB = ob.pzObjs.length; R.inScene = ox.pzObjs.every(o => o.g && o.g.parent);
  const me = ox.me, put = (x, y, fx, fy) => { me.gx = x; me.gy = y; me.fx = fx; me.fy = fy; me.rx = x - 11.5; me.rz = y - 6.5; me.jump = null; };
  // 상자 옆(4,2)에서 왼쪽을 보고 걷기: 상자 칸으로 못 들어가요
  put(4, 2, -1, 0); await tick(3); R.boxBlocks = (() => { const o = ox.pzObjs[0]; return o.x === 3 && o.z === 2; })();
  // 공격 3번(간격 0.4초) → 상자 열림
  for (let k = 0; k < 3; k++) { ox.pzAct('kick'); await tick(2); }
  await tick(4); R.boxA = [ox.pzObjs[0].hp, ox.pzObjs[0].up]; R.boxB = [ob.pzObjs[0].hp, ob.pzObjs[0].up];
  // 얼음 (7,4) 앞에서 점프 → 올라타고 높이 0.5가 B에게
  put(8, 4, -1, 0); await tick(3); ox.pzAct('jump'); await tick(4); R.onIce = [me.gx, me.gy, me.pzY];
  const eB = ob.ents.find(e => e.pz && e.pz === ox.PZ.id); R.bSeesY = eB ? eB.pzY : 'none'; R.bSawJump = eB ? (eB.jc || 0) : 'none';
  // 얼음에서 내려가기
  me.jump = null; put(7, 4, 0, 1); await tick(2);
  // 멀리서 때리면 안 맞아요
  put(12, 7, 1, 0); await tick(3); const far0 = ox.pzObjs.map(o => o.hp).join(); ox.pzAct('spit'); await tick(3); R.farNoHit = ox.pzObjs.map(o => o.hp).join() === far0;
  // 얼음 (11,2)를 3번 → 부서지고, 부서진 얼음 칸은 그냥 걸어 들어가요
  put(11, 3, 0, -1); await tick(3); for (let k = 0; k < 3; k++) { ox.pzAct('kick'); await tick(2); } await tick(4);
  const ice = ox.pzObjs.find(o => o.x === 11 && o.z === 2); R.iceBroken = [ice.up, !!(ice.bits && ice.bits.length)];
  const sendA = t => { d.getElementById('chatIn').value = t; d.getElementById('chatF').dispatchEvent(new W.A.Event('submit', { cancelable: true })); };
  sendA('씨발 안녕하세요 친구들'); await tick(3); const eA = ob.ents.find(e => e.pz === ox.PZ.id);
  R.chatMe = [me.chatS, +me.chatT.toFixed(1), me.mesh.tag && me.mesh.tag.visible]; R.chatB = eA && [eA.chatS, eA.mesh.cb && eA.mesh.cb.visible];
  sendA('하이'); await tick(1); R.chatMe2 = me.chatS; for (let i = 0; i < 120; i++) { ox.step(0.05); } R.chatGone = [me.chatT <= 0, me.mesh.cb ? me.mesh.cb.visible : 'none'];
  R.myTag = [me.mesh.tag && me.mesh.tag.visible, me.name];
  console.log(JSON.stringify(R)); console.log('errors', Object.values(W).flatMap(w => w.errs).filter(e => !/toDataURL/.test(e)).slice(0, 8)); process.exit(0);
})();
