const { w, d, errs } = require('./harness.js');
(async () => {
  await new Promise(r => setTimeout(r, 9000));
  const out = w.eval(`(() => { const R = {}; for (const sp of ['alpaca','cat','bichon','bird','lizard','mole','penguin','fox','wolf','rabbit','kangaroo','camel','snake','turtle','squirrel']) { const ms = makeAlpacaMesh('#ffffff', sp); const F = hatFit(ms); R[sp] = [F.hw, F.earIn, F.earOut, F.earTop - F.y, F.y, ms.G.longEars ? 'L' : ''].map(v => typeof v === 'number' ? +v.toFixed(3) : v).join(' '); } return JSON.stringify(R, null, 0); })()`);
  console.log(out); process.exit(0);
})();
