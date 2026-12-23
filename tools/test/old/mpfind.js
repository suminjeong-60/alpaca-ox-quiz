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

  return w;
}
const DUMP = (w, name) => { const d = w.document; let h = '<!DOCTYPE html>' + d.documentElement.outerHTML; h = h.replace(/<script[\s\S]*?<\/script>/g, '').replace('<head>', '<head><base href="../../">'); fs.mkdirSync((__dirname + '/../out'), { recursive: true }); fs.writeFileSync(__dirname + '/../out/' + name + '.html', h); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const vis = (d, id) => !d.getElementById(id).classList.contains('hide');
(async () => {
  const W = { A: mkWin('A'), B: mkWin('B'), C: mkWin('C'), D: mkWin('D'), E: mkWin('E') }, R = {}, d = k => W[k].document;
  await sleep(4000);
  for (const [k, nm] of [['A', '방장A'], ['B', '손님B'], ['C', '방장C'], ['D', '손님D'], ['E', '손님E']]) { const i = d(k).getElementById('nm'); if (i) { i.value = nm; i.dispatchEvent(new W[k].Event('input')); } }
  // 손님 쪽 메시지도 기록(손님 → 방장)
  for (const k of ['B', 'D', 'E']) { const T0 = W[k].__oxTransport; W[k].__oxTransport = () => { const T = T0(); const s0 = T.send; T.send = m => { LOG.push(JSON.stringify(m)); return s0(m); }; const j0 = T.join; T.join = (code, cb) => { j0(code, cb); const s1 = T.send; T.send = m => { LOG.push(JSON.stringify(m)); return s1(m); }; }; return T; }; }
  await sleep(100); DUMP(W.E, 'room-lobby');
  // A: 공개 방
  d('A').getElementById('mkRoom').click(); await sleep(10);
  R.makeUI = { make: vis(d('A'), 'vMake'), find: vis(d('A'), 'vFind'), pwRow: vis(d('A'), 'rPwRow'), ph: d('A').getElementById('rName').placeholder };
  d('A').getElementById('rName').value = '고양이 <b>놀이터</b>'; d('A').querySelector('#rMode button[data-g=solo]').click(); await sleep(40);
  R.aTitle = d('A').getElementById('roomTitle').textContent;
  // C: 비공개 방(암호 짧으면 거절)
  d('C').getElementById('mkRoom').click(); await sleep(10); d('C').getElementById('rName').value = '비밀방'; d('C').getElementById('rPriv').click(); R.cPwRow = vis(d('C'), 'rPwRow');
  d('C').getElementById('rPw').value = '12'; d('C').querySelector('#rMode button[data-g=team]').click(); await sleep(20); R.shortPw = { inRoom: vis(d('C'), 'rRoom'), note: d('C').getElementById('netNote1').textContent };
  d('C').getElementById('rPw').value = 'kiwi77'; d('C').getElementById('netNote1').textContent = ''; await sleep(80); DUMP(W.C, 'room-make'); d('C').querySelector('#rMode button[data-g=team]').click(); await sleep(40); R.cTitle = d('C').getElementById('roomTitle').textContent;
  // B: 방 찾기
  d('B').getElementById('findRoom').click(); await sleep(4400);
  await sleep(80); DUMP(W.B, 'room-find');
  R.findUI = { make: vis(d('B'), 'vMake'), find: vis(d('B'), 'vFind') };
  const list = k => [...d(k).querySelectorAll('#roomList li')].map(li => li.textContent.replace(/\s+/g, ' ').trim());
  R.listB = list('B'); R.escaped = !d('B').getElementById('roomList').innerHTML.includes('<b>놀이터');
  const pubBtn = [...d('B').querySelectorAll('#roomList button[data-c]')].find(b => !b.dataset.p); pubBtn.click(); await sleep(150);
  R.bJoin = { aRoster: W.A.__ox.roster ? W.A.__ox.roster.length : null, bInRoom: vis(d('B'), 'rRoom'), bTitle: d('B').getElementById('roomTitle').textContent };
  // D: 비공개 방 — 틀린 암호, 맞는 암호
  d('D').getElementById('findRoom').click(); await sleep(4400);
  const priv = d('D').querySelector('#roomList button[data-p]'); R.privBtn = priv && priv.textContent; priv.click(); await sleep(20);
  await sleep(80); DUMP(W.D, 'room-pw');
  R.pwWin = { open: vis(d('D'), 'mPw'), room: d('D').getElementById('pwRoom').textContent };
  d('D').getElementById('pwIn').value = 'wrong1'; d('D').getElementById('pwOk').click(); await sleep(200);
  R.wrong = { cRoster: W.C.__ox.roster.length, pwOpen: vis(d('D'), 'mPw'), err: d('D').getElementById('pwErr').textContent };
  d('D').getElementById('pwIn').value = 'kiwi77'; d('D').getElementById('pwOk').click(); await sleep(200);
  await sleep(80); DUMP(W.D, 'room-joined');
  R.right = { cRoster: W.C.__ox.roster.length, pwOpen: vis(d('D'), 'mPw'), dTitle: d('D').getElementById('roomTitle').textContent, dRoster: d('D').getElementById('roster').children.length };
  // E: 코드로 비공개 방에 바로 → 암호를 물어요, 5번 틀리면 거절
  const cCode = W.C.__ox.snap ? (d('C').getElementById('roomTitle').textContent.match(/코드 (\w+)/) || [])[1] : '';
  d('E').getElementById('findRoom').click(); await sleep(10); d('E').getElementById('code').value = cCode; d('E').getElementById('joinRoom').click(); await sleep(200);
  R.eAsk = { pwOpen: vis(d('E'), 'mPw'), cRoster: W.C.__ox.roster.length };
  for (let i = 0; i < 5; i++) { d('E').getElementById('pwIn').value = 'bad' + i; d('E').getElementById('pwOk').click(); await sleep(150); }
  R.eLocked = { cRoster: W.C.__ox.roster.length, eInRoom: vis(d('E'), 'rRoom'), note: d('E').getElementById('netNote1').textContent };
  // 평문 암호가 어디에도 실리지 않았는지
  R.plainLeak = LOG.filter(x => x.includes('kiwi77') || x.includes('wrong1')).length; R.logN = LOG.length;
  // A 가 방을 닫으면 목록에서 빠져요
  d('A').getElementById('rClose').click(); await sleep(20); d('A').getElementById('rClose').click(); await sleep(14500);
  R.listAfterClose = list('E');
  // 시험 주소와 웹판은 다른 채널
  R.tagRule = [/\/preview\//.test('/alpaca-ox-quiz/preview/'), /\/preview\//.test('/alpaca-ox-quiz/')];
  console.log(JSON.stringify(R, null, 1));
  console.log('errors', Object.values(W).flatMap(w => w.errs).filter(e => !/toDataURL/.test(e)).slice(0, 8));
  process.exit(0);
})();
