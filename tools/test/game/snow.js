const { w, d, errs } = require('./base.js');
(async () => {
  await new Promise(r => setTimeout(r, 4000));
  const ox = w.__ox; d.getElementById('start').click(); ox.setSpeed(1);
  let g = 0; while (ox.phase !== 'answer' && g++ < 20000) ox.step(1 / 30);
  const me = ox.me, occ = ox.occ(), W = ox.W;
  for (const e of ox.ents) if (e !== me) { if (occ[e.gy * W + e.gx] === e.id) occ[e.gy * W + e.gx] = -1; e.gx = -50; e.gy = -50; e.alive = false; }
  me.sp = 'penguin'; me.gx = 6; me.gy = 6; me.fx = 0; me.fy = 1; ox.chests.length = 0; me.spitCd = 0; me.spitBan = 0;
  ox.skillB(me); for (let i = 0; i < 10; i++) ox.step(1 / 30);
  const sn = ox.chests.filter(c => c.snow); const out = { made: sn.length, at: sn.map(c => [c.x, c.y]) };
  for (let i = 0; i < 150; i++) ox.step(1 / 30); out.after5s = ox.chests.filter(c => c.snow).length;
  // spit-type skill should not break
  me.sp = 'bichon'; me.spitCd = 0; ox.skillB(me); for (let i = 0; i < 30; i++) ox.step(1 / 30); out.afterSpit = ox.chests.filter(c => c.snow).length;
  me.sp = 'cat'; me.kickCd = 0; me.spitBan = 0; console.log('pre', me.gx, me.gy, me.fx, me.fy, me.kickCd, me.spitBan, me.shell, me.alive, me.fly, ox.phase, JSON.stringify(ox.chests.map(c=>[c.x,c.y,c.snow]))); ox.skillA(me); for (let i = 0; i < 3; i++) ox.step(1 / 30); out.afterPush = ox.chests.filter(c => c.snow).length; out.frozen = me.frozen;
  for (let i = 0; i < 60; i++) ox.step(1 / 30); out.frozen2s = me.frozen; for (let i = 0; i < 40; i++) ox.step(1 / 30); out.frozen3_3s = me.frozen;
  // snapshot size with many snowmen
  for (let k = 0; k < 20; k++) ox.chests.push({ x: k % 24, y: 12 + (k / 24 | 0), hits: 0, open: false, taken: false, shake: 0, drop: 0, id: 9000 + k, rider: -1, snow: 1 });
  const sp = ox.snap(); out.snapCh = sp.ch.length;
  console.log(JSON.stringify(out)); console.log('errors', errs.filter(e => !/toDataURL/.test(e)).slice(0, 5)); process.exit(0);
})();
