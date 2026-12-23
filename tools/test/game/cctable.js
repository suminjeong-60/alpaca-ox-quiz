const { w, d, errs } = require('./base.js');
(async () => {
  await new Promise(r => setTimeout(r, 6000));
  const ox = w.__ox; const b = d.getElementById('bots'); if (b) { b.value = '30'; b.dispatchEvent(new w.Event('input')); }
  d.getElementById('start').click(); ox.setSpeed(1);
  let g = 0; while (ox.phase !== 'answer' && g++ < 20000) ox.step(1 / 30);
  for (let i = 0; i < 45; i++) ox.step(1 / 30);
  const E = ox.ents, occ = ox.occ();
  for (const e of E) if (!e.human) e.bot = null; // 봇 멈추기
  const st = (n) => { for (let i = 0; i < n; i++) { ox.step(1 / 30); if (ox.phase !== 'answer') break; } };
  function setup(sp, tsp) {
    const a = E.find(e => e.alive && !e.human && !e._used); a._used = 1; a.sp = sp;
    for (let y = 1; y < 14; y++) for (let x = 1; x < 17; x++) { const ok = [0, 1, 2, 3, 4].every(k => occ[y * ox.W + x + k] < 0) && [0,1,2].every(k => occ[(y+1) * ox.W + x + k] < 0); if (!ok) continue;
      const t = E.find(e => e.alive && !e.human && !e._used && e !== a); t._used = 1; if (tsp) t.sp = tsp;
      const pl = (e, xx) => { occ[e.gy * ox.W + e.gx] = -1; e.gx = xx; e.gy = y; occ[y * ox.W + xx] = e.id; };
      pl(a, x); pl(t, x + 1); for (const e of [a, t]) { e.fx = 1; e.fy = 0; e.kickCd = 0; e.spitCd = 0; e.spitBan = 0; e.stun = 0; e.jumpCd = 0; e.shield = false; e.moveCd = 0; }
      return [a, t, x, y]; }
  }
  const out = {};
  for (const sp of ['alpaca','cat','bichon','bird','lizard','mole','penguin','fox','wolf','rabbit','kangaroo','camel','snake','turtle','squirrel']) {
    const r = setup(sp); if (!r) { out[sp] = 'nospace'; continue; } const [a, t] = r; a.alive = true; t.alive = true;
    if (sp === 'mole') { out[sp] = 'B=나오기'; continue; }
    ox.skillB(a); st(8); const ban = +(t.spitBan || 0).toFixed(1), stun = +(t.stun || 0).toFixed(1); const bcd = +(a.spitCd || 0).toFixed(1);
    // 다시 맞혀도 2초를 넘지 않게
    a.spitCd = 0; ox.skillB(a); st(1); const ban2 = +(t.spitBan || 0).toFixed(1);
    a.kickCd = 0; ox.skillA(a); const acd = +(a.kickCd || 0).toFixed(1);
    out[sp] = `B다시 ${bcd}s · A다시 ${acd}s · 맞은쪽 금지 ${ban}s 마비 ${stun}s · 또맞음 ${ban2}s`;
  }
  console.log(JSON.stringify(out, null, 1)); console.log('errors', errs.slice(0, 5)); process.exit(0);
})();
