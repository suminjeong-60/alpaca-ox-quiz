// 광장 친구 요청 알림: A가 B의 닉네임으로 알리면 B만 받고, 가입 닉네임이 없는 사람은 못 보내요
// 쓰는 법: SERVER=http://127.0.0.1:8787 node cf/test/plaza-frq-test.js
global.window = global; global.location = { origin: process.env.SERVER || 'http://127.0.0.1:8787' };
require('../../square/plaza.js');
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fail = 0; const check = (ok, what, more) => { console.log((ok ? 'ok   ' : 'FAIL ') + what + (ok || !more ? '' : ' ' + more)); if (!ok) fail++; };
const mk = (n, ak, x) => { const L = { fq: [] }; const P = AoxPlaza.connect({ ns: 'aox1p', me: { n, sp: 'alpaca', c: '#ffffff', lv: 1, u: n + Date.now(), ak }, x, z: 1, d: 0, on: { frq: f => L.fq.push(f), add: (id, info) => (L.info = L.info || {})[id] = info } }); return { P, L }; };
(async () => {
  const R = Date.now().toString(36).slice(-4), A = mk('가', '가' + R, 2), B = mk('나', '나' + R, 4), C = mk('다', '다' + R, 6), G = mk('손님', '', 8); await sleep(900);
  check(Object.values(B.L.info || {}).some(i => i.ak === '가' + R), '광장 정보에 가입 닉네임이 보임');
  A.P.frq('나' + R); await sleep(700);
  check(B.L.fq.includes('가' + R) && !C.L.fq.length, '받는 사람(B)에게만 누가 보냈는지 알림');
  A.P.frq('나' + R); await sleep(300); check(B.L.fq.length === 1, '너무 빨리 다시 보내면 무시(1.5초)');
  G.P.frq('나' + R); await sleep(700); check(B.L.fq.length === 1, '가입 안 한 사람은 알림을 못 보냄');
  for (const o of [A, B, C, G]) o.P.close();
  console.log(fail ? `FAIL ${fail}` : 'all ok'); process.exit(fail ? 1 : 0);
})();
