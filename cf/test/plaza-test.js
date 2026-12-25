// 광장 기능 시험: 들어오기·움직이기·나가기, 방 목록, 시험판(aox1p)과 웹판(aox1) 분리, 친구 방 중계 분리
// 쓰는 법: SERVER=http://127.0.0.1:8787 node cf/test/plaza-test.js
global.window = global; global.location = { origin: process.env.SERVER || 'http://127.0.0.1:8787' };
require('../../square/plaza.js');
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fail = 0; const check = (ok, what, more) => { console.log((ok ? 'ok   ' : 'FAIL ') + what + (ok || !more ? '' : ' ' + more)); if (!ok) fail++; };
const mk = (ns, n, x) => { const L = { fx: [], add: [], move: [], gone: [], rooms: null, emo: [], chat: [], warn: [], act: [], obj: [], welcomeObjs: null, ball: [], quota: [], st: [] }; const P = AoxPlaza.connect({ ns, me: { n, sp: 'alpaca', c: '#ffffff', lv: 2 }, x, z: 0, d: 0, on: { add: (id, info) => L.add.push([id, info.n]), move: (id, x) => L.move.push([id, x]), gone: id => L.gone.push(id), rooms: r => L.rooms = r, emo: (id, k) => L.emo.push(k), chat: (id, t, n) => L.chat.push([n, t, false]), chatMine: t => L.chat.push(['', t, true]), chatWarn: w => L.warn.push(w), act: (id, k) => L.act.push(k), obj: (i, hp, up, by) => L.obj.push([i, hp, up]), welcome: (id, r, objs) => L.welcomeObjs = objs, ball: (x, z, vx, vz, by, air, goal) => L.ball.push([x, z, vx, vz, by, air, goal]), fix: (x, z) => L.fx.push([x, z]), quota: (q, f) => L.quota.push([q, f]), status: s => L.st.push(s) } }); P.L = L; return P; };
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
  // 광장 물건·동작
  check(A.L.welcomeObjs && A.L.welcomeObjs.some(o => o.k === 'box') && A.L.welcomeObjs.some(o => o.k === 'ice'), '들어오면 보물상자·얼음 목록을 받음');
  B.act('jump'); await sleep(400); check(A.L.act.includes('jump'), '점프 동작이 다른 사람에게 보임');
  B.move(7, 4, 0, 1.5); await sleep(450); check(A.L.move.some(m => m[1] === 7), '높이(얼음 위)를 같이 보냄');
  check(A.L.welcomeObjs.filter(o => o.k === 'box').length === 5 && A.L.welcomeObjs.filter(o => o.k === 'ice').length === 6, '보물상자 5개, 얼음 6개');
  { const W = A.L.welcomeObjs; let ok = true; for (const a of W) for (const b of W) if (a !== b && Math.hypot(a.x - b.x, a.z - b.z) < 1.9) ok = false; check(ok, '물건끼리 겹치지 않음(2칸 넘게 떨어짐)'); }
  const box = A.L.welcomeObjs.find(o => o.k === 'box');
  F.act('push', box.i); await sleep(400); check(!A.L.obj.length, '멀리서 때린 건 무시');
  B.move(box.x, box.z + 1, 0, 0); await sleep(300);
  for (let k = 0; k < 3; k++) { B.act('push', box.i); await sleep(420); }
  check(A.L.obj.some(o => o[0] === box.i && o[1] === 2) && A.L.obj.some(o => o[0] === box.i && o[2] === 0), '보물상자: 3번 맞으면 열리고 모두에게 같이 보임');
  check(!C.L.obj.length, '시험판 물건은 웹판 광장과 따로');
  B.act('push', box.i); B.act('push', box.i); await sleep(300); check(A.L.obj.filter(o => o[0] === box.i).length === 3, '열린 상자는 더 안 맞고, 너무 빠른 공격은 버림');
  if (process.env.FAST) { for (let k = 0; k < 40 && !A.L.obj.some(o => o[0] === box.i && o[2] === 1 && o[1] === 3); k++) await sleep(100); check(A.L.obj.some(o => o[0] === box.i && o[2] === 1 && o[1] === 3), '열린 상자가 잠시 뒤 다시 생김(새 자리)', JSON.stringify(A.L.obj)); }
  // 축구공
  { const b0 = A.ball; check(b0 && b0.x >= 0 && b0.x <= 23 && b0.z >= 0 && b0.z <= 13, '축구공이 맵 안 무작위 자리에 있음');
    B.move(Math.round(b0.x), Math.round(b0.z) + 1, Math.PI, 0); await sleep(300); A.L.ball.length = 0; B.move(Math.round(b0.x), Math.round(b0.z), Math.PI, 0); await sleep(500);
    check(A.L.ball.some(b => b[2] || b[3]), '몸으로 밀면 공이 굴러가고 다른 사람에게 보임');
    for (let k = 0; k < 60 && !(A.L.ball.length && !A.L.ball[A.L.ball.length - 1][2] && !A.L.ball[A.L.ball.length - 1][3]); k++) await sleep(200);
    const last = A.L.ball[A.L.ball.length - 1]; check(last && !last[2] && !last[3], '공은 점점 느려져 멈추고, 멈추면 한 번 알리고 그만 보냄', JSON.stringify(last));
    check(A.L.ball.every(b => b[0] >= 0 && b[0] <= 23 && b[1] >= 0 && b[1] <= 13), '공은 맵 밖으로 안 나감');
    const n0 = A.L.ball.length; await sleep(800); check(A.L.ball.length === n0, '멈춘 공은 더 안 보냄');
    // 밀기 동작(스킬)으로 차면 공이 떠올라 바라보는 쪽으로 1칸, 내려앉을 칸이 막혀 있으면 그다음 빈칸(점프와 같아요)
    const stand = async (x, z, d) => { B.move(x, z, d, 0); await sleep(300); };
    const lob = async (dir) => { const b = A.ball, bx = Math.round(b.x), bz = Math.round(b.z), [sx, sz, d] = dir === 'r' ? [bx - 1, bz, Math.PI / 2] : dir === 'l' ? [bx + 1, bz, -Math.PI / 2] : dir === 'd' ? [bx, bz - 1, 0] : [bx, bz + 1, Math.PI]; await stand(sx, sz, d); A.L.ball.length = 0; B.act('push'); await sleep(750); return A.L.ball[0]; };
    if (Math.round(A.ball.x) < 2) await lob('r'); if (Math.round(A.ball.x) > 20) await lob('l');
    { const bx = Math.round(A.ball.x), bz = Math.round(A.ball.z), m = await lob(bx < 12 ? 'r' : 'l'); check(m && m[5] > 0 && A.ball.by === B.id && Math.abs(Math.round(A.ball.x) - bx) >= 1 && Math.round(A.ball.z) === bz, '밀기로 차면 공이 떠서(떠 있는 시간 보냄) 1칸 넘어감, 찬 사람 표시', JSON.stringify([bx, bz, m])); }
    { const D = mk('aox1p', '막는이', 0); await sleep(500); const bx = Math.round(A.ball.x), bz = Math.round(A.ball.z), s = bx < 12 ? 1 : -1; D.move(bx + s, bz, 0, 0); await sleep(300); await lob(s > 0 ? 'r' : 'l');
      check(Math.round(A.ball.x) === bx + 2 * s || Math.round(A.ball.x) === bx + 3 * s, '내려앉을 칸에 사람이 있으면 그다음 빈칸으로', JSON.stringify([bx, A.ball.x])); D.close(); await sleep(300); }
    // 골대: 왼쪽·오른쪽 끝 가운데 4줄(z 5~8). 사람은 못 들어가고, 공이 들어가면 골 → 1초 뒤 가운데로
    B.move(23, 6, 0, 0); await sleep(400); check(B.L.fx.some(f => f[0] !== 23), '사람은 골대 칸에 못 들어감', JSON.stringify(B.L.fx.slice(-2)));
    for (let k = 0; k < 14 && Math.round(A.ball.z) !== 6; k++) await lob(Math.round(A.ball.z) < 6 ? 'd' : 'u');
    let gm = null; for (let k = 0; k < 26 && !gm; k++) { await lob('r'); gm = A.L.ball.find(b => b[6] === 1); }
    check(gm && Math.round(gm[0]) === 23, '공이 오른쪽 골대에 들어가면 골(모두에게 골 표시)', JSON.stringify([A.ball, gm]));
    await sleep(1500); check(A.ball.goal === 0 && Math.abs(A.ball.x - 11) <= 2 && Math.abs(A.ball.z - 6) <= 2, '골 뒤 공은 가운데(가까운 빈칸)로', JSON.stringify(A.ball)); }
  { const q = await (await fetch(location.origin + '/quota')).json(); check(typeof q.pct === 'number' && q.limit > 0 && q.resetKST === '09:00', '하루 사용량 주소(/quota)', JSON.stringify(q)); }
  A.announceRoom({ c: 'XYZ99', n: '섹스방', p: 1, mx: 12, lk: false, md: 'solo', st: 'wait', tp: '해킹' }); await sleep(500);
  check(B.L.rooms && B.L.rooms.some(r => r.c === 'XYZ99' && r.tp === 'all'), '방 주제: 없는 주제는 all');
  A.announceRoom({ c: 'MUS01', n: '음악방', p: 1, mx: 12, lk: false, md: 'solo', st: 'wait', tp: '음악' }); await sleep(500);
  check(B.L.rooms && B.L.rooms.some(r => r.c === 'MUS01' && r.tp === '음악'), '방 주제: 음악(12-25 더함)은 그대로');
  A.announceRoom({ c: 'HIS01', n: '역사방', p: 1, mx: 12, lk: false, md: 'solo', st: 'wait', tp: '역사' }); await sleep(500);
  check(B.L.rooms && B.L.rooms.some(r => r.c === 'HIS01' && r.tp === '역사'), '방 주제: 원래 주제(역사)도 그대로');
  A.announceRoom({ c: 'XYZ99', n: '수학방', p: 1, mx: 12, lk: false, md: 'solo', st: 'wait', tp: '수학' }); await sleep(500);
  check(B.L.rooms && B.L.rooms.some(r => r.c === 'XYZ99' && r.tp === '수학'), '방 주제: 방 목록에 주제(수학)가 실림');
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
