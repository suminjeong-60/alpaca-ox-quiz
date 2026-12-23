// 100명 방 부하 시험: 방장 1 + 손님 N-1 이 square/room.js 로 붙어요.
// 방장은 0.08초마다 100마리 장면(약 4.5KB)을 보내고(연결이 0.15초 간격으로 줄여요),
// 손님은 14초마다 10초 동안 방향을 바꾸며 움직이고(약 0.6초마다), 나머지는 가만히(같은 입력 되풀이는 연결이 걸러요).
// 쓰는 법: SERVER=http://127.0.0.1:8787 HUMANS=100 ROOMS=1 SECS=30 node cf/test/room-load.js
global.window = global; global.location = { hostname: 'test.workers.dev', origin: process.env.SERVER || 'http://127.0.0.1:8787' };
require('../../square/room.js');
const HUMANS = +(process.env.HUMANS || 100), ROOMS = +(process.env.ROOMS || 1), SECS = +(process.env.SECS || 30), SNAP = +(process.env.SNAP || 4500);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const stats = async () => (await fetch(location.origin + '/plaza-stats')).json();
const pad = 'x'.repeat(SNAP);
(async () => {
  const lat = [], latIn = []; let snapsSent = 0, inputsSent = 0, joined = 0, opened = 0, got = 0;
  const hosts = [], guests = [];
  for (let r = 0; r < ROOMS; r++) {
    const code = 'L' + r + Math.random().toString(36).slice(2, 6);
    const H = AoxRoom.transport({ ns: 'aoxt' }); hosts.push(H);
    await new Promise(res => H.host(code, { open: res, msg: (pid, m) => { if (m.t === 'hello') joined++; if (m.t === 'in' && m.ts) latIn.push(Date.now() - m.ts); }, leave() {}, error: e => console.error('host error', e), close() {} }));
    for (let i = 1; i < HUMANS; i++) {
      const G = AoxRoom.transport({ ns: 'aoxt' }); G.ph = Math.random() * 14000; guests.push(G);
      G.join(code, { open: () => { opened++; G.send({ t: 'hello', name: 'bot' + i }); }, msg: (p, m) => { got++; if (m.t === 's' && m.ts) lat.push(Date.now() - m.ts); }, close() {}, error() {}, status() {} });
      if (i % 25 === 0) await sleep(50);
    }
  }
  for (let i = 0; i < 100 && opened < ROOMS * (HUMANS - 1); i++) await sleep(100);
  await sleep(500);
  const s0 = await stats(), t0 = Date.now(); lat.length = 0; latIn.length = 0; got = 0;
  let k = 0;
  while (Date.now() - t0 < SECS * 1000) {
    const now = Date.now();
    for (const H of hosts) { H.all({ t: 's', ts: now, e: pad }); snapsSent++; }
    if (k++ % 6 === 0) for (const G of guests) { // 0.48초마다 입력(게임은 0.5초마다 되풀이)
      const moving = ((now + G.ph) % 14000) < 10000;
      const d = moving ? [[0, 1], [1, 0], [0, -1], [-1, 0]][Math.floor((now + G.ph) / 600) % 4] : null;
      G.send({ t: 'in', d, turn: false, ts: moving ? now : undefined }); inputsSent++;
    }
    await sleep(80);
  }
  const secs = (Date.now() - t0) / 1000, s1 = await stats();
  const q = (a, p) => { a.sort((x, y) => x - y); return a.length ? a[Math.min(a.length - 1, Math.floor(a.length * p))] : null; };
  const inPerSec = (s1.inMsgs - s0.inMsgs) / secs;
  const out = { rooms: ROOMS, humansPerRoom: HUMANS, connected: opened + ROOMS, hellos: joined, seconds: Math.round(secs),
    serverInPerSec: +inPerSec.toFixed(1), inPerRoomPerSec: +(inPerSec / ROOMS).toFixed(1),
    snapToGuestMs: { p50: q(lat, 0.5), p95: q(lat, 0.95), max: lat[lat.length - 1] }, guestSnapsPerSec: +(got / secs / Math.max(1, guests.length)).toFixed(2),
    inputToHostMs: { p50: q(latIn, 0.5), p95: q(latIn, 0.95) },
    freeRoomHoursPerDay: +(2000000 / (inPerSec / ROOMS) / 3600).toFixed(1) };
  console.log(JSON.stringify(out));
  for (const x of [...hosts, ...guests]) x.close(); await sleep(300); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
