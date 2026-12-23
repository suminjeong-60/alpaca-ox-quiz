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
function mkWin(name, url = 'https://x.test/alpaca/', slow = 0) {
  const html = fs.readFileSync(G + 'index.html', 'utf8').replace(/<script src="https:[^"]+"><\/script>/g, '').replace('<script src="game.js"></script>', '');
  const dom = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url });
  const w = dom.window; w.errs = []; w.addEventListener('error', e => w.errs.push(name + ': ' + e.message));
  w.requestAnimationFrame = () => 0; w.matchMedia = () => ({ matches: false });
  const ctx = new Proxy({}, { get: (t, k) => k === 'measureText' ? () => ({ width: 10 }) : (typeof k === 'string' ? (t[k] ?? (() => {})) : undefined), set: (t, k, v) => (t[k] = v, true) });
  w.HTMLCanvasElement.prototype.getContext = () => ctx;
  w.fetch = async u => { if (String(u).endsWith('.json')) return { json: async () => Q }; if (slow) await new Promise(r => setTimeout(r, slow)); const B = require('fs').readFileSync('/home/user/site2/' + u); return { ok: true, arrayBuffer: async () => B.buffer.slice(B.byteOffset, B.byteOffset + B.length) }; };
  w.HTMLImageElement.prototype.decode = function () { return Promise.resolve(); }; w.URL.createObjectURL = () => 'blob:x'; w.URL.revokeObjectURL = () => {};
  w.__oxTransport = memTransport;
  w.eval(three); w.eval('THREE.WebGLRenderer = class { setPixelRatio(){} setSize(){} render(){} };'); w.eval(game);
  return w;
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const A = mkWin('host');
  for (let i = 0; i < 300 && A.__ox.phase !== 'lobby'; i++) await sleep(50);
  const a = A.__ox, dA = A.document;
  dA.getElementById('mkRoom').click(); await sleep(30);
  const inv = dA.getElementById('invite').value; console.log('invite', inv);
  const B = mkWin('guest', inv, 1500), b = B.__ox, dB = B.document; // 친구: 캐릭터 불러오는 데 1.5초 걸려요
  await sleep(400);
  console.log('while guest loading: guest phase', b.phase, '| host roster', dA.getElementById('roster').textContent, '| guest lnet', dB.getElementById('lnet').textContent);
  for (let i = 0; i < 300 && b.phase !== 'lobby'; i++) await sleep(50);
  await sleep(500);
  console.log('after load: guest view room?', !dB.getElementById('vRoom').classList.contains('hide'), '| guest roster', dB.getElementById('roster').textContent, '| ready btn', !dB.getElementById('readyBtn').classList.contains('hide'));
  dB.getElementById('readyBtn').click(); await sleep(50); dA.getElementById('start').click(); await sleep(200);
  console.log('started: host', a.phase, 'guest', b.phase, 'errors', A.errs, B.errs); process.exit(0);
})();
