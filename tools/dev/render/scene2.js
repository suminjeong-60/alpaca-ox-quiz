const THREE = require('/home/user/deps/node_modules/three');
const fs = require('fs'), { PNG } = require('/home/user/deps/node_modules/pngjs');
const W = 900, H = 600;
const gl = require('/home/user/deps/node_modules/gl')(W, H, { antialias: true, preserveDrawingBuffer: true });
const canvas = { width: W, height: H, style: {}, addEventListener() {}, removeEventListener() {} };
Object.defineProperty(gl, 'canvas', { value: canvas });
const renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: true }); renderer.setSize(W, H, false);
const lam = c => new THREE.MeshLambertMaterial({ color: c });
const mk = new Function('THREE', 'lam', fs.readFileSync('new_model.js', 'utf8') + fs.readFileSync('hat.js', 'utf8') + '\nreturn { bodyGeo, legGeo, armGeo, hatMesh };')(THREE, lam);
const scene = new THREE.Scene(); scene.background = new THREE.Color('#bfe6ff');
scene.add(new THREE.HemisphereLight('#ffffff', '#5f9e45', 0.9));
const sun = new THREE.DirectionalLight('#fff3d6', 0.7); sun.position.set(-20, 40, 25); scene.add(sun);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), lam('#9fd673')); ground.rotation.x = -Math.PI / 2; scene.add(ground);
const hats = ['crown', 'straw', 'beanie', 'party', 'ribbon', 'none'], cols = ['#ffffff', '#f6c98b', '#c9a27e', '#ff9db5', '#8ecae6', '#b39ddb', '#6d4c41'];
let n = 0;
const GY = process.env.PREVIEW ? [4] : [0,1,2,3,4], GX = process.env.PREVIEW ? 5 : 7;
for (const gy of GY) for (let gx = 0; gx < GX; gx++) {
  const mat = new THREE.MeshPhongMaterial({ color: n === 99 ? '#ffc928' : cols[n % 7], vertexColors: true, shininess: 6, specular: new THREE.Color('#1a1a1a') });
  if (n === 99) mat.emissive.setRGB(0.45, 0.3, 0);
  const g = new THREE.Group(), pose = new THREE.Group();
  pose.add(new THREE.Mesh(mk.bodyGeo, mat)); const legs = new THREE.Mesh(mk.legGeo, mat); legs.position.set(0, 0.29, -0.2); pose.add(legs); const arms = [1, -1].map(sd => { const a = new THREE.Mesh(mk.armGeo, mat); a.position.set(0.15 * sd, 0.42, 0.2); pose.add(a); return [a, sd]; });
  const h = hats[n % 6]; if (h !== 'none') { const hm = mk.hatMesh(h); hm.position.set(0, 1.29, 0.27); pose.add(hm); }
  if (gy === 4 && (process.env.PREVIEW ? gx >= 3 : gx < 4)) { const th = -0.8 + gx * 0.04; pose.rotation.x = th; pose.rotation.z = (gx - 1.5) * 0.18; pose.position.set(0, -0.25 * Math.sin(th) + 0.06, -0.25 + 0.25 * Math.cos(th)); legs.rotation.x = 0.3 * (gx % 2 ? 1 : -1); for (const [a, sd] of arms) { a.rotation.x = -1.5 + Math.sin(gx * 1.3 + (sd > 0 ? 0 : Math.PI)) * 0.45; a.rotation.z = sd * 0.4; } }
  g.add(pose); g.position.set(process.env.PREVIEW ? (gx - 2) * 1.05 : gx - 3, 0, gy - 2); g.rotation.y = process.env.PREVIEW ? [0.5, 0, -0.5, 0.2, -0.2][gx] : (n * 0.7) % 6.28 * (gy % 2); scene.add(g); n++;
}
const cam = new THREE.PerspectiveCamera(50, W / H, 0.1, 100); if (process.env.PREVIEW) { cam.position.set(0, 1.9, 6.3); cam.lookAt(0, 0.65, 2); } else if (process.env.CLOSE) { cam.position.set(-1.5, 1.6, 5.2); cam.lookAt(-1.5, 0.7, 2); } else { cam.position.set(0, 6.5, 7.5); cam.lookAt(0, 0, 0.5); }
renderer.render(scene, cam);
const px = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
const png = new PNG({ width: W, height: H });
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const s = ((H - 1 - y) * W + x) * 4, d = (y * W + x) * 4; for (let k = 0; k < 3; k++) png.data[d + k] = px[s + k]; png.data[d + 3] = 255; }
fs.writeFileSync('scene2.png', PNG.sync.write(png)); console.log('ok');
