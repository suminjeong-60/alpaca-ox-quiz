// 히든 스테이지·컨닝페이퍼·부활·AI 알파카 시험
const base = require('fs').readFileSync('/home/user/site2/model_test.js', 'utf8').split('(async () => {')[0];
eval(base + `(async () => {
  await new Promise(r => setTimeout(r, 500));
  const ox = w.__ox; const b = d.getElementById('bots'); b.value = '99'; b.dispatchEvent(new w.Event('input'));
  d.getElementById('start').click(); ox.setSpeed(3);
  const R = { sp: [...new Set(ox.ents.slice(1).map(e => e.sp))] };
  let g = 0, overlap = 0;
  const occCheck = () => { const seen = new Set(); for (const e of ox.ents) { if (!e.alive || e.ghost || e.under || e.ride >= 0 || e.rideC) continue; for (let a = 0; a < e.size; a++) for (let c = 0; c < e.size; c++) { const k = (e.gy + c) * ox.W + e.gx + a; if (seen.has(k)) overlap++; seen.add(k); } } };
  while (!(ox.hidden === 1) && ox.phase !== 'result' && g++ < 40000) ox.step(1 / 30);
  const alive1 = ox.ents.filter(e => e.alive).length; R.h1 = { round: ox.round, alive: alive1, white: ox.hidWhite.size, want: Math.max(1, Math.round(alive1 / 2)) };
  while (ox.hidden === 1 && ox.phase === 'answer' && g++ < 60000) { ox.step(1 / 30); if (g % 10 === 0) occCheck(); }
  R.h1.after = ox.ents.filter(e => e.alive).length; R.h1.onWhite = ox.ents.filter(e => e.alive && ox.hidWhite.has(e.gy * ox.W + e.gx)).length;
  while (ox.round === 4 && ox.phase !== 'result' && g++ < 80000) ox.step(1 / 30);
  R.h1.next = [ox.round, ox.phase, ox.hidden];
  while (!(ox.hidden === 2) && ox.phase !== 'result' && g++ < 200000) ox.step(1 / 30);
  if (ox.hidden === 2) {
    const G = ox.giant; R.h2 = { round: ox.round, alive: ox.ents.filter(e => e.alive).length, box: [G.x, G.y], inBox: ox.ents.filter(e => e.alive && e.gx >= G.x && e.gx < G.x + 9 && e.gy >= G.y && e.gy < G.y + 9).length };
    while (ox.hidden === 2 && ox.phase === 'answer' && g++ < 300000) { ox.step(1 / 30); if (g % 10 === 0) occCheck(); if (ox.giant && ox.giant.open && R.h2.openAt == null) R.h2.openAt = +ox.pt; }
    R.h2.hits = ox.giant ? ox.giant.hits : -1; R.h2.coinXp = ox.ents.reduce((a, e) => a + (e.coinXp || 0), 0); R.h2.collectors = ox.ents.filter(e => e.coinXp).length; R.h2.deadCollectors = 0;
    while (ox.round === 9 && ox.phase !== 'result' && g++ < 320000) ox.step(1 / 30);
    R.h2.next = [ox.round, ox.phase, ox.hidden];
  }
  // 부활: 살아 있는 한 명에게 부활 카드를 쥐여 주고 탈락자 한 명 살리기
  while (ox.phase !== 'answer' && ox.phase !== 'result' && g++ < 340000) ox.step(1 / 30);
  if (ox.phase === 'answer') { const h = ox.ents.find(e => e.alive), dead = ox.ents.find(e => !e.alive); h.ice = 'revive'; const ok = ox.useIce(h, dead); R.revive = [ok, dead.alive, dead.region]; ox.step(1 / 30); }
  // 컨닝페이퍼: 카드 효과
  R.cheatInDeck = !!ox.CARDS.cheat && !!ox.CARDS.revive; let sh = 0; for (let i = 0; i < 50000; i++) if (ox.drawCard(2, 'shield') === 'shield') sh++; R.heartShield = sh;
  while (ox.phase !== 'result' && g++ < 600000) ox.step(1 / 30);
  R.overlap = overlap; R.resXp = (d.getElementById('res').textContent.match(/경험치 \\+[\\d,]+(\\(코인 \\+\\d+\\))?/) || [''])[0];
  console.log(JSON.stringify(R)); console.log('errors', errs); process.exit(0);
})();`);
