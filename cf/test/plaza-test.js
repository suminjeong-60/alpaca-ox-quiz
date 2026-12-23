// 광장 기능 시험: 들어오기·움직이기·나가기, 방 목록, 시험판(aox1p)과 웹판(aox1) 분리, 친구 방 중계 분리
// 쓰는 법: SERVER=http://127.0.0.1:8787 node cf/test/plaza-test.js
global.window = global; global.location = { origin: process.env.SERVER || 'http://127.0.0.1:8787' };
require('../../square/plaza.js');
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fail = 0; const check = (ok, what) => { console.log((ok ? 'ok   ' : 'FAIL ') + what); if (!ok) fail++; };
const mk = (ns, n, x) => { const L = { add: [], move: [], gone: [], rooms: null, emo: [], chat: [], warn: [] }; const P = AoxPlaza.connect({ ns, me: { n, sp: 'alpaca', c: '#ffffff', lv: 2 }, x, z: 0, d: 0, on: { add: (id, info) => L.add.push([id, info.n]), move: (id, x) => L.move.push([id, x]), gone: id => L.gone.push(id), rooms: r => L.rooms = r, emo: (id, k) => L.emo.push(k), chat: (id, t, n) => L.chat.push([n, t, false]), chatMine: t => L.chat.push(['', t, true]), chatWarn: w => L.warn.push(w) } }); P.L = L; return P; };
(async () => {
  const A = mk('aox1p', '가', 0), B = mk('aox1p', '나', 5), C = mk('aox1', '다', 2), F = mk('aox1p', '멀리', 90);
  await sleep(800);
  check(A.L.add.some(a => a[1] === '나') && B.L.add.some(a => a[1] === '가'), '같은 광장 두 사람이 서로 보임');
  check(!A.L.add.some(a => a[1] === '다') && !C.L.add.length, '시험판 광장과 웹판 광장은 서로 안 보임');
  check(!A.L.add.some(a => a[1] === '멀리'), '30칸보다 먼 사람은 안 보냄');
  B.move(7, 1, 0.5); await sleep(500);
  check(A.L.move.some(m => m[1] === 7), '움직이면 0.2초 묶음으로 전달');
  B.emo('👍'); await sleep(400); check(A.L.emo.includes('👍'), '이모지 전달');
  B.chat('안녕 씨발 ㅋㅋ'); await sleep(400);
  check(A.L.chat.some(c => c[0] === '나' && c[1] === '안녕 ♡♡ ㅋㅋ') && B.L.chat.some(c => c[2] && c[1] === '안녕 ♡♡ ㅋㅋ'), '채팅: 같은 광장에 이름과 글, 욕설은 ♡♡ (보낸 사람도 거른 글을 받음)');
  check(!C.L.chat.length, '채팅: 시험판 글은 웹판 광장에 안 감');
  B.chat('바로 또'); await sleep(300); check(B.L.warn.includes('fast') && !A.L.chat.some(c => c[1] === '바로 또'), '채팅: 1초 안에 또 보내면 막고 보낸 사람에게 알림');
  await sleep(1100); B.chat('내 번호 010-1234-5678'); await sleep(400); check(A.L.chat.some(c => c[1] === '내 번호 ♡♡♡'), '채팅: 전화번호 가림');
  await sleep(1100); B.chat('시발점에서 만나'); await sleep(400); check(A.L.chat.some(c => c[1] === '시발점에서 만나'), '채팅: 보통 말(시발점)은 그대로');
  const nasty = mk('aox1p', '개새끼', 1); await sleep(600); check(A.L.add.some(a => a[1] === '♡♡♡') && !A.L.add.some(a => a[1] === '개새끼'), '광장 이름도 거름');
  nasty.close();
  A.announceRoom({ c: 'XYZ99', n: '섹스방', p: 1, mx: 12, lk: false, md: 'solo', st: 'wait' }); await sleep(500);
  check(B.L.rooms && B.L.rooms.some(r => r.c === 'XYZ99' && r.n === '♡♡방'), '방 이름도 거름');
  A.announceRoom({ c: 'ABC12', n: '퀴즈 한판', p: 1, mx: 12, lk: false, md: 'solo', st: 'wait' }); await sleep(500);
  check(B.L.rooms && B.L.rooms.some(r => r.c === 'ABC12' && r.n === '퀴즈 한판'), '방장이 올린 방이 목록에 보임');
  check(!C.L.rooms || !C.L.rooms.length, '시험판 방은 웹판 목록에 안 보임');
  F.move(3, 0, 0); for (let i = 0; i < 20 && !A.L.add.some(a => a[1] === '멀리'); i++) await sleep(100);
  check(A.L.add.some(a => a[1] === '멀리'), '멀던 사람이 가까이 오면 보이기 시작');
  A.close(); await sleep(600);
  check(B.L.gone.length >= 1, '나간 사람은 사라짐');
  check(B.L.rooms && !B.L.rooms.some(r => r.c === 'ABC12'), '방장이 나가면 방도 목록에서 빠짐');
  // 친구 방 중계: 같은 방 코드라도 aox1 과 aox1p 는 안 섞임
  const base = location.origin.replace(/^http/, 'ws');
  const open = () => new Promise(res => { const w = new WebSocket(base + '/ws?room=zz123'); w.got = []; w.onmessage = e => w.got.push(e.data); w.onopen = () => res(w); });
  const h1 = await open(), h2 = await open(), g1 = await open();
  h1.send(JSON.stringify({ s: 'aox1/zz123/h' })); h2.send(JSON.stringify({ s: 'aox1p/zz123/h' })); await sleep(200);
  g1.send(JSON.stringify({ p: 'aox1/zz123/h', d: 'web' })); await sleep(300);
  check(h1.got.some(m => m.includes('web')) && !h2.got.length, '친구 방: 시험판(aox1p)과 웹판(aox1)은 같은 방 코드여도 안 섞임');
  for (const w of [h1, h2, g1]) w.close(); for (const P of [B, C, F]) P.close();
  console.log(fail ? `\n${fail}개 실패` : '\n모두 통과'); setTimeout(() => process.exit(fail ? 1 : 0), 300);
})();
