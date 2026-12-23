const { w, d, errs } = require('./base.js');
(async () => {
  await new Promise(r => setTimeout(r, 4000));
  const ox = w.__ox; const b = d.getElementById('bots'); if (b) { b.value = '99'; b.dispatchEvent(new w.Event('input')); }
  const R = { games: [] }; let overlapT = 0, badClimb = 0;
  for (let gi = 0; gi < 3; gi++) {
    d.getElementById('start').click(); ox.setSpeed(3);
    let g = 0, overlap = 0;
    const occCheck = () => { const seen = new Set(); for (const e of ox.ents) { if (!e.alive || e.ghost || e.under || e.ride >= 0 || e.rideC) continue; for (let a = 0; a < e.size; a++) for (let c = 0; c < e.size; c++) { const k = (e.gy + c) * ox.W + e.gx + a; if (seen.has(k)) overlap++; seen.add(k); } } };
    while (!(ox.hidden === 1) && ox.phase !== 'result' && g++ < 60000) ox.step(1 / 30);
    if (ox.hidden !== 1) { R.games.push({ noStage: ox.round }); continue; }
    const alive = ox.ents.filter(e => e.alive).length, H1 = { round: ox.round, alive, ice: ox.hidWhite.size, want: alive - Math.round(alive / 10), startOn: ox.ents.filter(e => e.alive && ox.hidWhite.has(e.gy * ox.W + e.gx)).length };
    // 걸어서 얼음에 못 올라가는지: 매 틱 얼음 밖→얼음 칸 이동이 점프 없이 일어나면 기록
    const prev = new Map(ox.ents.map(e => [e.id, [e.gx, e.gy, e.jc || 0]]));
    let jumpsOn = 0, bumps = 0;
    const origJ = ox.jump;
    while (ox.hidden === 1 && ox.phase === 'answer' && g++ < 90000) {
      ox.step(1 / 30); if (g % 5 === 0) occCheck();
      for (const e of ox.ents) { if (!e.alive) continue; const [px, py, pj] = prev.get(e.id); const was = ox.hidWhite.has(py * ox.W + px), now = ox.hidWhite.has(e.gy * ox.W + e.gx);
        if (!was && now) { if ((e.jc || 0) === pj) badClimb++; else jumpsOn++; }
        if ((e.jc || 0) !== pj && px === e.gx && py === e.gy && e.stun > 1.5) bumps++;
        prev.set(e.id, [e.gx, e.gy, e.jc || 0]); }
    }
    H1.onIceEnd = ox.ents.filter(e => e.alive && ox.hidWhite.has(e.gy * ox.W + e.gx)).length; H1.offIceEnd = ox.ents.filter(e => e.alive).length - H1.onIceEnd; H1.jumpsOn = jumpsOn; H1.bumps = bumps;
    // 판정 직후
    let g2 = 0; while (ox.phase === 'answer' && g2++ < 100) ox.step(1/30);
    H1.after = ox.ents.filter(e => e.alive).length; H1.out = alive - H1.after; H1.expectOut = Math.round(alive / 10);
    while (ox.round === 4 && ox.phase !== 'result' && g++ < 120000) ox.step(1 / 30);
    H1.next = [ox.round, ox.phase, ox.hidden];
    while (ox.phase !== 'result' && g++ < 600000) ox.step(1 / 30);
    H1.overlap = overlap; overlapT += overlap; R.games.push(H1);
    const again = [...d.querySelectorAll('button')].find(x => /대기실|다시/.test(x.textContent) && !x.closest('.hide')); if (again) again.click();
    await new Promise(r => setTimeout(r, 50));
  }
  R.badClimb = badClimb; console.log(JSON.stringify(R)); console.log('errors', errs.slice(0, 5)); process.exit(0);
})();
