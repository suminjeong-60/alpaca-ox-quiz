// 알파카 모험 저장·지갑 시험(12-28): 폰 기록 옮기기(한 번만, 코인 3,000까지), 노가다 코인 하루 600, 같은 보상 두 번 안 받기, 순서, 물약, 저장 충돌, 탈퇴하면 같이 지움
// 쓰는 법: SERVER=http://127.0.0.1:8787 node cf/test/rpg-test.js
const S = (process.env.SERVER || 'http://127.0.0.1:8787').replace(/\/+$/, '');
let fail = 0; const check = (ok, what, x) => { console.log((ok ? 'ok   ' : 'FAIL ') + what + (x !== undefined ? '  ' + JSON.stringify(x) : '')); if (!ok) fail++; };
const call = async (path, body, tok) => { const r = await fetch(S + '/api/' + path, { method: body ? 'POST' : 'GET', headers: Object.assign({ 'Content-Type': 'application/json' }, tok ? { Authorization: 'Bearer ' + tok } : {}), body: body ? JSON.stringify(body) : undefined }); const j = await r.json().catch(() => ({})); j._status = r.status; return j; };
const R = Math.random().toString(36).slice(2, 7);
(async () => {
  let r = await call('signup', { email: `r${R}@example.com`, password: 'pw123456', nick: '모험' + R.slice(0, 4), pet: 'fox', age14: true, agree: true, import: { coins: 500 } });
  const A = r.token, c0 = r.me.coins; check(r._status === 200 && c0 === 500, '가입(퀴즈 코인 500)');
  r = await call('rpg', null, A); check(r._status === 200 && r.imported === 0 && r.coins === 500 && r.own.pots.hp === 2, '처음엔 빈 모험 기록, 지갑은 퀴즈 코인 그대로', r);
  r = await call('rpg/earn', { k: 'grind', n: 10 }, null); check(r._status === 401, '로그인 없이는 못 받음');
  // 폰 기록 옮기기
  const local = { reg: 'cyber', unlock: ['beach', 'cyber'], qi: 1, caveClear: 0, rs: { beach: { qi: 3, caveClear: 1 } }, party: ['cat', 'fox', 'bird'], coins: 99999, pots: { hp: 5, mp: 3 }, items: ['tb4', 'nope', 'gw18'], giftPen: 1, tut: 1 };
  r = await call('rpg/import', { data: local, coins: 99999, pots: { hp: 500, mp: 3 }, items: local.items, giftPen: 1 }, A);
  check(r._status === 200 && r.got === 3000 && r.coins === 3500 && r.me.coins === 3500, '옮기기: 코인은 3,000까지만 한 지갑에 더해짐', { got: r.got, coins: r.coins });
  check(r.own.pots.hp === 20 && r.own.pots.mp === 3 && r.own.items.join() === 'tb4,gw18' && !r.own.giftPen && r.data.party.join() === 'cat,fox,bird' && r.data.coins === undefined, '물약 20개까지, 없는 소품 빼고, 광화문 안 깼으면 펭귄 선물 없음, 진행은 그대로', r.own);
  r = await call('rpg/import', { data: local, coins: 3000 }, A); check(r._status === 409 && r.error === 'imported', '두 번 옮기기는 안 됨(코인 그대로)');
  r = await call('rpg', null, A); check(r.coins === 3500, '두 번째 옮기기 뒤에도 지갑 3,500', r.coins);
  // 이미 깬 해변: 첫 보상·퀘스트는 다시 못 받음
  r = await call('rpg/earn', { k: 'first', reg: 'beach' }, A); check(r._status === 200 && r.got === 0 && r.coins === 3500, '옮긴 기록에서 이미 깬 해변 첫 보상은 다시 안 줌');
  r = await call('rpg/earn', { k: 'quest', reg: 'beach', i: 2 }, A); check(r.got === 0, '옮긴 기록에서 끝낸 해변 퀘스트도 다시 안 줌');
  // 사이버 퀘스트: 순서, 한 번만
  r = await call('rpg/earn', { k: 'quest', reg: 'cyber', i: 0 }, A); check(r.got === 0 && r._status === 200, '옮긴 사이버 퀘스트 1(qi 1)은 이미 받은 것으로', r.got);
  r = await call('rpg/earn', { k: 'quest', reg: 'jungle', i: 1 }, A); check(r._status === 409 && r.error === 'order', '앞 퀘스트 없이 다음 퀘스트는 안 됨');
  r = await call('rpg/earn', { k: 'quest', reg: 'cyber', i: 1 }, A); const q1 = r.got; r = await call('rpg/earn', { k: 'quest', reg: 'cyber', i: 1 }, A); check(q1 === 40 && r.got === 0 && r.coins === 3540, '사이버 퀘스트 2는 40코인, 두 번 안 줌', [q1, r.got, r.coins]);
  // 첫 클리어: 순서·보상·한 번만(동시에 눌러도)
  r = await call('rpg/earn', { k: 'first', reg: 'desert' }, A); check(r._status === 409, '앞 지역(정글)을 안 깼으면 사막 첫 보상 안 됨');
  const [f1, f2] = await Promise.all([call('rpg/earn', { k: 'first', reg: 'cyber' }, A), call('rpg/earn', { k: 'first', reg: 'cyber' }, A)]);
  check([f1, f2].filter(x => x.got === 100).length === 1, '사이버 첫 클리어 100코인, 동시에 두 번 보내도 한 번', [f1.got, f2.got]);
  r = await call('rpg', null, A); check(r.coins === 3640 && r.own.items.filter(i => i === 'g:clear:neonshades').length === 1 && r.own.items.includes('gw18'), '첫 클리어 보상은 새 액세서리 하나, 전에 받은 임시 소품도 그대로', r.own.items);
  r = await call('rpg/earn', { k: 'clearitem', reg: 'beach' }, A); const ci = r.item; r = await call('rpg/earn', { k: 'clearitem', reg: 'beach' }, A);
  check(ci === 'g:clear:wavetie' && !r.item && r.own.items.filter(i => i === 'g:clear:wavetie').length === 1 && r.coins === 3640, '전에 깬 해변: 새 액세서리(파도 넥타이)를 한 번만, 코인 없이', [ci, r.item]);
  r = await call('rpg/earn', { k: 'clearitem', reg: 'cyber' }, A); check(!r.item, '방금 첫 클리어로 받은 지역은 또 안 줌');
  r = await call('rpg/earn', { k: 'clearitem', reg: 'jungle' }, A); check(r._status === 409, '안 깬 지역의 액세서리는 안 줌');
  // 노가다 하루 600
  let sum = 0; for (let i = 0; i < 8; i++) { r = await call('rpg/earn', { k: 'grind', n: 90 }, A); sum += r.got; }
  check(sum === 600 && r.earned === 600 && r.coins === 4240, '노가다 코인은 하루 600까지', { sum, earned: r.earned, coins: r.coins });
  r = await call('rpg/earn', { k: 'grind', n: 99999 }, A); check(r.got === 0, '다 모은 뒤엔 0');
  r = await call('rpg/earn', { k: 'quest', reg: 'cyber', i: 2 }, A); check(r.got === 50, '퀘스트 보상은 하루 600과 따로', r.got);
  // 의뢰판
  r = await call('rpg/earn', { k: 'board', n: 2 }, A); check(r._status === 409, '의뢰판 1번 없이 2번 안 됨');
  r = await call('rpg/earn', { k: 'board', n: 1 }, A); const b1 = r.got; r = await call('rpg/earn', { k: 'board', n: 1 }, A); check(b1 === 30 && r.got === 0, '의뢰판 30코인, 같은 번호 두 번 안 줌');
  r = await call('rpg/earn', { k: 'board', n: 4 }, A); check(r._status === 400, '의뢰판은 하루 3번까지');
  // 물약
  const w0 = (await call('rpg', null, A)).coins;
  r = await call('rpg/spend', { k: 'pot', pot: 'mp' }, A); check(r.paid === 30 && r.coins === w0 - 30 && r.own.pots.mp === 4 && r.me.coins === w0 - 30, '물약 사기: 30코인, 퀴즈 지갑에서도 줄어듦');
  r = await call('rpg/earn', { k: 'pot', pot: 'hp' }, A); check(r.own.pots.hp === 21, '떨어진 물약 줍기');
  // 저장: 물약은 줄기만, 서버 칸은 무시, 다른 기기 충돌
  const v = r.ver; r = await call('rpg/save', { ver: v, data: { reg: 'jungle', coins: 999999, items: ['hm1'], party: ['cat', 'fox', 'bird'] }, pots: { hp: 999, mp: 1 } }, A);
  check(r._status === 200 && r.ver === v + 1, '저장');
  r = await call('rpg', null, A); check(r.data.reg === 'jungle' && r.data.coins === undefined && r.own.pots.hp === 21 && r.own.pots.mp === 1 && !r.own.items.includes('hm1'), '저장: 진행만 바뀌고, 코인·소품은 무시, 물약은 줄기만', r.own);
  r = await call('rpg/save', { ver: v, data: { reg: 'beach' } }, A); check(r.conflict === true && r.data.reg === 'jungle', '오래된 판 번호로 저장하면 덮어쓰지 않고 서버 기록을 돌려줌');
  // 부활
  r = await call('rpg/spend', { k: 'revive' }, A); check(r.paid === 100, '코인 부활 100');
  // 퀴즈 쪽은 그대로
  r = await call('me', null, A); check(r._status === 200 && r.me.pet === 'fox' && r.me.coins === (await call('rpg', null, A)).coins, '퀴즈 me 와 모험 지갑이 같은 값');
  // 탈퇴하면 모험 기록도 지워짐
  r = await call('delete', { password: 'pw123456' }, A); check(r._status === 200, '탈퇴');
  r = await call('signup', { email: `r${R}@example.com`, password: 'pw123456', nick: '모험' + R.slice(0, 4), pet: 'cat', age14: true, agree: true }); const B = r.token; if (!B) console.log('signup again', JSON.stringify(r));
  r = await call('rpg', null, B); check(r.imported === 0 && JSON.stringify(r.data) === '{}' && r.coins === 0, '같은 이메일로 다시 가입하면 모험 기록이 비어 있음(탈퇴 때 지워짐)', r);
  console.log(fail ? '실패 ' + fail : '모두 통과'); process.exit(fail ? 1 : 0);
})();
