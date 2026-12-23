import re
p='/home/user/aq2/game.js'; g=open(p).read()
def rep(old,new,cnt=1):
    global g
    n=g.count(old); assert n>=1, ('MISSING',old[:90]); assert cnt==0 or n==cnt, ('COUNT',n,old[:90])
    g=g.replace(old,new)
# ---- species text
rep("penguin: { n: '펭귄', i: '🐧', b: 'bird', A: '날개치기', B: '부리쪼기', Al: '날개<br>치기', Bl: '부리<br>쪼기', Bs: '콕!', d: '양 날개 옆 캐릭터를 1칸씩 밀고, 몸을 숙여 바로 앞 캐릭터를 부리로 두 번 쪼아 5초 묶어요.' },",
    "penguin: { n: '펭귄', i: '🐧', b: 'bird', A: '박치기', B: '눈사람', Al: '박치기', Bl: '눈사람', Bs: '눈사람!', d: '머리로 바로 앞 캐릭터를 받아 1칸 밀고, 앞 칸에 3초 동안 서 있는 눈사람을 세워 길을 막아요.' },")
rep("fox: { n: '여우', i: '🦊', b: 'cat', A: '앞발펀치', B: '캥캥', Al: '앞발<br>펀치', Bl: '캥캥', Bs: '캥!', d: '앞에 있는 캐릭터를 앞발로 1칸 밀고, 캥캥 울어 둘레 1칸의 캐릭터를 모두 5초 묶어요.' },",
    "fox: { n: '여우', i: '🦊', b: 'cat', A: '꼬리치기', B: '유혹하기', Al: '꼬리<br>치기', Bl: '유혹<br>하기', Bs: '살랑~', d: '한 바퀴 돌며 꼬리로 바로 앞 캐릭터를 1칸 밀고, 꼬리를 살랑 흔들어 정면 캐릭터를 3초 동안 마비시킨 채 끌고 다녀요.' },")
rep("wolf: { n: '늑대', i: '🐺', b: 'bichon', A: '영역표시', B: '울부짖기', Al: '영역<br>표시', Bl: '울부<br>짖기', Bs: '아우!', d: '뒤 칸에 영역 표시를 남기면 밟은 캐릭터가 1칸 미끄러져요. 울부짖는 소리가 앞으로 퍼져 앞 3칸 안의 캐릭터를 모두 5초 묶어요.' },",
    "wolf: { n: '늑대', i: '🐺', b: 'bichon', A: '물어뜯기', B: '공포', Al: '물어<br>뜯기', Bl: '공포', Bs: '아우~', d: '바로 앞 캐릭터를 물어 1칸 밀고, 하늘을 보고 울부짖어 앞 3칸 안의 캐릭터를 3초 동안 공포에 얼려요.' },")
rep("""  T('penguin', '옆에 붙은 캐릭터를 양쪽으로 밀어내요. 부리는 바로 앞 1칸에만 닿아요. 뱁새와 달리 2단 점프는 없어요.', s => s);
  T('fox', '바로 앞을 밀어내고, 붐비는 곳에서 둘레를 한꺼번에 묶는 데 강해요.', s => s.replace('꼬리를 세우고 등을 굽혀', '캥캥 울어'));
  T('wolf', '지나간 길에 영역 표시를 남겨 뒤따라오는 캐릭터를 미끄러뜨리고, 울부짖어 앞줄을 통째로 묶어요.', s => s.replace('오줌을', '영역 표시를').replace('짖는', '울부짖는'));""",
"""  SP_INFO.penguin = { f: '앞을 머리로 받아 밀고, 눈사람으로 길을 막아요.', a: `머리로 바로 앞 캐릭터를 받아 1칸 밀고 1초 굳혀요. 눈사람도 밀려요. ${KICK_CD}초마다 쓸 수 있어요.`, b: `바로 앞 칸에 눈사람을 세워요. 눈사람은 ${SNOW_T}초 뒤 녹아 없어지고, 그동안 아무도 그 칸에 못 들어가요. 밀기 기술로 밀 수 있어요. 앞 칸이 막혀 있으면 못 세워요. ${SPIT_CD}초마다 쓸 수 있어요.` };
  SP_INFO.fox = { f: '꼬리로 앞을 밀어내고, 유혹해서 상대를 끌고 다녀요.', a: `한 바퀴 돌며 꼬리로 바로 앞 캐릭터를 1칸 밀고 1초 굳혀요. ${KICK_CD}초마다 쓸 수 있어요.`, b: `꼬리를 살랑 흔들어 앞 ${SPIT_RANGE}칸 안에서 처음 만나는 캐릭터를 ${LURE_T}초 동안 마비시키고, 목줄처럼 여우가 움직이는 쪽으로 끌고 다녀요. ${SPIT_CD}초마다 쓸 수 있어요.` };
  SP_INFO.wolf = { f: '앞을 물어 밀어내고, 울부짖어 앞줄을 공포에 얼려요.', a: `바로 앞 캐릭터를 물어 1칸 밀고 1초 굳혀요. ${KICK_CD}초마다 쓸 수 있어요.`, b: `하늘을 보고 울부짖어 앞 ${SPIT_RANGE}칸 안의 캐릭터를 모두 ${FEAR_T}초 동안 얼려요. 얼어 있는 동안은 못 움직이고 기술과 점프도 못 해요. ${SPIT_CD}초마다 쓸 수 있어요.` };""")
rep("const JUMP_CD = 1, KICK_CD = 1, MOVE_CD = 0.12, SPIT_CD = 2, SPIT_BAN = 5, SPIT_RANGE = 3;",
    "const JUMP_CD = 1, KICK_CD = 1, MOVE_CD = 0.12, SPIT_CD = 2, SPIT_BAN = 5, SPIT_RANGE = 3;\nconst LURE_T = 3, FEAR_T = 3, SNOW_T = 3; // 여우 유혹하기, 늑대 공포, 펭귄 눈사람(초)")
rep("const B_DUR = { alpaca: 0.4, cat: 0.8, bichon: 0.6, bird: 0.7, lizard: 0.65, mole: 0.4 };",
    "const B_DUR = { alpaca: 0.4, cat: 0.8, bichon: 0.6, bird: 0.7, lizard: 0.65, mole: 0.4, fox: 0.8, wolf: 1.0, penguin: 0.5 };")
rep("const sp = bsp(e.sp); e.spitT = e.spitD = B_DUR[sp] || 0.4;\n",
    "const sp = bsp(e.sp); e.spitT = e.spitD = B_DUR[e.sp] || B_DUR[sp] || 0.4;\n  if (e.sp === 'fox' || e.sp === 'wolf' || e.sp === 'penguin') { ownBFx(e, real); return; }\n")
# ---- own skills
rep("function skillA(e) { // 기술1: 캐릭터마다 달라요",
"""function frontPush(e, how) { // 바로 앞 캐릭터와 보물상자·눈사람을 1칸 밀어요
  pushHits(e, edgeHits(e, e.fx, e.fy), e.fx, e.fy, how); for (const c of chestsIn(edgeCells(e, e.fx, e.fy))) chestMove(c, e.fx, e.fy, 1);
}
function ownBFx(e, real) { // 여우 유혹하기, 늑대 공포, 펭귄 눈사람 (real: 방장 화면)
  if (e.sp === 'fox') { beep(880, 0.25, 'sine', 0.04, 1320);
    if (!real) return; const f = lineHits(e, SPIT_RANGE).find(o => o.t.alive && !o.t.under && !o.t.ghost); const t = f && f.t;
    if (!t) return; if (t.shield) { t.knock = 0.2; return; }
    if (e.leashOn >= 0 || e.leashBy >= 0 || t.leashBy >= 0 || t.leashOn >= 0 || t.fly || t.ride >= 0 || t.rideC) { if (e.human) say(e, `${esc(t.name)}은(는) 지금 유혹할 수 없어요`, 1); return; }
    t.leashBy = e.id; e.leashOn = t.id; t.lureT = LURE_T; t.spitBan = Math.max(t.spitBan || 0, LURE_T); t.banBy = '유혹하기'; t.knock = 0.25; e.hits = (e.hits || 0) + 1;
    if (t.human) say(t, `${esc(e.name)}의 유혹하기에 홀렸어요!<br>${LURE_T}초 동안 끌려다녀요`, 1.6);
  } else if (e.sp === 'wolf') { beep(440, 0.9, 'sawtooth', 0.04, 660);
    if (!real) return; for (const o of lineHits(e, SPIT_RANGE)) { const t = o.t; if (!t.alive || t.under) continue; if (t.shield) { t.knock = 0.2; continue; }
      t.stun = Math.max(t.stun || 0, FEAR_T); t.spitBan = Math.max(t.spitBan || 0, FEAR_T); t.banBy = '공포'; t.feared = FEAR_T; t.knock = 0.3; e.hits = (e.hits || 0) + 1;
      if (t.human) say(t, `${esc(e.name)}의 울부짖음에 공포에 질렸어요!<br>${FEAR_T}초 동안 얼어붙었어요`, 1.6); }
  } else if (e.sp === 'penguin') { beep(1200, 0.15, 'triangle', 0.04, 900);
    if (!real) return; const cells = edgeCells(e, e.fx, e.fy), c0 = cells[Math.floor(cells.length / 2)];
    if (!c0 || !chestFree(c0[0], c0[1], null) || (hidden === 3 && ballAt(c0[0], c0[1]))) { if (e.human) say(e, '앞이 막혀서 눈사람을 못 세워요', 1); return; }
    chests.push({ x: c0[0], y: c0[1], hits: 0, open: false, taken: false, shake: 0, drop: 0, id: ++chestSeq, rider: -1, snow: SNOW_T });
  }
}
function skillA(e) { // 기술1: 캐릭터마다 달라요""")
rep("  if (sp === 'lizard') { ride(e); return; }\n  e.kickCd = KICK_CD; e.kickT = 0.35; e.kc = (e.kc || 0) + 1;\n",
    "  if (sp === 'lizard' && e.sp !== 'snake') { ride(e); return; }\n  if (e.sp === 'snake') { ride(e); return; }\n  e.kickCd = KICK_CD; e.kickT = 0.35; e.kc = (e.kc || 0) + 1;\n  if (e.sp === 'fox') { e.kickT = 0.5; frontPush(e, '꼬리치기'); return; }\n  if (e.sp === 'wolf') { frontPush(e, '물어뜯기'); return; }\n  if (e.sp === 'penguin') { frontPush(e, '박치기'); return; }\n")
# snowmen: never open, melt after SNOW_T
rep("function chestHit(from, c) {\n  if (!c || c.open || !chests.includes(c)) return;", "function chestHit(from, c) {\n  if (!c || c.open || c.snow || !chests.includes(c)) return;")
rep("    for (const e of ents) if (e.alive && e.leashBy >= 0) { e.pullT = (e.pullT || 0) - dt; if (e.pullT <= 0) { e.pullT = 0.15; pull(e); } }\n",
"""    for (const e of ents) if (e.alive && e.leashBy >= 0) { e.pullT = (e.pullT || 0) - dt; if (e.pullT <= 0) { e.pullT = 0.15; pull(e); } }
    for (const e of ents) if (e.lureT > 0) { e.lureT -= dt; if (e.lureT <= 0 || !e.alive) { e.lureT = 0; const h = ents[e.leashBy]; if (h && h.leashOn === e.id) h.leashOn = -1; e.leashBy = -1; } } // 여우 유혹하기 끝
    for (const e of ents) if (e.feared > 0) e.feared -= dt;
    for (let i = chests.length - 1; i >= 0; i--) { const c = chests[i]; if (c.snow) { c.snow -= dt; if (c.snow <= 0) chests.splice(i, 1); } } // 눈사람은 녹아요
""")
# client snapshot: snowmen st 4
rep("ch: chests.map(c => [c.x, c.y, c.open ? (c.taken ? 3 : 2) : c.hits, c.id])", "ch: chests.map(c => [c.x, c.y, c.snow ? 4 : c.open ? (c.taken ? 3 : 2) : c.hits, c.id])")
rep("c.x = cx; c.y = cy; if (st < 2 && st > c.hits) c.shake = 0.4; c.hits = Math.min(2, st); c.open = st >= 2; c.taken = st === 3; nc.push(c);",
    "c.x = cx; c.y = cy; if (st === 4) { c.snow = 1; nc.push(c); continue; } if (st < 2 && st > c.hits) c.shake = 0.4; c.hits = Math.min(2, st); c.open = st >= 2; c.taken = st === 3; nc.push(c);")
# heart pickup ignores snowmen (never open, so already ok). Draw snowman instead of chest
rep("""    const o = chestObj(i); o.g.visible = !c.taken; o.heart.visible = c.open && !c.taken;""",
"""    const o = chestObj(i); o.g.visible = !c.taken; o.heart.visible = c.open && !c.taken;
    if (!o.snow) { o.snow = snowmanObj(); } o.snow.visible = !!c.snow; if (c.snow) { o.g.visible = false; o.heart.visible = false; }""")
rep("""    o.lidG.rotation.x = -1.9 * c.lidA + (c.shake > 0 ? Math.sin(now / 20) * 0.08 : 0);""",
"""    o.lidG.rotation.x = -1.9 * c.lidA + (c.shake > 0 ? Math.sin(now / 20) * 0.08 : 0);
    if (c.snow) { const s = Math.min(1, (c.sa = (c.sa || 0) + dt * 4)); o.snow.position.set(c.rx + Math.sin(now / 25) * 0.05 * (c.shake / 0.4), 0.02, c.rz); o.snow.scale.setScalar(0.3 + 0.7 * s); }""")
rep("""if (chestObjs[i]) chestObjs[i].g.visible = chestObjs[i].heart.visible = false; continue; }""",
    """if (chestObjs[i]) { chestObjs[i].g.visible = chestObjs[i].heart.visible = false; if (chestObjs[i].snow) chestObjs[i].snow.visible = false; } continue; }""")
rep("function chestObj(i) {",
"""const snowW = new THREE.MeshLambertMaterial({ color: '#f8fbff' }), snowK = new THREE.MeshLambertMaterial({ color: '#222222' }), snowO = new THREE.MeshLambertMaterial({ color: '#ff8a3d' }), snowR = new THREE.MeshLambertMaterial({ color: '#e03131' });
function snowmanObj() { // 펭귄 눈사람
  const g = new THREE.Group(), S = (r, y, m) => { const s = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), m); s.position.y = y; g.add(s); return s; };
  S(0.34, 0.32, snowW); S(0.25, 0.8, snowW); const h = S(0.17, 1.15, snowW);
  for (const x of [-0.07, 0.07]) { const ey = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), snowK); ey.position.set(x, 1.2, 0.15); g.add(ey); }
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.16, 8).rotateX(Math.PI / 2), snowO); nose.position.set(0, 1.15, 0.22); g.add(nose);
  const sc = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.045, 6, 16).rotateX(Math.PI / 2), snowR); sc.position.y = 0.98; g.add(sc);
  scene.add(g); return g;
}
function chestObj(i) {""")
# ---- motions (rig): fox spin & wag, wolf bite & howl, penguin headbutt & build
rep("  // 기술 B (spitT, 길이는 B_DUR)\n",
"""  if (e.kickT > 0 && (ms.sp === 'wolf' || ms.sp === 'penguin')) { const u = 1 - e.kickT / 0.35, a = Math.sin(u * Math.PI); set('FL', 0); set('FR', 0); add('head', ms.sp === 'wolf' ? 0.5 * a : 0.6 * a); }
  if (e.kickT > 0 && ms.sp === 'fox') { const u = 1 - e.kickT / 0.5; add('tail', 0, 1.2 * Math.sin(u * Math.PI), 0); }
  // 기술 B (spitT, 길이는 B_DUR)
""")
rep("""      if (sp === 'alpaca') { ms.legs.rotation.x = a * 1.5; ms.pose.rotation.x = a * (ms.G.kickTilt || 0.35); }""",
"""      if (e.sp === 'fox') { const u2 = 1 - e.kickT / 0.5; ms.pose.rotation.y = u2 * Math.PI * 2; } // 꼬리치기: 한 바퀴 돌기
      else if (e.sp === 'wolf') { ms.pose.rotation.x = 0.35 * a; ms.pose.position.z = 0.25 * a; } // 물어뜯기: 앞으로 덥석
      else if (e.sp === 'penguin') { ms.pose.rotation.x = u < 0.4 ? -0.3 * (u / 0.4) : -0.3 + 0.9 * Math.sin((u - 0.4) / 0.6 * Math.PI); ms.pose.position.z = u < 0.4 ? -0.05 : 0.3 * Math.sin((u - 0.4) / 0.6 * Math.PI); } // 박치기: 뒤로 젖혔다가 머리로 쿵
      else if (sp === 'alpaca') { ms.legs.rotation.x = a * 1.5; ms.pose.rotation.x = a * (ms.G.kickTilt || 0.35); }""")
rep("    } else { ms.legs.rotation.x *= 0.8; ms.pose.rotation.x *= 0.8; }",
    "    } else { ms.legs.rotation.x *= 0.8; ms.pose.rotation.x *= 0.8; ms.pose.rotation.y = 0; }")
rep("""      if (sp === 'bird') { const th = bThrust(u); ms.pose.rotation.x = 0.32 * env + 0.15 * th; ms.pose.position.z = 0.18 * th; } // 부리쪼기: 몸을 숙이고 얼굴을 앞으로 두 번""",
"""      if (e.sp === 'fox') { ms.pose.rotation.z = Math.sin(u * 30) * 0.08 * env; } // 유혹하기: 엉덩이를 살랑살랑
      else if (e.sp === 'wolf') { ms.pose.rotation.x = -0.45 * env; ms.pose.position.z = -0.05 * env; } // 공포: 하늘을 보고 아우~
      else if (e.sp === 'penguin') { ms.pose.rotation.x = 0.25 * env; ms.pose.position.y = Math.abs(Math.sin(u * 18)) * 0.06; } // 눈사람: 몸을 숙여 눈 굴리기
      else if (sp === 'bird') { const th = bThrust(u); ms.pose.rotation.x = 0.32 * env + 0.15 * th; ms.pose.position.z = 0.18 * th; } // 부리쪼기: 몸을 숙이고 얼굴을 앞으로 두 번""")
# rig: fox tail wag and wolf head up during B
rep("  // 기술 B (spitT, 길이는 B_DUR)\n", "  // 기술 B (spitT, 길이는 B_DUR)\n  if (e.spitT > 0 && ms.sp === 'fox') { const u = 1 - e.spitT / (e.spitD || 0.8); add('tail', 0.3, Math.sin(u * 40) * 0.9, 0); }\n  if (e.spitT > 0 && ms.sp === 'wolf') { const u = 1 - e.spitT / (e.spitD || 1), env = bEnv(u); add('head', -1.0 * env); }\n  if (e.spitT > 0 && ms.sp === 'penguin') { const u = 1 - e.spitT / (e.spitD || 0.5); set('WL', 0, 0, 0.8 + Math.sin(u * 25) * 0.4); set('WR', 0, 0, -0.8 - Math.sin(u * 25) * 0.4); }\n")
# ---- bots for own B
rep("  if (e.spitCd <= 0 && e.spitBan <= 0 && Math.random() < dt * 0.12) { if (sp === 'cat' ?",
    "  if (e.spitCd <= 0 && e.spitBan <= 0 && Math.random() < dt * 0.12 && (e.sp === 'fox' || e.sp === 'wolf')) { if (lineHits(e, SPIT_RANGE).length) skillB(e); }\n  else if (e.spitCd <= 0 && e.spitBan <= 0 && Math.random() < dt * 0.12 && e.sp === 'penguin') { if (Math.random() < 0.3) skillB(e); }\n  else if (e.spitCd <= 0 && e.spitBan <= 0 && Math.random() < dt * 0.12) { if (sp === 'cat' ?")
rep("    else if (sp === 'cat') { if (edgeHits(e, e.fx, e.fy).size) skillA(e); }\n    else if (sp === 'bird') {",
    "    else if (sp === 'cat' || e.sp === 'wolf' || e.sp === 'penguin') { if (edgeHits(e, e.fx, e.fy).size) skillA(e); }\n    else if (sp === 'bird') {")
# ---- many ropes (fox lure and leash card at once)
rep("""  const holder = ents.find(e => e.alive && e.leashOn >= 0);
  if (holder && phase !== 'lobby') {
    const t = ents[holder.leashOn]; const a = new THREE.Vector3(holder.rx, 0.75 * (holder.size > 1 ? 2.7 : 1), holder.rz), b = new THREE.Vector3(t.rx, 0.95, t.rz);
    const pos = rope.geometry.attributes.position; for (let i = 0; i < 12; i++) { const u = i / 11; pos.setXYZ(i, a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u - Math.sin(u * Math.PI) * 0.3, a.z + (b.z - a.z) * u); } pos.needsUpdate = true; rope.visible = true;
  } else rope.visible = false;""",
"""  { let ri = 0; if (phase !== 'lobby') for (const holder of ents) { if (!holder.alive || !(holder.leashOn >= 0) || !ents[holder.leashOn]) continue;
    const rp = ri === 0 ? rope : (ropes[ri] || (ropes[ri] = (() => { const r = rope.clone(); r.geometry = rope.geometry.clone(); scene.add(r); return r; })())); ri++;
    rp.material = holder.sp === 'fox' ? lureMat : rope.userData.mat0 || (rope.userData.mat0 = rope.material);
    const t = ents[holder.leashOn]; const a = new THREE.Vector3(holder.rx, 0.75 * (holder.size > 1 ? 2.7 : 1), holder.rz), b = new THREE.Vector3(t.rx, 0.95, t.rz);
    const pos = rp.geometry.attributes.position; for (let i = 0; i < 12; i++) { const u = i / 11; pos.setXYZ(i, a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u - Math.sin(u * Math.PI) * 0.3, a.z + (b.z - a.z) * u); } pos.needsUpdate = true; rp.visible = true; }
    if (ri === 0) rope.visible = false; for (let k = Math.max(1, ri); k < ropes.length; k++) if (ropes[k]) ropes[k].visible = false; }""")
open(p,'w').write(g); print('ok')
