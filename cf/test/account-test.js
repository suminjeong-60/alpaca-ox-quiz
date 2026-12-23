// 계정 서버 시험: 가입·로그인·다른 기기·닉네임·대표펫·구매(펫 1,000코인, 아이템 무료)·착용·판 결과·친구·복구 코드·탈퇴, 이메일 숨김
// 쓰는 법: SERVER=http://127.0.0.1:8787 node cf/test/account-test.js
const S = (process.env.SERVER || 'http://127.0.0.1:8787').replace(/\/+$/, '');
let fail = 0; const check = (ok, what, extra) => { console.log((ok ? 'ok   ' : 'FAIL ') + what + (extra ? '  ' + extra : '')); if (!ok) fail++; };
const call = async (path, body, tok, method) => {
  const t0 = Date.now(); const r = await fetch(S + '/api/' + path, { method: method || (body ? 'POST' : 'GET'), headers: Object.assign({ 'Content-Type': 'application/json' }, tok ? { Authorization: 'Bearer ' + tok } : {}), body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({})); j._status = r.status; j._ms = Date.now() - t0; return j;
};
const R = Math.random().toString(36).slice(2, 7);
(async () => {
  const em = `a${R}@example.com`, em2 = `b${R}@example.com`;
  let r = await call('signup', { email: em, password: 'pw123456', nick: '알파' + R.slice(0, 3), pet: 'fox', age14: false, agree: true });
  check(r._status === 400 && r.error === 'age', '만 14세 미만(체크 안 함)은 가입 안 됨');
  r = await call('signup', { email: em, password: 'pw123456', nick: '알파' + R.slice(0, 3), pet: 'fox', age14: true, agree: true, import: { xp: 99999999, coins: 999999, items: ['hm1', 'gm1', 'nope'] } });
  check(r._status === 200 && r.token && r.recovery, '가입: 이메일→닉네임→대표펫', `(${r._ms}ms, 비밀번호 해시 포함)`);
  const A = r.token, rec = r.recovery, nickA = r.me.nick;
  check(r.me.pet === 'fox' && r.me.pets.join() === 'fox', '처음 고른 펫만 가짐, 나머지는 잠김');
  check(r.me.coins === 3000 && r.me.lv === 10 && r.me.items.length === 2, '폰 기록 옮기기: 한도(10레벨·3,000코인)까지만, 없는 아이템은 빼고', JSON.stringify({ lv: r.me.lv, coins: r.me.coins, items: r.me.items }));
  r = await call('signup', { email: em.toUpperCase(), password: 'pw123456', nick: 'zz' + R, pet: 'cat', age14: true, agree: true }); check(r._status === 409, '같은 이메일(대소문자 달라도)은 다시 가입 안 됨');
  r = await call('signup', { email: em2, password: 'pw123456', nick: '씨발' + R.slice(0, 2), pet: 'cat', age14: true, agree: true }); check(r._status === 400 && r.error === 'nick', '욕설 닉네임은 안 됨');
  r = await call('signup', { email: em2, password: 'pw123456', nick: nickA, pet: 'cat', age14: true, agree: true }); check(r._status === 409 && r.error === 'nick_taken', '같은 닉네임은 안 됨');
  r = await call('signup', { email: em2, password: 'pw123456', nick: '토끼' + R.slice(0, 3), pet: 'rabbit', age14: true, agree: true }); const B = r.token, nickB = r.me.nick; check(r._status === 200 && r.me.coins === 0, '두 번째 사람 가입(옮길 기록 없음 → 0코인)');
  // 로그인·다른 기기
  r = await call('login', { email: em, password: 'wrong-pw' }); check(r._status === 401, '틀린 비밀번호는 로그인 안 됨', `(${r._ms}ms)`);
  r = await call('login', { email: 'nobody' + R + '@example.com', password: 'pw123456' }); check(r._status === 401 && r.msg === '이메일이나 비밀번호가 맞지 않아요', '없는 이메일도 같은 말(가입 여부가 드러나지 않게)', `(${r._ms}ms)`);
  r = await call('login', { email: em, password: 'pw123456' }); const A2 = r.token; check(r._status === 200 && r.me.coins === 3000 && r.me.pet === 'fox', '다른 기기에서 로그인하면 그대로 이어짐', `(${r._ms}ms)`);
  // 구매: 베타 동안 펫·아이템 무료(PET_PRICES="1" 로 서버를 켰을 때만 1,000코인) — 이 시험도 PET_PRICES=1 로 돌리면 유료 쪽을 봐요
  const PRICED = process.env.PET_PRICES === '1';
  r = await call('buy', { kind: 'pet', id: 'wolf' }, B); check(PRICED ? r._status === 402 : (r._status === 200 && r.paid === 0 && r.me.coins === 0 && r.me.pets.includes('wolf')), PRICED ? '코인이 모자라면 펫을 못 삼' : '베타: 코인이 없어도 펫을 무료로 사고 저장됨');
  r = await call('pet', { sp: 'wolf' }, A); check(r._status === 400 && r.error === 'locked', '안 산 펫은 대표펫으로 못 바꿈');
  r = await call('buy', { kind: 'pet', id: 'wolf' }, A); check(r._status === 200 && r.me.coins === (PRICED ? 2000 : 3000) && r.me.pets.includes('wolf'), PRICED ? '펫 사기: 1,000코인 줄고 잠금 풀림' : '베타: 펫을 사도 코인이 그대로, 잠금 풀림');
  r = await call('buy', { kind: 'pet', id: 'wolf' }, A2); check(r._status === 409 && r.error === 'owned', '같은 펫은 두 번 안 삼(다른 기기에서도)');
  r = await call('pet', { sp: 'wolf' }, A2); check(r._status === 200 && r.me.pet === 'wolf', '산 펫은 대표펫으로 바꿀 수 있음');
  r = await call('buy', { kind: 'item', id: 'tb1' }, B); check(r._status === 200 && r.paid === 0 && r.me.coins === 0 && r.me.items.includes('tb1'), '모자·안경·넥타이는 무료로 받고 가방에 저장');
  r = await call('equip', { equip: { t: 'tb1', h: 'hm1' } }, B); check(r._status === 400 && r.error === 'locked', '안 받은 아이템은 착용 안 됨');
  r = await call('equip', { equip: { t: 'tb1', c: '#ffc8dd' } }, B); check(r._status === 200 && r.me.equip.t === 'tb1' && r.me.equip.c === '#ffc8dd', '착용·털 색 저장');
  r = await call('buy', { kind: 'pet', id: 'dragon' }, A); check(r._status === 400, '없는 펫은 못 삼');
  // 판 결과
  r = await call('result', { gid: 'g1' + R, mode: 'solo', place: 1, alive: true, xp: 999999, box: { h: 99, g: 99 } }, B);
  check(r._status === 200 && r.got.coins === 150 && r.got.xp === 1353, '판 결과: 1등 50 + 상자(한 판 최대 100), 경험치도 한도까지만', JSON.stringify(r.got));
  r = await call('result', { gid: 'g1' + R, mode: 'solo', place: 1 }, B); check(r.dup === true, '같은 판 결과를 두 번 보내도 한 번만');
  r = await call('result', { gid: 'g2' + R, mode: 'solo', place: 1 }, B); check(r._status === 429, '60초 안에 또 보내면 거절');
  // 친구
  r = await call('friends', { act: 'add', nick: nickB }, A); check(r.st === 'req', '친구 신청');
  r = await call('friends', null, B); check(r.incoming.length === 1 && r.incoming[0].nick === nickA && !JSON.stringify(r).includes('@'), '받은 신청 보임, 이메일은 안 보임');
  r = await call('friends', { act: 'accept', nick: nickA }, B); check(r.st === 'ok', '친구 수락');
  r = await call('friends', null, A2); check(r.friends.length === 1 && r.friends[0].nick === nickB && r.friends[0].lv >= 1 && !JSON.stringify(r).includes('@'), '친구목록 서버 저장(다른 기기에서도 보임), 이메일 없음');
  r = await call('me', null, B); check(r.me.email === em2, '내 이메일은 나에게만 보임');
  // 비밀번호 잊음 → 복구 코드
  r = await call('recover', { email: em, code: 'AAAA-BBBB-CCCC', password: 'newpw999' }); check(r._status === 401, '틀린 복구 코드는 안 됨');
  r = await call('recover', { email: em, code: rec.toLowerCase(), password: 'newpw999' }); check(r._status === 200 && r.recovery && r.recovery !== rec, '복구 코드로 새 비밀번호, 새 복구 코드 받음');
  r = await call('me', null, A); check(r._status === 401, '비밀번호를 바꾸면 다른 기기는 로그아웃');
  r = await call('login', { email: em, password: 'newpw999' }); const A3 = r.token; check(r._status === 200 && r.me.pets.includes('wolf'), '새 비밀번호로 로그인, 기록 그대로');
  // 잠금
  for (let i = 0; i < 5; i++) r = await call('login', { email: em2, password: 'xxxxxxxx' });
  r = await call('login', { email: em2, password: 'pw123456' }); check(r._status === 429 && r.error === 'locked', '비밀번호 5번 틀리면 15분 잠금');
  // 탈퇴
  r = await call('delete', { password: 'newpw999' }, A3); check(r._status === 200, '탈퇴');
  r = await call('login', { email: em, password: 'newpw999' }); check(r._status === 401, '탈퇴하면 기록이 지워져 로그인 안 됨');
  r = await call('friends', null, B); check(r._status === 429 || (r.friends && r.friends.length === 0), '탈퇴한 사람은 친구목록에서도 빠짐');
  console.log(fail ? `\n${fail}개 실패` : '\n모두 통과'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
