const { w, d, errs } = require('./base.js');
(async () => {
  await new Promise(r => setTimeout(r, 6000));
  const ox = w.__ox; const b = d.getElementById('bots'); if (b) { b.value = '99'; b.dispatchEvent(new w.Event('input')); }
  const R = [];
  for (let gi = 0; gi < 3; gi++) {
    d.getElementById('start').click(); ox.setSpeed(3);
    let g = 0; while (ox.round < 2 && g++ < 60000) ox.step(1 / 30);
    while (ox.phase !== 'pick' && g++ < 90000) ox.step(1 / 30);
    // the round winner's card: force a hidden-stage card
    ox.setPending2({ holder: ox.ents.find(e => e.alive).id, type: 'hidden', target: null });
    // force football for this test
    const orig = w.Math.random; let forced = false;
    w.Math.random = () => { if (!forced) { forced = true; return 0.9; } return orig(); };
    while (ox.phase === 'pick' && g++ < 90000) ox.step(1 / 30);
    w.Math.random = orig;
    const H = { hidden: ox.hidden, ball0: ox.ball && [ox.ball.x, ox.ball.y] };
    const alive = ox.ents.filter(e => e.alive), teams = { R: alive.filter(e => e.fbt === 'R').length, B: alive.filter(e => e.fbt === 'B').length };
    let overlap = 0;
    while (ox.hidden === 3 && ox.phase === 'answer' && g++ < 150000) { ox.step(1 / 30); if (ox.ball && ox.occ()[ox.ball.y * ox.W + ox.ball.x] >= 0) overlap++; }
    const end = ox.ball ? [ox.ball.x, ox.ball.y] : null, side = end && (end[0] < ox.FB.mid ? 'O' : 'X'), lose = side === 'O' ? 'R' : 'B';
    const touches = alive.map(e => e.fbTouch || 0).reduce((a, c) => a + c, 0);
    let g2 = 0; while (ox.phase === 'answer' && g2++ < 10) ox.step(1 / 30);
    const after = ox.ents.filter(e => e.alive);
    const out = alive.filter(e => !e.alive);
    R.push({ ...H, teams, end, side, touches, out: out.length, outTeam: [...new Set(out.map(e => e.fbt))], expect: Math.round(teams[lose] / 10), overlap, outTouchMax: Math.max(...out.map(e => e.fbTouch || 0), -1), loserTouchMin: Math.min(...alive.filter(e => e.fbt === lose && e.alive).map(e => e.fbTouch || 0)) });
    while (ox.phase !== 'result' && g++ < 600000) ox.step(1 / 30);
    R[R.length - 1].final = [ox.round, ox.phase];
    const again = d.getElementById('again') || d.getElementById('lobbyBtn'); if (again) again.click(); await new Promise(r => setTimeout(r, 50));
  }
  console.log(JSON.stringify(R, null, 0)); console.log('errors', errs.slice(0, 6));
  process.exit(0);
})();
