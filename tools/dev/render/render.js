// usage: node render.js model.js out.png
const THREE = require('/home/user/deps/node_modules/three');
const fs = require('fs'), { PNG } = require('/home/user/deps/node_modules/pngjs');
const W = 900, H = 520;
const gl = require('/home/user/deps/node_modules/gl')(W, H, { antialias: true, preserveDrawingBuffer: true });
const canvas = { width: W, height: H, style: {}, addEventListener() {}, removeEventListener() {}, getContext: () => gl };
Object.defineProperty(gl,'canvas',{value:canvas,configurable:true}); const renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: true });
renderer.setSize(W, H, false);
global.THREE = THREE;
const src = fs.readFileSync(process.argv[2], 'utf8');
const lam = c => new THREE.MeshLambertMaterial({ color: c });
const rnd = (a, b) => a + Math.random() * (b - a);
const mk = new Function('THREE', 'lam', 'rnd', src + '\nreturn { bodyGeo, legGeo, extra: typeof alpacaExtra==="function"?alpacaExtra:null, mat: typeof alpacaMat==="function"?alpacaMat:null };')(THREE, lam, rnd);
const scene = new THREE.Scene(); scene.background = new THREE.Color('#bfe6ff');
scene.add(new THREE.HemisphereLight('#ffffff', '#5f9e45', 0.9));
const sun = new THREE.DirectionalLight('#fff3d6', 0.7); sun.position.set(-20, 40, 25); scene.add(sun);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), lam('#9fd673')); ground.rotation.x = -Math.PI / 2; scene.add(ground);
const colors = ['#ffffff', '#f6c98b', '#c9a27e', '#ff9db5', '#8ecae6'];
const views = [[0, 0], [1.2, 0], [-Math.PI / 2, 0], [Math.PI, 0], [0.6, -0.9]];
views.forEach(([ry, rx], i) => {
  const mat = process.env.PHONG ? new THREE.MeshPhongMaterial({ color: colors[i], vertexColors: true, shininess: 6, specular: new THREE.Color('#1a1a1a') }) : new THREE.MeshLambertMaterial({ color: colors[i], vertexColors: true });
  const g = new THREE.Group(), pose = new THREE.Group();
  pose.add(new THREE.Mesh(mk.bodyGeo, mat)); const legs = new THREE.Mesh(mk.legGeo, mat); legs.position.set(0, 0.29, -0.2); pose.add(legs);
  if (mk.extra) mk.extra(pose);
  pose.rotation.x = rx; if (rx) pose.position.set(0, 0.2, -0.04);
  g.add(pose); g.rotation.y = ry; g.position.set((i - 2) * 1.15, 0, 0); scene.add(g);
});
const cam = new THREE.PerspectiveCamera(32, W / H, 0.1, 100); if (process.env.CLOSE) { cam.position.set(-2.3, 1.5, 2.6); cam.lookAt(-2.3, 0.75, 0); } else { cam.position.set(0, 2.2, 6.2); cam.lookAt(0, 0.6, 0); }
renderer.render(scene, cam);
const px = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
const png = new PNG({ width: W, height: H });
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const s = ((H - 1 - y) * W + x) * 4, d = (y * W + x) * 4; png.data[d] = px[s]; png.data[d + 1] = px[s + 1]; png.data[d + 2] = px[s + 2]; png.data[d + 3] = 255; }
fs.writeFileSync(process.argv[3], PNG.sync.write(png));
console.log('ok');
