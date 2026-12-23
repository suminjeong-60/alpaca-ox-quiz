const { JSDOM } = require('/home/user/deps/node_modules/jsdom');
const fs = require('fs'); const G = '/home/user/site/'; const FAIL = process.argv[2] || '';  // e.g. 'cat' -> that model fails to load
let html = fs.readFileSync(G + 'index.html', 'utf8').replace(/<script src="https:[^"]+"><\/script>/g, '').replace('<script src="game.js"></script>', '');
const dom = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://example.test/' });
const w = dom.window, d = w.document, errs = [], warns = [];
w.addEventListener('error', e => errs.push(e.message)); w.console.warn = (...a) => warns.push(a.join(' '));
w.requestAnimationFrame = () => 0; w.matchMedia = () => ({ matches: false });
const ctx = new Proxy({}, { get: (t, k) => k === 'measureText' ? () => ({ width: 10 }) : (typeof k === 'string' ? (t[k] ?? (() => {})) : undefined), set: (t, k, v) => (t[k] = v, true) });
w.HTMLCanvasElement.prototype.getContext = function () { return ctx; };
w.HTMLImageElement.prototype.decode = function () { return Promise.resolve(); };
w.URL.createObjectURL = () => 'blob:x'; w.URL.revokeObjectURL = () => {};
const Q = JSON.parse(fs.readFileSync(G + 'questions.json', 'utf8'));
const TXT = process.argv[3] === 'txt';
w.fetch = async u => {
  if (u.endsWith('.json')) return { json: async () => Q };
  const name = u.replace(/\.(glb|b64\.txt)$/, '');
  if (FAIL && name.startsWith(FAIL)) return { ok: false, status: 404 };
  if (u.endsWith('.b64.txt')) return { ok: true, text: async () => fs.readFileSync(G + u, 'utf8') };
  if (TXT) return { ok: false, status: 404 };
  const B = fs.readFileSync(G + u); return { ok: true, arrayBuffer: async () => B.buffer.slice(B.byteOffset, B.byteOffset + B.length) };
};
w.eval(fs.readFileSync('/home/user/deps/node_modules/three/build/three.min.js', 'utf8'));
w.eval(`THREE.WebGLRenderer = class { constructor(){ } setPixelRatio(){} setSize(){} render(){} };`);
w.eval(fs.readFileSync(G + 'game.js', 'utf8'));
(async () => {
  await new Promise(r => setTimeout(r, 500));
  const ox = w.__ox, M = ox.models;
  console.log('models', Object.keys(M).map(k => `${k}: hi ${M[k].hi.index.count / 3} lo ${M[k].lo.index.count / 3}`).join(' | '), 'warns', warns);
  for (const k of Object.keys(M)) for (const q of ['hi','lo']) { M[k][q].computeBoundingBox(); const b = M[k][q].boundingBox; console.log(' ', k, q, 'bbox', b.min.toArray().map(v => v.toFixed(2)), b.max.toArray().map(v => v.toFixed(2))); }
  const b = d.getElementById('bots'); b.value = '99'; b.dispatchEvent(new w.Event('input'));
  d.getElementById('start').click();
  const by = {}; for (const e of ox.ents) { const s = e.sp; by[s] = by[s] || [0, 0]; by[s][0]++; if (e.mesh.model) by[s][1]++; }
  console.log('species [count, model]', JSON.stringify(by));
  for (const sp of ['cat', 'bichon']) { const L = ox.ents.filter(e => e.sp === sp && e.mesh.model); console.log(sp, 'shared geo', new Set(L.map(e => e.mesh.hi.geometry)).size, 'shared tex', new Set(L.map(e => e.mesh.mat.map)).size, 'G', L[0] && L[0].mesh.G.tagY); }
  let maxHi = 0, steps = 0, minY = 9, bad = 0; ox.setSpeed(3);
  // make every entity use its skills now and then
  for (let i = 0; i < 6000 && ox.phase !== 'result'; i++) { ox.step(1 / 30); steps++;
    const hi = ox.ents.filter(e => e.mesh.model && e.mesh.hi.visible).length; maxHi = Math.max(maxHi, hi);
    if (i % 15 === 0) for (const e of ox.ents) { if (!e.mesh.model || !e.alive || e.fall || e.fly || !e.mesh.root.visible || e.under) continue; if (i % 60 === 0 && !e.isPlayer) { e.kickT = 0.35; } const ms = e.mesh; ms.root.updateMatrixWorld(true); const g = ms.lo.geometry, pa = g.attributes.position, v = new w.THREE.Vector3(); let mn = 9; for (let j = 0; j < pa.count; j += 7) { v.fromBufferAttribute(pa, j).applyMatrix4(ms.lo.matrixWorld); if (v.y < mn) mn = v.y; } minY = Math.min(minY, mn); if (mn < 0.005) bad++; }
    if (i % 600 === 0) console.log('step', i, 'phase', ox.phase, 'round', ox.round, 'alive', ox.ents.filter(e => e.alive).length, 'hi shown', hi);
  }
  console.log('steps', steps, 'maxHi', maxHi, 'lowest foot y', minY.toFixed(3), 'below-ground samples', bad, 'errors', errs);
})();
