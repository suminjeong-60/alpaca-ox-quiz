// 방장이 나가도 이어지는지: 방장 1 + 손님 3. 방장이 끊기면 15초 기다린 뒤 첫 손님이 새 방장이 되고, 남은 손님 글이 새 방장에게 가요.
// 쓰는 법: SERVER=http://127.0.0.1:8787 node cf/test/room-host-test.js
global.window = global; global.location = { hostname: 'test.workers.dev', origin: process.env.SERVER || 'http://127.0.0.1:8787' };
require('../../square/room.js');
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fail = 0; const check = (ok, what) => { console.log((ok ? 'ok   ' : 'FAIL ') + what); if (!ok) fail++; };
(async () => {
  const code = 'H' + Math.random().toString(36).slice(2, 7);
  const H = AoxRoom.transport({ ns: 'aoxt' }); await new Promise(res => H.host(code, { open: res, msg() {}, leave() {}, error() {}, close() {} }));
  const G = []; const got = [[], [], []], warn = [0, 0, 0], closed = [0, 0, 0]; let promoted = -1, newHostGot = [];
  for (let i = 0; i < 3; i++) { const T = AoxRoom.transport({ ns: 'aoxt' }); G.push(T);
    T.join(code, { open() {}, msg: (p, m) => got[i].push(m), close: () => closed[i]++, error() {}, status: s => { if (s === -3) warn[i]++; },
      promote: members => { promoted = i; T.becomeHost(); } }); // 게임은 여기서 방장 상태를 이어받아요
    await sleep(150); }
  await sleep(500); H.all({ t: 's', n: 1 }); await sleep(300);
  check(got.every(g => g.some(m => m.n === 1)), '방장 글이 손님 셋에게 감');
  H.close(); await sleep(800);
  check(warn.every(w => w > 0), '방장이 끊기면 손님에게 바로 알림(잠깐 기다리기)');
  for (let k = 0; k < 200 && promoted < 0; k++) await sleep(100);
  check(promoted >= 0, `15초 뒤 손님 ${promoted + 1}이(가) 새 방장으로 뽑힘`);
  await sleep(1500);
  check(closed.filter((c, i) => i !== promoted).every(c => c === 0), '남은 손님은 방에서 안 끊김');
  const rest = [0, 1, 2].filter(i => i !== promoted);
  G[rest[0]].send({ t: 'hi' }); await sleep(500);
  check(got[promoted].some(m => m && m.t === 'hi'), '남은 손님 글이 새 방장에게 감');
  G[promoted].all({ t: 's', n: 2 }); await sleep(500);
  check(rest.every(i => got[i].some(m => m.n === 2)), '새 방장 글이 남은 손님에게 감');
  console.log(fail ? `\n${fail}개 실패` : '\n모두 통과'); for (const T of G) T.close(); setTimeout(() => process.exit(fail ? 1 : 0), 300);
})();
