// 상점 그림: 만든 3D 물건만 찍어 8열 묶음 그림으로
const { w, d, errs, shot, NC } = require('./harness.js');
const fs = require('fs');
(async () => {
  await new Promise(r => setTimeout(r, 9000));
  const T = w.THREE, I = w.__items, R = w.__rend; if (!I) { console.log('no items', errs); process.exit(1); }
  const sc = new T.Scene(); sc.background = new T.Color('#f3eee5'); sc.add(new T.HemisphereLight('#ffffff', '#bdb6aa', 0.85)); const sun = new T.DirectionalLight('#ffffff', 0.32); sun.position.set(-2, 4, 5); sc.add(sun);
  const cam = new T.PerspectiveCamera(28, 1, 0.05, 50);
  const WW = +process.env.WW || 960, HH = +process.env.HH || 600, S = HH; // square crop from centre
  const out = process.env.OUT || '/tmp/icons/'; fs.mkdirSync(out, { recursive: true });
  const fit = (obj, dir, up = 0) => { const b = new T.Box3().setFromObject(obj), c = b.getCenter(new T.Vector3()), sz = b.getSize(new T.Vector3()); const r = Math.max(sz.x, sz.y, sz.z) * 0.62; const dist = r / Math.tan(14 * Math.PI / 180) * 1.05; cam.position.copy(c).addScaledVector(dir.clone().normalize(), dist); cam.position.y += up * dist; cam.lookAt(c); cam.aspect = WW / HH; cam.updateProjectionMatrix(); };
  const grab = (file) => { R.render(sc, cam); shot('/tmp/_full.png'); };
  const crop = async (file) => { const im = await NC.loadImage('/tmp/_full.png'); const c = NC.createCanvas(224, 224), g = c.getContext('2d'); g.drawImage(im, (WW - S) / 2, 0, S, S, 0, 0, 224, 224); fs.writeFileSync(file, c.toBuffer('image/png')); };
  for (const it of I.HATS) if (it.id !== 'none') I.hatMesh(it.id); await new Promise(r => setTimeout(r, 4000)); // 그림에서 잘라 낸 무늬를 먼저 불러요
  const kinds = (process.env.K || 'gl,hat,ti').split(',');
  for (const k of kinds) {
    const L = k === 'gl' ? I.GLASSES : k === 'hat' ? I.HATS : I.TIES;
    for (const it of L) { if (it.id === 'none') continue;
      let o;
      if (k === 'gl') { o = I.glassesMesh2(it.id, { k: 0.3, y: 0, z: 0, bz: 0.06, yaw: 0.22 }); fit(o, new T.Vector3(0.35, 0.05, 1)); }
      else if (k === 'hat') { o = I.hatMesh(it.id); fit(o, new T.Vector3(0.55, 0.0, 1), 0.45); }
      else { o = I.tieMesh(it.id); o.rotation.x = -0.1; fit(o, new T.Vector3(0.12, 0.1, 1)); }
      sc.add(o); grab(); await crop(out + k + '-' + it.id + '.png'); sc.remove(o);
    }
  }
  console.log('errs', errs.slice(0, 5)); process.exit(0);
})();
