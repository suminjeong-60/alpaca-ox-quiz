const { w, d, errs } = require('./base.js');
(async () => {
  await new Promise(r => setTimeout(r, 4000));
  const ox = w.__ox; const b = d.getElementById('bots'); if (b) { b.value = '29'; b.dispatchEvent(new w.Event('input')); }
  d.getElementById('start').click(); ox.setSpeed(3);
  let g = 0; while (ox.phase !== 'answer' && g++ < 20000) ox.step(1 / 30);
  ox.startHidden(1);
  const alive = ox.ents.filter(e => e.alive), ice = ox.hidWhite.size;
  // 절반은 얼려서 못 올라가게
  alive.forEach((e, i) => { if (i % 2) e.frozen = true; });
  while (ox.hidden === 1 && ox.phase === 'answer' && g++ < 30000) ox.step(1 / 30);
  const left = ox.ents.filter(e => e.alive);
  console.log(JSON.stringify({ alive: alive.length, ice, onIceLeft: left.length, allLeftOnIce: left.every(e => ox.hidWhite.has(e.gy * ox.W + e.gx)), out: alive.length - left.length }));
  console.log('errors', errs.slice(0, 5)); process.exit(0);
})();
