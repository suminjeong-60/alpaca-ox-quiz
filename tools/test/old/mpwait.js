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
function mkWin(name) {
  const html = fs.readFileSync(G + 'index.html', 'utf8').replace(/<script src="https:[^"]+"><\/script>/g, '').replace('<script src="game.js"></script>', '');
  const dom = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://x.test/alpaca/' });
  const w = dom.window; w.errs = []; w.addEventListener('error', e => w.errs.push(name + ': ' + e.message));
  w.requestAnimationFrame = () => 0; w.matchMedia = () => ({ matches: false });
  const ctx = new Proxy({}, { get: (t, k) => k === 'measureText' ? () => ({ width: 10 }) : (typeof k === 'string' ? (t[k] ?? (() => {})) : undefined), set: (t, k, v) => (t[k] = v, true) });
  w.HTMLCanvasElement.prototype.getContext = () => ctx;
  w.fetch = async (u) => { u = String(u).split('?')[0]; if (u.endsWith('questions.json')) return { ok: true, json: async () => Q }; const f = G + u.split('/').pop(); if (!fs.existsSync(f)) return { ok: false, status: 404 }; const b = fs.readFileSync(f); return { ok: true, headers: { get: () => b.length }, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length), json: async () => JSON.parse(b) }; };
  w.TextDecoder = TextDecoder; w.TextEncoder = TextEncoder; w.Image.prototype.decode = async function () {}; w.URL.createObjectURL = () => 'blob:x'; w.URL.revokeObjectURL = () => {};
  w.__oxTransport = memTransport;
  w.eval(three); w.eval(`THREE.WebGLRenderer = class { constructor(){ this.domElement = document.createElement('canvas'); this.shadowMap = {}; this.capabilities = {}; } setPixelRatio(){} setSize(){} render(){} setClearColor(){} getPixelRatio(){return 1} };`); try { w.eval(game); } catch (e) { w.errs.push('eval ' + e.message); }
  return w;
}

const sleep = ms => new Promise(r => setTimeout(r, ms));
const vis = (d, id) => !d.getElementById(id).classList.contains('hide');
(async () => {
  const A = mkWin('host'), B = mkWin('b'), C = mkWin('c');
  await sleep(4000);
  const a = A.__ox, b = B.__ox, c = C.__ox, dA = A.document, dB = B.document, dC = C.document;
  for (const [W, nm] of [[A, '방장'], [B, '친구1'], [C, '친구2']]) { const i = W.document.getElementById('nm'); i.value = nm; i.dispatchEvent(new W.Event('input')); }
  dA.getElementById('bots').value = '10'; dA.getElementById('bots').dispatchEvent(new A.Event('input'));
  dA.getElementById('mkRoom').click(); await sleep(10); dA.querySelector('#rMode button[data-g=solo]').click(); await sleep(30);
  const code = dA.getElementById('roomTitle').textContent.replace('방 코드 ', '');
  for (const d of [dB, dC]) { d.getElementById('code').value = code; d.getElementById('joinRoom').click(); } await sleep(80);
  dB.getElementById('readyBtn').click(); dC.getElementById('readyBtn').click(); await sleep(40);
  const R = {};
  const runUntil = async (f, n = 30000) => { let g = 0; while (!f() && g++ < n) { a.step(1 / 30); b.step(1 / 30); c.step(1 / 30); await sleep(0); if (a.phase === 'pick') await sleep(5); } return g; };
  async function game(label) {
    dA.getElementById('start').click(); await sleep(40);
    R[label] = { started: [a.phase, b.phase, c.phase] };
    await runUntil(() => a.phase === 'answer'); await runUntil(() => false, 10);
    const eb = a.ents.find(e => e.remote && e.name === '친구1'), ec = a.ents.find(e => e.remote && e.name === '친구2');
    a.eliminate(eb, 'test'); await runUntil(() => false, 20); await sleep(30);
    R[label].bDead = { me: b.me.alive, toWait: vis(dB, 'toWait'), force: vis(dA, 'forceEnd') };
    return { eb, ec };
  }
  // 1) 친구1 탈락 → 대기실, 방장 탈락 → 대기실, 친구2는 계속, 끝나면 모두 대기실에서 이어서
  const { ec } = await game('g1');
  dB.getElementById('toWait').click(); await sleep(30);
  R.g1.bWait = { modal: vis(dB, 'mWait'), hostSees: (a.roster.find(p => p.name === '친구1') || {}).wait, text: dB.getElementById('waitBox').textContent.slice(0, 160) };
  a.eliminate(a.me, 'test'); await runUntil(() => false, 20); await sleep(20);
  R.g1.hostBtn = vis(dA, 'toWait'); dA.getElementById('toWait').click(); await sleep(20);
  R.g1.hostWait = { modal: vis(dA, 'mWait'), phase: a.phase, cAlive: ec.alive };
  await runUntil(() => a.phase === 'result' || a.phase === 'lobby', 60000); await sleep(60);
  R.g1.end = { host: a.phase, b: b.phase, bReady: (a.roster.find(p => p.name === '친구1') || {}).ready, c: c.phase, cRes: vis(dC, 'mRes'), hostModal: vis(dA, 'mWait'), bModal: vis(dB, 'mWait') };
  dC.getElementById('toLobby').click(); await sleep(30); if (!(a.roster.find(p => p.name === '친구2') || {}).ready) dC.getElementById('readyBtn').click(); await sleep(40);
  R.g1.next = { startOk: !dA.getElementById('start').disabled, txt: dA.getElementById('start').textContent };
  // 2) 강제 퇴장
  await game('g2');
  dA.getElementById('forceEnd').click(); await sleep(10); const armed = dA.getElementById('forceEnd').textContent; dA.getElementById('forceEnd').click(); await sleep(80);
  R.g2.force = { armed, host: a.phase, b: b.phase, c: c.phase, cRes: vis(dC, 'mRes'), bReady: (a.roster.find(p => p.name === '친구1') || {}).ready, cReady: (a.roster.find(p => p.name === '친구2') || {}).ready, startOk: !dA.getElementById('start').disabled };
  // 3) 다음 게임 바로 되나, 그리고 친구1이 대기실에 있을 때 방장이 앱을 닫으면
  await game('g3'); dB.getElementById('toWait').click(); await sleep(20);
  a.leaveRoom('test'); await sleep(60);
  R.g3.hostLeft = { b: b.phase, bModal: vis(dB, 'mWait'), note: dB.getElementById('netNote') ? dB.getElementById('netNote').textContent : '' };
  console.log(JSON.stringify(R, null, 1));
  console.log('errors', [A, B, C].flatMap(w => w.errs).filter(e => !/toDataURL/.test(e)).slice(0, 8));
  process.exit(0);
})();
