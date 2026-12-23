const { w } = require('./harness.js');
(async () => { await new Promise(r => setTimeout(r, 9000));
  for (const sp of (process.env.SP || 'snake').split(',')) { const ms = w.makeAlpacaMesh('#ffffff', sp); ms.sp = sp; const F = w.glassesFit(ms, sp), E = w.EYES[sp];
    const key = Object.keys(w.SPECIES_GEO).find(x => w.SPECIES_GEO[x] === ms.G), V = w.accVerts(ms, key); let rows = [];
    for (let x = 0; x <= 0.3; x += 0.03) { let z = -9; for (let i = 0; i < V.length / 3; i++) if (Math.abs(Math.abs(V[i * 3]) - x) < 0.015 && Math.abs(V[i * 3 + 1] - F.y) < 0.03) z = Math.max(z, V[i * 3 + 2]); rows.push(x.toFixed(2) + ':' + z.toFixed(2)); }
    console.log(sp, JSON.stringify(F), 'eye', JSON.stringify(E.e[0].map(v => +v.toFixed(3))), 'face z at eye height by |x|', rows.join(' ')); }
  process.exit(0); })();
