const { JSDOM } = require('jsdom');
const WS = require('ws');
const fs = require('fs');
const G = process.env.G || '/tmp/sbdir/', SRV = 'http://127.0.0.1:8787';
const Q = JSON.parse(fs.readFileSync(G + 'questions.json', 'utf8'));
const three = fs.readFileSync(require.resolve('three/build/three.min.js'), 'utf8');
const game = fs.readFileSync(G + 'game.js', 'utf8'), plaza = fs.readFileSync('../../../square/plaza.js', 'utf8');
const LOG = [];
function mkWin(name) {
  const html = fs.readFileSync(G + 'index.html', 'utf8').replace(/<script src="[^"]+"><\/script>/g, '');
  const dom = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: SRV + '/preview/' });
  const w = dom.window; w.errs = []; w.addEventListener('error', e => w.errs.push(name + ': ' + e.message));
  w.requestAnimationFrame = () => 0; w.matchMedia = () => ({ matches: false });
  const ctx = new Proxy({}, { get: (t, k) => k === 'measureText' ? () => ({ width: 10 }) : (typeof k === 'string' ? (t[k] ?? (() => {})) : undefined), set: (t, k, v) => (t[k] = v, true) });
  w.HTMLCanvasElement.prototype.getContext = () => ctx;
  w.fetch = async (u) => { u = String(u).split('?')[0]; if (u.endsWith('questions.json')) return { ok: true, json: async () => Q }; const f = G + u.split('/').pop(); if (!fs.existsSync(f)) return { ok: false, status: 404 }; const b = fs.readFileSync(f); return { ok: true, status: 200, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length), text: async () => b.toString(), json: async () => JSON.parse(b) }; };
  w.TextDecoder = TextDecoder; w.TextEncoder = TextEncoder; w.Image.prototype.decode = async function () {}; w.URL.createObjectURL = () => 'blob:x'; w.URL.revokeObjectURL = () => {};
  w.WebSocket = class extends WS { constructor(u, p) { super(u, p, { headers: { Origin: SRV } }); const s0 = this.send.bind(this); this.send = m => { LOG.push(String(m)); return s0(m); }; this.on('message', m => LOG.push(String(m))); } };
  w.__oxPlazaUrl = SRV; w.__oxRelays = [{ cf: SRV }];
  w.eval(three); w.eval(`THREE.WebGLRenderer = class { constructor(){ this.domElement = document.createElement('canvas'); this.shadowMap = {}; this.capabilities = {}; } setPixelRatio(){} setSize(){} render(){} setClearColor(){} getPixelRatio(){return 1} };`);
  w.eval(plaza); try { w.eval(game); } catch (e) { w.errs.push('eval ' + e.message); }
  return w;
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const W = { A: mkWin('A'), B: mkWin('B'), C: mkWin('C') }, R = {}, d = k => W[k].document, ox = k => W[k].__ox;
  await sleep(5000);
  for (const [k, nm] of [['A', '서버A'], ['B', '서버B'], ['C', '서버C']]) { const i = d(k).getElementById('nm'); if (i) { i.value = nm; i.dispatchEvent(new W[k].Event('input')); } }
  const tick = n => { for (let i = 0; i < n; i++) for (const k in W) ox(k).pzTick(0.05); };
  for (let i = 0; i < 40; i++) { tick(1); await sleep(50); }
  R.on = Object.keys(W).map(k => ox(k).pzOn());
  R.aSees = ox('A').ents.filter(e => e.pz).map(e => e.name).sort();
  const key = (k, t, kk) => W[k].dispatchEvent(new W[k].KeyboardEvent(t, { key: kk }));
  const b0 = [ox('B').me.gx, ox('B').me.gy]; key('B', 'keydown', 'ArrowUp'); for (let i = 0; i < 20; i++) { tick(1); await sleep(50); } key('B', 'keyup', 'ArrowUp');
  for (let i = 0; i < 10; i++) { tick(1); await sleep(50); }
  const bA = ox('A').ents.find(e => e.name === '서버B'); R.bMove = { b: [b0, [ox('B').me.gx, ox('B').me.gy]], aSeesB: bA && [bA.gx, bA.gy] };
  // A: 비공개 방
  d('A').getElementById('mkRoom').click(); await sleep(10); d('A').getElementById('rName').value = '서버 비밀방'; d('A').getElementById('rPriv').click(); d('A').getElementById('rPw').value = 'kiwi77'; d('A').querySelector('#rMode button[data-g=solo]').click();
  for (let i = 0; i < 80; i++) { tick(1); await sleep(50); if (ox('A').PZ && d('A').getElementById('roomTitle').textContent.includes('코드')) break; }
  for (let i = 0; i < 20; i++) { tick(1); await sleep(50); }
  R.aTitle = d('A').getElementById('roomTitle').textContent;
  d('B').getElementById('findRoom').click(); for (let i = 0; i < 30; i++) { tick(1); await sleep(50); }
  R.listB = [...d('B').querySelectorAll('#roomList li')].map(li => li.textContent.replace(/\s+/g, ' ').trim());
  const pb = d('B').querySelector('#roomList button[data-p]'); if (pb) { pb.click(); await sleep(30); d('B').getElementById('pwIn').value = 'nope1'; d('B').getElementById('pwOk').click(); }
  for (let i = 0; i < 160; i++) { await sleep(50); if (!d('B').getElementById('mPw').classList.contains('hide') && d('B').getElementById('pwErr').textContent) break; }
  R.wrong = { pwOpen: !d('B').getElementById('mPw').classList.contains('hide'), err: d('B').getElementById('pwErr').textContent, aRoster: ox('A').roster && ox('A').roster.length, note: d('B').getElementById('netNote1').textContent };
  d('B').getElementById('pwIn').value = 'kiwi77'; d('B').getElementById('pwOk').click();
  for (let i = 0; i < 160; i++) { await sleep(50); if (ox('A').roster && ox('A').roster.length >= 2) break; }
  await sleep(400); R.right = { aRoster: ox('A').roster && ox('A').roster.length, bTitle: d('B').getElementById('roomTitle').textContent };
  R.plainLeak = LOG.filter(x => x.includes('kiwi77') || x.includes('nope1')).length; R.msgs = LOG.length;
  // A 방 닫기 → C 목록에서 빠짐
  d('C').getElementById('findRoom').click(); for (let i = 0; i < 20; i++) { tick(1); await sleep(50); } R.listC1 = [...d('C').querySelectorAll('#roomList li')].length;
  d('A').getElementById('rClose').click(); await sleep(20); d('A').getElementById('rClose').click(); for (let i = 0; i < 40; i++) { tick(1); await sleep(50); }
  R.listC2 = [...d('C').querySelectorAll('#roomList li')].map(li => li.textContent.replace(/\s+/g, ' ').trim());
  const st = await (await fetch(SRV + '/plaza-stats')).json(); R.stats = { players: st.players, rooms: st.rooms, relay: st.relaySockets };
  console.log(JSON.stringify(R, null, 0)); console.log('errors', Object.values(W).flatMap(w => w.errs).filter(e => !/toDataURL/.test(e)).slice(0, 8));
  process.exit(0);
})();
