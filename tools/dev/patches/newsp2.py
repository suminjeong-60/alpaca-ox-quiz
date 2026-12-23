import re,os
p='/home/user/aq2/game.js'; g=open(p).read()
def rep(old,new,cnt=1):
    global g
    n=g.count(old); assert n==cnt, (n,old[:90]); g=g.replace(old,new)
# constants
rep("const LURE_T = 3, FEAR_T = 3, SNOW_T = 3;","const LURE_T = 3, FEAR_T = 3, SNOW_T = 3, SHELL_T = 3, SHELL_CD = 1.5, SQ_BAN = 2, DANCE_T = 3, PUNCH_STUN = 2, POISON_T = 5;\nconst OWN_A = new Set(['turtle', 'squirrel', 'kangaroo', 'rabbit']), OWN_B = new Set(['turtle', 'squirrel', 'kangaroo', 'snake', 'rabbit']); // 자기만의 동작이 있는 기술")
rep("fox: 0.8, wolf: 1.0, penguin: 0.5 };","fox: 0.8, wolf: 1.0, penguin: 0.5, turtle: 0.4, squirrel: 1.2, kangaroo: 0.6, snake: 0.55, rabbit: 0.45 };")
# cdMul: riding speed
rep("const cdMul = e => (e.fast ? 0.5 : 1) * (e.slow > 0 ? 2 : 1);","const cdMul = e => (e.fast ? 0.5 : 1) * (e.slow > 0 ? 2 : 1) * (e.rider >= 0 && typeof ents !== 'undefined' && ents[e.rider] && ents[e.rider].mount ? (e.sp === 'turtle' ? 0.5 : e.sp === 'camel' ? 2 : 1) : 1);")
# SPECIES
old_k=re.search(r"  kangaroo: \{ n: '캥거루'.*\n",g).group(0)
rep(old_k,"  kangaroo: { n: '캥거루', i: '🦘', b: 'cat', A: '꼬리 발차기', B: '더블펀치', Al: '꼬리<br>발차기', Bl: '더블<br>펀치', Bs: '퍽퍽!', d: '꼬리로 몸을 받치고 두 발로 앞 캐릭터를 차서 최대 2칸 밀고, 더블펀치로 바로 앞 캐릭터를 별이 보이게 2초 마비시켜요.' },\n")
old_r=re.search(r"  rabbit: \{ n: '토끼'.*\n",g).group(0)
rep(old_r,"  rabbit: { n: '토끼', i: '🐰', b: 'alpaca', A: '앞발차기', B: '박치기', Al: '앞발<br>차기', Bl: '박치기', Bs: '콩!', d: '앞발로 바로 앞 캐릭터를 1칸 밀고, 박치기로 바로 앞 캐릭터를 5초 침묵시켜요(기술·점프 금지). 거북이에게 점프하면 올라타요.' },\n")
old_c=re.search(r"  camel: \{ n: '낙타'.*\n",g).group(0)
rep(old_c,"  camel: { n: '낙타', i: '🐫', b: 'alpaca', A: '뒷발차기', B: '침뱉기', Al: '뒷발<br>차기', Bl: '침<br>뱉기', Bs: '퉤!', d: '뒷발로 뒤에 있는 캐릭터를 2칸 밀고(뒤가 막히면 1칸), 침으로 앞 캐릭터를 5초 침묵시켜요(기술·점프 금지). 점프해 온 캐릭터를 태우면 절반 속도로 느려져요.' },\n")
old_s=re.search(r"  snake: \{ n: '뱀'.*\n",g).group(0)
rep(old_s,"  snake: { n: '뱀', i: '🐍', b: 'lizard', A: '올라타기', B: '맹독감염', Al: '올라<br>타기', Bl: '맹독<br>감염', Bs: '쉭!', d: '앞 캐릭터 위에 3초 올라타 같이 움직여요(5초 대기). 바로 앞 캐릭터를 물면 보라색으로 변하고 5초 동안 절반 속도로 느려져요.' },\n  turtle: { n: '거북이', i: '🐢', b: 'cat', A: '박치기', B: '등껍질 숨기', Al: '박치기', Bl: '등껍질<br>숨기', Bs: '쏙!', d: '머리로 바로 앞 캐릭터를 1칸 밀고, 등껍질에 숨으면 3초 동안 어떤 기술도 맞지 않아요(그동안 못 움직여요). 토끼가 올라타면 2배로 빨라져요.' },\n  squirrel: { n: '다람쥐', i: '🐿️', b: 'cat', A: '점프 박치기', B: '귀여운 춤', Al: '점프<br>박치기', Bl: '귀여운<br>춤', Bs: '룰루~', d: '뛰어올라 바로 앞 캐릭터를 박치기로 1칸 밀고 2초 침묵시키고, 귀여운 춤으로 둘레 1칸의 캐릭터를 3초 동안 마비·침묵시켜요.' },\n")
# SP_INFO
rep("  T('snake', '다른 캐릭터 등에 올라타 같이 움직이고, 혀로 멀리 있는 캐릭터를 묶고 느리게 해요.', s => s);\n",
"""  T('snake', '다른 캐릭터 등에 올라타 같이 움직이고, 혀로 멀리 있는 캐릭터를 묶고 느리게 해요.', s => s);
  SP_INFO.kangaroo = { f: '꼬리 발차기로 앞을 멀리 밀어내고, 더블펀치로 앞 캐릭터를 어지럽게 해요.', a: `꼬리로 몸을 받치고 두 발로 바로 앞 캐릭터를 차서 2칸(막히면 1칸) 밀고 1초 굳혀요. ${KICK_CD}초마다 쓸 수 있어요.`, b: `바로 앞 1칸의 캐릭터를 두 번 때려 머리 위에 별이 돌며 ${PUNCH_STUN}초 마비돼요. ${SPIT_CD}초마다 쓸 수 있어요.` };
  SP_INFO.snake = { f: '다른 캐릭터 등에 올라타 같이 움직이고, 독으로 앞 캐릭터를 느리게 해요.', a: '바로 앞 캐릭터 위에 3초 동안 올라타 같이 움직여요. 내려오고 5초가 지나면 다시 쓸 수 있어요.', b: `바로 앞 1칸의 캐릭터를 물어요. 물린 캐릭터는 보라색으로 변하고 ${POISON_T}초 동안 절반 속도로 느려져요. ${SPIT_CD}초마다 쓸 수 있어요.` };
  SP_INFO.rabbit = { f: '앞발로 밀고 박치기로 묶어요. 거북이에게 점프하면 올라타서 2배로 빨라져요.', a: `앞발로 바로 앞 캐릭터를 1칸 밀고 1초 굳혀요. ${KICK_CD}초마다 쓸 수 있어요.`, b: `바로 앞 1칸의 캐릭터를 박치기해 ${SPIT_BAN}초 동안 기술과 점프를 못 쓰게 해요. ${SPIT_CD}초마다 쓸 수 있어요.` };
  SP_INFO.camel = { f: '뒤는 뒷발로, 앞은 침으로 견제해요. 점프해 온 캐릭터를 등에 태워요.', a: SP_INFO.camel.a, b: SP_INFO.camel.b + ' 등에 누가 타면 절반 속도로 느려지고, 기술·점프를 쓰거나 밀기·침묵을 맞으면 태운 캐릭터가 떨어져요.' };
  SP_INFO.turtle = { f: '머리로 앞을 밀고, 위험하면 등껍질에 숨어요. 토끼를 태우면 빨라져요.', a: `머리로 바로 앞 캐릭터를 1칸 밀고 1초 굳혀요. ${KICK_CD}초마다 쓸 수 있어요.`, b: `${SHELL_T}초 동안 등껍질에 숨어 어떤 기술에도 맞지 않아요. 그동안 제자리에서 못 움직여요(오답 탈락은 그대로예요). 나오고 ${SHELL_CD}초 뒤 다시 쓸 수 있어요.` };
  SP_INFO.squirrel = { f: '뛰어올라 박치기하고, 귀여운 춤으로 둘레를 한꺼번에 묶어요.', a: `뛰어올라 바로 앞 캐릭터를 박치기로 1칸 밀고 ${SQ_BAN}초 침묵시켜요. ${KICK_CD}초마다 쓸 수 있어요.`, b: `몸 둘레 1칸(대각선까지)의 캐릭터를 ${DANCE_T}초 동안 마비·침묵시켜요. ${SPIT_CD}초마다 쓸 수 있어요.` };
""")
# models
rep("penguin: { url: 'penguin-game.glb', h: 1.05, g: 'penguin3d' }","penguin: { url: 'penguin-game.glb', h: 1.05, g: 'penguin3d' }, turtle: { url: 'turtle-game.glb', h: 0.92, g: 'turtle3d' }, squirrel: { url: 'squirrel-game.glb', h: 1.15, g: 'squirrel3d' }")
rep("SPECIES_GEO.alpaca3d = {","SPECIES_GEO.turtle3d = { tagY: 1.22, hat: [0.76, 0.42], head: [0.52, 0.5], mouth: 0.46, top: 0.9, sweatW: 1.9, kickTilt: 0.3 };\nSPECIES_GEO.squirrel3d = { tagY: 1.4, hat: [1.03, 0.18], head: [0.76, 0.32], mouth: 0.68, top: 1.0, sweatW: 1.6, kickTilt: 0.35 };\nSPECIES_GEO.alpaca3d = {")
sz={}
for n in ('turtle','squirrel'):
    s=os.path.getsize(f'/home/user/aq2/{n}-game.glb'); sz[n]=(s,4*((s+2)//3))
rep(" };\n// 불러오기 게이지용"," };\n// 불러오기 게이지용",0) if False else None
m=re.search(r"const MODEL_BYTES = \{[^}]*\}",g).group(0)
g=g.replace(m,m[:-1]+f", 'turtle-game.glb': {sz['turtle'][0]}, 'turtle-game.b64.txt': {sz['turtle'][1]}, 'squirrel-game.glb': {sz['squirrel'][0]}, 'squirrel-game.b64.txt': {sz['squirrel'][1]} "+"}")
# guards: shell is invulnerable to every move
rep("    if (t.shield || t.frozen) { t.knock = 0.25; continue; }\n    t.stun = 1; e.hits = (e.hits || 0) + 1;\n    if (canPlace(t, t.gx + dx, t.gy + dy))","    throwRider(t);\n    if (t.shield || t.frozen || t.shell > 0) { t.knock = 0.25; continue; }\n    t.stun = 1; e.hits = (e.hits || 0) + 1;\n    if (canPlace(t, t.gx + dx, t.gy + dy))")
rep("    if (t.shield || t.frozen) { t.knock = 0.25; continue; }\n    t.stun = 1; e.hits = (e.hits || 0) + 1; // 맞으면 1초 동안 굳어요","    throwRider(t);\n    if (t.shield || t.frozen || t.shell > 0) { t.knock = 0.25; continue; }\n    t.stun = 1; e.hits = (e.hits || 0) + 1; // 맞으면 1초 동안 굳어요")
rep("        if (t.shield) { t.knock = 0.2; continue; }\n        if (t.under) continue;","        if (t.shield || t.shell > 0) { t.knock = 0.2; continue; }\n        if (t.under) continue;\n        throwRider(t);")
rep("    if (!t) return; if (t.shield) { t.knock = 0.2; return; }","    if (!t) return; if (t.shield || t.shell > 0) { t.knock = 0.2; return; }")
rep("if (!t.alive || t.under) continue; if (t.shield) { t.knock = 0.2; continue; }","if (!t.alive || t.under) continue; if (t.shield || t.shell > 0) { t.knock = 0.2; continue; }")
rep("    if (v.shield || v.frozen) v.knock = 0.3;","    if (v.shield || v.frozen || v.shell > 0) v.knock = 0.3;")
g=g.replace("t.size !== 1 || t.shield || t.frozen || !t.alive)","t.size !== 1 || t.shield || t.shell > 0 || t.frozen || !t.alive)")
g=g.replace("t.size !== 1 || !t.alive || t.shield || t.frozen || t.fly)","t.size !== 1 || !t.alive || t.shield || t.shell > 0 || t.frozen || t.fly)")
# helpers + new moves
rep("function frontPush(e, how) {","""const guarded = t => !t || !t.alive || t.shield || t.shell > 0 || t.under || t.ghost;
function throwRider(t) { // 태운 캐릭터(거북이·낙타 등) 떨어뜨리기: 기술·점프를 쓰거나 밀기·침묵에 맞으면
  if (!t || !(t.rider >= 0)) return; const r = ents[t.rider]; if (!r || !r.mount || r.ride !== t.id) return;
  r.mount = false; dismount(r); r.knock = 0.3;
  if (r.human) say(r, `${esc(t.name)}에게서 떨어졌어요!`, 1.2);
}
function mountTarget(e) { // 점프로 올라탈 수 있는 바로 앞 캐릭터: 토끼→거북이, 누구나→낙타
  if (e.size !== 1 || e.leashOn >= 0 || e.leashBy >= 0 || hidden === 1) return null;
  for (const id of edgeHits(e, e.fx, e.fy)) { const t = ents[id];
    if (t && t.alive && t.size === 1 && !t.under && !t.fly && !(t.rider >= 0) && !(t.ride >= 0) && !t.rideC && !(t.shell > 0) && ((t.sp === 'turtle' && e.sp === 'rabbit') || (t.sp === 'camel' && e.sp !== 'camel'))) return t; }
  return null;
}
function mountOn(e, t) {
  const fx = e.rx, fz = e.rz; setOcc(e, -1); e.ride = t.id; e.mount = true; e.rideT = 1e9; t.rider = e.id; follow(e);
  e.jumpCd = JUMP_CD; e.jc = (e.jc || 0) + 1; e.jump = { fx, fz, t: 0, d: 0.35, h: 1.0 };
  if (e.human) say(e, `${esc(t.name)} 위에 올라탔어요! ${t.sp === 'turtle' ? '2배로 빨라져요' : '낙타는 느려져요'}<br>스스로는 못 내려요`, 1.6);
  if (t.human) say(t, `${esc(e.name)}이(가) 내 위에 탔어요! ${t.sp === 'turtle' ? '2배로 빨라져요' : '절반 속도로 느려져요'}`, 1.6);
  if (e === me || t === me) beep(760, 0.12, 'triangle', 0.05, 1100);
}
function pushFar(e, hit, dx, dy, how, n) { // 캥거루 꼬리 발차기: 최대 n칸
  for (const id of hit) { const t = ents[id]; throwRider(t);
    if (t.shield || t.frozen || t.shell > 0) { t.knock = 0.25; continue; }
    t.stun = 1; e.hits = (e.hits || 0) + 1; let k = 0; while (k < n && canPlace(t, t.gx + dx * (k + 1), t.gy + dy * (k + 1))) k++;
    if (k) { place(t, t.gx + dx * k, t.gy + dy * k); t.knock = 0.3; }
    if (t.human) say(t, `${esc(e.name)}의 ${how}에 차여 ${k || 1}칸 밀렸어요!<br>1초 동안 굳었어요`, 1.2); }
  if (e.isPlayer || hit.has(0)) beep(170, 0.14, 'square', 0.06);
}
function frontPush(e, how) {""")
# ownBFx branches
rep("function ownBFx(e, real) { // 여우 유혹하기, 늑대 공포, 펭귄 눈사람 (real: 방장 화면)\n","""function ownBFx(e, real) { // 여우 유혹하기, 늑대 공포, 펭귄 눈사람 (real: 방장 화면)
  if (e.sp === 'turtle') { beep(300, 0.2, 'sine', 0.04, 160); return; }
  if (e.sp === 'squirrel') { beep(990, 0.12, 'triangle', 0.04, 1320); setTimeout(() => beep(1180, 0.12, 'triangle', 0.04, 1480), 220);
    if (!real) return; for (const id of ringHits(e)) { const t = ents[id]; if (guarded(t)) { if (t) t.knock = 0.2; continue; } throwRider(t);
      t.stun = Math.max(t.stun || 0, DANCE_T); t.spitBan = Math.max(t.spitBan || 0, DANCE_T); t.banBy = '귀여운 춤'; t.charm = DANCE_T; t.knock = 0.2; e.hits = (e.hits || 0) + 1;
      if (t.human) say(t, `${esc(e.name)}의 귀여운 춤에 넋을 잃었어요!<br>${DANCE_T}초 동안 마비·침묵이에요`, 1.6); }
    return; }
  if (e.sp === 'kangaroo' || e.sp === 'snake' || e.sp === 'rabbit') {
    if (e.sp === 'kangaroo') { beep(200, 0.08, 'square', 0.05); setTimeout(() => beep(240, 0.08, 'square', 0.05), 180); } else if (e.sp === 'snake') beep(520, 0.3, 'sawtooth', 0.03, 260); else beep(420, 0.1, 'square', 0.05);
    if (!real) return; const t = peckTarget(e); if (!t) return; if (guarded(t)) { t.knock = 0.2; return; } e.hits = (e.hits || 0) + 1; t.knock = 0.3;
    if (e.sp === 'kangaroo') { t.stun = Math.max(t.stun || 0, PUNCH_STUN); t.stars = PUNCH_STUN; if (t.human) say(t, `${esc(e.name)}의 더블펀치! 별이 보여요<br>${PUNCH_STUN}초 동안 마비예요`, 1.6); }
    else if (e.sp === 'snake') { t.poison = POISON_T; t.slow = Math.max(t.slow || 0, POISON_T); if (t.human) say(t, `${esc(e.name)}의 맹독에 감염됐어요!<br>${POISON_T}초 동안 절반 속도예요`, 1.6); }
    else { throwRider(t); t.spitBan = Math.max(t.spitBan || 0, SPIT_BAN); t.banBy = '박치기'; if (t.human) say(t, `${esc(e.name)}의 박치기에 맞았어요!<br>${SPIT_BAN}초 동안 기술과 점프를 못 해요`, 1.6); }
    return; }
""")
rep("  if (e.sp === 'fox' || e.sp === 'wolf' || e.sp === 'penguin') { ownBFx(e, real); return; }","  if (e.sp === 'fox' || e.sp === 'wolf' || e.sp === 'penguin' || OWN_B.has(e.sp)) { ownBFx(e, real); if (OWN_B.has(e.sp) && (e.isPlayer || e === me)) bLabel(e); return; }")
# skillA
rep("  if (e.spitBan > 0) { banMsg(e, SPECIES[sp].A); return; }\n  if (e.sp === 'fox' || e.sp === 'wolf' || e.sp === 'penguin') {","""  if (e.spitBan > 0) { banMsg(e, SPECIES[sp].A); return; }
  if (e.shell > 0) return;
  throwRider(e);
  if (e.sp === 'turtle' || e.sp === 'rabbit') { e.kickCd = KICK_CD; e.kickT = 0.35; e.kc = (e.kc || 0) + 1; frontPush(e, e.sp === 'turtle' ? '박치기' : '앞발차기'); return; }
  if (e.sp === 'squirrel') { e.kickCd = KICK_CD; e.kickT = 0.45; e.kc = (e.kc || 0) + 1; e.jc = (e.jc || 0) + 1; if (!e.jump) e.jump = { fx: e.rx, fz: e.rz, t: 0, d: 0.4, h: 0.7 };
    for (const id of edgeHits(e, e.fx, e.fy)) { const t = ents[id]; if (!guarded(t)) { t.spitBan = Math.max(t.spitBan || 0, SQ_BAN); t.banBy = '점프 박치기'; } }
    frontPush(e, '점프 박치기'); return; }
  if (e.sp === 'kangaroo') { e.kickCd = KICK_CD; e.kickT = 0.45; e.kc = (e.kc || 0) + 1; pushFar(e, edgeHits(e, e.fx, e.fy), e.fx, e.fy, '꼬리 발차기', 2); for (const c of chestsIn(edgeCells(e, e.fx, e.fy))) chestMove(c, e.fx, e.fy, 2); ballHit(e, edgeCells(e, e.fx, e.fy), e.fx, e.fy, 3); return; }
  if (e.sp === 'fox' || e.sp === 'wolf' || e.sp === 'penguin') {""")
# skillB
rep("  if (e.spitBan > 0) { banMsg(e, (SPECIES[e.sp] || SPECIES.alpaca).B); return; }\n  spit(e);","""  if (e.spitBan > 0) { banMsg(e, (SPECIES[e.sp] || SPECIES.alpaca).B); return; }
  if (e.shell > 0) return;
  throwRider(e);
  if (e.sp === 'turtle') { if (e.leashBy >= 0 || e.ride >= 0) return; e.shell = SHELL_T; e.spitCd = SHELL_T + SHELL_CD; e.sc = (e.sc || 0) + 1; e.spitT = e.spitD = 0.4; beep(300, 0.2, 'sine', 0.04, 160);
    if (e.human) say(e, `등껍질에 숨었어요! ${SHELL_T}초 동안 어떤 기술도 안 맞아요<br>그동안은 못 움직여요`, 1.4); return; }
  spit(e);""")
# movement & jump restrictions, mount
rep("  if (e.frozen || e.stun > 0 || e.shock > 0) return false; // 얼었거나","  if (e.frozen || e.stun > 0 || e.shock > 0 || e.shell > 0) return false; // 얼었거나")
rep("  if (e.spitBan > 0) { banMsg(e, '점프'); return; }\n  if (hidden === 1 && phase === 'answer') { iceJump(e, dj); return; }","""  if (e.spitBan > 0) { banMsg(e, '점프'); return; }
  if (e.shell > 0) return;
  if (e.rider >= 0) throwRider(e); // 태운 캐릭터가 점프하면 떨어져요
  if (!dj) { const mt = mountTarget(e); if (mt) { mountOn(e, mt); return; } }
  if (hidden === 1 && phase === 'answer') { iceJump(e, dj); return; }""")
rep("function dismount(e) {\n  const t = ents[e.ride];","function dismount(e) {\n  e.mount = false; const t = ents[e.ride];")
# timers
rep("if (e.shock > 0) e.shock -= dt; }\n  spitTick(dt);","if (e.shock > 0) e.shock -= dt; if (e.shell > 0) e.shell -= dt; if (e.poison > 0) e.poison -= dt; if (e.stars > 0) e.stars -= dt; if (e.charm > 0) e.charm -= dt; }\n  spitTick(dt);")
rep("    e.frozen = false; e.fast = false; e.fear = false;","    e.frozen = false; e.fast = false; e.fear = false; e.shell = 0; e.poison = 0; e.stars = 0; e.charm = 0;")
# snapshot flags
rep("| (e.rideC ? 2048 : 0), e.score,","| (e.rideC ? 2048 : 0) | (e.poison > 0 ? 4096 : 0) | (e.shell > 0 ? 8192 : 0) | (e.stars > 0 ? 16384 : 0) | (e.charm > 0 ? 32768 : 0) | (e.mount ? 65536 : 0), e.score,")
rep("e.onChest = !!(fl & 2048); e.ride = Number.isInteger(rd) && ents[rd] ? rd : -1;","e.onChest = !!(fl & 2048); e.poison = fl & 4096 ? 1 : 0; e.shell = fl & 8192 ? 1 : 0; e.stars = fl & 16384 ? 1 : 0; e.charm = fl & 32768 ? 1 : 0; e.mount = !!(fl & 65536); e.ride = Number.isInteger(rd) && ents[rd] ? rd : -1;")
# bots
rep("    if (sp === 'alpaca') { if (backHits(e).size) kick(e); }\n    else if (sp === 'cat' || e.sp === 'wolf' || e.sp === 'penguin') {","    if (sp === 'alpaca' && e.sp !== 'rabbit') { if (backHits(e).size) skillA(e); }\n    else if (sp === 'cat' || e.sp === 'wolf' || e.sp === 'penguin' || e.sp === 'rabbit') {")
rep("  else if (e.spitCd <= 0 && e.spitBan <= 0 && Math.random() < dt * 0.12 && e.sp === 'penguin') { if (Math.random() < 0.3) skillB(e); }","""  else if (e.spitCd <= 0 && e.spitBan <= 0 && Math.random() < dt * 0.12 && e.sp === 'penguin') { if (Math.random() < 0.3) skillB(e); }
  else if (e.spitCd <= 0 && e.spitBan <= 0 && Math.random() < dt * 0.5 && e.sp === 'turtle') { if (edgeHits(e, e.fx, e.fy).size || backHits(e).size) skillB(e); }
  else if (e.spitCd <= 0 && e.spitBan <= 0 && Math.random() < dt * 0.12 && (e.sp === 'kangaroo' || e.sp === 'snake' || e.sp === 'rabbit')) { if (peckTarget(e)) skillB(e); }""")
open(p,'w').write(g); print('ok')
