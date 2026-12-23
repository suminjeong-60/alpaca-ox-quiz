// 게임 장면을 jsdom에서 돌리고, three.js 장면 그대로 소프트웨어로 그려 PNG(ppm)로 저장
const { JSDOM } = require('/home/user/deps/node_modules/jsdom'); const fs = require('fs');
const G = '/home/user/site2/', OUT = process.argv[2] || '/home/user/shots', MODE = process.argv[3] || 'all';
let html = fs.readFileSync(G + 'index.html', 'utf8').replace(/<script src="https:[^"]+"><\/script>/g, '').replace('<script src="game.js"></script>', '');
const dom = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://example.test/' });
const w = dom.window, d = w.document, errs = [];
w.addEventListener('error', e => errs.push(e.message)); w.requestAnimationFrame = () => 0;
const WW = +process.argv[4] || 1000, HH = +process.argv[5] || 700; Object.defineProperty(w, 'innerWidth', { value: WW }); Object.defineProperty(w, 'innerHeight', { value: HH });
w.matchMedia = () => ({ matches: false });
const ctx = new Proxy({}, { get: (t, k) => k === 'measureText' ? () => ({ width: 10 }) : (typeof k === 'string' ? (t[k] ?? (() => {})) : undefined), set: (t, k, v) => (t[k] = v, true) });
w.HTMLCanvasElement.prototype.getContext = function () { return ctx; };
w.HTMLImageElement.prototype.decode = function () { return Promise.resolve(); };
w.URL.createObjectURL = () => 'blob:x'; w.URL.revokeObjectURL = () => {};
const Q = JSON.parse(fs.readFileSync(G + 'questions.json', 'utf8'));
w.fetch = async u => u.endsWith('.glb') ? (B => ({ ok: true, arrayBuffer: async () => B.buffer.slice(B.byteOffset, B.byteOffset + B.length) }))(fs.readFileSync(G + u)) : ({ json: async () => Q });
w.eval(fs.readFileSync('/home/user/deps/node_modules/three/build/three.min.js', 'utf8'));
w.eval(`THREE.WebGLRenderer = class { constructor(){ } setPixelRatio(){} setSize(){} render(){} };`);
w.eval(fs.readFileSync(G + 'game.js', 'utf8').replace(/boot\(\);\n\}\s*$/, 'window.__dbg={scene,camera,backdrop};boot();\n}'));
const TEXS = {}; for (const n of ['alpaca', 'cat', 'bichon', 'bird', 'lizard', 'mole']) TEXS[n] = fs.readFileSync('/home/user/model/' + n + '.rgb');
function draw(name) {
  const { scene, camera } = w.__dbg, T = w.THREE; scene.updateMatrixWorld(true); camera.updateMatrixWorld(true);
  const PV = new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements;
  const W = WW, H = HH, zb = new Float32Array(W * H).fill(Infinity), img = new Float32Array(W * H * 3);
  const bg = scene.background; for (let i = 0; i < W * H; i++) { img[i * 3] = bg.r; img[i * 3 + 1] = bg.g; img[i * 3 + 2] = bg.b; }
  const sky = new T.Color('#ffffff'), gnd = new T.Color('#5f9e45'), L = new T.Vector3(-20, 40, 25).normalize(), sunC = new T.Color('#fff3d6');
  const v = new T.Vector3(), n = new T.Vector3(); let tris = 0;
  scene.traverseVisible(o => {
    if (!o.isMesh) return; const m = o.material; if (!m || (m.transparent && m.opacity < 0.05) || m.visible === false) return; const OP = m.transparent ? m.opacity : 1, BG = m.map && m.map.rgb;
    const g = o.geometry, pos = g.attributes.position, nor = g.attributes.normal, col = m.vertexColors && g.attributes.color, uv = g.attributes.uv, idx = g.index;
    const hasTex = m.map && m.map.image && m.map.flipY === false; let TEX = null; if (hasTex) for (const n in TEXS) if (w.__ox.models[n] && w.__ox.models[n].tex === m.map) TEX = TEXS[n]; const nm = new T.Matrix3().getNormalMatrix(o.matrixWorld);
    const N = pos.count, sx = new Float32Array(N), sy = new Float32Array(N), sz = new Float32Array(N), sh = new Float32Array(N * 3);
    const base = m.color || new T.Color(1, 1, 1), em = m.emissive || new T.Color(0, 0, 0), lam = m.isMeshLambertMaterial || m.isMeshStandardMaterial || m.isMeshPhongMaterial;
    for (let i = 0; i < N; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld); const e = PV, x = v.x, y = v.y, z = v.z;
      const cw = e[3] * x + e[7] * y + e[11] * z + e[15]; sx[i] = ((e[0] * x + e[4] * y + e[8] * z + e[12]) / cw * 0.5 + 0.5) * W; sy[i] = (1 - ((e[1] * x + e[5] * y + e[9] * z + e[13]) / cw * 0.5 + 0.5)) * H; sz[i] = cw > 0 ? (e[2] * x + e[6] * y + e[10] * z + e[14]) / cw : 9;
      let li = 1; if (lam && nor) { n.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize(); const hw = n.y * 0.5 + 0.5; li = null; const hr = (sky.r * hw + gnd.r * (1 - hw)) * 0.9, hg = (sky.g * hw + gnd.g * (1 - hw)) * 0.9, hb = (sky.b * hw + gnd.b * (1 - hw)) * 0.9, dd = Math.max(0, n.dot(L)) * 0.7; sh[i * 3] = hr + sunC.r * dd; sh[i * 3 + 1] = hg + sunC.g * dd; sh[i * 3 + 2] = hb + sunC.b * dd; } else { sh[i * 3] = sh[i * 3 + 1] = sh[i * 3 + 2] = lam ? 1.1 : 1; }
    }
    const F = idx ? idx.count / 3 : N / 3;
    for (let f = 0; f < F; f++) {
      const a = idx ? idx.getX(f * 3) : f * 3, b = idx ? idx.getX(f * 3 + 1) : f * 3 + 1, c = idx ? idx.getX(f * 3 + 2) : f * 3 + 2;
      if (sz[a] > 1 || sz[b] > 1 || sz[c] > 1 || sz[a] < -1) continue;
      const ar = (sx[b] - sx[a]) * (sy[c] - sy[a]) - (sx[c] - sx[a]) * (sy[b] - sy[a]); if (Math.abs(ar) < 1e-9) continue; if (m.side !== 2 && (m.side === 1 ? ar < 0 : ar > 0)) continue; tris++;
      const x0 = Math.max(0, Math.floor(Math.min(sx[a], sx[b], sx[c]))), x1 = Math.min(W - 1, Math.ceil(Math.max(sx[a], sx[b], sx[c]))), y0 = Math.max(0, Math.floor(Math.min(sy[a], sy[b], sy[c]))), y1 = Math.min(H - 1, Math.ceil(Math.max(sy[a], sy[b], sy[c])));
      for (let py = y0; py <= y1; py++) for (let px = x0; px <= x1; px++) {
        const X = px + 0.5, Y = py + 0.5; const w0 = ((sx[b] - X) * (sy[c] - Y) - (sx[c] - X) * (sy[b] - Y)) / ar, w1 = ((sx[c] - X) * (sy[a] - Y) - (sx[a] - X) * (sy[c] - Y)) / ar, w2 = 1 - w0 - w1;
        if (w0 < 0 || w1 < 0 || w2 < 0) continue; const z = w0 * sz[a] + w1 * sz[b] + w2 * sz[c], p = py * W + px; if (z >= zb[p]) continue; if (OP >= 1) zb[p] = z;
        let r = base.r, gg = base.g, bb = base.b;
        if (col) { r *= w0 * col.getX(a) + w1 * col.getX(b) + w2 * col.getX(c); gg *= w0 * col.getY(a) + w1 * col.getY(b) + w2 * col.getY(c); bb *= w0 * col.getZ(a) + w1 * col.getZ(b) + w2 * col.getZ(c); }
        if (hasTex && uv && TEX) { const u = w0 * uv.getX(a) + w1 * uv.getX(b) + w2 * uv.getX(c), vv = w0 * uv.getY(a) + w1 * uv.getY(b) + w2 * uv.getY(c); const ti = (Math.min(1023, Math.max(0, vv * 1024 | 0)) * 1024 + Math.min(1023, Math.max(0, u * 1024 | 0))) * 3; r *= TEX[ti] / 255; gg *= TEX[ti + 1] / 255; bb *= TEX[ti + 2] / 255; }
        if (BG && uv) { let u = w0 * uv.getX(a) + w1 * uv.getX(b) + w2 * uv.getX(c), vv = w0 * uv.getY(a) + w1 * uv.getY(b) + w2 * uv.getY(c); u = u * m.map.repeat.x + m.map.offset.x; const ti = ((255 - Math.min(255, Math.max(0, vv * 256 | 0))) * 1024 + Math.min(1023, Math.max(0, u * 1024 | 0))) * 3; img[p * 3] = BG[ti] / 255; img[p * 3 + 1] = BG[ti + 1] / 255; img[p * 3 + 2] = BG[ti + 2] / 255; continue; }
        if (OP < 1) { const k2 = lam ? 1 : 0; const cr = lam ? r * (w0 * sh[a * 3] + w1 * sh[b * 3] + w2 * sh[c * 3]) : r, cg = lam ? gg * (w0 * sh[a * 3 + 1] + w1 * sh[b * 3 + 1] + w2 * sh[c * 3 + 1]) : gg, cb = lam ? bb * (w0 * sh[a * 3 + 2] + w1 * sh[b * 3 + 2] + w2 * sh[c * 3 + 2]) : bb; img[p * 3] = img[p * 3] * (1 - OP) + cr * OP; img[p * 3 + 1] = img[p * 3 + 1] * (1 - OP) + cg * OP; img[p * 3 + 2] = img[p * 3 + 2] * (1 - OP) + cb * OP; continue; }
        img[p * 3] = r * (w0 * sh[a * 3] + w1 * sh[b * 3] + w2 * sh[c * 3]) + em.r; img[p * 3 + 1] = gg * (w0 * sh[a * 3 + 1] + w1 * sh[b * 3 + 1] + w2 * sh[c * 3 + 1]) + em.g; img[p * 3 + 2] = bb * (w0 * sh[a * 3 + 2] + w1 * sh[b * 3 + 2] + w2 * sh[c * 3 + 2]) + em.b;
      }
    }
  });
  const buf = Buffer.alloc(W * H * 3); for (let i = 0; i < W * H * 3; i++) buf[i] = Math.max(0, Math.min(255, img[i] * 255));
  fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(`${OUT}/${name}.ppm`, Buffer.concat([Buffer.from(`P6 ${W} ${H} 255\n`), buf])); console.log(name, 'tris', tris);
}
(async () => {
  await new Promise(r => setTimeout(r, 300)); const ox = w.__ox, T = w.THREE, cam = w.__dbg.camera, bd = w.__dbg.backdrop;
  const setBg = k => { const t = new T.Texture(); t.rgb = fs.readFileSync('/home/user/arena/' + k + '.rgb'); t.repeat.set(-1, 1); t.offset.set(1, 0); bd.material.map = t; bd.material.color.set('#ffffff'); };
  const b = d.getElementById('bots'); b.value = '99'; b.dispatchEvent(new w.Event('input'));
  const only = process.env.ONLY ? process.env.ONLY.split(',') : ['jungle', 'sea', 'desert', 'cave', 'beach', 'gate', 'cyber'];
  for (const A of only) {
    w.__oxArena = A; if (ox.phase === 'result') d.getElementById('toLobby').click();
    d.getElementById('start').click(); setBg(A);
    let g = 0; while (!(ox.phase === 'answer' && ox.round === 1) && g++ < 4000) ox.step(1 / 30);
    const tgt = A === 'gate' || A === 'cyber' ? null : 0; let want = A === 'sea' ? 3.5 : A === 'gate' || A === 'cyber' ? 0 : 1.5;
    if (A === 'gate' || A === 'cyber') { ox.af.grabs.forEach(x => x.done = true); ox.grabOne(A === 'gate' ? 'eagle' : 'claw'); }
    let h = 0; const p0 = ox.pt; while (h++ < 400) { ox.step(1 / 30); if ((A === 'gate' || A === 'cyber') ? ox.ents.some(e => e.fly && e.fly.c && e.fly.t > 1.6) : true) { if (A === 'gate' || A === 'cyber' || h > want * 30) break; } }
    d.getElementById('cam').click(); for (let i = 0; i < 4; i++) ox.step(1 / 30);
    cam.position.set(0, 21, 15); cam.lookAt(0, 0, 0.5); cam.updateMatrixWorld(true); draw(A + '_over');
    cam.position.set(0, 4.5, 16); cam.lookAt(0, 3, -4); cam.updateMatrixWorld(true); draw(A + '_wide');
    d.getElementById('cam').click(); ox.quickFinish && ox.quickFinish(); for (let i = 0; i < 3000 && ox.phase !== 'result'; i++) ox.step(1 / 30);
  }
  console.log('errors', errs); process.exit(0);
})();
