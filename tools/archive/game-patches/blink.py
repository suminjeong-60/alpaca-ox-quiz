import sys,json
p=sys.argv[1]; s=open(p,encoding='utf-8').read()
def rep(a,b,cnt=1):
    global s
    assert s.count(a)==cnt, (a[:70], s.count(a)); s=s.replace(a,b)
eyes=open('/home/user/rig/eyes.js').read()
rep("// ---------- 뼈대 동작: 걷기, 기술 A·B, 춤 ----------", eyes+"""
const lidGeo = new THREE.SphereGeometry(1, 14, 8), lidMats = {}, _zAx = new THREE.Vector3(0, 0, 1);
function addLids(ms, sp) { // 눈 위에 털 색 눈꺼풀을 덮어 두고, 깜박일 때만 보여요
  const E = EYES[sp]; if (!E) return;
  const mat = lidMats[sp] || (lidMats[sp] = new THREE.MeshLambertMaterial({ color: E.c, skinning: false }));
  const head = ms.bones && ms.bones[1], hp = head ? head.position : new THREE.Vector3();
  const ax = (Math.abs(E.e[0][0]) + Math.abs(E.e[1][0])) / 2; // 좌우 대칭으로
  ms.lids = E.e.map(([x, y, z, r, nx, ny, nz]) => {
    const n = new THREE.Vector3(nx, ny, nz).normalize(), m = new THREE.Mesh(lidGeo, mat);
    const base = new THREE.Vector3(Math.sign(x) * ax, y, z).addScaledVector(n, r * 0.35);
    m.quaternion.setFromUnitVectors(_zAx, n); m.userData = { base: base.sub(hp), r }; m.visible = false; m.position.copy(m.userData.base);
    (head || ms.pose).add(m); return m;
  });
}
function blink(e, ms, now) { // 2초마다 눈 깜박, 캐릭터마다 시작을 엇갈리게
  if (!ms.lids) return;
  const ph = ((now / 1000 + e.id * 0.613) % 2), d = 0.16, f = ph < d ? Math.sin(ph / d * Math.PI) : 0;
  for (const m of ms.lids) { const r = m.userData.r; m.visible = f > 0.04 && ms.pose.visible; if (!m.visible) continue;
    m.scale.set(r, r * Math.max(0.08, f), r * 0.5); m.position.copy(m.userData.base); m.position.y += (1 - f) * r * 0.7; }
}
// ---------- 뼈대 동작: 걷기, 기술 A·B, 춤 ----------""")
rep("return { root, pose, legs, arms, mat, G, hat: null, bubble: null, hi, lo, model: true, half: M.half, bones, sp };",
    "const out = { root, pose, legs, arms, mat, G, hat: null, bubble: null, hi, lo, model: true, half: M.half, bones, sp }; addLids(out, sp); return out;")
rep("    if (ms.bones) animRig(e, ms, dt, now, dancing);\n", "    if (ms.bones) animRig(e, ms, dt, now, dancing);\n    if (ms.lids) blink(e, ms, now);\n")
open(p,'w',encoding='utf-8').write(s); print('ok')
