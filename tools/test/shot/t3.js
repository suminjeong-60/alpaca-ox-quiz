const { w, d, errs, shot } = require('./harness.js');
(async () => {
  await new Promise(r => setTimeout(r, 6000));
  const T = w.THREE; const c = d.createElement('canvas'); const gl = c.getContext('webgl');
  const seen = new Set();
  for (const k of Object.getOwnPropertyNames(Object.getPrototypeOf(gl)).concat(Object.keys(gl))) { const f = gl[k]; if (typeof f !== 'function' || k === 'getError') continue; gl[k] = function (...a) { const r = f.apply(gl, a); const e = gl.getError(); if (e && !seen.has(k)) { seen.add(k); console.log('GLERR', k, e, a.slice(0, 4).map(x => typeof x === 'object' ? (x && x.constructor && x.constructor.name) : x)); } return r; }; }
  const r = new T.WebGLRenderer({ canvas: c, context: gl });
  r.setSize(960, 600); const sc = new T.Scene(); sc.background = new T.Color('#ffffff'); const cam = new T.PerspectiveCamera(50, 1.6, 0.1, 100); cam.position.z = 5;
  const m = new T.Mesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ color: '#ff0000' })); sc.add(m);
  r.render(sc, cam); shot('' + __dirname + '/../out/t3.png'); process.exit(0);
})();
