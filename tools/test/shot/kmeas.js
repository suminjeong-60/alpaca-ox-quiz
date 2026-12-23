const { w, d, errs } = require('./harness.js');
(async () => {
  await new Promise(r => setTimeout(r, 9000));
  const out = w.eval(`(() => { const ms = makeAlpacaMesh('#ffffff', 'kangaroo'); const A = accVerts(ms, 'kangaroo3d'); const n = A.length/3; const R = [];
    for (let z = -0.1; z <= 0.4; z += 0.05) { let t=-9, ex=0; for (let i=0;i<n;i++){ if (Math.abs(A[i*3])<0.04 && Math.abs(A[i*3+2]-z)<0.025) t=Math.max(t,A[i*3+1]); } R.push([+z.toFixed(2), +t.toFixed(3)]); }
    const H = []; for (let y = 1.0; y <= 1.5; y += 0.05) { let x0=9, x1=0; for (let i=0;i<n;i++){ if (Math.abs(A[i*3+1]-y)<0.02 && A[i*3]>0) { x1=Math.max(x1,A[i*3]); } } H.push([+y.toFixed(2), +x1.toFixed(3)]); }
    return JSON.stringify({ top: R, halfw: H, fit: (()=>{ const f = hatFit(ms); return { y: f.y, z: f.z, s: f.s, earIn: f.earIn, earTop: f.earTop, earZ: f.earZ, zf: f.zf }; })() }); })()`);
  console.log(out); process.exit(0);
})();
