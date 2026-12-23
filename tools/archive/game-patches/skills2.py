import sys
p='/home/user/site2/game.js'; s=open(p).read()
def R(old,new,n=1):
    global s
    c=s.count(old); assert c==n,(c,old[:80]); s=s.replace(old,new)
# 설명 글
R("d: '뒷발로 뒤에 있는 캐릭터를 1칸 밀고, 침으로 앞 캐릭터를 5초 묶어요.'","d: '뒷발로 뒤에 있는 캐릭터를 1칸 밀고, 침으로 앞 캐릭터를 5초 묶어요(기술·점프 금지).'")
R("d: '앞에 있는 캐릭터를 펀치로 1칸 밀고, 하악질로 앞쪽 세 줄을 한 번에 묶어요.'","d: '앞에 있는 캐릭터를 펀치로 1칸 밀고, 꼬리를 세우고 등을 굽혀 하악질하면 둘레 1칸의 캐릭터를 모두 5초 묶어요.'")
R("짖기로 앞 캐릭터를 묶어요.'","짖는 소리가 앞으로 퍼져 앞 3칸 안의 캐릭터를 모두 5초 묶어요.'")
R("d: '양 날개 옆 캐릭터를 1칸씩 밀고, 부리로 앞 캐릭터를 묶어요.'","d: '양 날개 옆 캐릭터를 1칸씩 밀고, 몸을 숙여 바로 앞 캐릭터를 부리로 두 번 쪼아 5초 묶어요.'")
R("낼름으로 앞 캐릭터를 묶어요.'","혀로 앞 캐릭터를 아래서 위로 핥으면 5초 동안 묶이고 절반 속도로 느려져요.'")
R("위에 누가 있으면 튀어 올라 옆으로 날아가요.'","위에 누가 있으면 튀어 올라 옆으로 날아가요. 침에 맞으면 5초 동안 땅속 시간이 절반이에요.'")
R("const JUMP_CD = 1,","const B_DUR = { alpaca: 0.4, cat: 0.8, bichon: 0.6, bird: 0.7, lizard: 0.65, mole: 0.4 }; // 기술 B 동작 길이(초)\nconst cdMul = e => (e.fast ? 0.5 : 1) * (e.slow > 0 ? 2 : 1); // 이동 간격 배수: 속도 2배면 절반, 낼름에 핥이면 두 배\nconst JUMP_CD = 1,")
# 기술 B 본체
old_spit=s[s.index("function spit(e) {"):s.index("function spitTick(dt) {")]
new_spit=r'''function spit(e) { // 기술 B: 침뱉기·하악질·짖기·부리쪼기·낼름
  if (phase !== 'answer' || e.spitCd > 0 || !e.alive || e.fly) return;
  e.spitCd = SPIT_CD; e.sc = (e.sc || 0) + 1;
  skillBFx(e, true);
}
function hitLater(e, t, delay) { if (t) spits.push({ m: null, t: -delay, d: 0, target: t.id, from: e.id }); }
function ringHits(e) { // 몸 둘레 1칸(대각선 포함)에 있는 캐릭터
  const s = e.size, hit = new Set();
  for (let x = e.gx - 1; x <= e.gx + s; x++) for (let y = e.gy - 1; y <= e.gy + s; y++) {
    if ((x >= e.gx && x < e.gx + s && y >= e.gy && y < e.gy + s) || x < 0 || y < 0 || x >= W || y >= H) continue;
    const o = occ[y * W + x]; if (o >= 0 && o !== e.id && ents[o] && ents[o].alive) hit.add(o);
  }
  return hit;
}
function lineHits(e, n) { // 정면 앞 n칸 안(몸 너비만큼)의 캐릭터 모두, 가까운 순
  const out = [], seen = new Set(), edge = edgeCells(e, e.fx, e.fy);
  for (let k = 1; k <= n; k++) for (const [x0, y0] of edge) {
    const x = x0 + e.fx * (k - 1), y = y0 + e.fy * (k - 1); if (x < 0 || y < 0 || x >= W || y >= H) continue;
    const o = occ[y * W + x]; if (o >= 0 && o !== e.id && !seen.has(o) && ents[o] && ents[o].alive) { seen.add(o); out.push({ t: ents[o], k }); }
  }
  return out;
}
function peckTarget(e) { // 부리가 닿는 바로 앞 1칸
  const [cx, cy] = centerCell(e), h = Math.floor(e.size / 2), x = cx + e.fx * (h + 1), y = cy + e.fy * (h + 1);
  if (x < 0 || y < 0 || x >= W || y >= H) return null; const o = occ[y * W + x]; return o >= 0 && o !== e.id && ents[o] && ents[o].alive ? ents[o] : null;
}
function bLabel(e) { lblSpit.visible = false; lblSpit = spitLabel(e.sp); lblSpit.visible = true; lblSpit.userData.e = e; lblSpitT = 0.8; }
function skillBFx(e, real) { // real: 방장 화면(맞히기까지), 아니면 손님 화면용 모양만
  const sp = e.sp || 'alpaca'; e.spitT = e.spitD = B_DUR[sp] || 0.4;
  if (sp === 'alpaca' || sp === 'mole') { spitFx(e, real ? frontTarget(e) : clientFront(e), real); return; }
  let hit = [];
  if (sp === 'cat') { if (real) for (const id of ringHits(e)) { hit.push(ents[id]); hitLater(e, ents[id], 0.25); } hissFx(e); }
  else if (sp === 'bichon') { if (real) for (const o of lineHits(e, SPIT_RANGE)) { hit.push(o.t); hitLater(e, o.t, 0.12 + o.k * 0.09); } barkFx(e); }
  else if (sp === 'bird') { const t = real ? peckTarget(e) : null; if (t) { hit.push(t); hitLater(e, t, 0.2); } }
  else if (sp === 'lizard') { const f = real ? frontTarget(e) : clientFront(e); tongueFx(e, f); if (real && f.t) { hit.push(f.t); hitLater(e, f.t, 0.35); } }
  if (e.isPlayer || hit.some(t => t.isPlayer)) {
    bLabel(e);
    if (sp === 'cat') beep(320, 0.35, 'sawtooth', 0.035, 140); else if (sp === 'bichon') { beep(620, 0.1, 'square', 0.04, 380); setTimeout(() => beep(620, 0.1, 'square', 0.04, 380), 260); }
    else if (sp === 'bird') { beep(1500, 0.05, 'triangle', 0.05); setTimeout(() => beep(1500, 0.05, 'triangle', 0.05), 300); } else beep(700, 0.2, 'sine', 0.04, 1300);
  }
}
'''
new_spit+=old_spit[old_spit.index("function spitFx(e, f, real) {"):]
s=s.replace(old_spit,new_spit)
R("""    if (sp.t < 0) { sp.m.visible = false; continue; }
    if (sp.t >= sp.d) {
      sp.m.visible = false; spits.splice(i, 1);""","""    if (sp.t < 0) { if (sp.m) sp.m.visible = false; continue; }
    if (sp.t >= sp.d) {
      if (sp.m) sp.m.visible = false; spits.splice(i, 1);""")
R("""        if (t.shield) { t.knock = 0.2; continue; }
        t.spitBan = SPIT_BAN; t.knock = 0.25;
        const fs = SPECIES[ents[sp.from].sp] || SPECIES.alpaca, ts = SPECIES[t.sp] || SPECIES.alpaca;
        if (t.human) { say(t, `${esc(ents[sp.from].name)}의 ${fs.B}에 당했어요!<br>5초 동안 ${t.sp === 'mole' ? '점프를' : josa(ts.A, '과', '와') + ' 점프를'} 못 해요`, 1.6); if (t === me) beep(250, 0.25, 'sine', 0.06, 120); }""","""        if (t.shield) { t.knock = 0.2; continue; }
        if (t.under) continue; // 땅속 두더지는 안 맞아요
        const fsp = ents[sp.from].sp || 'alpaca', fs = SPECIES[fsp] || SPECIES.alpaca;
        t.spitBan = SPIT_BAN; t.knock = 0.25; t.banBy = fs.B; // 마비: 모든 기술 B와 같은 5초
        if (fsp === 'lizard') t.slow = SPIT_BAN; // 낼름: 마비 동안 이동 속도 절반
        if (t.human) { say(t, `${esc(ents[sp.from].name)}의 ${fs.B}에 당했어요!<br>5초 동안 ${t.sp === 'mole' ? '점프를 못 하고 땅속 시간이 절반이에요' : '모든 기술과 점프를 못 해요'}${fsp === 'lizard' ? '<br>움직임도 절반으로 느려져요' : ''}`, 1.6); if (t === me) beep(250, 0.25, 'sine', 0.06, 120); }""")
# 금지 문구: 맞힌 기술 이름으로
R("function banMsg(e, what) { if (e.human && (e !== me || bannerT <= 0.3)) say(e, `${(SPECIES[e.sp] || SPECIES.alpaca).B}에 당해서 ${Math.ceil(e.spitBan)}초 동안 ${what}를 못 해요`, 1); }",
  "function banMsg(e, what) { if (e.human && (e !== me || bannerT <= 0.3)) say(e, `${e.banBy || '침'}에 당해서 ${Math.ceil(e.spitBan)}초 동안 ${josa(what, '을', '를')} 못 해요`, 1); }")
R("""function skillB(e) { // 기술2: 침뱉기와 같은 효과(두더지는 나오기)
  if (phase !== 'answer' || !e.alive || e.fly) return;
  if (e.sp === 'mole') { if (e.under) emerge(e); return; }
  if (e.sp === 'cat') { hiss(e); return; }
  spit(e);""","""function skillB(e) { // 기술2: 맞은 캐릭터를 5초 마비(두더지는 나오기)
  if (phase !== 'answer' || !e.alive || e.fly) return;
  if (e.sp === 'mole') { if (e.under) emerge(e); return; }
  if (e.spitCd > 0) return;
  if (e.spitBan > 0) { banMsg(e, (SPECIES[e.sp] || SPECIES.alpaca).B); return; }
  spit(e);""")
R("""function hiss(e) { // 고양이 하악질: 앞쪽 세 줄에 한 번에
  if (e.spitCd > 0) return;
  e.spitCd = SPIT_CD; e.sc = (e.sc || 0) + 1;
  [0, -1, 1].forEach(off => { const f = laneTarget(e, off); if (off) f.quiet = true; spitFx(e, f, true); });
}
""","")
# 두더지: 마비 중엔 땅속 1.5초
R("setOcc(e, -1); e.under = 3; e.kickCd = 6;","const half = e.spitBan > 0; setOcc(e, -1); e.under = half ? 1.5 : 3; e.kickCd = 6; if (half && e.human) say(e, `${e.banBy || '침'}에 맞아서 땅속에 1.5초만 있을 수 있어요`, 1.2);")
# 봇
R("if (e.spitCd <= 0 && Math.random() < dt * 0.12) { if (sp === 'cat') { if ([-1, 0, 1].some(o => laneTarget(e, o).t)) hiss(e); } else if (frontTarget(e).t) spit(e); }",
  "if (e.spitCd <= 0 && e.spitBan <= 0 && Math.random() < dt * 0.12) { if (sp === 'cat' ? ringHits(e).size : sp === 'bichon' ? lineHits(e, SPIT_RANGE).length : sp === 'bird' ? peckTarget(e) : frontTarget(e).t) skillB(e); }")
# 이동 속도
R("e.moveCd = b.cd * (e.fast ? 0.5 : 1);","e.moveCd = b.cd * cdMul(e);")
R("me.moveCd = MOVE_CD * (me.fast ? 0.5 : 1);","me.moveCd = MOVE_CD * cdMul(me);")
R("e.moveCd = MOVE_CD * (e.fast ? 0.5 : 1);","e.moveCd = MOVE_CD * cdMul(e);")
R("(1 / MOVE_CD + 0.6) * (e.fast ? 2 : 1)) * dt;","(1 / MOVE_CD + 0.6) / cdMul(e)) * dt;")
R("if (e.stun > 0) e.stun -= dt; }","if (e.stun > 0) e.stun -= dt; if (e.slow > 0) e.slow -= dt; }")
# 네트워크: 느려짐 표시, 손님 화면 기술 B 모양
R("| (e.under ? 128 : 0), e.score,","| (e.under ? 128 : 0) | (e.slow > 0 ? 256 : 0), e.score,")
R("e.under = fl & 128 ? 1 : 0;","e.under = fl & 128 ? 1 : 0; e.slow = fl & 256 ? 1 : 0;")
R("if (e.flcSeen && sc !== e.sc) { if (e.sp === 'cat') [0, -1, 1].forEach(o => { const f = clientFront(e, o); if (o) f.quiet = true; spitFx(e, f, false); }); else spitFx(e, clientFront(e), false); } e.sc = sc;",
  "if (e.flcSeen && sc !== e.sc) skillBFx(e, false); e.sc = sc;")
# 버튼: 마비 중엔 기술 B도 금지
R("sb.classList.toggle('cd', me.sp === 'mole' ? !me.under : !client && me.spitCd > 0); if (sb.innerHTML !== S.Bl) sb.innerHTML = S.Bl;",
  "sb.classList.toggle('cd', me.sp === 'mole' ? !me.under : ban || (!client && me.spitCd > 0)); const bl = ban ? `금지<br>${Math.ceil(me.spitBan)}` : S.Bl; if (sb.innerHTML !== bl) sb.innerHTML = bl;")
# 몸 전체 동작(기술 B)
R("    if (e.spitT > 0) { e.spitT -= dt; const u = 1 - e.spitT / 0.4; ms.pose.rotation.x = u < 0.45 ? -0.35 * (u / 0.45) : -0.35 + 0.75 * Math.sin((u - 0.45) / 0.55 * Math.PI); ms.pose.position.z = u < 0.45 ? -0.06 : 0.12 * Math.sin((u - 0.45) / 0.55 * Math.PI); }",
  "    if (e.spitT > 0) { e.spitT -= dt; const sp = e.sp || 'alpaca', u = Math.min(1, 1 - e.spitT / (e.spitD || 0.4)), env = bEnv(u);\n      if (sp === 'bird') { const th = bThrust(u); ms.pose.rotation.x = 0.32 * env + 0.15 * th; ms.pose.position.z = 0.18 * th; } // 부리쪼기: 몸을 숙이고 얼굴을 앞으로 두 번\n      else if (sp === 'cat') { ms.pose.rotation.x = 0.05 * env; ms.pose.position.z = -0.06 * env; } // 하악질: 뒤로 살짝 물러서며 등 굽히기\n      else if (sp === 'lizard') { ms.pose.rotation.x = 0.08 * env; ms.pose.position.z = 0.1 * env; } // 낼름: 앞으로 내밀기\n      else if (sp === 'bichon') { const p = (u * 2) % 1; ms.pose.rotation.x = p < 0.35 ? -0.18 * (p / 0.35) : -0.18 + 0.32 * Math.sin((p - 0.35) / 0.65 * Math.PI); ms.pose.position.z = 0.06 * env; } // 짖기: 멍, 멍\n      else { ms.pose.rotation.x = u < 0.45 ? -0.35 * (u / 0.45) : -0.35 + 0.75 * Math.sin((u - 0.45) / 0.55 * Math.PI); ms.pose.position.z = u < 0.45 ? -0.06 : 0.12 * Math.sin((u - 0.45) / 0.55 * Math.PI); } }")
# 뼈 동작(기술 B)
old_b=s[s.index("  // 기술 B (spitT 0.4초)"):s.index("  // 올라탄 도마뱀은 다리로 꼭 붙잡기")]
new_b=r'''  // 기술 B (spitT, 길이는 B_DUR)
  let arch = 0;
  if (e.spitT > 0) { const u = Math.min(1, 1 - e.spitT / (e.spitD || 0.4)), back = u < 0.45, a = back ? u / 0.45 : Math.sin((u - 0.45) / 0.55 * Math.PI), env = bEnv(u);
    if (sp === 'alpaca') add('head', back ? -0.45 * a : 0.55 * a); // 침: 고개 젖혔다가 퉤
    else if (sp === 'cat') { set('tail', 1.45 * env, Math.sin(now / 45) * 0.12 * env); set('FL', 0.22 * env); set('FR', 0.22 * env); set('BL', -0.25 * env); set('BR', -0.25 * env); add('head', 0.22 * env, 0, Math.sin(now / 30) * 0.05 * env); arch = 0.2 * env; } // 하악질: 꼬리를 하늘로, 등을 둥글게
    else if (sp === 'bichon') { const p = (u * 2) % 1; add('head', p < 0.35 ? -0.4 * (p / 0.35) : -0.4 + 0.65 * Math.sin((p - 0.35) / 0.65 * Math.PI)); set('FL', -0.25 * env); set('FR', -0.25 * env); add('tail', 0, Math.sin(u * 40) * 0.6); } // 짖기: 고개를 들었다가 멍 두 번
    else if (sp === 'bird') { add('head', 0.55 * bThrust(u)); set('WL', 0, 0, 0.3 * env); set('WR', 0, 0, -0.3 * env); add('tail', -0.4 * env); } // 부리쪼기: 고개를 내밀며 콕콕
    else if (sp === 'lizard') { const w = u < 0.3 ? u / 0.3 : u < 0.65 ? 1 : (1 - u) / 0.35, sw = u < 0.3 ? 0 : u < 0.65 ? (u - 0.3) / 0.35 : 1; add('head', (0.25 - 0.6 * sw) * w); set('FL', -0.3 * w, 0, 0.2 * w); set('FR', -0.3 * w, 0, -0.2 * w); } // 낼름: 고개를 숙였다가 위로 핥기
    else if (sp === 'mole') { set('FL', -1.8 * a, 0, 0.4 * a); set('FR', -1.8 * a, 0, -0.4 * a); } // 나오기: 두 팔 번쩍
  }
  if (ms.arch) { ms.arch.value += (arch - ms.arch.value) * Math.min(1, dt * 18); const hb = b[1]; if (hb) hb.position.y = hb.userData.y0 + ms.arch.value * 0.98; } // 등이 올라간 만큼 머리도 같이
'''
s=s.replace(old_b,new_b)
R("const RB = { head: 1,","const bEnv = u => u < 0.2 ? Math.sin(u / 0.2 * Math.PI / 2) : u > 0.8 ? Math.sin((1 - u) / 0.2 * Math.PI / 2) : 1; // 기술 B 동작: 들어가고 나오는 모양\nconst bThrust = u => u < 0.1 || u > 0.9 ? 0 : Math.max(0, Math.sin((u - 0.1) / 0.8 * 2 * Math.PI * 2 - Math.PI / 2) * 0.5 + 0.5); // 두 번 내밀기\nconst RB = { head: 1,")
# 머리 뼈 원래 높이 저장, 등 굽힘 uniform
R("b.position.set(p[0], p[1], p[2]); root.add(b);","b.position.set(p[0], p[1], p[2]); b.userData.y0 = p[1]; root.add(b);")
R("const out = { root, pose, legs, arms, mat, G, hat: null, bubble: null, hi, lo, model: true, half: M.half, bones, sp }; addLids(out, sp); return out;",
  "const out = { root, pose, legs, arms, mat, G, hat: null, bubble: null, hi, lo, model: true, half: M.half, bones, sp, arch: M.rig && mat.userData.arch }; addLids(out, sp); return out;")
R("""  mat.userData.tintMap = { value: tintMap };
  mat.onBeforeCompile = sh => {
    sh.uniforms.tintMap = mat.userData.tintMap;""","""  mat.userData.tintMap = { value: tintMap }; mat.userData.arch = { value: 0 };
  mat.onBeforeCompile = sh => {
    sh.uniforms.tintMap = mat.userData.tintMap; sh.uniforms.uArch = mat.userData.arch;
    // 하악질 때 등 굽히기: 몸통(뼈 0)에 붙은 점만, 몸 가운데가 가장 높게, 배보다 등이 더
    sh.vertexShader = 'uniform float uArch;\\n' + sh.vertexShader.replace('#include <skinning_vertex>', '#include <skinning_vertex>\\n#ifdef USE_SKINNING\\n  { float w0 = dot( skinWeight, vec4( equal( skinIndex, vec4( 0.0 ) ) ) ); float fz = max( 0.0, 1.0 - pow( ( transformed.z - 0.06 ) / 0.5, 2.0 ) ); transformed.y += uArch * w0 * fz * clamp( ( transformed.y - 0.12 ) / 0.25, 0.0, 1.0 ); }\\n#endif');""")
# 효과 그리기·정리
R("  for (const sp of spits) { if (sp.t < 0) continue; const m = sp.m;","  fxTick(dt);\n  for (const sp of spits) { if (sp.t < 0 || !sp.m) continue; const m = sp.m;")
R("goldE = null; spits.length = 0; spitPool.forEach(m => m.visible = false);","goldE = null; spits.length = 0; spitPool.forEach(m => m.visible = false); fxClear();")
R("goldE = null; spits.length = 0; spitPool.forEach(x => x.visible = false);","goldE = null; spits.length = 0; spitPool.forEach(x => x.visible = false); fxClear();")
# 효과 코드: spitTick 앞에
fx=r'''// 기술 B 효과: 짖는 소리 음파, 하악질 둘레 파동, 도마뱀 혀
const waveGeo = new THREE.TorusGeometry(0.32, 0.035, 6, 20, Math.PI * 0.8).rotateZ(Math.PI * 0.1), hissGeo = new THREE.RingGeometry(0.82, 1, 40).rotateX(-Math.PI / 2);
const tongueGeo = new THREE.CylinderGeometry(0.03, 0.05, 1, 8).translate(0, 0.5, 0), tongueMat = new THREE.MeshLambertMaterial({ color: '#ff6f91', emissive: '#5a1020' });
const fxs = [], fxPool = { wave: [], hiss: [], tongue: [] }, _fxUp = new THREE.Vector3(0, 1, 0), _fv1 = new THREE.Vector3(), _fv2 = new THREE.Vector3(), _fv3 = new THREE.Vector3();
function fxMesh(kind) {
  let m = fxPool[kind].find(x => !x.visible && !fxs.some(f => f.m === x));
  if (!m) { m = kind === 'tongue' ? new THREE.Mesh(tongueGeo, tongueMat) : new THREE.Mesh(kind === 'wave' ? waveGeo : hissGeo, new THREE.MeshBasicMaterial({ color: kind === 'wave' ? '#fff1a8' : '#ff9ab8', transparent: true, depthWrite: false, side: THREE.DoubleSide })); scene.add(m); fxPool[kind].push(m); }
  m.visible = false; return m;
}
function barkFx(e) { for (const t0 of [0.08, 0.08 + (e.spitD || 0.6) / 2]) for (const k of [0, 1]) fxs.push({ kind: 'wave', m: fxMesh('wave'), e, t: -(t0 + k * 0.08), d: 0.42 }); }
function hissFx(e) { fxs.push({ kind: 'hiss', m: fxMesh('hiss'), e, t: -0.15, d: 0.45 }); }
function tongueFx(e, f) { fxs.push({ kind: 'tongue', m: fxMesh('tongue'), e, tg: f.t || null, x: f.x, y: f.y, t: 0, d: e.spitD || 0.65 }); }
function fxClear() { fxs.length = 0; for (const k in fxPool) fxPool[k].forEach(m => m.visible = false); }
function fxTick(dt) {
  for (let i = fxs.length - 1; i >= 0; i--) {
    const f = fxs[i], e = f.e, m = f.m; f.t += dt;
    if (f.t >= f.d || !e.alive || !e.mesh) { m.visible = false; fxs.splice(i, 1); continue; }
    if (f.t < 0) { m.visible = false; continue; }
    const u = f.t / f.d, sz = e.size > 1 ? 2.7 : 1; m.visible = true;
    if (f.kind === 'wave') { // 입에서 앞으로 3칸까지 퍼지는 소리
      const dist = 0.45 * sz + u * SPIT_RANGE * 1.05; m.position.set(e.rx + e.fx * dist, e.mesh.G.mouth * sz, e.rz + e.fy * dist); m.rotation.set(0, Math.atan2(e.fx, e.fy), 0);
      m.scale.setScalar(sz * (0.7 + u * 1.3)); m.material.opacity = 0.9 * (1 - u);
    } else if (f.kind === 'hiss') { // 둘레 1칸으로 퍼지는 파동
      m.position.set(e.rx, 0.06, e.rz); m.scale.setScalar((0.5 + u * 1.1) * sz); m.material.opacity = 0.85 * (1 - u);
    } else { // 혀: 쭉 내밀어 아래에서 위로 핥고 들어가기
      const a = _fv1.set(e.rx + e.fx * 0.5 * sz, e.mesh.G.mouth * sz, e.rz + e.fy * 0.5 * sz), t = f.tg, tsz = t && t.size > 1 ? 2.7 : 1;
      const tx = t ? t.rx - e.fx * 0.35 * tsz : e.rx + e.fx * 1.1 * sz, tz = t ? t.rz - e.fy * 0.35 * tsz : e.rz + e.fy * 1.1 * sz;
      const lo = _fv2.set(tx, 0.15 * tsz, tz), hiY = t ? t.mesh.G.head[0] * tsz : a.y + 0.2;
      let tip; if (u < 0.3) tip = _fv3.copy(a).lerp(lo, u / 0.3); else if (u < 0.65) tip = _fv3.copy(lo).setY(0.15 * tsz + (hiY - 0.15 * tsz) * (u - 0.3) / 0.35); else tip = _fv3.set(tx, hiY, tz).lerp(a, (u - 0.65) / 0.35);
      const dv = tip.sub(a), len = Math.max(0.01, dv.length()); m.position.copy(a); m.quaternion.setFromUnitVectors(_fxUp, dv.divideScalar(len)); m.scale.set(sz, len, sz);
    }
  }
}
'''
R("function spitTick(dt) {",fx+"function spitTick(dt) {")
open(p,'w').write(s); print('ok')
