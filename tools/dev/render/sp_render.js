const THREE = require('/home/user/deps/node_modules/three');
const fs = require('fs'), { PNG } = require('/home/user/deps/node_modules/pngjs');
const W = 1000, H = 560;
const gl = require('/home/user/deps/node_modules/gl')(W, H, { antialias: true, preserveDrawingBuffer: true });
const canvas = { width: W, height: H, style: {}, addEventListener() {}, removeEventListener() {} };
Object.defineProperty(gl, 'canvas', { value: canvas });
const renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: true }); renderer.setSize(W, H, false);
const lam = c => new THREE.MeshLambertMaterial({ color: c });
const G = new Function('THREE', 'lam', fs.readFileSync('model_all.js', 'utf8') + fs.readFileSync('hat.js', 'utf8') + '\nreturn { SPECIES_GEO, hatMesh };')(THREE, lam);
const scene = new THREE.Scene(); scene.background = new THREE.Color('#bfe6ff');
scene.add(new THREE.HemisphereLight('#ffffff', '#5f9e45', 0.9));
const sun = new THREE.DirectionalLight('#fff3d6', 0.7); sun.position.set(-20, 40, 25); scene.add(sun);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), lam('#9fd673')); ground.rotation.x = -Math.PI / 2; scene.add(ground);
const order = (process.env.LIST || 'alpaca,cat,bichon,bird,lizard,mole').split(',');
const ry = +(process.env.RY || 0.45), dance = !!process.env.DANCE;
order.forEach((k, i) => {
  const g = G.SPECIES_GEO[k], mat = new THREE.MeshLambertMaterial({ color: '#ffffff', vertexColors: true });
  const root = new THREE.Group(), pose = new THREE.Group();
  pose.add(new THREE.Mesh(g.body, mat)); const legs = new THREE.Mesh(g.legs, mat); legs.position.set(0, g.legP[0], g.legP[1]); pose.add(legs);
  for (const sd of [1, -1]) { const a = new THREE.Mesh(g.arm, mat); a.position.set(g.armP[0] * sd, g.armP[1], g.armP[2]); a.scale.x = sd; if (dance) { a.rotation.x = -1.5; a.rotation.z = sd * 0.4; } pose.add(a); }
  if (process.env.HAT) { const hm = G.hatMesh('crown'); hm.position.set(0, g.hat[0], g.hat[1]); pose.add(hm); }
  if (dance) { const th = -0.8; pose.rotation.x = th; pose.position.set(0, -g.legP[1] * 0 - 0.25 * Math.sin(th), -0.25 + 0.25 * Math.cos(th)); }
  root.add(pose); root.rotation.y = ry; root.position.set((i - (order.length - 1) / 2) * 1.3, 0, 0); scene.add(root);
});
const cam = new THREE.PerspectiveCamera(30, W / H, 0.1, 100);
if (process.env.TOP) { cam.position.set(0, 9, 7); cam.lookAt(0, 0, 0); } else { const z = +(process.env.CZ || (order.length > 3 ? 8.5 : 4.4)); cam.position.set(0, +(process.env.CY || 1.5), z); cam.lookAt(0, +(process.env.LY || 0.5), 0); }
renderer.render(scene, cam);
const px = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
const png = new PNG({ width: W, height: H });
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const s = ((H - 1 - y) * W + x) * 4, d = (y * W + x) * 4; for (let k = 0; k < 3; k++) png.data[d + k] = px[s + k]; png.data[d + 3] = 255; }
fs.writeFileSync(process.env.OUT || 'sp.png', PNG.sync.write(png)); console.log('ok');
