const { w, d, errs } = require('./harness.js');
(async () => {
  await new Promise(r => setTimeout(r, 9000));
  const ox = w.__ox, out = {};
  for (const sp of (process.env.SP || 'penguin,camel,snake,turtle').split(',')) {
    const e = ox.ents.find(q => !q.human) || ox.ents[1]; const ms = w.makeAlpacaMesh('#ffffff', sp); ms.sp = sp;
    const key = Object.keys(w.SPECIES_GEO || {}).find(x => (w.SPECIES_GEO || {})[x] === ms.G) || 'x';
    const V = w.accVerts ? w.accVerts(ms, key) : null; if (!V) { out[sp] = 'no accVerts'; continue; }
    const rows = []; for (let y = 1.3; y > 0.05; y -= 0.04) { let z = -9, zw = -9; for (let i = 0; i < V.length / 3; i++) { if (Math.abs(V[i * 3 + 1] - y) < 0.02) { if (Math.abs(V[i * 3]) < 0.045) z = Math.max(z, V[i * 3 + 2]); zw = Math.max(zw, V[i * 3 + 2]); } } if (z > -8) rows.push(`${y.toFixed(2)}:${z.toFixed(2)}`); }
    out[sp] = { tie: ms.G._tieFit || w.tieFit && w.tieFit(ms, sp), rows: rows.join(' ') };
  }
  console.log(JSON.stringify(out, null, 1)); process.exit(0);
})();
