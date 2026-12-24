// 친구 요청 시험: 요청 → 받은 쪽에 보임 → 승낙(양쪽 친구) / 거절(알리지 않음, 하루 한 번) / 지우면 양쪽에서 / 다시 불러와도 그대로
// 쓰는 법: SERVER=http://127.0.0.1:8787 node cf/test/friend-req-test.js
const S = (process.env.SERVER || 'http://127.0.0.1:8787').replace(/\/+$/, '');
let fail = 0; const check = (ok, what, extra) => { console.log((ok ? 'ok   ' : 'FAIL ') + what + (ok || !extra ? '' : '  ' + extra)); if (!ok) fail++; };
const call = async (path, body, tok) => { const r = await fetch(S + '/api/' + path, { method: body ? 'POST' : 'GET', headers: Object.assign({ 'Content-Type': 'application/json' }, tok ? { Authorization: 'Bearer ' + tok } : {}), body: body ? JSON.stringify(body) : undefined }); const j = await r.json().catch(() => ({})); j._status = r.status; return j; };
const R = Math.random().toString(36).slice(2, 7);
const mk = async (n, pet) => { const r = await call('signup', { email: `${n}${R}@example.com`, password: 'pw123456', nick: n + R.slice(0, 4), pet, age14: true, agree: true }); return { tok: r.token, nick: r.me && r.me.nick }; };
(async () => {
  const A = await mk('가', 'fox'), B = await mk('나', 'cat'), C = await mk('다', 'rabbit');
  let r = await call('friends', { nick: B.nick, act: 'add' }, A.tok); check(r.st === 'req', 'A가 B에게 친구 요청');
  r = await call('friends', null, B.tok); check(r.incoming.some(x => x.nick === A.nick) && !r.friends.length, 'B에게 받은 요청으로 보임(아직 친구 아님)');
  r = await call('friends', null, A.tok); check(r.outgoing.some(x => x.nick === B.nick) && !r.friends.length, 'A에게는 보낸 요청으로 보임');
  r = await call('friends', { nick: A.nick, act: 'accept' }, B.tok); check(r.st === 'ok', 'B가 승낙');
  const fa = await call('friends', null, A.tok), fb = await call('friends', null, B.tok);
  check(fa.friends.some(x => x.nick === B.nick) && fb.friends.some(x => x.nick === A.nick) && !fb.incoming.length, '승낙하면 양쪽 친구 목록에 서로 들어감');
  // 거절
  r = await call('friends', { nick: C.nick, act: 'add' }, A.tok); check(r.st === 'req', 'A가 C에게 요청');
  r = await call('friends', { nick: A.nick, act: 'decline' }, C.tok); check(r.st === 'none', 'C가 거절');
  const fc = await call('friends', null, C.tok), fa2 = await call('friends', null, A.tok);
  check(!fc.incoming.length && !fc.friends.length && !fa2.friends.some(x => x.nick === C.nick), '거절하면 아무도 추가되지 않음');
  check(fa2.outgoing.some(x => x.nick === C.nick), '보낸 쪽에는 거절했다고 알리지 않음(보낸 요청으로 그대로)');
  r = await call('friends', { nick: C.nick, act: 'add' }, A.tok); const fc2 = await call('friends', null, C.tok);
  check(r.st === 'req' && !fc2.incoming.length, '같은 사람에게 하루 안에 다시 보내도 받은 쪽에 다시 뜨지 않음');
  // 접속 안 한 상대: 요청은 저장돼서 다음에 불러오면 보임
  r = await call('friends', { nick: A.nick, act: 'add' }, C.tok); const fa3 = await call('friends', null, A.tok);
  check(fa3.incoming.some(x => x.nick === C.nick), '나중에 들어온 사람도 받은 요청을 불러옴(서버에 저장)');
  r = await call('friends', { nick: C.nick, act: 'accept' }, A.tok); check(r.st === 'ok', '거절했던 사람이 거꾸로 보낸 요청은 승낙 가능');
  // 지우기
  r = await call('friends', { nick: B.nick, act: 'remove' }, A.tok); const fa4 = await call('friends', null, A.tok), fb4 = await call('friends', null, B.tok);
  check(!fa4.friends.some(x => x.nick === B.nick) && !fb4.friends.some(x => x.nick === A.nick), '친구를 지우면 양쪽에서 빠짐');
  r = await call('friends', { nick: 'nobody' + R, act: 'add' }, A.tok); check(r._status === 404, '없는 닉네임');
  r = await call('friends', { nick: B.nick, act: 'add' }); check(r._status === 401 || r._status === 403, '로그인 안 하면 못 보냄', r._status);
  console.log(fail ? `FAIL ${fail}` : 'all ok'); process.exit(fail ? 1 : 0);
})();
