const { w, d, errs } = require('./base.js');
(async () => {
  await new Promise(r => setTimeout(r, 4000));
  const ox = w.__ox; d.getElementById('start').click(); ox.setSpeed(1);
  let g = 0; while (ox.phase !== 'answer' && g++ < 20000) ox.step(1 / 30);
  const res = [];
  for (let t = 0; t < 3; t++) {
    ox.startHidden(2); let k = 0; while (ox.hidden && k++ < 4000) ox.step(1 / 30);
    const v = ox.ents.map(e => e.coinG || 0).sort((a, b) => b - a); res.push({ max: v[0], top5: v.slice(0, 5), mean: +(v.reduce((a, b) => a + b, 0) / v.length).toFixed(1), opened: !!(ox.giant || true) });
    for (const e of ox.ents) { e.coinG = 0; e.alive = true; }
  }
  await new Promise(r => setTimeout(r, 0));
  console.log(JSON.stringify(res)); console.log('errors', errs.filter(e => !/toDataURL/.test(e)).slice(0, 5)); process.exit(0);
})();
