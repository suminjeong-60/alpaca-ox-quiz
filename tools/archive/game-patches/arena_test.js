// 경기장 7곳: 효과 판정·칸 겹침·정해진 시간 안에 끝나는지 시험
const base = require('fs').readFileSync('/home/user/site2/model_test.js', 'utf8').split('(async () => {')[0];
eval(base + `(async () => {
  await new Promise(r => setTimeout(r, 500));
  const ox = w.__ox; const b = d.getElementById('bots'); b.value = '99'; b.dispatchEvent(new w.Event('input'));
  const out = {};
  for (const A of ['jungle', 'sea', 'desert', 'cave', 'beach', 'gate', 'cyber']) {
    w.__oxArena = A; if (ox.phase === 'result') { d.getElementById('toLobby') && d.getElementById('toLobby').click(); }
    d.getElementById('start').click(); ox.setSpeed(3);
    const R = { arena: ox.arena, storms: 0, ban: 0, push: 0, slow: 0, warp: 0, grabs: 0, grabFar: 0, landedLate: 0, overlap: 0, spoutLate: 0, rounds: 0, bg: 0 };
    let lastR = 0;
    for (let i = 0; i < 40000 && ox.phase !== 'result' && ox.round <= 6; i++) {
      const before = new Map(ox.ents.map(e => [e, [e.gx, e.gy, e.spitBan, e.slow, !!e.fly]]));
      ox.step(1 / 30);
      if (ox.round !== lastR) { lastR = ox.round; R.rounds++; }
      if (ox.phase === 'answer') { R.storms = Math.max(R.storms, ox.storms.length); const S = ox.af.spout; }
      if (ox.phase === 'judge') for (const e of ox.ents) if (e.fly && e.fly.c) R.landedLate++;
      for (const e of ox.ents) { const p = before.get(e); if (!p || !e.alive) continue;
        if (e.spitBan > p[2] + 1 && (e.banBy === '물기둥' || e.banBy === '오아시스')) R.ban++;
        if (e.banBy === '물기둥' && e.spitBan > p[2] + 1 && (e.gx !== p[0] || e.gy !== p[1])) R.push++;
        if (e.slow > p[3] + 1) R.slow++;
        if (A === 'cave' && Math.abs(e.gx - p[0]) + Math.abs(e.gy - p[1]) > 3 && !e.fly && !p[4] && e.slow > 2.9) R.warp++;
        if (e.fly && e.fly.c && !p[4]) { R.grabs++; const dx = Math.abs(Math.round(e.fly.tx - ox.ents[0].rx + ox.ents[0].rx) ), fx = e.fly.fx, tx = e.fly.tx, fz = e.fly.fz, tz = e.fly.tz; if (Math.abs(tx - fx) > 4.01 || Math.abs(tz - fz) > 4.01) R.grabFar++; }
      }
      if (i % 15 === 0) { const seen = new Map(); for (const e of ox.ents) { if (!e.alive || e.ghost || e.under || e.ride >= 0 || e.rideC) continue; for (let a = 0; a < e.size; a++) for (let c = 0; c < e.size; c++) { const k = (e.gy + c) * ox.W + e.gx + a; if (seen.has(k)) R.overlap++; seen.set(k, e.id); } } }
    }
    R.bg = ox.arena === A ? 1 : 0;
    out[A] = R; ox.quickFinish && ox.quickFinish();
    for (let i = 0; i < 3000 && ox.phase !== 'result'; i++) ox.step(1 / 30);
  }
  for (const k in out) console.log(k, JSON.stringify(out[k]));
  console.log('errors', errs);
  process.exit(0);
})();`);
