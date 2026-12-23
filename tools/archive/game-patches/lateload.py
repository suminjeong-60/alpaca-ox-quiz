import sys
p=sys.argv[1] if len(sys.argv)>1 else '/home/user/site2/game.js'; s=open(p).read()
old="""  const modelP = Promise.all(Object.entries(MODEL_SPECS).map(([sp, m]) => Promise.race([loadAlpacaModel(m.url, m.h), new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 20000))])
    .then(r => { models[sp] = r; if (sp === 'alpaca') alpacaModel = r; tick(); }, err => { delete models[sp]; tick(); console.warn(SPECIES[sp].n + ' 모델을 못 불러와서 도형 캐릭터를 써요', err); })));"""
new="""  // 3D 캐릭터는 60초까지 기다리고, 그래도 늦게 오면 받는 대로 바꿔 끼워요(느린 인터넷에서 옛 도형 캐릭터로 남지 않게)
  const modelP = Promise.all(Object.entries(MODEL_SPECS).map(([sp, m]) => { const load = loadAlpacaModel(m.url, m.h);
    load.then(r => { if (!models[sp]) { models[sp] = r; if (sp === 'alpaca') alpacaModel = r; lateModel(sp); } }, () => {});
    return Promise.race([load, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 60000))])
    .then(r => { models[sp] = r; if (sp === 'alpaca') alpacaModel = r; tick(); }, err => { delete models[sp]; tick(); console.warn(SPECIES[sp].n + ' 모델이 늦어서 잠깐 도형 캐릭터를 써요', err); }); }));"""
assert s.count(old)==1; s=s.replace(old,new)
old2="// ---------- 시작 ----------\nasync function boot() {"
new2="""// ---------- 시작 ----------
let booted = false;
function lateModel(sp) { // 늦게 도착한 3D 캐릭터: 대기실이면 바로, 게임 중이면 다음 판부터
  if (!booted) return;
  if (phase === 'lobby' && mode !== 'client') { newPreview(); renderLobby(); }
  else if (phase === 'lobby' || phase === 'result') { for (const e of ents) if (e.sp === sp && e.mesh && !e.mesh.model) { const c = '#' + e.mesh.mat.color.getHexString(); scene.remove(e.mesh.root); e.mesh = makeAlpacaMesh(c, sp); if (e.human) setHat(e, e.hat); } }
}
async function boot() {"""
assert s.count(old2)==1; s=s.replace(old2,new2)
old3="  newPreview(); openLobby();\n"
assert s.count(old3)==1; s=s.replace(old3,"  newPreview(); openLobby(); booted = true;\n")
open(p,'w').write(s); print('ok')
