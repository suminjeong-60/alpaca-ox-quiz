// 하루 한도 신호 시험: 한도를 아주 작게(QUOTA_REQ = 300) 바꾼 서버에서 돌려요.
// 쓰는 법: (cf/worker.js 의 QUOTA_REQ 를 300 으로 바꾼 복사본을 wrangler dev 로 띄운 뒤) SERVER=http://127.0.0.1:8798 node cf/test/quota-test.js
global.window = global; global.location = { hostname: 'test.workers.dev', origin: process.env.SERVER || 'http://127.0.0.1:8787' };
require('../../square/plaza.js'); require('../../square/room.js');
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fail = 0; const check = (ok, what, more) => { console.log((ok ? 'ok   ' : 'FAIL ') + what + (ok || !more ? '' : ' ' + more)); if (!ok) fail++; };
(async () => {
  const q0 = await (await fetch(location.origin + '/quota')).json();
  check(q0.limit === 300 && !q0.full, '시험 서버 한도 300', JSON.stringify(q0));
  const got = [], st = [];
  const A = AoxPlaza.connect({ ns: 'aoxq', me: { n: '가' }, x: 1, z: 1, d: 0, on: { quota: (q, f) => got.push([q, f]), status: s => st.push(s) } });
  await sleep(800);
  for (let i = 0; i < 6000 && !got.some(g => g[1]); i++) { A.move(1 + (i % 2), 1, 0); A.emo('👍'); await sleep(i % 50 ? 0 : 5); }
  await sleep(500);
  check(got.some(g => g[0] === 80) && got.some(g => g[0] === 90) && got.some(g => g[0] === 100 && g[1]), '80·90·100% 가 되면 광장 사람에게 알림', JSON.stringify(got));
  const q1 = await (await fetch(location.origin + '/quota')).json(); check(q1.full && q1.pct >= 100, '/quota 가 다 찼다고 알려 줌');
  const st2 = []; const B = AoxPlaza.connect({ ns: 'aoxq', me: { n: '나' }, x: 2, z: 2, d: 0, on: { status: s => st2.push(s) } }); await sleep(1200);
  check(st2.includes('quota') && !st2.includes('open') || st2.indexOf('quota') >= 0, '다 찬 뒤 새로 들어오는 광장 사람은 이유(quota)를 받음', JSON.stringify(st2));
  let err = ''; const T = AoxRoom.transport({ ns: 'aoxq' }); T.host('QQQ12', { open() {}, msg() {}, leave() {}, close() {}, error: e => err = e }); await sleep(1500);
  check(err === 'quota', '다 찬 뒤 새 방을 열면 error("quota")', err);
  check(A.ok, '이미 있던 사람은 계속 연결됨');
  A.close(); B.close(); T.close();
  console.log(fail ? `\n${fail}개 실패` : '\n모두 통과'); setTimeout(() => process.exit(fail ? 1 : 0), 300);
})();
