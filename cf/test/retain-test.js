// 보관 기간 시험: 오래 안 들어온 계정은 지워지고, 들어오는 계정은 남아요
// 쓰는 법: wrangler dev --var TEST_RETAIN_SEC:4 로 띄운 뒤 SERVER=http://127.0.0.1:8787 node cf/test/retain-test.js
const S = (process.env.SERVER || 'http://127.0.0.1:8787').replace(/\/+$/, '');
let fail = 0; const check = (ok, what) => { console.log((ok ? 'ok   ' : 'FAIL ') + what); if (!ok) fail++; };
const call = async (path, body, tok) => { const r = await fetch(S + '/api/' + path, { method: body ? 'POST' : 'GET', headers: Object.assign({ 'Content-Type': 'application/json' }, tok ? { Authorization: 'Bearer ' + tok } : {}), body: body ? JSON.stringify(body) : undefined }); return r.json().catch(() => ({})); };
const sleep = ms => new Promise(r => setTimeout(r, ms)), R = Math.random().toString(36).slice(2, 7);
const mk = async n => { const email = `${n}${R}@example.com`; const r = await call('signup', { email, password: 'pw123456', nick: n + R.slice(0, 4), pet: 'cat', age14: true, agree: true }); return { email, tok: r.token, nick: n + R.slice(0, 4), r }; };
(async () => {
  const A = await mk('잠'), B = await mk('깸'); check(A.tok && B.tok, '두 계정 가입');
  await call('friends', { nick: A.nick, act: 'add' }, B.tok);
  for (let i = 0; i < 6; i++) { await sleep(1500); await call('me', null, B.tok); } // B만 계속 들어와요
  const la = await call('login', { email: A.email, password: 'pw123456' }), lb = await call('me', null, B.tok);
  check(!la.token && la.error, '오래 안 들어온 A는 지워져서 로그인 안 됨 (' + la.error + ')');
  check(lb.me && lb.me.nick === B.nick, '계속 들어온 B는 그대로');
  const fb = await call('friends', null, B.tok); check(!(fb.outgoing || []).some(x => x.nick === A.nick), '지워진 A에게 보낸 요청도 사라짐');
  const again = await call('signup', { email: A.email, password: 'pw123456', nick: A.nick, pet: 'cat', age14: true, agree: true }); check(again.ok || again.token, '같은 이메일·닉네임으로 다시 가입 가능');
  console.log(fail ? `실패 ${fail}` : '모두 통과'); process.exit(fail ? 1 : 0);
})();
