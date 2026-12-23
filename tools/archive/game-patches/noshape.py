import sys
p=sys.argv[1]; s=open(p,encoding='utf-8').read()
a=s.index("let booted = false;"); b=s.index("  try {\n    const res = await fetch('questions.json');")
new='''let booted = false;
async function boot() {
  const nM = Object.keys(MODEL_SPECS).length; let doneM = 0, slow = false; const t0 = performance.now();
  const show = () => { if ($('loading').classList.contains('hide')) return; $('loading').textContent = (slow ? '인터넷이 느려서 조금 더 걸려요. 3D 캐릭터를 계속 불러오는 중… ' : '캐릭터 불러오는 중… ') + `${doneM}/${nM}`; };
  const slowT = setInterval(() => { if (!slow && performance.now() - t0 > 20000) { slow = true; show(); } }, 1000);
  // 옛 도형 캐릭터는 절대 쓰지 않아요: 3D 캐릭터가 모두 올 때까지 불러오기 화면을 두고, 실패하면 자동으로 다시 받아요
  const loadRetry = async (sp, m) => { for (let k = 0; ; k++) { try { return await loadAlpacaModel(m.url, m.h); } catch (e) { slow = true; show(); console.warn(SPECIES[sp].n + ' 3D 캐릭터를 다시 불러와요', e); await new Promise(r => setTimeout(r, Math.min(10000, 2000 * (k + 1)))); } } };
  const modelP = Promise.all(Object.entries(MODEL_SPECS).map(([sp, m]) => loadRetry(sp, m).then(r => { models[sp] = r; if (sp === 'alpaca') alpacaModel = r; doneM++; show(); })));
'''
s=s[:a]+new+s[b:]
s=s.replace("  await modelP;\n  $('loading').classList.add('hide');","  await modelP; clearInterval(slowT);\n  $('loading').classList.add('hide');",1)
assert "clearInterval(slowT)" in s and "lateModel" not in s
open(p,'w',encoding='utf-8').write(s)
