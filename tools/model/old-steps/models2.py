import sys
p=sys.argv[1]; s=open(p,encoding='utf-8').read()
def rep(a,b,cnt=1):
    global s
    assert s.count(a)==cnt, (a[:70], s.count(a)); s=s.replace(a,b)
rep("let alpacaModel = null;\nconst MODEL_H = 1.35, HI_MAX = 12; // 알파카 키(예전 도형 알파카와 같은 높이), 자세한 모양으로 그릴 가까운 알파카 수\n",
"""let alpacaModel = null;
const MODEL_H = 1.35, HI_MAX = 12; // 알파카 키(예전 도형 알파카와 같은 높이), 자세한 모양으로 그릴 가까운 캐릭터 수
// 직접 만든 3D 모델이 있는 캐릭터: 파일, 키, 머리 위치 같은 자리 정보. 못 불러오면 그 캐릭터만 도형으로 그려요
const MODEL_SPECS = { alpaca: { url: 'alpaca-game.glb', h: MODEL_H, g: 'alpaca3d' }, cat: { url: 'cat-game.glb', h: 1.2, g: 'cat3d' }, bichon: { url: 'bichon-game.glb', h: 1.2, g: 'bichon3d' } };
const models = {};
SPECIES_GEO.cat3d = { tagY: 1.42, hat: [1.07, 0.04], head: [0.85, 0.3], mouth: 0.54, top: 1.1, sweatW: 1.7, kickTilt: 0.35 };
SPECIES_GEO.bichon3d = { tagY: 1.42, hat: [1.16, 0.07], head: [0.86, 0.26], mouth: 0.63, top: 1.18, sweatW: 1.9, kickTilt: 0.35 };
""")
rep("async function loadAlpacaModel(url) {", "async function loadAlpacaModel(url, H = MODEL_H) {")
rep("k = MODEL_H / (bb.max.y - bb.min.y)", "k = H / (bb.max.y - bb.min.y)")
rep("  if (cleanSp(sp) === 'alpaca' && alpacaModel) return makeModelAlpaca(color);\n",
    "  if (models[cleanSp(sp)]) return makeModelAlpaca(color, cleanSp(sp));\n")
rep("""function makeModelAlpaca(color) { // 사용자가 만든 3D 알파카: 뼈대가 없어서 몸 전체로 움직여요
  const G = SPECIES_GEO.alpaca3d, root = new THREE.Group(), pose = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color, map: alpacaModel.tex });
  const hi = new THREE.Mesh(alpacaModel.hi, mat), lo = new THREE.Mesh(alpacaModel.lo, mat);""",
"""function makeModelAlpaca(color, sp = 'alpaca') { // 사용자가 만든 3D 캐릭터(알파카·고양이·비숑): 뼈대가 없어서 몸 전체로 움직여요
  const M = models[sp], G = SPECIES_GEO[MODEL_SPECS[sp].g], root = new THREE.Group(), pose = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color, map: M.tex });
  const hi = new THREE.Mesh(M.hi, mat), lo = new THREE.Mesh(M.lo, mat);""")
# cat punch: model has no arms -> lunge forward with the whole body
rep("else if (sp === 'cat') { for (const r of ms.arms) r.rotation.x = -a * 1.7; ms.pose.rotation.x = -a * 0.2; }",
    "else if (sp === 'cat') { for (const r of ms.arms) r.rotation.x = -a * 1.7; ms.pose.rotation.x = -a * (ms.model ? 0.3 : 0.2); }")
rep("ms.pose.position.z = u < 0.45 ? -0.06 : 0.12 * Math.sin((u - 0.45) / 0.55 * Math.PI); } else ms.pose.position.z = 0;",
    "ms.pose.position.z = u < 0.45 ? -0.06 : 0.12 * Math.sin((u - 0.45) / 0.55 * Math.PI); } else ms.pose.position.z = ms.model && e.sp === 'cat' && e.kickT > 0 ? Math.sin((1 - e.kickT / 0.35) * Math.PI) * 0.18 : 0; // 모델 고양이 펀치는 몸 전체로 앞으로")
rep("""  const modelP = Promise.race([loadAlpacaModel('alpaca-game.glb'), new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 8000))])
    .then(m => { alpacaModel = m; }, err => { alpacaModel = null; console.warn('알파카 모델을 못 불러와서 도형 알파카를 써요', err); });""",
"""  const modelP = Promise.all(Object.entries(MODEL_SPECS).map(([sp, m]) => Promise.race([loadAlpacaModel(m.url, m.h), new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 10000))])
    .then(r => { models[sp] = r; if (sp === 'alpaca') alpacaModel = r; }, err => { delete models[sp]; console.warn(SPECIES[sp].n + ' 모델을 못 불러와서 도형 캐릭터를 써요', err); })));""")
rep("window.__ox = { get model() { return alpacaModel; },", "window.__ox = { get model() { return alpacaModel; }, get models() { return models; },")
open(p,'w',encoding='utf-8').write(s); print('ok')
