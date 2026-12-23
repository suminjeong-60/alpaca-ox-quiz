const { w, d, errs } = require('./harness.js');
(async () => {
  await new Promise(r => setTimeout(r, 9000));
  const out = w.eval(`(() => { const ms = makeAlpacaMesh('#ffffff', 'penguin'); const cols = () => { const a = []; (ms.hi || ms.root).traverse(o => { if (o.isMesh) for (const M of [].concat(o.material)) if (M && M.color) a.push(M.color.getHexString()); }); return a.slice(0, 6).join(','); };
    const e = { mesh: ms, sp: 'penguin', isPlayer: false, gl: 'gm1', ti: 'tb1' }; const before = cols(); setHat(e, 'hm1'); setHat(e, 'hm2'); setHat(e, 'none'); return JSON.stringify({ before, after: cols() }); })()`);
  console.log(out, errs.slice(0, 3)); process.exit(0);
})();
