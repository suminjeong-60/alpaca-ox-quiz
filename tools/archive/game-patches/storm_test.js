// 땅 줄어들기·먹구름 번개 시험
const base = require('fs').readFileSync('/home/user/site2/model_test.js', 'utf8').split('(async () => {')[0];
eval(base + `(async () => {
  await new Promise(r => setTimeout(r, 500));
  const ox = w.__ox; const b = d.getElementById('bots'); b.value = '99'; b.dispatchEvent(new w.Event('input'));
  d.getElementById('start').click(); ox.setSpeed(3);
  const seen = {}; let shocks = 0, shockMoves = 0, lastR = 0, boxes = {};
  for (let i = 0; i < 30000 && ox.phase !== 'result'; i++) {
    const before = ox.ents.map(e => [e.gx, e.gy, e.shock > 0.2 && e.alive && !e.fly && !e.jump && !e.fall]);
    ox.step(1 / 30);
    ox.ents.forEach((e, k) => { if (before[k][2] && e.shock > 0 && (e.gx !== before[k][0] || e.gy !== before[k][1])) shockMoves++; });
    if (ox.round !== lastR) { lastR = ox.round; }
    if (ox.phase === 'answer') { const n = ox.storms.length; seen[ox.round] = seen[ox.round] || { storms: n, box: ox.fieldBox('O').join(',') + ' / ' + ox.fieldBox('X').join(','), scale: 0, shocked: 0 }; seen[ox.round].scale = +ox.fields.O.grp.scale.x.toFixed(2); }
    for (const e of ox.ents) if (e.shock > 2.95 && !e._c) { e._c = 1; shocks++; if (seen[ox.round]) seen[ox.round].shocked++; } else if (!(e.shock > 0)) e._c = 0;
    // 영역 판정이 줄어든 땅과 맞는지
    if (ox.phase === 'answer' && i % 50 === 0) for (const e of ox.ents) { if (!e.alive || e.size !== 1 || e.ghost || e.under) continue; const [x0, y0, n] = ox.fieldBox('O'); const inO = e.gx >= x0 && e.gx < x0 + n && e.gy >= y0 && e.gy < y0 + n; if (inO !== (e.region === 'O') && e.ride < 0) boxes.bad = (boxes.bad || 0) + 1; }
  }
  for (const r in seen) console.log('round', r, JSON.stringify(seen[r]));
  console.log('shocks', shocks, 'moves while shocked', shockMoves, 'region mismatch', boxes.bad || 0, 'phase', ox.phase, 'alive', ox.ents.filter(e => e.alive).length, 'errors', errs);
})();`);
