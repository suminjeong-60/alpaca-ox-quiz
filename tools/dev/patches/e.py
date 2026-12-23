import sys
p=sys.argv[1]; s=open(p).read()
def r(a,b,cnt=1):
    global s
    assert a in s, a[:70]
    s=s.replace(a,b,cnt)
# 카드
r("  ice: { n: '얼음',","  fast: { n: '속도 2배', d: '다음 판 동안 두 배 빠르게 움직여요.', w: 12 },\n  ghost: { n: '관통', d: '다음 판 동안 다른 알파카를 뚫고 지나가요.', w: 10 },\n  ice: { n: '얼음',")
# 관통: 칸 차지 안 함
r("function canPlace(e, x, y, s = e.size) {\n","function canPlace(e, x, y, s = e.size) {\n  if (e.ghost) return x >= 0 && y >= 0 && x + s <= W && y + s <= H;\n")
r("function setOcc(e, v) { for","function setOcc(e, v) { if (e.ghost && v !== -1) return; for")
# 발동
r("      else if (pending.type === 'ice') {","      else if (pending.type === 'fast') { h.fast = true; msgs.push(`${esc(h.name)}의 <b>속도 2배</b>! 이번 문제 동안 두 배 빨라요`); }\n      else if (pending.type === 'ghost') { setOcc(h, -1); h.ghost = true; msgs.push(`${esc(h.name)}의 <b>관통</b>!<br>이번 문제 동안 다른 알파카를 뚫고 지나가요`); }\n      else if (pending.type === 'ice') {")
# 속도: 이동 쿨다운
r("tryMove(me, d[0], d[1]); me.moveCd = MOVE_CD;","tryMove(me, d[0], d[1]); me.moveCd = MOVE_CD * (me.fast ? 0.5 : 1);")
r("tryMove(e, e.inp.d[0], e.inp.d[1]); e.moveCd = MOVE_CD;","tryMove(e, e.inp.d[0], e.inp.d[1]); e.moveCd = MOVE_CD * (e.fast ? 0.5 : 1);")
r("    e.moveCd = b.cd;","    e.moveCd = b.cd * (e.fast ? 0.5 : 1);")
r("st = (dd > 1.6 ? 22 : 1 / MOVE_CD + 0.6) * dt;","st = (dd > 1.6 ? 22 : (1 / MOVE_CD + 0.6) * (e.fast ? 2 : 1)) * dt;")
# 라운드 끝 정리
r("    if (e.ice) { e.ice = false; iceNotify(e, false); }\n    e.frozen = false;","    if (e.ice) { e.ice = false; iceNotify(e, false); }\n    e.frozen = false; e.fast = false;\n    if (e.ghost) unghost(e);")
# 점프·관통 함수
r("function useIce(h, t) {","""function unghost(e) {
  e.ghost = false;
  if (!e.alive) return;
  if (!canPlace(e, e.gx, e.gy)) { const sp = freeCellNear(e, e.gx, e.gy, e.region === 'N' ? null : e.region) || freeCellNear(e, e.gx, e.gy, null); if (sp) { e.gx = sp[0]; e.gy = sp[1]; } }
  setOcc(e, e.id); updateRegion(e);
}
function jumpLanding(e) { // 앞 칸부터 알파카를 밟고 넘어가 처음 빈 칸, 벽 밖이면 null
  for (let k = 1; k < W + H; k++) {
    const x = e.gx + e.fx * k, y = e.gy + e.fy * k;
    if (x < 0 || y < 0 || x + e.size > W || y + e.size > H) return { fall: true, k, x, y };
    if (canPlace(e, x, y)) return { fall: false, k, x, y };
  }
  return null;
}
function jump(e) {
  if (phase !== 'answer' || !e.alive || e.fly || e.jumpCd > 0 || e.frozen || e.leashBy >= 0) return;
  const L = jumpLanding(e); if (!L) return;
  e.jumpCd = JUMP_CD; e.jc = (e.jc || 0) + 1;
  const fx = e.rx, fz = e.rz;
  for (let k = 1; k < L.k; k++) { const x = e.gx + e.fx * k, y = e.gy + e.fy * k; const o = occ[y * W + x]; if (o >= 0 && ents[o]) ents[o].knock = 0.3; }
  if (L.fall) { // 벽 밖으로 떨어져 탈락
    setOcc(e, -1); e.gx = L.x; e.gy = L.y; e.jump = { fx, fz, t: 0, d: 0.25 + L.k * 0.09, h: 0.9 + L.k * 0.15 }; e.fallAfterJump = true;
    eliminate(e, '벽 밖으로 떨어졌어요!<br>탈락이에요');
    return;
  }
  place(e, L.x, L.y); e.jump = { fx, fz, t: 0, d: 0.25 + L.k * 0.09, h: 0.9 + L.k * 0.15 };
  if (e.leashOn >= 0) pull(ents[e.leashOn]);
  if (e === me || e.human) beep(620, 0.12, 'triangle', 0.05, 900);
}
function eliminate(e, why) {
  e.alive = false; e.outRound = round; setOcc(e, -1);
  if (!e.fallAfterJump) e.fall = { v: 0, y: 0 };
  if (e.leashOn >= 0 && ents[e.leashOn]) { ents[e.leashOn].leashBy = -1; e.leashOn = -1; }
  if (e.leashBy >= 0 && ents[e.leashBy]) { ents[e.leashBy].leashOn = -1; e.leashBy = -1; }
  if (e.ice) { e.ice = false; iceNotify(e, false); }
  if (e.human) say(e, why, 2.4);
  if (e === me) { beep(400, 0.8, 'sine', 0.08, 90); if (mode === 'solo') $('spd').classList.remove('hide'); $('quit').textContent = mode === 'solo' ? '대기실로' : '방 나가기'; $('quit').classList.toggle('hide', mode === 'host'); camMode = 'over'; }
}
function useIce(h, t) {""")
r("const KICK_CD = 1,","const JUMP_CD = 1, KICK_CD = 1,")
# 쿨다운 감소
r("if (e.spitCd > 0) e.spitCd -= dt; if (e.spitBan > 0) e.spitBan -= dt; }","if (e.spitCd > 0) e.spitCd -= dt; if (e.spitBan > 0) e.spitBan -= dt; if (e.jumpCd > 0) e.jumpCd -= dt; }")
# 렌더: 점프 곡선, 관통 반투명
r("    if (e.fly) { e.fly.t += dt;","    if (e.jump) { const J = e.jump; J.t += dt; const u = Math.min(1, J.t / J.d); e.rx = J.fx + (tx - J.fx) * u; e.rz = J.fz + (tz - J.fz) * u; y = Math.sin(u * Math.PI) * J.h; if (u >= 1) { e.jump = null; if (e.fallAfterJump) { e.fallAfterJump = false; e.fall = { v: 2, y: 0 }; } } }\n    else if (e.fly) { e.fly.t += dt;")
r("    if (e.fall) { e.fall.v += dt * 18; e.fall.y -= e.fall.v * dt; y = e.fall.y;","    if (e.fall && !e.jump) { e.fall.v += dt * 18; e.fall.y -= e.fall.v * dt; y = e.fall.y;")
r("    if (e.frozen && e.alive) {","    const gh = !!e.ghost && e.alive; if (ms.mat.transparent !== gh) { ms.mat.transparent = gh; ms.mat.opacity = gh ? 0.45 : 1; ms.mat.needsUpdate = true; }\n    if (e.frozen && e.alive) {")
# 봇: 막히면 점프 (떨어지지 않을 때만)
r("      if (moved) b.stuck = 0;","      if (!moved && b.stuck > 0.5 && e.jumpCd <= 0 && phase === 'answer') { const L = jumpLanding(e); if (L && !L.fall && L.k > 1) { jump(e); moved = true; } }\n      if (moved) b.stuck = 0;")
# 입력
r("  if (ev.key === 'j' || ev.key === 'J') { act('spit'); ev.preventDefault(); }","  if (ev.key === 'j' || ev.key === 'J') { act('spit'); ev.preventDefault(); }\n  if (ev.key === 'l' || ev.key === 'L') { act('jump'); ev.preventDefault(); }")
r("const CODEK = { KeyW: 'w', KeyA: 'a', KeyS: 's', KeyD: 'd', KeyJ: 'j', KeyK: 'k' };","const CODEK = { KeyW: 'w', KeyA: 'a', KeyS: 's', KeyD: 'd', KeyJ: 'j', KeyK: 'k', KeyL: 'l' };")
r("  if (kind === 'kick') kick(me); else spit(me);","  if (kind === 'kick') kick(me); else if (kind === 'jump') jump(me); else spit(me);")
r("$('spit').addEventListener('pointerdown', ev => { ev.preventDefault(); act('spit'); });","$('spit').addEventListener('pointerdown', ev => { ev.preventDefault(); act('spit'); });\n$('jumpB').addEventListener('pointerdown', ev => { ev.preventDefault(); act('jump'); });")
r("$('kick').classList.remove('hide'); $('spit').classList.remove('hide');","$('kick').classList.remove('hide'); $('spit').classList.remove('hide'); $('jumpB').classList.remove('hide');")
# 네트워크
r("  else if (m.t === 'useice') useIce(e, ents[m.target | 0]);","  else if (m.t === 'useice') useIce(e, ents[m.target | 0]);\n  else if (m.t === 'jump') jump(e);")
r("(e.frozen ? 4 : 0)","(e.frozen ? 4 : 0) | (e.ghost ? 8 : 0) | (e.fast ? 16 : 0)")
r("e.leashOn, e.flc % 1000]) };","e.leashOn, e.flc % 1000, (e.jc || 0) % 1000]) };")
r("    const [gx, gy, dc, size, fl, score, kc, sc, ban, lo, flc] = a;","    const [gx, gy, dc, size, fl, score, kc, sc, ban, lo, flc, jc] = a;\n    if (e.flcSeen && jc !== e.jc) e.jump = { fx: e.rx, fz: e.rz, t: 0, d: 0.35, h: 1.1 }; e.jc = jc;")
r("    if ((gx !== e.gx || gy !== e.gy) && !e.fly) e.hop = 1;","    if ((gx !== e.gx || gy !== e.gy) && !e.fly && !e.jump) e.hop = 1;")
r("    e.frozen = !!(fl & 4);","    e.frozen = !!(fl & 4); e.ghost = !!(fl & 8); e.fast = !!(fl & 16);")
r("    const alive = !!(fl & 1); if (e.alive && !alive) { e.alive = false; e.fall = { v: 0, y: 0 }; e.outRound = round; }","    const alive = !!(fl & 1); if (e.alive && !alive) { e.alive = false; if (e.jump) e.fallAfterJump = true; else e.fall = { v: 0, y: 0 }; e.outRound = round; if (e === me) { beep(400, 0.8, 'sine', 0.08, 90); $('quit').textContent = '방 나가기'; $('quit').classList.remove('hide'); camMode = 'over'; } }")
# 손님 화면 위치: 벽 밖 칸도 그대로 (탈락 연출용)
# 상태 문구
r("me.frozen ? '얼어서 못 움직여요' :","me.frozen ? '얼어서 못 움직여요' : me.ghost ? '관통 중' : me.fast ? '속도 2배' :")
open(p,'w').write(s); print('ok E')
