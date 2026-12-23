// 게임 코드에서 숫자와 표를 읽어 docs/04-tables.md 를 다시 써요. 게임을 고친 뒤 한 번 돌리면 표가 맞춰져요.
// 쓰기: node tools/docs/tables.js            (preview/game.js 기준)
//       node tools/docs/tables.js game.js    (웹판 기준으로 보고 싶을 때, 화면에만 찍어요)
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..', '..'), SRC = process.argv[2] || 'preview/game.js';
const src = fs.readFileSync(path.join(ROOT, SRC), 'utf8');
const cut = src.indexOf('// ---------- 격자 ----------'); if (cut < 0) throw new Error('game.js 에서 "// ---------- 격자 ----------" 줄을 못 찾았어요');
const head = src.slice(0, cut).replace(/^\{\s*$/m, ''); // 맨 위 묶음 괄호 하나를 빼고 표가 있는 앞부분만 돌려요
const num = name => { const m = src.match(new RegExp('\\b' + name + ' = ([^,;]+)[,;]')); return m ? m[1].trim() : '(없음)'; };
const el = () => new Proxy(function () {}, { get: (t, k) => k === 'style' ? {} : k === Symbol.toPrimitive ? () => '' : el(), set: () => true, apply: () => el() });
const ctx = { document: { getElementById: () => null, createElement: () => el(), addEventListener() {} }, localStorage: { getItem: () => null, setItem() {} }, matchMedia: () => ({ matches: false }), console, setTimeout: () => 0, clearTimeout() {}, navigator: { userAgent: '' }, location: { hostname: '', pathname: '/preview/' } };
ctx.window = ctx; vm.createContext(ctx);
const G = vm.runInContext(head + `\n;({W,H,ROUNDS,READ,ANSWER,PLAYERS,FS,SHR_MAX,SHR_EVERY,STORM_N,SHOCK,MOVE_CD,JUMP_CD,KICK_CD,SPIT_CD,SPIT_BAN,SPIT_RANGE,LURE_T,FEAR_T,SNOW_ICE:typeof SNOW_ICE==='undefined'?'-':SNOW_ICE,SHELL_T,SHELL_CD,SQ_BAN,DANCE_T,PUNCH_STUN,POISON_T,B_DUR,SPECIES,SP_INFO,CARDS,CATS,KNOW,HATS,GLASSES,TIES,PALETTE,CL_TIERS,CL_LEAF,LV_NEED,LV_MAX,XP_LAST,XP_TOP,COIN_PER_LV,BETA_FREE,COIN_END:typeof COIN_END==='undefined'?null:COIN_END,COIN_TEAM:typeof COIN_TEAM==='undefined'?null:COIN_TEAM,COIN_HEART:typeof COIN_HEART==='undefined'?0:COIN_HEART,COIN_GIANT:typeof COIN_GIANT==='undefined'?null:COIN_GIANT,SP_COST:typeof SP_COST==='undefined'?0:SP_COST})`, ctx);
const o = [], p = s => o.push(s), T = (h, rows) => { p('| ' + h.join(' | ') + ' |'); p('|' + h.map(() => '---').join('|') + '|'); rows.forEach(r => p('| ' + r.map(x => String(x).replace(/\|/g, '/')).join(' | ') + ' |')); p(''); };
const build = (src.match(/BUILD = '([^']+)'/) || [])[1];
p('# 4. 숫자와 표 (코드에서 저절로 만든 문서)'); p('');
p(`\`node tools/docs/tables.js\` 가 \`${SRC}\`(버전 ${build})에서 읽어 만든 표예요. 손으로 고치지 말고, 게임을 고친 뒤 다시 돌려 주세요.`); p('');
p('## 판과 시간');
T(['이름(코드)', '값', '뜻'], [
  ['W × H', `${G.W} × ${G.H}칸`, '운동장 전체'], ['FS', `${G.FS} × ${G.FS}칸`, 'O 땅과 X 땅 하나의 크기'], ['O_X0 / X_X0 / F_Y0', `${num('O_X0')} / ${num('X_X0')} / ${num('F_Y0')}`, 'O 땅·X 땅의 왼쪽 칸, 위쪽 칸'],
  ['PLAYERS', G.PLAYERS, '한 판 최대 인원(사람 + AI)'], ['ROUNDS', G.ROUNDS, '문제 수'], ['READ', G.READ + '초', '문제 읽는 시간'], ['ANSWER', G.ANSWER + '초', '답 고르는 시간'],
  ['SHR_EVERY / SHR_MAX', `${G.SHR_EVERY} / ${G.SHR_MAX}`, `${G.SHR_EVERY}문제마다 땅이 네 방향에서 한 줄씩 줄어요. ${G.SHR_MAX}번까지: ` + [0, 1, 2, 3].map(n => `${n * G.SHR_EVERY + 1}번 문제부터 ${G.FS - 2 * n}×${G.FS - 2 * n}`).join(', ')],
  ['MOVE_CD', G.MOVE_CD + '초', '한 칸 움직이는 간격(모든 동물 같음)'], ['JUMP_CD', G.JUMP_CD + '초', '점프 간격'], ['KICK_CD', G.KICK_CD + '초', '기술 1(밀기) 간격'], ['SPIT_CD', G.SPIT_CD + '초', '그 밖의 기술 2 간격'],
  ['CC_CD', num('CC_CD') + '초', '마비·침묵 기술이 있는 11마리의 기술 간격'], ['SPIT_BAN', G.SPIT_BAN + '초', '마비·침묵(기술과 점프 금지) 기본 시간'], ['SPIT_RANGE', G.SPIT_RANGE + '칸', '앞으로 닿는 거리'], ['STORM_N / STRIKE / SHOCK', `${G.STORM_N}개 / ${num('STRIKE')}초 / ${G.SHOCK}초`, '정글 먹구름 수(땅마다) / 번개까지 / 못 움직이는 시간'],
  ['LURE_T', G.LURE_T + '초', '여우 유혹하기'], ['FEAR_T', G.FEAR_T + '초', '늑대 공포'], ['SNOW_ICE', G.SNOW_ICE + '초', '눈사람을 부순 캐릭터가 어는 시간'], ['SHELL_T / SHELL_CD', `${G.SHELL_T}초 / ${G.SHELL_CD}초`, '거북이 등껍질 / 나온 뒤 대기'],
  ['SQ_BAN / DANCE_T', `${G.SQ_BAN}초 / ${G.DANCE_T}초`, '다람쥐 점프 박치기 침묵 / 귀여운 춤'], ['PUNCH_STUN', G.PUNCH_STUN + '초', '캥거루 더블펀치'], ['POISON_T', G.POISON_T + '초', '뱀 맹독(절반 속도)'], ['CHEST_HITS', num('CHEST_HITS') + '번', '보물상자가 열리는 타격 수'],
]);
p('## 경기장 효과와 히든 스테이지');
T(['이름(코드)', '값', '뜻'], [['AF_BAN', num('AF_BAN') + '초', '물기둥·오아시스 마비'], ['AF_WARN', num('AF_WARN') + '초', '오아시스·햇빛 예고'], ['SUN_SLOW', num('SUN_SLOW') + '초', '햇빛 느려짐'], ['HOLE_SLOW', num('HOLE_SLOW') + '초', '블랙홀에서 나온 뒤 느려짐'], ['GRAB_D', num('GRAB_D') + '초', '독수리·집게가 옮기는 시간'],
  ['HID1_T', num('HID1_T') + '초', '올라타자 시간'], ['BUMP_STUN', num('BUMP_STUN') + '초', '올라타자에서 부딪혔을 때 마비'], ['HID2_T', num('HID2_T') + '초', '거대 보물상자를 열 시간'], ['GIANT_HITS', num('GIANT_HITS') + '번', '거대 보물상자 타격 수'], ['GS', num('GS') + '칸', '거대 보물상자 한 변'], ['COIN_T', num('COIN_T') + '초', '코인 줍는 시간'], ['HID3_T', num('HID3_T') + '초', '축구 시간']]);
{ const m = src.match(/const ARENAS = (\{[\s\S]*?\n\});/); if (m) { const A = vm.runInContext('(' + m[1] + ')', ctx); T(['경기장(코드)', '이름', '하늘색', '바닥색', '효과'], Object.entries(A).map(([k, a]) => [k, a.n, a.sky, a.ground, a.tip])); } }
p(`## 캐릭터 ${Object.keys(G.SPECIES).length}마리`);
{ const ms = src.match(/const MODEL_SPECS = (\{.*?\});?\n/); let M = {}; try { M = vm.runInContext('var MODEL_H = ' + num('MODEL_H') + ';(' + ms[1] + ')', ctx); } catch (e) {}
  T(['코드', '이름', '키(칸)', '바탕 동작', '기술 1 (E·스페이스)', '기술 2 (W)', '기술 2 동작 시간'], Object.entries(G.SPECIES).map(([k, s]) => [k, s.i + ' ' + s.n, (M[k] || {}).h || '', s.b || '자기 것', s.A, s.B, G.B_DUR[k] ? G.B_DUR[k] + '초' : '-']));
  for (const [k, s] of Object.entries(G.SPECIES)) { const I = G.SP_INFO[k]; p(`- **${s.n}**: ${I.f}`); p(`  - ${s.A}: ${I.a}`); p(`  - ${s.B}: ${I.b}`); } p(''); }
{ const w = Object.values(G.CARDS).reduce((a, c) => a + c.w, 0); p(`## 카드 ${Object.keys(G.CARDS).length}장 (가중치 합 ${w})`); T(['코드', '이름', '가중치', '나올 확률', '설명'], Object.entries(G.CARDS).map(([k, c]) => [k, c.n, c.w, (100 * c.w / w).toFixed(1) + '%', c.d])); }
p('## AI가 정답을 아는 확률'); T(['별점', '확률'], G.KNOW.slice(1).map((v, i) => ['★'.repeat(i + 1), Math.round(v * 100) + '%']));
{ const Q = JSON.parse(fs.readFileSync(path.join(ROOT, 'questions.json'), 'utf8')), c = {}, st = {}; let O = 0; for (const q of Q) { c[q.cat] = (c[q.cat] || 0) + 1; st[q.stars] = (st[q.stars] || 0) + 1; if (q.a === 'O') O++; }
  p(`## 문제 ${Q.length}개`); p(`정답 O ${O}개, X ${Q.length - O}개`); p(''); T(['종목', '문제 수'], G.CATS.map(k => [k, c[k] || 0])); T(['별점', '문제 수'], Object.entries(st).map(([k, v]) => ['★'.repeat(+k), v])); }
p('## 경험치와 클로버 레벨'); p(`한 판 경험치: 1등 ${G.XP_TOP[0]}, 2등 ${G.XP_TOP[1]}, 3등 ${G.XP_TOP[2]}, 4등부터 모두 ${G.XP_LAST}. 거대 보물상자 코인 경험치는 따로 더해요.`); p('');
T(['레벨', '이름', '누적 경험치'], Array.from({ length: G.LV_MAX }, (_, i) => [i + 1, `${G.CL_TIERS[Math.floor(i / 4)].n} ${G.CL_LEAF[i % 4]}`, G.LV_NEED[i + 1].toLocaleString('en-US')]));
p('## 코인'); if (G.COIN_END) T(['언제', '코인'], [['개인전 1·2·3등', G.COIN_END.place.join(' · ')], ['개인전 생존 / 탈락', `${G.COIN_END.alive} / ${G.COIN_END.out}`], ['팀전 승 / 패', `${G.COIN_TEAM.win} / ${G.COIN_TEAM.lose}`], ['하트 상자 하나', G.COIN_HEART], ['거대 상자 금·은·동', `${G.COIN_GIANT.g} · ${G.COIN_GIANT.s} · ${G.COIN_GIANT.b}`], ['레벨이 오를 때마다', G.COIN_PER_LV], ['캐릭터 값', G.SP_COST + (G.BETA_FREE ? ' (베타 동안 무료)' : '')]]);
const items = (t, L) => { const I = L.filter(x => x.id !== 'none'); p(`## ${t} ${I.length}개`); T(['코드', '이름', '값(코인)', '모양 설정'], I.map(x => [x.id, x.name, x.price != null ? x.price : x.p != null ? x.p : '', '`' + JSON.stringify(x.d || {}).replace(/"/g, '') + '`'])); };
items('안경·선글라스', G.GLASSES); items('모자', G.HATS); items('나비넥타이', G.TIES);
p('## 색변경 색'); p(G.PALETTE.filter(c => c !== '#ffffff').join(', ') + ' + 직접 고르기, 원래 색'); p('');
if (process.argv[2]) console.log(o.join('\n')); else { fs.writeFileSync(path.join(ROOT, 'docs', '04-tables.md'), o.join('\n')); console.log('docs/04-tables.md', o.length, '줄'); }
