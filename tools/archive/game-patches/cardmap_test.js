// 맵 선택 카드·하트 카드·보물상자 3번 시험
const base = require('fs').readFileSync('/home/user/site2/model_test.js', 'utf8').split('(async () => {')[0];
eval(base + `(async () => {
  await new Promise(r => setTimeout(r, 500));
  const ox = w.__ox; const b = d.getElementById('bots'); b.value = '20'; b.dispatchEvent(new w.Event('input'));
  const R = {};
  // 꽝 확률
  let n1 = 0, n2 = 0, N = 200000; for (let i = 0; i < N; i++) { if (ox.drawCard() === 'blank') n1++; if (ox.drawCard(2) === 'blank') n2++; } R.blank = [(n1 / N * 100).toFixed(1), (n2 / N * 100).toFixed(1)];
  let maps = 0; for (let i = 0; i < 20000; i++) if (ox.drawCard() === 'map') maps++; R.mapPct = (maps / 200).toFixed(1);
  d.getElementById('start').click(); ox.setSpeed(1);
  let g = 0; while (!(ox.phase === 'answer' && ox.round === 1) && g++ < 3000) ox.step(1 / 30);
  R.arena0 = ox.arena;
  // 보물상자: 3번 맞아야 열려요
  const c = ox.chests[0]; R.chest = [];
  for (let k = 0; k < 3; k++) { w.eval('chestHit(null, __ox.chests[0])'); R.chest.push(ox.chests[0].open); }
  // 하트 줍기 → 카드
  const e = ox.me; c.x = e.gx; c.y = e.gy; ox.step(1 / 30);
  R.heart = [e.heart, ox.heartCards.length, ox.heartCards[0] && ox.heartCards[0].type, ox.heartCards[0] && ox.heartCards[0].holder === e.id];
  // 다음 문제에 하트 카드 발동: 맵 카드로 바꿔서 시험
  ox.heartCards[0].type = 'map'; ox.heartCards[0].target = ox.CARDS && 2; // desert
  while (ox.round === 1 && g++ < 6000) ox.step(1 / 30);
  R.afterHeart = [ox.round, ox.arena, ox.heartCards.length, d.getElementById('banner').textContent.slice(0, 60)];
  // 1등 맵 카드(봇 경로 포함): pending으로 바로 넣어요
  while (ox.phase !== 'pick' && g++ < 9000) ox.step(1 / 30); ox.heartCards.push({ holder: ox.ents.find(f => f.alive).id, type: 'map', target: 5 });
  while (ox.round === 2 && g++ < 9000) ox.step(1 / 30);
  R.afterPick = [ox.round, ox.arena];
  while (ox.round === 3 && g++ < 12000) ox.step(1 / 30);
  R.persist = [ox.round, ox.arena];
  console.log(JSON.stringify(R)); console.log('errors', errs); process.exit(0);
})();`);
