// 레츠고알파카: 알파카 모험 1단계(햇살 해변) 시험판. 게임(game.js)과 따로 돌아가요.
// jeong 12-27: 만들어 보고 괜찮다고 하면 나중에 게임에 합치기. 설계는 docs/rpg-design.md
// 그림은 새로 만들지 않아요(jeong 12-27). 지금 있는 모델·배경과 도형으로 만들고, 그림이 오면 ART 만 바꿔요.
(() => {
'use strict';
window.addEventListener('error', e => { const L = document.getElementById('load'); if (L && !L.classList.contains('hide')) L.textContent = '불러오다 멈췄어요: ' + (e.message || e); });
const $ = id => document.getElementById(id);
const ROOT = location.pathname.includes('/preview/rpg/') ? '../../' : '../';
const VER = '12-27-1';

// ---------- 그림 자리(아스트라 그림이 오면 여기만 바꿔요) ----------
// 파일은 저장소 rpg/art/ 에 넣고 'rpg/art/이름.png' 처럼 적어요. 네 방향 그림은 { f: 정면, l: 왼쪽 보는 옆, r: 오른쪽 보는 옆, b: 뒤 }.
// 비어 있으면(null) 지금처럼 도형·있는 모델로 그려요.
const ART = {
  field: 'arena-beach.jpg',
  caveBg: 'rpg/art/cave-interior.jpg', // 12-27 아스트라 그림(1672×941을 1280×720 jpg로 줄임). 가운데 제단 위에 스핑크스
  sphinx: null,
  crab: null,
  gateClosed: null,
  gateOpen: null,
  boulder: null,
  shop: null,
  board: null,
  pickup: { fan: null, conch: null, star: null, pearl: null },
};

// ---------- 캐릭터와 상성 ----------
const SP = {
  alpaca: ['알파카', '🦙', '힘'], camel: ['낙타', '🐫', '힘'], kangaroo: ['캥거루', '🦘', '힘'], rabbit: ['토끼', '🐰', '힘'],
  turtle: ['거북이', '🐢', '단단'], penguin: ['펭귄', '🐧', '단단'], mole: ['두더지', '🐹', '단단'], lizard: ['도마뱀', '🦎', '단단'],
  cat: ['고양이', '🐱', '재주'], bichon: ['비숑', '🐶', '재주'], fox: ['여우', '🦊', '재주'], wolf: ['늑대', '🐺', '재주'], snake: ['뱀', '🐍', '재주'],
  bird: ['뱁새', '🐦', '날쌤'], squirrel: ['다람쥐', '🐿️', '날쌤'],
};
const BEATS = { 힘: '단단', 단단: '재주', 재주: '날쌤', 날쌤: '힘' };
const MH = { alpaca: 1.35, camel: 1.5, kangaroo: 1.4, turtle: 1.0, mole: 1.0, lizard: 0.95, snake: 1.1 };
const HEARTS = 5, HPM = HEARTS * 20; // 체력은 숫자로(하트 1개 = 20). 꽃게 체력 = clawHp × 20

// ---------- 숫자(설계서 기본값) ----------
const N = {
  dayCap: 600, clawHp: 3, clawCoin: [1, 2], shellRespawn: 40, clawRespawn: 30, boardMax: 3, boardReward: 30,
  qReward: [30, 40, 50], caveFirst: 100, caveAgain: 40, caveAgainGap: 3600, caveNeed: 5,
  readT: 3, ansT: 10, aCd: 0.8, bCd: 3, stunT: 2, speed: 5,
};
// 해변 동굴 첫 클리어 보상 후보(게임의 소품 78개 중 해변 느낌). [id, 이름, 묶음 그림, 칸, 칸 수]
const BEACH_ITEMS = [
  ['hm8', '파나마 밀짚모자', 'items/hats.jpg', 7, 30], ['hw3', '꽃무늬 띠 밀짚 썬캡', 'items/hats.jpg', 17, 30],
  ['hw8', '꽃 장식 밀짚 보터', 'items/hats.jpg', 22, 30], ['hw12', '챙 넓은 밀짚 모자', 'items/hats.jpg', 26, 30],
  ['hm4', '베이지 벙거지', 'items/hats.jpg', 3, 30], ['hw4', '하늘 잎무늬 벙거지', 'items/hats.jpg', 18, 30],
  ['gm9', '파란 거울 보잉 선글라스', 'items/glasses.jpg', 8, 33], ['gm13', '주황 스포츠 고글', 'items/glasses.jpg', 12, 33],
  ['gw4', '빨간 고양이눈 선글라스', 'items/glasses.jpg', 18, 33], ['tb4', '하늘 별 나비넥타이', 'items/ties.jpg', 3, 15],
];
// 줍는 물건: 이름, 그림 대신 쓰는 모양 색, 상점 값, 나오는 비율
const PICK = { fan: ['부채 조개', 0xffa8c5, 2, 0.5], conch: ['소라', 0xffa94d, 3, 0.25], star: ['불가사리', 0xffd43b, 4, 0.18], pearl: ['진주조개', 0xf8f9fa, 8, 0.07] };
const PICK_I = { fan: '🐚', conch: '🐌', star: '⭐', pearl: '🦪' };
const QUESTS = [
  { t: '부채 조개 5개 모아 오기', d: '모래밭에 있는 분홍 부채 조개 5개를 주워 와 주세요.' },
  { t: '꽃게 6마리 혼내 주기', d: '해변을 어지럽히는 꽃게 6마리를 혼내 주세요. 꽃게는 단단해서 힘 캐릭터가 2배로 세요.' },
  { t: '동굴 바위 밀기', d: '북쪽 동굴 입구를 막은 큰 바위를 밀어 주세요. 힘 캐릭터만 밀 수 있어요.' },
];

// ---------- 저장(이 기기에만, 게임과 다른 칸) ----------
const LS = 'alpacaRPG.v1';
const today = () => { const d = new Date(Date.now() + 9 * 3600e3); return d.toISOString().slice(0, 10); };
let S = {};
try { S = JSON.parse(localStorage.getItem(LS)) || {}; } catch (e) { S = {}; }
S = Object.assign({ party: [], coins: 0, bag: { fan: 0, conch: 0, star: 0, pearl: 0 }, bd: { day: '', done: 0, cur: null, n: 0 }, qi: 0, qa: 0, qShell: 0, qKill: 0, boulder: 0, caveClear: 0, caveLast: 0, items: [], day: '', dayCoins: 0 }, S);
const bagN = () => Object.values(S.bag).reduce((a, b) => a + b, 0);
const save = () => { try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) {} };
function addCoin(n, grind) {
  if (grind) { if (S.day !== today()) { S.day = today(); S.dayCoins = 0; } const left = Math.max(0, N.dayCap - S.dayCoins); n = Math.min(n, left); S.dayCoins += n; if (!n) { toast('오늘 노가다 코인을 다 모았어요(하루 ' + N.dayCap + '개)'); return 0; } }
  S.coins += n; save(); hud(); return n;
}

// ---------- 화면 ----------
let renderer, scene, cam, clock;
const W3 = window.THREE;
function setup3d() {
  renderer = new W3.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setSize(innerWidth, innerHeight);
  document.body.prepend(renderer.domElement);
  scene = new W3.Scene();
  cam = new W3.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 400);
  scene.add(new W3.HemisphereLight(0xffffff, 0xb89a62, 0.62));
  const sun = new W3.DirectionalLight(0xffffff, 0.55); sun.position.set(20, 40, 15); scene.add(sun);
  clock = new W3.Clock();
  addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); });
}
const texCache = {};
function tex(url) { if (!url) return null; if (texCache[url]) return texCache[url]; const t = new W3.TextureLoader().load(ROOT + url + '?v=' + VER); texCache[url] = t; return t; }

// 그림 자리: 그림이 있으면 화면을 보는 판(스프라이트), 네 방향이면 보는 쪽에 맞춰 바꿔요
function artObj(slot, h) {
  const urls = typeof slot === 'string' ? { f: slot } : slot, mats = {};
  const g = new W3.Group(), spr = new W3.Sprite(); spr.center.set(0.5, 0); spr.scale.set(h, h, 1); g.add(spr);
  for (const k in urls) if (urls[k]) mats[k] = new W3.SpriteMaterial({ map: new W3.TextureLoader().load(ROOT + urls[k], t => { if (spr.material === mats[k] && t.image) spr.scale.x = h * t.image.width / t.image.height; }), transparent: true });
  spr.material = mats.f || Object.values(mats)[0]; g.userData.dir = mats; g.userData.spr = spr; g.userData.h = h; return g;
}
function faceArt(g, ry) {
  const d = g.userData.dir; if (!d) return; const a = ((ry % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const k = a < Math.PI / 4 || a > Math.PI * 7 / 4 ? 'f' : a < Math.PI * 3 / 4 ? 'r' : a < Math.PI * 5 / 4 ? 'b' : 'l', m = d[k] || d.f;
  if (m && g.userData.spr.material !== m) { const sp = g.userData.spr; sp.material = m; const im = m.map && m.map.image; if (im && im.width) sp.scale.x = g.userData.h * im.width / im.height; }
}
const artOr = (slot, h, fb) => slot ? artObj(slot, h) : fb();

// ---------- 모델 불러오기(없으면 도형) ----------
const models = {};
function loadGlb(url) {
  return new Promise(res => {
    setTimeout(() => res(null), 15000);
    if (!W3.GLTFLoader) return res(null);
    try { new W3.GLTFLoader().load(ROOT + url, g => res(g.scene), undefined, () => res(null)); } catch (e) { res(null); }
  });
}
// 걷는 뼈대가 든 게임 모델(walk/*.glb)을 게임과 같은 방법으로 읽어요. 걷기는 ../walk.js(OXWalk)가 맡아요
const WH = { alpaca: 1.35, cat: 1.2, bichon: 1.2, bird: 1.15, lizard: 0.95, mole: 1.0, penguin: 1.05, turtle: 0.92, squirrel: 1.15, fox: 1.15, wolf: 1.2, rabbit: 1.3, kangaroo: 1.45, camel: 1.4, snake: 1.2 };
async function loadRig(k) {
  const res = await fetch(ROOT + 'walk/' + k + '-game.glb?v=1224-1150'); if (!res.ok) throw new Error('walk ' + res.status);
  const buf = await res.arrayBuffer(), dv = new DataView(buf); if (dv.getUint32(0, true) !== 0x46546C67) throw new Error('not glb');
  const jl = dv.getUint32(12, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jl))), bo = 20 + jl + 8;
  const view = i => { const v = J.bufferViews[i], o = bo + (v.byteOffset || 0); return buf.slice(o, o + v.byteLength); };
  const acc = i => { const a = J.accessors[i], TT = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }[a.componentType], n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type], v = J.bufferViews[a.bufferView], o = bo + (v.byteOffset || 0) + (a.byteOffset || 0); return new TT(buf.slice(o, o + a.count * n * TT.BYTES_PER_ELEMENT)); };
  const geos = J.meshes.map(m => { const pr = m.primitives[0], A = pr.attributes, g = new W3.BufferGeometry();
    g.setAttribute('position', new W3.BufferAttribute(acc(A.POSITION), 3)); if (A.TEXCOORD_0 != null) g.setAttribute('uv', new W3.BufferAttribute(acc(A.TEXCOORD_0), 2)); if (pr.indices != null) g.setIndex(new W3.BufferAttribute(acc(pr.indices), 1));
    if (A.JOINTS_0 != null && A.WEIGHTS_0 != null) { g.setAttribute('skinIndex', new W3.BufferAttribute(acc(A.JOINTS_0), 4)); g.setAttribute('skinWeight', new W3.BufferAttribute(Float32Array.from(acc(A.WEIGHTS_0), v => v / 255), 4)); }
    if (A.COLOR_0 != null) { const c = acc(A.COLOR_0), n = J.accessors[A.COLOR_0].type === 'VEC4' ? 4 : 3, d = c instanceof Uint8Array ? 255 : c instanceof Uint16Array ? 65535 : 1, f = new Float32Array(c.length / n * 3); for (let i = 0, j = 0; i < c.length; i += n) { f[j++] = c[i] / d; f[j++] = c[i + 1] / d; f[j++] = c[i + 2] / d; } g.setAttribute('color', new W3.BufferAttribute(f, 3)); }
    if (A.NORMAL != null) g.setAttribute('normal', new W3.BufferAttribute(acc(A.NORMAL), 3)); else g.computeVertexNormals(); return g; });
  geos[0].computeBoundingBox(); const bb = geos[0].boundingBox, H = WH[k] || 1.2, sc = H / (bb.max.y - bb.min.y), cx = (bb.min.x + bb.max.x) / 2, cz = (bb.min.z + bb.max.z) / 2, y0 = bb.min.y;
  for (const g of geos) { g.translate(-cx, -y0, -cz); g.scale(sc, sc, sc); g.computeBoundingSphere(); }
  const im = J.images[0], url = URL.createObjectURL(new Blob([view(im.bufferView)], { type: im.mimeType || 'image/png' }));
  const img = await new Promise((ok, no) => new W3.ImageLoader().load(url, ok, undefined, no)); URL.revokeObjectURL(url);
  const tex = new W3.Texture(img); tex.flipY = false; tex.encoding = W3.sRGBEncoding; tex.needsUpdate = true;
  const rig = J.asset && J.asset.extras && J.asset.extras.rig && geos[0].getAttribute('skinIndex') ? J.asset.extras.rig : null;
  return { rigged: true, hi: geos[0], lo: k === 'bichon' ? geos[0] : (geos[1] || geos[0]), tex, rig, H };
}
async function loadSp(k) {
  if (models[k] !== undefined) return models[k];
  if (window.OXWalk) { try { models[k] = await loadRig(k); return models[k]; } catch (e) {} }
  const g = await loadGlb('walk/' + k + '-game.glb?v=1224-1150');
  let m = null;
  if (g) { g.traverse(o => { if (o.isMesh && (o.name === 'lo' || !m)) m = o; }); }
  models[k] = m; return m;
}
function makeChar(k, tint) {
  const grp = new W3.Group(), H = MH[k] || 1.2, src = models[k];
  if (src && src.rigged) {
    const mat = new W3.MeshLambertMaterial({ map: src.tex, skinning: !!src.rig, vertexColors: !!src.lo.getAttribute('color'), color: tint ? new W3.Color(tint) : 0xffffff }), pose = new W3.Group(), inner = new W3.Group();
    let mesh, bones = null;
    if (src.rig) { mesh = new W3.SkinnedMesh(src.hi, mat); bones = [new W3.Bone()]; const inv = [new W3.Matrix4()];
      for (let i = 1; i < src.rig.pivots.length; i++) { const q = src.rig.pivots[i], b = new W3.Bone(); b.position.set(q[0], q[1], q[2]); b.userData.y0 = q[1]; bones[0].add(b); bones.push(b); inv.push(new W3.Matrix4().makeTranslation(-q[0], -q[1], -q[2])); }
      const WB = OXWalk.bones(src.rig); if (WB) { bones = WB.bones; inv.length = 0; inv.push(...WB.inv); }
      pose.add(bones[0]); mesh.bind(new W3.Skeleton(bones, inv), new W3.Matrix4()); }
    else mesh = new W3.Mesh(src.hi, mat);
    pose.add(mesh); inner.add(pose); inner.scale.setScalar(k === 'snake' ? 1 : H / src.H); grp.add(inner);
    const ms = { root: inner, pose, bones: bones || [], sp: k, mat, hi: mesh }; if (src.rig) OXWalk.setup(ms, src.rig); grp.userData.ms = ms;
    if (k === 'snake' && src.rig && window.OXSnake) { const lo = new W3.SkinnedMesh(src.lo, mat); lo.bind(mesh.skeleton, new W3.Matrix4()); lo.visible = false; pose.add(lo); ms.lo = lo; ms.root = grp; OXSnake.setup(ms, src); }
  } else if (src) {
    // 게임처럼 빛을 받는 무광 재질로(모델의 금속 재질은 빛이 없으면 까맣게 보여요)
    const sm = src.material || {}, mat = new W3.MeshLambertMaterial({ map: sm.map || null, vertexColors: !!(src.geometry.attributes.color), color: tint ? new W3.Color(tint) : 0xffffff });
    const m = new W3.Mesh(src.geometry, mat);
    m.geometry.computeBoundingBox(); const bb = m.geometry.boundingBox, h = (bb.max.y - bb.min.y) || 1, s = H / h;
    m.scale.setScalar(s); m.position.y = -bb.min.y * s; grp.add(m);
  } else {
    const c = tint || '#f6ead7', body = new W3.Mesh(new W3.SphereGeometry(0.45, 16, 12), new W3.MeshLambertMaterial({ color: c }));
    body.position.y = 0.5; grp.add(body);
    const head = new W3.Mesh(new W3.SphereGeometry(0.28, 14, 10), body.material); head.position.set(0, 0.95, 0.25); grp.add(head);
  }
  return grp;
}

// ---------- 머리 위 데미지 숫자와 체력 막대(그림 판) ----------
const pops = [];
function popNum(x, y, z, n, kind) {
  const big = kind === 'big', cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const c = cv.getContext('2d'), fs = big ? 84 : 64; if (!c || !c.createLinearGradient || !scene) return;
  c.font = `900 ${fs}px system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  const col = kind === 'me' ? ['#e599f7', '#9c36b5', '#2b0a3d'] : big ? ['#ffe066', '#f03e3e', '#3b0a0a'] : ['#fff3bf', '#fd7e14', '#3d2300'];
  const g = c.createLinearGradient(0, 64 - fs / 2, 0, 64 + fs / 2); if (!g) return; g.addColorStop(0, col[0]); g.addColorStop(1, col[1]);
  const t = String(n); c.lineWidth = 12; c.strokeStyle = col[2]; c.strokeText(t, 128, 66); c.fillStyle = g; c.fillText(t, 128, 66);
  if (big) { c.font = '900 30px system-ui, sans-serif'; c.lineWidth = 7; c.strokeText('×2', 210, 30); c.fillStyle = '#fff'; c.fillText('×2', 210, 30); }
  const sp = new W3.Sprite(new W3.SpriteMaterial({ map: new W3.CanvasTexture(cv), depthTest: false, transparent: true })); sp.renderOrder = 999;
  const k = big ? 0.78 : 0.56; sp.scale.set(k * 2, k, 1); sp.position.set(x + (Math.random() - 0.5) * 0.5, y, z); scene.add(sp); pops.push({ sp, t: 0, k, y });
}
function popStep(dt) {
  for (let i = pops.length - 1; i >= 0; i--) { const p = pops[i]; p.t += dt; const u = p.t;
    p.sp.position.y = p.y + 1.3 * (1 - Math.pow(1 - Math.min(1, u / 0.8), 2)); const b = u < 0.12 ? 1.35 - u * 2.9 : 1; p.sp.scale.set(p.k * 2 * b, p.k * b, 1);
    p.sp.material.opacity = u < 0.6 ? 1 : Math.max(0, 1 - (u - 0.6) / 0.35);
    if (u > 0.95) { scene.remove(p.sp); p.sp.material.map.dispose(); p.sp.material.dispose(); pops.splice(i, 1); } }
}
function hpBar(w) {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 20; const c = cv.getContext('2d'), tx = new W3.CanvasTexture(cv); if (!c || !c.fillRect) { const o = new W3.Object3D(); o.userData.set = () => {}; return o; }
  const sp = new W3.Sprite(new W3.SpriteMaterial({ map: tx, depthTest: false, transparent: true })); sp.renderOrder = 998; sp.scale.set(w, w * 20 / 128, 1);
  let last = -1; sp.userData.set = (f, col) => { f = Math.max(0, Math.min(1, f)); if (Math.abs(f - last) < 0.004) return; last = f;
    c.clearRect(0, 0, 128, 20); c.fillStyle = '#2b2540'; c.fillRect(0, 0, 128, 20); c.fillStyle = '#ffffff33'; c.fillRect(3, 3, 122, 14);
    c.fillStyle = col || (f > 0.5 ? '#51cf66' : f > 0.25 ? '#fcc419' : '#ff6b6b'); c.fillRect(3, 3, Math.round(122 * f), 14); c.fillStyle = '#ffffff55'; c.fillRect(3, 3, Math.round(122 * f), 5); tx.needsUpdate = true; };
  return sp;
}
const myTop = () => (MH[curK()] || 1.2) * (mode === 'cave' ? (cave.big || 1) : 1) + 0.55;

// 카메라와 내 캐릭터 사이를 가리는 나무·언덕·덤불은 반투명하게(가린 동안만)
const ray = new W3.Raycaster(), _fv = new W3.Vector3(); let fadeT = 0;
function fadeStep(dt) {
  if (!world.fade.length || !me.grp || !cam) return;
  fadeT -= dt; if (fadeT <= 0 && mode === 'field') { fadeT = 0.12; const hit = new Set();
    for (const hy of [0.4, 1.1]) { _fv.set(me.grp.position.x, hy, me.grp.position.z).sub(cam.position); const d = _fv.length(); ray.set(cam.position, _fv.normalize()); ray.far = d - 0.5;
      for (const h of ray.intersectObjects(world.fade, true)) { let o = h.object; while (o && !world.fade.includes(o)) o = o.parent; if (o) hit.add(o); } }
    for (const o of world.fade) o.userData.fadeTo = hit.has(o) ? 0.3 : 1; }
  for (const o of world.fade) { const to = mode === 'field' ? (o.userData.fadeTo || 1) : 1, cur = o.userData.op == null ? 1 : o.userData.op; if (Math.abs(to - cur) < 0.01 && (cur === 1 || cur === to)) continue;
    const nv = cur + (to - cur) * Math.min(1, dt * 8), v = Math.abs(nv - to) < 0.01 ? to : nv; o.userData.op = v;
    if (!o.userData.own) { o.userData.own = 1; o.traverse(m => { if (m.isMesh) m.material = Array.isArray(m.material) ? m.material.map(x => x.clone()) : m.material.clone(); }); }
    o.traverse(m => { if (!m.isMesh) return; for (const x of [].concat(m.material)) { x.transparent = v < 1; x.opacity = v; x.depthWrite = v >= 1; } }); }
}

// ---------- 세계(햇살 해변) ----------
const world = { fade: [], group: null, claws: [], shells: [], boulder: null, chief: null, gate: null, deco: [] };
const R = 42;
// 카메라가 늘 북쪽(-z)을 보니 마을·동굴은 플레이어보다 북쪽에 두어야 잘 보여요
const CHIEF = { x: -22, z: 2 }, SHOP = { x: -24.3, z: -2 }, BOARD = { x: -19.5, z: -1.5 }, GATE = { x: 0, z: -36 }, BOULDER0 = { x: 0, z: -32 };
const rnd = (a, b) => a + Math.random() * (b - a);
function buildField(clawModel, bushModel, treeModel, hillModels) {
  const g = new W3.Group(); world.group = g; scene.add(g);
  scene.background = tex(ART.field) || new W3.Color(0x9fdcff);
  const sand = new W3.Mesh(new W3.CircleGeometry(R + 6, 48), new W3.MeshLambertMaterial({ color: 0xe2bf7e }));
  sand.rotation.x = -Math.PI / 2; g.add(sand);
  const sea = new W3.Mesh(new W3.PlaneGeometry(300, 120), new W3.MeshLambertMaterial({ color: 0x4dabf7, transparent: true, opacity: 0.92 }));
  sea.rotation.x = -Math.PI / 2; sea.position.set(0, 0.02, 92); g.add(sea); world.sea = sea;
  const wet = new W3.Mesh(new W3.PlaneGeometry(300, 6), new W3.MeshLambertMaterial({ color: 0xc9a466 }));
  wet.rotation.x = -Math.PI / 2; wet.position.set(0, 0.015, 32 + 3); g.add(wet);
  // 마을: 상점(왼쪽)과 의뢰판(오른쪽). ART.shop·ART.board 가 오면 그림으로
  const SHM = !ART.shop && MD('shop'); if (SHM) SHM.g.scale.setScalar(1.1);
  const shop = SHM ? SHM.g : artOr(ART.shop, 4.5, () => { const q = new W3.Group();
    const hut = new W3.Mesh(new W3.CylinderGeometry(2.2, 2.2, 2, 10), new W3.MeshLambertMaterial({ color: 0xfff3d6 })); hut.position.y = 1; q.add(hut);
    const roof = new W3.Mesh(new W3.ConeGeometry(3, 1.8, 10), new W3.MeshLambertMaterial({ color: 0xff8787 })); roof.position.y = 2.9; q.add(roof);
    const door = new W3.Mesh(new W3.PlaneGeometry(1, 1.4), new W3.MeshLambertMaterial({ color: 0x8a5a2b })); door.position.set(0, 0.7, 2.21); q.add(door);
    const sg = signTex('상점', '#c92a2a', '#fff5f5'); sg.position.set(0, 1.75, 2.24); q.add(sg); return q; });
  shop.position.set(SHOP.x, 0, SHOP.z - 2.5); g.add(shop); world.shop = shop; faceArt(shop, 0);
  const BDM = !ART.board && MD('quest-board'); if (BDM) BDM.g.scale.setScalar(1.05);
  const board = BDM ? BDM.g : artOr(ART.board, 2.6, () => { const q = new W3.Group(), wood = new W3.MeshLambertMaterial({ color: 0xa9743b });
    for (const sx of [-0.8, 0.8]) { const leg = new W3.Mesh(new W3.BoxGeometry(0.18, 2, 0.18), wood); leg.position.set(sx, 1, 0); q.add(leg); }
    const pl = new W3.Mesh(new W3.BoxGeometry(2.2, 1.3, 0.15), new W3.MeshLambertMaterial({ color: 0xe8c48a })); pl.position.y = 1.8; q.add(pl);
    const face = signTex('의뢰판', '#7a4b1c', '#fff4dc', true); face.position.set(0, 1.8, 0.09); q.add(face); return q; });
  board.position.set(BOARD.x, 0, BOARD.z - 1.2); g.add(board); world.board = board; faceArt(board, 0);
  // 동굴 입구(도형, ART.caveGate 가 오면 그림으로)
  const rock = new W3.MeshLambertMaterial({ color: 0x9c8461 });
  const hill = new W3.Mesh(new W3.SphereGeometry(9, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), rock); hill.scale.set(1.3, 0.75, 0.8); hill.position.set(GATE.x, 0, GATE.z - 4); g.add(hill);
  const hole = new W3.Mesh(new W3.CircleGeometry(2.4, 20, 0, Math.PI), new W3.MeshBasicMaterial({ color: 0x1b1410 })); hole.position.set(GATE.x, 0.01, GATE.z + 2.3); g.add(hole); world.gate = hole;
  const CVM = !(ART.gateClosed || ART.gateOpen) && MD('cave');
  if (CVM) { CVM.g.scale.setScalar(1.6); CVM.g.position.set(GATE.x, 0, GATE.z + 0.5); g.add(CVM.g); hole.visible = false; hill.position.z = GATE.z - 11; hill.scale.set(1.2, 0.68, 0.6); { const I = CVM.info || {}, cap = new W3.Mesh(new W3.CircleGeometry((I.holeR || 1.5) * 1.05, 24), new W3.MeshBasicMaterial({ color: 0xe9a93a })); cap.position.set(0, I.holeY || 1.9, -1.45); CVM.g.add(cap); } world.cave = CVM; world.doorU = S.boulder >= 3 ? 1 : 0; if (window.OXRpg) OXRpg.door(CVM, world.doorU); }
  if (ART.gateClosed || ART.gateOpen) { hill.visible = hole.visible = false; for (const k of ['gateClosed', 'gateOpen']) { if (!ART[k]) continue; const a = artObj(ART[k], 9); a.position.set(GATE.x, 0, GATE.z - 2); g.add(a); world[k] = a; } }
  const BOM = !ART.boulder && MD('boulder'); if (BOM) { BOM.g.scale.setScalar(2.3); BOM.g.userData.slide = 1; }
  const boulder = BOM ? BOM.g : artOr(ART.boulder, 3.6, () => { const q = new W3.Group(), m = new W3.Mesh(new W3.DodecahedronGeometry(2, 1), new W3.MeshLambertMaterial({ color: 0x868e96, flatShading: true })); m.position.y = 1.8; q.add(m); return q; });
  boulder.position.set(BOULDER0.x + Math.min(3, S.boulder) * 1.2, 0, BOULDER0.z); g.add(boulder); world.boulder = boulder;
  // 바닥 색: 마을 광장(밝은 모래), 마을→동굴 길, 바다 쪽 젖은 모래와 파도 거품
  const flat = (geo, c, x, z, y, rot) => { const m = new W3.Mesh(geo, new W3.MeshLambertMaterial({ color: c })); m.rotation.x = -Math.PI / 2; if (rot) m.rotation.z = rot; m.position.set(x, y || 0.01, z); g.add(m); return m; };
  flat(new W3.CircleGeometry(11, 32), 0xebcf98, -22, 0);
  const pathLen = Math.hypot(GATE.x - CHIEF.x, GATE.z + 4 - CHIEF.z); flat(new W3.PlaneGeometry(3, pathLen), 0xecd09a, (CHIEF.x + GATE.x) / 2, (CHIEF.z + GATE.z + 4) / 2, 0.012, Math.atan2(GATE.x - CHIEF.x, GATE.z + 4 - CHIEF.z));
  flat(new W3.PlaneGeometry(300, 0.6), 0xffffff, 0, 34.6, 0.03);
  // 장식: 지금 있는 모델(언덕·나무·덤불)만. 폰에서 느려지지 않게 개수를 줄여요
  const put = (src, x, z, s, ry) => { if (!src) return; const o = src.clone(); o.position.set(x, 0, z); o.scale.setScalar(s); o.rotation.y = ry || 0; g.add(o); world.fade.push(o); };
  const hills = (hillModels || []).filter(Boolean);
  [[-34, -22, 1.6], [-18, -38, 1.4], [20, -36, 1.5], [36, -18, 1.7], [38, 6, 1.3], [-40, 10, 1.4]].forEach(([x, z, s], i) => put(hills[i % hills.length], x, z, s, i));
  [[-30, 8], [-14, 9], [-31, -8], [-12, -9], [-26, -12], [8, 18], [24, 14], [30, -4], [12, -20], [-8, -24], [26, -26], [-36, -4]].forEach(([x, z], i) => put(treeModel, x, z, 0.8 + (i % 3) * 0.15, i));
  [[-18, 6], [-27, 6], [4, 10], [16, 4], [-6, -12], [18, -12], [6, -28], [-20, -24], [32, 8], [-38, 18], [36, 20], [0, 24]].forEach(([x, z], i) => put(bushModel, x, z, 0.55 + (i % 2) * 0.2, i));
  if (!treeModel && !bushModel) for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + 0.3, b = new W3.Mesh(new W3.SphereGeometry(1, 10, 8), new W3.MeshLambertMaterial({ color: 0x51cf66 })); b.position.set(Math.sin(a) * (R - 2), 0.7, -Math.cos(a) * (R - 2) * 0.9); g.add(b); }
  // 촌장 알파카
  const chief = makeChar('alpaca', '#fff3bf'); chief.position.set(CHIEF.x, 0, CHIEF.z); chief.rotation.y = 0; g.add(chief); world.chief = chief;
  const sign = new W3.Mesh(new W3.ConeGeometry(0.25, 0.5, 4), new W3.MeshBasicMaterial({ color: 0xfcc419 })); sign.rotation.x = Math.PI; sign.position.set(CHIEF.x, 2.6, CHIEF.z); g.add(sign); world.sign = sign;
  // 줍는 물건(부채 조개·소라·불가사리·진주조개)
  for (let i = 0; i < 14; i++) { const s = { m: null, x: 0, z: 0, gone: 0, k: '' }; world.shells.push(s); placePick(s); }
  // 꽃게: 모델 스레드의 crab-lo(여러 마리를 한 번에 그려요). 없으면 집게 모델, 그것도 없으면 도형
  if (window.OXRpg && window.OXProps && !ART.crab) { const C = OXRpg.crabs(8, 'models/crab-lo'); if (C) { world.crabs = C; g.add(C.g); } }
  for (let i = 0; i < 8; i++) {
    const p = randSpot(), m = (world.crabs || ART.crab) ? (ART.crab ? artObj(ART.crab, 1.3) : new W3.Group()) : clawModel ? clawModel.clone() : clawShape();
    if (clawModel && !ART.crab && !world.crabs) { m.scale.setScalar(1.1); }
    m.position.set(p.x, 0, p.z); g.add(m);
    const bar = hpBar(0.95); bar.visible = false; g.add(bar);
    world.claws.push({ bar, shown: 0, m, x: p.x, z: p.z, hx: p.x, hz: p.z, hp: N.clawHp * 20, stun: 0, cd: 0, dead: 0, wt: rnd(0, 3), tx: p.x, tz: p.z, kb: null, flash: 0 });
  }
}
const MD = n => (window.OXProps && OXProps.make('models/' + n)) || null; // 모델 스레드의 모델(없으면 null → 예전 도형)
function pickKind() { let r = Math.random(); for (const k in PICK) { r -= PICK[k][3]; if (r <= 0) return k; } return 'fan'; }
function pickShape(k) {
  if (ART.pickup[k]) return artObj(ART.pickup[k], 0.8);
  const PU = MD('pickups'), nm = { fan: 'scallop', conch: 'conch', star: 'starfish', pearl: 'clam' }[k];
  if (PU && PU.nodes[nm]) { for (const n in PU.nodes) if (n !== nm && PU.g.getObjectByName(n)) PU.g.getObjectByName(n).visible = false; const q = new W3.Group(), o = PU.g.getObjectByName(nm); o.position.set(0, 0, 0); PU.g.position.y = 0.42; PU.g.scale.setScalar(1.6); q.add(PU.g); return q; }
  const q = new W3.Group(), mat = new W3.MeshLambertMaterial({ color: PICK[k][1] });
  if (k === 'fan') { const m = new W3.Mesh(new W3.SphereGeometry(0.32, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat); m.scale.set(1, 0.5, 1); q.add(m); }
  else if (k === 'conch') { const m = new W3.Mesh(new W3.ConeGeometry(0.22, 0.6, 8), mat); m.rotation.z = Math.PI / 2; m.position.y = 0.2; q.add(m); }
  else if (k === 'star') { const m = new W3.Mesh(new W3.CylinderGeometry(0.38, 0.38, 0.08, 5), mat); m.position.y = 0.05; q.add(m); }
  else { const sh = new W3.Mesh(new W3.SphereGeometry(0.3, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), new W3.MeshLambertMaterial({ color: 0x748ffc })); sh.scale.set(1, 0.45, 1); q.add(sh); const pe = new W3.Mesh(new W3.SphereGeometry(0.12, 10, 8), mat); pe.position.y = 0.14; q.add(pe); }
  return q;
}
function placePick(s) {
  if (s.m) world.group.remove(s.m); s.k = pickKind(); s.m = pickShape(s.k); const p = randSpot(); s.x = p.x; s.z = p.z; s.m.position.set(p.x, 0.05, p.z); world.group.add(s.m); s.gone = 0;
}
function signTex(txt, fg, bg, notes) { // 앞면 글씨 판(도형 자리용)
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = notes ? 150 : 72; const c = cv.getContext('2d');
  c.fillStyle = bg; c.fillRect(0, 0, cv.width, cv.height); c.fillStyle = fg; c.font = 'bold 40px Jua, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, 128, notes ? 32 : 38);
  if (notes) { for (let i = 0; i < 3; i++) { c.fillStyle = ['#fff9db', '#e7f5ff', '#fff0f6'][i]; c.fillRect(20 + i * 78, 66, 64, 70); c.fillStyle = '#868e96'; for (let k = 0; k < 4; k++) c.fillRect(28 + i * 78, 80 + k * 13, 48, 4); } }
  const m = new W3.Mesh(new W3.PlaneGeometry(notes ? 2.05 : 1.7, notes ? 1.2 : 0.48), new W3.MeshBasicMaterial({ map: new W3.CanvasTexture(cv) })); return m;
}
function clawShape() {
  const g = new W3.Group(), mat = new W3.MeshLambertMaterial({ color: 0xfa5252 });
  const b = new W3.Mesh(new W3.SphereGeometry(0.5, 12, 8), mat); b.scale.set(1.2, 0.6, 0.9); b.position.y = 0.35; g.add(b);
  for (const sx of [-1, 1]) { const c = new W3.Mesh(new W3.SphereGeometry(0.22, 8, 6), mat); c.position.set(sx * 0.55, 0.45, 0.45); g.add(c); }
  return g;
}
function randSpot() {
  for (;;) { const a = Math.random() * Math.PI * 2, r = rnd(6, R - 5), x = Math.sin(a) * r, z = Math.cos(a) * r;
    if (Math.hypot(x - CHIEF.x, z - CHIEF.z) < 11 || Math.hypot(x - GATE.x, z - GATE.z) < 9 || z > 31) continue; return { x, z }; }
}

// ---------- 나와 파티 ----------
const me = { x: -22, z: 8, ry: Math.PI, grp: null, act: 0, hp: [], aCd: 0, bCd: 0, swapCd: 0, hurt: 0, moving: 0, t: 0 };
const curK = () => S.party[me.act];
const curT = () => SP[curK()][2];
function buildMe() {
  if (me.grp) { me.grp.parent && me.grp.parent.remove(me.grp); }
  me.grp = makeChar(curK()); me.grp.position.set(me.x, 0, me.z); me.grp.rotation.y = me.ry; scene.add(me.grp);
}
function heal() { me.hp = S.party.map(() => HPM); }
function swapTo(i, auto) {
  if (i === me.act || i < 0 || i >= S.party.length) return;
  if (me.hp[i] <= 0) { if (!auto) toast(SP[S.party[i]][0] + '은(는) 기절해 있어요. 촌장님께 쉬어 가요'); return; }
  if (!auto && me.swapCd > 0) return;
  me.act = i; me.swapCd = 1; buildMe(); party(); hud();
  if (!auto) { toast(SP[curK()][1] + ' ' + SP[curK()][0] + ' 차례! (' + curT() + ')', 1.2); tutEv('swap'); }
}
function hurt(n) {
  if (me.hurt > 0) return; me.hurt = 0.8;
  if (curT() === '단단') n *= 0.5; n = Math.round(n);
  me.hp[me.act] = Math.max(0, me.hp[me.act] - n); hud(); party(); popNum(me.x, myTop(), me.z, n, 'me');
  if (me.hp[me.act] <= 0) faint();
}
function faint(why) {
  toast((why || '') + SP[curK()][0] + '이(가) 기절했어요', 1.6);
  const nx = me.hp.findIndex(h => h > 0);
  if (nx >= 0) { swapTo(nx, true); return true; }
  return false;
}
function allDown() {
  let lost = 0; for (const k in S.bag) { const l = Math.floor(S.bag[k] / 2); S.bag[k] -= l; lost += l; } save();
  toast('모두 기절해서 마을로 돌아왔어요' + (lost ? '. 주운 물건 ' + lost + '개를 잃었어요' : ''), 2.6);
  heal(); me.act = 0; me.x = CHIEF.x; me.z = CHIEF.z + 4; buildMe(); hud(); party();
}

// ---------- 입력 ----------
let zoom = 1, camGate = 1;
const keys = {};
const joy = { x: 0, z: 0, id: null };
addEventListener('keydown', e => {
  keys[e.code] = 1;
  if (e.code === 'Space') { act('A'); e.preventDefault(); }
  if (e.code === 'KeyJ') act('B');
  if (e.code === 'KeyE' || e.code === 'Enter') act('T');
  if (e.code === 'Digit1') swapTo(0); if (e.code === 'Digit2') swapTo(1); if (e.code === 'Digit3') swapTo(2);
});
addEventListener('keyup', e => { keys[e.code] = 0; });
function setupTouch() {
  const cv = renderer.domElement, pts = new Map(); let d0 = 0, z0 = 1;
  const pd = () => { const a = [...pts.values()]; return a.length < 2 ? 0 : Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); };
  cv.addEventListener('pointerdown', e => { pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.size === 2) { d0 = pd(); z0 = zoom; } });
  cv.addEventListener('pointermove', e => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.size === 2 && d0) zoom = Math.max(0.6, Math.min(1.8, z0 * d0 / (pd() || d0))); });
  const pu = e => { pts.delete(e.pointerId); if (pts.size < 2) d0 = 0; }; cv.addEventListener('pointerup', pu); cv.addEventListener('pointercancel', pu);
  addEventListener('wheel', e => { zoom = Math.max(0.6, Math.min(1.8, zoom * (e.deltaY > 0 ? 1.1 : 1 / 1.1))); }, { passive: true });
  const J = $('joy'), K = $('joyK');
  const mv = t => { const r = J.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; let dx = t.clientX - cx, dy = t.clientY - cy; const L = Math.hypot(dx, dy), M = r.width / 2 - 20; if (L > M) { dx *= M / L; dy *= M / L; } K.style.left = (40 + dx) + 'px'; K.style.top = (40 + dy) + 'px'; joy.x = dx / M; joy.z = dy / M; };
  J.addEventListener('pointerdown', e => { joy.id = e.pointerId; J.setPointerCapture(e.pointerId); mv(e); });
  J.addEventListener('pointermove', e => { if (e.pointerId === joy.id) mv(e); });
  const up = e => { if (e.pointerId !== joy.id) return; joy.id = null; joy.x = joy.z = 0; K.style.left = '40px'; K.style.top = '40px'; };
  J.addEventListener('pointerup', up); J.addEventListener('pointercancel', up);
  $('tutNext').addEventListener('click', () => tutEv('next')); $('tutSkip').addEventListener('click', tutEnd); $('help').addEventListener('click', () => { if (mode === 'field' && !paused) tutStart(); });
  $('qFold').addEventListener('click', e => { e.stopPropagation(); const q = $('quest'); q.classList.toggle('fold'); $('qFold').textContent = q.classList.contains('fold') ? '▾' : '▴'; });
  $('quest').addEventListener('click', e => { const r = e.target.closest && e.target.closest('.qrow'); if (r) questDetail(r.dataset.k); else if ($('quest').classList.contains('fold')) $('qFold').click(); else questDetail('main'); });
  $('bA').addEventListener('pointerdown', e => { e.preventDefault(); act('A'); });
  $('bB').addEventListener('pointerdown', e => { e.preventDefault(); act('B'); });
  $('bT').addEventListener('pointerdown', e => { e.preventDefault(); act('T'); });
}

// ---------- 기술 ----------
let mode = 'pick', paused = true;
function inFront(x, z, range, arc) {
  const dx = x - me.x, dz = z - me.z, d = Math.hypot(dx, dz); if (d > range) return false; if (d < 0.6) return true;
  const fx = Math.sin(me.ry), fz = Math.cos(me.ry); return (dx * fx + dz * fz) / d > Math.cos(arc);
}
function act(k) {
  tutEv(k);
  if (paused) return;
  if (k === 'T') { talk(); return; }
  if (mode === 'cave') return;
  if (k === 'A') {
    if (me.aCd > 0) return; me.aCd = N.aCd; me.lunge = 0.2;
    const bo = world.boulder;
    if (S.boulder < 3 && Math.hypot(bo.position.x - me.x, bo.position.z - me.z) < 3.2) {
      if (curT() !== '힘') { toast('이 바위는 힘 캐릭터만 밀 수 있어요(알파카·낙타·캥거루·토끼)', 2); return; }
      S.boulder++; save(); toast(S.boulder < 3 ? '쿵! 바위가 조금 밀렸어요 (' + S.boulder + '/3)' : '바위가 굴러가서 동굴 입구가 열렸어요!', 1.8); questTick(); return;
    }
    let hit = 0;
    for (const c of world.claws) {
      if (c.dead || !inFront(c.x, c.z, 2.2, 0.9)) continue;
      const x2 = BEATS[curT()] === '단단', dmg = (20 + (Math.random() * 5 | 0)) * (x2 ? 2 : 1); c.hp -= dmg; c.flash = 0.25; hit++; c.shown = 4; popNum(c.x, 1.5, c.z, dmg, x2 ? 'big' : 'hit');
      const L = Math.hypot(c.x - me.x, c.z - me.z) || 1; c.kb = { x: (c.x - me.x) / L * 2.2, z: (c.z - me.z) / L * 2.2, t: 0.25 };
      if (c.hp <= 0) clawDown(c); else if (x2) toast('효과가 굉장했어요! ×2', 0.9);
    }
    if (!hit) beep();
  }
  if (k === 'B') {
    if (me.bCd > 0) return; me.bCd = N.bCd;
    const all = curT() === '재주', t = N.stunT * (all ? 1.5 : 1); let n = 0;
    for (const c of world.claws) { if (c.dead) continue; if (all ? Math.hypot(c.x - me.x, c.z - me.z) < 4 : inFront(c.x, c.z, 3.5, 0.7)) { c.stun = t; n++; } }
    toast(n ? n + '마리를 ' + t + '초 묶었어요' : '묶을 꽃게가 없어요', 1);
  }
}
function clawDown(c) {
  c.dead = N.clawRespawn; c.m.visible = false;
  const got = addCoin(Math.round(rnd(N.clawCoin[0], N.clawCoin[1])), true);
  if (S.qi === 1 && S.qa) { S.qKill = Math.min(6, S.qKill + 1); save(); }
  if (S.bd.cur && S.bd.cur.k === 'kill') { S.bd.n++; save(); }
  toast('꽃게를 혼내 줬어요' + (got ? ' 🪙 +' + got : ''), 1); questHud();
}
let beepCtx = null;
function beep() { try { beepCtx = beepCtx || new (window.AudioContext || window.webkitAudioContext)(); const o = beepCtx.createOscillator(), gg = beepCtx.createGain(); o.frequency.value = 220; gg.gain.value = 0.04; o.connect(gg); gg.connect(beepCtx.destination); o.start(); o.stop(beepCtx.currentTime + 0.06); } catch (e) {} }

// ---------- 말걸기·퀘스트 ----------
function near(p, r) { return Math.hypot(p.x - me.x, p.z - me.z) < r; }
function talk() {
  if (mode === 'cave') return;
  if (near(CHIEF, 3.5)) return chiefTalk();
  if (near(SHOP, 4)) return shopTalk();
  if (near(BOARD, 3.5)) return boardTalk();
  if (near(GATE, 4.5)) { if (S.boulder >= 3) return caveAsk(); toast('큰 바위가 입구를 막고 있어요', 1.4); return; }
  toast('가까이에 말 걸 사람이 없어요', 1);
}
function modal(h, body, btns) {
  paused = true; $('tkH').textContent = h; $('tkB').innerHTML = body; const B = $('tkBtns'); B.innerHTML = '';
  for (const [t, f, cls] of btns) { const b = document.createElement('button'); b.className = cls || 'sub'; b.textContent = t; b.onclick = () => { closeModal(); f && f(); }; B.appendChild(b); }
  $('mTalk').classList.remove('hide');
}
function closeModal() { $('mTalk').classList.add('hide'); paused = false; }
function chiefTalk() {
  const q = QUESTS[S.qi], btns = [];
  let body = '';
  if (S.qi >= 3) body = '<p>고마워요! 동굴 안의 스핑크스가 문제 5개를 다 맞힌 손님에게 선물을 준대요.</p>';
  else if (!S.qa) { body = `<p><b>${q.t}</b></p><p>${q.d}</p><p>보상: 🪙 ${N.qReward[S.qi]}</p>`; btns.push(['퀘스트 받기', () => { S.qa = 1; if (S.qi === 0) S.qShell = 0; if (S.qi === 1) S.qKill = 0; save(); questHud(); toast('퀘스트: ' + q.t, 1.6); }, 'main']); }
  else { const done = qDone(); body = `<p><b>${q.t}</b> ${qProg()}</p><p>${done ? '다 했네요! 보상을 받아요.' : q.d}</p>`; if (done) btns.push(['보상 받기', () => qClaim(), 'main']); }
  if (me.hp.some(h => h < HPM)) btns.push(['쉬어 가기(체력 회복)', () => { heal(); hud(); party(); toast('모두 기운을 차렸어요', 1.2); }]);
  btns.push(['닫기', null]);
  modal('🦙 촌장 알파카', body, btns);
}
function keepFan() { return S.qi === 0 && S.qa ? Math.min(5, S.bag.fan) : 0; }
function shopTalk() {
  const rows = Object.keys(PICK).map(k => { const n = S.bag[k] - (k === 'fan' ? keepFan() : 0); return `<p>${PICK_I[k]} ${PICK[k][0]} ${n}개 × 🪙 ${PICK[k][2]}</p>`; }).join('');
  let tot = 0; for (const k in PICK) tot += (S.bag[k] - (k === 'fan' ? keepFan() : 0)) * PICK[k][2];
  const left = S.day === today() ? Math.max(0, N.dayCap - S.dayCoins) : N.dayCap;
  modal('🏪 해변 상점', rows + (keepFan() ? '<p style="font-size:12px;color:#888">퀘스트에 쓸 부채 조개는 남겨 둬요</p>' : '') + `<p style="font-size:12px;color:#888">오늘 더 벌 수 있는 노가다 코인 ${left}</p>`, [[tot ? `모두 팔기 (🪙 ${tot})` : '팔 물건이 없어요', tot ? sellAll : null, tot ? 'main' : 'sub'], ['닫기', null]]);
}
function sellAll() {
  let got = 0;
  for (const k of ['pearl', 'star', 'conch', 'fan']) { let n = S.bag[k] - (k === 'fan' ? keepFan() : 0); while (n > 0) { const g = addCoinQuiet(PICK[k][2]); if (!g) break; S.bag[k]--; n--; got += g; } }
  save(); hud(); toast(got ? '팔았어요 🪙 +' + got : '오늘 노가다 코인을 다 모았어요', 1.4);
}
function addCoinQuiet(n) { if (S.day !== today()) { S.day = today(); S.dayCoins = 0; } if (S.dayCoins + n > N.dayCap) return 0; S.dayCoins += n; S.coins += n; return n; }
const BD_KINDS = [{ k: 'kill', t: '꽃게 5마리 혼내 주기', need: 5 }, { k: 'pick', t: '물건 6개 줍기', need: 6 }];
function boardTalk() {
  if (S.bd.day !== today()) { S.bd = { day: today(), done: 0, cur: null, n: 0 }; save(); }
  const c = S.bd.cur;
  if (c && S.bd.n >= c.need) { S.bd.done++; S.bd.cur = null; S.bd.n = 0; addCoin(N.boardReward, false); save(); questHud(); modal('📋 의뢰판', `<p>의뢰 완료! 🪙 +${N.boardReward}</p><p>오늘 ${S.bd.done}/${N.boardMax}개 했어요.</p>`, [['좋아요', null, 'main']]); return; }
  if (c) { modal('📋 의뢰판', `<p><b>${c.t}</b> (${S.bd.n}/${c.need})</p>`, [['닫기', null]]); return; }
  if (S.bd.done >= N.boardMax) { modal('📋 의뢰판', '<p>오늘 의뢰는 다 했어요. 내일 오전 9시에 새 의뢰가 붙어요.</p>', [['닫기', null]]); return; }
  const nx = BD_KINDS[(S.bd.done + new Date().getDate()) % BD_KINDS.length];
  modal('📋 의뢰판', `<p><b>${nx.t}</b></p><p>보상 🪙 ${N.boardReward} · 오늘 ${S.bd.done}/${N.boardMax}</p>`, [['의뢰 받기', () => { S.bd.cur = Object.assign({}, nx); S.bd.n = 0; save(); questHud(); toast('의뢰: ' + nx.t, 1.4); }, 'main'], ['닫기', null]]);
}
function qProg() { if (S.qi === 0) return `(${Math.min(5, S.bag.fan)}/5)`; if (S.qi === 1) return `(${S.qKill}/6)`; if (S.qi === 2) return `(${Math.min(3, S.boulder)}/3)`; return ''; }
function qDone() { return S.qi === 0 ? S.bag.fan >= 5 : S.qi === 1 ? S.qKill >= 6 : S.qi === 2 ? S.boulder >= 3 : false; }
function qClaim() {
  if (S.qi === 0) S.bag.fan -= 5;
  const r = N.qReward[S.qi]; S.qi++; S.qa = 0; addCoin(r, false); save();
  toast('퀘스트 완료! 🪙 +' + r + (S.qi >= 3 ? '<br>동굴이 열렸어요. 북쪽으로 가요!' : ''), 2.2); questHud();
}
function questTick() { questHud(); }
function questHud() {
  const rows = [];
  if (S.qi >= 3) rows.push(['main', S.caveClear ? '🏆 스핑크스 동굴 다시 도전' : '스핑크스 동굴: 문제 5개', '']);
  else if (!S.qa) rows.push(['main', '🦙 촌장 알파카에게 말 걸기', '']);
  else rows.push(['main', QUESTS[S.qi].t, qDone() ? '<span class="ok">✓ 촌장님께</span>' : '<span class="qp">' + qProg().replace(/[()]/g, '') + '</span>']);
  if (S.bd.cur) rows.push(['bd', '📋 ' + S.bd.cur.t, S.bd.n >= S.bd.cur.need ? '<span class="ok">✓ 의뢰판에</span>' : '<span class="qp">' + Math.min(S.bd.n, S.bd.cur.need) + '/' + S.bd.cur.need + '</span>']);
  const R = $('qRows'); R.innerHTML = rows.map(r => `<div class="qrow" data-k="${r[0]}">${r[1]}${r[2]}</div>`).join('');
}
// 퀘스트 상세: 할 일, 어디로, 보상. 갈 곳은 미니맵에 별로 표시돼요
function questDetail(k) {
  tutEv('quest');
  const P = (w, wh, rw) => `<p><b>할 일</b> ${w}</p><p><b>어디로</b> ${wh} <small>(미니맵의 ★)</small></p><p><b>보상</b> ${rw}</p>`;
  if (k === 'bd' && S.bd.cur) { const c = S.bd.cur, dn = S.bd.n >= c.need; return modal('📋 ' + c.t, P(dn ? '다 했어요! 의뢰판에 알려 주세요' : c.t + ' (' + Math.min(S.bd.n, c.need) + '/' + c.need + ')', dn ? '마을 의뢰판' : '모래밭 어디서나', '🪙 ' + N.boardReward), [['닫기', null, 'go']]); }
  if (S.qi >= 3) return modal('🏛️ 스핑크스 동굴', P('동굴 안 스핑크스의 문제 ' + N.caveNeed + '개를 맞혀요. 답이 O면 파란 칸, X면 빨간 칸에 서요. 3번 틀리면 실패예요.', '북쪽 동굴', S.caveClear ? '🪙 ' + N.caveAgain + ' (한 시간에 한 번)' : '해변 소품 1개 + 🪙 ' + N.caveFirst), [['닫기', null, 'go']]);
  if (!S.qa) return modal('🦙 촌장 알파카', P('촌장 알파카에게 가서 말을 걸면 퀘스트를 받아요', '마을 가운데', '퀘스트마다 코인'), [['닫기', null, 'go']]);
  const q = QUESTS[S.qi], where = ['모래밭 곳곳의 분홍 부채 조개', '모래밭을 돌아다니는 꽃게', '북쪽 동굴 입구 앞 큰 바위'][S.qi];
  modal('📜 ' + q.t, P(q.d + ' ' + qProg(), qDone() ? '마을의 촌장 알파카' : where, '🪙 ' + N.qReward[S.qi]), [['닫기', null, 'go']]);
}
// ---------- 길 안내: 다음 목적지까지 바닥 화살표(막힌 곳은 돌아서), 화면 밖이면 가장자리 표시 ----------
const nav = { tg: null, obj: null, path: [], t: 0, dist: 0, arrows: [], blk: null, grid: null };
function navTarget() { // 꽃게·조개는 가장 가까운 것으로, 다른 게 4칸 넘게 더 가까워지기 전에는 바꾸지 않아요(화살표가 흔들리지 않게)
  const base = qTarget(), o = nav.obj, live = o && (S.qi === 1 && S.qa && !qDone() ? world.claws.includes(o) && !o.dead : world.shells.includes(o) && o.gone <= 0 && o.k === 'fan');
  if (base && (world.claws.includes(base) || world.shells.includes(base))) { if (live && Math.hypot(o.x - me.x, o.z - me.z) < Math.hypot(base.x - me.x, base.z - me.z) + 4) return o; nav.obj = base; return base; }
  nav.obj = null; return base;
}
const GX0 = -46, GZ0 = -46, GW = 93, GH = 84;
function navGrid() { // 1칸 격자: 바다·섬 밖, 바위, 동굴 언덕, 나무·언덕·덤불·상점·의뢰판은 막힘
  const g = new Uint8Array(GW * GH), blk = (x, z, r) => { for (let i = Math.floor(x - r - GX0); i <= Math.ceil(x + r - GX0); i++) for (let j = Math.floor(z - r - GZ0); j <= Math.ceil(z + r - GZ0); j++) if (i >= 0 && j >= 0 && i < GW && j < GH && Math.hypot(i + GX0 - x, j + GZ0 - z) <= r) g[j * GW + i] = 1; };
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { const x = i + GX0, z = j + GZ0; if (Math.hypot(x, z) > R - 1 || z > 33 || (Math.hypot(x - GATE.x, (z - (GATE.z - 4)) / 0.8) < 10 && !(S.boulder >= 3 && Math.abs(x - GATE.x) < 1.6 && z > GATE.z + 1))) g[j * GW + i] = 1; }
  const bb = new W3.Box3(), sz = new W3.Vector3();
  for (const o of world.fade.concat([world.shop, world.board].filter(Boolean))) { bb.setFromObject(o); bb.getSize(sz); blk(o.position.x, o.position.z, Math.min(6, Math.max(sz.x, sz.z) / 2 * 0.75) + 0.4); }
  if (S.boulder < 3 && world.boulder) blk(world.boulder.position.x, world.boulder.position.z, 2.8);
  nav.grid = g; nav.gk = S.boulder >= 3 ? 1 : 0;
}
function navFind(sx, sz, tx, tz) {
  if (!nav.grid || nav.gk !== (S.boulder >= 3 ? 1 : 0)) navGrid(); const g = nav.grid, id = (i, j) => j * GW + i, ci = x => Math.max(0, Math.min(GW - 1, Math.round(x - GX0))), cj = z => Math.max(0, Math.min(GH - 1, Math.round(z - GZ0)));
  let si = ci(sx), sj = cj(sz), ti = ci(tx), tj = cj(tz);
  const free = (i, j) => i >= 0 && j >= 0 && i < GW && j < GH && !g[id(i, j)];
  const near = (i, j) => { if (free(i, j)) return [i, j]; for (let r = 1; r < 12; r++) for (let a = -r; a <= r; a++) for (const [di, dj] of [[a, -r], [a, r], [-r, a], [r, a]]) if (free(i + di, j + dj)) return [i + di, j + dj]; return [i, j]; };
  [ti, tj] = near(ti, tj); [si, sj] = near(si, sj);
  const N = GW * GH, gs = new Float32Array(N).fill(1e9), from = new Int32Array(N).fill(-1), done = new Uint8Array(N), open = [id(si, sj)], h = (i, j) => Math.hypot(i - ti, j - tj);
  gs[open[0]] = 0; let guard = 0;
  while (open.length && guard++ < 9000) { let bi = 0, bf = 1e9; for (let k = 0; k < open.length; k++) { const c = open[k], f = gs[c] + h(c % GW, (c / GW) | 0); if (f < bf) { bf = f; bi = k; } }
    const c = open.splice(bi, 1)[0], ci0 = c % GW, cj0 = (c / GW) | 0; if (ci0 === ti && cj0 === tj) break; done[c] = 1;
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) { if (!di && !dj) continue; const ni = ci0 + di, nj = cj0 + dj; if (!free(ni, nj) || (di && dj && (!free(ci0 + di, cj0) || !free(ci0, cj0 + dj)))) continue;
      const n = id(ni, nj); if (done[n]) continue; const ng = gs[c] + (di && dj ? 1.414 : 1); if (ng < gs[n]) { if (gs[n] >= 1e9) open.push(n); gs[n] = ng; from[n] = c; } } }
  const pts = []; let c = id(ti, tj); if (from[c] < 0 && c !== id(si, sj)) return [{ x: sx, z: sz }, { x: tx, z: tz }];
  while (c >= 0) { pts.push({ x: c % GW + GX0, z: ((c / GW) | 0) + GZ0 }); c = from[c]; } pts.reverse(); pts[0] = { x: sx, z: sz };
  const los = (a, b) => { const L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(L * 2); for (let k = 1; k < n; k++) { const x = a.x + (b.x - a.x) * k / n, z = a.z + (b.z - a.z) * k / n; if (!free(ci(x), cj(z))) return false; } return true; };
  const out = [pts[0]]; let k = 0; while (k < pts.length - 1) { let m = pts.length - 1; while (m > k + 1 && !los(pts[k], pts[m])) m--; out.push(pts[m]); k = m; } return out;
}
function navArrowMat() { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d'); if (c && c.beginPath && c.fill) { c.lineJoin = 'round'; c.beginPath(); c.moveTo(32, 6); c.lineTo(58, 38); c.lineTo(44, 38); c.lineTo(32, 24); c.lineTo(20, 38); c.lineTo(6, 38); c.closePath(); c.fillStyle = '#ffd43b'; c.fill(); c.lineWidth = 4; c.strokeStyle = '#7a4b1c'; c.stroke(); }
  return new W3.MeshBasicMaterial({ map: new W3.CanvasTexture(cv), transparent: true, depthWrite: false }); }
function navStep(dt) {
  if (!world.group) return; if (!nav.arrows.length) { const geo = new W3.PlaneGeometry(1.1, 1.1).rotateX(-Math.PI / 2); for (let i = 0; i < 14; i++) { const m = new W3.Mesh(geo, navArrowMat()); m.renderOrder = 5; m.visible = false; world.group.add(m); nav.arrows.push(m); } }
  const tg = navTarget(); nav.tg = tg; const E = $('navE'), show = mode === 'field' && tg && Math.hypot(tg.x - me.x, tg.z - me.z) > 3;
  nav.t -= dt; if (show && nav.t <= 0) { nav.t = 0.5; nav.path = navFind(me.x, me.z, tg.x, tg.z); let L = 0; for (let k = 1; k < nav.path.length; k++) L += Math.hypot(nav.path[k].x - nav.path[k - 1].x, nav.path[k].z - nav.path[k - 1].z); nav.dist = Math.round(L); const D = $('qDist'); if (D) D.textContent = ' · 남은 길 ' + nav.dist + '칸'; }
  if (!show) { for (const a of nav.arrows) a.visible = false; if (E) E.classList.add('hide'); const D = $('qDist'); if (D) D.textContent = ''; return; }
  if (nav.path.length) nav.path[0] = { x: me.x, z: me.z };
  const fight = world.claws.some(c => !c.dead && Math.hypot(c.x - me.x, c.z - me.z) < 5) || me.hurt > 0, T = clock ? clock.elapsedTime : 0, sp = 1.4, off = (T * 1.6) % sp;
  let seg = 1, acc = 0, want = 1.2 + off;
  for (let i = 0; i < nav.arrows.length; i++, want += sp) { const a = nav.arrows[i]; let placed = false;
    while (seg < nav.path.length) { const p = nav.path[seg - 1], q = nav.path[seg], l = Math.hypot(q.x - p.x, q.z - p.z); if (acc + l >= want) { const u = (want - acc) / (l || 1), x = p.x + (q.x - p.x) * u, z = p.z + (q.z - p.z) * u, dx = q.x - p.x, dz = q.z - p.z;
        a.position.set(x, 0.06, z); a.rotation.y = Math.atan2(-dx, -dz); const left = nav.dist - want; a.material.opacity = (fight ? 0.25 : 0.9) * Math.min(1, (want - 0.8) / 1.2) * Math.min(1, i < 13 ? 1 : 0.4) * Math.min(1, Math.max(0, left) / 1.5 + 0.2); a.visible = left > 0.5; placed = true; break; } acc += l; seg++; }
    if (!placed) a.visible = false; }
  if (!E || !cam) return; const v = new W3.Vector3(tg.x, 1, tg.z).project(cam), behind = v.z > 1, W = innerWidth, H = innerHeight;
  let sx = (v.x + 1) / 2 * W, sy = (1 - v.y) / 2 * H; const on = !behind && sx > 30 && sx < W - 30 && sy > 30 && sy < H - 30;
  if (on) { E.classList.add('hide'); return; } if (behind) { sx = W - sx; sy = H - sy; }
  const cx = W / 2, cy = H / 2, ang = Math.atan2(sy - cy, sx - cx), m = 42, kx = (W / 2 - m) / Math.abs(Math.cos(ang) || 1e-6), ky = (H / 2 - m) / Math.abs(Math.sin(ang) || 1e-6), k = Math.min(kx, ky);
  E.classList.remove('hide'); E.style.left = (cx + Math.cos(ang) * k) + 'px'; E.style.top = (cy + Math.sin(ang) * k) + 'px'; E.style.transform = `translate(-50%,-50%) rotate(${ang}rad)`; E.style.opacity = fight ? 0.4 : 1;
}
function qTarget() {
  if (S.bd.cur && S.bd.n >= S.bd.cur.need && (!S.qa || S.qi >= 3)) return BOARD;
  if (S.qi >= 3) return GATE; if (!S.qa || qDone()) return CHIEF; if (S.qi === 2) return BOULDER0;
  let best = null, bd = 1e9; const L = S.qi === 1 ? world.claws.filter(c => !c.dead) : world.shells.filter(s => s.gone <= 0 && s.k === 'fan');
  for (const o of L) { const d = Math.hypot(o.x - me.x, o.z - me.z); if (d < bd) { bd = d; best = o; } } return best;
}
// 미니맵: 섬 전체(북쪽이 위). 나는 화살표, 꽃게 빨간 점, 마을(촌장·상점·의뢰판), 동굴, 갈 곳은 반짝이는 별
let miniT = 0;
function miniDraw(dt) {
  const cv = $('mini'); if (!cv) return; const on = mode === 'field' && !$('hud').classList.contains('hide'); cv.classList.toggle('hide', !on); if (!on) return;
  miniT -= dt; if (miniT > 0) return; miniT = 0.1; const c = cv.getContext('2d'); if (!c || !c.fillRect) return;
  const Wd = cv.width, X0 = -46, Z0 = -48, SP = 92, k = Wd / SP, px = x => (x - X0) * k, pz = z => (z - Z0) * k, t = performance.now() / 1000;
  c.clearRect(0, 0, Wd, Wd); c.fillStyle = '#e8c88a'; c.beginPath(); c.arc(px(0), pz(0), (R + 2) * k, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#74c0fc'; c.fillRect(0, pz(34.6), Wd, Wd); c.fillStyle = '#f5e0b5'; c.beginPath(); c.arc(px(CHIEF.x), pz(CHIEF.z - 1), 8 * k, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#f5e0b5'; c.lineWidth = 3 * k; c.beginPath(); c.moveTo(px(CHIEF.x), pz(CHIEF.z)); c.lineTo(px(GATE.x), pz(GATE.z + 4)); c.stroke();
  c.fillStyle = '#a07a4c'; c.beginPath(); c.arc(px(GATE.x), pz(GATE.z), 6 * k, Math.PI, 0); c.fill(); c.fillStyle = S.boulder >= 3 ? '#ffd43b' : '#3b2a1a'; c.beginPath(); c.arc(px(GATE.x), pz(GATE.z), 2.2 * k, Math.PI, 0); c.fill();
  if (S.boulder < 3 && world.boulder) { c.fillStyle = '#868e96'; c.beginPath(); c.arc(px(world.boulder.position.x), pz(world.boulder.position.z), 2 * k, 0, Math.PI * 2); c.fill(); }
  const sq = (o, col) => { c.fillStyle = col; c.fillRect(px(o.x) - 2.4 * k, pz(o.z) - 2.4 * k, 4.8 * k, 4.8 * k); c.strokeStyle = '#fff'; c.lineWidth = 2; c.strokeRect(px(o.x) - 2.4 * k, pz(o.z) - 2.4 * k, 4.8 * k, 4.8 * k); };
  sq(SHOP, '#f03e3e'); sq(BOARD, '#a0642a'); c.fillStyle = '#fab005'; c.beginPath(); c.arc(px(CHIEF.x), pz(CHIEF.z), 2.4 * k, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke();
  c.fillStyle = '#e03131'; for (const o of world.claws) if (!o.dead) { c.beginPath(); c.arc(px(o.x), pz(o.z), 1.5 * k, 0, Math.PI * 2); c.fill(); }
  const tg = nav.tg || qTarget(); if (tg) { const r = (3.2 + Math.sin(t * 6) * 0.8) * k, cx = px(tg.x), cy = pz(tg.z); c.fillStyle = '#ffe066'; c.strokeStyle = '#7a4b1c'; c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; c.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } c.closePath(); c.fill(); c.stroke(); }
  const mx = px(me.x), my = pz(me.z), fx = Math.sin(me.ry), fz = Math.cos(me.ry), L = 4.2 * k, Wg = 2.6 * k;
  c.fillStyle = '#fff'; c.strokeStyle = '#1c3faa'; c.lineWidth = 3; c.beginPath(); c.moveTo(mx + fx * L, my + fz * L); c.lineTo(mx - fx * L * 0.6 + fz * Wg, my - fz * L * 0.6 - fx * Wg); c.lineTo(mx - fx * L * 0.25, my - fz * L * 0.25); c.lineTo(mx - fx * L * 0.6 - fz * Wg, my - fz * L * 0.6 + fx * Wg); c.closePath(); c.stroke(); c.fill();
}

// ---------- 스핑크스 동굴 ----------
let QB = [];
const cave = { group: null, n: 0, wrong: 0, list: [], i: 0, ph: '', t: 0, sph: null, oPad: null, xPad: null, back: null };
function caveAsk() {
  const again = S.caveClear, wait = again ? Math.max(0, N.caveAgainGap - (Date.now() / 1000 - S.caveLast)) : 0;
  if (wait > 0) { toast('스핑크스가 쉬고 있어요. ' + Math.ceil(wait / 60) + '분 뒤에 다시 와요', 2); return; }
  modal('🗿 스핑크스 동굴', `<p>스핑크스가 OX 문제를 내요. 10초 안에 <b>O 바닥</b>이나 <b>X 바닥</b>으로 걸어가요.</p><p><b>${N.caveNeed}문제</b>를 맞히면 클리어! 틀리면 지금 나온 캐릭터가 기절하고 다음 캐릭터가 나와요.</p><p>${again ? '다시 도전 보상: 🪙 ' + N.caveAgain : '처음 클리어 보상: 해변 소품 1개 + 🪙 ' + N.caveFirst}</p>`, [['들어가기', caveEnter, 'main'], ['나중에', null]]);
}
function pickQs() {
  const pool = QB.filter(q => q.cat === '상식' && q.stars <= 2 && (q.a === 'O' || q.a === 'X'));
  const src = pool.length >= 10 ? pool : QB.filter(q => q.stars <= 2);
  const out = []; const used = new Set();
  while (out.length < 12 && used.size < src.length) { const k = Math.floor(Math.random() * src.length); if (used.has(k)) continue; used.add(k); out.push(src[k]); }
  return out;
}
function caveEnter() {
  heal(); mode = 'cave'; world.group.visible = false; if (me.grp) me.grp.visible = true;
  if (!cave.group) {
    const g = new W3.Group(); cave.group = g; scene.add(g);
    const fl = new W3.Mesh(new W3.PlaneGeometry(60, 40), new W3.MeshBasicMaterial({ color: 0xf5c887 })); fl.rotation.x = -Math.PI / 2; fl.position.z = -2; g.add(fl);
    // 동굴 안 배경 그림: 뒤쪽 벽으로 세워요. 그림의 제단(아래쪽 32% 높이, 가운데)에 스핑크스를 앉혀요
    const BW = 52, BH = BW * 720 / 1280, BZ = -13, BY = -BH * 0.15; // 그림 아래 15%(바닥)는 3D 바닥 밑으로, 화면 양옆·위에 가장자리가 안 보이게 크게
    if (ART.caveBg) { const bg = new W3.Mesh(new W3.PlaneGeometry(BW, BH), new W3.MeshBasicMaterial({ map: tex(ART.caveBg) })); bg.position.set(0, BY + BH / 2, BZ); g.add(bg); }
    cave.altar = { x: 0, y: ART.caveBg ? BY + BH * 0.33 : 0, z: ART.caveBg ? BZ + 0.8 : -8 };
    const pad = (x, c, txt) => {
      const p = new W3.Mesh(new W3.PlaneGeometry(7, 7), new W3.MeshLambertMaterial({ color: c, transparent: true, opacity: 0.85 })); p.rotation.x = -Math.PI / 2; p.position.set(x, 0.02, 0); g.add(p);
      const cv = document.createElement('canvas'); cv.width = cv.height = 128; const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.font = 'bold 110px sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(txt, 64, 70);
      const lb = new W3.Mesh(new W3.PlaneGeometry(3, 3), new W3.MeshBasicMaterial({ map: new W3.CanvasTexture(cv), transparent: true })); lb.rotation.x = -Math.PI / 2; lb.position.set(x, 0.04, 0); g.add(lb);
      return [p, lb];
    };
    cave.oPad = pad(-4.5, 0x1c7ed6, 'O'); cave.xPad = pad(4.5, 0xe03131, 'X');
    // 바닥 장식: 그림의 남색·금색 줄무늬 길(제단 앞까지)과 돌 테두리. 도형이라 가벼워요
    { const cv = document.createElement('canvas'); cv.width = 64; cv.height = 256; const c = cv.getContext('2d'); for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#2f3e6e' : '#f2b530'; c.fillRect(0, i * 16, 64, 16); } c.fillStyle = '#d99a3a'; c.fillRect(0, 0, 6, 256); c.fillRect(58, 0, 6, 256);
      const rug = new W3.Mesh(new W3.PlaneGeometry(2.2, 11), new W3.MeshBasicMaterial({ map: new W3.CanvasTexture(cv) })); rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.015, -7.5); g.add(rug);
      const stone = new W3.MeshLambertMaterial({ color: 0xd8a35a }); for (const sx of [-1, 1]) for (let k = 0; k < 5; k++) { const b = new W3.Mesh(new W3.CylinderGeometry(0.45, 0.55, 0.5 + (k % 2) * 0.3, 8), stone); b.position.set(sx * (6 + k * 0.8), 0.3, 4 - k * 3.4); g.add(b); } }
    // 스핑크스(임시): 고양이 모델을 크게, 금빛으로. ART.sphinx 가 오면 바꿔요
    const A = cave.altar;
    const SPX = window.OXProps && OXProps.make('models/sphinx');
    const putSph = P => { P.g.scale.setScalar(1.7); P.g.position.set(A.x, A.y, A.z - 0.6); g.add(P.g); cave.sphx = P; if (cave.sph) { cave.sph.visible = false; cave.sph = null; } if (cave.crown) cave.crown.visible = false; };
    if (!SPX && !ART.sphinx && window.OXProps) OXProps.load('models/sphinx').then(() => { const P = OXProps.make('models/sphinx'); if (P && !cave.sphx) putSph(P); }).catch(() => {}); // 아직이면 임시 모양을 두었다가 읽히면 바꿔요
    if (SPX) putSph(SPX);
    else if (ART.sphinx) { const sp = artObj(ART.sphinx, 5); sp.position.set(A.x, A.y, A.z); g.add(sp); faceArt(sp, 0); cave.sph = null; }
    else { const sp = makeChar('cat', '#f2c14e'); sp.scale.setScalar(3.2); sp.position.set(A.x, A.y, A.z); g.add(sp); cave.sph = sp;
      const crown = new W3.Mesh(new W3.CylinderGeometry(0.9, 1.1, 0.8, 6), new W3.MeshLambertMaterial({ color: 0x1c3faa })); crown.position.set(A.x, A.y + (MH.cat || 1.2) * 3.2 + 0.3, A.z); g.add(crown); cave.crown = crown; }
  }
  cave.group.visible = true; scene.background = new W3.Color(0xe39a4c);
  // 폰 세로면 O·X 바닥을 가운데로 모으고 작게(화면 양옆에 잘리지 않게)
  const port = innerWidth < innerHeight; cave.half = port ? 1.45 : 3.5; const px = port ? 1.75 : 4.5, ps = port ? 0.41 : 1;
  for (const [pd, sx] of [[cave.oPad, -1], [cave.xPad, 1]]) for (const m of pd) { m.position.x = sx * px; m.scale.set(ps, ps, 1); }
  cave.big = port ? 1.6 : 1; // 폰 세로에서는 내 캐릭터를 조금 크게
  cave.n = 0; cave.wrong = 0; cave.list = pickQs(); cave.i = 0; me.x = 0; me.z = 6; me.ry = Math.PI; cave.ph = 'read'; cave.t = N.readT;
  $('cave').classList.remove('hide'); caveShow(); hud(); party();
}
function caveShow() {
  const q = cave.list[cave.i];
  $('cvMeta').textContent = `맞힘 ${cave.n}/${N.caveNeed} · 틀림 ${cave.wrong} · ${q ? q.cat + ' ' + '★'.repeat(q.stars) : ''}`;
  $('cvQ').textContent = q ? q.q : '';
}
function caveStep(dt) {
  cave.t -= dt;
  $('cvT').style.width = (cave.ph === 'ans' ? Math.max(0, cave.t / N.ansT) * 100 : 100) + '%';
  if (cave.sph) cave.sph.rotation.y = Math.sin(clock.elapsedTime * 0.7) * 0.15;
  if (cave.sphx && window.OXRpg) { const t = clock.elapsedTime; OXRpg.sphinx(cave.sphx, t, cave.ph === 'ans' ? Math.sin(t * 1.3) * 0.3 : (me.x / 12), cave.ph === 'read' ? 0.1 : 0.02); }
  if (cave.t > 0) return;
  if (cave.ph === 'read') { cave.ph = 'ans'; cave.t = N.ansT; return; }
  if (cave.ph === 'ans') {
    const q = cave.list[cave.i], zin = Math.abs(me.z) < (cave.half || 3.5) + 0.5, pick = me.x < -0.8 && zin ? 'O' : me.x > 0.8 && zin ? 'X' : '';
    if (pick === q.a) { cave.n++; toast('정답! ' + (q.note ? '<br><small>' + esc(q.note) + '</small>' : ''), 1.8); }
    else {
      cave.wrong++; toast((pick ? '틀렸어요. ' : '바닥을 고르지 않았어요. ') + '정답은 ' + q.a + (q.note ? '<br><small>' + esc(q.note) + '</small>' : ''), 2.2);
      me.hp[me.act] = 0; hud(); party();
      if (!faint('')) { cave.ph = 'fail'; cave.t = 2.4; caveShow(); return; }
    }
    caveShow();
    if (cave.n >= N.caveNeed) { cave.ph = 'win'; cave.t = 1.5; return; }
    cave.i++; if (cave.i >= cave.list.length) { cave.list = cave.list.concat(pickQs()); }
    cave.ph = 'gap'; cave.t = 2.2; return;
  }
  if (cave.ph === 'gap') { cave.ph = 'read'; cave.t = N.readT; caveShow(); me.x = 0; me.z = 6; return; }
  if (cave.ph === 'fail') { caveExit(); modal('🗿 스핑크스', '<p>이번엔 아쉬웠어요. 촌장님께 쉬었다가 다시 도전해요.</p>', [['마을로', null, 'main']]); allDownQuiet(); return; }
  if (cave.ph === 'win') { caveExit(); caveWin(); }
}
function allDownQuiet() { heal(); me.act = 0; me.x = CHIEF.x; me.z = CHIEF.z + 4; buildMe(); hud(); party(); }
function caveExit() {
  mode = 'field'; cave.group.visible = false; world.group.visible = true; scene.background = tex(ART.field) || new W3.Color(0x9fdcff);
  $('cave').classList.add('hide'); me.x = GATE.x; me.z = GATE.z + 6; me.ry = 0;
}
function caveWin() {
  S.caveLast = Math.floor(Date.now() / 1000);
  if (!S.caveClear) {
    S.caveClear = 1; const pool = BEACH_ITEMS.filter(it => !S.items.includes(it[0])), it = pool[Math.floor(Math.random() * pool.length)] || BEACH_ITEMS[0];
    S.items.push(it[0]); addCoin(N.caveFirst, false); save();
    modal('🏆 해변 동굴 클리어!', `<p>스핑크스가 선물을 줬어요.</p><p>${itemIc(it)}</p><p><b>${it[1]}</b></p><p>🪙 +${N.caveFirst}</p><p style="font-size:12px;color:#888">시험판이라 아직 게임 가방과 따로 저장돼요. 합치면 게임 가방으로 옮겨요.</p>`, [['좋아요', null, 'main']]);
  } else { const got = addCoin(N.caveAgain, true); save(); modal('🏆 다시 클리어!', `<p>🪙 +${got}</p><p>1시간 뒤에 다시 도전할 수 있어요.</p>`, [['좋아요', null, 'main']]); }
  questHud();
}
function itemIc(it) { const rows = Math.ceil(it[4] / 8), c = it[3] % 8, r = Math.floor(it[3] / 8); return `<i class="itI" style="background-image:url('${ROOT}${it[2]}');background-size:800% ${rows * 100}%;background-position:${c / 7 * 100}% ${rows > 1 ? r / (rows - 1) * 100 : 0}%"></i>`; }
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- 한 프레임 ----------
function step(dt) {
  dt = Math.min(dt, 0.1);
  popStep(dt); miniDraw(dt); fadeStep(dt); navStep(dt);
  if (tut.on && TUT[tut.i].ev === 'move' && Math.hypot(me.x - tut.x, me.z - tut.z) > 2.5) tutEv('move');
  if (!me.bar && scene) { me.bar = hpBar(1.0); scene.add(me.bar); }
  if (me.bar && me.grp) { me.bar.visible = me.grp.visible && !!curK(); me.bar.position.set(me.grp.position.x, 0.1, me.grp.position.z + 0.8 * (mode === 'cave' ? (cave.big || 1) : 1)); me.bar.userData.set((me.hp[me.act] || 0) / HPM); }
  me.aCd = Math.max(0, me.aCd - dt); me.bCd = Math.max(0, me.bCd - dt); me.swapCd = Math.max(0, me.swapCd - dt); me.hurt = Math.max(0, me.hurt - dt);
  $('bA').classList.toggle('cd', me.aCd > 0); $('bB').classList.toggle('cd', me.bCd > 0);
  if (!paused) {
    let mx = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0) + joy.x;
    let mz = (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0) + joy.z;
    const L = Math.hypot(mx, mz); if (L > 1) { mx /= L; mz /= L; }
    me.moving = L > 0.1;
    if (me.moving) {
      const sp = N.speed * (curT() === '날쌤' ? 1.2 : 1);
      let nx = me.x + mx * sp * dt, nz = me.z + mz * sp * dt;
      if (mode === 'cave') { nx = Math.max(-11, Math.min(11, nx)); nz = Math.max(-5, Math.min(9, nz)); }
      else {
        const d = Math.hypot(nx, nz); if (d > R) { nx *= R / d; nz *= R / d; }
        const bo = world.boulder; if (S.boulder < 3 && Math.hypot(nx - bo.position.x, nz - bo.position.z) < 2.4) { nx = me.x; nz = me.z; }
        if (Math.hypot(nx - GATE.x, (nz - (GATE.z - 4)) / 0.8) < 9.5 && !(S.boulder >= 3 && Math.abs(nx - GATE.x) < 2.2)) { nx = me.x; nz = me.z; }
      }
      me.x = nx; me.z = nz; me.ry = Math.atan2(mx, mz);
    }
    if (mode === 'field') fieldStep(dt); else caveStep(dt);
  }
  me.t += dt * (me.moving ? 1 : 0);
  if (me.grp) {
    me.grp.position.set(me.x, me.moving ? Math.abs(Math.sin(me.t * 11)) * 0.14 : 0, me.z);
    const ms = me.grp.userData.ms;
    if (ms && ms.gait) { me.grp.position.y = 0; ms.bones.forEach(b => b.quaternion.identity()); me.rx = me.x; me.rz = me.z; ms.root.rotation.y = me.ry; OXWalk.track(me, ms, dt, me.moving); ms.root.rotation.y = 0; OXWalk.pose(me, ms, dt, performance.now(), me.lunge > 0); }
    else if (ms && ms.snk) { me.grp.position.y = 0; me.alive = true; me.ride = -1; ms.walk = me.moving ? 1 : 0; me.grp.rotation.y = me.ry; me.grp.updateMatrix(); OXSnake.crawl(me, ms, dt); const hb = ms.bones[1]; hb.position.y = hb.userData.y0 / (ms.snk.kc || 1); }
    else if (ms) me.grp.position.y = 0;
    me.grp.rotation.y = me.ry; me.grp.rotation.z = ms && (ms.gait || ms.snk) ? 0 : me.moving ? Math.sin(me.t * (ms ? 9 : 11)) * (ms ? 0.09 : 0.05) : 0; me.grp.scale.setScalar(mode === 'cave' ? (cave.big || 1) : 1);
    me.grp.visible = !(me.hurt > 0 && Math.floor(me.hurt * 12) % 2);
    if (me.lunge > 0) { me.lunge -= dt; me.grp.position.x += Math.sin(me.ry) * 0.35; me.grp.position.z += Math.cos(me.ry) * 0.35; }
  }
  if (cam) {
    const port = innerWidth < innerHeight;
    if (mode === 'cave') { const cp = port ? [0, 10.5, 19] : [0, 9, 15]; cam.position.lerp(new W3.Vector3(cp[0], cp[1], cp[2]), Math.min(1, dt * 6)); cam.lookAt(0, port ? 3.1 : 2.2, port ? -3 : -4); }
    else { // 12-27: 캐릭터가 폰 세로 화면 높이의 6분의 1쯤 보이게 가까이·조금 낮게. 두 손가락·휠로 0.6~1.8배
      const gd = Math.hypot(me.x - GATE.x, me.z - GATE.z); camGate += ((gd < 16 ? 2.1 : 1) - camGate) * Math.min(1, dt * 3); // 동굴 앞에서는 입구가 한눈에 보이게 멀리
      const tx = me.x + (GATE.x - me.x) * (camGate - 1) * 0.6, tz = me.z, k = zoom * camGate * (port ? 1 : 1.15); cam.position.lerp(new W3.Vector3(tx, 4.4 * k, tz + 6.6 * k), Math.min(1, dt * 6)); cam.lookAt(tx, 0.9, tz - 1 - (camGate - 1) * 4); }
  }
}
function fieldStep(dt) {
  const T = clock ? clock.elapsedTime : 0;
  if (world.sign) { world.sign.position.y = 2.6 + Math.sin(T * 3) * 0.15; world.sign.visible = !S.qa || qDone() || S.qi >= 3; }
  const bo = world.boulder, bx = BOULDER0.x + (S.boulder >= 3 ? 7 : S.boulder * 1.2);
  const ox = bo.position.x; bo.position.x += (bx - bo.position.x) * Math.min(1, dt * 4); if (!bo.userData.dir && !bo.userData.slide) bo.rotation.z -= (bo.position.x - ox) / 2;
  if (world.cave && window.OXRpg) { const want = S.boulder >= 3 && Math.abs(bo.position.x - bx) < 0.6 ? 1 : 0; if (world.doorU !== want) { world.doorU = want ? Math.min(1, world.doorU + dt * 0.9) : 0; OXRpg.door(world.cave, world.doorU); } } // 바위가 다 비켜나면 돌문이 1초쯤 걸려 열려요
  if (world.gateClosed) world.gateClosed.visible = S.boulder < 3; if (world.gateOpen) world.gateOpen.visible = S.boulder >= 3;
  for (const s of world.shells) {
    if (s.gone > 0) { s.gone -= dt; if (s.gone <= 0) placePick(s); continue; }
    if (!s.m.userData.dir) s.m.rotation.y += dt;
    if (Math.hypot(s.x - me.x, s.z - me.z) < 1.2) {
      s.gone = N.shellRespawn; s.m.visible = false; S.bag[s.k]++;
      if (S.bd.cur && S.bd.cur.k === 'pick') S.bd.n++;
      save(); hud(); questHud(); toast(PICK_I[s.k] + ' ' + PICK[s.k][0] + '을(를) 주웠어요', 0.8);
    }
  }
  for (const c of world.claws) {
    if (c.dead > 0) { c.dead -= dt; if (c.dead <= 0) { c.dead = 0; c.hp = N.clawHp * 20; c.x = c.hx; c.z = c.hz; c.m.visible = true; } continue; }
    c.cd = Math.max(0, c.cd - dt); c.flash = Math.max(0, c.flash - dt);
    if (c.kb) { c.x += c.kb.x * dt / 0.25; c.z += c.kb.z * dt / 0.25; c.kb.t -= dt; if (c.kb.t <= 0) c.kb = null; }
    else if (c.stun > 0) c.stun -= dt;
    else {
      const d = Math.hypot(me.x - c.x, me.z - c.z);
      let tx = c.tx, tz = c.tz;
      if (d < 7) { tx = me.x; tz = me.z; }
      else { c.wt -= dt; if (c.wt <= 0) { c.wt = rnd(2, 4); c.tx = c.hx + rnd(-4, 4); c.tz = c.hz + rnd(-4, 4); } }
      const dx = tx - c.x, dz = tz - c.z, L = Math.hypot(dx, dz);
      c.moving = L > 1.1; if (c.moving) { const sp = d < 7 ? 2.6 : 1.2; c.x += dx / L * sp * dt; c.z += dz / L * sp * dt; c.m.rotation.y = Math.atan2(dx, dz); faceArt(c.m, c.m.rotation.y); }
      if (d < 1.3 && c.cd <= 0) { c.cd = 1.5; hurt(18 + (Math.random() * 5 | 0)); if (me.hp.every(h => h <= 0)) allDown(); }
    }
    const r = Math.hypot(c.x, c.z); if (r > R) { c.x *= R / r; c.z *= R / r; }
    c.m.position.set(c.x, c.stun > 0 ? 0.05 : Math.abs(Math.sin(T * 8 + c.hx)) * 0.06, c.z);
    c.m.rotation.z = c.stun > 0 ? Math.sin(T * 20) * 0.2 : 0;
    c.m.scale.setScalar((c.m.userData.s0 || (c.m.userData.s0 = c.m.scale.x)) * (c.flash > 0 ? 1.25 : 1));
  }
  if (world.crabs) { world.claws.forEach((c, i) => { const d = Math.hypot(me.x - c.x, me.z - c.z); world.crabs.set(i, { hide: c.dead > 0, x: c.x, y: 0, z: c.z, ry: c.m.rotation.y + Math.PI / 2, s: 1.25 * (c.flash > 0 ? 1.2 : 1), t: T + i, walk: c.stun > 0 || c.kb ? 0 : c.moving ? 1 : 0, claw: c.stun > 0 ? 0 : d < 3 ? 1 : 0.2, snap: c.cd > 1.2 ? 1 : 0 }); }); world.crabs.commit(); }
  for (const c of world.claws) { const b = c.bar; if (!b) continue; c.shown = Math.max(0, c.shown - dt); const d = Math.hypot(me.x - c.x, me.z - c.z); b.visible = !c.dead && (c.shown > 0 || d < 6 || c.hp < N.clawHp * 20); if (b.visible) { b.position.set(c.x, 1.45, c.z); b.userData.set(c.hp / (N.clawHp * 20), '#ff6b6b'); } }
  if (world.sea) world.sea.position.z = 92 + Math.sin(T * 0.8) * 0.6;
}

// ---------- 화면 글자 ----------
let toastT = 0;
function toast(h, t = 1.6) { const m = $('msg'); m.innerHTML = h; m.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => m.classList.remove('on'), t * 1000); }
function hud() {
  $('coin').textContent = S.coins.toLocaleString(); $('shell').textContent = bagN();
  const h = me.hp[me.act] || 0, f = h / HPM;
  $('hearts').innerHTML = (curK() ? SP[curK()][1] + ' ' : '') + `<i class="hpb"><i style="width:${Math.round(f * 100)}%;background:${f > 0.5 ? '#40c057' : f > 0.25 ? '#fab005' : '#fa5252'}"></i></i> <b>${h}</b>`;
}
function party() {
  const P = $('party'); P.innerHTML = '';
  S.party.forEach((k, i) => { const d = document.createElement('div'); d.className = 'pc' + (i === me.act ? ' on' : '') + (me.hp[i] <= 0 ? ' ko' : ''); d.innerHTML = `<span class="ty">${SP[k][2]}</span>${SP[k][1]}<small>${i + 1} ${SP[k][0]}</small>`; d.onpointerdown = e => { e.preventDefault(); swapTo(i); }; P.appendChild(d); });
}

// ---------- 시작: 3마리 고르기 ----------
function pickScreen() {
  const G = $('pickG'), sel = S.party.slice(0, 3).filter(k => SP[k]); G.innerHTML = '';
  const go = $('pickGo'), upd = () => { go.disabled = sel.length !== 3; go.textContent = `모험 시작 (${sel.length}/3)`; };
  for (const k in SP) {
    const b = document.createElement('div'); b.className = 'sp' + (sel.includes(k) ? ' sel' : ''); b.innerHTML = `${SP[k][1]}<small>${SP[k][0]}</small><em>${SP[k][2]}</em>`;
    b.onclick = () => { const i = sel.indexOf(k); if (i >= 0) sel.splice(i, 1); else if (sel.length < 3) sel.push(k); b.classList.toggle('sel', sel.includes(k)); upd(); };
    G.appendChild(b);
  }
  upd(); $('mPick').classList.remove('hide');
  go.onclick = async () => { S.party = sel.slice(); save(); $('mPick').classList.add('hide'); await start(); };
}
// ---------- 튜토리얼: 3마리를 고른 직후 한 번. 건너뛰기는 늘 보여요. ❓로 다시 볼 수 있어요 ----------
const TUT = [
  { t: '안녕하세요! 해변 모험을 시작하기 전에 하나씩 직접 해 봐요. 왼쪽 아래 <b>조이스틱</b>을 밀어 걸어 보세요. (PC는 방향키·WASD)', el: 'joy', ev: 'move' },
  { t: '<b>밀기</b> 버튼은 공격이에요. 눌러 보세요. 꽃게를 때리면 머리 위에 데미지 숫자가 떠요. (PC는 Space)', el: 'bA', ev: 'A' },
  { t: '<b>묶기</b>는 앞의 꽃게를 2초 동안 못 움직이게 해요. 눌러 보세요. (PC는 J)', el: 'bB', ev: 'B' },
  { t: '오른쪽 동그라미 <b>1·2·3</b>을 눌러 캐릭터를 바꿔요. 바꿔 보세요. 힘 → 단단 → 재주 → 날쌤 → 힘 순서로 강해요. 꽃게는 단단이라 힘 캐릭터가 2배로 세요.', el: 'party', ev: 'swap' },
  { t: '체력은 머리 위·발밑 막대와 위쪽 숫자로 보여요. 0이 되면 기절하고 다음 캐릭터로 바뀌어요. 촌장님께 가면 다시 기운을 차려요.', el: 'hearts', ev: 'next' },
  { t: '모래밭의 조개·소라·불가사리·진주 조개는 지나가기만 해도 주워요. 마을 <b>상점</b>에서 코인으로 바꿔요.', el: null, ev: 'next' },
  { t: '오른쪽 위 <b>퀘스트 칸</b>에 할 일과 진행 수가 늘 보여요. 눌러서 자세히 보세요.', el: 'quest', ev: 'quest' },
  { t: '왼쪽 위 <b>미니맵</b>이에요. 흰 화살표가 나, 빨간 점이 꽃게, 반짝이는 별이 지금 갈 곳이에요. 바닥의 <b>금색 화살표</b>를 따라가면 그곳까지 길을 알려 줘요.', el: 'mini', ev: 'next' },
  { t: '마을 <b>의뢰판</b>에서는 하루 의뢰를 받아 코인을 더 벌어요. 다 하면 북쪽 <b>동굴</b>의 바위를 밀고, 스핑크스 문제 5개를 맞히면 보상을 받아요.', el: null, ev: 'next' },
  { t: '준비 끝! 먼저 <b>촌장 알파카</b>에게 가서 말을 걸어 보세요. 다시 보고 싶으면 위쪽 ❓를 누르면 돼요.', el: null, ev: 'next', last: 1 },
];
const tut = { on: false, i: 0, x: 0, z: 0 };
function tutShow() {
  document.querySelectorAll('.tutHi').forEach(e => e.classList.remove('tutHi'));
  const st = TUT[tut.i]; $('tutN').textContent = '튜토리얼 ' + (tut.i + 1) + '/' + TUT.length; $('tutT').innerHTML = st.t;
  $('tutNext').classList.toggle('hide', st.ev !== 'next'); $('tutNext').textContent = st.last ? '시작하기' : '다음';
  if (st.el && $(st.el)) $(st.el).classList.add('tutHi'); tut.x = me.x; tut.z = me.z;
}
function tutStart() { tut.on = true; tut.i = 0; $('tut').classList.remove('hide'); tutShow(); }
function tutEnd() { tut.on = false; $('tut').classList.add('hide'); document.querySelectorAll('.tutHi').forEach(e => e.classList.remove('tutHi')); S.tut = 1; save(); }
function tutEv(ev) { if (!tut.on) return; const st = TUT[tut.i]; if (st.ev !== ev) return; if (st.last) return tutEnd(); tut.i++; setTimeout(tutShow, ev === 'quest' ? 50 : 350); }
async function start() {
  $('load').classList.remove('hide');
  await Promise.all(S.party.map(loadSp));
  heal(); me.act = 0; buildMe(); mode = 'field'; paused = false;
  for (const id of ['hud', 'quest', 'party', 'joy', 'btns', 'tip']) $(id).classList.remove('hide');
  if (matchMedia && matchMedia('(pointer:fine)').matches) $('joy').classList.add('hide');
  hud(); party(); questHud(); $('load').classList.add('hide');
  if (!S.tut) tutStart(); else toast(S.qi === 0 && !S.qa ? '🦙 촌장 알파카에게 가서 말을 걸어 봐요(E 또는 말걸기)' : '다시 왔어요!', 2.4);
}
// 모델(glb)을 고치면 boot 안의 MV를 올려요. 폰에 예전 파일이 남지 않게 주소 뒤에 붙어요
async function boot() {
  setup3d(); setupTouch();
  try { const r = await fetch(ROOT + 'questions.json?v=' + VER); QB = await r.json(); if (!Array.isArray(QB)) QB = QB.q || []; } catch (e) { QB = []; }
  // 모델 스레드가 만든 스핑크스·꽃게(rpg/models/, props.js 로 읽어요)
  if (window.OXProps) { OXProps.cfg.base = ''; const MV = '12-27-8', f0 = window.fetch.bind(window); window.fetch = (u, o) => f0(typeof u === 'string' && /^models\/[\w-]+\.glb$/.test(u) ? u + '?v=' + MV : u, o); await Promise.all(['crab-lo', 'cave', 'boulder', 'shop', 'quest-board', 'pickups'].map(n => OXProps.load('models/' + n).catch(() => null))); OXProps.load('models/sphinx').catch(() => null); } // 스핑크스는 동굴에서만 쓰니 뒤에서 읽어요
  const [claw, bush, tree, h1, h2, h3] = await Promise.all([loadGlb('props/claw.glb'), loadGlb('props/bush.glb'), loadGlb('props/tree-pine.glb'), loadGlb('props/hill-1.glb'), loadGlb('props/hill-2.glb'), loadGlb('props/hill-3.glb'), loadSp('alpaca'), loadSp('cat')]);
  buildField(claw, bush, tree, [h1, h2, h3]);
  $('load').classList.add('hide');
  let last = performance.now();
  const loop = now => { step((now - last) / 1000); last = now; renderer.render(scene, cam); requestAnimationFrame(loop); };
  window.__rpgRender = () => renderer.render(scene, cam);
  requestAnimationFrame(loop);
  if (S.tut == null && S.party.length === 3) { S.tut = 1; save(); } // 이미 하던 사람은 튜토리얼 없이 그대로
  if (S.party.length === 3 && S.party.every(k => SP[k])) await start(); else pickScreen();
}
window.__rpg = { questHud, tutStart, tutEnd, ART, PICK, shopTalk, boardTalk, sellAll, get S() { return S; }, me, world, cave, step, act, talk, swapTo, get mode() { return mode; }, get paused() { return paused; }, set paused(v) { paused = v; }, N, QUESTS, chiefTalk, caveEnter, closeModal, keys, joy, CHIEF, GATE, BOARD, SHOP };
boot().catch(e => { const L = $('load'); L.classList.remove('hide'); L.textContent = '불러오다 멈췄어요: ' + (e && e.message || e); });
})();
