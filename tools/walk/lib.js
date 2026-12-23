// three r128 + headless-gl viewer for our glb files
const THREE = require('three'); global.THREE = THREE;
const NC = require('@napi-rs/canvas'); const fs = require('fs');
const REPO = '/home/claude/suminjeong-60/alpaca-ox-quiz/';
const H = { alpaca: 1.35, cat: 1.2, bichon: 1.2, bird: 1.15, lizard: 0.95, mole: 1.0, penguin: 1.05, turtle: 0.92, squirrel: 1.15, fox: 1.15, wolf: 1.2, rabbit: 1.3, kangaroo: 1.45, camel: 1.4, snake: 1.2 };
const ALL = ['alpaca','cat','bichon','bird','lizard','mole','penguin','fox','wolf','rabbit','kangaroo','camel','snake','turtle','squirrel'];
async function rgba(buf) { const im = await NC.loadImage(buf); const c = NC.createCanvas(im.width, im.height), g = c.getContext('2d'); g.drawImage(im, 0, 0); return { w: im.width, h: im.height, d: new Uint8Array(g.getImageData(0, 0, im.width, im.height).data) }; }
async function load(sp, file) {
  const b = fs.readFileSync(file || REPO + sp + '-game.glb'), buf = b.buffer.slice(b.byteOffset, b.byteOffset + b.length), dv = new DataView(buf), jl = dv.getUint32(12, true), J = JSON.parse(Buffer.from(buf, 20, jl).toString()), bo = 28 + jl;
  const acc = i => { const a = J.accessors[i], T = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }[a.componentType], n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type], v = J.bufferViews[a.bufferView], o = bo + (v.byteOffset || 0) + (a.byteOffset || 0); return new T(buf.slice(o, o + a.count * n * T.BYTES_PER_ELEMENT)); };
  const geos = J.meshes.map(m => { const p = m.primitives[0], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(acc(p.attributes.POSITION), 3)); g.setAttribute('uv', new THREE.BufferAttribute(acc(p.attributes.TEXCOORD_0), 2)); g.setIndex(new THREE.BufferAttribute(acc(p.indices), 1)); g.setAttribute('skinIndex', new THREE.BufferAttribute(acc(p.attributes.JOINTS_0), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(Float32Array.from(acc(p.attributes.WEIGHTS_0), v => v / 255), 4)); g.setAttribute('normal', new THREE.BufferAttribute(acc(p.attributes.NORMAL), 3)); return g; });
  geos[0].computeBoundingBox(); const bb = geos[0].boundingBox, k = H[sp] / (bb.max.y - bb.min.y), cx = (bb.min.x + bb.max.x) / 2, cz = (bb.min.z + bb.max.z) / 2, y0 = bb.min.y;
  for (const g of geos) { g.translate(-cx, -y0, -cz); g.scale(k, k, k); g.computeBoundingSphere(); }
  const iv = J.bufferViews[J.images[0].bufferView], P = await rgba(Buffer.from(buf, bo + (iv.byteOffset || 0), iv.byteLength));
  const tex = new THREE.DataTexture(P.d, P.w, P.h, THREE.RGBAFormat); tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.needsUpdate = true;
  return { hi: geos[0], lo: geos[1] || geos[0], tex, P, rig: J.asset.extras.rig, J, sp };
}
class View {
  constructor(W, Hh) { this.W = W; this.H = Hh; const gl = this.gl = require('gl')(W, Hh, { preserveDrawingBuffer: true, antialias: true });
    const cv = { width: W, height: Hh, style: {}, addEventListener() {}, removeEventListener() {} }; gl.canvas = cv; this.r = new THREE.WebGLRenderer({ canvas: cv, context: gl, antialias: true }); this.r.setSize(W, Hh, false); this.r.setClearColor(0xdfe8ee, 1);
    this.scene = new THREE.Scene(); this.scene.add(new THREE.HemisphereLight('#ffffff', '#c9b79a', 0.85)); const s = new THREE.DirectionalLight('#ffffff', 0.32); s.position.set(8, 20, 12); this.scene.add(s); }
  px(cam, x = 0, y = 0, w = this.W, h = this.H) { this.r.render(this.scene, cam); const a = new Uint8Array(w * h * 4); this.gl.readPixels(x, y, w, h, this.gl.RGBA, this.gl.UNSIGNED_BYTE, a); const o = new Uint8ClampedArray(w * h * 4); for (let r = 0; r < h; r++) o.set(a.subarray((h - 1 - r) * w * 4, (h - r) * w * 4), r * w * 4); for (let i = 3; i < o.length; i += 4) o[i] = 255; return o; }
}
class Sheet { constructor(cw, ch, nx, ny) { Object.assign(this, { cw, ch }); this.c = NC.createCanvas(cw * nx, ch * ny); this.g = this.c.getContext('2d'); this.g.fillStyle = '#fff'; this.g.fillRect(0, 0, cw * nx, ch * ny); }
  put(px, i, j, label, w = this.cw, h = this.ch) { const c = NC.createCanvas(w, h), g = c.getContext('2d'), d = g.createImageData(w, h); d.data.set(px); g.putImageData(d, 0, 0); this.g.drawImage(c, i * this.cw, j * this.ch, this.cw, this.ch); if (label) { this.g.fillStyle = '#222'; this.g.font = '16px sans-serif'; this.g.fillText(label, i * this.cw + 6, j * this.ch + 18); } }
  save(f) { fs.writeFileSync(f, f.endsWith('jpg') ? this.c.toBuffer('image/jpeg', 90) : this.c.toBuffer('image/png')); } }
function orth(size, dir, cy, asp = 1, cx = 0, cz = 0) { const c = new THREE.OrthographicCamera(-size * asp / 2, size * asp / 2, size / 2, -size / 2, 0.01, 50); c.position.set(cx + dir[0] * 10, cy + dir[1] * 10, cz + dir[2] * 10); c.lookAt(cx, cy, cz); return c; }
module.exports = { THREE, NC, fs, REPO, H, ALL, load, View, Sheet, orth };
