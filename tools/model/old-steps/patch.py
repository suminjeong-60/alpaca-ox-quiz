import sys
p=sys.argv[1]; s=open(p,encoding='utf-8').read()
def rep(a,b,cnt=1):
    global s
    assert s.count(a)==cnt, (a[:60], s.count(a)); s=s.replace(a,b)
rep("const matCache = {};\nfunction makeAlpacaMesh(color, sp = 'alpaca') {\n  const G = SPECIES_GEO[cleanSp(sp)];\n",
"""const matCache = {};
// ---------- 3D 알파카 모델(alpaca-game.glb: 자세한 모양 hi + 가벼운 모양 lo, 텍스처 하나) ----------
// 한 번만 불러와 모든 알파카가 같은 모양·텍스처를 나눠 써요. 못 불러오면 예전 도형 알파카를 그대로 써요.
let alpacaModel = null;
const MODEL_H = 1.35, HI_MAX = 12; // 알파카 키(예전 도형 알파카와 같은 높이), 자세한 모양으로 그릴 가까운 알파카 수
SPECIES_GEO.alpaca3d = { tagY: 1.72, hat: [1.21, 0.08], head: [1.05, 0.21], mouth: 0.77, top: 1.24, sweatW: 2, kickTilt: 0.5 };
async function modelBytes(url) { // 웹사이트는 .glb 그대로, Claude 페이지는 .glb를 못 올려서 같은 내용을 글자(base64)로 바꾼 .txt
  try { const res = await fetch(url); if (res.ok) return await res.arrayBuffer(); } catch (e) {}
  const res = await fetch(url.replace(/\.glb$/, '.b64.txt')); if (!res.ok) throw new Error('model ' + res.status);
  const bin = atob((await res.text()).trim()), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u.buffer;
}
async function loadAlpacaModel(url) {
  const buf = await modelBytes(url), dv = new DataView(buf);
  if (dv.getUint32(0, true) !== 0x46546C67) throw new Error('not glb');
  const jl = dv.getUint32(12, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jl))), bo = 20 + jl + 8;
  const bytes = i => { const v = J.bufferViews[i], o = bo + (v.byteOffset || 0); return buf.slice(o, o + v.byteLength); };
  const acc = i => { const a = J.accessors[i], T = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }[a.componentType], n = { SCALAR: 1, VEC2: 2, VEC3: 3 }[a.type], v = J.bufferViews[a.bufferView], o = bo + (v.byteOffset || 0) + (a.byteOffset || 0); return new T(buf.slice(o, o + a.count * n * T.BYTES_PER_ELEMENT)); };
  const geos = J.meshes.map(m => { const pr = m.primitives[0], g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(acc(pr.attributes.POSITION), 3));
    if (pr.attributes.TEXCOORD_0 != null) g.setAttribute('uv', new THREE.BufferAttribute(acc(pr.attributes.TEXCOORD_0), 2));
    if (pr.indices != null) g.setIndex(new THREE.BufferAttribute(acc(pr.indices), 1));
    if (pr.attributes.NORMAL != null) g.setAttribute('normal', new THREE.BufferAttribute(acc(pr.attributes.NORMAL), 3)); else g.computeVertexNormals();
    return g; });
  // 크기·바닥 높이를 예전 알파카에 맞춰요: 발바닥 y=0, 키 MODEL_H, 몸 가운데가 원점, 얼굴은 +z(앞)
  geos[0].computeBoundingBox(); const bb = geos[0].boundingBox, k = MODEL_H / (bb.max.y - bb.min.y), cx = (bb.min.x + bb.max.x) / 2, cz = (bb.min.z + bb.max.z) / 2;
  for (const g of geos) { g.translate(-cx, -bb.min.y, -cz); g.scale(k, k, k); g.computeBoundingSphere(); }
  const im = J.images[0], blob = new Blob([bytes(im.bufferView)], { type: im.mimeType || 'image/png' });
  const img = new Image(), src = URL.createObjectURL(blob); img.src = src; await img.decode(); URL.revokeObjectURL(src);
  const tex = new THREE.Texture(img); tex.flipY = false; tex.anisotropy = 4; tex.needsUpdate = true;
  return { hi: geos[0], lo: geos[1] || geos[0], tex };
}
function makeAlpacaMesh(color, sp = 'alpaca') {
  if (cleanSp(sp) === 'alpaca' && alpacaModel) return makeModelAlpaca(color);
  const G = SPECIES_GEO[cleanSp(sp)];
""")
rep("  return { root, pose, legs, arms, mat, G, hat: null, bubble: null };\n}\n",
"""  return { root, pose, legs, arms, mat, G, hat: null, bubble: null };
}
function makeModelAlpaca(color) { // 사용자가 만든 3D 알파카: 뼈대가 없어서 몸 전체로 움직여요
  const G = SPECIES_GEO.alpaca3d, root = new THREE.Group(), pose = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color, map: alpacaModel.tex });
  const hi = new THREE.Mesh(alpacaModel.hi, mat), lo = new THREE.Mesh(alpacaModel.lo, mat); lo.visible = false; pose.add(hi, lo);
  const legs = new THREE.Group(); pose.add(legs); // 움직이는 다리가 없어서 빈 자리만
  const arms = [1, -1].map(sd => { const a = new THREE.Group(); a.userData.sd = sd; pose.add(a); return a; });
  const sh = new THREE.Mesh(shadowGeo, shadowMat); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.02; sh.scale.set(1.05, 1.25, 1); root.add(sh);
  root.add(pose); scene.add(root);
  return { root, pose, legs, arms, mat, G, hat: null, bubble: null, hi, lo, model: true };
}
const _lodList = [];
function modelLod() { // 카메라에 가장 가까운 알파카 HI_MAX마리만 자세한 모양, 나머지는 가벼운 모양
  _lodList.length = 0;
  for (const e of ents) { const ms = e.mesh; if (ms && ms.model) { ms.camD = ms.root.visible ? camera.position.distanceToSquared(ms.root.position) : Infinity; _lodList.push(ms); } }
  if (!_lodList.length) return;
  _lodList.sort((a, b) => a.camD - b.camD);
  for (let i = 0; i < _lodList.length; i++) { const ms = _lodList[i], hi = i < HI_MAX && ms.camD < 900; ms.hi.visible = hi; ms.lo.visible = !hi; }
}
""")
# 뒷발차기: 다리 없는 모델은 몸을 더 숙여요
rep("if (sp === 'alpaca') { ms.legs.rotation.x = a * 1.5; ms.pose.rotation.x = a * 0.35; }",
    "if (sp === 'alpaca') { ms.legs.rotation.x = a * 1.5; ms.pose.rotation.x = a * (ms.G.kickTilt || 0.35); }")
# 걷기: 모델 알파카는 몸 전체가 통통
rep("if (e.hop > 0) { e.hop = Math.max(0, e.hop - dt * 7); y += Math.sin((1 - e.hop) * Math.PI) * 0.08; }",
    "if (e.hop > 0) { e.hop = Math.max(0, e.hop - dt * 7); y += Math.sin((1 - e.hop) * Math.PI) * 0.08; }\n    if (ms.model) { const mv = Math.hypot(tx - e.rx, tz - e.rz) > 0.02 && !e.jump && !e.fly && !e.fall; ms.walk = mv ? (ms.walk || 0) + dt * 14 : 0; ms.bob = mv ? Math.abs(Math.sin(ms.walk)) * 0.09 : (ms.bob || 0) * 0.7; y += ms.bob; } // 걷는 동안 몸 전체가 통통")
# 땀방울 위치: 모델 머리가 넓어서 바깥으로
rep("d.position.set(d.userData.sx * (1 + u * 0.4),", "d.position.set(d.userData.sx * (ms.G.sweatW || 1) * (1 + u * 0.4),")
# 렌더 끝에서 LOD
rep("  const sm = 1 - Math.exp(-dt * 3.5); camera.position.lerp(camPos, sm); camLookS.lerp(camLook, sm); camera.lookAt(camLookS);\n  renderer.render(scene, camera);",
    "  const sm = 1 - Math.exp(-dt * 3.5); camera.position.lerp(camPos, sm); camLookS.lerp(camLook, sm); camera.lookAt(camLookS);\n  modelLod();\n  renderer.render(scene, camera);")
# 시작: 문제와 모델을 함께 불러와요(모델은 8초 넘거나 실패하면 도형 알파카)
rep("""  try {
    const res = await fetch('questions.json');
    qs = await res.json();
  } catch (e) { $('loading').textContent = '문제를 불러오지 못했어요. 새로고침해 주세요.'; return; }""",
"""  const modelP = Promise.race([loadAlpacaModel('alpaca-game.glb'), new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 8000))])
    .then(m => { alpacaModel = m; }, err => { alpacaModel = null; console.warn('알파카 모델을 못 불러와서 도형 알파카를 써요', err); });
  try {
    const res = await fetch('questions.json');
    qs = await res.json();
  } catch (e) { $('loading').textContent = '문제를 불러오지 못했어요. 새로고침해 주세요.'; return; }
  await modelP;""")
rep("window.__ox = { makeRoom,", "window.__ox = { get model() { return alpacaModel; }, makeRoom,")
open(p,'w',encoding='utf-8').write(s); print('ok')
