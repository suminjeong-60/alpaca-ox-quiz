const { w, d, errs, shot } = require('./harness.js');
(async () => {
  await new Promise(r => setTimeout(r, 8000));
  const T = w.THREE; const c = d.createElement('canvas'); const r = new T.WebGLRenderer({ canvas: c });
  r.setSize(960, 600); const sc = new T.Scene(); sc.background = new T.Color('#ffffff'); const cam = new T.PerspectiveCamera(50, 1.6, 0.1, 100); cam.position.z = 5;
  const m = new T.Mesh(new T.BoxGeometry(1, 1, 1), new T.MeshLambertMaterial({ color: '#ff0000' })); m.rotation.set(0.5, 0.6, 0); sc.add(m); sc.add(new T.HemisphereLight('#fff', '#444', 1));
  r.render(sc, cam); const gl = r.getContext(); console.log('err', gl.getError(), r.info.render, r.info.programs && r.info.programs.length);
  shot('' + __dirname + '/../out/t2.png'); process.exit(0);
})();
