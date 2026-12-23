// 걷기 붙이기: node apply.js <preview/game.js> <preview/index.html>
// 두 파일을 그 자리에서 고쳐요. 자리를 못 찾으면 아무것도 쓰지 않고 멈춰요. 이미 붙어 있으면 그대로 둬요.
const fs = require('fs');
function game(s) {
  if (s.includes('OXWalk.track')) return s.replace("if (OXWalk.GAIT[k]) MODEL_SPECS", "if (OXWalk.GAIT[k] || k === 'snake') MODEL_SPECS"); // 먼저 붙인 것(12-24 10:40)이면 뱀 주소만 더해요
  const rep = (name, a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(name + ': 자리가 ' + n + '곳이에요'); s = s.replace(a, () => b); };
  // 1 새 모델 주소(walk/ 폴더). 뱀은 뼈대는 그대로, 무늬만 다듬은 것
  rep('모델 주소', 'const models = {};', "const models = {}; if (window.OXWalk) for (const k in MODEL_SPECS) if (OXWalk.GAIT[k] || k === 'snake') MODEL_SPECS[k].url = 'walk/' + MODEL_SPECS[k].url; // 걷는 뼈대가 든 모델");
  rep('파일 크기', 'const total = MODEL_BYTES[name] ||', "const total = MODEL_BYTES[name.replace('walk/', '')] ||");
  // 2 부모가 있는 뼈
  rep('뼈 만들기', "    pose.add(root); root.position.y = 0.015; const sk", "    const WB = window.OXWalk && OXWalk.bones(M.rig); if (WB) { bones = WB.bones; inv.length = 0; inv.push(...WB.inv); }\n    pose.add(bones[0]); bones[0].position.y = 0.015; const sk");
  rep('걸음 준비', "addLids(out, sp); if (sp === 'snake'", "if (window.OXWalk) OXWalk.setup(out, M.rig); addLids(out, sp); if (sp === 'snake'");
  // 3 기술·춤 자세는 따로 기억해 두고(userData.r) 걸음은 그 위에 더해요
  rep('옛 걷기 끄기', 'const w = ms.walk || 0, walking = w > 0,', 'const w = ms.gait ? 0 : ms.walk || 0, walking = w > 0,');
  rep('자세 부드럽게', "const v = T[k] || [0, 0, 0]; bn.rotation.x +=", "const v = T[k] || [0, 0, 0]; const br = bn.userData.r; if (br) { br.x += (v[0] - br.x) * sm; br.y += (v[1] - br.y) * sm; br.z += (v[2] - br.z) * sm; bn.rotation.set(br.x, br.y, br.z); continue; } bn.rotation.x +=");
  rep('등 굽히기', 'float w0 = dot( skinWeight, vec4( equal( skinIndex, vec4( 0.0 ) ) ) );', 'float w0 = dot( skinWeight, vec4( equal( skinIndex, vec4( 0.0 ) ) ) + vec4( equal( skinIndex, vec4( 9.0 ) ) ) );');
  // 4 매 프레임
  rep('통통 튀기', 'y += ms.bob; }', 'if (!ms.gait) y += ms.bob; }');
  rep('한 칸 콩', 'y += Math.sin((1 - e.hop) * Math.PI) * 0.08; }', 'y += Math.sin((1 - e.hop) * Math.PI) * 0.08 * (ms.gait ? 1 - ms.gait.w : 1); }'); // 걸을 때는 걸음이 대신해요
  rep('탄 캐릭터', "y = t.mesh.root.position.y + t.mesh.G.top * (t.size > 1 ? 2.7 : 1); }", "y = t.mesh.root.position.y + (t.mesh.G.top + (t.mesh.gait ? t.mesh.gait.g.position.y : 0)) * (t.size > 1 ? 2.7 : 1); }");
  rep('걸음 세기', '    if (ms.snk) snakeCrawl(e, ms, dt);', '    if (ms.gait) OXWalk.track(e, ms, dt, !e.jump && !e.fly && !e.fall && !e.frozen && !e.under && !(e.ride >= 0));\n    if (ms.snk) snakeCrawl(e, ms, dt);');
  rep('걸음 자세', '    if (ms.bones) animRig(e, ms, dt, now, dancing);', '    if (ms.bones) animRig(e, ms, dt, now, dancing);\n    if (ms.gait) OXWalk.pose(e, ms, dt, now, dancing || e.kickT > 0 || e.spitT > 0 || !!e.jump || !!e.fly || !!e.fall || e.stun > 0 || e.ride >= 0);');
  return s;
}
function index(h) {
  if (h.includes('walk.js')) return h;
  const m = h.match(/<script src="preview\/game\.js(\?v=[^"]*)?"><\/script>/); if (!m) throw new Error('index.html: game.js 자리를 못 찾았어요');
  return h.replace(m[0], () => `<script src="preview/walk.js${m[1] || ''}"></script>\n` + m[0]);
}
module.exports = { game, index };
if (require.main === module) { const [, , g, i] = process.argv, a = game(fs.readFileSync(g, 'utf8')), b = i && index(fs.readFileSync(i, 'utf8')); fs.writeFileSync(g, a); if (i) fs.writeFileSync(i, b); console.log('붙였어요'); }
