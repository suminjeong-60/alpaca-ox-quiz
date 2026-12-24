// 퀘스트·업적·칭호 시험. 판 결과 간격(60초)을 0 으로 바꾼 시험 서버에서 돌려요(RESULT_GAP_SEC = 0 인 복사본).
// 쓰는 법: SERVER=http://127.0.0.1:8787 node cf/test/quest-test.js
const S = (process.env.SERVER || 'http://127.0.0.1:8787').replace(/\/+$/, '');
let fail = 0; const check = (ok, what, extra) => { console.log((ok ? 'ok   ' : 'FAIL ') + what + (ok || !extra ? '' : '  ' + extra)); if (!ok) fail++; };
const call = async (path, body, tok) => { const r = await fetch(S + '/api/' + path, { method: body ? 'POST' : 'GET', headers: Object.assign({ 'Content-Type': 'application/json' }, tok ? { Authorization: 'Bearer ' + tok } : {}), body: body ? JSON.stringify(body) : undefined }); const j = await r.json().catch(() => ({})); j._status = r.status; return j; };
const R = Math.random().toString(36).slice(2, 7);
(async () => {
  const Q = await import('../quests.js');
  // 날짜 계산(한국 자정)
  const t = Date.UTC(2026, 11, 24, 14, 59, 0) / 1000; check(Q.kstDay(t) === '2026-12-24' && Q.kstDay(t + 61) === '2026-12-25', '오늘 퀘스트는 한국 자정에 바뀜');
  check(Q.dailyFor('2026-12-25').length === 3 && new Set(Q.dailyFor('2026-12-25').map(x => x.id)).size === 3, '하루 3개, 겹치지 않음');
  check(JSON.stringify(Q.dailyFor('2026-12-25')) === JSON.stringify(Q.dailyFor('2026-12-25')), '같은 날은 누구나 같은 3개');
  let r = await call('signup', { email: `q${R}@example.com`, password: 'pw123456', nick: '퀘' + R.slice(0, 4), pet: 'penguin', age14: true, agree: true });
  const A = r.token; check(r._status === 200, '시험 계정 가입');
  r = await call('quests', null, A);
  check(r.daily && r.daily.length === 3 && r.perm.length >= 5 && r.ready === 0 && !r.glow && r.resetAt > Date.now() / 1000, '퀘스트 목록: 오늘 3개, 영구, 처음엔 받을 것 없음', JSON.stringify(r).slice(0, 200));
  const today = r.daily.map(d => d.id);
  r = await call('claim', { id: r.daily[0].id }, A); check(r._status === 409 && r.error === 'notdone', '다 하지 않은 퀘스트는 못 받음');
  // 웹판처럼 qv 없이 보내면 퀘스트는 그대로
  r = await call('result', { gid: 'g0' + R, place: 1, alive: true, xp: 100, st: { correct: 20 } }, A); check(r._status === 200 && !r.quest, '웹판 결과(qv 없음)는 퀘스트에 안 셈');
  r = await call('quests', null, A); check(r.perm.find(p => p.id === 'correct').n === 0, '…맞힌 수 0 그대로');
  // 처음 보내는 시험판 결과에서 판·1등이 두 번 세지지 않음(퀘스트 기록이 없던 계정)
  { const r2 = await call('signup', { email: `q2${R}@example.com`, password: 'pw123456', nick: '첫' + R.slice(0, 4), pet: 'penguin', age14: true, agree: true }), B2 = r2.token;
    const f1 = await call('result', { qv: 1, gid: 'f1' + R, place: 1, alive: true, xp: 100, st: { correct: 3 } }, B2), f2 = await call('quests', null, B2);
    const w = f2.perm.find(p => p.id === 'win'), gm = f2.perm.find(p => p.id === 'games');
    check(f1._status === 200 && w && w.n === 1 && (!gm || gm.n === 1), '첫 판 결과: 1등 1번·판 1번(두 번 세지 않음)', JSON.stringify({ w: w && w.n, g: gm && gm.n })); }
  // 시험판 결과 6판(1등, 생존, 정답·상자·밀기)
  let last = null;
  for (let i = 1; i <= 6; i++) last = await call('result', { qv: 1, gid: 'g' + i + R, place: 1, alive: true, xp: 300, box: { h: 2, g: 1 }, st: { correct: 999, push: 12 } }, A);
  check(last._status === 200 && last.quest && last.quest.gain.correct === 25 && last.quest.gain.box === 3, '시험판 결과는 퀘스트에 셈, 기기가 보낸 값은 한 판 한도로 자름(정답 999 → 25)', JSON.stringify(last.quest));
  r = await call('quests', null, A);
  const win = r.perm.find(p => p.id === 'win'), d0 = r.daily;
  check(win.n === 6 && win.steps[0].ready && win.steps[1].ready && !win.steps[2].done, '영구: 1등 6번 → 3번·5번 받을 수 있음, 10번은 아직');
  check(r.glow && r.ready >= 2, '받을 것이 있으면 glow(버튼 빛나기)');
  const c0 = (await call('me', null, A)).me.coins;
  r = await call('claim', { id: 'p:win:3' }, A); check(r._status === 200 && r.got.coins === 100 && r.me.coins === c0 + 100, '수령하기: 1등 3번 → 100코인');
  r = await call('claim', { id: 'p:win:3' }, A); check(r._status === 409 && r.error === 'claimed', '같은 보상은 두 번 못 받음');
  const [x1, x2] = await Promise.all([call('claim', { id: 'p:win:5' }, A), call('claim', { id: 'p:win:5' }, A)]);
  check([x1, x2].filter(x => x._status === 200 && x.got.coins === 150).length === 1, '동시에 두 번 눌러도 한 번만 받음');
  const before = (await call('me', null, A)).me.coins; r = await call('claim', { id: 'all' }, A);
  const exp = r.got.ids.reduce((a, id) => a + ([...d0, ...win.steps].find(x => x.id === id) || { coins: 0 }).coins, 0);
  check(r._status === 200 && r.me.coins === before + r.got.coins && r.quests.ready === 0, '모두 받기(all): 남은 것을 한꺼번에', JSON.stringify(r.got));
  check(d0.filter(d => d.done).every(d => r.got.ids.includes(d.id) || d.claimed), '오늘 퀘스트 다 한 것도 받음(코인만)');
  // 업적·칭호
  r = await call('achievements', null, A);
  const has = id => r.list.find(a => a.id === id).done;
  check(has('a_t1') && r.titles.some(t => t.id === 't1' && t.name === '똑똑한'), '업적: 정답 100개 → 칭호 "똑똑한"');
  check(has('a_cat') && has('a_fox') && r.unlocked.includes('cat') && r.unlocked.includes('fox') && r.unlocked.includes('penguin') && r.unlocked.includes('alpaca'), '업적: 캐릭터 열림(고양이·여우), 처음 펫과 알파카는 원래 열림');
  check(!has('a_t6') && r.list.find(a => a.id === 'a_t6').need.wins === 1500, '"신의"는 1등 1,500번·정답 5만 개(아주 오래)');
  check(r.lock === false, '베타: 업적 잠금 꺼짐(캐릭터 무료 구매 그대로)');
  r = await call('title', { id: 't1' }, A); check(r._status === 200 && r.title === 't1', '칭호 달기');
  r = await call('title', { id: 't2' }, A); check(r._status === 400 && r.error === 'locked', '얻지 않은 칭호는 못 닮');
  r = await call('achievements', null, A); check(r.title === 't1', '지금 쓰는 칭호 저장');
  r = await call('buy', { kind: 'pet', id: 'snake' }, A); check(r._status === 200 && r.paid === 0, '베타: 안 열린 캐릭터도 무료로 살 수 있음');
  // 하루 1등 상한(지금까지 오늘 1등 6번)
  for (let i = 7; i <= Q.WIN_DAY_MAX + 3; i++) last = await call('result', { qv: 1, gid: 'w' + i + R, place: 1, alive: true, xp: 10 }, A);
  r = await call('quests', null, A); const wq = r.perm.find(p => p.id === 'win');
  check(r.winsToday === Q.WIN_DAY_MAX && wq.n === Q.WIN_DAY_MAX && last.quest.gain.capped && last.quest.gain.games === 1, `하루 1등은 ${Q.WIN_DAY_MAX}번까지만 퀘스트·업적에 셈(판 수는 계속 셈)`, JSON.stringify({ wt: r.winsToday, n: wq.n, g: last.quest.gain }));
  check(last.me.wins >= Q.WIN_DAY_MAX + 3, '계정의 1등 기록은 그대로 다 셈');
  r = await call('achievements', null, A); check(r.allTitles.find(t => t.id === 't6').border === '#ffd34d', '신의 칭호는 금색 테두리');
  // 코인 부활
  const cR = (await call('me', null, A)).me.coins, G = 'rv' + R;
  r = await call('revive', { gid: G, n: 2 }, A); check(r._status === 409 && r.error === 'order', '부활은 1번째부터 차례로');
  r = await call('revive', { gid: G, n: 1 }, A); check(r._status === 200 && r.paid === 100 && r.me.coins === cR - 100 && r.next === 300, '1번째 부활 100코인 빠짐(다음은 300)');
  const tk1 = r.tk; let ok = await call('revive-ok?tk=' + tk1 + '&gid=' + G); check(ok.ok === true && ok.n === 1, '방장이 부활 표(tk)로 정말 냈는지 확인');
  ok = await call('revive-ok?tk=' + tk1 + '&gid=other'); check(ok.ok === false, '다른 판 번호로는 안 맞음'); ok = await call('revive-ok?tk=fake&gid=' + G); check(ok.ok === false, '가짜 표는 안 맞음');
  r = await call('revive', { gid: G, n: 1 }, A); check(r._status === 200 && r.dup && r.paid === 0 && r.me.coins === cR - 100, '같은 부활을 다시 보내도 두 번 안 빠짐');
  const [y1, y2] = await Promise.all([call('revive', { gid: G, n: 2 }, A), call('revive', { gid: G, n: 2 }, A)]);
  r = await call('me', null, A); check(r.me.coins === cR - 400 && [y1, y2].filter(x => x.paid === 300).length === 1, '동시에 두 번 눌러도 300코인 한 번만');
  r = await call('revive', { gid: G, n: 3 }, A); check(r._status === 200 && r.paid === 500 && r.next === null, '3번째 부활 500코인');
  r = await call('revive', { gid: G, n: 4 }, A); check(r._status === 400 && r.error === 'max', '4번째는 안 됨(한 판 3번까지)');
  r = await call('revive', { gid: 'other' + R, n: 1 }, A); check(r._status === 200 && r.paid === 100, '다음 판은 다시 100코인부터');
  r = await call('result', { qv: 1, gid: 'end' + R, place: 5, alive: false, xp: 10 }, A);
  r = await call('revive', { gid: 'end' + R, n: 1 }, A); check(r._status === 409 && r.error === 'ended', '끝난 판에는 부활 안 됨');
  { const s2 = await call('signup', { email: `p${R}@example.com`, password: 'pw123456', nick: '빈' + R.slice(0, 4), pet: 'cat', age14: true, agree: true });
    r = await call('revive', { gid: 'poor' + R, n: 1 }, s2.token); check(r._status === 402 && r.error === 'coins', '코인이 모자라면 거절(코인 그대로)');
    await call('delete', { password: 'pw123456' }, s2.token); }
  r = await call('delete', { password: 'pw123456' }, A); check(r._status === 200, '탈퇴하면 퀘스트 기록도 같이 지움');
  console.log(fail ? `\n${fail}개 실패` : '\n모두 통과'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
