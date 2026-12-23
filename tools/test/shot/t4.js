const { w, d, errs, shot } = require('./harness.js');
(async () => {
  await new Promise(r => setTimeout(r, 8000));
  const M = w.__ox.models; for (const k in M) { const t = M[k].tex.image; console.log(k, t && t.__rgba ? [t.__rgba.w, t.__rgba.h, t.__rgba.data.reduce((a,b)=>a+b,0)/t.__rgba.data.length] : 'no rgba', M[k].tintMap && M[k].tintMap.image && !!M[k].tintMap.image.__rgba); break; }
  process.exit(0);
})();
