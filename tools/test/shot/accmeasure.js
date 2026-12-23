const { w, d, errs } = require('./harness.js');
(async () => {
  await new Promise(r => setTimeout(r, 9000));
  const out = w.eval(`(() => {
    const R = {}; const v = new THREE.Vector3();
    for (const sp of ['alpaca','cat','bichon','bird','lizard','mole','penguin','fox','wolf','rabbit','kangaroo','camel','snake','turtle','squirrel']) {
      const ms = makeAlpacaMesh('#ffffff', sp); ms.root.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(ms.pose.matrixWorld).invert();
      const P = []; (ms.hi || ms.root).traverseVisible(o => { if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return; const pos = o.geometry.attributes.position, sk = o.isSkinnedMesh && o.boneTransform; for (let i = 0; i < pos.count; i += 1) { v.fromBufferAttribute(pos, i); if (sk) o.boneTransform(i, v); v.applyMatrix4(o.matrixWorld).applyMatrix4(inv); P.push([v.x, v.y, v.z]); } });
      const G = ms.G, hz = G.hat[1]; let top = -9; for (const p of P) if (Math.abs(p[0]) < 0.04 && Math.abs(p[2] - hz) < 0.06) top = Math.max(top, p[1]);
      let wmax = 0; for (const p of P) if (Math.abs(p[1] - (top - 0.12)) < 0.02 && Math.abs(p[2] - hz) < 0.25) wmax = Math.max(wmax, Math.abs(p[0]));
      let earIn = 9, earTop = -9, ez0 = 9, ez1 = -9; for (const p of P) if (p[1] > top + 0.04 && Math.abs(p[2] - hz) < 0.35) { earIn = Math.min(earIn, Math.abs(p[0])); earTop = Math.max(earTop, p[1]); ez0 = Math.min(ez0, p[2]); ez1 = Math.max(ez1, p[2]); }
      let maxY = -9; for (const p of P) maxY = Math.max(maxY, p[1]);
      const E = EYES[sp]; R[sp] = { hat: G.hat, top: +top.toFixed(3), halfW: +wmax.toFixed(3), earIn: earIn < 9 ? +earIn.toFixed(3) : null, earTop: +earTop.toFixed(3), earZ: [+ez0.toFixed(2), +ez1.toFixed(2)], maxY: +maxY.toFixed(3), tagY: G.tagY, eyes: E ? E.e.map(e => e.slice(0, 5).concat(e.slice(6)).map(x => +x.toFixed(3))) : null, ball: !!(E && E.ball) };
    }
    return JSON.stringify(R);
  })()`);
  require('fs').writeFileSync('/tmp/accm.json', out); const R = JSON.parse(out);
  for (const k in R) { const r = R[k]; const e = r.eyes && r.eyes[0]; console.log(k.padEnd(9), 'hat', r.hat, 'top', r.top, 'halfW', r.halfW, 'earIn', r.earIn, 'earTop', r.earTop, 'earZ', r.earZ.join(','), 'maxY', r.maxY, 'tag', r.tagY, e ? 'eye x,y,z ' + e.slice(0, 3).join(',') + ' r ' + Math.max(e[3], e[4]) + ' n ' + e.slice(5).join(',') : ''); }
  console.log('errs', errs.slice(0, 3)); process.exit(0);
})();
