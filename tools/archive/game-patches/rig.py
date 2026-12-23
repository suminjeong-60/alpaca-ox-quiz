import sys
p=sys.argv[1]; s=open(p,encoding='utf-8').read()
def rep(a,b,cnt=1):
    global s
    assert s.count(a)==cnt, (a[:70], s.count(a)); s=s.replace(a,b)
# loader: skin attributes + rig info
rep("n = { SCALAR: 1, VEC2: 2, VEC3: 3 }[a.type]", "n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type]")
rep("    if (pr.attributes.NORMAL != null) g.setAttribute('normal',",
    "    if (pr.attributes.JOINTS_0 != null && pr.attributes.WEIGHTS_0 != null) { g.setAttribute('skinIndex', new THREE.BufferAttribute(acc(pr.attributes.JOINTS_0), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(Float32Array.from(acc(pr.attributes.WEIGHTS_0), v => v / 255), 4)); }\n    if (pr.attributes.NORMAL != null) g.setAttribute('normal',")
rep("  return { hi: geos[0], lo: geos[1] || geos[0], tex };",
    "  const rig = J.asset && J.asset.extras && J.asset.extras.rig && geos[0].getAttribute('skinIndex') ? J.asset.extras.rig : null; // 뼈 자리(앞발·뒷발·머리·꼬리·날개)\n  return { hi: geos[0], lo: geos[1] || geos[0], tex, rig };")
# mesh: skinned with a per-character skeleton
rep("""  const mat = new THREE.MeshLambertMaterial({ color, map: M.tex });
  const hi = new THREE.Mesh(M.hi, mat), lo = new THREE.Mesh(M.lo, mat);""",
"""  const mat = new THREE.MeshLambertMaterial({ color, map: M.tex, skinning: !!M.rig });
  let hi, lo, bones = null;
  if (M.rig) { // 캐릭터마다 뼈대를 따로: 0 몸, 1 머리, 2·3 앞발(왼·오), 4·5 뒷발, 6 꼬리, 7·8 날개
    hi = new THREE.SkinnedMesh(M.hi, mat); lo = new THREE.SkinnedMesh(M.lo, mat);
    const root = new THREE.Bone(); bones = [root];
    const inv = [new THREE.Matrix4()];
    for (let i = 1; i < M.rig.pivots.length; i++) { const p = M.rig.pivots[i], b = new THREE.Bone(); b.position.set(p[0], p[1], p[2]); root.add(b); bones.push(b); inv.push(new THREE.Matrix4().makeTranslation(-p[0], -p[1], -p[2])); }
    hi.add(root); const sk = new THREE.Skeleton(bones, inv); hi.bind(sk, new THREE.Matrix4()); lo.bind(sk, new THREE.Matrix4());
  } else { hi = new THREE.Mesh(M.hi, mat); lo = new THREE.Mesh(M.lo, mat); }""")
rep("return { root, pose, legs, arms, mat, G, hat: null, bubble: null, hi, lo, model: true, half: M.half };",
    "return { root, pose, legs, arms, mat, G, hat: null, bubble: null, hi, lo, model: true, half: M.half, bones, sp };")
# call the rig animation after all body poses are set
rep("    } else { if (ms.danceY) { ms.danceY = 0; ms.pose.position.x = 0; }",
    "    } else { if (ms.danceY) { ms.danceY = 0; ms.pose.position.x = 0; }", 1)
i=s.index("    } else { if (ms.danceY) { ms.danceY = 0; ms.pose.position.x = 0; }"); j=s.index("\n",i)
s=s[:j+1]+"    if (ms.bones) animRig(e, ms, dt, now, dancing);\n"+s[j+1:]
# the animation code
rep("const _lodList = [];", r"""// ---------- 뼈대 동작: 걷기, 기술 A·B, 춤 ----------
const RB = { head: 1, FL: 2, FR: 3, BL: 4, BR: 5, tail: 6, WL: 7, WR: 8 };
function animRig(e, ms, dt, now, dancing) {
  const sp = ms.sp, b = ms.bones, T = {}; // T[bone] = [rx, ry, rz]
  const set = (k, x = 0, y = 0, z = 0) => { T[k] = [x, y, z]; };
  const add = (k, x = 0, y = 0, z = 0) => { const t = T[k] || [0, 0, 0]; T[k] = [t[0] + x, t[1] + y, t[2] + z]; };
  const t = now / 1000 + e.id * 0.37;
  if (e.frozen) return; // 얼음: 그 자세 그대로
  // 걷기: 대각선 다리끼리 같이(앞왼+뒷오른), 새·두더지는 두 발 번갈아
  const w = ms.walk || 0, walking = w > 0 && !e.ride >= 0 ? w > 0 : w > 0, sw = walking ? Math.sin(w) : 0;
  const quad = sp === 'alpaca' || sp === 'cat' || sp === 'bichon' || sp === 'lizard';
  if (quad) { const g = sp === 'lizard' ? 0.5 : sp === 'bichon' ? 0.42 : 0.6; add('FL', sw * g); add('BR', sw * g); add('FR', -sw * g); add('BL', -sw * g); if (sp === 'lizard' && walking) { add('FL', 0, 0, 0.2 * Math.abs(sw)); add('FR', 0, 0, -0.2 * Math.abs(sw)); } }
  else { add('BL', -Math.max(0, sw) * 0.7); add('BR', -Math.max(0, -sw) * 0.7); } // 두 발: 들어 올리며 번갈아
  if (sp === 'mole' && walking) { add('FL', -sw * 0.5); add('FR', sw * 0.5); }
  if (sp === 'bird' && walking) { add('WL', 0, 0, 0.15 + Math.abs(sw) * 0.2); add('WR', 0, 0, -0.15 - Math.abs(sw) * 0.2); }
  // 숨쉬기·꼬리
  add('head', Math.sin(t * 2.1) * 0.03);
  add('tail', 0, Math.sin(t * (walking ? 9 : 2.5)) * (walking ? 0.35 : 0.18));
  // 기술 A (kickT 0.35초)
  if (e.kickT > 0) { const u = 1 - e.kickT / 0.35, a = Math.sin(u * Math.PI);
    if (sp === 'alpaca') { set('BL', 1.4 * a); set('BR', 1.4 * a); add('head', -0.2 * a); add('tail', -0.6 * a); } // 뒷발차기: 두 뒷발을 뒤로 뻗기
    else if (sp === 'cat') { const L = u < 0.5, k = Math.sin((u % 0.5) * 2 * Math.PI); set(L ? 'FL' : 'FR', -1.7 * k, 0, (L ? 0.25 : -0.25) * k); add('head', 0.15 * a); } // 냥냥펀치: 앞발 번갈아 두 번
    else if (sp === 'bichon') { set('BL', 0.2 * a, 0, 1.2 * a); add('tail', 0, 0, 0); } // 오줌싸기: 한쪽 뒷발 들기
    else if (sp === 'bird') { const f = a * (0.9 + 0.5 * Math.sin(u * 28)); set('WL', 0, 0, 1.5 * f); set('WR', 0, 0, -1.5 * f); } // 날개치기: 양 날개 활짝 펄럭
    else if (sp === 'lizard') { set('FL', -1.0 * a, 0, 0.5 * a); set('FR', -1.0 * a, 0, -0.5 * a); set('BL', 0.6 * a); set('BR', 0.6 * a); add('tail', -0.5 * a, Math.sin(u * 20) * 0.5 * a); } // 올라타기: 뛰어오르며 네 발 뻗기
    else if (sp === 'mole') { const k = Math.sin(u * 26); set('FL', -0.9 + 0.8 * k, 0, 0.2); set('FR', -0.9 - 0.8 * k, 0, -0.2); add('head', 0.3 * a); } // 땅파기: 앞발로 번갈아 파기
  }
  // 기술 B (spitT 0.4초)
  if (e.spitT > 0) { const u = 1 - e.spitT / 0.4, back = u < 0.45, a = back ? u / 0.45 : Math.sin((u - 0.45) / 0.55 * Math.PI);
    if (sp === 'alpaca') add('head', back ? -0.45 * a : 0.55 * a); // 침: 고개 젖혔다가 퉤
    else if (sp === 'cat') { add('head', back ? -0.2 * a : 0.35 * a); set('FL', -1.1 * (back ? a : 1), 0, 0.3); set('FR', -1.1 * (back ? a : 1), 0, -0.3); } // 하악질: 두 앞발 들고 고개 내밀기
    else if (sp === 'bichon') { add('head', Math.sin(u * 30) * 0.3); add('tail', 0, Math.sin(u * 40) * 0.6); } // 짖기: 고개를 멍멍
    else if (sp === 'bird') add('head', Math.abs(Math.sin(u * 3 * Math.PI)) * 0.35); // 부리쪼기: 콕콕콕
    else if (sp === 'lizard') add('head', back ? -0.25 * a : 0.4 * Math.abs(Math.sin(u * 4 * Math.PI))); // 낼름: 고개 내밀기
    else if (sp === 'mole') { set('FL', -1.8 * a, 0, 0.4 * a); set('FR', -1.8 * a, 0, -0.4 * a); } // 나오기: 두 팔 번쩍
  }
  // 올라탄 도마뱀은 다리로 꼭 붙잡기
  if (e.ride >= 0 && sp === 'lizard') { set('FL', 0, 0, 0.7); set('FR', 0, 0, -0.7); set('BL', 0, 0, 0.6); set('BR', 0, 0, -0.6); }
  // 춤: 캐릭터마다 다르게
  if (dancing) { const k = Math.sin(t * 9), h = Math.sin(t * 4.5);
    if (sp === 'alpaca') { set('FL', -1.3 + k * 0.45); set('FR', -1.3 - k * 0.45); add('head', h * 0.15); add('tail', 0, k * 0.6); }
    else if (sp === 'cat') { set('FL', -1.6 + k * 0.4, 0, 0.3); set('FR', -1.6 - k * 0.4, 0, -0.3); add('tail', 0, 0, h * 0.5); add('head', 0, 0, h * 0.15); } // 냥냥 손 흔들기
    else if (sp === 'bichon') { set('FL', -1.4 + Math.abs(k) * 0.4); set('FR', -1.4 + Math.abs(k) * 0.4); add('tail', 0, Math.sin(t * 30) * 0.7); add('head', 0, 0, h * 0.2); } // 앞발 모아 조르기, 꼬리 살랑
    else if (sp === 'bird') { set('WL', 0, 0, 1.1 + k * 0.6); set('WR', 0, 0, -1.1 - k * 0.6); set('BL', -Math.max(0, k) * 0.6); set('BR', -Math.max(0, -k) * 0.6); add('head', 0, 0, h * 0.2); }
    else if (sp === 'lizard') { set('FL', -1.2 + k * 0.5, 0, 0.4); set('FR', -1.2 - k * 0.5, 0, -0.4); add('tail', 0, h * 0.9); add('head', k * 0.1); }
    else if (sp === 'mole') { const c = Math.abs(Math.sin(t * 6)); set('FL', -1.3, -0.6 * c, 0.2); set('FR', -1.3, 0.6 * c, -0.2); add('head', 0, 0, h * 0.2); } // 박수
    if (sp === 'bird' || sp === 'mole') { ms.pose.rotation.x = 0; ms.pose.rotation.z = h * 0.25; ms.pose.position.set(h * 0.05, Math.abs(k) * 0.1, 0); } // 둥근 캐릭터는 서지 않고 좌우로 흔들기
  }
  if (e.stun > 0 && e.alive) { add('head', 0, 0, Math.sin(now / 55) * 0.3); }
  const sm = Math.min(1, dt * 18);
  for (const k in RB) { const bn = b[RB[k]]; if (!bn) continue; const v = T[k] || [0, 0, 0]; bn.rotation.x += (v[0] - bn.rotation.x) * sm; bn.rotation.y += (v[1] - bn.rotation.y) * sm; bn.rotation.z += (v[2] - bn.rotation.z) * sm; }
}
const _lodList = [];""")
# bird: the body wiggle is replaced by wing bones when rigged
rep("if (ms.model) ms.pose.rotation.z = Math.sin(u * 25) * 0.15 * a; }", "if (ms.model && !ms.bones) ms.pose.rotation.z = Math.sin(u * 25) * 0.15 * a; }")
open(p,'w',encoding='utf-8').write(s); print('ok')
