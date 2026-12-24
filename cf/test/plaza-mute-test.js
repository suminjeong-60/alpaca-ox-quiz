// 광장 도배 정지: 같은 글(띄어쓰기·문장부호만 다른 것 포함)을 연속 5번 보내면 3분 정지, 다시 들어와도(같은 u) 정지 유지
// 쓰는 법: SERVER=http://127.0.0.1:8787 node cf/test/plaza-mute-test.js
global.window = global; global.location = { origin: process.env.SERVER || 'http://127.0.0.1:8787' };
require('../../square/plaza.js');
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fail = 0; const check = (ok, what, more) => { console.log((ok ? 'ok   ' : 'FAIL ') + what + (ok || !more ? '' : ' ' + more)); if (!ok) fail++; };
const mk = (n, u, x) => { const L = { chat: [], warn: [] }; const P = AoxPlaza.connect({ ns: 'aox1p', me: { n, sp: 'alpaca', c: '#ffffff', lv: 1, u }, x, z: 1, d: 0, on: { chat: (id, t) => L.chat.push(t), chatWarn: (w, mu) => L.warn.push([w, mu]) } }); return { P, L }; };
(async () => {
  const u = 'mt' + Date.now(), A = mk('도배', u, 2), B = mk('보는이', 'b' + Date.now(), 3); await sleep(800);
  const msgs = ['ㅋㅋㅋㅋㅋ', 'ㅋㅋㅋㅋㅋ!', 'ㅋㅋ ㅋㅋㅋ', 'ㅋㅋㅋㅋㅋ.', 'ㅋㅋㅋㅋㅋ'];
  for (const m of msgs) { A.P.chat(m); await sleep(1150); }
  const mw = A.L.warn.find(w => w[0] === 'mute');
  check(!!mw && mw[1] > Date.now() + 170000 && mw[1] < Date.now() + 181000, '같은 글 5번째에 3분 정지 알림', JSON.stringify(A.L.warn));
  const seen = B.L.chat.length; A.P.chat('다른 말'); await sleep(1200);
  check(B.L.chat.length === seen && A.L.warn.filter(w => w[0] === 'mute').length >= 2, '정지 중에는 다른 글도 안 가요', JSON.stringify([B.L.chat, A.L.warn.length]));
  A.P.close(); await sleep(300); const A2 = mk('도배', u, 2); await sleep(900);
  check(A2.L.warn.some(w => w[0] === 'mute'), '다시 들어와도(새로고침) 정지가 이어져요', JSON.stringify(A2.L.warn));
  const C = mk('보통', 'c' + Date.now(), 4); await sleep(700); C.P.chat('안녕'); await sleep(1150); C.P.chat('반가워'); await sleep(600);
  check(!C.L.warn.some(w => w[0] === 'mute') && B.L.chat.includes('반가워'), '다른 사람·다른 글은 그대로');
  for (const o of [A2, B, C]) o.P.close();
  console.log(fail ? `FAIL ${fail}` : 'all ok'); process.exit(fail ? 1 : 0);
})();
