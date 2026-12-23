const { w, d, errs, shot } = require('./harness.js');
(async () => {
  await new Promise(r => setTimeout(r, 8000));
  const ox = w.__ox; d.getElementById('start').click(); ox.setSpeed(1);
  for (let i = 0; i < 200; i++) ox.step(1 / 30);
  shot('' + __dirname + '/../out/t0.png'); console.log('phase', ox.phase, 'errs', errs.slice(0, 5)); process.exit(0);
})();
