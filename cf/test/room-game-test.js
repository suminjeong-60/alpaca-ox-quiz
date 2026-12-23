// 100명 방 한 판 끝까지: 진짜 게임(preview/game.js)을 방장으로 돌리고(jsdom), 손님 99명은 봇이 square/room.js 로 붙어요.
// 시험에서만 game.js 의 방 정원 12 → 100 으로 바꿔서 돌려요(게임 쪽에서 바꿀 부분).
// 필요: npm i jsdom three@0.128.0 (DEPS 폴더), wrangler dev 실행 중.
// 쓰는 법: SERVER=http://127.0.0.1:8787 DEPS=/path/node_modules HUMANS=100 node cf/test/room-game-test.js
const fs = require('fs'), path = require('path');
const DEPS = process.env.DEPS || path.join(__dirname, 'node_modules');
const { JSDOM } = require(path.join(DEPS, 'jsdom'));
const ROOT = path.join(__dirname, '..', '..'), SERVER = process.env.SERVER || 'http://127.0.0.1:8787', HUMANS = +(process.env.HUMANS || 100), FILL = +(process.env.FILL || 99);
global.window = global; global.location = { hostname: 'test.workers.dev', origin: SERVER }; require(path.join(ROOT, 'square', 'room.js')); const RoomNode = global.AoxRoom;
const Q = JSON.parse(fs.readFileSync(path.join(ROOT, 'questions.json'), 'utf8'));
const three = fs.readFileSync(path.join(DEPS, 'three', 'build', 'three.min.js'), 'utf8');
let game = fs.readFileSync(path.join(ROOT, 'preview', 'game.js'), 'utf8');
const n12 = (game.match(/roster\.length >= 12/g) || []).length; game = game.replace(/roster\.length >= 12/g, 'roster.length >= 100').replace('window.__ox = { ', 'window.__ox = { get roomCode() { return roomCode; }, '); // 시험용: 방 정원 100, 방 코드 보기
const roomJs = fs.readFileSync(path.join(ROOT, 'square', 'room.js'), 'utf8');
const sleep = ms => new Promise(r => setTimeout(r, ms));
function mkHost() {
  const html = fs.readFileSync(path.join(ROOT, 'preview', 'index.html'), 'utf8').replace(/<script src="[^"]+"><\/script>/g, '');
  const dom = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: SERVER.replace('127.0.0.1', 'test.workers.dev') + '/preview/' });
  const w = dom.window; w.errs = []; w.addEventListener('error', e => w.errs.push(e.message));
  w.requestAnimationFrame = () => 0; w.matchMedia = () => ({ matches: false, addEventListener() {}, addListener() {} });
  const ctx = new Proxy({}, { get: (t, k) => k === 'measureText' ? () => ({ width: 10 }) : (typeof k === 'string' ? (t[k] ?? (() => {})) : undefined), set: (t, k, v) => (t[k] = v, true) });
  w.HTMLCanvasElement.prototype.getContext = () => ctx;
  w.fetch = async u => { u = String(u); if (u.endsWith('.json')) return { ok: true, json: async () => Q }; if (/^https?:/.test(u) || u.includes('/api/') || u.startsWith('api/')) return { ok: false, status: 404, json: async () => ({}) }; const f = path.join(ROOT, u.split('?')[0].replace(/^\//, '')); const B = fs.existsSync(f) ? fs.readFileSync(f) : Buffer.alloc(0); return { ok: true, arrayBuffer: async () => B.buffer.slice(B.byteOffset, B.byteOffset + B.length), json: async () => ({}) }; };
  w.HTMLImageElement.prototype.decode = function () { return Promise.resolve(); }; w.URL.createObjectURL = () => 'blob:x'; w.URL.revokeObjectURL = () => {};
  w.WebSocket = globalThis.WebSocket; w.TextEncoder = TextEncoder; w.TextDecoder = TextDecoder; w.__oxRoomServer = SERVER;
  w.eval(three); w.eval('THREE.WebGLRenderer = class { setPixelRatio(){} setSize(){} render(){} };');
  w.eval(roomJs); w.__oxTransport = () => w.AoxRoom.transport({ ns: 'aoxt' });
  w.eval(game); return w;
}
(async () => {
  const A = mkHost(); for (let i = 0; i < 1200 && A.__ox.phase !== 'lobby'; i++) await sleep(50); if (A.__ox.phase !== 'lobby') console.log('lobby not reached', A.errs.slice(0, 3));
  console.log('host loaded', A.__ox.phase, '| 정원 12→100 바꾼 곳', n12);
  const d = A.document; const bots = d.getElementById('bots'); if (bots) { bots.value = String(FILL); bots.dispatchEvent(new A.Event('input')); }
  A.__ox.makeRoom(); for (let i = 0; i < 100 && !A.__ox.mode.includes('host'); i++) await sleep(50);
  await sleep(500); const code = A.__ox.roomCode; console.log('room', code, 'mode', A.__ox.mode);
  // 손님 봇
  const B = []; let snaps = 0, cards = 0, lastPh = '';
  for (let i = 1; i < HUMANS; i++) {
    const T = RoomNode.transport({ ns: 'aoxt', url: SERVER }); const b = { T, i, ph: '', n: 0 }; B.push(b);
    T.join(code, { open: () => T.send({ t: 'hello', name: '봇' + i, color: '#ffe4b5', sp: ['alpaca', 'cat', 'fox', 'penguin', 'rabbit'][i % 5], lv: 1 }),
      msg: (p, m) => { if (m.t === 's') { snaps++; b.ph = m.ph; } else if (m.t === 'roster' || m.t === 'room') { if (!b.ready) { b.ready = true; T.send({ t: 'ready', on: true }); } } else if (m.t === 'cards' && Array.isArray(m.hand)) { cards++; T.send({ t: 'pick', type: m.hand[0], target: 0 }); } },
      close() {}, error() {}, status() {} });
    if (i % 25 === 0) await sleep(50);
  }
  for (let i = 0; i < 200 && A.__ox.roster.length < HUMANS; i++) await sleep(100);
  await sleep(1500); for (const b of B) if (!b.ready) { b.ready = true; b.T.send({ t: 'ready', on: true }); } await sleep(1500);
  console.log('roster', A.__ox.roster.length, 'ready', A.__ox.roster.filter(p => p.ready).length, '| start', d.getElementById('start').disabled ? '잠김' : '누를 수 있음', d.getElementById('start').textContent.slice(0, 40));
  const st = async () => (await fetch(SERVER + '/plaza-stats')).json(); const s0 = await st();
  d.getElementById('start').click(); await sleep(100);
  const a = A.__ox; console.log('ents', a.ents.length, 'humans', a.ents.filter(e => e.remote).length, 'AI', a.ents.filter(e => !e.remote && e !== a.me).length);
  const t0 = Date.now(); let guard = 0, k = 0, stepMs = 0, steps = 0;
  while (a.phase !== 'result' && guard++ < 60000) {
    const ts = performance.now(); a.step(1 / 30); stepMs += performance.now() - ts; steps++;
    if (guard % 3 === 0) { await sleep(10); k++;
      if (k % 4 === 0) for (const b of B) if (b.ph === 'answer' && Math.random() < 0.5) b.T.send({ t: 'in', d: [[0, 1], [1, 0], [0, -1], [-1, 0]][Math.floor(Math.random() * 4)], turn: false });
    }
    if (a.phase !== lastPh) { lastPh = a.phase; }
  }
  const s1 = await st(); let big = 0; try { big = JSON.stringify(a.snap()).length; } catch (e) {}
  console.log('방장 한 걸음(1/30초) 계산 평균 ms', (stepMs / Math.max(1, steps)).toFixed(2), '| 장면 한 번 크기(바이트)', big, '| 서버 상태', JSON.stringify({ roomPeople: s1.roomPeople, inMsgs: s1.inMsgs - s0.inMsgs }));
  console.log('끝:', a.phase, 'round', a.round, '| 걸린 시간', Math.round((Date.now() - t0) / 1000) + '초 | 손님이 받은 장면', snaps, '| 카드 고른 봇', cards, '| 오류', A.errs.slice(0, 3));
  for (const b of B) b.T.close(); process.exit(0);
})().catch(e => { console.error('FAIL', e.stack); process.exit(1); });
