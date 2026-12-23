p='/home/user/aq2/game.js'; g=open(p).read()
def rep(old,new,cnt=1):
    global g
    n=g.count(old); assert n==cnt,(n,old[:80]); g=g.replace(old,new)
# rig overrides before arch
rep("  if (ms.arch) { ms.arch.value +=","""  // 새 캐릭터 기술 동작 (기본 몸 동작 위에 덮어써요)
  if (e.kickT > 0 && (ms.sp === 'turtle' || ms.sp === 'squirrel' || ms.sp === 'rabbit' || ms.sp === 'kangaroo')) { const D = ms.sp === 'turtle' || ms.sp === 'rabbit' ? 0.35 : 0.45, u = Math.min(1, 1 - e.kickT / D), a = Math.sin(u * Math.PI);
    if (ms.sp === 'turtle') { set('FL', 0); set('FR', 0); add('head', 0.45 * a); } // 머리 박치기
    else if (ms.sp === 'squirrel') { set('FL', -0.9 * a); set('FR', -0.9 * a); set('BL', 0.7 * a); set('BR', 0.7 * a); add('head', 0.55 * a); } // 뛰어서 박치기
    else if (ms.sp === 'rabbit') { set('FL', -1.6 * a); set('FR', -1.6 * a); set('BL', 0); set('BR', 0); add('head', -0.15 * a); } // 앞발차기
    else { set('BL', -1.5 * a); set('BR', -1.5 * a); add('tail', 0.7 * a); add('head', -0.2 * a); } // 꼬리로 받치고 두 발 차기
  }
  if (e.spitT > 0 && OWN_B.has(ms.sp)) { const u = Math.min(1, 1 - e.spitT / (e.spitD || 0.6)), env = bEnv(u); arch = 0;
    for (const k of ['FL', 'FR', 'BL', 'BR', 'tail']) if (T[k]) T[k] = [0, 0, 0];
    if (ms.sp === 'kangaroo') { const L = u < 0.5, k = Math.sin((u % 0.5) * 2 * Math.PI); set(L ? 'FL' : 'FR', -1.8 * k, 0, (L ? 0.2 : -0.2) * k); add('head', 0.15 * env); } // 더블펀치
    else if (ms.sp === 'squirrel') { const k = Math.sin(u * 30), h = Math.sin(u * 15); set('FL', -1.5 + k * 0.5, 0, 0.4); set('FR', -1.5 - k * 0.5, 0, -0.4); add('head', 0, 0, h * 0.35 * env); add('tail', 0, h * 0.8 * env); } // 귀여운 춤
    else if (ms.sp === 'snake') { add('head', 0.6 * bThrust(u)); } // 물기
    else if (ms.sp === 'rabbit') { add('head', u < 0.4 ? -0.4 * (u / 0.4) : 0.6 * Math.sin((u - 0.4) / 0.6 * Math.PI)); } // 박치기
  }
  if (ms.sp === 'turtle') { const tgt = e.shell > 0 && e.alive ? 0.12 : 1; ms.shellK = (ms.shellK == null ? 1 : ms.shellK) + (tgt - (ms.shellK == null ? 1 : ms.shellK)) * Math.min(1, dt * 14);
    for (const k of ['head', 'FL', 'FR', 'BL', 'BR', 'tail']) { const bn = b[RB[k]]; if (bn) bn.scale.setScalar(Math.max(0.05, ms.shellK)); } } // 등껍질 숨기: 머리·다리·꼬리를 쏙
  if (e.ride >= 0 && e.mount) { set('FL', -0.3, 0, 0.35); set('FR', -0.3, 0, -0.35); set('BL', 0.3); set('BR', 0.3); } // 태운 등에 꼭 붙어 앉기
  if (ms.arch) { ms.arch.value +=""")
# star geometry after heartGeo
rep("const chestObjs = [];","""const starShape = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.07 : 0.17, a = i / 10 * Math.PI * 2 + Math.PI / 2; i ? starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r) : starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
const starGeo = new THREE.ShapeGeometry(starShape), starMat = new THREE.MeshBasicMaterial({ color: '#ffd83a', side: THREE.DoubleSide }), charmGeo = new THREE.ShapeGeometry(heartShape).scale(0.45, 0.45, 0.45), charmMat = new THREE.MeshBasicMaterial({ color: '#ff7aa8', side: THREE.DoubleSide });
function headRing(ms, key, geo, mat, on, now, sp) { // 머리 위로 도는 별(마비)·하트(춤에 홀림)
  if (!on) { if (ms[key]) ms[key].visible = false; return; }
  if (!ms[key]) { ms[key] = new THREE.Group(); for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(geo, mat); m.userData.ph = i / 3; ms[key].add(m); } ms.root.add(ms[key]); }
  const r = ms[key]; r.visible = true; r.position.y = (ms.G.tagY || 1.3) - 0.22;
  for (const m of r.children) { const a = (now / 1000 * sp + m.userData.ph) * Math.PI * 2; m.position.set(Math.cos(a) * 0.38, Math.sin(a * 2) * 0.04, Math.sin(a) * 0.38); m.lookAt(camera.position); }
}
const chestObjs = [];""")
rep("    else if (ms.shocked) { ms.shocked = false; if (e !== goldE) ms.mat.emissive.setRGB(0, 0, 0); }\n","""    else if (ms.shocked) { ms.shocked = false; if (e !== goldE) ms.mat.emissive.setRGB(0, 0, 0); }
    { const pz = e.poison > 0 && e.alive; if (pz !== !!ms.poisoned && e !== goldE && !(e.shock > 0)) { ms.poisoned = pz; if (pz) { ms.col0 = ms.mat.color.clone(); ms.mat.color.multiply(new THREE.Color(0.72, 0.42, 0.95)); ms.mat.emissive.setRGB(0.2, 0.02, 0.3); } else { if (ms.col0) ms.mat.color.copy(ms.col0); ms.mat.emissive.setRGB(0, 0, 0); } } } // 맹독: 보라색
    headRing(ms, 'starRing', starGeo, starMat, e.stars > 0 && e.alive, now, 0.9); headRing(ms, 'charmRing', charmGeo, charmMat, e.charm > 0 && e.alive && !(e.stars > 0), now, 0.6);
""")
open(p,'w').write(g); print('ok')
