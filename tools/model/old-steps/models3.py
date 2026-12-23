import sys
p=sys.argv[1]; s=open(p,encoding='utf-8').read()
def rep(a,b,cnt=1):
    global s
    assert s.count(a)==cnt, (a[:70], s.count(a)); s=s.replace(a,b)
rep("bichon: { url: 'bichon-game.glb', h: 1.2, g: 'bichon3d' } };",
    "bichon: { url: 'bichon-game.glb', h: 1.2, g: 'bichon3d' }, bird: { url: 'bird-game.glb', h: 1.15, g: 'bird3d' }, lizard: { url: 'lizard-game.glb', h: 0.95, g: 'lizard3d' }, mole: { url: 'mole-game.glb', h: 1.0, g: 'mole3d' } };")
rep("SPECIES_GEO.bichon3d = {", """SPECIES_GEO.bird3d = { tagY: 1.36, hat: [1.12, 0.02], head: [0.86, 0.3], mouth: 0.66, top: 1.1, sweatW: 1.6, kickTilt: 0.35 };
SPECIES_GEO.lizard3d = { tagY: 1.16, hat: [0.93, 0.15], head: [0.72, 0.32], mouth: 0.5, top: 0.9, sweatW: 1.6, kickTilt: 0.35 };
SPECIES_GEO.mole3d = { tagY: 1.22, hat: [0.97, 0.03], head: [0.72, 0.32], mouth: 0.6, top: 0.95, sweatW: 1.7, kickTilt: 0.35 };
SPECIES_GEO.bichon3d = {""")
# bird wing flap: model has no wings -> wiggle the body
rep("else if (sp === 'bird') { for (const r of ms.arms) r.rotation.z = r.userData.sd * a * 1.4; }",
    "else if (sp === 'bird') { for (const r of ms.arms) r.rotation.z = r.userData.sd * a * 1.4; if (ms.model) ms.pose.rotation.z = Math.sin(u * 25) * 0.15 * a; }")
# loading: 20s per model, show progress
rep("""  const modelP = Promise.all(Object.entries(MODEL_SPECS).map(([sp, m]) => Promise.race([loadAlpacaModel(m.url, m.h), new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 10000))])
    .then(r => { models[sp] = r; if (sp === 'alpaca') alpacaModel = r; }, err => { delete models[sp]; console.warn(SPECIES[sp].n + ' 모델을 못 불러와서 도형 캐릭터를 써요', err); })));""",
"""  const nM = Object.keys(MODEL_SPECS).length; let doneM = 0;
  const tick = () => { doneM++; if (!$('loading').classList.contains('hide')) $('loading').textContent = `캐릭터 불러오는 중… ${doneM}/${nM}`; };
  const modelP = Promise.all(Object.entries(MODEL_SPECS).map(([sp, m]) => Promise.race([loadAlpacaModel(m.url, m.h), new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 20000))])
    .then(r => { models[sp] = r; if (sp === 'alpaca') alpacaModel = r; tick(); }, err => { delete models[sp]; tick(); console.warn(SPECIES[sp].n + ' 모델을 못 불러와서 도형 캐릭터를 써요', err); })));""")
open(p,'w',encoding='utf-8').write(s); print('ok')
