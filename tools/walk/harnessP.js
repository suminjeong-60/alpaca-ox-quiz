// Real three.js rendering of the game in node: jsdom page + headless-gl (WebGL1) + @napi-rs/canvas for 2D canvases and images
const { JSDOM } = require('/home/user/w/node_modules/jsdom');
const fs = require('fs');
const NC = require('/home/user/w/node_modules/@napi-rs/canvas');

const createGL = require('/home/user/w/node_modules/gl');
const G = process.env.G || '/home/user/w/g/';
const WW = +process.env.WW || 960, HH = +process.env.HH || 600;
let html = fs.readFileSync(G + 'index.html', 'utf8').replace(/<script src="https:[^"]+"><\/script>/g, '').replace(/<script src="(preview\/)?(walk|game|desk|plaza)\.js[^"]*"><\/script>/g, '');
const dom = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://example.test/' });
const w = dom.window, d = w.document, errs = [];
w.addEventListener('error', e => errs.push(e.message));
w.requestAnimationFrame = () => 0;
w.matchMedia = q => ({ matches: false, addEventListener() {} });
Object.defineProperty(w, 'innerWidth', { value: WW }); Object.defineProperty(w, 'innerHeight', { value: HH }); Object.defineProperty(w, 'devicePixelRatio', { value: 1 });
// ---- 2D canvas through napi canvas
const C2 = new WeakMap();
function nc(el) { let o = C2.get(el); const W = el.width || 300, H = el.height || 150; if (!o || o.W !== W || o.H !== H) { const c = NC.createCanvas(W, H); o = { c, g: c.getContext('2d'), W, H }; C2.set(el, o); } return o; }
const NCI = new WeakMap();
function toNC(src) { if (!src) return null; if (src instanceof NC.Canvas || src instanceof NC.Image) return src; const o = C2.get(src); if (o) return o.c; if (src.__rgba) { let c = NCI.get(src); if (!c) { const P = src.__rgba; c = NC.createCanvas(P.w, P.h); const g = c.getContext('2d'), id = g.createImageData(P.w, P.h); id.data.set(P.data); g.putImageData(id, 0, 0); NCI.set(src, c); } return c; } return null; }
function ctx2d(el) {
  return new Proxy({}, {
    get(t, k) { const o = nc(el), g = o.g; if (k === 'canvas') return el; if (k === 'drawImage') return (src, ...a) => { const s2 = toNC(src); if (s2) try { g.drawImage(s2, ...a); } catch (e) {} }; if (k === 'createPattern') return (src, r) => { const s2 = toNC(src); return s2 ? g.createPattern(s2, r) : null; }; const v = g[k]; return typeof v === 'function' ? v.bind(g) : v; },
    set(t, k, v) { const g = nc(el).g; if (k === 'font' && typeof v === 'string') v = v.replace(/Jua,?/, 'Jua,'); try { g[k] = v; } catch (e) {} return true; }
  });
}
// ---- WebGL through headless-gl, with DOM sources converted to pixel arrays
let GL = null; const st = { flip: false, pre: false };
function pix(src) {
  if (src && src.__rgba) return src.__rgba;
  const o = C2.get(src); if (o) return { w: o.W, h: o.H, data: new Uint8Array(o.g.getImageData(0, 0, o.W, o.H).data.buffer.slice(0)) };
  return null;
}
function wrapGL(gl) {
  const fix = x => (x && typeof x === 'object' && x.BYTES_PER_ELEMENT !== undefined && !(x instanceof globalThis[x.constructor.name])) ? new globalThis[x.constructor.name](x.buffer, x.byteOffset, x.length) : (x && typeof x === 'object' && x.constructor && x.constructor.name === 'ArrayBuffer' && !(x instanceof ArrayBuffer)) ? new Uint8Array(x).buffer : x;
  for (const k of Object.getOwnPropertyNames(Object.getPrototypeOf(gl))) { const f = gl[k]; if (typeof f !== 'function' || k === 'constructor') continue; gl[k] = function (...a) { for (let i = 0; i < a.length; i++) a[i] = fix(a[i]); return f.apply(gl, a); }; }
  const tex = gl.texImage2D.bind(gl), sub = gl.texSubImage2D.bind(gl), ps = gl.pixelStorei.bind(gl);
  gl.pixelStorei = (p, v) => { if (p === gl.UNPACK_FLIP_Y_WEBGL) st.flip = !!v; else if (p === gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL) st.pre = !!v; else ps(p, v); };
  const prep = P => { let a = P.data; const w_ = P.w, h_ = P.h; if (st.flip) { const b = new Uint8Array(a.length), r = w_ * 4; for (let y = 0; y < h_; y++) b.set(a.subarray(y * r, y * r + r), (h_ - 1 - y) * r); a = b; } if (st.pre) { a = Uint8Array.from(a); for (let i = 0; i < a.length; i += 4) { const al = a[i + 3] / 255; a[i] *= al; a[i + 1] *= al; a[i + 2] *= al; } } return a; };
  gl.texImage2D = (...A) => { if (A.length === 6) { const P = pix(A[5]); if (!P) return tex(A[0], A[1], A[2], 1, 1, 0, A[3], A[4], new Uint8Array(4)); return tex(A[0], A[1], gl.RGBA, P.w, P.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, prep(P)); } if (A[8] && A[8].BYTES_PER_ELEMENT === undefined) A[8] = null; return tex(...A); };
  gl.texSubImage2D = (...A) => { if (A.length === 7) { const P = pix(A[6]); if (!P) return; return sub(A[0], A[1], A[2], A[3], P.w, P.h, gl.RGBA, gl.UNSIGNED_BYTE, prep(P)); } return sub(...A); };
  return gl;
}
w.HTMLCanvasElement.prototype.getContext = function (k) {
  if (k === '2d') return ctx2d(this);
  if (k === 'webgl' || k === 'experimental-webgl') { if (!GL) { GL = wrapGL(createGL(WW, HH, { preserveDrawingBuffer: true, antialias: false })); try { Object.defineProperty(GL, 'canvas', { value: this, configurable: true }); } catch (e) { GL.canvas = this; } this.width = WW; this.height = HH; } return GL; }
  return null;
};
w.HTMLCanvasElement.prototype.toDataURL = function () { return 'data:,'; };
// ---- images: blobs and files decoded with napi canvas
const BL = new Map(); let bid = 0;
w.URL.createObjectURL = b => { const k = 'blob:x' + (++bid); BL.set(k, b); return k; }; w.URL.revokeObjectURL = () => {};
const OB = w.Blob; w.Blob = class extends OB { constructor(parts, o) { super(parts, o); this.__parts = parts; } };
function decodeBuf(buf) { return new Promise(res => { const im = new NC.Image(); im.onload = () => res(rd(im)); im.onerror = () => res({ w: 1, h: 1, data: new Uint8Array(4) }); im.src = buf; }); }
function rd(im) { const c = NC.createCanvas(im.width, im.height), g = c.getContext('2d'); g.drawImage(im, 0, 0); return { w: im.width, h: im.height, data: new Uint8Array(g.getImageData(0, 0, im.width, im.height).data.buffer.slice(0)) }; }
function partsBuf(p) { return Buffer.concat(p.map(x => Buffer.from(x.constructor.name === 'ArrayBuffer' ? new Uint8Array(x) : x.buffer ? new Uint8Array(x.buffer, x.byteOffset, x.byteLength) : x))); }
function setImg(img, P) { img.__rgba = P; Object.defineProperty(img, 'complete', { value: true, configurable: true }); Object.defineProperty(img, 'width', { value: P.w, configurable: true }); Object.defineProperty(img, 'height', { value: P.h, configurable: true }); Object.defineProperty(img, 'naturalWidth', { value: P.w, configurable: true }); Object.defineProperty(img, 'naturalHeight', { value: P.h, configurable: true }); }
w.Image.prototype.decode = async function () { const b = BL.get(this.src); if (b) setImg(this, await decodeBuf(partsBuf(b.__parts))); };
w.HTMLImageElement.prototype.decode = w.Image.prototype.decode;
const Q = JSON.parse(fs.readFileSync(G + 'questions.json', 'utf8'));
w.fetch = async (u) => { u = String(u).split('?')[0]; if (u.endsWith('questions.json')) return { ok: true, json: async () => Q }; const f = u.includes('walk/') ? G + 'walkm/' + u.split('/').pop() : u.includes('props/') ? G + 'props/' + u.split('/').pop() : G + u.split('/').pop(); if (!fs.existsSync(f)) return { ok: false, status: 404 }; const b = fs.readFileSync(f); return { ok: true, headers: { get: () => b.length }, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length), json: async () => JSON.parse(b) }; };
w.TextDecoder = TextDecoder; w.TextEncoder = TextEncoder;
w.eval(fs.readFileSync('/home/user/w/node_modules/three/build/three.min.js', 'utf8'));
w.THREE.ImageLoader.prototype.load = function (url, onLoad) { const img = d.createElement('img'); const f = G + String(url).split('?')[0].split('/').pop(); if (fs.existsSync(f)) { decodeBuf(fs.readFileSync(f)).then(P => { setImg(img, P); onLoad && onLoad(img); }); } return img; };
if (!process.env.OLD) w.eval(fs.readFileSync(G + 'walk.js', 'utf8')); require('./plzpre.js')(w, fs, G);
try { w.eval(fs.readFileSync(G + 'game.js', 'utf8').replace(/boot\(\);(\s*\}\)?\(?\)?;?\s*)$/, 'window.__cam = camera; window.__rend = renderer; window.__scene = scene; window.__render = render; window.EYES = EYES; window.accVerts = accVerts; window.tieFit = tieFit; window.glassesFit = glassesFit; window.SNK = SNK; window.SPECIES_GEO = SPECIES_GEO; window.hatFit = hatFit; window.__items = { glassesMesh2, hatMesh, tieMesh, HATS, GLASSES, TIES, setHat }; window.__setAng = a => { lobbyAng = a; }; boot();$1')); } catch (e) { errs.push('eval ' + e.message + ' ' + String(e.stack).split('\n').slice(1,4).join(' | ')); }
function shot(file, ent, dist = 0, side = 0) {
  if (ent && dist && w.__rend) { // close-up: same scene, camera moved toward the character
    const T = w.THREE, cam = w.__cam, tg = new T.Vector3(); ent.mesh.root.getWorldPosition(tg); tg.y += (ent.__tgy || 0.45);
    const sp = cam.position.clone(), sq = cam.quaternion.clone(); const dir = sp.clone().sub(tg); dir.y = 0; dir.normalize(); if (side) dir.applyAxisAngle(new T.Vector3(0, 1, 0), side);
    cam.position.copy(tg).addScaledVector(dir, dist); cam.position.y = tg.y + dist * (ent.__hk || 0.55); cam.lookAt(tg); cam.updateMatrixWorld(true);
    w.__rend.render(w.__scene, cam); cam.position.copy(sp); cam.quaternion.copy(sq); cam.updateMatrixWorld(true);
  }
  const gl = GL, px = new Uint8Array(WW * HH * 4); gl.readPixels(0, 0, WW, HH, gl.RGBA, gl.UNSIGNED_BYTE, px);
  const c = NC.createCanvas(WW, HH), g = c.getContext('2d'), id = g.createImageData(WW, HH);
  for (let y = 0; y < HH; y++) id.data.set(px.subarray((HH - 1 - y) * WW * 4, (HH - y) * WW * 4), y * WW * 4);
  for (let i = 3; i < id.data.length; i += 4) id.data[i] = 255;
  g.putImageData(id, 0, 0); fs.writeFileSync(file, c.toBuffer('image/png'));
}
module.exports = { w, d, errs, shot, NC };
