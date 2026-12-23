const { w, d, errs } = require('./base.js');
(async () => {
  await new Promise(r => setTimeout(r, 6000));
  const ox = w.__ox; const b = d.getElementById('bots'); if (b) { b.value = '20'; b.dispatchEvent(new w.Event('input')); }
  d.getElementById('start').click(); ox.setSpeed(1);
  let g = 0; while (ox.phase !== 'answer' && g++ < 20000) ox.step(1 / 30);
  for (let i = 0; i < 45; i++) ox.step(1 / 30);
  const E = ox.ents, occ = ox.occ();
  // put a fox, wolf, penguin with a target right in front (facing +x)
  function setup(sp) {
    const a = E.find(e => e.alive && !e.human && !e._used); a._used = 1; a.sp = sp;
    // find free row: cells (x,y),(x+1,y),(x+2,y),(x+3,y)
    for (let y = 2; y < 12; y++) for (let x = 1; x < 18; x++) { const ok = [0, 1, 2, 3].every(k => occ[y * ox.W + x + k] < 0); if (!ok) continue;
      const t = E.find(e => e.alive && !e.human && !e._used && e !== a); t._used = 1;
      const pl = (e, xx) => { for (const [cx, cy] of [[e.gx, e.gy]]) occ[cy * ox.W + cx] = -1; e.gx = xx; e.gy = y; occ[y * ox.W + xx] = e.id; };
      pl(a, x); pl(t, x + 1); a.fx = 1; a.fy = 0; a.kickCd = 0; a.spitCd = 0; a.spitBan = 0; t.stun = 0; t.spitBan = 0; t.shield = false; return [a, t, x, y]; }
  }
  const out = {};
  let [f, ft, fx] = setup('fox'); ox.skillB(f); for (let i = 0; i < 12; i++) ox.step(1 / 30);
  out.lure = { leash: ft.leashBy === f.id, ban: +ft.spitBan.toFixed(1), lureT: +(ft.lureT || 0).toFixed(1) };
  const before = [ft.gx, ft.gy]; ox.tryMove(f, 0, f.gy > 3 ? -1 : 1); f.moveCd = 0; for (let i = 0; i < 10; i++) ox.step(1 / 30); ox.tryMove(f, 0, f.gy > 3 ? -1 : 1); for (let i = 0; i < 20; i++) ox.step(1 / 30);
  out.lure.moved = [before, [ft.gx, ft.gy]]; out.lure.selfMove = ox.tryMove(ft, -1, 0);
  for (let i = 0; i < 100; i++) ox.step(1 / 30); out.lure.after3s = { leash: ft.leashBy, lureT: ft.lureT };
  let [f2, ft2, x2] = setup('fox'); f2.kickCd = 0; ox.skillA(f2); out.tail = { pushed: ft2.gx - (x2 + 1), stun: ft2.stun > 0, kickT: f2.kickT };
  let [wv, wt, xw] = setup('wolf'); ox.skillB(wv); for (let i = 0; i < 15; i++) ox.step(1 / 30); out.fear = { stun: +wt.stun.toFixed(1), ban: +wt.spitBan.toFixed(1), canMove: ox.tryMove(wt, 0, 1) };
  let [w2, wt2, xw2] = setup('wolf'); ox.skillA(w2); out.bite = { pushed: wt2.gx - (xw2 + 1) };
  let [p, pt_, xp, yp] = setup('penguin'); occ[yp * ox.W + xp + 1] = -1; pt_.gx = xp + 3; occ[yp * ox.W + xp + 3] = pt_.id; ox.skillB(p); for (let i = 0; i < 12; i++) ox.step(1 / 30);
  const sn = ox.chests ? null : null;
  const s = ox.chests.find(c => c.snow); out.snow = { made: !!s, at: s && [s.x - xp, s.y - yp], blocks: s && !ox.tryMove(p, 1, 0) }; for (let i = 0; i < 100; i++) ox.step(1 / 30); out.snow.after3s = ox.chests.filter(c => c.snow).length;
  console.log(JSON.stringify(out)); console.log('errors', errs.slice(0, 6)); process.exit(0);
})();
