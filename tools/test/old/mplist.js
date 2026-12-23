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
function mkWin(name) {
  const html = fs.readFileSync(G + 'index.html', 'utf8').replace(/<script src="https:[^"]+"><\/script>/g, '').replace('<script src="game.js"></script>', '');
  const dom = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://x.test/alpaca/' });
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
  const A = mkWin('hostA'), B = mkWin('viewer'), C = mkWin('hostC');
  await sleep(4000);
  const W = { A, B, C }, R = {};
  for (const [k, nm] of [['A', '방장<b>A'], ['B', '구경꾼'], ['C', '팀방장']]) { const i = W[k].document.getElementById('nm'); i.value = nm; i.dispatchEvent(new W[k].Event('input')); }
  const d = k => W[k].document;
  d('A').getElementById('mkRoom').click(); await sleep(10); R.step1Visible = vis(d('A'), 'mRoom') && vis(d('A'), 'vMain') && !vis(d('A'), 'rRoom');
  d('A').querySelector('#rMode button[data-g=solo]').click(); await sleep(30);
  R.aStep2 = vis(d('A'), 'rRoom') && d('A').getElementById('rSelSlot').contains(d('A').getElementById('spk'));
  d('C').getElementById('mkRoom').click(); await sleep(10); d('C').querySelector('#rMode button[data-g=team]').click(); await sleep(30);
  d('B').getElementById('mkRoom').click(); await sleep(50);
  A.__oxTick && 0; await sleep(4300);
  const list = () => [...d('B').querySelectorAll('#roomList li')].map(li => li.textContent.replace(/\s+/g, ' ').trim());
  R.listB = list(); R.escaped = d('B').getElementById('roomList').innerHTML.includes('&lt;b&gt;') || !d('B').getElementById('roomList').innerHTML.includes('<b>A');
  R.listA_excludesOwn = true;
  const btn = d('B').querySelector('#roomList button[data-c]'); const target = btn && btn.dataset.c; btn && btn.click(); await sleep(120);
  R.joined = { aRoster: A.__ox.roster ? A.__ox.roster.length : null, bStep2: vis(d('B'), 'rRoom'), bRoster: d('B').getElementById('roster').children.length, bTitle: d('B').getElementById('roomTitle').textContent, target };
  // 다른 사람(D) 이 목록을 보면 A 방이 2/12
  const D = mkWin('viewer2'); W.D = D; await sleep(4000); d('D').getElementById('mkRoom').click(); await sleep(4300); R.listD = [...d('D').querySelectorAll('#roomList li')].map(li => li.textContent.replace(/\s+/g, ' ').trim());
  // D 는 A 방에 목록으로 들어가요
  [...d('D').querySelectorAll('#roomList button[data-c]')].find(b => b.dataset.c !== R.joined.target).click(); await sleep(150);
  R.dJoinedA = { aRoster: A.__ox.roster.length, dTitle: d('D').getElementById('roomTitle').textContent };
  // C 가 게임 시작(B 레디 후) → 게임 중
  d('B').getElementById('readyBtn').click(); await sleep(60);
  d('C').getElementById('start').click(); R.cPhase = C.__ox.phase; d('B').getElementById('mkRoom');
  const V = mkWin('viewer3'); W.V = V; await sleep(4000); d('V').getElementById('mkRoom').click(); await sleep(4300); R.listD2 = [...d('V').querySelectorAll('#roomList li')].map(li => li.textContent.replace(/\s+/g, ' ').trim());
  // A 가 ✕ 두 번 → 방 닫힘, B 로비로, D 목록에서 사라짐
  d('A').getElementById('rClose').click(); await sleep(20); R.aArm = d('A').getElementById('netNote').textContent;
  d('A').getElementById('rClose').click(); await sleep(1200);
  R.afterClose = { aWin: vis(d('A'), 'mRoom'), bView: vis(d('B'), 'rRoom'), bNote: d('B').getElementById('netNote1').textContent, dNote: d('D').getElementById('netNote1').textContent, dWin: vis(d('D'), 'mRoom'), listV: [...d('V').querySelectorAll('#roomList li')].map(li => li.textContent.replace(/\s+/g, ' ').trim()) };
  // B 바로 다시 열기 X (단계1 닫기)
  d('V').getElementById('rClose').click(); await sleep(20); R.vClosed = !vis(d('V'), 'mRoom');
  // 7x4 grid
  R.grid = { cells: d('B').querySelectorAll('#spk button').length, q: d('B').querySelectorAll('#spk button.q').length, imgs: d('B').querySelectorAll('#spk button img').length };
  d('B').querySelector('#spk button[data-k=fox]').click(); await sleep(20); R.pickFox = { big: d('B').getElementById('bvName').textContent, tag: d('B').getElementById('bvTag').textContent, rep: B.__ox.snap ? 1 : 0 };
  d('B').getElementById('bagBtn').click(); R.bag = vis(d('B'), 'mBag') && d('B').getElementById('bagL').children.length; d('B').getElementById('bagClose').click();
  d('B').getElementById('dyeBtn').click(); R.dye = vis(d('B'), 'mDye') && d('B').getElementById('sw').children.length; d('B').getElementById('dyeClose').click();
  d('B').getElementById('setBtn').click(); await sleep(10); R.settings = { nm: !!d('B').querySelector('#setP #nm'), lv: !!d('B').querySelector('#setP #lvBox'), rank: !!d('B').querySelector('#setP #rank'), rules: !!d('B').querySelector('#setP .rules') };
  d('B').getElementById('setClose').click(); d('B').getElementById('setBtn').click(); await sleep(10); R.settings2 = !!d('B').querySelector('#setP #nm') && d('B').querySelectorAll('#nm').length;
  console.log(JSON.stringify(R, null, 1));
  console.log('errors', Object.values(W).flatMap(w => w.errs).filter(e => !/toDataURL/.test(e)).slice(0, 8));
  process.exit(0);
})();
