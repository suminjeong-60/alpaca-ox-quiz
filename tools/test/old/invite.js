const { JSDOM } = require('jsdom');
const fs = require('fs');
const G = process.env.G || (require('path').resolve(__dirname, '../../..') + '/');
const Q = JSON.parse(fs.readFileSync(G + 'questions.json', 'utf8'));
const three = fs.readFileSync(require.resolve('three/build/three.min.js'), 'utf8');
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
const bus = new Set();
function memBoard() { const B = { onmsg: null }; bus.add(B); B.pub = s => { for (const o of bus) defer(() => o.onmsg && o.onmsg(s)); }; B.close = () => bus.delete(B); return B; }
function mkWin(name, url) {
  const html = fs.readFileSync(G + 'index.html', 'utf8').replace(/<script src="https:[^"]+"><\/script>/g, '').replace('<script src="game.js"></script>', '');
  const dom = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: url || 'https://x.test/alpaca/' });
  const w = dom.window; w.errs = []; w.addEventListener('error', e => w.errs.push(name + ': ' + e.message));
  w.requestAnimationFrame = () => 0; w.matchMedia = () => ({ matches: false });
  const ctx = new Proxy({}, { get: (t, k) => k === 'measureText' ? () => ({ width: 10 }) : (typeof k === 'string' ? (t[k] ?? (() => {})) : undefined), set: (t, k, v) => (t[k] = v, true) });
  w.HTMLCanvasElement.prototype.getContext = () => ctx;
  w.fetch = async (u) => { u = String(u).split('?')[0]; if (u.endsWith('questions.json')) return { ok: true, json: async () => Q }; const f = G + u.split('/').pop(); if (!fs.existsSync(f)) return { ok: false, status: 404 }; const b = fs.readFileSync(f); return { ok: true, headers: { get: () => b.length }, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length), json: async () => JSON.parse(b) }; };
  w.TextDecoder = TextDecoder; w.TextEncoder = TextEncoder; w.Image.prototype.decode = async function () {}; w.URL.createObjectURL = () => 'blob:x'; w.URL.revokeObjectURL = () => {};
  w.__oxTransport = memTransport; w.__oxBoard = memBoard;
  w.eval(three); w.eval(`THREE.WebGLRenderer = class { constructor(){ this.domElement = document.createElement('canvas'); this.shadowMap = {}; this.capabilities = {}; } setPixelRatio(){} setSize(){} render(){} setClearColor(){} getPixelRatio(){return 1} };`); try { w.eval(game); } catch (e) { w.errs.push('eval ' + e.message); }
  return w;
}



const sleep = ms => new Promise(r => setTimeout(r, ms));
const vis = (d, id) => !d.getElementById(id).classList.contains('hide');
(async () => {
  const A = mkWin('host'); await sleep(4000);
  A.document.getElementById('mkRoom').click(); await sleep(10); A.document.querySelector('#rMode button[data-g=team]').click(); await sleep(50);
  const inv = A.document.getElementById('invite').value, code = A.document.getElementById('roomTitle').textContent.replace('방 코드 ', '');
  const B = mkWin('guest', 'https://x.test/alpaca/?room=' + code); await sleep(5500);
  const d = B.document;
  console.log(JSON.stringify({ inv, roomWin: vis(d, 'mRoom'), step2: vis(d, 'rRoom'), roster: d.getElementById('roster').children.length, aRoster: A.__ox.roster.length, title: d.getElementById('roomTitle').textContent, ready: vis(d, 'readyBtn') }));
  console.log('errors', [A, B].flatMap(w => w.errs).filter(e => !/toDataURL/.test(e)).slice(0, 5)); process.exit(0);
})();
