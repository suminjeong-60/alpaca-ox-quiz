const { w, d, errs } = require('./base.js');
(async () => {
  await new Promise(r => setTimeout(r, 4000));
  const ox = w.__ox; d.getElementById('start').click(); ox.setSpeed(1);
  let g = 0; while (ox.phase !== 'answer' && g++ < 20000) ox.step(1 / 30);
  const me = ox.me, occ = ox.occ(), W = ox.W, R = {};
  for (const e of ox.ents) if (e !== me) { if (occ[e.gy * W + e.gx] === e.id) occ[e.gy * W + e.gx] = -1; e.gx = -50; e.gy = -50; e.alive = false; }
  for (const sp of ['alpaca','cat','bichon','bird','lizard','mole','penguin','fox','wolf','rabbit','kangaroo','camel','snake','turtle','squirrel']) {
    me.sp = sp; me.gx = 6; me.gy = 6; me.fx = 0; me.fy = 1; me.alive = true; me.under = 0; me.shell = 0; me.fly = null;
    const res = [];
    for (const which of ['A']) {
      ox.chests.length = 0; const c = ox.chestNew(false); if (!c) { res.push('nochest'); continue; }
      const place = () => { const bk = sp === 'alpaca' || sp === 'camel'; const dx = bk ? -me.fx : me.fx, dy = bk ? -me.fy : me.fy; c.x = me.gx + dx; c.y = me.gy + dy; c.open = false; };
      // bird pushes sideways
      let n = 0;
      for (let k = 0; k < 3; k++) { if (sp === 'bird' && which === 'A') { c.x = me.gx + me.fy; c.y = me.gy - me.fx; } else place(); me.kickCd = 0; me.spitCd = 0; me.spitBan = 0; me.skCd = 0; me.bCd = 0; const h0 = c.hits; (which === 'A' ? ox.skillA : ox.skillB)(me); for (let i = 0; i < 3; i++) ox.step(1 / 30); if (ox.phase !== 'answer') res.push('ph:' + ox.phase); n += c.hits - h0; }
      res.push(which + ':' + n + (c.open ? 'open' : ''));
    }
    R[sp] = res.join(' ');
  }
  console.log(JSON.stringify(R, null, 0)); console.log('errors', errs.filter(e => !/toDataURL/.test(e)).slice(0, 5)); process.exit(0);
})();
