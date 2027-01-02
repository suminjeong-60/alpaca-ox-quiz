// 레츠고알파카(예전 이름 알파카 OX 퀴즈) — Three.js 브라우저 게임 (봇 49마리 + 나)
{ const L = document.getElementById('loading'); if (L && !L.style.backgroundImage) L.style.backgroundImage = 'url(load-' + (1 + Math.floor(Math.random() * 3)) + '.jpg)'; } // 불러오기 배경 그림(페이지 안 스크립트가 막힌 곳 대비)
{
let W = 24, H = 14, gOX = 0;     // 격자 크기 (칸). 장애물 달리기 동안만 20×200, gOX 는 그 트랙을 원래 경기장에서 떨어뜨려 그리는 x 거리
const BASE_W = 24, BASE_H = 14;
const O_X0 = 1, X_X0 = 13, F_Y0 = 2, FS = 10; // O 땅: x 1~10, X 땅: x 13~22, y 2~11 (각 10×10 = 100칸)
let SHR = 0; const SHR_MAX = 3, SHR_EVERY = 3; // 3라운드마다 O·X 땅이 위·아래·왼쪽·오른쪽에서 한 줄씩 줄어요(10×10 → 8×8 → 6×6 → 4×4, 4×4가 가장 작아요)
const STORM_N = 5, SHOCK = 3; // 라운드마다 O·X 땅 위에 먹구름 5개씩, 번개 맞으면 3초 동안 못 움직여요
const ROUNDS = 20, READ = 4, ANSWER = 10, PLAYERS = 50; // jeong 12-25: 한 방 최대 100명 → 50명
const B_DUR = { alpaca: 0.4, cat: 0.8, bichon: 0.6, bird: 0.7, lizard: 0.65, mole: 0.4, fox: 0.8, wolf: 1.0, penguin: 0.5, turtle: 0.4, squirrel: 1.2, kangaroo: 0.6, snake: 0.55, rabbit: 0.45 }; // 기술 B 동작 길이(초)
const cdMul = e => (e.fast ? 0.5 : 1) * (e.slow > 0 ? 2 : 1) * (e.rider >= 0 && typeof ents !== 'undefined' && ents[e.rider] && ents[e.rider].mount ? (e.sp === 'turtle' ? 0.5 : e.sp === 'camel' ? 2 : 1) : 1); // 이동 간격 배수: 속도 2배면 절반, 낼름에 핥이면 두 배
const JUMP_CD = 1, KICK_CD = 3, MOVE_CD = 0.12, SPIT_CD = 2, SPIT_BAN = 2, SPIT_RANGE = 3, CC_CD = 3; // 마비·침묵은 2초로 고정, 마비·침묵 기술은 3초마다. 12-24 jeong: 미는 기술은 모든 캐릭터 3초마다(예전 1초, 다람쥐는 원래 3초)
const CC_SP = new Set(['alpaca', 'cat', 'bichon', 'bird', 'lizard', 'rabbit', 'camel', 'fox', 'wolf', 'squirrel', 'kangaroo']); // 마비·침묵 기술이 있는 펫
const SNOW_FUSE = 3; // 12-28 jeong: 펭귄 눈사람은 3초 뒤 폭발, 둘레 8칸의 캐릭터를 눈사람 반대쪽으로 1칸 밀어요(만든 펭귄도)
const LURE_T = 2, FEAR_T = 2, SNOW_ICE = 3, SHELL_T = 3, SHELL_CD = 1.5, SQ_BAN = 2, DANCE_T = 2, PUNCH_STUN = 2, POISON_T = 5;
const OWN_A = new Set(['turtle', 'squirrel', 'kangaroo', 'rabbit']), OWN_B = new Set(['turtle', 'squirrel', 'kangaroo', 'snake', 'rabbit']); // 자기만의 동작이 있는 기술 // 여우 유혹하기, 늑대 공포, 펭귄 눈사람(초)
const $ = id => document.getElementById(id);
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---------- 저장 ----------
const LS = 'alpacaOX.v1';
let store = {};
try { store = JSON.parse(localStorage.getItem(LS)) || {}; } catch (e) { store = {}; }
let ACCT_ON = false, acctGid = ''; // 계정 서버에 붙었으면 내 기록을 서버에도 저장해요
const save = () => { try { localStorage.setItem(LS, JSON.stringify(store)); } catch (e) {} if (ACCT_ON) acctDirty(); };
store.profile = Object.assign({ name: '', color: '#f6ead7', hat: 'none', owned: ['none'], cash: 1000, bots: 49 }, store.profile || {}); if (store.profile.bots > 49) store.profile.bots = 49; // 최대 50명(사람 1 + AI 49)
store.rank = store.rank || {}; store.rx = store.rx || {}; // rank: 예전 포인트(P) 기록(12-27부터 화면에 안 써요, 지우지 않고 남겨 둬요), rx: 다른 알파카가 받은 경험치 누적
store.seen = store.seen || [];
const P = store.profile;
P.sp = P.sp || 'alpaca';
if (!Array.isArray(P.ownSp)) { P.ownSp = ['alpaca']; for (const k of [P.sp, P.rep && P.rep.sp]) if (k && !P.ownSp.includes(k)) P.ownSp.push(k); } // 가진 캐릭터: 처음엔 알파카, 쓰던 캐릭터와 대표 캐릭터는 이미 가진 것으로
if (!P.uid) P.uid = Math.random().toString(36).slice(2, 10); // 친구 목록에서 나를 알아보는 번호(이 기기)
P.team = P.team === 'W' ? 'W' : 'B';
store.friends = store.friends || {};
const TEAMS = { B: { n: '흑', c: '#3a3840' }, W: { n: '백', c: '#f7f5f0' } };
let view = 'main', gameMode = 'solo', roomPick = false; // 로비/대기방, 개인전/팀전
const myColor = () => gameMode === 'team' || !P.dye ? '#ffffff' : P.dye; // 처음엔 원래 그림의 털색, 색변경에서 직접 고를 때만 입혀요(팀은 이름표 색으로 구분)
const myRep = () => P.rep && P.rep.sp ? P.rep : { sp: P.sp || 'alpaca', color: '#ffffff', hat: P.hat, gl: P.gl, ti: P.ti };

const A1 = ['말랑', '폭신', '보송', '몽실', '뽀짝', '새침', '느긋', '씩씩', '졸린', '반짝'];
const A2 = ['알파카', '라마', '솜뭉치', '구름', '털뭉치', '풀뜯개', '콩떡', '모찌', '하품이', '당근'];
const BOTS = [];
for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) BOTS.push(A1[i] + A2[(j + i) % 10]);
BOTS.length = PLAYERS - 1;
const PALETTE = ['#f6ead7', '#ffffff', '#f7c6d9', '#ffd27a', '#bfe3ff', '#c9f2c7', '#d9c2ff', '#ffb38a', '#a1887f', '#5d5d5d', '#ff8fa3', '#9ad0c2'];
// 상점 물건: jeong이 준 그림대로 만든 안경·선글라스 33개, 모자 30개, 나비넥타이 15개 (기존 15개는 빼고 '없음'만 남겨요)
const CLR = '#eef6ff';
const GLASSES = [
  { id: 'none', name: '안경 없음', price: 0 },
  { id: 'gm1', name: '금테 보잉 선글라스', price: 520, d: { sh: 'aviator', fc: '#c9a24a', ft: 0.05, lc: '#2f3a32', lo: 0.92, dbl: 1 } },
  { id: 'gm2', name: '까만 뿔테 선글라스', price: 480, d: { sh: 'wayfarer', fc: '#151515', ft: 0.17, lc: '#1c1c1c', lo: 0.93 } },
  { id: 'gm3', name: '동그란 금속테 안경', price: 440, d: { sh: 'round', fc: '#3a3130', ft: 0.05 } },
  { id: 'gm4', name: '까만 둥근 뿔테 안경', price: 450, d: { sh: 'catsoft', fc: '#111111', ft: 0.15 } },
  { id: 'gm5', name: '까만 네모 뿔테 안경', price: 450, d: { sh: 'trap', fc: '#111111', ft: 0.14 } },
  { id: 'gm6', name: '호피 동그란 선글라스', price: 530, d: { sh: 'round', tort: 1, ft: 0.16, lc: '#3b2416', lo: 0.85 } },
  { id: 'gm7', name: '까만 반테 안경', price: 470, d: { sh: 'rect', fc: '#9a9a9a', ft: 0.045, top: '#111111' } },
  { id: 'gm8', name: '가는 네모 선글라스', price: 490, d: { sh: 'flatrect', fc: '#2b2b2b', ft: 0.05, lc: '#2a1f1a', lo: 0.9 } },
  { id: 'gm9', name: '파란 거울 보잉 선글라스', price: 560, d: { sh: 'aviator', fc: '#b9bec4', ft: 0.05, grad: ['#8ee8ff', '#0d4fc0'], lo: 0.95, mir: 1, dbl: 1 } },
  { id: 'gm10', name: '투명 뿔테 안경', price: 460, d: { sh: 'pantos', fc: '#c3cfd9', fo: 0.62, ft: 0.15, clear: 1 } },
  { id: 'gm11', name: '빛나는 미래 고글', price: 580, d: { sh: 'shield', fc: '#111111', ft: 0.08, lc: '#121418', lo: 0.95, edge: '#34e1ff' } },
  { id: 'gm12', name: '테 없는 안경', price: 430, d: { sh: 'oval', fc: '#9aa1aa', ft: 0.03, rimless: 1 } },
  { id: 'gm13', name: '주황 스포츠 고글', price: 570, d: { sh: 'wrap', fc: '#111111', ft: 0.07, grad: ['#ffcf2e', '#e4321b'], lo: 0.95, mir: 1 } },
  { id: 'gm14', name: '가는 은테 안경', price: 440, d: { sh: 'oval', fc: '#8f959d', ft: 0.05 } },
  { id: 'gm15', name: '줄 달린 코안경', price: 550, d: { sh: 'round', fc: '#222222', ft: 0.05, chain: 1 } },
  { id: 'gw1', name: '투명 둥근 뿔테 안경', price: 460, d: { sh: 'pantos', fc: '#dccdbd', fo: 0.62, ft: 0.15, clear: 1 } },
  { id: 'gw2', name: '금빛 동그란 안경', price: 450, d: { sh: 'round', fc: '#c9a04f', ft: 0.055 } },
  { id: 'gw3', name: '까만 두꺼운 네모 안경', price: 470, d: { sh: 'trap', fc: '#0d0d0d', ft: 0.2, studs: '#c8c8c8' } },
  { id: 'gw4', name: '빨간 고양이눈 선글라스', price: 550, d: { sh: 'cateye', fc: '#d81f26', ft: 0.17, lc: '#151515', lo: 0.92 } },
  { id: 'gw5', name: '호피 큰 동그란 선글라스', price: 540, d: { sh: 'round', ws: 1.0, tort: 1, ft: 0.2, grad: ['#3a2010', '#8a6045'], lo: 0.85 } },
  { id: 'gw6', name: '금테 갈색 보잉 선글라스', price: 530, d: { sh: 'aviator', fc: '#c9a24a', ft: 0.05, grad: ['#3a2a20', '#b08a6a'], lo: 0.9, dbl: 1 } },
  { id: 'gw7', name: '금테 회색 보잉 선글라스', price: 530, d: { sh: 'aviator', fc: '#b0954f', ft: 0.05, grad: ['#252838', '#6e6f86'], lo: 0.9, dbl: 1 } },
  { id: 'gw8', name: '까만 두꺼운 뿔테 선글라스', price: 490, d: { sh: 'wayfarer', fc: '#0b0b0b', ft: 0.2, lc: '#0f0f0f', lo: 0.94, studs: '#aaaaaa' } },
  { id: 'gw9', name: '은테 반무테 안경', price: 440, d: { sh: 'oval', fc: '#7f848b', ft: 0.045, rimless: 1 } },
  { id: 'gw10', name: '까만 반테 선글라스', price: 500, d: { sh: 'rect', fc: '#c7a35a', ft: 0.04, top: '#111111', lc: '#1d1d1d', lo: 0.92, studs: '#c7a35a' } },
  { id: 'gw11', name: '둥근 반테 선글라스', price: 510, d: { sh: 'pantos', fc: '#c7a35a', ft: 0.04, top: '#1a1a1a', lc: '#2a2a2a', lo: 0.9, studs: '#d9c08a' } },
  { id: 'gw12', name: '장밋빛 동그란 안경', price: 450, d: { sh: 'round', fc: '#c98b88', ft: 0.05 } },
  { id: 'gw13', name: '은테 파란 거울 보잉', price: 560, d: { sh: 'aviator', fc: '#c5c9ce', ft: 0.05, grad: ['#9cecff', '#1166cc'], lo: 0.95, mir: 1, dbl: 1 } },
  { id: 'gw14', name: '은빛 반테 안경', price: 470, d: { sh: 'rect', fc: '#b0b0b0', ft: 0.04, top: '#121212' } },
  { id: 'gw15', name: '노란 렌즈 안경', price: 520, d: { sh: 'pantos', fc: '#c9a24a', ft: 0.05, lc: '#e8b800', lo: 0.72, dbl: 1 } },
  { id: 'gw16', name: '연보라 네모 안경', price: 460, d: { sh: 'rect', fc: '#b7a0e0', fo: 0.9, ft: 0.14 } },
  { id: 'gw17', name: '연보라 팔각 안경', price: 480, d: { sh: 'oct', fc: '#b59ce6', fo: 0.9, ft: 0.15 } },
  { id: 'gw18', name: '회색 고글 선글라스', price: 560, d: { sh: 'shield', fc: '#3a3a3a', ft: 0.08, grad: ['#1e2024', '#5a5e66'], lo: 0.88 } },
];
const HATS = [
  { id: 'none', name: '모자 없음', price: 0 },
  { id: 'hm1', name: '남색 야구모자', price: 450, d: { b: 'cap', c: '#1f2d5c' } },
  { id: 'hm2', name: '갈색 중절모', price: 520, d: { b: 'fedora', c: '#6b4630', band: '#3a2a1e' } },
  { id: 'hm3', name: '하얀 썬캡', price: 430, d: { b: 'visor', c: '#f4f4f2' } },
  { id: 'hm4', name: '베이지 벙거지', price: 460, d: { b: 'bucket', c: '#d9c9a3' } },
  { id: 'hm5', name: '회색 꽈배기 털모자', price: 470, d: { b: 'beanie', c: '#9ea2a7', p: 'cable' } },
  { id: 'hm6', name: '가죽 카우보이 모자', price: 560, d: { b: 'cowboy', c: '#6e4a2e', band: '#4e3320' } },
  { id: 'hm7', name: '체크 헌팅캡', price: 490, d: { b: 'flatcap', p: 'hound', c: '#6b6b6b' } },
  { id: 'hm8', name: '파나마 밀짚모자', price: 510, d: { b: 'fedora', p: 'straw', c: '#efe2bf', band: '#151515' } },
  { id: 'hm9', name: '검은 망사 야구모자', price: 450, d: { b: 'cap', c: '#161616', mesh: 1 } },
  { id: 'hm10', name: '검은 베레모', price: 470, d: { b: 'beret', c: '#141414' } },
  { id: 'hm11', name: '검은 중산모', price: 520, d: { b: 'bowler', c: '#141414', band: '#050505' } },
  { id: 'hm12', name: '하얀 요리사 모자', price: 480, d: { b: 'chef', c: '#fbfbf8' } },
  { id: 'hm13', name: '체크 털 귀덮개 모자', price: 550, d: { b: 'trapper', p: 'plaidM', fur: '#a89078' } },
  { id: 'hm14', name: '검은 실크 높은 모자', price: 580, d: { b: 'tophat', c: '#111111', band: '#000000' } },
  { id: 'hm15', name: '파스텔 터번', price: 540, d: { b: 'turban', p: 'marble1', gem: '#2a9d8f' } },
  { id: 'hw1', name: '민트 꽃무늬 야구모자', price: 460, d: { b: 'cap', p: 'floral', c: '#a9dcca', vc: '#bfe6d6' } },
  { id: 'hw2', name: '연보라 중절모', price: 520, d: { b: 'fedora', c: '#dcd0ec', band: '#f3ead8' } },
  { id: 'hw3', name: '꽃무늬 띠 밀짚 썬캡', price: 470, d: { b: 'visor', p: 'straw', c: '#efe2bf', bandp: 'floralPeach' } },
  { id: 'hw4', name: '하늘 잎무늬 벙거지', price: 470, d: { b: 'bucket', p: 'leaf', c: '#a9c8ea' } },
  { id: 'hw5', name: '노란 털모자', price: 460, d: { b: 'beanie', c: '#f4e9ae', p: 'knit' } },
  { id: 'hw6', name: '연보라 클로슈', price: 530, d: { b: 'cloche', c: '#dcd2e4' } },
  { id: 'hw7', name: '체크 베일 필박스', price: 550, d: { b: 'pillbox', p: 'plaidW' } },
  { id: 'hw8', name: '꽃 장식 밀짚 보터', price: 540, d: { b: 'boater', p: 'straw', c: '#f1e6c8', band: '#ef8a73' } },
  { id: 'hw9', name: '파스텔 물결 야구모자', price: 470, d: { b: 'cap', p: 'marble2', c: '#f6c7d6', vc: '#9cc9f0', vp: 'marble2' } },
  { id: 'hw10', name: '연보라 베레모', price: 480, d: { b: 'beret', c: '#d7c4ea' } },
  { id: 'hw11', name: '민트 물결 터번', price: 540, d: { b: 'turban', p: 'marble3', gem: '#e3a24f', pearls: 1 } },
  { id: 'hw12', name: '챙 넓은 밀짚 모자', price: 520, d: { b: 'sunhat', p: 'straw', c: '#efe2c6', band: '#f5efe2' } },
  { id: 'hw13', name: '베이지 체크 털 귀덮개 모자', price: 550, d: { b: 'trapper', p: 'plaidB', fur: '#e6d6c3' } },
  { id: 'hw14', name: '깃털 장식 모자', price: 580, d: { b: 'fascinator', c: '#e9c9c0' } },
  { id: 'hw15', name: '하늘 레이스 보닛', price: 560, d: { b: 'bonnet', c: '#b8d4f0' } },
];
const TIES = [
  { id: 'none', name: '나비넥타이 없음', price: 0 },
  { id: 'tb1', name: '빨간 벨벳 나비넥타이', price: 450, d: { c: '#b3141b' } },
  { id: 'tb2', name: '노란 물방울 나비넥타이', price: 460, d: { c: '#f2b51e', p: 'dots', p2: '#fff4dc' } },
  { id: 'tb3', name: '초록 체크 나비넥타이', price: 470, d: { c: '#5fae86', p: 'gingham', p2: '#f4f0e0' } },
  { id: 'tb4', name: '하늘 별 나비넥타이', price: 480, d: { c: '#5b9be0', p: 'stars', p2: '#ffffff' } },
  { id: 'tb5', name: '보라 하트 나비넥타이', price: 480, d: { c: '#b79be0', p: 'hearts', p2: '#ffffff' } },
  { id: 'tb6', name: '갈색 체크 나비넥타이', price: 490, d: { c: '#4a2e1c', p: 'plaidT', p2: '#e9d6b4' } },
  { id: 'tb7', name: '남색 줄무늬 나비넥타이', price: 470, d: { c: '#1d2a5b', p: 'stripes', p2: '#f4ecd8' } },
  { id: 'tb8', name: '데이지 나비넥타이', price: 530, d: { c: '#f08872', deco: 'daisy' } },
  { id: 'tb9', name: '딸기 나비넥타이', price: 530, d: { c: '#d65d6b', deco: 'berry' } },
  { id: 'tb10', name: '초록 벨벳 금 매듭 나비넥타이', price: 560, d: { c: '#1b4d2b', knot: '#d4a73a' } },
  { id: 'tb11', name: '검정 진주 나비넥타이', price: 580, d: { c: '#1a1a1a', deco: 'pearl' } },
  { id: 'tb12', name: '주황 물방울 나비넥타이', price: 460, d: { c: '#ee8326', p: 'dots', p2: '#fff1dc' } },
  { id: 'tb13', name: '은하수 나비넥타이', price: 570, d: { c: '#5a3fb0', p: 'galaxy' } },
  { id: 'tb14', name: '빨강 하양 사선 나비넥타이', price: 480, d: { c: '#d4232c', p: 'diag', p2: '#f8f2e6' } },
  { id: 'tb15', name: '무지개 나비넥타이', price: 540, d: { c: '#f5a3c0', p: 'rainbow', knot: '#f3a0bd' } },
];
const ITEM_ICON = {}; // 상점·가방 그림: jeong이 준 그림을 잘라 만든 묶음 그림(items/*.jpg)에서 몇 번째 칸인지
GLASSES.forEach((it, i) => { if (i) ITEM_ICON[it.id] = ['items/glasses.jpg', i - 1, 33]; });
HATS.forEach((it, i) => { if (i) ITEM_ICON[it.id] = ['items/hats.jpg', i - 1, 30]; });
TIES.forEach((it, i) => { if (i) ITEM_ICON[it.id] = ['items/ties.jpg', i - 1, 15]; });
const cleanGl = g => GLASSES.some(x => x.id === g) ? g : 'none';
const cleanTi = t => TIES.some(x => x.id === t) ? t : 'none';
// 캐릭터: A = 기술1(스페이스), B = 기술2(J)
const SPECIES = {
  alpaca: { n: '알파카', i: '🦙', A: '뒷발차기', B: '침뱉기', Al: '뒷발<br>차기', Bl: '침<br>뱉기', Bs: '퉤!', d: '뒷발로 뒤에 있는 캐릭터를 2칸 밀고(뒤가 막히면 1칸), 침으로 앞 캐릭터를 2초 묶어요(기술·점프 금지).' },
  cat: { n: '고양이', i: '🐱', A: '냥냥펀치', B: '하악질', Al: '냥냥<br>펀치', Bl: '하악질', Bs: '하악!', d: '앞에 있는 캐릭터를 펀치로 1칸 밀고, 꼬리를 세우고 등을 굽혀 하악질하면 둘레 1칸의 캐릭터를 모두 2초 묶어요.' },
  bichon: { n: '비숑', i: '🐶', A: '오줌싸기', B: '짖기', Al: '오줌<br>싸기', Bl: '짖기', Bs: '멍멍!', d: '뒤 칸에 오줌을 남기면 밟은 캐릭터가 1칸 미끄러져요. 짖는 소리가 앞으로 퍼져 앞 3칸 안의 캐릭터를 모두 2초 묶어요.' },
  bird: { n: '뱁새', i: '🐦', A: '날개치기', B: '부리쪼기', Al: '날개<br>치기', Bl: '부리<br>쪼기', Bs: '콕!', d: '점프 중에 한 번 더 점프할 수 있어요(2단 점프). 양 날개 옆 캐릭터를 1칸씩 밀고, 몸을 숙여 바로 앞 캐릭터를 부리로 두 번 쪼아 2초 묶어요.' },
  lizard: { n: '도마뱀', i: '🦎', A: '올라타기', B: '낼름', Al: '올라<br>타기', Bl: '낼름', Bs: '낼름!', d: '앞 캐릭터 위에 3초 올라타 같이 움직여요(5초 대기). 혀로 앞 캐릭터를 아래서 위로 핥으면 2초 동안 묶이고 절반 속도로 느려져요.' },
  mole: { n: '두더지', i: '🐹', A: '땅속으로', B: '나오기', Al: '땅속<br>으로', Bl: '나오기', Bs: '', d: '3초 동안 땅속에서 다른 캐릭터를 뚫고 다니고, 나오기로 일찍 나와요. 위에 누가 있으면 튀어 올라 옆으로 날아가요. 침에 맞으면 2초 동안 땅속 시간이 절반이에요.' },
  penguin: { n: '펭귄', i: '🐧', b: 'bird', A: '박치기', B: '눈사람', Al: '박치기', Bl: '눈사람', Bs: '눈사람!', d: '머리로 바로 앞 캐릭터를 받아 1칸 밀고, 앞 칸에 눈사람을 세워 그 문제가 끝날 때까지 길을 막아요.' },
  fox: { n: '여우', i: '🦊', b: 'cat', A: '꼬리치기', B: '유혹하기', Al: '꼬리<br>치기', Bl: '유혹<br>하기', Bs: '살랑~', d: '한 바퀴 돌며 꼬리로 바로 앞 캐릭터를 1칸 밀고, 꼬리를 살랑 흔들어 정면 캐릭터를 2초 동안 마비시킨 채 끌고 다녀요.' },
  wolf: { n: '늑대', i: '🐺', b: 'bichon', A: '물어뜯기', B: '공포', Al: '물어<br>뜯기', Bl: '공포', Bs: '아우~', d: '바로 앞 캐릭터를 물어 1칸 밀고, 하늘을 보고 울부짖어 앞 3칸 안의 캐릭터를 2초 동안 공포에 얼려요.' },
  rabbit: { n: '토끼', i: '🐰', b: 'alpaca', A: '앞발차기', B: '박치기', Al: '앞발<br>차기', Bl: '박치기', Bs: '콩!', d: '앞발로 바로 앞 캐릭터를 1칸 밀고, 박치기로 바로 앞 캐릭터를 2초 침묵시켜요(기술·점프 금지). 거북이에게 점프하면 올라타요.' },
  kangaroo: { n: '캥거루', i: '🦘', b: 'cat', A: '꼬리 발차기', B: '더블펀치', Al: '꼬리<br>발차기', Bl: '더블<br>펀치', Bs: '퍽퍽!', d: '꼬리로 몸을 받치고 두 발로 앞 캐릭터를 차서 최대 2칸 밀고, 더블펀치로 바로 앞 캐릭터를 별이 보이게 2초 마비시켜요.' },
  camel: { n: '낙타', i: '🐫', b: 'alpaca', A: '뒷발차기', B: '침뱉기', Al: '뒷발<br>차기', Bl: '침<br>뱉기', Bs: '퉤!', d: '뒷발로 뒤에 있는 캐릭터를 2칸 밀고(뒤가 막히면 1칸), 침으로 앞 캐릭터를 2초 침묵시켜요(기술·점프 금지). 점프해 온 캐릭터를 태우면 절반 속도로 느려져요.' },
  snake: { n: '뱀', i: '🐍', b: 'lizard', A: '올라타기', B: '맹독감염', Al: '올라<br>타기', Bl: '맹독<br>감염', Bs: '쉭!', d: '앞 캐릭터 위에 3초 올라타 같이 움직여요(5초 대기). 바로 앞 캐릭터를 물면 보라색으로 변하고 5초 동안 절반 속도로 느려져요.' },
  turtle: { n: '거북이', i: '🐢', b: 'cat', A: '박치기', B: '등껍질 숨기', Al: '박치기', Bl: '등껍질<br>숨기', Bs: '쏙!', d: '머리로 바로 앞 캐릭터를 1칸 밀고, 등껍질에 숨으면 3초 동안 어떤 기술도 맞지 않아요(그동안 못 움직여요). 토끼가 올라타면 2배로 빨라져요.' },
  squirrel: { n: '다람쥐', i: '🐿️', b: 'cat', A: '점프 박치기', B: '귀여운 춤', Al: '점프<br>박치기', Bl: '귀여운<br>춤', Bs: '룰루~', d: '뛰어올라 바로 앞 캐릭터를 박치기로 1칸 밀고 2초 침묵시키고, 귀여운 춤으로 둘레 1칸의 캐릭터를 2초 동안 마비·침묵시켜요.' },
};
const SP_KEYS = Object.keys(SPECIES);
const SP_PRICE = new Proxy({}, { get: () => SP_COST }); // 캐릭터(펫) 값: 모두 1,000코인. 처음 고른 펫 말고는 코인을 내고 열어요
const ownSp = k => P.ownSp.includes(k);
let peekSp = null; // 로비에서 아직 없는 캐릭터를 눌러 크게보기로만 볼 때
const viewSp = () => cleanSp(peekSp || P.sp);
const SP_ICON = {"penguin":"data:image/jpeg;base64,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","fox":"data:image/jpeg;base64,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","wolf":"data:image/jpeg;base64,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","rabbit":"data:image/jpeg;base64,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","kangaroo":"data:image/jpeg;base64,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","camel":"data:image/jpeg;base64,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","snake":"data:image/jpeg;base64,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","turtle":"data:image/jpeg;base64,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","squirrel":"data:image/jpeg;base64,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","cat":"data:image/jpeg;base64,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","bichon":"data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCABgAGADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD6oooooAKKDwOaz7m/2yNHH9N1F7DSuXndUGWYAe9QNeRgcZNZZkYN8/zemadG2VbuDU8xXIaS3kZIHIqZJUf7rCskYwKFPUEUcwcps0VnQ3bIyo/K1oAggEHIpp3JasLRRRTEFFFQXk4giJzhz90UAU9WuymYUxkjmsw7jsYcmmXIZyXUFnByfSq/nOSMD8KylI2jGxoCUMNrce9OQ7RyMj1rOeZOOee/tUqS/e2HtmpuVYvNkDikkbO3aee9VhMCvJ496QyruIBGP5U7hYuZP5d6tWM5WYRs2VPA+tZwZjwpyKlh4Y7vvdjVJktG9RVezl8yPaTll61YrQxCsLVpy94IwDleAPWt2ub1jfBqDOx4cZWplsVDcliBwyP1PP1rHkIjeVVJL7unpV77QjAcgMByTUVvGshaSXOWOSOvFZPU2Wh438YviFdeEprW3sEiMkxDvLNllVc4+6OSep/Cu1+F2sXXijwxDqbwOhd3TcFZFkCnAdd3OCMEA+tdNqfhzQtVmin1XS7S8kizsM8YYL+HeqPjKe9vPDOo2Hha+jsdWWMCKTgBPb2yARntRyrqO/Y0tUSe20+adYZZPKjZ9iDLNgZwB614T4F+Ll9rPiuDTb2CDypyVKRo6PbvlsI2773AGSMdfY16H8Gb3X4PDtxe+MNVFwJ5R9njd9xjH3Tls85Pb/Gu2bw3oFzqo1YaXZjUuf8ASVjAc5GOT347mjlT2Fe25FFISqKrfeYA1tMhMag/eA6iqF3bRxIroANh3DHfFSQXmY9xzg9j2oWjsweuxf0+XZcBCeTwc1r1h6cfOvlZRlVGSfStytY7GM9wqnqdil7BtPEi5KH3q5RVNXJTscBqVhdW4IkR8bgSe1Sx3RCDJ4JH5V3DosilXUMp7EVynidYorgfZ41D4+bHSsZQ5dUbRnfRkRuRJj16GqU9hYXf/H3bRykHqw/Ss4XzxHmJuTwQakXUEIJZJBjrhaz5jSxfh0rSoX82GyhSUdGVcY9wPWrsU3kjqMCsb+0UKEqsjcZAxR9rldhthJHuaObsFn1Nia7BRiehPQ1U0+2u58LHG5VjwTnAGa0/DsUU0zG5jVnI+XPT8q6hFVFCoAqjoBWihzaszlPl0KunWgs7cJnLHljVuiitloY7hRRRQAVxms7m1OZX5Y5xXZ1w+sFjrQGSzFyCR6VE9jSnuVkhXnKhjT44IxJsYZA/KrcVuCCCx6cAdqz9ZU2Nu1xHnYnLDHUd6xempstS19njiHRee3tU8cMbA4THfHtWNot22pfvRkQseM9xXSQwDaOuR2ojrsD0F00FNRiCHB7+9dNXL2g8vVAQSuSOtdRW0DCe4UUUVZAUUUEZoAazqo5IFcFczo2vKj48wluM9OOtdxLbRy/eBP41l3HhrT5pvO2FZh0kXhh+NRJNlxaRVhA2jDDPt61R1qGOe0aOV9iOdrP/AHQeCa0v+EaCkeXqN2oByQdpz+lR3nhOG9hMV3e3MsROSuQoP1wKhxb6FqaMHQrW3svNgtpTLDG5VJMg7hnrXSJjbyT781StPBNpZqVs7u7gUnJVXBH6g1di8OlN27Ubpt3sgx9OKIwa6Dc0yrJMiX6jcN5AwM10yOrAfMCayofD1kknmOGll/vucsfxrSito4hhBWkU1uZyaZNRRRVEH//Z","bird":"data:image/jpeg;base64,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","lizard":"data:image/jpeg;base64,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","mole":"data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCABgAGADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD6oooooAKKjnmjt4XlmdY40GWZjgAV5Z4w+J6ws9tpP7tOhuH6n6DtQNK56bfX9pYxl7u4jiUDPzNz+Vcxd/EXQYH2rLNKf9hMfzrwLVfEs97NIJp3kkcEks/X0GTWDJfuyruRhIG4Y84PcA+lK5fKj6at/iN4fldg08kajgMycN9MV0Oma1p2pxhrK7il5xtDYOfpXyBHqJPJI3r1OcFq1LDW5rdlZGZdvRwTke9Fw5UfXlFeI+DvidcWnlxasWubduA2csv+P417JpmoW2p2aXVlKssL9GH8j70yGrFqiiigQU13WNGd2CqoySegFOrzn4xeJRpelLp8L7ZbkZkPonp+NA0rnF/E3x42pSta2RcWSNtVVPMp9T/SvLLq8dpC0hBkz3b5QPT3qO/uzI8jHK/w8/5/Ss3L54XdISFRB6k4H5mpNCS6mfDtnzSBnI/lVI3bYAwFI649apTah5E9n5l7p1yLkkNDbSMZbY7toDgjGSecDsa7Dwx4C1XxKWe0WOGAHBnnO1B7DufwpN2Gk27I5lLkFUBI47nvVq1nO/G47Pbmuz1r4Sa1plm09tLa3yoMskBIcD1AI5/CvPbib7JqNpZtdWtk87bTc3hKxQjONzYBJ59KE77BKLjub0VyFcsxYsPQ4/GvQPhz40uPD9+iu5ktHOJIs8keo968rtZXkQ+aYZOW8qWFt0cgDFSR36j9RWjZzkfeJz0z6expiPtKyuor20iubZw8MqhlYehqevIPgf4laYSaPcMMEGSDPr/EP616/VGbVhGIVSTwAMmvlX4la4+q+IbubfvVpCqqOyjgfpX0h411AaZ4W1K5JAKxFVz6ngfzr5C1GWWa6ZY4mds84GTj3pMqKIkQzXSRqMvnAyc813ejeComiimlmZZwQ6kfwkHNcFaTtb3okeJlweBt/rXqOk6/BNDGUkDNgZ9qxqc3Q68P7O/vmfovwi0C01c6jfSPcqH8xLbaFRTnPJ6n6V12p6kibLWB/s8ULowWLjABztx6HFMGpB1G1uPTNZupWFvfSife8FwFx5keMkehHQioknJWZrTqKnPmijQXXHN8ty1wyqqFNhOF653fXtVDxv4A0LxjFHdTo1pfheJ4gCDn+8p4P6VXs9HhEiS3t1JdAHcsRQKv4gdSK3TqGOO3oOlKEXEdeqq1rrY5C3+HtnZadDbRzFhApCHAHJOST9f6Vxesac2kX/lSkNzw3IzXqV7q8UcbHeMjrzXmvifUxql5vhQuV4wBnFXT5r6mdd03Fcq1NLwZrEmmazZ3UWS0ciuee3cV9aW8qzwRyocrIoYfQiviqykaO4CyxsgbnLAjIr6z+G9+NR8F6ZMN2Vj8ttxycrxW6OKRlfGhZH8EyRRZ3STxp19Sa8Fult7K3MEOCF4L45c9819H/Ee3E/hC9bnMO2Ufga+TtXu3e42/Mq5OPekxx2HTXhDMUI25NMQuIzNZPsn+8VHAb2+p9apWiSXVyttbxs7O2FQdya7zw14EeXUptO16Z7G6aHzbVVYfOf7w9QDjI96iU0tzWMG9TB0vxlGyIJS0b9CD1FbsPiaCWMHzVCk569a8snjzfXKMRuWVlLAcEg4J/PNPEKqiZY9cYzQ4oSm0eo/8JLCIgxnXnoD1rK1HxfAmfLkzn9PeuFEIKjczZHYmopkAjPcEUcoObOtjvpL6P7Xckojfci9R6n/Colvw0mOAFPQdBXTP4QE/hLRJ7S5abV9RAaO3UgAoeQB9ByTXIa3p95ol41lfRGGZcZHXIoUlsNwdrnR2Jt7xBHcLmNuOOoPY1738FhLF4Xnt5iSYbll6cdB0PevmXTbpoplwCwwBgHpzX1J8IoiPCSTtnM8hbPrgBc/pVoylsdheW8d3aTW8w3RyoUYexr5in8JWK+OLzSNUlMJAb7OpbBZgcjnvkcivqOvK/jh4LOt6b/atjGWvLZcOq9WQc5+oomroVOXKzze8vtGsPAA1DTjbDVdJuFU5wWMgfaQcckMM/n7Vy3xO8c23iyLQpNINxa3ltvaVuVaPOMKGHXoeRXF6jaGGTDLg5qCFBEDxWUaaWptKo5EsC4bLZ3ZyKm4OGHUH5QO/vUKsCWLdODUiuAVAwCTmtDMmIw7Z53AHPpUUgBQ8g/0NCSkIMHPGKa8gBJYjrg8UAdD8NPEtv4X8VC/1eSeS2itJIYurmInBAUdgcEccc16D4e8S6Nr2m+IvEmvR24KuYIIXILKgUFV56sxJ5H9K8WkUPjIzS2NpvkAAHpUSgmXGbjsepv4Ss/7W0Gy02fdqF6BJMgOQobG3BHTv+Ar6f0bT4dK0u1sbcfuoIwgJ7+p/GvKfgR4LbT7Ya5qEe2aRNturDkL3b29q9iq4RsjOpLmYhOBzVee7ijB3nj3qwRnrUEtpFKPnXNWZniHxM8DaNqd415pV0trK5zLCF+X6r6V5xqfw2uIti2t4ryNljuxgetfUt14c066UrPbRyKeoYZrPl8C6HI4drNNw6EMwx+tYzhNu8WdlGtRjG043Z8X69bS6NcmG9KADgMD1rN+2wjkSLg9819pXHwv8LXDFptJtZGP8TpuP5mq7fCTwg3XRrT/virUXbUxnOLfu7Hxr9riyD5i4+tWtMik1W7WCz2ux4PPSvr4fCHwgOmjWg/4BViD4WeFYHDxaRaqw7qmD+YoadtBRnFP3tj550z4cXM7Yu7wRkjcu0cV3/wAPfh9o9jqf2rWbpbgRkGOArgFv9r1wa9Yj8C6HG+8Wa7sYzubp+daFr4a021ULBbRxgf3RURhNO7Z0Va1GUbQjZl+3vLd0UREBQMADoKtAgjIqvDZwxD5FAqwAAMCtjiP/2Q==","alpaca":"data:image/jpeg;base64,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"}; // 캐릭터 선택 칸 그림(레퍼런스 정면, 알파카는 게임 모델 정면)
const bsp = k => (SPECIES[k] && SPECIES[k].b) || k || 'alpaca'; // 기술·AI 습관·동작이 같은 원래 캐릭터
const cleanSp = k => SPECIES[k] ? k : 'alpaca';
// 대기실 캐릭터 설명: 숫자는 위 상수와 기술 코드에서 가져와요
const SP_INFO = {
  alpaca: { f: '가장 흔한 캐릭터예요. 뒤는 뒷발로, 앞은 침으로 견제해요.', a: `뒤 칸의 캐릭터를 2칸 밀고(뒤가 막히면 1칸) 1초 굳혀요. 덩치가 커지면 뒤쪽 3칸을 한 번에 차요. ${KICK_CD}초마다 쓸 수 있어요.`, b: `앞 ${SPIT_RANGE}칸 안에서 처음 만나는 캐릭터를 ${SPIT_BAN}초 마비시켜요. ${CC_CD}초마다 쓸 수 있어요.` },
  cat: { f: '바로 앞을 밀어내고, 붐비는 곳에서 둘레를 한꺼번에 묶는 데 강해요.', a: `바로 앞 캐릭터를 1칸 밀고 1초 굳혀요. ${KICK_CD}초마다 쓸 수 있어요.`, b: `꼬리를 세우고 등을 굽혀 몸 둘레 1칸(대각선까지 8방향)의 캐릭터를 모두 ${SPIT_BAN}초 마비시켜요. ${CC_CD}초마다 쓸 수 있어요.` },
  bichon: { f: '지나간 길에 오줌을 남겨 뒤따라오는 캐릭터를 미끄러뜨리고, 짖어서 앞줄을 통째로 묶어요.', a: '뒤 칸에 오줌을 남겨요(한 번에 3개까지, 판이 끝나면 사라져요). 밟은 캐릭터는 가던 방향으로 1칸 미끄러져요. 3초마다 쓸 수 있어요.', b: `짖는 소리가 정면으로 퍼져 앞 ${SPIT_RANGE}칸 안의 캐릭터를 모두 ${SPIT_BAN}초 마비시켜요. ${CC_CD}초마다 쓸 수 있어요.` },
  bird: { f: '옆에 붙은 캐릭터를 양쪽으로 밀어내요. 부리는 바로 앞 1칸에만 닿아요.', a: `양 날개 옆의 캐릭터를 1칸씩 밀고 1초 굳혀요. ${KICK_CD}초마다 쓸 수 있어요.`, b: `몸을 숙여 바로 앞 1칸의 캐릭터를 부리로 두 번 쪼아 ${SPIT_BAN}초 마비시켜요. ${CC_CD}초마다 쓸 수 있어요.` },
  lizard: { f: '다른 캐릭터 등에 올라타 같이 움직이고, 긴 혀로 멀리 있는 캐릭터를 묶고 느리게 해요.', a: '바로 앞 캐릭터 위에 3초 동안 올라타 같이 움직여요. 내려오고 5초가 지나면 다시 쓸 수 있어요.', b: `혀로 앞 ${SPIT_RANGE}칸 안에서 처음 만나는 캐릭터를 아래서 위로 핥아 ${SPIT_BAN}초 마비시키고, 그동안 움직이는 속도를 절반으로 늦춰요. ${CC_CD}초마다 쓸 수 있어요.` },
  mole: { f: '땅속으로 숨어 다른 캐릭터 밑을 뚫고 지나가요. 땅속에 있는 동안은 다른 캐릭터의 기술에 맞지 않아요.', a: '3초 동안 땅속으로 들어가 다른 캐릭터 밑을 뚫고 다녀요. 나온 뒤 3초가 지나면 다시 들어갈 수 있어요. 마비 중에는 땅속에 1.5초만 있어요.', b: '땅속에서 일찍 나와요. 나올 자리에 누가 있으면 튀어 올라 빈 칸까지 날아가고, 그곳이 벽 밖이면 탈락해요.' },
};
{ const T = (k, f, r) => { const s = SP_INFO[SPECIES[k].b]; SP_INFO[k] = { f, a: r(s.a), b: r(s.b) }; };
  SP_INFO.penguin = { f: '앞을 머리로 받아 밀고, 눈사람으로 길을 막아요.', a: `머리로 바로 앞 캐릭터를 받아 1칸 밀고 1초 굳혀요. ${KICK_CD}초마다 쓸 수 있어요.`, b: `바로 앞 칸에 눈사람을 세워요. 눈사람은 그 문제가 끝날 때까지 남아 아무도 그 칸에 못 들어가요. 밀기 기술을 한 번 맞으면 부서지고, 부순 캐릭터는 ${SNOW_ICE}초 동안 몸이 얼어요. 앞 칸이 막혀 있으면 못 세워요. ${SPIT_CD}초마다 쓸 수 있어요.` };
  SP_INFO.fox = { f: '꼬리로 앞을 밀어내고, 유혹해서 상대를 끌고 다녀요.', a: `한 바퀴 돌며 꼬리로 바로 앞 캐릭터를 1칸 밀고 1초 굳혀요. ${KICK_CD}초마다 쓸 수 있어요.`, b: `꼬리를 살랑 흔들어 앞 ${SPIT_RANGE}칸 안에서 처음 만나는 캐릭터를 ${LURE_T}초 동안 마비시키고, 목줄처럼 여우가 움직이는 쪽으로 끌고 다녀요. ${CC_CD}초마다 쓸 수 있어요.` };
  SP_INFO.wolf = { f: '앞을 물어 밀어내고, 울부짖어 앞줄을 공포에 얼려요.', a: `바로 앞 캐릭터를 물어 1칸 밀고 1초 굳혀요. ${KICK_CD}초마다 쓸 수 있어요.`, b: `하늘을 보고 울부짖어 앞 ${SPIT_RANGE}칸 안의 캐릭터를 모두 ${FEAR_T}초 동안 얼려요. 얼어 있는 동안은 못 움직이고 기술과 점프도 못 해요. ${CC_CD}초마다 쓸 수 있어요.` };
  T('rabbit', '뒤는 뒷발로, 앞은 콧김으로 견제해요.', s => s);
  T('kangaroo', '바로 앞을 펀치로 밀어내고, 붐비는 곳에서 발을 굴러 둘레를 한꺼번에 묶어요.', s => s.replace('꼬리를 세우고 등을 굽혀', '발을 굴러'));
  T('camel', '뒤는 뒷발로, 앞은 침으로 견제해요.', s => s);
  T('snake', '다른 캐릭터 등에 올라타 같이 움직이고, 혀로 멀리 있는 캐릭터를 묶고 느리게 해요.', s => s);
  SP_INFO.kangaroo = { f: '꼬리 발차기로 앞을 멀리 밀어내고, 더블펀치로 앞 캐릭터를 어지럽게 해요.', a: `꼬리로 몸을 받치고 두 발로 바로 앞 캐릭터를 차서 2칸(막히면 1칸) 밀고 1초 굳혀요. ${KICK_CD}초마다 쓸 수 있어요.`, b: `바로 앞 1칸의 캐릭터를 두 번 때려 머리 위에 별이 돌며 ${PUNCH_STUN}초 마비돼요. ${CC_CD}초마다 쓸 수 있어요.` };
  SP_INFO.snake = { f: '다른 캐릭터 등에 올라타 같이 움직이고, 독으로 앞 캐릭터를 느리게 해요.', a: '바로 앞 캐릭터 위에 3초 동안 올라타 같이 움직여요. 내려오고 5초가 지나면 다시 쓸 수 있어요.', b: `바로 앞 1칸의 캐릭터를 물어요. 물린 캐릭터는 보라색으로 변하고 ${POISON_T}초 동안 절반 속도로 느려져요. ${SPIT_CD}초마다 쓸 수 있어요.` };
  SP_INFO.rabbit = { f: '앞발로 밀고 박치기로 묶어요. 거북이에게 점프하면 올라타서 2배로 빨라져요.', a: `앞발로 바로 앞 캐릭터를 1칸 밀고 1초 굳혀요. ${KICK_CD}초마다 쓸 수 있어요.`, b: `바로 앞 1칸의 캐릭터를 박치기해 ${SPIT_BAN}초 동안 기술과 점프를 못 쓰게 해요. ${CC_CD}초마다 쓸 수 있어요.` };
  SP_INFO.camel = { f: '뒤는 뒷발로, 앞은 침으로 견제해요. 점프해 온 캐릭터를 등에 태워요.', a: SP_INFO.camel.a, b: SP_INFO.camel.b + ' 등에 누가 타면 절반 속도로 느려지고, 기술·점프를 쓰거나 밀기·침묵을 맞으면 태운 캐릭터가 떨어져요.' };
  SP_INFO.turtle = { f: '머리로 앞을 밀고, 위험하면 등껍질에 숨어요. 토끼를 태우면 빨라져요.', a: `머리로 바로 앞 캐릭터를 1칸 밀고 1초 굳혀요. ${KICK_CD}초마다 쓸 수 있어요.`, b: `${SHELL_T}초 동안 등껍질에 숨어 어떤 기술에도 맞지 않아요. 그동안 제자리에서 못 움직여요(오답 탈락은 그대로예요). 나오고 ${SHELL_CD}초 뒤 다시 쓸 수 있어요.` };
  SP_INFO.squirrel = { f: '뛰어올라 박치기하고, 귀여운 춤으로 둘레를 한꺼번에 묶어요.', a: `뛰어올라 바로 앞 캐릭터를 박치기로 1칸 밀고 ${SQ_BAN}초 침묵시켜요. ${CC_CD}초마다 쓸 수 있어요.`, b: `몸 둘레 1칸(대각선까지)의 캐릭터를 ${DANCE_T}초 동안 마비·침묵시켜요. ${CC_CD}초마다 쓸 수 있어요.` };
}
// ---------- 경험치와 클로버 레벨 ----------
// 색마다 한잎→두잎→세잎→네잎. 색이 한 단계 오를 때마다 그 색을 채우는 경험치는 전 색의 약 2.19배, 같은 색 안에서도 잎이 늘수록 더 많이 필요해요.
// 금색 네잎(최고) = 하루 20시간씩 8개월(시간당 약 7.9판 × 판당 평균 약 467 경험치, 4등 이하 451·1~3등 1,353·902·677)에 맞춘 약 1,794만 경험치. 첫 레벨 업은 꼴찌 20판(9,010)
const CL_TIERS = [
  { n: '노란색', f: '#ffd43b', s: '#c99700' },
  { n: '초록색', f: '#51cf66', s: '#2b8a3e' },
  { n: '파란색', f: '#4dabf7', s: '#1864ab' },
  { n: '빨간색', f: '#ff6b6b', s: '#c92a2a' },
  { n: '보라색', f: '#b197fc', s: '#6741d9' },
  { n: '반짝이는 동색', f: ['#ffd8a8', '#d9822b', '#8a4b16'], s: '#6e3a10', sp: '#ffe8cc' },
  { n: '반짝이는 은색', f: ['#ffffff', '#ced4da', '#868e96'], s: '#5c636a', sp: '#ffffff' },
  { n: '반짝이는 금색', f: ['#fff9db', '#fcc419', '#e8590c'], s: '#a35200', sp: '#fff3bf' },
];
const CL_LEAF = ['한잎', '두잎', '세잎', '네잎'], CL_W = [1, 1.25, 1.5, 1.75], CL_BASE = 9010, CL_G = 2.185, LV_MAX = CL_TIERS.length * 4;
const LV_NEED = [0, 0]; // LV_NEED[L] = L레벨이 되는 데 필요한 누적 경험치(1레벨 = 노란색 한잎, 0부터)
for (let L = 1; L < LV_MAX; L++) { const k = Math.floor((L - 1) / 4), n = (L - 1) % 4; LV_NEED[L + 1] = LV_NEED[L] + Math.round(CL_BASE * CL_G ** k * CL_W[n] / 10) * 10; }
const XP_LAST = Math.ceil(LV_NEED[2] / 20), XP_TOP = [XP_LAST * 3, XP_LAST * 2, Math.round(XP_LAST * 1.5)]; // 4등부터 꼴찌는 모두 같아요: 1레벨에서 꼴찌 20판이면 첫 레벨 업. 1·2·3등은 3배·2배·1.5배
const lvOf = xp => { let L = 1; while (L < LV_MAX && xp >= LV_NEED[L + 1]) L++; return L; };
const cleanLv = v => Math.max(0, Math.min(LV_MAX, v | 0));
const lvTier = L => CL_TIERS[Math.floor((Math.max(1, L) - 1) / 4)];
const lvName = L => `${lvTier(L).n} ${CL_LEAF[(Math.max(1, L) - 1) % 4]}클로버`;
P.xp = Math.max(0, Math.floor(+P.xp || 0));
const myLv = () => lvOf(P.xp);
// 상점 코인: 레벨이 오를 때마다 COIN_PER_LV개. 물건값은 450~580이라 5레벨쯤 오르면 하나를 살 수 있어요
const COIN_PER_LV = 100, BETA_FREE = true; // 베타 동안은 모두 무료
// 상점 코인 버는 법(한곳에 모아 둬요): 한 판 끝(개인전 1·2·3등, 살아남음, 탈락 / 팀전 이긴 팀, 진 팀), 하트 상자, 거대 보물상자(금·은·동), 레벨 업
const RW_XP = 20, RW_COIN = 1, RW_SX = [[10, 30], [5, 20], [3, 10]], RW_SC = [[10, 2], [5, 1]]; // 12-27 jeong '맞힌 만큼 보상': 맞힌 문제마다 경험치 20·코인 1, 3연속부터 경험치 +10, 5연속 +20·코인 +1, 10연속 +30·코인 +2
const rwMax = k => { let t = 0; for (let s = 1; s <= ROUNDS; s++) t += rwOf(s)[k]; return t; };
const rwOf = s => [RW_XP + ((RW_SX.find(([n]) => s >= n) || [0, 0])[1]), RW_COIN + ((RW_SC.find(([n]) => s >= n) || [0, 0])[1])];
const RW_MAXX = rwMax(0), RW_MAXC = rwMax(1); // 한 판 최대(20문제 모두 연속): 경험치 850·코인 47
const COIN_END = { place: [50, 40, 30], alive: 20, out: 10 }, COIN_TEAM = { win: 40, lose: 10 }, COIN_HEART = 10, COIN_GIANT = { g: 5, s: 3, b: 1 }, SP_COST = 1000;
if (typeof P.coins !== 'number') P.coins = (myLv() - 1) * COIN_PER_LV; // 이미 오른 레벨만큼 처음에 넣어 줘요
P.gl = P.gl || 'none'; P.ti = P.ti || 'none';
{ const OLD = new Set(['ribbon', 'straw', 'beanie', 'party', 'crown', 'g_round', 'g_black', 'g_star', 'g_heart', 'g_rainbow', 't_red', 't_blue', 't_dot', 't_check', 't_gold']); // 12-24 jeong: 예전 아이템 15개는 빼고, 새로 만든 78개만
  if (Array.isArray(P.owned)) P.owned = P.owned.filter(x => !OLD.has(x)); for (const R of [P, P.rep]) if (R) { if (OLD.has(R.hat)) R.hat = 'none'; if (OLD.has(R.gl)) R.gl = 'none'; if (OLD.has(R.ti)) R.ti = 'none'; } } P.mute = !!P.mute;
const DESK = !!window.aoxDesktop || matchMedia('(min-width: 1000px) and (min-height: 560px) and (pointer: fine)').matches; // 넓은 화면(PC): 게임 중 카메라를 조금 올려요
function drawClover(g, cx, cy, r, L) { // 2D 캔버스에 클로버 그리기
  if (!L) return;
  const t = lvTier(L), n = (L - 1) % 4 + 1;
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  g.strokeStyle = t.s; g.lineWidth = Math.max(1.5, r * 0.15);
  g.beginPath(); g.moveTo(cx, cy); g.quadraticCurveTo(cx + r * 0.3, cy + r * 0.55, cx + r * 0.15, cy + r * 0.98); g.stroke(); // 줄기
  const angs = [[-90], [-150, -30], [-90, 30, 150], [-135, -45, 45, 135]][n - 1], lr = r * (n === 1 ? 0.78 : n === 2 ? 0.6 : n === 3 ? 0.54 : 0.5);
  for (const a of angs) {
    g.save(); g.translate(cx, cy); g.rotate(a * Math.PI / 180 + Math.PI / 2);
    let fill = t.f; // 동·은·금은 잎마다 금속처럼 밝은 곳에서 어두운 곳으로
    if (Array.isArray(t.f)) { const gr = g.createLinearGradient && g.createLinearGradient(-lr * 0.6, -lr * 1.1, lr * 0.6, 0); if (gr && gr.addColorStop) { gr.addColorStop(0, t.f[0]); gr.addColorStop(0.5, t.f[1]); gr.addColorStop(1, t.f[2]); fill = gr; } else fill = t.f[1]; }
    g.beginPath(); g.moveTo(0, 0); // 하트 모양 잎(뾰족한 끝이 가운데)
    g.bezierCurveTo(-lr * 0.95, -lr * 0.35, -lr * 0.8, -lr * 1.2, 0, -lr * 0.88);
    g.bezierCurveTo(lr * 0.8, -lr * 1.2, lr * 0.95, -lr * 0.35, 0, 0);
    g.closePath(); g.fillStyle = fill; g.fill(); g.lineWidth = Math.max(1, r * 0.09); g.strokeStyle = t.s; g.stroke();
    g.restore();
  }
  if (t.sp) { // 반짝이: 작은 별 두 개
    g.fillStyle = '#ffffff'; g.strokeStyle = t.s; g.lineWidth = Math.max(0.8, r * 0.05);
    for (const [dx, dy, s] of [[-0.62, -0.7, 0.42], [0.62, -0.05, 0.3]]) {
      const x = cx + dx * r, y = cy + dy * r, q = s * r;
      g.beginPath(); g.moveTo(x, y - q); g.quadraticCurveTo(x, y, x + q, y); g.quadraticCurveTo(x, y, x, y + q); g.quadraticCurveTo(x, y, x - q, y); g.quadraticCurveTo(x, y, x, y - q); g.fill(); g.stroke();
    }
  }
  g.restore();
}
const clvImgs = {};
function cloverImg(L) { // 목록에 넣을 작은 클로버 그림
  L = cleanLv(L); if (!L) return '';
  if (clvImgs[L] === undefined) { clvImgs[L] = ''; try { const c = document.createElement('canvas'); c.width = c.height = 48; drawClover(c.getContext('2d'), 24, 23, 19, L); clvImgs[L] = c.toDataURL() || ''; } catch (e) {} }
  return clvImgs[L] ? `<img class="clv${lvTier(L).sp ? ' sp' : ''}" src="${clvImgs[L]}" alt="${lvName(L)}" title="${lvName(L)} (Lv ${L})">` : '';
}
const botSp = () => 'alpaca'; // AI는 모두 알파카
const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return w + (c >= 0 && c < 11172 && c % 28 ? a : b); };
const CARDS = {
  shield: { n: '1회 무적', d: '다음 판에 틀려도 한 번 살아남고, 뒷발차기에도 밀리지 않아요.', w: 15 },
  all: { n: '전체 생존', d: '다음 판은 아무도 떨어지지 않아요.', w: 8 },
  send: { n: '반대로 보내기', d: '다음 문제 동안 알파카 한 마리를 눌러서 바로 반대쪽으로 날려요. 안 쓰면 사라져요.', w: 15, t: true, v: '날릴' },
  fling: { n: '1등 날리기', d: '다음 판 정답 칸에 가장 먼저 들어간 한 명을 반대쪽으로 날려요.', w: 12 },
  leash: { n: '목줄', d: '다음 문제 동안 알파카 한 마리를 눌러서 목줄을 채우고 끌고 다녀요. 안 쓰면 사라져요.', w: 15, t: true, v: '목줄을 채울' },
  big: { n: '덩치 커지기', d: '다음 판 동안 9칸을 차지할 만큼 커져요. 뒷발차기로 뒤쪽 3칸을 한 번에 차요.', w: 15 },
  fast: { n: '속도 2배', d: '다음 판 동안 두 배 빠르게 움직여요.', w: 12 },
  ghost: { n: '관통', d: '다음 판 동안 다른 알파카를 뚫고 지나가요.', w: 10 },
  ice: { n: '얼음', d: '다음 문제 동안 알파카 한 마리를 눌러서 그 자리에 얼려요. 안 쓰면 사라져요.', w: 12, t: true, v: '얼릴' },
  cat: { n: '종목 고르기', d: '다음 문제의 종목을 직접 골라요.', w: 12, cat: true },
  chest5: { n: '보물상자 5개', d: '다음 판에 보물상자 5개가 하늘에서 떨어져요. 밀기나 마비 공격을 합쳐 3번 맞으면 열려 하트가 나와요.', w: 0 }, // 12-24 jeong: 보물상자는 한 퀴즈에 한 개만 → 덱에서 뺌(다시 쓰려면 w 12)
  fear: { n: '공포', d: '다음 판 동안 내 정면 바로 앞 캐릭터가 뒷걸음질로 밀려나요. 뒤에 붙은 캐릭터도 같이 밀려요.', w: 12 },
  map: { n: '맵 선택', d: '다음 문제부터 경기장을 직접 골라요. 게임이 끝날 때까지 그 경기장이에요.', w: 12, map: true },
  cheat: { n: '컨닝페이퍼', d: '다음 문제가 나올 때 정답을 나만 미리 봐요.', w: 10 },
  revive: { n: '부활', d: '다음 문제 동안 탈락해서 관전 중인 캐릭터 한 명을 골라 살려요. 나간 사람은 못 살리고, 그 문제가 끝날 때까지 안 쓰면 사라져요.', w: 10, t: true, v: '살릴', dead: true },
  hidden: { n: '히든 스테이지', d: '다음 판이 히든 스테이지가 돼요. 올라타자·거대 보물상자·축구 중 하나가 랜덤으로 나와요.', w: 12 },
  blank: { n: '꽝', d: '아무 일도 일어나지 않아요.', w: 20 },
};
const drawCard = (blankX = 1, no = '') => { const ks = Object.keys(CARDS).filter(k => k !== no), wt = k => CARDS[k].w * (k === 'blank' ? blankX : 1); let s = ks.reduce((a, k) => a + wt(k), 0) * Math.random(); for (const k of ks) { s -= wt(k); if (s <= 0) return k; } return 'blank'; }; // 하트 카드는 꽝 확률 2배(blankX 2)
const CATS = ['역사', '수도', '과학', '수학', '상식', '넌센스', '영어', '속담·사자성어', '음악', '영화']; // 12-25 jeong: 음악·영화 500문제씩(맨 뒤에 더해요, 순서를 바꾸면 종목 카드 번호가 어긋나요)
const KNOW = [0, 0.97, 0.93, 0.88, 0.8, 0.7]; // 봇이 별점별로 정답을 알 확률

// ---------- 격자 ----------
const regionAt = (x, y) => (y >= F_Y0 + SHR && y < F_Y0 + FS - SHR) ? (x >= O_X0 + SHR && x < O_X0 + FS - SHR ? 'O' : x >= X_X0 + SHR && x < X_X0 + FS - SHR ? 'X' : 'N') : 'N';
const fieldBox = k => [(k === 'O' ? O_X0 : X_X0) + SHR, F_Y0 + SHR, FS - 2 * SHR]; // 지금 땅의 왼쪽 위 칸과 한 변 칸 수
const wx = x => x - W / 2 + 0.5 + gOX, wz = y => y - H / 2 + 0.5;
let occ = new Int16Array(W * H).fill(-1);
let ents = [], me = null, clock = 0;

function cellsOf(e, x = e.gx, y = e.gy, s = e.size) { const c = []; for (let i = 0; i < s; i++) for (let j = 0; j < s; j++) c.push([x + i, y + j]); return c; }
function canPlace(e, x, y, s = e.size) {
  if (giant && !giant.open) for (const [cx, cy] of cellsOf(e, x, y, s)) if (inGiant(cx, cy)) return false; // 거대 보물상자 자리는 못 가요
  if (hidden === 1 && iceBlocked(e, x, y, s)) return false; // 올라타자: 얼음 덩이는 점프로만 올라가요
  if (hidden === 3 && ball && ball.x >= x && ball.x < x + s && ball.y >= y && ball.y < y + s) return false; // 축구공 자리는 못 들어가요
  if (hidden === 3) for (const [cx, cy] of cellsOf(e, x, y, s)) if (goalCell(cx, cy)) return false; // 골대 안은 공만
  if (hidden === 4) for (const [cx, cy] of cellsOf(e, x, y, s)) if (runH(cx, cy) > 0) return false; // 얼음벽 칸은 못 들어가요
  if (e.ghost || e.under) return x >= 0 && y >= 0 && x + s <= W && y + s <= H; // 관통·땅속은 겹쳐도 돼요
  for (const [cx, cy] of cellsOf(e, x, y, s)) {
    if (cx < 0 || cy < 0 || cx >= W || cy >= H) return false;
    if (chests.length && chestAt(cx, cy)) return false; // 닫힌 보물상자는 캐릭터처럼 칸을 차지해요
    const o = occ[cy * W + cx]; if (o !== -1 && o !== e.id) return false;
  }
  return true;
}
function setOcc(e, v) { if ((e.ghost || e.under || e.ride >= 0) && v !== -1) return; for (const [cx, cy] of cellsOf(e)) if (cx >= 0 && cy >= 0 && cx < W && cy < H && (v !== -1 || occ[cy * W + cx] === e.id)) occ[cy * W + cx] = v; }
function centerCell(e) { const h = Math.floor(e.size / 2); return [e.gx + h, e.gy + h]; }
function updateRegion(e) { const [cx, cy] = centerCell(e); const r = regionAt(cx, cy); if (r !== e.region) { e.region = r; e.enter = r === 'N' ? Infinity : clock; } }
function place(e, x, y, s = e.size) { setOcc(e, -1); e.gx = x; e.gy = y; e.size = s; setOcc(e, e.id); updateRegion(e); }
function dist(e, f) { // 두 알파카 칸 사이 체비셰프 거리
  const ax2 = e.gx + e.size - 1, ay2 = e.gy + e.size - 1, bx2 = f.gx + f.size - 1, by2 = f.gy + f.size - 1;
  const dx = Math.max(0, f.gx - ax2, e.gx - bx2), dy = Math.max(0, f.gy - ay2, e.gy - by2);
  return Math.max(dx, dy);
}
function freeCellNear(e, tx, ty, region, s = 1) { // (tx,ty)에서 가장 가까운 빈 자리
  let best = null, bd = 1e9;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (region && regionAt(x + Math.floor(s / 2), y + Math.floor(s / 2)) !== region) continue;
    if (!canPlace(e, x, y, s)) continue;
    const d = Math.abs(x - tx) + Math.abs(y - ty) + Math.random() * 0.3;
    if (d < bd) { bd = d; best = [x, y]; }
  }
  return best;
}

// ---------- 3D 장면 ----------
const canvas = $('cv');
const LITE = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (navigator.hardwareConcurrency || 8) <= 4 || /[?&]lite=1/.test(location.search); // 폰·약한 기기는 가볍게
let renderer; try { renderer = new THREE.WebGLRenderer({ canvas, antialias: !/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || (window.devicePixelRatio || 1) < 2 }); } catch (err) { const t = document.getElementById('ltxt'); if (t) t.textContent = '이 브라우저에서는 3D 그림을 켤 수 없어요. 크롬이나 사파리 최신판에서 열어 주세요.'; const b = document.querySelector('#loading .lbar'); if (b) b.style.display = 'none'; throw err; } // 3D를 못 켜는 브라우저는 안내만
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, LITE ? 1.5 : 1.75));
const scene = new THREE.Scene();
scene.background = new THREE.Color('#9fdcff');
scene.fog = new THREE.Fog('#9fdcff', 45, 120);
const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 300);
scene.add(new THREE.HemisphereLight('#ffffff', '#bdb6aa', 0.85)); // 땅 색이 캐릭터 털에 묻지 않게 무채색
const sun = new THREE.DirectionalLight('#ffffff', 0.32); sun.position.set(-20, 40, 25); scene.add(sun);
const lam = c => new THREE.MeshLambertMaterial({ color: c });

function tex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; }
function flat(w, d, mat, x, y, z) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); return m; }

// 들판과 운동장
const groundM = flat(500, 500, lam('#7cc95a'), 0, -0.05, 0); scene.add(groundM);
const decoL = []; function addDeco(o) { scene.add(o); decoL.push(o); return o; } // 기본 목장(대기실) 풍경: 경기장 테마에선 숨겨요
// 놀이 격자 바닥(중립 길)
const neutralG = lam('#f0a77f'), neutralL = new THREE.MeshBasicMaterial({ map: tex(W * 32, H * 32, (g2, w2, h2) => { const u = 32, rr = (x0, y0, x1, y1, r) => { g2.beginPath(); g2.moveTo(x0 + r, y0); g2.arcTo(x1, y0, x1, y1, r); g2.arcTo(x1, y1, x0, y1, r); g2.arcTo(x0, y1, x0, y0, r); g2.arcTo(x0, y0, x1, y0, r); g2.closePath(); g2.fill(); }; g2.fillStyle = '#eccfd5'; g2.fillRect(0, 0, w2, h2); g2.strokeStyle = 'rgba(190,150,160,.55)'; g2.lineWidth = 2; for (let x = 0; x <= W; x++) { g2.beginPath(); g2.moveTo(x * u, 0); g2.lineTo(x * u, h2); g2.stroke(); } for (let y = 0; y <= H; y++) { g2.beginPath(); g2.moveTo(0, y * u); g2.lineTo(w2, y * u); g2.stroke(); } const fx0 = O_X0 * u, fy0 = F_Y0 * u, fx1 = (X_X0 + FS) * u, fy1 = (F_Y0 + FS) * u; g2.fillStyle = '#fdecda'; rr(fx0 - 1.0 * u, fy0 - 1.0 * u, fx1 + 1.0 * u, fy1 + 1.0 * u, 1.4 * u); g2.fillStyle = '#fdba98'; rr(fx0 - 0.6 * u, fy0 - 0.6 * u, fx1 + 0.6 * u, fy1 + 0.6 * u, 1.0 * u); }) }), neutralM = flat(W, H, neutralG, 0, -0.01, 0); scene.add(neutralM); // 로비: 판 둘레 좁은 살구 띠와 크림 띠, 그 밖은 타일
const midTex = tex(128, 640, (g, w, h) => { g.fillStyle = '#fff7e8'; g.fillRect(0, 0, w, h); g.fillStyle = '#e9b48f'; for (let y = 0; y < h; y += 64) g.fillRect(w / 2 - 4, y + 12, 8, 36); });
const midMatG = new THREE.MeshLambertMaterial({ map: midTex }), midMatL = lam('#fff7ee'), midM = flat(2, FS, midMatG, 0, 0, wz(F_Y0) + FS / 2 - 0.5); scene.add(midM); // 로비에선 주황 점선 없는 흰 띠
function fieldTex(color, letter, n = 10) {
  return tex(1024, 1024, (g, w, h) => {
    g.fillStyle = color; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 4;
    for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * w / n, 0); g.lineTo(i * w / n, h); g.stroke(); g.beginPath(); g.moveTo(0, i * h / n); g.lineTo(w, i * h / n); g.stroke(); }
    g.strokeStyle = 'rgba(255,255,255,.92)'; g.lineWidth = 70; g.lineCap = 'round';
    if (letter === 'O') { g.beginPath(); g.arc(w / 2, h / 2, w * 0.33, 0, Math.PI * 2); g.stroke(); }
    else { const a = w * 0.22; g.beginPath(); g.moveTo(a, a); g.lineTo(w - a, h - a); g.moveTo(w - a, a); g.lineTo(a, h - a); g.stroke(); }
  });
}
const fields = {};
for (const [k, x0, col] of [['O', O_X0, '#3d8fff'], ['X', X_X0, '#ff5470']]) {
  const grp = new THREE.Group();
  const top = new THREE.Mesh(new THREE.BoxGeometry(FS, 0.2, FS), [lam(col), lam(col), new THREE.MeshLambertMaterial({ map: fieldTex(col, k) }), lam(col), lam(col), lam(col)]);
  top.position.y = -0.09; grp.add(top);
  grp.position.set(wx(x0) + FS / 2 - 0.5, 0, wz(F_Y0) + FS / 2 - 0.5);
  scene.add(grp);
  const pit = new THREE.Mesh(new THREE.BoxGeometry(FS, 0.05, FS), lam('#1d1530')); pit.position.set(grp.position.x, -3, grp.position.z); scene.add(pit);
  fields[k] = { grp, drop: 0, top, pit, col, texs: { [FS]: top.material[2].map }, sc: 1 };
}
// 울타리 (벽)
const railMat = lam('#ffffff'), railsL = []; // 로비에선 울타리를 숨겨요
for (const [w, d, x, z] of [[W + 0.3, 0.15, 0, -H / 2 - 0.08], [W + 0.3, 0.15, 0, H / 2 + 0.08], [0.15, H, -W / 2 - 0.08, 0], [0.15, H, W / 2 + 0.08, 0]]) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.35, d), railMat); m.position.set(x, 0.17, z); scene.add(m); railsL.push(m);
}
// ---------- 로비 광장 풍경(로비 그림 lobby-world-1224): 연분홍 회색 타일, 하늘색 네온 길, 둥근 테두리, 뒤쪽 색 블록 계단, 모서리 화단, 덩굴 건물, 멀리 유리 도시 ----------
// 모두 놀이 격자 밖에 있어서 걸어 다니는 칸을 막지 않아요. 경기장 테마에선 addDeco 로 숨겨요. 같은 모양은 InstancedMesh 로 묶어요
const LB = { white: lam('#ffffff'), cream: new THREE.MeshBasicMaterial({ color: '#fdecda' }), metal: lam('#dfe4ec'), glow: new THREE.MeshBasicMaterial({ color: '#8ff4ff' }), neon: new THREE.MeshBasicMaterial({ color: '#6fe7ff' }), pinkNeon: new THREE.MeshBasicMaterial({ color: '#ff9fd8' }), trunk: lam('#b07a4f'), palm: [lam('#3fae49'), lam('#5cc95f'), lam('#2f9440')], glass: new THREE.MeshLambertMaterial({ color: '#bfe6ff', transparent: true, opacity: 0.9 }), tower: lam('#eef6ff') };
const tileTex = tex(256, 256, (g, w, h) => { g.fillStyle = '#eccfd5'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(190,150,160,.55)'; g.lineWidth = 3; g.strokeRect(1, 1, w - 2, h - 2); }); tileTex.wrapS = tileTex.wrapT = THREE.RepeatWrapping; tileTex.repeat.set(36, 28);
addDeco(flat(72, 56, new THREE.MeshBasicMaterial({ map: tileTex }), 0, -0.045, 0)); // 타일 광장(그림에서 찍은 색 그대로, 빛에 날아가지 않게)
function rrShape(hw, hd, r) { const s = new THREE.Shape(); s.moveTo(-hw + r, -hd); s.lineTo(hw - r, -hd); s.absarc(hw - r, -hd + r, r, -Math.PI / 2, 0); s.lineTo(hw, hd - r); s.absarc(hw - r, hd - r, r, 0, Math.PI / 2); s.lineTo(-hw + r, hd); s.absarc(-hw + r, hd - r, r, Math.PI / 2, Math.PI); s.lineTo(-hw, -hd + r); s.absarc(-hw + r, -hd + r, r, Math.PI, Math.PI * 1.5); return s; }
function rrRing(hw, hd, r, t, mat, y) { const s = rrShape(hw, hd, r), h = rrShape(hw - t, hd - t, Math.max(0.05, r - t)); s.holes.push(new THREE.Path(h.getPoints(16).reverse())); const m = new THREE.Mesh(new THREE.ShapeGeometry(s, 12), mat); m.rotation.x = -Math.PI / 2; m.position.y = y; return addDeco(m); }
rrRing(W / 2 + 0.35, H / 2 + 0.35, 1.6, 0.12, LB.neon, -0.02); // 하늘색 네온 줄(놀이 격자 바로 밖)
for (const s of [-1, 1]) { const m = flat(0.12, 14, LB.neon, s * 3.2, -0.02, H / 2 + 0.35 + 7); addDeco(m); const m2 = flat(14, 0.12, LB.neon, s * (W / 2 + 0.35 + 7), -0.02, 0); addDeco(m2); } // 앞·옆으로 뻗은 네온 길
const seatCols = ['#2ec4b6', '#ffd23f', '#b388eb', '#ffd23f', '#2ec4b6', '#f25f8a', '#ffd23f', '#b388eb', '#ffd23f', '#2ec4b6', '#f3e2c7', '#f25f8a'];
for (let r = 0; r < 2; r++) for (let i = 0; i < 12; i++) { // 뒤쪽 색 블록 계단 두 줄
  const m = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.55, 1.0), lam(seatCols[(i + r * 5) % seatCols.length]));
  m.position.set(-11.0 + i * 2.0, 0.28 + r * 0.55, -(H / 2 + 2.3 + r * 1.0)); addDeco(m);
}
function lbBollard(x, z) { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.55, 10), LB.metal); b.position.y = 0.28; g.add(b); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.14, 10), LB.glow); c.position.y = 0.62; g.add(c); g.position.set(x, 0, z); return addDeco(g); }
function lbLamp(x, z) { const g = new THREE.Group(); const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 3.6, 8), LB.white); p.position.y = 1.8; g.add(p); const top = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.1, 18), LB.white); top.position.y = 3.65; g.add(top); const l = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.04, 18), LB.glow); l.position.y = 3.58; g.add(l); const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.35, 10), LB.metal); base.position.y = 0.18; g.add(base); g.position.set(x, 0, z); return addDeco(g); }
function lbPalm(x, z, s, lean) { // 휘어진 줄기와 축 늘어진 잎
  const g = new THREE.Group(); let px = 0, py = 0;
  for (let k = 0; k < 7; k++) { const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.14 - k * 0.008, 0.17 - k * 0.008, 0.55, 7), LB.trunk); px += lean * 0.05 * k; py += 0.5; seg.position.set(px, py, 0); seg.rotation.z = -lean * 0.08 * k; g.add(seg); }
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, f = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 5), LB.palm[k % 3]); f.scale.set(1.25, 0.07, 0.3); f.position.set(px + Math.cos(a) * 1.0, py + 0.05, Math.sin(a) * 1.0); f.rotation.set(0, -a, -0.45); g.add(f); }
  g.scale.setScalar(s); g.position.set(x, 0, z); g.rotation.y = rnd(0, Math.PI * 2); return addDeco(g);
}
// 화단: 크림색 둥근 테두리 안에 큰 잎·분홍 히비스커스·붉은 잎 풀을 빽빽하게(잎·꽃·풀은 인스턴스로 한 번에)
const LBI = { leaf: [], flower: [], dot: [], grass: [] }, _lm = new THREE.Matrix4(), _lq = new THREE.Quaternion(), _le = new THREE.Euler(), _lv = new THREE.Vector3(), _ls = new THREE.Vector3();
const lbPut = (arr, x, y, z, rx, ry, rz, sx, sy, sz) => { _le.set(rx, ry, rz); _lq.setFromEuler(_le); arr.push(new THREE.Matrix4().compose(_lv.set(x, y, z), _lq, _ls.set(sx, sy, sz))); };
function lbPlanter(x, z, r, dense) {
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.03, 0.5, 28), LB.cream); pot.position.set(x, 0.25, z); addDeco(pot);
  const soil = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.9, r * 0.9, 0.04, 24), new THREE.MeshBasicMaterial({ color: '#4f9a3a' })); soil.position.set(x, 0.51, z); addDeco(soil);
  for (let k = 0; k < 14 * dense; k++) { const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * r * 0.85; lbPut(LBI.leaf, x + Math.cos(a) * d, 0.7 + Math.random() * 0.9, z + Math.sin(a) * d, rnd(-0.9, 0.9), a, rnd(-0.6, 0.6), rnd(0.55, 0.85), 0.06, rnd(0.3, 0.45)); }
  for (let k = 0; k < 7 * dense; k++) { const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * r * 0.85, y = 0.9 + Math.random() * 0.7, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; lbPut(LBI.flower, px, y, pz, rnd(-0.5, 0.5), a, 0, 0.42, 0.12, 0.42); lbPut(LBI.dot, px, y + 0.09, pz, 0, 0, 0, 0.09, 0.09, 0.09); }
  for (let k = 0; k < 6 * dense; k++) { const a = Math.random() * Math.PI * 2, d = r * rnd(0.45, 0.85); lbPut(LBI.grass, x + Math.cos(a) * d, 0.95, z + Math.sin(a) * d, rnd(-0.35, 0.35), 0, rnd(-0.35, 0.35), 0.12, 0.9, 0.12); }
}
{ const ex = W / 2 + 1.6, ez = H / 2 + 1.6;
  for (const [x, z] of [[-ex, -ez], [ex, -ez], [-ex, ez], [ex, ez], [-ex, 0], [ex, 0], [-3.2, ez + 1.4], [3.2, ez + 1.4]]) lbBollard(x, z); // 하늘색으로 빛나는 기둥
  for (const [x, z] of [[-ex - 2.6, -ez + 1.5], [ex + 2.6, -ez + 1.5], [-ex - 2.6, ez - 0.5], [ex + 2.6, ez - 0.5]]) lbLamp(x, z); // 납작한 원반 머리 가로등
  for (const [x, z, s, l] of [[-ex - 6, -ez - 2, 1.2, 1], [ex + 6, -ez - 2, 1.2, -1]]) lbPalm(x, z, s, l); // 옆 야자수(뒤쪽은 배경 그림에 있어요)
  for (const [x, z, r, d] of [[-ex - 3.4, -ez - 1.0, 2.2, 2], [ex + 3.4, -ez - 1.0, 2.2, 2], [-W / 2 - 0.4, H / 2 + 1.9, 1.7, 3], [W / 2 + 0.4, H / 2 + 1.9, 1.7, 3], [-ex - 3.6, 2.2, 1.6, 1], [ex + 3.6, -2.2, 1.6, 1], [-14, -ez - 3.6, 1.6, 1], [14, -ez - 3.6, 1.6, 1]]) lbPlanter(x, z, r, d); // 모서리·앞쪽·옆 화단
}
{ const mk = (geo, mat, arr, tones) => { if (!arr.length) return; const m = new THREE.InstancedMesh(geo, mat, arr.length), c = new THREE.Color(); arr.forEach((M, i) => { m.setMatrixAt(i, M); if (tones) m.setColorAt(i, c.set(tones[i % tones.length])); }); m.instanceMatrix.needsUpdate = true; addDeco(m); };
  mk(new THREE.SphereGeometry(1, 8, 5), new THREE.MeshBasicMaterial({ color: '#ffffff' }), LBI.leaf, ['#70b853', '#9bd66b', '#4c9a3c', '#82c95a', '#3f8a35']); mk(new THREE.SphereGeometry(1, 7, 4), new THREE.MeshBasicMaterial({ color: '#fc3668' }), LBI.flower); mk(new THREE.SphereGeometry(1, 5, 4), new THREE.MeshBasicMaterial({ color: '#ffe066' }), LBI.dot); mk(new THREE.ConeGeometry(1, 1, 5), new THREE.MeshBasicMaterial({ color: '#d9305f' }), LBI.grass); } // 잎은 밝고 어두운 연두를 섞어요
const lobbyBG = (() => { // 멀리 도시와 하늘: 로비 그림의 계단 위쪽을 잘라 판 뒤에 휘어 세운 배경판(좌우 끝은 그림을 뒤집어 이었어요)
  const R = 40, A = 3.0, Hh = R * A / 7.7, mat = new THREE.MeshBasicMaterial({ color: '#bfe3ff', side: THREE.BackSide, fog: false, toneMapped: false }); // 그림이 오기 전엔 하늘색
  new THREE.TextureLoader().load('props/lobby-bg.webp', t => { t.repeat.set(-1, 1); t.offset.set(1, 0); mat.map = t; mat.color.set('#ffffff'); mat.needsUpdate = true; });
  const m = new THREE.Mesh(new THREE.CylinderGeometry(R, R, Hh, 64, 1, true, Math.PI - A / 2, A), mat);
  m.position.set(0, Hh / 2 - 2.6, -(H / 2 + 10) + R); return addDeco(m); })();
// 구름
const trunk = new THREE.CylinderGeometry(0.25, 0.35, 1.6, 7), leaf = new THREE.ConeGeometry(1.4, 3.2, 8), bush = new THREE.SphereGeometry(1.3, 10, 8);
const tMat = lam('#8d5a3b'), lMats = [lam('#2f9e44'), lam('#40c057'), lam('#2b8a3e')];
const clouds = []; const cMat = lam('#ffffff'); let cloudsOn = false, tankView = false, camKind = '', camBlend = 0; // tankView: 탱크에 타서 넓게 보는 중이면 구름을 숨겨요(카메라 앞을 가려요)
// ---------- 경기장 테마 ----------
const ARENAS = {
  jungle: { n: '정글', sky: '#a9d98a', ground: '#e8b784', tip: '먹구름에서 번개가 떨어져요. 맞으면 3초 동안 못 움직여요' },
  sea: { n: '심해', sky: '#52ced7', ground: '#f0c9b6', clouds: false, tip: '물기둥이 옆에서 쓸고 지나가요. 맞으면 3초 마비에 1칸 밀려나요' },
  desert: { n: '사막', sky: '#f4b19a', ground: '#f0b176', tip: '오아시스가 생겼다 사라져요. 밟으면 3초 마비예요' },
  cave: { n: '동굴', sky: '#6f6796', ground: '#e9bb93', clouds: false, tip: '블랙홀에 들어가면 다른 블랙홀로 나오고 3초 동안 느려져요' },
  beach: { n: '바닷가', sky: '#8fd3f5', ground: '#f0c592', tip: '햇빛이 내리쬐는 곳을 지나가면 5초 동안 느려져요' },
  gate: { n: '광화문', sky: '#8cc9f4', ground: '#ebc09c', tip: '독수리가 한 명을 낚아채 9×9칸 안 아무 데나 떨어뜨려요' },
  cyber: { n: '사이버펑크', sky: '#8c9ad6', ground: '#e3a996', tip: '인형뽑기 집게가 한 명을 집어 9×9칸 안 아무 데나 내려놓아요' },
};
const ARENA_KEYS = Object.keys(ARENAS); let arena = ''; // '' = 기본 목장(대기실)
const BD_R = 40, BD_A = 1.75, BD_H = BD_R * BD_A / 5.8; // 운동장 뒤로 둥글게 두른 배경 그림
const BD_N = 4; // 12-25 22:30: 탱크 운전자 시점은 옆·뒤도 보여서 배경을 한 바퀴 둘러요. 그림 한 장이 1/4 바퀴, 이웃은 거울처럼 뒤집어 붙여 끊김 없이 이어져요(그림·물체는 하나라 폰 부담은 그대로)
const backdrop = new THREE.Mesh(new THREE.CylinderGeometry(BD_R, BD_R, BD_H, 128, 1, true, Math.PI - Math.PI / BD_N, Math.PI * 2), new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.BackSide, fog: false }));
backdrop.position.set(0, BD_H / 2 - 0.3, BD_R - 11); backdrop.visible = false; scene.add(backdrop);
const arenaTexs = {};
function arenaTex(k) {
  if (arenaTexs[k]) return arenaTexs[k];
  const t = new THREE.TextureLoader().load('arena-' + k + '.jpg', () => { t.ok = true; if (arena === k) applyArena(k); });
  t.wrapS = THREE.MirroredRepeatWrapping; t.repeat.set(-BD_N, 1); t.offset.set(1, 0); // 원통 안쪽에서 보면 좌우가 뒤집혀서 되돌려요. 한 바퀴에 BD_N장, 이웃은 거울 모양
  return (arenaTexs[k] = t);
}
const arenaGrounds = {};
function floorPaint(g, k, N, R) { // 경기장마다 그 장소 바닥 무늬를 또렷하게 그려요(타일 가장자리를 넘는 건 반대편에도 그려 이어져요)
  const W9 = f => { for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { g.save(); g.translate(ox, oy); f(); g.restore(); } };
  const rr = (a, b) => a + R() * (b - a), pick = a => a[Math.floor(R() * a.length)];
  const fill = c => { g.fillStyle = c; g.fillRect(0, 0, N, N); };
  const blob = (x, y, rx, ry, rot, c, edge) => W9(() => { g.save(); g.translate(x, y); g.rotate(rot); g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, 7); g.fillStyle = c; g.fill(); if (edge) { g.lineWidth = 2; g.strokeStyle = edge; g.stroke(); } g.restore(); });
  const stone = (x, y, s, c, dk, hi) => { const rot = rr(0, 3); blob(x, y + s * 0.12, s, s * 0.7, rot, dk); blob(x, y, s, s * 0.7, rot, c); blob(x - s * 0.25, y - s * 0.2, s * 0.45, s * 0.22, rot, hi); };
  const leaf = (x, y, s, c, vein) => W9(() => { g.save(); g.translate(x, y); g.rotate(rr(0, 6.3)); g.beginPath(); g.moveTo(-s, 0); g.quadraticCurveTo(0, -s * 0.6, s, 0); g.quadraticCurveTo(0, s * 0.6, -s, 0); g.fillStyle = c; g.fill(); g.strokeStyle = vein; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-s * 0.9, 0); g.lineTo(s * 0.85, 0); g.stroke(); g.restore(); });
  const tuft = (x, y, s, c) => W9(() => { g.strokeStyle = c; g.lineWidth = 2.2; g.lineCap = 'round'; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(x + i * s * 0.18, y); g.quadraticCurveTo(x + i * s * 0.3, y - s * 0.5, x + i * s * 0.55, y - s * (0.8 + 0.2 * (2 - Math.abs(i)) / 2)); g.stroke(); } });
  const shell = (x, y, s, c, ln) => W9(() => { g.save(); g.translate(x, y); g.rotate(rr(-0.6, 0.6)); g.beginPath(); g.moveTo(0, s * 0.55); g.arc(0, 0, s, Math.PI * 1.08, Math.PI * 1.92); g.closePath(); g.fillStyle = c; g.fill(); g.strokeStyle = ln; g.lineWidth = 1.5; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(0, s * 0.5); g.lineTo(Math.sin(i * 0.33) * s * 0.95, -Math.cos(i * 0.33) * s * 0.9); g.stroke(); } g.restore(); });
  const star = (x, y, s, c, dk) => W9(() => { g.save(); g.translate(x, y); g.rotate(rr(0, 6.3)); g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? s * 0.45 : s; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fillStyle = c; g.fill(); g.strokeStyle = dk; g.lineWidth = 1.5; g.stroke(); g.restore(); });
  const ripples = (c, hi, n, amp) => W9(() => { g.lineCap = 'round'; for (let i = 0; i < n; i++) { const y0 = i * N / n + rr(-6, 6), x0 = rr(0, N), len = rr(N * 0.25, N * 0.6), ph = rr(0, 6); for (const [col, dy, lw] of [[c, 0, 3.2], [hi, -3, 1.6]]) { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); for (let x = 0; x <= len; x += 6) g.lineTo(x0 + x, y0 + dy + Math.sin(x / 26 + ph) * amp); g.stroke(); } } });
  const dots = (n, cols, r0, r1) => { for (let i = 0; i < n; i++) { const x = rr(0, N), y = rr(0, N), r = rr(r0, r1), c = pick(cols); W9(() => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }); } };
  const crystal = (x, y, s, c, hi, dk) => W9(() => { g.save(); g.translate(x, y); g.rotate(rr(-0.5, 0.5)); for (const [dx, sc] of [[-s * 0.45, 0.7], [s * 0.4, 0.6], [0, 1]]) { const w = s * 0.32 * sc, h = s * 1.1 * sc; g.beginPath(); g.moveTo(dx - w, 0); g.lineTo(dx - w, -h * 0.7); g.lineTo(dx, -h); g.lineTo(dx + w, -h * 0.7); g.lineTo(dx + w, 0); g.closePath(); g.fillStyle = c; g.fill(); g.strokeStyle = dk; g.lineWidth = 1.5; g.stroke(); g.beginPath(); g.moveTo(dx, -h); g.lineTo(dx, 0); g.lineTo(dx - w, 0); g.lineTo(dx - w, -h * 0.7); g.closePath(); g.fillStyle = hi; g.fill(); } g.restore(); });
  if (k === 'jungle') {
    fill('#6aa944'); for (let i = 0; i < 14; i++) blob(rr(0, N), rr(0, N), rr(30, 60), rr(20, 40), rr(0, 3), pick(['#5c9a3a', '#78b84c', '#82c056']));
    for (let i = 0; i < 9; i++) blob(rr(0, N), rr(0, N), rr(22, 40), rr(14, 26), rr(0, 3), '#8fcf5a', '#4f8a33');
    for (let i = 0; i < 5; i++) stone(rr(0, N), rr(0, N), rr(14, 24), '#b7ad9a', '#7d7466', '#d8d0c0');
    for (let i = 0; i < 26; i++) leaf(rr(0, N), rr(0, N), rr(13, 22), pick(['#e9a33b', '#d9772e', '#c9b23d', '#4f9a35', '#3f8a30']), 'rgba(60,40,20,.45)');
    for (let i = 0; i < 60; i++) tuft(rr(0, N), rr(0, N), rr(10, 18), pick(['#3f7f2b', '#4c9233', '#9bd36a']));
  } else if (k === 'sea') {
    fill('#86cbd6'); for (let i = 0; i < 12; i++) blob(rr(0, N), rr(0, N), rr(30, 70), rr(20, 40), rr(0, 3), pick(['#7cc2cf', '#93d4dd']));
    ripples('#6fb3c2', '#b8e9ee', 14, 5);
    dots(60, ['#a9dde4', '#6aa9b7', '#d8f1f2'], 2, 4.5);
    for (let i = 0; i < 9; i++) shell(rr(0, N), rr(0, N), rr(13, 19), pick(['#f7c9d2', '#fbe6cf', '#f3b0c2']), 'rgba(160,90,110,.55)');
    for (let i = 0; i < 4; i++) star(rr(0, N), rr(0, N), rr(13, 18), pick(['#f6c548', '#f08a6b']), 'rgba(150,80,40,.6)');
    for (let i = 0; i < 5; i++) stone(rr(0, N), rr(0, N), rr(8, 14), '#9bb6c9', '#6d879b', '#c9dbe6');
  } else if (k === 'desert') {
    fill('#f0b574'); for (let i = 0; i < 10; i++) blob(rr(0, N), rr(0, N), rr(40, 80), rr(25, 45), rr(0, 3), pick(['#eda968', '#f5c184']));
    ripples('#d9934f', '#fbd29b', 18, 6);
    dots(70, ['#d58b4a', '#fbd8a6'], 1.5, 3);
    for (let i = 0; i < 6; i++) stone(rr(0, N), rr(0, N), rr(7, 13), '#d38a55', '#a7643a', '#eeb187');
  } else if (k === 'cave') {
    fill('#5d5480'); const S = 128 / 1.5; for (let y = 0; y < N; y += S) for (let x = 0; x < N; x += S) { const cx = x + S / 2 + rr(-8, 8), cy = y + S / 2 + rr(-8, 8); blob(cx, cy + 3, S * 0.48, S * 0.42, rr(-0.3, 0.3), '#564d74'); blob(cx, cy, S * 0.46, S * 0.4, rr(-0.3, 0.3), pick(['#8b80ad', '#968bb8', '#8379a6'])); blob(cx - 8, cy - 8, S * 0.2, S * 0.1, 0.3, 'rgba(255,255,255,.16)'); }
    for (let i = 0; i < 7; i++) crystal(rr(0, N), rr(0, N), rr(20, 32), pick(['#c9a4f2', '#a9c8f5', '#e3b6f0']), 'rgba(255,255,255,.45)', 'rgba(70,50,110,.7)');
    dots(40, ['#d9c8ff', '#a3f0ff'], 1, 2.2);
  } else if (k === 'beach') {
    fill('#f4dcac'); for (let i = 0; i < 10; i++) blob(rr(0, N), rr(0, N), rr(40, 80), rr(25, 45), rr(0, 3), pick(['#f0d39e', '#f8e5bd']));
    ripples('#e4c48c', '#fff1d2', 8, 4);
    dots(120, ['#e2c18a', '#fff6e0', '#d6b37a'], 1.2, 2.6);
    for (let i = 0; i < 10; i++) shell(rr(0, N), rr(0, N), rr(12, 18), pick(['#fbe6cf', '#f7c9d2', '#ffffff']), 'rgba(170,120,90,.55)');
    for (let i = 0; i < 4; i++) star(rr(0, N), rr(0, N), rr(13, 18), pick(['#f39a5b', '#f6c548']), 'rgba(150,80,40,.6)');
    for (let i = 0; i < 4; i++) stone(rr(0, N), rr(0, N), rr(7, 12), '#c9c3b8', '#948d82', '#ebe6dc');
  } else if (k === 'gate') {
    fill('#9d9180'); const S = 64, H2 = 48; for (let r = 0; r * H2 < N; r++) { const off = r % 2 ? S / 2 : 0; for (let x = -S; x < N + S; x += S) { const x0 = x + off + 3, y0 = r * H2 + 3, c = pick(['#d8ccb6', '#cfc2aa', '#e0d5c1', '#c8bba3']); W9(() => { g.fillStyle = '#8c8070'; g.fillRect(x0, y0 + 3, S - 6, H2 - 6); g.fillStyle = c; g.fillRect(x0, y0, S - 6, H2 - 7); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(x0, y0, S - 6, 4); }); } }
    dots(80, ['rgba(120,105,85,.35)', 'rgba(255,255,255,.3)'], 1, 2.4);
  } else if (k === 'cyber') {
    fill('#2f2d52'); const S = 64; for (let y = 0; y < N; y += S) for (let x = 0; x < N; x += S) { g.fillStyle = pick(['#37355f', '#33315a', '#3c3a66']); g.fillRect(x + 3, y + 3, S - 6, S - 6); g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(x + 3, y + 3, S - 6, 6); }
    for (const [col, step] of [['#ff6fd8', S * 2], ['#5ff1ff', S * 4]]) { g.strokeStyle = col; g.lineWidth = 3; g.shadowColor = col; g.shadowBlur = 10; for (let p = 0; p <= N; p += step) { g.beginPath(); g.moveTo(p, 0); g.lineTo(p, N); g.stroke(); g.beginPath(); g.moveTo(0, p); g.lineTo(N, p); g.stroke(); } }
    g.shadowBlur = 8; for (let i = 0; i < 14; i++) { const x = Math.floor(rr(0, 8)) * S + S / 2, y = Math.floor(rr(0, 8)) * S + S / 2, c = pick(['#ff6fd8', '#5ff1ff', '#ffd36b']); g.shadowColor = c; g.fillStyle = c; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); } g.shadowBlur = 0;
  } else return false;
  return true;
}
function arenaGround(k) { // 경기장 둘레 바닥 타일: 그 장소 무늬를 그린 그림 한 장을 이어 깔아요(3D 물건 없음)
  if (arenaGrounds[k]) return arenaGrounds[k];
  const N = 512, c = document.createElement('canvas'); c.width = c.height = N; const g2 = c.getContext('2d'); if (!g2) return null;
  let sd = 7; for (const ch of k) sd = (sd * 31 + ch.charCodeAt(0)) % 2147483647; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647; // 경기장마다 늘 같은 무늬
  try { if (!floorPaint(g2, k, N, R)) return null; } catch (e) { return null; }
  const T = new THREE.CanvasTexture(c); T.wrapS = T.wrapT = THREE.RepeatWrapping; T.repeat.set(60, 60); T.anisotropy = 8; T.needsUpdate = true;
  return (arenaGrounds[k] = T);
}
const pm = n => (window.OXProps && OXProps.make(n)) || null; // 소품 3D 모델(아직 안 읽혔으면 null → 예전 도형)
const ARENA_PROPS = { jungle: ['storm-cloud'], sea: ['waterspout'], desert: ['oasis'], cave: ['black-hole'], beach: ['sun'], gate: ['eagle'], cyber: ['claw'] };
function propsWant(k) { if (!window.OXProps) return; for (const n of ['chest', 'snowman', 'coin-lo', 'giant-chest', 'ice', 'soccer-ball', 'snow-tank'].concat(ARENA_PROPS[k] || [])) OXProps.load(n).catch(() => {});
  for (let i = 1; i <= 4; i++) OXProps.load('cloud-' + i).then(() => cloudSwap(i)).catch(() => {}); }
function cloudSwap(i) { clouds.forEach((c, j) => { if (j % 4 !== i - 1 || c.userData.m) return; const P = pm('cloud-' + i); if (!P) return; c.userData.m = true; c.clear(); P.g.scale.setScalar(0.85); P.g.position.x = 2.7; c.add(P.g); }); } // 하늘 구름 12개를 소품 구름 4가지로
const pgeo = n => { const a = window.OXProps && OXProps.ready.includes(n) ? OXProps.geo(n) : null; return a && a[0]; }; // 여러 개 놓을 때 쓰는 모양·재료
function applyArena(k) {
  propsWant(k);
  const A = ARENAS[k] || null; arena = A ? k : '';
  for (const o of decoL) o.visible = !A;
  cloudsOn = !!A && A.clouds !== false; for (const c of clouds) c.visible = cloudsOn; // 로비는 위에서 내려다봐서 낮은 구름이 판을 가려요
  { const gt = A ? arenaGround(k) : null, gm = groundM.material; gm.map = gt; gm.color.set(gt ? '#ffffff' : A ? A.ground : '#f1e4e3'); gm.needsUpdate = true; } // 12-24: 경기장 둘레 바닥은 배경 그림 아래쪽 땅을 이어 붙여요
  if (A) neutralG.color.set(new THREE.Color(A.ground).lerp(new THREE.Color('#2e2433'), 0.62)); // 테두리 안 빈 땅(떨어지는 곳·줄어 사라진 곳)은 어둡게
  scene.background.set(A ? A.sky : '#9fdcff'); scene.fog.color.set(A ? A.sky : '#9fdcff');
  railMat.color.set(A ? '#d8a46a' : '#ffffff');
  for (const r of railsL) r.visible = !!A; midM.material = A ? midMatG : midMatL; neutralM.material = A ? neutralG : neutralL;
  backdrop.visible = !!A;
  if (A) { const t = arenaTex(k), mt = backdrop.material; if (t.ok) { mt.map = t; mt.color.set('#ffffff'); } else { mt.map = null; mt.color.set(A.sky); } mt.needsUpdate = true; }
}
function setArenaAll(k) { applyArena(k); if (mode === 'host' && net) net.all({ t: 'arena', a: k }); }
function preloadArenas() { for (const k of ARENA_KEYS) arenaTex(k); }
for (let i = 0; i < 12; i++) { const c = new THREE.Group(); for (let k = 0; k < 4; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(rnd(1.5, 2.6), 10, 8), cMat); s.position.set(k * 1.8, rnd(-0.4, 0.5), rnd(-0.6, 0.6)); c.add(s); } c.position.set(rnd(-90, 90), rnd(18, 30), rnd(-80, 30)); scene.add(c); clouds.push(c); }

// ---------- 알파카 모델 ----------
function M(x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) { return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)); }
function part(geo, m, c) { const g = geo.toNonIndexed(); g.applyMatrix4(m); const n = g.attributes.position.count, col = new Float32Array(n * 3), cc = new THREE.Color(c); for (let i = 0; i < n; i++) { col[i * 3] = cc.r; col[i * 3 + 1] = cc.g; col[i * 3 + 2] = cc.b; } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g; }
function merge(list) {
  const out = new THREE.BufferGeometry(); let n = 0; list.forEach(g => n += g.attributes.position.count);
  for (const name of ['position', 'normal', 'color']) { const arr = new Float32Array(n * 3); let o = 0; for (const g of list) { arr.set(g.attributes[name].array, o); o += g.attributes[name].array.length; } out.setAttribute(name, new THREE.BufferAttribute(arr, 3)); }
  return out;
}
const SPH = new THREE.SphereGeometry(1, 14, 10), CYL = new THREE.CylinderGeometry(1, 1, 1, 8), CONE = new THREE.ConeGeometry(1, 1, 8);
const WH = '#ffffff', DK = '#2a2330', SN = '#fff1dc', PK = '#ff9db5';
const CR = '#fff0dc', EAR = new THREE.SphereGeometry(1, 10, 8);
const bodyGeo = merge([
  // 몸통(예전 매끈한 모양)
  part(SPH, M(0, 0.5, 0, 0.36, 0.32, 0.42), WH),
  part(SPH, M(0.18, 0.62, 0.05, 0.2, 0.18, 0.22), WH), part(SPH, M(-0.18, 0.62, -0.05, 0.2, 0.18, 0.22), WH), part(SPH, M(0, 0.7, -0.15, 0.22, 0.17, 0.22), WH),
  part(CYL, M(0, 0.8, 0.24, 0.12, 0.42, 0.12, 0.25), WH),
  part(SPH, M(0, 0.56, -0.42, 0.09, 0.09, 0.09), WH),
  // 얼굴(새 얼굴): 둥근 머리와 볼살, 작은 앞머리 한 송이
  part(SPH, M(0, 1.05, 0.3, 0.2, 0.19, 0.19), WH),
  part(SPH, M(0.12, 1.0, 0.32, 0.1, 0.1, 0.1), WH), part(SPH, M(-0.12, 1.0, 0.32, 0.1, 0.1, 0.1), WH),
  part(SPH, M(0, 1.2, 0.28, 0.12, 0.08, 0.11), WH),
  // 주둥이, 코, 입
  part(SPH, M(0, 0.975, 0.45, 0.115, 0.085, 0.1), CR),
  part(SPH, M(0, 1.005, 0.545, 0.026, 0.018, 0.014), DK),
  part(SPH, M(0.022, 0.948, 0.537, 0.022, 0.009, 0.01, 0, 0, 0.5), DK), part(SPH, M(-0.022, 0.948, 0.537, 0.022, 0.009, 0.01, 0, 0, -0.5), DK),
  // 눈과 반짝이, 분홍 볼
  part(SPH, M(0.092, 1.075, 0.455, 0.036, 0.044, 0.026), DK), part(SPH, M(-0.092, 1.075, 0.455, 0.036, 0.044, 0.026), DK),
  part(SPH, M(0.082, 1.09, 0.478, 0.012, 0.014, 0.008), WH), part(SPH, M(-0.102, 1.09, 0.478, 0.012, 0.014, 0.008), WH),
  part(SPH, M(0.145, 1.0, 0.425, 0.042, 0.026, 0.02), PK), part(SPH, M(-0.145, 1.0, 0.425, 0.042, 0.026, 0.02), PK),
  // 바나나 모양 귀와 분홍 속귀
  part(EAR, M(0.135, 1.27, 0.24, 0.045, 0.1, 0.035, -0.15, 0, -0.35), WH), part(EAR, M(-0.135, 1.27, 0.24, 0.045, 0.1, 0.035, -0.15, 0, 0.35), WH),
  part(EAR, M(0.138, 1.27, 0.268, 0.025, 0.07, 0.012, -0.15, 0, -0.35), PK), part(EAR, M(-0.138, 1.27, 0.268, 0.025, 0.07, 0.012, -0.15, 0, 0.35), PK),
]);
// 앞다리 하나(어깨를 축으로 매달아 춤출 때 팔처럼 움직여요). 몸통 안까지 올라가 끊김 없이 이어져요
const armGeo = merge([
  part(CYL, M(0, 0.21, 0.2, 0.065, 0.42, 0.065), WH),
  part(SPH, M(0, 0.3, 0.2, 0.085, 0.085, 0.085), WH),
  part(SPH, M(0, 0.0, 0.22, 0.07, 0.035, 0.08), DK),
]).translate(0, -0.42, -0.2);
const legGeo = merge([ // 엉덩이를 축으로 매단 뒷다리, 몸통 안까지 올라가 이어져요
  part(CYL, M(0.16, -0.07, 0, 0.065, 0.42, 0.065), WH), part(CYL, M(-0.16, -0.07, 0, 0.065, 0.42, 0.065), WH),
  part(SPH, M(0.16, -0.01, 0, 0.085, 0.085, 0.085), WH), part(SPH, M(-0.16, -0.01, 0, 0.085, 0.085, 0.085), WH),
  part(SPH, M(0.16, -0.28, 0.02, 0.07, 0.035, 0.08), DK), part(SPH, M(-0.16, -0.28, 0.02, 0.07, 0.035, 0.08), DK),
]);
// ---------- 다른 동물 모델 ----------
const SML = new THREE.SphereGeometry(1, 9, 7), CYL6 = new THREE.CylinderGeometry(1, 1, 1, 6), TCYL = new THREE.CylinderGeometry(0.7, 1, 1, 10);
function chain(pts, rad, col) { return pts.map((p, i) => part(SML, M(p[0], p[1], p[2], rad[i], rad[i], rad[i]), col)); } // 공을 이어 꼬리 같은 곡선
function tube(pts, r0, r1, col) { // 끊김 없이 가늘어지는 꼬리
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2]))), seg = 24, rad = 10;
  const g = new THREE.TubeGeometry(curve, seg, 1, rad, false), pos = g.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3();
  for (let j = 0; j <= seg; j++) { curve.getPointAt(j / seg, c); const r = r0 + (r1 - r0) * (j / seg); for (let k = 0; k <= rad; k++) { const i = j * (rad + 1) + k; v.fromBufferAttribute(pos, i).sub(c).multiplyScalar(r).add(c); pos.setXYZ(i, v.x, v.y, v.z); } }
  g.computeVertexNormals();
  return [part(g, new THREE.Matrix4(), col), part(SML, M(pts[pts.length - 1][0], pts[pts.length - 1][1], pts[pts.length - 1][2], r1, r1, r1), col)];
}
function alpacaFace(cx, cy, cz, k, head, muz, ext = 0) { // ext: 주둥이를 앞으로 더 늘리는 길이 // 알파카와 같은 얼굴(볼살, 주둥이, 눈과 반짝이, 분홍 볼, 코와 입)
  const P2 = (x, y, z, sx, sy, sz, g = SPH, c = DK, rz = 0) => part(g, M(cx + x * k, cy + y * k, cz + z * k, sx * k, sy * k, sz * k, 0, 0, rz), c);
  return [
    P2(0.12, -0.05, 0.02, 0.1, 0.1, 0.1, SPH, head), P2(-0.12, -0.05, 0.02, 0.1, 0.1, 0.1, SPH, head),
    P2(0, -0.075, 0.15 + ext / 2, 0.115, 0.085, 0.1 + ext / 2, SPH, muz),
    P2(0, -0.045, 0.245 + ext, 0.026, 0.018, 0.014),
    P2(0.022, -0.102, 0.237 + ext, 0.022, 0.009, 0.01, SPH, DK, 0.5), P2(-0.022, -0.102, 0.237 + ext, 0.022, 0.009, 0.01, SPH, DK, -0.5),
    P2(0.092, 0.025, 0.155, 0.036, 0.044, 0.026), P2(-0.092, 0.025, 0.155, 0.036, 0.044, 0.026),
    P2(0.082, 0.04, 0.178, 0.012, 0.014, 0.008, SPH, WH), P2(-0.102, 0.04, 0.178, 0.012, 0.014, 0.008, SPH, WH),
    P2(0.145, -0.05, 0.125, 0.042, 0.026, 0.02, SPH, PK), P2(-0.145, -0.05, 0.125, 0.042, 0.026, 0.02, SPH, PK),
  ];
}
const EYE = new THREE.SphereGeometry(1, 22, 16), _up = new THREE.Vector3(0, 1, 0), _fw = new THREE.Vector3(0, 0, 1);
function onSurf(c, r, x, y, off = 0) { // 타원체(c 중심, r 반지름) 앞면에서 x, y 위치의 점과 바깥 방향
  const u = (x - c[0]) / r[0], v = (y - c[1]) / r[1], w = Math.sqrt(Math.max(0, 1 - u * u - v * v));
  const n = new THREE.Vector3(u / r[0], v / r[1], w / r[2]).normalize();
  return [new THREE.Vector3(x, y, c[2] + w * r[2]).addScaledVector(n, off), n];
}
function stick(p, n, list) { // 표면에 붙이는 납작한 조각들: [가로, 세로, 앞쪽, 크기x, 크기y, 크기z, 색]
  const q = new THREE.Quaternion().setFromUnitVectors(_fw, n);
  return list.map(([lx, ly, lz, sx, sy, sz, col]) => part(EYE, new THREE.Matrix4().compose(new THREE.Vector3(lx, ly, lz).applyQuaternion(q).add(p), q, new THREE.Vector3(sx, sy, sz)), col));
}
function along(a, b, sx, sy, col, geo = EYE) { // a에서 b까지 길게 늘인 타원체(납작한 꼬리 깃)
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), len = d.length();
  return part(geo, new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(_fw, d.normalize()), new THREE.Vector3(sx, sy, len / 2)), col);
}
function limb(a, b, r0, r1, col) { // 어깨(a)에서 손(b)까지 가늘어지는 팔
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), len = d.length();
  return part(new THREE.CylinderGeometry(r1, r0, len, 10), new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(_up, d.normalize()), new THREE.Vector3(1, 1, 1)), col);
}
function rig(o) { // 몸통·뒷다리·앞다리(하나)를 축 기준으로 정리
  o.arm = merge(o.arm).translate(0, -o.armP[1], -o.armP[2]); // 앞다리는 x=0 기준으로 만들고 양옆에 둬요
  o.legs = merge(o.legs).translate(0, -o.legP[0], -o.legP[1]);
  o.body = merge(o.body); return o;
}
const SPECIES_GEO = {};
// 고양이: 큰 머리, 세모 귀와 분홍 속귀, 수염, 줄무늬, 위로 말린 꼬리
{
  const F = '#f7c28c', FD = '#d9894a', MZ = '#fff6ea', NP = '#ff8fa3';
  SPECIES_GEO.cat = rig({
    body: [
      part(SPH, M(0, 0.42, -0.02, 0.27, 0.25, 0.34), F),
      part(SPH, M(0, 0.48, 0.2, 0.15, 0.17, 0.12), MZ), // 가슴 흰 털
      part(SPH, M(0.12, 0.55, -0.12, 0.08, 0.05, 0.1, 0, 0, 0.4), FD), part(SPH, M(-0.12, 0.55, -0.12, 0.08, 0.05, 0.1, 0, 0, -0.4), FD), // 등 줄무늬
      part(SPH, M(0, 0.66, -0.05, 0.1, 0.03, 0.12), FD),
      part(SPH, M(0, 0.84, 0.2, 0.28, 0.24, 0.24), F), // 머리
      part(SPH, M(0.07, 0.76, 0.4, 0.085, 0.07, 0.07), MZ), part(SPH, M(-0.07, 0.76, 0.4, 0.085, 0.07, 0.07), MZ), // 주둥이 볼
      part(SML, M(0, 0.79, 0.46, 0.03, 0.022, 0.018), NP), // 코
      part(SML, M(0.018, 0.735, 0.455, 0.018, 0.008, 0.01, 0, 0, 0.6), DK), part(SML, M(-0.018, 0.735, 0.455, 0.018, 0.008, 0.01, 0, 0, -0.6), DK), // 입
      ...[1, -1].flatMap(s => stick(...onSurf([0, 0.84, 0.2], [0.28, 0.24, 0.24], s * 0.1, 0.885, -0.003), [[0, 0, 0, 0.047, 0.057, 0.03, '#111111'], [-0.011, 0.014, 0.026, 0.024, 0.029, 0.01, '#ffffff']])), // 비숑과 같은 까만 눈과 하얀 반짝이
      ...[1, -1].flatMap(s => stick(...onSurf([0, 0.84, 0.2], [0.28, 0.24, 0.24], s * 0.165, 0.81, -0.004), [[0, 0, 0, 0.062, 0.038, 0.012, '#ff9db5']])), // 큰 분홍 볼터치
      part(CONE, M(0.16, 1.07, 0.18, 0.1, 0.17, 0.06, -0.1, 0, -0.35), F), part(CONE, M(-0.16, 1.07, 0.18, 0.1, 0.17, 0.06, -0.1, 0, 0.35), F),
      part(CONE, M(0.155, 1.06, 0.21, 0.06, 0.12, 0.02, -0.1, 0, -0.35), '#ffb3c1'), part(CONE, M(-0.155, 1.06, 0.21, 0.06, 0.12, 0.02, -0.1, 0, 0.35), '#ffb3c1'),
      ...[[1, 0.02], [1, -0.06], [-1, 0.02], [-1, -0.06]].map(([s, dy]) => part(CYL6, M(s * 0.2, 0.77 + dy, 0.42, 0.004, 0.18, 0.004, 0, 0, s * (1.45 + dy * 3)), DK)), // 수염
      ...tube([[0, 0.42, -0.3], [0, 0.5, -0.44], [0, 0.66, -0.5], [0, 0.82, -0.46], [0, 0.93, -0.36]], 0.06, 0.045, F), // 하나로 이어진 꼬리
    ],
    legs: [part(TCYL, M(0.13, 0.15, -0.18, 0.065, 0.3, 0.065), F), part(TCYL, M(-0.13, 0.15, -0.18, 0.065, 0.3, 0.065), F),
      part(SPH, M(0.13, 0.03, -0.15, 0.075, 0.045, 0.09), MZ), part(SPH, M(-0.13, 0.03, -0.15, 0.075, 0.045, 0.09), MZ)],
    legP: [0.3, -0.18],
    arm: [part(TCYL, M(0, 0.17, 0.18, 0.06, 0.34, 0.06), F), part(SPH, M(0, 0.03, 0.21, 0.07, 0.045, 0.085), MZ)],
    armP: [0.13, 0.34, 0.18], tagY: 1.32, hat: [1.08, 0.2], head: [0.88, 0.4], mouth: 0.76,
  });
}
// 비숑: 동그란 솜사탕 머리, 까만 눈코, 늘어진 귀, 분홍 혀
{
  const F = '#fffaf2', FS = '#f1e7da', NP = '#1e1a24';
  const head = [[0, 0.86, 0.18, 0.27], [0.16, 0.95, 0.14, 0.15], [-0.16, 0.95, 0.14, 0.15], [0, 1.06, 0.16, 0.17], [0.12, 1.02, 0.06, 0.14], [-0.12, 1.02, 0.06, 0.14], [0.2, 0.83, 0.12, 0.13], [-0.2, 0.83, 0.12, 0.13]];
  SPECIES_GEO.bichon = rig({
    body: [
      part(SPH, M(0, 0.4, -0.04, 0.29, 0.27, 0.33), F),
      part(SPH, M(0.13, 0.5, 0.06, 0.16, 0.15, 0.16), FS), part(SPH, M(-0.13, 0.5, 0.06, 0.16, 0.15, 0.16), FS), part(SPH, M(0, 0.55, -0.18, 0.18, 0.15, 0.16), FS),
      ...head.map(([x, y, z, r]) => part(SPH, M(x, y, z, r, r * 0.95, r), F)),
      part(SPH, M(0, 0.79, 0.37, 0.12, 0.1, 0.1), F), // 주둥이
      part(SML, M(0, 0.82, 0.465, 0.04, 0.032, 0.026), NP), part(SML, M(0.012, 0.832, 0.488, 0.01, 0.008, 0.005), WH),
      part(SML, M(0, 0.735, 0.43, 0.035, 0.03, 0.02, 0.4), '#ff7b9c'), // 혀
      ...[1, -1].flatMap(s => stick(...onSurf([0, 0.86, 0.18], [0.27, 0.2565, 0.27], s * 0.1, 0.91, -0.003), [[0, 0, 0, 0.047, 0.057, 0.03, '#111111'], [-0.011, 0.014, 0.026, 0.024, 0.029, 0.01, '#ffffff']])), // 두더지와 같은 까만 눈과 하얀 반짝이
      ...[1, -1].flatMap(s => stick(...onSurf([0, 0.86, 0.18], [0.27, 0.2565, 0.27], s * 0.165, 0.83, -0.004), [[0, 0, 0, 0.062, 0.038, 0.012, '#ff9db5']])), // 큰 분홍 볼터치
      part(SPH, M(0.27, 0.78, 0.14, 0.09, 0.17, 0.1, 0, 0, 0.2), FS), part(SPH, M(-0.27, 0.78, 0.14, 0.09, 0.17, 0.1, 0, 0, -0.2), FS), // 늘어진 귀
      part(SPH, M(0, 0.62, -0.38, 0.12, 0.12, 0.11), F), part(SPH, M(0, 0.74, -0.38, 0.09, 0.09, 0.09), F), // 방울 꼬리
    ],
    legs: [part(TCYL, M(0.13, 0.15, -0.17, 0.075, 0.3, 0.075), F), part(TCYL, M(-0.13, 0.15, -0.17, 0.075, 0.3, 0.075), F),
      part(SPH, M(0.13, 0.04, -0.15, 0.085, 0.05, 0.09), F), part(SPH, M(-0.13, 0.04, -0.15, 0.085, 0.05, 0.09), F)],
    legP: [0.3, -0.17],
    arm: [part(TCYL, M(0, 0.17, 0.15, 0.075, 0.34, 0.075), F), part(SPH, M(0, 0.04, 0.17, 0.085, 0.05, 0.09), F)],
    armP: [0.13, 0.34, 0.15], tagY: 1.4, hat: [1.18, 0.14], head: [0.92, 0.36], mouth: 0.78,
  });
}
// 뱁새: 동글동글 작은 몸, 짧은 부리, 긴 꼬리, 밝은 배
{
  const F = '#c98d66', FB = '#f3d2b3', FW = '#a8694a', BK = '#3a2a22';
  SPECIES_GEO.bird = rig({
    body: [
      part(SPH, M(0, 0.48, 0, 0.3, 0.3, 0.31), F),
      part(SPH, M(0, 0.44, 0.1, 0.24, 0.24, 0.22), FB), // 밝은 배
      part(SPH, M(0, 0.72, 0.08, 0.23, 0.21, 0.22), F), // 머리
      part(SPH, M(0, 0.8, 0.03, 0.18, 0.1, 0.18), FW), // 정수리
      part(CONE, M(0, 0.68, 0.32, 0.045, 0.09, 0.04, Math.PI / 2), '#6b5a52'), // 짧은 부리
      part(SPH, M(0.12, 0.74, 0.24, 0.042, 0.048, 0.03), BK), part(SPH, M(-0.12, 0.74, 0.24, 0.042, 0.048, 0.03), BK),
      part(SML, M(0.133, 0.755, 0.262, 0.013, 0.015, 0.008), WH), part(SML, M(-0.107, 0.755, 0.262, 0.013, 0.015, 0.008), WH),
      part(SML, M(0.17, 0.66, 0.2, 0.04, 0.022, 0.02), '#ffb3c1'), part(SML, M(-0.17, 0.66, 0.2, 0.04, 0.022, 0.02), '#ffb3c1'),
      along([0, 0.46, -0.2], [0, 0.5, -0.43], 0.074, 0.04, FW), // 짧아진 꼬리(전보다 1/3)
      along([0, 0.48, -0.36], [0, 0.51, -0.45], 0.066, 0.042, BK), // 꼬리 끝
    ],
    legs: [part(CYL6, M(0.09, 0.1, 0.02, 0.018, 0.22, 0.018), '#c58b72'), part(CYL6, M(-0.09, 0.1, 0.02, 0.018, 0.22, 0.018), '#c58b72'),
      part(SML, M(0.09, 0.01, 0.06, 0.04, 0.015, 0.07), '#c58b72'), part(SML, M(-0.09, 0.01, 0.06, 0.04, 0.015, 0.07), '#c58b72')],
    legP: [0.22, 0.02],
    arm: [part(SPH, M(0.05, 0.46, -0.03, 0.06, 0.19, 0.23, 0.15), FW), part(SPH, M(0.06, 0.34, -0.13, 0.045, 0.1, 0.13, 0.4), BK)], // 날개
    armP: [0.27, 0.6, -0.02], tagY: 1.12, hat: [0.88, 0.05], head: [0.76, 0.26], mouth: 0.68,
  });
}
// 도마뱀: 두더지와 같은 통통한 몸통, 큰 눈과 볼터치, 머리 뒤 볏, 가늘어지는 꼬리
{
  const F = '#8fd06a', FB = '#eaf7c6', SP = '#5ea83c', BK = '#1f2a18';
  const BC = [0, 0.4, -0.03], BR = [0.31, 0.32, 0.3]; // 두더지와 같은 통통한 몸통
  const hc = [0, 0.8, 0.17], sh = onSurf(BC, BR, 0.25, 0.55, -0.02)[0].toArray(); // 머리 중심, 어깨(몸통 표면)
  SPECIES_GEO.lizard = rig({
    body: [
      part(SPH, M(BC[0], BC[1], BC[2], BR[0], BR[1], BR[2]), F), // 두더지와 같은 둥근 몸통
      part(SPH, M(0, 0.36, 0.12, 0.22, 0.22, 0.17), FB), // 밝은 배(두더지와 같은 자리)
      ...[[0.12, 0.6], [-0.13, 0.47], [0.06, 0.32]].flatMap(([x, y]) => stick(...onSurf(BC, [BR[0], BR[1], -BR[2]], x, y, -0.004), [[0, 0, 0, 0.04, 0.04, 0.015, SP]])), // 등 점무늬
      part(SPH, M(hc[0], hc[1], hc[2], 0.21, 0.2, 0.2), F), // 동그란 머리(둥근 몸통 위에 살짝 앞으로)
      ...alpacaFace(hc[0], hc[1], hc[2], 1.05, F, F, 0.1), // 몸통과 같은 색, 악어처럼 앞으로 나온 주둥이
      ...[[0.18, -0.09, 0.05], [0.12, -0.18, 0.045], [0.04, -0.23, 0.04]].map(([y, z, r]) => part(CONE, M(0, hc[1] + y, hc[2] + z, r, r * 1.6, r * 0.6, -0.5), SP)), // 머리 뒤 볏
      ...tube([[0, 0.34, -0.05], [0, 0.24, -0.26], [0.03, 0.15, -0.44], [0.1, 0.12, -0.6]], 0.085, 0.025, F), // 뒤로 뻗어 균형 잡는 꼬리
    ],
    legs: [part(TCYL, M(0.09, 0.15, 0, 0.07, 0.28, 0.07), F), part(TCYL, M(-0.09, 0.15, 0, 0.07, 0.28, 0.07), F),
      part(SPH, M(0.1, 0.03, 0.05, 0.08, 0.04, 0.11), SP), part(SPH, M(-0.1, 0.03, 0.05, 0.08, 0.04, 0.11), SP)],
    legP: [0.3, 0],
    // 어깨 공이 몸통 표면에 반쯤 묻혀 있어 팔이 몸통에서 바로 이어져요
    // 티라노처럼 짧게 앞으로 접힌 작은 팔과 발톱 두 개
    arm: [part(SPH, M(0, sh[1], sh[2], 0.055, 0.055, 0.055), F), limb([0.005, sh[1], sh[2]], [0.02, sh[1] - 0.07, sh[2] + 0.02], 0.045, 0.036, F),
      part(SPH, M(0.02, sh[1] - 0.07, sh[2] + 0.02, 0.036, 0.036, 0.036), F), limb([0.02, sh[1] - 0.07, sh[2] + 0.02], [0.025, sh[1] - 0.06, sh[2] + 0.1], 0.034, 0.03, F),
      part(SPH, M(0.025, sh[1] - 0.06, sh[2] + 0.105, 0.032, 0.028, 0.03), SP),
      ...[-0.012, 0.014].map(dx => part(CONE, M(0.025 + dx, sh[1] - 0.075, sh[2] + 0.125, 0.008, 0.03, 0.008, 2.2), '#fff4ea'))],
    armP: [sh[0], sh[1], sh[2]], tagY: 1.25, hat: [0.98, 0.18], head: [0.85, 0.38], mouth: 0.74,
  });
}
// 두더지: 통통한 몸, 큰 얼굴과 반짝 눈, 분홍 코와 볼, 가슴 앞에 모은 분홍 삽손
{
  const F = '#6b5650', FL = '#d9c3b5', PKN = '#ff9bb0', PDM = '#ff8eaa', PDS = '#ff9db5', BK = '#1a1418';
  SPECIES_GEO.mole = rig({
    body: [
      part(SPH, M(0, 0.4, -0.03, 0.31, 0.32, 0.3), F),
      part(SPH, M(0, 0.36, 0.12, 0.22, 0.22, 0.17), FL), // 밝은 배
      part(SPH, M(0, 0.74, 0.08, 0.22, 0.21, 0.2), F), // 동그란 머리
      ...alpacaFace(0, 0.74, 0.08, 1.1, F, FL),
      part(SML, M(0.17, 0.88, 0.04, 0.05, 0.035, 0.03), F), part(SML, M(-0.17, 0.88, 0.04, 0.05, 0.035, 0.03), F), // 작은 귀
      part(SML, M(0, 0.3, -0.33, 0.035, 0.035, 0.07, -0.4), PKN), // 짧은 꼬리
    ],
    legs: [part(SPH, M(0.13, 0.05, -0.08, 0.08, 0.05, 0.11), PKN), part(SPH, M(-0.13, 0.05, -0.08, 0.08, 0.05, 0.11), PKN)],
    legP: [0.12, -0.08],
    // 배 앞에 붙은 동그란 손, 손바닥에는 고양이 발바닥 같은 분홍 젤리
    arm: [part(EYE, M(0.03, 0.41, 0.235, 0.088, 0.085, 0.072), F),
      ...[[0.03, 0.39, 0.031, 0.025, PDM], [-0.002, 0.445, 0.015, 0.016, PDS], [0.03, 0.457, 0.015, 0.016, PDS], [0.062, 0.445, 0.015, 0.016, PDS]]
        .flatMap(([x, y, sx, sy, c]) => stick(...onSurf([0.03, 0.41, 0.235], [0.088, 0.085, 0.072], x, y, -0.002), [[0, 0, 0, sx, sy, 0.012, c]]))],
    armP: [0.12, 0.42, 0.06], tagY: 1.1, hat: [0.93, 0.08], head: [0.8, 0.26], mouth: 0.68,
  });
}
SPECIES_GEO.alpaca = { body: bodyGeo, legs: legGeo, arm: armGeo, legP: [0.29, -0.2], armP: [0.16, 0.42, 0.2], tagY: 1.72, hat: [1.26, 0.27], head: [1.08, 0.46], mouth: 1.0 };
const TOPS = { alpaca: 0.82, cat: 0.66, bichon: 0.66, bird: 0.76, lizard: 0.72, mole: 0.72 }; // 올라탈 때 등 높이
for (const k in TOPS) SPECIES_GEO[k].top = TOPS[k];
const shadowGeo = new THREE.CircleGeometry(0.4, 16), shadowMat = new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.22, depthWrite: false });
const shadowSet = new Set(); let shadowIM = null; const _shM = new THREE.Matrix4(); // 12-24 100명 판 무게: 발밑 그림자를 캐릭터마다 따로 그리지 않고 한 번에 그려요
function shadowsDraw() {
  if (!shadowIM) { shadowIM = new THREE.InstancedMesh(shadowGeo, shadowMat, 256); shadowIM.frustumCulled = false; shadowIM.renderOrder = -1; scene.add(shadowIM); }
  let n = 0;
  for (const sh of shadowSet) { const r = sh.parent; if (!r || !r.parent) { shadowSet.delete(sh); sh.visible = true; continue; } // 다른 장면(미리보기)에 간 캐릭터는 원래대로 따로 그려요
    if (r.parent !== scene || n >= 256) { sh.visible = true; continue; } sh.visible = false; if (!r.visible) continue;
    if (sh.matrixAutoUpdate) { sh.updateMatrix(); sh.matrixAutoUpdate = false; } _shM.compose(r.position, r.quaternion, r.scale).multiply(sh.matrix); shadowIM.setMatrixAt(n++, _shM); }
  shadowIM.count = n; shadowIM.instanceMatrix.needsUpdate = true;
}
const holeGeo = new THREE.CircleGeometry(0.42, 20), holeMat = new THREE.MeshBasicMaterial({ color: '#1b1410', transparent: true, opacity: 0.75, depthWrite: false });
const puddleGeo = new THREE.CircleGeometry(0.4, 18), puddleMat = new THREE.MeshBasicMaterial({ color: '#f2d64b', transparent: true, opacity: 0.6, depthWrite: false }), puddleMeshes = [];
const bubbleGeo = new THREE.SphereGeometry(0.75, 18, 12), bubbleMat = new THREE.MeshLambertMaterial({ color: '#7fdcff', transparent: true, opacity: 0.32, depthWrite: false });
const matCache = {};
// ---------- 3D 알파카 모델(alpaca-game.glb: 자세한 모양 hi + 가벼운 모양 lo, 텍스처 하나) ----------
// 한 번만 불러와 모든 알파카가 같은 모양·텍스처를 나눠 써요. 못 불러오면 예전 도형 알파카를 그대로 써요.
let alpacaModel = null;
const MODEL_H = 1.35, HI_MAX = LITE ? 6 : 12, ACC_NEAR = LITE ? 16 : 40, MID_MAX = LITE ? 14 : 28, EYE_MAX = LITE ? 36 : 56; // MID_MAX: 그다음 가까운 캐릭터까지는 가벼운 모양, 더 먼 캐릭터는 아주 가벼운 모양(lod2.js) // 알파카 키(예전 도형 알파카와 같은 높이), 자세한 모양으로 그릴 가까운 캐릭터 수
// 직접 만든 3D 모델이 있는 캐릭터: 파일, 키, 머리 위치 같은 자리 정보. 못 불러오면 그 캐릭터만 도형으로 그려요
const MODEL_SPECS = { alpaca: { url: 'alpaca-game.glb', h: MODEL_H, g: 'alpaca3d' }, cat: { url: 'cat-game.glb', h: 1.2, g: 'cat3d' }, bichon: { url: 'bichon-game.glb', h: 1.2, g: 'bichon3d', noLo: 1 }, bird: { url: 'bird-game.glb', h: 1.15, g: 'bird3d' }, lizard: { url: 'lizard-game.glb', h: 0.95, g: 'lizard3d' }, mole: { url: 'mole-game.glb', h: 1.0, g: 'mole3d' }, penguin: { url: 'penguin-game.glb', h: 1.05, g: 'penguin3d' }, turtle: { url: 'turtle-game.glb', h: 0.92, g: 'turtle3d' }, squirrel: { url: 'squirrel-game.glb', h: 1.15, g: 'squirrel3d' }, fox: { url: 'fox-game.glb', h: 1.15, g: 'fox3d' }, wolf: { url: 'wolf-game.glb', h: 1.2, g: 'wolf3d' }, rabbit: { url: 'rabbit-game.glb', h: 1.3, g: 'rabbit3d' }, kangaroo: { url: 'kangaroo-game.glb', h: 1.45, g: 'kangaroo3d' }, camel: { url: 'camel-game.glb', h: 1.4, g: 'camel3d' }, snake: { url: 'snake-game.glb', h: 1.2, g: 'snake3d' } };
const models = {}; if (window.OXWalk) for (const k in MODEL_SPECS) if (OXWalk.GAIT[k] || k === 'snake') MODEL_SPECS[k].url = 'walk/' + MODEL_SPECS[k].url + '?v=1224-1150'; // 걷는 뼈대가 든 모델(무늬를 고치면 v를 올려요: 폰에 옛 파일이 남지 않게)
SPECIES_GEO.cat3d = { tagY: 1.42, hat: [1.07, 0.04], head: [0.85, 0.3], mouth: 0.54, top: 1.1, sweatW: 1.7, kickTilt: 0.35 };
SPECIES_GEO.bird3d = { tagY: 1.36, hat: [1.12, 0.02], head: [0.86, 0.3], mouth: 0.66, top: 1.1, sweatW: 1.6, kickTilt: 0.35 };
SPECIES_GEO.lizard3d = { tagY: 1.16, hat: [0.93, 0.15], head: [0.72, 0.32], mouth: 0.5, top: 0.9, sweatW: 1.6, kickTilt: 0.35 };
SPECIES_GEO.mole3d = { tagY: 1.22, hat: [0.97, 0.03], head: [0.72, 0.32], mouth: 0.6, top: 0.95, sweatW: 1.7, kickTilt: 0.35 };
SPECIES_GEO.bichon3d = { hatUp: 0.035, tieDy: -0.06, tagY: 1.42, hat: [1.16, 0.07], head: [0.86, 0.26], mouth: 0.63, top: 1.18, sweatW: 1.9, kickTilt: 0.35 };
SPECIES_GEO.penguin3d = { tagY: 1.28, hat: [0.98, 0.03], head: [0.72, 0.08], mouth: 0.66, top: 1.0, sweatW: 1.8, kickTilt: 0.35 };
SPECIES_GEO.fox3d = { tieDy: -0.07, tagY: 1.4, hat: [0.93, 0.18], head: [0.72, 0.25], mouth: 0.58, top: 0.9, sweatW: 1.8, kickTilt: 0.35 };
SPECIES_GEO.wolf3d = { tieDy: -0.07, tagY: 1.44, hat: [1.02, 0.2], head: [0.82, 0.28], mouth: 0.66, top: 0.95, sweatW: 1.8, kickTilt: 0.35 };
SPECIES_GEO.rabbit3d = { longEars: 1, tagY: 1.52, hat: [0.92, 0.16], head: [0.66, 0.2], mouth: 0.56, top: 0.85, sweatW: 1.6, kickTilt: 0.35 };
SPECIES_GEO.kangaroo3d = { longEars: 1, tagY: 1.66, hat: [1.12, 0.17], head: [0.98, 0.2], mouth: 0.9, top: 1.1, sweatW: 1.4, kickTilt: 0.35 };
SPECIES_GEO.camel3d = { tagY: 1.62, hat: [1.3, 0.3], head: [1.1, 0.36], mouth: 1.0, top: 1.1, sweatW: 1.6, kickTilt: 0.35 };
SPECIES_GEO.snake3d = { tagY: 1.44, hat: [1.18, 0.1], head: [0.96, 0.18], mouth: 0.88, top: 1.18, sweatW: 1.7, kickTilt: 0.35 };
SPECIES_GEO.turtle3d = { noEars: 1, hatUp: 0.1, tagY: 1.22, hat: [0.76, 0.42], head: [0.52, 0.5], mouth: 0.46, top: 0.9, sweatW: 1.9, kickTilt: 0.3 };
SPECIES_GEO.squirrel3d = { tagY: 1.4, hat: [1.03, 0.18], head: [0.76, 0.32], mouth: 0.68, top: 1.0, sweatW: 1.6, kickTilt: 0.35 };
SPECIES_GEO.alpaca3d = { tagY: 1.72, hat: [1.21, 0.08], head: [1.05, 0.21], mouth: 0.77, top: 1.24, sweatW: 2, kickTilt: 0.5 };
// 불러오기 게이지용: 파일 크기(바이트). 웹사이트는 .glb, Claude 페이지는 .b64.txt
const MODEL_BYTES = { 'alpaca-game.glb': 917680, 'alpaca-game.b64.txt': 1223576, 'cat-game.glb': 1689208, 'cat-game.b64.txt': 2252280, 'bichon-game.glb': 1592160, 'bichon-game.b64.txt': 2122880, 'bird-game.glb': 2135668, 'bird-game.b64.txt': 2847560, 'lizard-game.glb': 2080952, 'lizard-game.b64.txt': 2774604, 'mole-game.glb': 1964420, 'mole-game.b64.txt': 2619228, 'penguin-game.glb': 1460316, 'penguin-game.b64.txt': 1947088, 'fox-game.glb': 1511856, 'fox-game.b64.txt': 2015808, 'wolf-game.glb': 1593724, 'wolf-game.b64.txt': 2124968, 'rabbit-game.glb': 1404148, 'rabbit-game.b64.txt': 1872200, 'kangaroo-game.glb': 1524532, 'kangaroo-game.b64.txt': 2032712, 'camel-game.glb': 1538612, 'camel-game.b64.txt': 2051484, 'snake-game.glb': 1580000, 'snake-game.b64.txt': 2106668 , 'turtle-game.glb': 1380952, 'turtle-game.b64.txt': 1841272, 'squirrel-game.glb': 1671684, 'squirrel-game.b64.txt': 2228912 };
async function readProg(res, name, onProg) { // 받는 만큼 onProg(0~1) 알려 주며 끝까지 읽기
  const total = MODEL_BYTES[name.replace('walk/', '').replace(/\?.*$/, '')] || (res.headers && +res.headers.get('content-length')) || 0;
  if (!res.body || !res.body.getReader || !onProg) { const b = res.arrayBuffer ? new Uint8Array(await res.arrayBuffer()) : new TextEncoder().encode(await res.text()); onProg && onProg(1); return b; }
  const rd = res.body.getReader(), parts = []; let got = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; if (total) onProg(Math.min(0.99, got / total)); }
  const out = new Uint8Array(got); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } onProg(1); return out;
}
async function modelBytes(url, onProg) { // 웹사이트는 .glb 그대로, Claude 페이지는 .glb를 못 올려서 같은 내용을 글자(base64)로 바꾼 .txt
  try { const res = await fetch(url); if (res.ok) { const b = await readProg(res, url, onProg); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); } } catch (e) {}
  const t = url.replace(/\.glb$/, '.b64.txt'), res = await fetch(t); if (!res.ok) throw new Error('model ' + res.status);
  const bin = atob(new TextDecoder().decode(await readProg(res, t, onProg)).trim()), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u.buffer;
}
async function loadAlpacaModel(url, H = MODEL_H, onProg) {
  const buf = await modelBytes(url, onProg), dv = new DataView(buf);
  if (dv.getUint32(0, true) !== 0x46546C67) throw new Error('not glb');
  const jl = dv.getUint32(12, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jl))), bo = 20 + jl + 8;
  const bytes = i => { const v = J.bufferViews[i], o = bo + (v.byteOffset || 0); return buf.slice(o, o + v.byteLength); };
  const acc = i => { const a = J.accessors[i], T = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }[a.componentType], n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type], v = J.bufferViews[a.bufferView], o = bo + (v.byteOffset || 0) + (a.byteOffset || 0); return new T(buf.slice(o, o + a.count * n * T.BYTES_PER_ELEMENT)); };
  const geos = J.meshes.map(m => { const pr = m.primitives[0], g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(acc(pr.attributes.POSITION), 3));
    if (pr.attributes.TEXCOORD_0 != null) g.setAttribute('uv', new THREE.BufferAttribute(acc(pr.attributes.TEXCOORD_0), 2));
    if (pr.indices != null) g.setIndex(new THREE.BufferAttribute(acc(pr.indices), 1));
    if (pr.attributes.JOINTS_0 != null && pr.attributes.WEIGHTS_0 != null) { g.setAttribute('skinIndex', new THREE.BufferAttribute(acc(pr.attributes.JOINTS_0), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(Float32Array.from(acc(pr.attributes.WEIGHTS_0), v => v / 255), 4)); }
    if (pr.attributes.NORMAL != null) g.setAttribute('normal', new THREE.BufferAttribute(acc(pr.attributes.NORMAL), 3)); else g.computeVertexNormals();
    return g; });
  // 크기·바닥 높이를 예전 알파카에 맞춰요: 발바닥 y=0, 키 MODEL_H, 몸 가운데가 원점, 얼굴은 +z(앞)
  geos[0].computeBoundingBox(); const bb = geos[0].boundingBox, k = H / (bb.max.y - bb.min.y), cx = (bb.min.x + bb.max.x) / 2, cz = (bb.min.z + bb.max.z) / 2, y0 = bb.min.y; // 숫자로 먼저 적어 둬요: translate가 boundingBox를 바꿔서 가벼운 모양이 땅에 묻혔어요
  for (const g of geos) { g.translate(-cx, -y0, -cz); g.scale(k, k, k); g.computeBoundingSphere(); }
  const im = J.images[0], blob = new Blob([bytes(im.bufferView)], { type: im.mimeType || 'image/png' });
  const img = new Image(), src = URL.createObjectURL(blob); img.src = src; await img.decode(); URL.revokeObjectURL(src);
  const tex = new THREE.Texture(img); tex.flipY = false; tex.anisotropy = 4; tex.needsUpdate = true;
  let tintMap = null; // 1 = 고른 색이 입혀지는 곳, 0 = 눈알처럼 원래 색 그대로
  if (J.images[1]) { try { const b2 = new Blob([bytes(J.images[1].bufferView)], { type: J.images[1].mimeType || 'image/png' }), i2 = new Image(), s2 = URL.createObjectURL(b2); i2.src = s2; await i2.decode(); URL.revokeObjectURL(s2); tintMap = new THREE.Texture(i2); tintMap.flipY = false; tintMap.needsUpdate = true; } catch (e) { tintMap = null; } }
  const rig = J.asset && J.asset.extras && J.asset.extras.rig && geos[0].getAttribute('skinIndex') ? J.asset.extras.rig : null; // 뼈 자리(앞발·뒷발·머리·꼬리·날개)
  return { hi: geos[0], lo: geos[1] || geos[0], tex, rig, tintMap };
}
function makeAlpacaMesh(color, sp = 'alpaca') {
  if (models[cleanSp(sp)]) return makeModelAlpaca(color, cleanSp(sp));
  if (models.alpaca) { const m = makeModelAlpaca(color, 'alpaca'); m.__ph = cleanSp(sp); const qi = modelQ.indexOf(m.__ph); if (qi > 0) { modelQ.splice(qi, 1); modelQ.unshift(m.__ph); } return m; } // 아직 안 온 캐릭터는 잠깐 알파카로, 오면 바로 바꿔요
  const G = SPECIES_GEO[cleanSp(sp)];
  const root = new THREE.Group(), pose = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color, vertexColors: true });
  const body = new THREE.Mesh(G.body, mat); pose.add(body);
  const legs = new THREE.Mesh(G.legs, mat); legs.position.set(0, G.legP[0], G.legP[1]); pose.add(legs);
  const arms = [1, -1].map(sd => { const a = new THREE.Mesh(G.arm, mat); a.position.set(G.armP[0] * sd, G.armP[1], G.armP[2]); a.scale.x = sd; a.userData.sd = sd; pose.add(a); return a; });
  const sh = new THREE.Mesh(shadowGeo, shadowMat); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.02; root.add(sh); shadowSet.add(sh);
  root.add(pose); scene.add(root);
  return { root, pose, legs, arms, mat, G, hat: null, bubble: null };
}
function makeModelAlpaca(color, sp = 'alpaca') { // 사용자가 만든 3D 캐릭터(알파카·고양이·비숑): 뼈대가 없어서 몸 전체로 움직여요
  const M = models[sp], G = SPECIES_GEO[MODEL_SPECS[sp].g], root = new THREE.Group(), pose = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color, map: M.tex, skinning: !!M.rig });
  if (M.tintMap) tintEyes(mat, M.tintMap);
  let hi, lo, bones = null;
  if (M.rig) { // 캐릭터마다 뼈대를 따로: 0 몸, 1 머리, 2·3 앞발(왼·오), 4·5 뒷발, 6 꼬리, 7·8 날개
    hi = new THREE.SkinnedMesh(M.hi, mat); lo = new THREE.SkinnedMesh(MODEL_SPECS[sp].noLo ? M.hi : M.lo, mat);
    const root = new THREE.Bone(); bones = [root];
    const inv = [new THREE.Matrix4()];
    for (let i = 1; i < M.rig.pivots.length; i++) { const p = M.rig.pivots[i], b = new THREE.Bone(); b.position.set(p[0], p[1], p[2]); b.userData.y0 = p[1]; root.add(b); bones.push(b); inv.push(new THREE.Matrix4().makeTranslation(-p[0], -p[1], -p[2])); }
    const WB = window.OXWalk && OXWalk.bones(M.rig); if (WB) { bones = WB.bones; inv.length = 0; inv.push(...WB.inv); }
    pose.add(bones[0]); bones[0].position.y = 0.015; const sk = new THREE.Skeleton(bones, inv); hi.bind(sk, new THREE.Matrix4()); lo.bind(sk, new THREE.Matrix4());
  } else { hi = new THREE.Mesh(M.hi, mat); lo = new THREE.Mesh(MODEL_SPECS[sp].noLo ? M.hi : M.lo, mat); } lo.visible = false; hi.position.y = lo.position.y = 0.015; pose.add(hi, lo); // 판 윗면(y 0.01)보다 살짝 위
  if (!M.half) { M.hi.computeBoundingBox(); const b = M.hi.boundingBox; M.half = [Math.max(-b.min.x, b.max.x), Math.max(-b.min.z, b.max.z)]; }
  const legs = new THREE.Group(); pose.add(legs); // 움직이는 다리가 없어서 빈 자리만
  const arms = [1, -1].map(sd => { const a = new THREE.Group(); a.userData.sd = sd; pose.add(a); return a; });
  const sh = new THREE.Mesh(shadowGeo, shadowMat); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.02; sh.scale.set(1.05, 1.25, 1); root.add(sh); shadowSet.add(sh);
  root.add(pose); scene.add(root);
  const out = { root, pose, legs, arms, mat, G, hat: null, bubble: null, hi, lo, model: true, half: M.half, bones, sp, arch: M.rig && mat.userData.arch }; if (window.OXWalk) OXWalk.setup(out, M.rig); addLids(out, sp); if (sp === 'snake' && M.rig) snakeSetup(out, M); return out;
}
// ---------- 뱀 기어가기: 움직이면 똬리를 풀고 머리가 지나간 길을 따라 구불구불, 멈추면 다시 똬리 ----------
function headOnly(geo, yCut = 0) { // 머리·목(뼈 1)만 남긴 같은 모양(똬리 부분만 숨김), 목은 yCut 높이에서 깔끔하게
  const si = geo.getAttribute('skinIndex'), sw = geo.getAttribute('skinWeight'), ix = geo.index; if (!si || !ix) return geo;
  const dom = i => { let b = 0, w = -1; for (let k = 0; k < 4; k++) { const v = sw.getComponent ? sw.getComponent(i, k) : sw.array[i * 4 + k]; if (v > w) { w = v; b = si.getComponent ? si.getComponent(i, k) : si.array[i * 4 + k]; } } return b; };
  const keep = [], a = ix.array, py = geo.getAttribute('position').clone(); for (let t = 0; t < a.length; t += 3) if (dom(a[t]) === 1 && dom(a[t + 1]) === 1 && dom(a[t + 2]) === 1 && Math.max(py.getY(a[t]), py.getY(a[t + 1]), py.getY(a[t + 2])) >= yCut && Math.min(py.getY(a[t]), py.getY(a[t + 1]), py.getY(a[t + 2])) >= yCut - 0.05) { keep.push(a[t], a[t + 1], a[t + 2]); for (let q = 0; q < 3; q++) if (py.getY(a[t + q]) < yCut) py.setY(a[t + q], yCut); } // 자른 자리를 톱니 없이 한 높이로
  const g = new THREE.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, k === 'position' ? py : geo.attributes[k]); g.setIndex(keep); g.boundingSphere = geo.boundingSphere; return g;
}
function coilOnly(geo, head) { // 머리 부분을 뺀 나머지(똬리)를 몸 뼈 하나에만 붙여요: 풀릴 때 한 덩어리로 줄어들게
  const keep = new Set(), hi = head.index.array; for (let t = 0; t < hi.length; t += 3) keep.add(hi[t] + ',' + hi[t + 1] + ',' + hi[t + 2]);
  const a = geo.index.array, ix = []; for (let t = 0; t < a.length; t += 3) if (!keep.has(a[t] + ',' + a[t + 1] + ',' + a[t + 2])) ix.push(a[t], a[t + 1], a[t + 2]);
  const g = new THREE.BufferGeometry(); for (const k in geo.attributes) if (k !== 'skinIndex' && k !== 'skinWeight') g.setAttribute(k, geo.attributes[k]);
  const n = geo.attributes.position.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4); for (let i = 0; i < n; i++) sw[i * 4] = 1;
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.setIndex(ix); g.boundingSphere = geo.boundingSphere; return g;
}
let snakeTex = null;
function snakeSkin() { // 똬리 모델에서 잰 색: 등 초록 비늘, 진한 띠, 크림색 배
  if (snakeTex) return snakeTex;
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext && c.getContext('2d');
  if (x) try {
    x.fillStyle = '#8e9c68'; x.fillRect(0, 0, 128, 128);
    for (let r = 0; r < 16; r++) for (let q = 0; q < 12; q++) { const cx = q * 11 + (r % 2) * 5.5, cy = r * 8 + 4; x.fillStyle = (q * 7 + r * 3) % 5 ? '#93a26c' : '#8a9864'; x.strokeStyle = 'rgba(70,80,50,.22)'; x.lineWidth = 1; x.beginPath(); x.ellipse(cx, cy, 5.6, 4.4, 0, 0, Math.PI * 2); x.fill(); x.stroke(); }
    x.fillStyle = 'rgba(80,92,58,.16)'; x.fillRect(0, 0, 36, 26); x.fillRect(92, 0, 36, 26); // 옅은 띠(똬리의 줄무늬), 등쪽만
    const gb = x.createLinearGradient(36, 0, 92, 0); gb.addColorStop(0, 'rgba(243,211,153,0)'); gb.addColorStop(0.25, '#f3d399'); gb.addColorStop(0.75, '#f3d399'); gb.addColorStop(1, 'rgba(243,211,153,0)'); x.fillStyle = gb; x.fillRect(36, 0, 56, 128); // 배·목 앞(머리 쪽 크림색과 같게)
    x.strokeStyle = 'rgba(160,130,90,.1)'; x.lineWidth = 1; for (let y = 4; y < 128; y += 10) { x.beginPath(); x.moveTo(44, y); x.lineTo(84, y); x.stroke(); } // 배 비늘 줄
  } catch (e) {}
  snakeTex = new THREE.CanvasTexture(c); snakeTex.wrapS = snakeTex.wrapT = THREE.RepeatWrapping; return snakeTex;
}
const SNK = { top: 1.06, N: 40, M: 14, NB: 18, L: 1.2, A: 0.16, lam: 1.0, r0: 0.138, cut: 0.53, UK: 0.28 }; // 몸 마디 수·둘레·뼈 수, 몸길이(칸), 흔들림 폭·파장, 목 굵기·목 밑 자리
let snakeGeo = null;
function snakeBodyGeo() { // 뼈 14개로 휘는 몸통 관(모양은 한 번만 만들고, 매 프레임 뼈만 옮겨요)
  if (snakeGeo) return snakeGeo;
  const { N, M: R, NB, r0 } = SNK, pos = [], nor = [], uv = [], si = [], sw = [], ix = [];
  let v = 0; const seg = 1 / (N - 1);
  for (let i = 0; i < N; i++) { const u = Math.pow(i / (N - 1), 1.5), rr = u < 0.4 ? r0 + ((SNK.nk ? SNK.nk.r * 1.03 : r0 * SNK.top) - r0) * Math.max(0, 1 - u / 0.16) : r0 * (1 - 0.93 * Math.pow((u - 0.4) / 0.6, 1.3)), f = u * (NB - 1), b0 = Math.min(NB - 2, Math.floor(f)), w = f - b0;
    for (let j = 0; j <= R; j++) { const ph = j / R * Math.PI * 2, x = Math.sin(ph), y = Math.cos(ph), bl = SNK.rim ? Math.max(0, 1 - u / 0.16) : 0; let r2 = rr;
      if (bl) { const RB = SNK.rim.length, a = (Math.atan2(-y, -x) / (Math.PI * 2) + 1) * RB, k0 = Math.floor(a) % RB, f = a - Math.floor(a), rmv = SNK.rim[k0] * (1 - f) + SNK.rim[(k0 + 1) % RB] * f; r2 = rr + (rmv * (0.78 + 0.25 * Math.max(0, Math.min(1, (u - 0.026) / 0.008))) - rr) * bl; } // 목 위쪽은 머리 테두리 모양으로(머리 안쪽 끝은 조금 가늘게 숨겨요)
      pos.push(x * r2, y * r2, u); nor.push(x, y, 0); uv.push(j / R, u * 2.6); si.push(b0, b0 + 1, 0, 0); sw.push(1 - w, w, 0, 0); } }
  for (let i = 0; i < N - 1; i++) for (let j = 0; j < R; j++) { const a = i * (R + 1) + j, b = a + R + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(ix); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 3);
  return (snakeGeo = g);
}
function snakeSetup(ms, M) {
  M.hiHead = M.hiHead || headOnly(M.hi, SNK.cut); M.loHead = M.loHead || (M.lo === M.hi ? M.hiHead : headOnly(M.lo, SNK.cut));
  M.coil = M.coil || coilOnly(M.hi, M.hiHead);
  if (!SNK.nk) { const p = M.hi.getAttribute('position'); let n = 0, cx = 0, cz = 0, x0 = 9, x1 = -9, z0 = 9, z1 = -9; // 자른 높이의 목 단면: 가운데와 굵기
    const hp = M.hiHead.getAttribute('position'), hix = M.hiHead.index.array; // 머리만 남긴 모양의 자른 테두리(한 높이로 맞춘 점)만
    for (let t = 0; t < hix.length; t++) { const i = hix[t]; if (Math.abs(hp.getY(i) - SNK.cut) < 0.004) { const x = hp.getX(i), z = hp.getZ(i); x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } }
    SNK.nk = x1 > x0 ? { x: (x0 + x1) / 2, z: (z0 + z1) / 2, r: Math.min(0.17, (x1 - x0 + z1 - z0) / 4) } : { x: -0.012, z: 0.12, r: 0.14 };
    const RB = 24, rim = new Array(RB).fill(0); // 방향마다 머리 테두리까지 거리: 몸통 위 끝을 테두리 모양 그대로 맞춰 잘린 자국이 안 보이게
    for (let t = 0; t < hix.length; t++) { const i = hix[t]; if (Math.abs(hp.getY(i) - SNK.cut) < 0.004) { const dx = hp.getX(i) - SNK.nk.x, dz = hp.getZ(i) - SNK.nk.z, k = Math.round((Math.atan2(dz, dx) / (Math.PI * 2) + 1) * RB) % RB; rim[k] = Math.max(rim[k], Math.hypot(dx, dz)); } }
    for (let pass = 0; pass < 3; pass++) for (let k = 0; k < RB; k++) if (!rim[k]) rim[k] = Math.max(rim[(k + 1) % RB], rim[(k + RB - 1) % RB]);
    SNK.rim = rim.map((r, k) => (r || SNK.nk.r) * 0.5 + (rim[(k + 1) % RB] || SNK.nk.r) * 0.25 + (rim[(k + RB - 1) % RB] || SNK.nk.r) * 0.25); }
  const NB = SNK.NB, bones = [], inv = [];
  for (let b = 0; b < NB; b++) { const bn = new THREE.Bone(); ms.pose.add(bn); bones.push(bn); inv.push(new THREE.Matrix4().makeTranslation(0, 0, -b / (NB - 1))); }
  const tm = new THREE.MeshLambertMaterial({ map: snakeSkin(), color: ms.mat.color, skinning: true }); // 몸 색(색변경)도 같이
  const coil = new THREE.SkinnedMesh(M.coil, ms.mat); coil.bind(ms.hi.skeleton, new THREE.Matrix4()); coil.position.copy(ms.hi.position); coil.visible = false; coil.frustumCulled = false; ms.pose.add(coil);
  const body = new THREE.SkinnedMesh(snakeBodyGeo(), tm); body.bind(new THREE.Skeleton(bones, inv), new THREE.Matrix4()); body.visible = false; body.frustumCulled = false; ms.pose.add(body);
  const hb0 = ms.bones[1]; hb0.userData.x0 = hb0.position.x; hb0.userData.z0 = hb0.position.z;
  Object.assign(ms, { snk: { coil, body, bones, M, c: 0, hold: 0, trail: [], dist: 0, last: null, sp: [], inv: new THREE.Matrix4(), bm: new THREE.Matrix4() } });
}
const _sv = new THREE.Vector3(), _sT = new THREE.Vector3(), _sS = new THREE.Vector3(), _sU = new THREE.Vector3(), _sUp = new THREE.Vector3(0, 1, 0);
function snakeCrawl(e, ms, dt) {
  const S = ms.snk; if (!S) return;
  const free = e.alive && phase !== 'lobby' && !e.fly && !e.frozen && !(e.stun > 0) && e.ride < 0 && !e.jump && !e.fall && !e.dance && !e.under;
  if (ms.walk > 0) S.hold = 0.7; else S.hold -= dt; // 한 칸씩 멈칫해도 기는 모습 유지
  const tgt = free && S.hold > 0 ? 1 : 0; S.c += Math.sign(tgt - S.c) * Math.min(Math.abs(tgt - S.c), dt * 3.2);
  const rp = ms.root.position;
  if (S.last) { const d = Math.hypot(rp.x - S.last.x, rp.z - S.last.z); if (d > 0.5 * ms.root.scale.x) S.trail.length = 0; S.dist += d; } S.last = { x: rp.x, z: rp.z }; // 순간 이동(밀려남 등)은 길을 새로
  const on = S.c > 0.001;
  const headOnlyOn = S.c >= 0.6, kc = headOnlyOn || !on ? 1 : Math.max(0.02, 1 - S.c / 0.6); // 풀릴 때 똬리는 땅으로 줄어들고, 머리는 그대로
  ms.hi.geometry = on ? S.M.hiHead : S.M.hi; ms.lo.geometry = on ? S.M.loHead : (MODEL_SPECS.snake.noLo ? S.M.hi : S.M.lo); S.body.visible = on && ms.pose.visible; S.coil.visible = on && !headOnlyOn && ms.pose.visible; // 풀리는 동안: 머리는 그대로, 똬리만 땅으로 줄어요
  const rb = ms.bones[0], hb = ms.bones[1]; rb.scale.setScalar(kc); hb.scale.setScalar(1 / kc); hb.position.x = hb.userData.x0 / kc; hb.position.z = hb.userData.z0 / kc; S.kc = kc; // 높이는 머리 동작 뒤에(snakeHeadFix)
  if (!on) { S.trail.length = 0; S.key = null; return; }
  const key = rp.x * 7.1 + rp.z * 3.3 + ms.root.rotation.y * 11 + S.c * 13 + ms.root.scale.x + ms.pose.rotation.x + ms.pose.position.y; if (key === S.key) return; S.key = key; // 그대로면 다시 안 만들어요
  ms.root.updateMatrix(); ms.pose.updateMatrix(); const PW = S.PW || (S.PW = new THREE.Matrix4()); PW.multiplyMatrices(ms.root.matrix, ms.pose.matrix); S.inv.copy(PW).invert();
  const ks = ms.root.scale.x || 1, L = SNK.L * ks;
  _sv.set(0, 0, -0.14).applyMatrix4(PW); // 목 뒤 땅 위 점(월드)
  const T = S.trail; if (!T.length || Math.hypot(_sv.x - T[0].x, _sv.z - T[0].z) > 0.03 * ks) T.unshift({ x: _sv.x, z: _sv.z }); else { T[0].x = _sv.x; T[0].z = _sv.z; }
  let tot = 0; for (let i = 1; i < T.length; i++) { tot += Math.hypot(T[i].x - T[i - 1].x, T[i].z - T[i - 1].z); if (tot > L + 0.3 * ks) { T.length = i + 1; break; } }
  const back = _sU.set(0, 0, -1).transformDirection(ms.root.matrix); const bx = back.x, bz = back.z; // 길이 짧을 땐 몸 뒤로 곧게
  let ci = 1, cacc = 0; const at = s => { let acc = cacc; for (let i = ci; i < T.length; i++) { const a = T[i - 1], b = T[i], l = Math.hypot(b.x - a.x, b.z - a.z); if (acc + l >= s && l > 1e-6) { ci = i; cacc = acc; const u = (s - acc) / l; return [a.x + (b.x - a.x) * u, a.z + (b.z - a.z) * u, (b.x - a.x) / l, (b.z - a.z) / l]; } acc += l; }
    const e0 = T[T.length - 1], r = s - acc; let dx = bx, dz = bz; if (T.length > 1) { const p = T[T.length - 2], l = Math.hypot(e0.x - p.x, e0.z - p.z); if (l > 1e-6) { dx = (e0.x - p.x) / l; dz = (e0.z - p.z) / l; } } return [e0.x + dx * r, e0.z + dz * r, dx, dz]; };
  const NB = SNK.NB, pts = S.sp, r0 = SNK.r0, UK = SNK.UK; // UK: 목 → 땅으로 내려오는 앞부분
  for (let b = 0; b < NB; b++) {
    const u = b / (NB - 1), p = pts[b] || (pts[b] = new THREE.Vector3()), rr = u < 0.4 ? r0 + ((SNK.nk ? SNK.nk.r * 1.03 : r0 * SNK.top) - r0) * Math.max(0, 1 - u / 0.16) : r0 * (1 - 0.93 * Math.pow((u - 0.4) / 0.6, 1.3));
    let cx, cy, cz; // 기는 모습(목 → 땅 → 지나온 길)
    if (u < UK) { const t = u / UK, a = 1 - t, B0 = a * a * a, B1 = 3 * a * a * t, B2 = 3 * a * t * t, B3 = t * t * t; // 목 안(0.56) → 목 밑 자른 곳 → 땅
      const Nk = SNK.nk || { x: -0.012, z: 0.12 }; cx = (B0 + B1) * Nk.x; cy = B0 * (SNK.cut + 0.12) + B1 * (SNK.cut - 0.26) + B2 * r0 + B3 * r0; cz = B0 * Nk.z + B1 * (Nk.z + 0.02) + B2 * (Nk.z + 0.06) + B3 * -0.14; } // 목 단면 가운데에서 곧게 내려와 땅으로
    else { const s = (u - UK) / (1 - UK) * L, q = at(s), amp = SNK.A * ks * Math.min(1, s / (0.35 * ks)) * (1 - 0.3 * s / L), w = Math.sin((S.dist - s) * Math.PI * 2 / (SNK.lam * ks)) * amp;
      _sv.set(q[0] - q[3] * w, 0, q[1] + q[2] * w).applyMatrix4(S.inv); cx = _sv.x; cy = Math.max(rr, r0 * 0.6); cz = _sv.z; }
    const th = -u * Math.PI * 2 * 1.9, R = 0.33 - 0.1 * u, kx = Math.sin(th) * R, kz = Math.cos(th) * R, ky = Math.max(rr, 0.4 - 0.27 * u); // 똬리 모습(풀리기 전) 나선: 줄어드는 똬리 안에 숨어 있다가 풀려 나와요
    const bl = Math.max(0, Math.min(1, S.c * 1.6 - u * 0.6)), bb = bl * bl * (3 - 2 * bl);
    p.set(kx + (cx - kx) * bb, ky + (cy - ky) * bb, kz + (cz - kz) * bb);
  }
  const side = _sS, BM = S.bm; // 배(크림색)가 늘 목에선 머리 앞, 땅에선 아래를 보게 마디마다 맞춰요
  for (let b = NB - 1; b >= 0; b--) {
    _sT.subVectors(pts[Math.min(NB - 1, b + 1)], pts[Math.max(0, b - 1)]).normalize();
    const vy = Math.min(1, Math.abs(_sT.y) * 1.4), up = _sv.set(0, 1 - vy, -vy); up.addScaledVector(_sT, -up.dot(_sT)); if (up.lengthSq() < 1e-6) up.set(0, 1, 0).addScaledVector(_sT, -_sT.y); up.normalize();
    side.crossVectors(up, _sT).normalize(); BM.makeBasis(side, up, _sT);
    const bn = S.bones[b]; bn.quaternion.setFromRotationMatrix(BM); bn.position.copy(pts[b]);
    if (b) { const sl = pts[b].distanceTo(pts[b - 1]) * (NB - 1); bn.scale.set(1, 1, Math.max(0.05, sl)); } else bn.scale.set(1, 1, Math.max(0.05, pts[1].distanceTo(pts[0]) * (NB - 1))); // 마디 사이 길이
  }
}
const EYES = {"alpaca":{"c":"#f3ede4","e":[[0.134,0.877,0.39,0.047,0.059,0.038,0.454,0.094,0.886],[-0.134,0.877,0.391,0.047,0.059,0.036,-0.44,0.098,0.892]]},"cat":{"c":"#f2cca2","e":[[0.167,0.725,0.511,0.108,0.08,0.06,0.321,0.067,0.945],[-0.167,0.725,0.511,0.108,0.08,0.053,-0.294,0.056,0.954]]},"bird":{"c":"#efd8bc","e":[[0.146,0.732,0.409,0.062,0.062,0.028,0.213,0.056,0.975],[-0.146,0.732,0.409,0.062,0.062,0.025,-0.191,0.04,0.981]]},"lizard":{"c":"#f79c56","e":[[0.19,0.666,0.474,0.146,0.132,0.102,0.349,0.173,0.921],[-0.264,0.666,0.455,0.146,0.132,0.122,-0.406,0.2,0.892]]},"bichon":{"c":"#f2eee8","e":[[0.151,0.754,0.39,0.05,0.05,0.012,0.2,0.112,0.973],[-0.149,0.754,0.391,0.05,0.05,0.012,-0.256,0.112,0.96]]},"mole":{"c":"#5b5152","e":[[0.152,0.662,0.389,0.049,0.049,0.027,0.26,0.167,0.951],[-0.151,0.661,0.39,0.049,0.049,0.032,-0.31,0.159,0.937]]},"penguin":{"c":"#feecd2","e":[[0.154,0.751,0.277,0.031,0.034,0.008,0.807,0.021,0.59],[-0.154,0.751,0.277,0.031,0.034,0.008,-0.807,0.021,0.59]],"ball":1},"fox":{"c":"#ec8d48","e":[[0.149,0.664,0.521,0.042,0.05,0.011,0.302,-0.327,0.895],[-0.149,0.664,0.521,0.042,0.05,0.011,-0.302,-0.327,0.895]],"ball":1},"wolf":{"c":"#b9ada7","e":[[0.146,0.717,0.439,0.04,0.042,0.01,0.371,-0.519,0.77],[-0.146,0.717,0.439,0.04,0.042,0.01,-0.371,-0.519,0.77]],"ball":1},"rabbit":{"c":"#fbe5c9","e":[[0.137,0.661,0.447,0.033,0.041,0.008,0.368,0.048,0.929],[-0.137,0.661,0.447,0.033,0.041,0.008,-0.368,0.048,0.929]],"ball":1},"kangaroo":{"c":"#e49b5c","e":[[0.102,0.985,0.376,0.028,0.036,0.007,0.516,0.141,0.845],[-0.102,0.985,0.376,0.028,0.036,0.007,-0.516,0.141,0.845]],"ball":1},"camel":{"c":"#e4b07b","e":[[0.16,1.102,0.538,0.033,0.043,0.008,0.562,-0.001,0.827],[-0.16,1.102,0.538,0.033,0.043,0.008,-0.562,-0.001,0.827]],"ball":1},"snake":{"c":"#b7b783","e":[[0.144,0.969,0.347,0.04,0.044,0.01,0.423,0.495,0.759],[-0.144,0.969,0.347,0.04,0.044,0.01,-0.423,0.495,0.759]],"ball":1},"turtle":{"c":"#cdcc98","e":[[0.128,0.4823,0.6048,0.0359,0.0442,0.0092,0.649,0.004,0.761],[-0.128,0.4823,0.6048,0.0359,0.0442,0.0092,-0.649,0.004,0.761]],"ball":1},"squirrel":{"c":"#7a5234","e":[[0.138,0.7412,0.4684,0.0355,0.0439,0.0094,0.37,0.009,0.929],[-0.138,0.7412,0.4684,0.0355,0.0439,0.0094,-0.37,0.009,0.929]],"ball":1}}; // 눈 자리 [x, y, 앞쪽 z, 가로 반지름, 세로 반지름, 눈 볼록한 깊이, 법선] (게임 단위)와 눈꺼풀 색
const lidGeo = new THREE.SphereGeometry(1, 14, 8), lidMats = {}, _zAx = new THREE.Vector3(0, 0, 1);
function addLids(ms, sp) { // 눈 위에 털 색 눈꺼풀을 덮어 두고, 깜박일 때만 보여요. 눈알(흰자·테두리까지) 전체를 덮는 크기
  const E = EYES[sp]; if (!E) return;
  const key = sp + (ms.mat ? ms.mat.color.getHexString() : ''), mat = lidMats[key] || (lidMats[key] = new THREE.MeshLambertMaterial({ color: new THREE.Color(E.c).multiply(ms.mat ? ms.mat.color : new THREE.Color(1, 1, 1)) })); // 눈꺼풀은 몸 색을 따라가요
  const head = ms.bones && ms.bones[1], hp = head ? head.position : new THREE.Vector3();
  if (E.ball) { // 새 캐릭터: 동그란 눈알 모델(바탕 그림의 눈은 지웠어요). 깜박이면 눈알이 위아래로 납작해지고 가는 곡선만 남아요
    ms.lids = [];
    ms.balls = E.e.map(([x, y, z, rx, ry, dp, nx, ny, nz]) => {
      const n = new THREE.Vector3(nx * 0.5, ny * 0.5, nz * 0.5 + 0.5).normalize(), g = new THREE.Group(), r = Math.max(rx, ry) * 1.2;
      const ball = new THREE.Mesh(lidGeo, eyeMat); ball.scale.set(rx * 1.2, ry * 1.2, r * 0.5); g.add(ball);
      const hl = new THREE.Mesh(lidGeo, eyeHiMat); hl.scale.setScalar(r * 0.17); hl.position.set(rx * 0.32, ry * 0.4, r * 0.4); g.add(hl); // 반짝임은 작게, 두 눈 모두 같은 쪽
      const arc = new THREE.Mesh(arcGeo, eyeMat); arc.scale.set(rx * 1.15, ry * 0.55, r * 0.3); arc.position.z = r * 0.32; arc.visible = false; g.add(arc);
      g.userData = { ball, hl, arc, sy: ry * 1.2 };
      g.quaternion.setFromUnitVectors(_zAx, n); g.position.set(x, y, z).sub(hp).addScaledVector(n, -r * 0.04);
      (head || ms.pose).add(g); return g;
    });
    return;
  }
  ms.lids = E.e.map(([x, y, z, rx, ry, dp, nx, ny, nz]) => {
    const n = new THREE.Vector3(nx * 0.4, ny * 0.4, nz * 0.4 + 0.6).normalize(), m = new THREE.Mesh(lidGeo, mat); // 앞쪽으로 조금 세워서 눈 안쪽 가장자리까지 덮게
    const rz = dp + 0.45 * Math.min(rx, ry); // 볼록한 눈알 앞까지 덮게
    const base = new THREE.Vector3(x, y, z - dp).sub(hp);
    m.quaternion.setFromUnitVectors(_zAx, n); m.userData = { base, rx: rx * 1.15, ry: ry * 1.15, rz }; m.visible = false; m.position.copy(base);
    (head || ms.pose).add(m); return m;
  });
}
const eyeMat = new THREE.MeshPhongMaterial({ color: 0x1d1512, specular: 0x444444, shininess: 60 }), eyeHiMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
const arcGeo = new THREE.TorusGeometry(1, 0.13, 5, 18, Math.PI).rotateZ(Math.PI); // 감은 눈: 아래로 둥근 가는 곡선
function blink(e, ms, now) { // 2초마다 눈 깜박, 캐릭터마다 시작을 엇갈리게
  if (!ms.lids) return;
  const ph = ((now / 1000 + e.id * 0.613) % 2), d = 0.18, f = ph < d ? Math.sin(ph / d * Math.PI) : 0;
  if (ms.balls) { for (const g of ms.balls) { const u = g.userData; u.ball.scale.y = u.sy * Math.max(0.05, 1 - f); u.hl.visible = f < 0.3 && !u.far; u.arc.visible = f > 0.65; u.ball.visible = f <= 0.65; } return; }
  for (const m of ms.lids) { const u = m.userData; m.visible = f > 0.04 && ms.pose.visible; if (!m.visible) continue;
    m.scale.set(u.rx, u.ry * Math.max(0.08, f), u.rz); m.position.copy(u.base); m.position.y += (1 - f) * u.ry * 0.75; }
}
// ---------- 뼈대 동작: 걷기, 기술 A·B, 춤 ----------
const bEnv = u => u < 0.2 ? Math.sin(u / 0.2 * Math.PI / 2) : u > 0.8 ? Math.sin((1 - u) / 0.2 * Math.PI / 2) : 1; // 기술 B 동작: 들어가고 나오는 모양
const bThrust = u => u < 0.1 || u > 0.9 ? 0 : Math.max(0, Math.sin((u - 0.1) / 0.8 * 2 * Math.PI * 2 - Math.PI / 2) * 0.5 + 0.5); // 두 번 내밀기
const RB = { head: 1, FL: 2, FR: 3, BL: 4, BR: 5, tail: 6, WL: 7, WR: 8 };
function animRig(e, ms, dt, now, dancing) {
  const sp = bsp(ms.sp), b = ms.bones, T = {}; // T[bone] = [rx, ry, rz]
  const set = (k, x = 0, y = 0, z = 0) => { T[k] = [x, y, z]; };
  const add = (k, x = 0, y = 0, z = 0) => { const t = T[k] || [0, 0, 0]; T[k] = [t[0] + x, t[1] + y, t[2] + z]; };
  const t = now / 1000 + e.id * 0.37;
  if (e.frozen) return; // 얼음: 그 자세 그대로
  // 걷기: 대각선 다리끼리 같이(앞왼+뒷오른), 새·두더지는 두 발 번갈아
  const w = ms.gait ? 0 : ms.walk || 0, walking = w > 0, sw = walking ? Math.sin(w) : 0;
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
  if (e.kickT > 0 && (ms.sp === 'wolf' || ms.sp === 'penguin')) { const u = 1 - e.kickT / 0.35, a = Math.sin(u * Math.PI); set('FL', 0); set('FR', 0); add('head', ms.sp === 'wolf' ? 0.5 * a : 0.6 * a); }
  if (e.kickT > 0 && ms.sp === 'fox') { const u = 1 - e.kickT / 0.5; add('tail', 0, 1.2 * Math.sin(u * Math.PI), 0); }
  // 기술 B (spitT, 길이는 B_DUR)
  if (e.spitT > 0 && ms.sp === 'fox') { const u = 1 - e.spitT / (e.spitD || 0.8); add('tail', 0.3, Math.sin(u * 40) * 0.9, 0); }
  if (e.spitT > 0 && ms.sp === 'wolf') { const u = 1 - e.spitT / (e.spitD || 1), env = bEnv(u); add('head', -1.0 * env); }
  if (e.spitT > 0 && ms.sp === 'penguin') { const u = 1 - e.spitT / (e.spitD || 0.5); set('WL', 0, 0, 0.8 + Math.sin(u * 25) * 0.4); set('WR', 0, 0, -0.8 - Math.sin(u * 25) * 0.4); }
  let arch = 0;
  if (e.spitT > 0) { const u = Math.min(1, 1 - e.spitT / (e.spitD || 0.4)), back = u < 0.45, a = back ? u / 0.45 : Math.sin((u - 0.45) / 0.55 * Math.PI), env = bEnv(u);
    if (sp === 'alpaca') add('head', back ? -0.45 * a : 0.55 * a); // 침: 고개 젖혔다가 퉤
    else if (sp === 'cat') { set('tail', 1.45 * env, Math.sin(now / 45) * 0.12 * env); set('FL', 0.22 * env); set('FR', 0.22 * env); set('BL', -0.25 * env); set('BR', -0.25 * env); add('head', 0.22 * env, 0, Math.sin(now / 30) * 0.05 * env); arch = 0.2 * env; } // 하악질: 꼬리를 하늘로, 등을 둥글게
    else if (sp === 'bichon') { const p = (u * 2) % 1; add('head', p < 0.35 ? -0.4 * (p / 0.35) : -0.4 + 0.65 * Math.sin((p - 0.35) / 0.65 * Math.PI)); set('FL', -0.25 * env); set('FR', -0.25 * env); add('tail', 0, Math.sin(u * 40) * 0.6); } // 짖기: 고개를 들었다가 멍 두 번
    else if (sp === 'bird') { add('head', 0.55 * bThrust(u)); set('WL', 0, 0, 0.3 * env); set('WR', 0, 0, -0.3 * env); add('tail', -0.4 * env); } // 부리쪼기: 고개를 내밀며 콕콕
    else if (sp === 'lizard') { const w = u < 0.3 ? u / 0.3 : u < 0.65 ? 1 : (1 - u) / 0.35, sw = u < 0.3 ? 0 : u < 0.65 ? (u - 0.3) / 0.35 : 1; add('head', (0.25 - 0.6 * sw) * w); set('FL', -0.3 * w, 0, 0.2 * w); set('FR', -0.3 * w, 0, -0.2 * w); } // 낼름: 고개를 숙였다가 위로 핥기
    else if (sp === 'mole') { set('FL', -1.8 * a, 0, 0.4 * a); set('FR', -1.8 * a, 0, -0.4 * a); } // 나오기: 두 팔 번쩍
  }
  // 새 캐릭터 기술 동작 (기본 몸 동작 위에 덮어써요)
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
  if (ms.sp === 'turtle') { const tgt = e.shell > 0 && e.alive ? 0 : 1; ms.shellK = (ms.shellK == null ? 1 : ms.shellK) + (tgt - (ms.shellK == null ? 1 : ms.shellK)) * Math.min(1, dt * 14);
    for (const k of ['head', 'FL', 'FR', 'BL', 'BR', 'tail']) { const bn = b[RB[k]]; if (bn) bn.scale.setScalar(Math.max(0.001, ms.shellK)); } } // 등껍질 숨기: 머리·다리·꼬리를 쏙
  if (e.ride >= 0 && e.mount) { set('FL', -0.3, 0, 0.35); set('FR', -0.3, 0, -0.35); set('BL', 0.3); set('BR', 0.3); } // 태운 등에 꼭 붙어 앉기
  if (ms.arch) { ms.arch.value += (arch - ms.arch.value) * Math.min(1, dt * 18); const hb = b[1]; if (hb) hb.position.y = hb.userData.y0 + ms.arch.value * 0.98; } // 등이 올라간 만큼 머리도 같이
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
  for (const k in RB) { const bn = b[RB[k]]; if (!bn) continue; const v = T[k] || [0, 0, 0]; const br = bn.userData.r; if (br) { br.x += (v[0] - br.x) * sm; br.y += (v[1] - br.y) * sm; br.z += (v[2] - br.z) * sm; bn.rotation.set(br.x, br.y, br.z); continue; } bn.rotation.x += (v[0] - bn.rotation.x) * sm; bn.rotation.y += (v[1] - bn.rotation.y) * sm; bn.rotation.z += (v[2] - bn.rotation.z) * sm; }
}
// 고른 색은 몸에만: 눈알(흰자·눈동자·반짝이)은 tintMap이 0인 곳이라 원래 색 그대로
function tintEyes(mat, tintMap) {
  mat.userData.tintMap = { value: tintMap }; mat.userData.arch = { value: 0 };
  mat.onBeforeCompile = sh => {
    sh.uniforms.tintMap = mat.userData.tintMap; sh.uniforms.uArch = mat.userData.arch;
    // 하악질 때 등 굽히기: 몸통(뼈 0)에 붙은 점만, 몸 가운데가 가장 높게, 배보다 등이 더
    sh.vertexShader = 'uniform float uArch;\n' + sh.vertexShader.replace('#include <skinning_vertex>', '#include <skinning_vertex>\n#ifdef USE_SKINNING\n  { float w0 = dot( skinWeight, vec4( equal( skinIndex, vec4( 0.0 ) ) ) + vec4( equal( skinIndex, vec4( 9.0 ) ) ) ); float fz = max( 0.0, 1.0 - pow( ( transformed.z - 0.06 ) / 0.5, 2.0 ) ); transformed.y += uArch * w0 * fz * clamp( ( transformed.y - 0.12 ) / 0.25, 0.0, 1.0 ); }\n#endif');
    sh.fragmentShader = 'uniform sampler2D tintMap;\n' + sh.fragmentShader.replace('vec4 diffuseColor = vec4( diffuse, opacity );', 'vec4 diffuseColor = vec4( mix( vec3( 1.0 ), diffuse, texture2D( tintMap, vUv ).r ), opacity );');
  };
  mat.customProgramCacheKey = () => 'tintEyes';
}
const _lodList = [];
const farGeos = {};
function farGeo(ms) { // 아주 가벼운 모양: lo 모양의 점·뼈 무게를 그대로 쓰고 삼각형 목록만 줄인 것(뱀·특별 모양은 빼요)
  const sp = ms.sp; if (!sp || sp === 'snake' || !window.OXLod2 || !OXLod2[sp] || !models[sp] || MODEL_SPECS[sp].noLo) return null;
  if (farGeos[sp] !== undefined) return farGeos[sp]; let g = null;
  try { const lo = models[sp].lo, b = atob(OXLod2[sp][1]), u8 = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u8[i] = b.charCodeAt(i);
    const ix = new Uint16Array(u8.buffer), nv = lo.attributes.position.count; let ok = ix.length === OXLod2[sp][0] && OXLod2[sp][2] === nv; for (let i = 0; ok && i < ix.length; i++) if (ix[i] >= nv) ok = false;
    if (ok) { g = new THREE.BufferGeometry(); for (const k in lo.attributes) g.setAttribute(k, lo.attributes[k]); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.boundingSphere = lo.boundingSphere; } } catch (e) { g = null; }
  return (farGeos[sp] = g);
}
function modelLod() { // 먼 캐릭터는 아주 가벼운 모양, 눈 반짝임·눈알도 거리에 따라 빼요(그리기 횟수 줄이기). 카메라에 가장 가까운 알파카 HI_MAX마리만 자세한 모양, 나머지는 가벼운 모양
  _lodList.length = 0;
  for (const e of ents) { // 뼈대 없는 모델은 몸을 기울이면(뒷발차기·펀치·댄스·비틀) 발끝이 땅에 들어가서, 바닥 아래로 안 가게 살짝 들어 올려요
    const ms = e.mesh; if (!ms || !ms.model) continue; const p = ms.pose, rx = p.rotation.x, rz = p.rotation.z;
    const low = p.position.y - ms.half[0] * Math.abs(Math.sin(rz)) * Math.cos(rx) - ms.half[1] * Math.abs(Math.sin(rx));
    if (low < 0) p.position.y -= low;
  }
  for (const e of ents) { const ms = e.mesh; if (ms && ms.model) { ms.camD = ms.root.visible ? camera.position.distanceToSquared(ms.root.position) : Infinity; _lodList.push(ms); } }
  if (!_lodList.length) return;
  _lodList.sort((a, b) => a.camD - b.camD);
  for (let i = 0; i < _lodList.length; i++) { const ms = _lodList[i], hi = i < HI_MAX && ms.camD < 900, acc = i < ACC_NEAR || phase === 'lobby'; ms.hi.visible = hi; ms.lo.visible = !hi; if (!hi) { if (!ms.loG) ms.loG = ms.lo.geometry; const fg = i >= MID_MAX ? farGeo(ms) : null, want = fg || ms.loG; if (ms.lo.geometry !== want) ms.lo.geometry = want; } if (ms.balls) { const far = i >= MID_MAX, gone = i >= EYE_MAX; for (const b of ms.balls) { const u = b.userData; if (u.far !== far) { u.far = far; if (far) u.hl.visible = false; } b.visible = !gone; } } if (ms.hat) ms.hat.visible = acc; if (ms.gl) ms.gl.visible = acc; if (ms.ti) ms.ti.visible = acc; } // 먼 캐릭터는 모자·안경·넥타이를 그리지 않아요
}
const _accV = new Map();
function accVerts(ms, key) { // 몸 표면 점(포즈 좌표, 거칠게 추림). 캐릭터마다 한 번만 재요
  if (_accV.has(key)) return _accV.get(key);
  const P = []; const v = new THREE.Vector3(), hv = ms.hi ? ms.hi.visible : true; if (ms.hi) ms.hi.visible = true; // 먼 캐릭터라 가벼운 모양을 보이는 중이어도 자세한 모양으로 재요
  try {
    ms.root.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(ms.pose.matrixWorld).invert();
    (ms.hi || ms.root).traverseVisible(o => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const pos = o.geometry.attributes.position, sk = o.isSkinnedMesh && o.boneTransform, step = pos.count > 40000 ? 3 : 2;
      for (let i = 0; i < pos.count; i += step) { v.fromBufferAttribute(pos, i); if (sk) o.boneTransform(i, v); v.applyMatrix4(o.matrixWorld).applyMatrix4(inv); P.push(v.x, v.y, v.z); }
    });
  } catch (e) {}
  if (ms.hi) ms.hi.visible = hv;
  const A = new Float32Array(P); if (A.length) _accV.set(key, A); return A; // 비었으면 다음에 다시 재요
}
function hatFit(ms) { // 머리 너비에 맞춘 크기, 머리 위 자리, 귀가 있으면 귀 앞으로
  const key = Object.keys(SPECIES_GEO).find(x => SPECIES_GEO[x] === ms.G) || 'x';
  if (ms.G._hatFit) return ms.G._hatFit;
  const A = accVerts(ms, key), hz = ms.G.hat[1], n = A.length / 3;
  if (!n) return { y: ms.G.hat[0], z: hz, s: 1, tilt: 0, earZ: null, earIn: 9 }; // 못 쟀으면 다음에 다시
  const topAt = (z, dz = 0.05) => { let t = -9; for (let i = 0; i < n; i++) if (Math.abs(A[i * 3]) < 0.045 && Math.abs(A[i * 3 + 2] - z) < dz) t = Math.max(t, A[i * 3 + 1]); return t; };
  const top = topAt(hz, 0.06); let hw = 0; for (let i = 0; i < n; i++) if (Math.abs(A[i * 3 + 1] - (top - 0.12)) < 0.02 && Math.abs(A[i * 3 + 2] - hz) < 0.25) hw = Math.max(hw, Math.abs(A[i * 3]));
  let earIn = 9, ez1 = -9, et = -9, eo = 0; if (!ms.G.noEars) for (let i = 0; i < n; i++) if (A[i * 3 + 1] > top + 0.04 && Math.abs(A[i * 3 + 2] - hz) < 0.3) { earIn = Math.min(earIn, Math.abs(A[i * 3])); ez1 = Math.max(ez1, A[i * 3 + 2]); et = Math.max(et, A[i * 3 + 1]); eo = Math.max(eo, Math.abs(A[i * 3])); }
  let earR = 0; if (!ms.G.noEars && ez1 > -9) for (let i = 0; i < n; i++) if (A[i * 3 + 1] > top - 0.03 && Math.abs(A[i * 3]) > hw * 0.5 && Math.abs(A[i * 3 + 2] - hz) < 0.3) earR = Math.max(earR, Math.hypot(A[i * 3], A[i * 3 + 2] - hz)); // 모자 가운데에서 가장 먼 귀 끝(뿌리 포함)
  let zf = -9; for (let i = 0; i < n; i++) if (Math.abs(A[i * 3]) < 0.05 && A[i * 3 + 1] > top - 0.2) zf = Math.max(zf, A[i * 3 + 2]); // 이마 앞 끝
  return (ms.G._hatFit = { y: top, z: hz, s: Math.max(0.9, Math.min(2.2, hw * 4.7)), hw, tilt: 0, earZ: ez1 > -9 ? ez1 : null, earIn, earTop: et, earOut: eo, earR, zf, topAt });
}
function setHat(e, id) {
  e.hatId = id;
  const ms = e.mesh, head = ms.bones && ms.bones[1];
  if (ms.hat) { ms.hat.parent && ms.hat.parent.remove(ms.hat); ms.hat = null; } ms.hatTop = 0;
  if (id && id !== 'none') {
    const F = hatFit(ms); let h = hatMesh(id); const M = h.userData.meta || { cr: 0.17, ch: 0.12, R: 0.2, H: 0.2 }; let s = F.hw ? Math.max(0.55, Math.min(2.4, F.hw * 0.75 / M.cr)) : F.s, z = F.z, y = F.y, tilt = 0, sy = 1;
    if (M.wrap && F.hw) { s = Math.max(0.55, Math.min(2.6, F.hw * 1.02 / M.cr)); y = F.y - (M.sink != null ? M.sink : M.cr * 0.14) * s; }
    const r = M.R * s, shortEar = F.earZ != null && F.earTop - F.y < 0.2 && !ms.G.longEars;
    if (shortEar && !M.open && !M.side) { // 귀가 짧으면(알파카·고양이·여우·늑대·다람쥐) 모자는 머리 크기 그대로 얹고 귀는 모자 밖으로 나오게
      if (!M.wrap) y = F.y - 0.015; sy = Math.max(0.62, Math.min(1, (F.earTop - 0.06 - y) / (M.ch * s)));
    } else if (F.earZ != null && F.earIn < r * 0.85 + 0.01 && F.topAt && !M.side) { // 귀가 길면(토끼·캥거루) 귀 사이가 아니라 귀 앞 이마 위에, 이마 기울기만큼 숙여요
      z = Math.min(F.earZ + Math.min(r, M.cr * s) * 0.8 + 0.01, F.zf - 0.06); if (ms.G.longEars) for (let zz = F.earZ; zz < F.zf - 0.02; zz += 0.01) if (F.topAt(zz, 0.02) < F.y - 0.08) { z = zz + 0.015; break; }
      y = F.topAt(z, 0.04); const y2 = F.topAt(z + 0.06, 0.03); tilt = Math.max(0, Math.min(0.3, Math.atan2(y - y2, 0.06)));
    }
    y -= M.wrap ? 0 : 0.028 * s; { const E = EYES[ms.sp || e.sp]; if (E && !M.side && !M.noEye) { const et = Math.max(...E.e.map(x => x[1] + Math.max(x[3], x[4]))); if (h.userData.frontLow == null) { let lo = 0; h.updateMatrixWorld(true); const v = new THREE.Vector3(); h.traverse(o => { if (!o.isMesh) return; const p = o.geometry.attributes.position; for (let q = 0; q < p.count; q += 3) { v.fromBufferAttribute(p, q).applyMatrix4(o.matrixWorld); if (v.z > M.cr * 0.6 && Math.abs(v.x) < M.cr * 0.8 && v.y > -0.1) lo = Math.min(lo, v.y); } }); h.userData.frontLow = lo; } y = Math.max(y, et + 0.035 - h.userData.frontLow * s * sy + 0.012 * s, et + 0.02 + (M.low || 0.04) * s * 0.5); } } // 감싸는 모자도 눈은 가리지 않게
    y += ms.G.hatUp || 0; h.scale.set(s, s * sy, s); h.rotation.x = tilt - (M.back || 0); h.position.set(0, y - 0.012 * s, z); // 야구모자는 살짝 뒤로 젖혀 챙이 눈을 덮지 않게
    ms.hatTop = y + M.H * s * sy + 0.12; // 이름표 높이
    if (head) { h.position.sub(head.position).y -= 0.015; head.add(h); } else ms.pose.add(h); ms.hat = h;
  }
  setAcc(e);
}
// 선글라스·나비넥타이: 눈 높이(face y)와 목 높이(neck y)는 캐릭터마다 정하고, 앞쪽 거리는 모델 표면을 재서 맞춰요
const ACC_POS = {
  alpaca3d: { face: [0.96, 1.05], neck: [0.7, 1.1] }, cat3d: { face: [0.74, 1.05], neck: [0.47, 1] },
  bichon3d: { face: [0.8, 1.05], neck: [0.5, 1] }, bird3d: { face: [0.8, 1.1], neck: [0.5, 0.9] },
  lizard3d: { face: [0.71, 1.6], neck: [0.37, 0.85] }, mole3d: { face: [0.74, 0.95], neck: [0.5, 0.95] },
};
const _accZ = new Map(), _v1 = new THREE.Vector3();
function accFront(ms, y, key) { // 정면에서 그 높이(가운데 ±0.06)의 몸 표면 앞쪽 끝(포즈 좌표). 뼈대 모델도 실제 모양대로 재요
  const k = key + ':' + y; if (_accZ.has(k)) return _accZ.get(k);
  let z = null;
  try {
    ms.root.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(ms.pose.matrixWorld).invert();
    (ms.hi || ms.root).traverseVisible(o => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const pos = o.geometry.attributes.position, sk = o.isSkinnedMesh && o.boneTransform, step = pos.count > 40000 ? 2 : 1;
      for (let i = 0; i < pos.count; i += step) {
        _v1.fromBufferAttribute(pos, i); if (sk) o.boneTransform(i, _v1);
        _v1.applyMatrix4(o.matrixWorld).applyMatrix4(inv);
        if (Math.abs(_v1.x) < 0.06 && Math.abs(_v1.y - y) < 0.035 && (z === null || _v1.z > z)) z = _v1.z;
      }
    });
  } catch (e) { z = null; }
  if (z != null) _accZ.set(k, z); return z;
}
function accPos(ms) {
  const k = Object.keys(SPECIES_GEO).find(x => SPECIES_GEO[x] === ms.G) || 'x', d = ACC_POS[k], Gh = ms.G.head || [1, 0.3];
  const fy = d ? d.face[0] : Gh[0] - 0.02, ny = d ? d.neck[0] : (ms.G.mouth || Gh[0] - 0.3) - 0.2;
  const fz = accFront(ms, fy, k), nz = accFront(ms, ny, k);
  return { face: [fy, fz != null ? fz + 0.015 : Gh[1] + 0.16, d ? d.face[1] : 1], neck: [ny, nz != null ? nz + 0.01 : Gh[1] + 0.02, d ? d.neck[1] : 1] };
}
const shapeGeo = (pts, s) => { const sh = new THREE.Shape(); pts.forEach(([x, y], i) => i ? sh.lineTo(x * s, y * s) : sh.moveTo(x * s, y * s)); return new THREE.ShapeGeometry(sh); };
const STAR_PTS = Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.45 : 1; return [Math.cos(a) * r, Math.sin(a) * r]; });
const HEART_PTS = Array.from({ length: 28 }, (_, i) => { const t = i / 28 * Math.PI * 2; return [16 * Math.sin(t) ** 3 / 17, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17]; });
function glassesMesh(id) { return glassesMesh2(id, { k: 0.088, y: 0, z: 0, bz: 0.02, yaw: 0 }); } // 눈 자리를 모르는 모델용
function frontIn(A, f) { let z = -9; for (let i = 0, n = A.length / 3; i < n; i++) if (f(A[i * 3], A[i * 3 + 1])) z = Math.max(z, A[i * 3 + 2]); return z; }
function glassesFit(ms, sp) { // 한 가지 기본형(동그란 렌즈·코다리·코받침·안경다리)을 비율 그대로 두고 크기만: 두 렌즈 가운데가 두 눈에 오게
  if (ms.G._glFit) return ms.G._glFit; const E = EYES[sp]; if (!E) return null;
  const key = Object.keys(SPECIES_GEO).find(x => SPECIES_GEO[x] === ms.G) || 'x', A = accVerts(ms, key);
  const ex = (Math.abs(E.e[0][0]) + Math.abs(E.e[1][0])) / 2, ey = (E.e[0][1] + E.e[1][1]) / 2, er = Math.max(...E.e.map(x => Math.max(x[3], x[4])));
  const k = Math.max(ex, er * 1.08 / GL_LR) * ((GL_ADJ[sp] || {}).k || 1); // 크기 하나: 렌즈 사이가 눈 사이, 렌즈가 눈을 다 덮게
  const ez = Math.max(...E.e.map(x => x[2] + Math.max(x[3], x[4]) * 0.5));
  const ring = frontIn(A, (px, py) => Math.abs(Math.abs(px) - k) < k * GL_LR && Math.abs(py - ey) < k * GL_LR * 0.9); // 렌즈 뒤 얼굴(눈 둘레)
  const wrap = GL_WRAP[sp]; // 눈이 옆에 붙은 얼굴: 렌즈는 눈 앞에, 코다리만 주둥이 위로
  const z = wrap ? ez + 0.014 * k / 0.15 + (wrap.z || 0) : Math.max(ez, Math.min(ring, ez + k * 0.25)) + 0.012 * k / 0.15; // 얼굴에 붙여요
  const nose = frontIn(A, (px, py) => Math.abs(px) < k * 0.2 && Math.abs(py - (ey + k * 0.25)) < k * 0.15); // 코다리 자리의 코·부리 앞 끝
  const yaw = Math.max(-0.6, Math.min(0.6, Math.atan2(E.e[0][6], E.e[0][8]) * (wrap ? wrap.yk || 1 : 0.45)));
  const za = GL_ADJ[sp] && GL_ADJ[sp].z != null ? Math.min(z, ez + GL_ADJ[sp].z) : z; return (ms.G._glFit = { k, y: ey + (za - ez) * 0.45, z: za, bz: Math.max(za, nose + 0.015), yaw: Math.abs(yaw) });
}
const GL_WRAP = { snake: { yk: 0.45, z: 0.012 } }, GL_ADJ = { squirrel: { k: 0.9, z: 0.01 } }; // 기본형 그대로(같은 기울기), 렌즈만 눈 앞으로 당기고 코다리는 주둥이 위로
const GL_LR = 0.78; // 렌즈 반지름 / 두 렌즈 가운데 사이의 반
// ---------- 상점 물건 3D (안경 33·모자 30·나비넥타이 15): 한 번 만든 모양은 캐릭터마다 복사해 써요 ----------
const _patC = {};
function pat(kind, a, b) { // 무늬 그림(캔버스): 한 번만 만들어 함께 써요
  const key = kind + a + b; if (_patC[key]) return _patC[key];
  if (kind === 'img') { const T = new THREE.TextureLoader().load('items/tex/' + a + '.jpg?v=' + BUILD.replace(/\D/g, '')); T.wrapS = T.wrapT = THREE.MirroredRepeatWrapping; T.repeat.set(4, 3); if (!T.image) { const c0 = document.createElement('canvas'); c0.width = c0.height = 4; const x0 = c0.getContext('2d'); x0.fillStyle = '#c8c4bc'; x0.fillRect(0, 0, 4, 4); T.image = c0; T.needsUpdate = true; } return (_patC[key] = T); } // jeong이 준 그림에서 잘라 낸 무늬
  const T = tex(128, 128, (c, w, h) => {
    const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
    const fill = (col) => { c.fillStyle = col; c.fillRect(0, 0, w, h); };
    if (kind === 'tort') { fill('#5a3318'); for (let i = 0; i < 60; i++) { c.fillStyle = ['#2a150a', '#8a5a2a', '#c08a48', '#3b1e0e'][i % 4]; c.beginPath(); c.ellipse(rnd() * w, rnd() * h, 4 + rnd() * 12, 3 + rnd() * 8, rnd() * 3, 0, 7); c.fill(); } }
    else if (kind === 'grad') { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, 0, w, h); }
    else if (kind === 'straw') { fill(a); for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) { c.fillStyle = ((x + y) / 4) % 2 ? 'rgba(120,90,40,.16)' : 'rgba(255,255,255,.18)'; c.fillRect(x, y, 4, 2); } }
    else if (kind === 'cable') { fill(a); for (let x = 16; x < w; x += 32) { for (let y = -16; y < h + 16; y += 16) for (const sd of [-1, 1]) { const g2 = c.createLinearGradient(x - 8, 0, x + 8, 0); g2.addColorStop(0, 'rgba(0,0,0,.28)'); g2.addColorStop(0.5, 'rgba(255,255,255,.22)'); g2.addColorStop(1, 'rgba(0,0,0,.28)'); c.strokeStyle = g2; c.lineWidth = 6; c.beginPath(); c.moveTo(x - 6 * sd, y); c.bezierCurveTo(x - 6 * sd, y + 6, x + 6 * sd, y + 10, x + 6 * sd, y + 16); c.stroke(); } c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(x - 13, 0, 2, h); c.fillRect(x + 11, 0, 2, h); } } // 도톰한 꼬임 줄
    else if (kind === 'knit') { fill(a); c.fillStyle = 'rgba(0,0,0,.08)'; for (let x = 0; x < w; x += 8) c.fillRect(x, 0, 3, h); }
    else if (kind === 'rib') { fill(a); c.fillStyle = 'rgba(0,0,0,.16)'; for (let x = 0; x < w; x += 6) c.fillRect(x, 0, 2, h); }
    else if (kind === 'hound') { fill('#cfcfcf'); c.fillStyle = '#2d2d2d'; for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) if (((x + y) / 8) % 2) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + 8, y + 3); c.lineTo(x + 5, y + 8); c.fill(); } c.strokeStyle = 'rgba(40,40,40,.5)'; c.lineWidth = 2; for (let x = 0; x < w; x += 32) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); c.beginPath(); c.moveTo(0, x); c.lineTo(w, x); c.stroke(); } }
    else if (kind === 'plaid') { const [bg, l1, l2] = a; fill(bg); c.globalAlpha = 0.55; c.fillStyle = l1; for (let x = 0; x < w; x += 32) { c.fillRect(x, 0, 10, h); c.fillRect(0, x, w, 10); } c.fillStyle = l2; for (let x = 18; x < w; x += 32) { c.fillRect(x, 0, 3, h); c.fillRect(0, x, w, 3); } c.globalAlpha = 1; }
    else if (kind === 'gingham') { fill(b); c.globalAlpha = 0.6; c.fillStyle = a; for (let x = 0; x < w; x += 16) { c.fillRect(x, 0, 8, h); c.fillRect(0, x, w, 8); } c.globalAlpha = 1; }
    else if (kind === 'floral' || kind === 'leaf' || kind === 'floralPeach') { fill(a); for (let i = 0; i < 14; i++) { const x = rnd() * w, y = rnd() * h; c.fillStyle = b; if (kind === 'leaf') { c.beginPath(); c.ellipse(x, y, 16, 6, rnd() * 3, 0, 7); c.fill(); } else for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(x + Math.cos(k * 1.26) * 5, y + Math.sin(k * 1.26) * 5, 4, 0, 7); c.fill(); } } }
    else if (kind === 'marble') { fill(a[0]); for (let i = 0; i < 18; i++) { c.strokeStyle = a[i % a.length]; c.lineWidth = 10 + rnd() * 14; c.beginPath(); const y = rnd() * h; c.moveTo(-10, y); c.bezierCurveTo(40, y - 40 + rnd() * 80, 90, y - 40 + rnd() * 80, w + 10, y + rnd() * 30 - 15); c.stroke(); } }
    else if (kind === 'mesh') { fill(a); c.fillStyle = 'rgba(255,255,255,.22)'; for (let y = 0; y < h; y += 6) for (let x = (y / 6) % 2 * 3; x < w; x += 6) { c.beginPath(); c.arc(x, y, 1.6, 0, 7); c.fill(); } }
    else if (kind === 'lace') { c.clearRect(0, 0, w, h); c.fillStyle = a; for (let y = 0; y < h; y += 16) for (let x = (y / 16) % 2 * 8; x < w; x += 16) { c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill(); } c.globalCompositeOperation = 'destination-out'; for (let y = 0; y < h; y += 16) for (let x = (y / 16) % 2 * 8; x < w; x += 16) { c.beginPath(); c.arc(x, y, 3, 0, 7); c.fill(); } c.globalCompositeOperation = 'source-over'; }
    else if (kind === 'veil') { c.clearRect(0, 0, w, h); c.strokeStyle = 'rgba(240,240,250,.7)'; c.lineWidth = 1; for (let x = -h; x < w; x += 10) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + h, h); c.stroke(); c.beginPath(); c.moveTo(x + h, 0); c.lineTo(x, h); c.stroke(); } }
    else if (kind === 'fur') { fill(a); for (let i = 0; i < 400; i++) { c.strokeStyle = rnd() < 0.5 ? 'rgba(255,255,255,.22)' : 'rgba(0,0,0,.16)'; c.lineWidth = 1.5; const x = rnd() * w, y = rnd() * h; c.beginPath(); c.moveTo(x, y); c.lineTo(x + rnd() * 6 - 3, y + 6); c.stroke(); } }
    else if (kind === 'velvet') { fill(a); for (let i = 0; i < 500; i++) { c.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.08)'; c.fillRect(rnd() * w, rnd() * h, 2, 2); } }
    else if (kind === 'dots' || kind === 'stars' || kind === 'hearts') { fill(a); c.fillStyle = b; for (let y = 10; y < h; y += 28) for (let x = (y / 28 | 0) % 2 * 14 + 8; x < w; x += 28) { if (kind === 'dots') { c.beginPath(); c.arc(x, y, 4.5, 0, 7); c.fill(); } else { c.beginPath(); const P = kind === 'stars' ? STAR_PTS : HEART_PTS; P.forEach(([px, py], i) => (i ? c.lineTo : c.moveTo).call(c, x + px * 8, y - py * 8)); c.fill(); } } }
    else if (kind === 'stripes') { fill(a); c.fillStyle = b; for (let y = 6; y < h; y += 40) { c.fillRect(0, y, w, 7); c.fillRect(0, y + 13, w, 5); } }
    else if (kind === 'diag') { fill(b); c.fillStyle = a; for (let x = -h; x < w; x += 36) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 18, 0); c.lineTo(x + 18 + h, h); c.lineTo(x + h, h); c.fill(); } }
    else if (kind === 'rainbow') { ['#f7a8b8', '#f9c78e', '#f6e58d', '#a8e0b0', '#9fd0f0', '#c3a8ea'].forEach((col, i) => { c.fillStyle = col; c.fillRect(0, i * h / 6, w, h / 6 + 1); }); }
    else if (kind === 'galaxy') { const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#3b4fd0'); g.addColorStop(0.5, '#6a3fc0'); g.addColorStop(1, '#2e2a8a'); c.fillStyle = g; c.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { c.fillStyle = 'rgba(255,255,255,' + (0.3 + rnd() * 0.7) + ')'; c.fillRect(rnd() * w, rnd() * h, 1.5, 1.5); } c.fillStyle = '#f2c94c'; for (let i = 0; i < 5; i++) { const x = 15 + rnd() * 98, y = 15 + rnd() * 98; c.beginPath(); for (let k = 0; k < 8; k++) { const r = k % 2 ? 2 : 8, an = k * Math.PI / 4; (k ? c.lineTo : c.moveTo).call(c, x + Math.cos(an) * r, y + Math.sin(an) * r); } c.fill(); } }
    else if (kind === 'plaidT') { fill(a); c.globalAlpha = 0.55; c.fillStyle = b; for (let x = 0; x < w; x += 32) { c.fillRect(x, 0, 12, h); c.fillRect(0, x, w, 12); } c.fillStyle = '#b8402a'; for (let x = 20; x < w; x += 32) { c.fillRect(x, 0, 3, h); c.fillRect(0, x, w, 3); } c.globalAlpha = 1; }
    else fill(a || '#ffffff');
  });
  T.wrapS = T.wrapT = THREE.RepeatWrapping; _patC[key] = T; return T;
}
const PATS = { cable: ['cable'], knit: ['knit'], hound: ['img', 'hm7'], straw: ['straw'], floral: ['img', 'hw1'], floralPeach: ['floralPeach', '#f2a98e', '#fbe9dc'], leaf: ['img', 'hw4'],
  plaidM: ['plaid', ['#8a6a4e', '#2f3d5c', '#a3402f']], plaidW: ['plaid', ['#f4eedc', '#9bb3d9', '#d9c7a5']], plaidB: ['plaid', ['#e6dccb', '#b6a58e', '#ffffff']],
  marble1: ['marble', ['#f2c4b7', '#b9d7e8', '#f0dca0', '#c9b6e2']], marble2: ['img', 'hw9'], marble3: ['marble', ['#bfe6dc', '#f6cdb4', '#f4efe2', '#9ad3c6']] };
function itemMat(color, p, rep = 1, extra) { // 몸통 재료: 단색 또는 무늬
  if (!p && !extra && color && new THREE.Color(color).getHSL({}).l < 0.1) return new THREE.MeshPhongMaterial({ color: '#2b2b2e', shininess: 22, specular: '#5a5a60' });
  const o = Object.assign({ color: p ? '#ffffff' : color }, extra || {});
  if (p) { const P = PATS[p] || [p, color]; const T = pat(P[0], P[1] !== undefined ? P[1] : color, P[2]); o.map = rep === 1 ? T : (() => { const t2 = T.clone(); t2.needsUpdate = true; t2.repeat.set(...(Array.isArray(rep) ? rep : [rep, rep])); return t2; })(); if (p === 'straw' || p === 'knit' || p === 'cable') { o.color = '#ffffff'; o.map = rep === 1 ? pat(P[0], color) : o.map; } }
  return new THREE.MeshLambertMaterial(o);
}
const lathe = (pts, m, seg = 28, sm) => new THREE.Mesh(new THREE.LatheGeometry(sm ? new THREE.SplineCurve(pts.slice().reverse().map(([r, y]) => new THREE.Vector2(r, y))).getPoints(32) : pts.slice().reverse().map(([r, y]) => new THREE.Vector2(r, y)), Math.max(seg, 64)), m); // 아래에서 위로 이어야 바깥 면이 보여요
function brim(r0, r1, m, curl = 0, droop = 0, front = 0, lip = 0) { // 챙: 평평한 고리. curl은 양옆이 위로, droop는 바깥이 아래로, front는 앞이 아래로
  const g = new THREE.RingGeometry(r0, r1, 72, 4); g.rotateX(-Math.PI / 2); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), u = Math.max(0, (r - r0) / (r1 - r0)); p.setY(i, lip * Math.max(0, (u - 0.72) / 0.28) ** 2 + curl * (r1 - r0) * u * u * (x * x) / (r * r + 1e-9) - droop * u * u - front * u * Math.max(0, z / (r + 1e-9))); }
  g.computeVertexNormals(); const M = m.clone(); M.side = THREE.DoubleSide; const B = new THREE.Mesh(g, M); B.userData.brim = r0; return B;
}
const uvs = (o, sx, sy) => { const a = o.geometry.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * sx, a.getY(i) * sy); return o; }; // 무늬가 늘어나지 않게 칸 크기를 맞춰요
const sph = (r, m, sx = 1, sy = 1, sz = 1) => { const s = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 24), m); s.scale.set(sx, sy, sz); return s; };
const band = (r, h, m, y) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 48, 1, true), m.clone()); b.material.side = THREE.DoubleSide; b.position.y = y; return b; };
function capVisor(m, r = 0.18, L = 0.16, a = 1.15) { // 야구모자 챙: 앞쪽에만, 앞으로 길고 살짝 아래로 굽어요
  const sh = new THREE.Shape(), N = 24;
  for (let i = 0; i <= N; i++) { const t = -a + 2 * a * i / N; const p = [Math.sin(t) * r * 0.97, Math.cos(t) * r * 0.97]; i ? sh.lineTo(p[0], p[1]) : sh.moveTo(p[0], p[1]); }
  for (let i = N; i >= 0; i--) { const t = -a + 2 * a * i / N, u = 1 - (t / a) ** 2; sh.lineTo(Math.sin(t) * (r + L * 0.35 * u), Math.cos(t) * r + L * Math.pow(Math.max(0, u), 0.55)); }
  const g = new THREE.ShapeGeometry(sh, 4); g.rotateX(Math.PI / 2); const p = g.attributes.position; // 모양 y가 앞(+z)으로
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), f = Math.max(0, z - r * 0.8); p.setZ(i, z); p.setY(i, -0.9 * f * f - 1.5 * x * x * Math.min(1, f / 0.04)); } // 챙이 앞으로 휘어요
  g.computeVertexNormals(); const M = m.clone(); M.side = THREE.DoubleSide; return new THREE.Mesh(g, M);
}
// 모자 하나: 머리 꼭대기(y 0)에 얹는 모양. cr·ch는 귀를 감쌀 때 쓰는 모자 통의 반지름·높이, R은 가장 넓은 반지름, H는 높이, open은 위가 열려 귀가 나와도 되는 모자
function hatBuild(d) {
  const g = new THREE.Group(), m = itemMat(d.c || '#ffffff', d.p), meta = { cr: 0.17, ch: 0.12, R: 0.2, H: 0.2 };
  const add = (...o) => { g.add(...o); return o[0]; };
  switch (d.b) {
    case 'cap': { const CP = [[0, 0.205], [0.06, 0.2], [0.11, 0.185], [0.148, 0.155], [0.172, 0.105], [0.182, 0.04], [0.183, -0.03]], lp = (pts, mm, ps, pl) => new THREE.Mesh(new THREE.LatheGeometry(pts.slice().reverse().map(([r, y]) => new THREE.Vector2(r, y)), 36, ps, pl), mm); // 높은 여섯 쪽 몸통
      if (d.mesh) { add(lp(CP, m, -Math.PI / 2, Math.PI)); const mc = document.createElement('canvas'); mc.width = mc.height = 64; const x = mc.getContext('2d'); x.fillStyle = d.c; for (let k = 0; k < 64; k += 8) { x.fillRect(k, 0, 3, 64); x.fillRect(0, k, 64, 3); } const mt = new THREE.CanvasTexture(mc); mt.wrapS = mt.wrapT = THREE.RepeatWrapping; mt.repeat.set(14, 6); const mm = new THREE.MeshLambertMaterial({ map: mt, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide }); add(lp(CP, mm, Math.PI / 2, Math.PI)); } // 뒤쪽 망사에 구멍
      else add(uvs(lp(CP, m, 0, Math.PI * 2), 1, 0.42)); // 무늬가 옆으로 늘어나지 않게
      const sm = lam(new THREE.Color(d.p ? '#ffffff' : d.c || '#888').multiplyScalar(d.p ? 0.8 : 0.78)); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3, pts = CP.slice(0, -1).map(([r, y]) => new THREE.Vector3(Math.sin(a) * (r + 0.0012), y + 0.001, Math.cos(a) * (r + 0.0012))); add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 18, 0.0018, 4), sm)); } // 바느질 선
      add(capVisor(itemMat(d.vc || d.c, d.vp || (d.vc ? null : d.p)), 0.183, 0.15)).position.y = -0.028; const bt = sph(0.02, m); bt.position.y = 0.205; add(bt); Object.assign(meta, { cr: 0.18, ch: 0.15, R: 0.38, H: 0.21 }); break; }
    case 'fedora': case 'panama': { const cm = lathe([[0, 0.23], [0.05, 0.24], [0.12, 0.235], [0.15, 0.2], [0.16, 0.1], [0.165, 0], [0.165, -0.02]], m); const p = cm.geometry.attributes.position; // 통 윗부분 가운데 눌린 골과 앞쪽 꼬집은 모양
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), u = Math.max(0, (y - 0.11) / 0.13); p.setY(i, y - 0.05 * u * Math.exp(-((x / 0.045) ** 2)) * (1 - 0.4 * Math.max(0, -z / 0.16))); if (z > 0) p.setX(i, x * (1 - 0.32 * u * Math.min(1, z / 0.12))); }
      cm.geometry.computeVertexNormals(); add(cm); add(band(0.168, 0.045, lam(d.band || '#333'), 0.03)); add(brim(0.16, 0.3, m, 0, 0.0, 0.04, 0.02)); Object.assign(meta, { cr: 0.165, ch: 0.23, R: 0.3, H: 0.26 }); break; }
    case 'visor': { add(uvs(band(0.175, 0.1, d.bandp ? itemMat('#ffffff', d.bandp) : m, 0.02), 9, 1)); add(capVisor(m, 0.178, 0.22, 1.4)).position.y = -0.022; Object.assign(meta, { cr: 0.175, ch: 0.07, R: 0.4, H: 0.08, open: 1 }); break; }
    case 'bucket': { add(uvs(lathe([[0, 0.14], [0.12, 0.145], [0.155, 0.12], [0.165, 0], [0.165, -0.02]], m), 1, 0.4)); if (!d.p) for (const y of [0.03, 0.07]) add(band(0.163, 0.004, lam('#00000022'.slice(0, 7) === '#000000' ? '#b9a988' : '#b9a988'), y)).material.color.set(new THREE.Color(d.c || '#ccc').multiplyScalar(0.85)); add(brim(0.16, 0.26, m, 0, 0.07)); Object.assign(meta, { cr: 0.165, ch: 0.14, R: 0.26, H: 0.15 }); break; }
    case 'beanie': { add(uvs(lathe([[0, 0.27], [0.07, 0.265], [0.13, 0.235], [0.17, 0.16], [0.182, 0.07], [0.182, 0]], m, 64, 1), 2, 2)); const cf = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.085, 64), itemMat('#ffffff', null, 1, { map: pat('rib', d.c) })); cf.position.y = -0.008; add(cf); Object.assign(meta, { cr: 0.18, ch: 0.26, R: 0.19, H: 0.27 }); break; } // 위로 길쭉한 털모자, 접단은 세로 골
    case 'cowboy': { add(lathe([[0, 0.17], [0.06, 0.2], [0.12, 0.2], [0.15, 0.16], [0.16, 0.06], [0.165, 0], [0.165, -0.02]], m)); add(band(0.168, 0.035, lam(d.band), 0.03)); add(brim(0.16, 0.34, m, 1.15, 0.05, 0.05));
      const st = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-0.16, 0.0, 0), new THREE.Vector3(-0.12, -0.18, 0.06), new THREE.Vector3(0, -0.26, 0.1), new THREE.Vector3(0.12, -0.18, 0.06), new THREE.Vector3(0.16, 0.0, 0)]), 20, 0.006, 5), lam('#3a2414')); add(st); Object.assign(meta, { cr: 0.165, ch: 0.2, R: 0.34, H: 0.22 }); break; }
    case 'flatcap': { const cr = sph(0.195, m, 1, 0.42, 1.12); { const p = cr.geometry.attributes.position, u = cr.geometry.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) * 2.2 + 0.5, p.getZ(i) * 2.2 + 0.5); } cr.position.set(0, 0.025, 0.0); cr.rotation.x = 0.18; add(cr); const v = capVisor(m, 0.19, 0.09); v.position.y = -0.005; add(v); Object.assign(meta, { cr: 0.19, ch: 0.08, R: 0.24, H: 0.1 }); break; }
    case 'beret': { const b = sph(0.22, m, 1, 0.42, 1); b.position.set(0.02, 0.05, -0.01); b.rotation.z = -0.15; add(b); add(band(0.17, 0.02, m, 0.0)); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.03, 6), m); st.position.set(0.02, 0.13, 0); add(st); Object.assign(meta, { cr: 0.2, ch: 0.1, R: 0.23, H: 0.14 }); break; }
    case 'bowler': { add(lathe([[0, 0.2], [0.09, 0.195], [0.14, 0.155], [0.16, 0.07], [0.165, 0], [0.165, -0.02]], new THREE.MeshPhongMaterial({ color: new THREE.Color(d.c).getHSL({}).l < 0.1 ? '#2b2b2e' : d.c, shininess: 22, specular: '#5a5a60' }))); add(band(0.167, 0.04, lam(d.band), 0.025)); add(brim(0.16, 0.25, m, 0.35, 0.0, 0, 0.025)); Object.assign(meta, { cr: 0.165, ch: 0.17, R: 0.25, H: 0.18 }); break; }
    case 'chef': { add(lathe([[0.17, 0.15], [0.17, 0], [0.17, -0.02]], m, 64)); const top = new THREE.Group(); // 부풀어 오른 윗부분: 둥근 덩어리 여러 개
      { const tg = new THREE.LatheGeometry(new THREE.SplineCurve([[0, 0.39], [0.1, 0.385], [0.18, 0.36], [0.215, 0.3], [0.205, 0.2], [0.175, 0.14]].reverse().map(([r, y]) => new THREE.Vector2(r, y))).getPoints(28), 96), p = tg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = 1 + 0.07 * Math.abs(Math.sin(Math.atan2(x, z) * 7)) * Math.min(1, (y - 0.14) / 0.08) * Math.min(1, Math.max(0, (0.385 - y) / 0.06)); p.setX(i, x * f); p.setZ(i, z * f); } tg.computeVertexNormals(); top.add(new THREE.Mesh(tg, m)); } // 세로 주름
      add(top); Object.assign(meta, { cr: 0.17, ch: 0.34, R: 0.25, H: 0.38 }); break; }
    case 'trapper': { const pm = itemMat('#ffffff', d.p), fm = itemMat(d.fur, null, 1, { map: pat('fur', d.fur) }); const cr = new THREE.Mesh(new THREE.SphereGeometry(0.185, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), pm); cr.scale.y = 1.0; cr.position.y = 0.0; add(cr); // 체크 천 정수리
      const fr = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.042, 16, 48, Math.PI * 0.75), fm); fr.rotation.set(Math.PI / 2, 0, Math.PI * 0.125); fr.scale.set(1, 1, 1.5); fr.position.set(0, 0.03, 0); add(fr); // 앞이마에 접어 올린 털
      for (const s of [-1, 1]) { const f = sph(0.075, fm, 0.5, 1.7, 0.95); f.position.set(s * 0.17, -0.1, 0.0); add(f); const o = sph(0.075, pm, 0.42, 1.65, 0.9); o.position.set(s * 0.19, -0.1, 0.0); add(o); } // 옆으로 내려오는 귀덮개(안쪽 털, 바깥 체크)
      Object.assign(meta, { cr: 0.19, ch: 0.15, R: 0.23, H: 0.17 }); break; }
    case 'tophat': { const sm = new THREE.MeshPhongMaterial({ color: new THREE.Color(d.c).getHSL({}).l < 0.1 ? '#28282b' : d.c, shininess: 60, specular: '#6a6a70' }); add(lathe([[0, 0.34], [0.15, 0.34], [0.15, 0.32], [0.14, 0.1], [0.145, 0], [0.145, -0.02]], sm)); add(band(0.147, 0.05, lam(d.band), 0.035)); add(brim(0.14, 0.25, sm, 0.22, 0, 0, 0.015)); Object.assign(meta, { cr: 0.15, ch: 0.34, R: 0.25, H: 0.36 }); break; }
    case 'turban': { const tg = new THREE.SphereGeometry(0.205, 72, 36, 0, Math.PI * 2, 0, Math.PI * 0.62), p = tg.attributes.position, cl = [], G0 = new THREE.Vector3(0, 0.1, 0.2); // 머리를 감싼 둥근 천
      for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3(p.getX(i), p.getY(i) * 1.05, p.getZ(i)), a = Math.atan2(v.x, v.z), h = v.y - 0.1, th = Math.atan2(h, Math.abs(a) * 0.2), dg = Math.hypot(a * 0.2, h), w = Math.abs(Math.sin(th * 5.5)), f = 1 + 0.1 * Math.pow(w, 0.6) * Math.min(1, dg / 0.06) * (0.55 + 0.45 * Math.min(1, Math.abs(a))); v.multiplyScalar(f); p.setXYZ(i, v.x, v.y, v.z); cl.push(0.72 + 0.28 * w, 0.72 + 0.28 * w, 0.72 + 0.28 * w); } // 앞 보석에서 퍼지는 사선 주름
      tg.computeVertexNormals(); tg.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); const tmm = m.clone(); tmm.vertexColors = true; const tm = new THREE.Mesh(tg, tmm); tm.position.y = -0.03; add(uvs(tm, 1, 1.6)); const fm = m;
      const k = sph(0.042, fm, 1, 1.15, 0.7); k.position.set(0, 0.07, 0.218); add(k);
      const gm = new THREE.MeshPhongMaterial({ color: d.gem, shininess: 90, specular: '#ffffff' }); const gem = sph(0.026, gm, 1, 1.3, 0.6); gem.position.set(0, 0.07, 0.235); add(gem); const rim = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.007, 6, 16), new THREE.MeshPhongMaterial({ color: '#d9b45a', shininess: 80 })); rim.position.set(0, 0.07, 0.228); rim.scale.y = 1.3; add(rim);
      if (d.pearls) for (let i = -2; i <= 2; i++) { if (!i) continue; const p = sph(0.014, new THREE.MeshPhongMaterial({ color: '#f6efe2', shininess: 90 })); p.position.set(0, 0.07 + i * 0.03, 0.225); add(p); }
      Object.assign(meta, { cr: 0.2, ch: 0.2, R: 0.22, H: 0.22 }); break; }
    case 'cloche': { add(lathe([[0, 0.2], [0.1, 0.2], [0.17, 0.13], [0.19, 0.02], [0.21, -0.05], [0.235, -0.07]], m)); add(band(0.188, 0.04, m, 0.03)).material.color.set(new THREE.Color(d.c).multiplyScalar(0.92));
      const bm = m.clone(); bm.color = new THREE.Color(d.c).multiplyScalar(0.86); const bw = new THREE.Group(); bw.position.set(0.2, 0.035, 0.02); bw.rotation.y = Math.PI / 2 - 0.1; add(bw); const bmI = bm.clone(); bmI.color = bm.color.clone().multiplyScalar(0.82); for (const s of [-1, 1]) { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.bezierCurveTo(s * 0.03, 0.045, s * 0.11, 0.05, s * 0.1, 0.0); sh.bezierCurveTo(s * 0.11, -0.05, s * 0.03, -0.04, 0, 0); const l = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.008, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 3, curveSegments: 16 }), bm); bw.add(l); const ih = new THREE.Shape(); ih.moveTo(s * 0.035, 0); ih.bezierCurveTo(s * 0.05, 0.02, s * 0.085, 0.022, s * 0.085, 0); ih.bezierCurveTo(s * 0.085, -0.02, s * 0.05, -0.018, s * 0.035, 0); const io = new THREE.Mesh(new THREE.ShapeGeometry(ih, 12), bmI); io.position.z = 0.0145; bw.add(io); const t = sph(0.045, bm, 0.42, 1, 0.22); t.position.set(s * 0.028, -0.06, 0.005); t.rotation.z = s * 0.35; bw.add(t); } const kn = sph(0.026, bm, 1, 1.15, 0.7); kn.position.z = 0.01; bw.add(kn); Object.assign(meta, { cr: 0.19, ch: 0.2, R: 0.235, H: 0.21 }); break; } // 그림처럼 큰 리본
    case 'pillbox': { const pm = itemMat('#ffffff', d.p); const cg = new THREE.CylinderGeometry(0.15, 0.155, 0.1, 48); { const u = cg.attributes.uv; for (let i = 0; i < 49 * 2; i++) u.setXY(i, u.getX(i) * 6, u.getY(i) * 0.65); } const c = new THREE.Mesh(cg, pm); c.position.set(0, 0.04, 0.02); c.rotation.x = 0.12; add(c);
      const v = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.14, 24, 1, true, -1.2, 2.4), new THREE.MeshLambertMaterial({ map: pat('veil'), transparent: true, side: THREE.DoubleSide, depthWrite: false })); v.position.set(0, -0.04, 0.02); add(v); Object.assign(meta, { cr: 0.155, ch: 0.1, R: 0.2, H: 0.12 }); break; }
    case 'boater': { add(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.155, 0.11, 28), m)).position.y = 0.045; add(band(0.157, 0.04, lam(d.band), 0.03)); add(brim(0.15, 0.27, m, 0.03, 0, 0));
      for (const [col, x, y, z] of [['#f7f1e3', 0.125, 0.035, 0.1], ['#f5b5c4', 0.155, 0.02, 0.055], ['#f6d28a', 0.09, 0.02, 0.13]]) { const fl = new THREE.Group(); fl.position.set(x, y, z); fl.lookAt(x * 3, y, z * 3); for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2, pe = sph(0.02, lam(col), 1, 1, 0.45); pe.position.set(Math.cos(a) * 0.02, Math.sin(a) * 0.02, 0); fl.add(pe); } fl.add(sph(0.011, lam('#e7b432'))); add(fl); } // 꽃 세 송이
      for (const [x, z, ry] of [[0.17, 0.02, 1.2], [0.07, 0.15, 0.2], [0.14, 0.09, 0.7]]) { const lf = sph(0.04, lam('#6c9f52'), 0.4, 0.15, 1); lf.position.set(x, 0.015, z); lf.rotation.y = ry; add(lf); } Object.assign(meta, { cr: 0.155, ch: 0.11, R: 0.27, H: 0.12 }); break; }
    case 'sunhat': { add(lathe([[0, 0.15], [0.1, 0.16], [0.15, 0.13], [0.16, 0.04], [0.165, 0], [0.165, -0.02]], m)); add(band(0.167, 0.04, lam(d.band), 0.03)); add(brim(0.16, 0.4, m, 0.0, 0.08, -0.07)); meta.back = 0.16; const bw = sph(0.03, lam(d.band), 1.4, 0.8, 0.5); bw.position.set(0.12, 0.03, 0.12); bw.rotation.y = 0.8; add(bw); Object.assign(meta, { cr: 0.165, ch: 0.15, R: 0.4, H: 0.16 }); break; }
    case 'fascinator': { const fg = new THREE.Group(); fg.position.set(0.0, 0.05, 0.03); fg.rotation.set(-0.25, 0, -0.2); fg.scale.setScalar(1.5); add(fg); // 납작한 베이지 받침에 깃털과 장미가 비스듬히
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.018, 24), m); fg.add(base);
      if (!pat._fe) { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d'); x.strokeStyle = '#ffffff'; for (let yy = 6; yy < 124; yy += 2) { const wd = 28 * Math.sin(Math.PI * Math.min(1, yy / 118)) ** 0.7; x.globalAlpha = 0.85; x.lineWidth = 1.4; x.beginPath(); x.moveTo(32, yy + 6); x.quadraticCurveTo(32 - wd * 0.6, yy + 2, 32 - wd, yy - 4); x.moveTo(32, yy + 6); x.quadraticCurveTo(32 + wd * 0.6, yy + 2, 32 + wd, yy - 4); x.stroke(); } x.globalAlpha = 1; x.lineWidth = 2; x.beginPath(); x.moveTo(32, 128); x.lineTo(32, 6); x.stroke(); pat._fe = new THREE.CanvasTexture(c); } // 깃털 그림: 가는 깃가지
      [['#f2c4c4', -0.55, 0.2], ['#9fd3ef', -0.25, 0.17], ['#f6d9cf', 0.05, 0.21], ['#efb4bd', 0.3, 0.18], ['#f2c4c4', 0.55, 0.15]].forEach(([col, a, L], i) => { const fgeo = new THREE.PlaneGeometry(0.075, L, 1, 10), p = fgeo.attributes.position; for (let q = 0; q < p.count; q++) { const yy = p.getY(q) / L + 0.5; p.setY(q, yy * L); p.setX(q, p.getX(q) + 0.05 * yy * yy); p.setZ(q, -0.05 * yy * yy); } fgeo.computeVertexNormals(); const f = new THREE.Mesh(fgeo, new THREE.MeshLambertMaterial({ color: col, map: pat._fe, transparent: true, alphaTest: 0.25, side: THREE.DoubleSide })); f.position.set(Math.sin(a) * 0.03, 0.01 + 0.004 * i, -0.01); f.rotation.set(0.15, 0, -a * 0.8); fg.add(f); }); // 가늘고 부드럽게 휜 깃털
      const puff = sph(0.035, lam('#9dd0ef')); puff.position.set(-0.01, 0.025, 0.04); fg.add(puff);
      for (const [col, dx] of [['#f3c3b5', -0.045], ['#e9b09a', 0.04]]) { const r = new THREE.Group(); r.position.set(dx, 0.022, 0.03); for (let k = 0; k < 5; k++) { const pe = sph(0.018, lam(col), 1, 0.5, 1); pe.position.set(Math.cos(k * 1.26) * 0.012, 0, Math.sin(k * 1.26) * 0.012); r.add(pe); } r.add(sph(0.012, lam(col))); fg.add(r); }
      Object.assign(meta, { R: 0.14, H: 0.2, open: 1, side: 1 }); break; }
    case 'bonnet': { const bm = itemMat(d.c), hd = new THREE.Mesh(new THREE.SphereGeometry(0.205, 30, 18, Math.PI * 0.9, Math.PI * 1.2, 0, Math.PI * 0.74), bm); hd.material.side = THREE.DoubleSide; hd.position.y = -0.03; add(hd); // 머리 뒤를 덮는 천
      const lm = new THREE.MeshLambertMaterial({ color: '#ffffff', map: pat('lace', '#ffffff'), transparent: true, alphaTest: 0.3, side: THREE.DoubleSide }), ep = []; for (let t = -1; t <= 1.0001; t += 0.05) { const th = Math.abs(t) * Math.PI * 0.74, ph = t < 0 ? Math.PI * 0.9 : Math.PI * 0.1, r = 0.214; ep.push(new THREE.Vector3(-r * Math.cos(ph) * Math.sin(th), r * Math.cos(th) - 0.03, r * Math.sin(ph) * Math.sin(th))); } const ec = new THREE.CatmullRomCurve3(ep).getSpacedPoints(80), rv = [], ru = [], ri = []; ec.forEach((P, q) => { const o = P.clone().setY(P.y + 0.03).normalize(), wv = Math.sin(q * 1.3) * 0.012, Q = P.clone().addScaledVector(o, 0.055 + wv).add(new THREE.Vector3(0, 0, 0.03)); rv.push(P.x, P.y, P.z, Q.x, Q.y, Q.z); ru.push(q / 8, 0, q / 8, 1); if (q) { const k = q * 2; ri.push(k - 2, k - 1, k, k - 1, k + 1, k); } }); const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(rv, 3)); rg.setAttribute('uv', new THREE.Float32BufferAttribute(ru, 2)); rg.setIndex(ri); rg.computeVertexNormals(); add(new THREE.Mesh(rg, lm)); add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ep), 60, 0.008, 6), lm)); // 주름진 레이스 테두리 // 얼굴 둘레 레이스 테두리
      const rbm = lam('#9fc3ea'); for (const s of [-1, 1]) add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(s * 0.15, -0.17, 0.05), new THREE.Vector3(s * 0.1, -0.26, 0.11), new THREE.Vector3(s * 0.02, -0.33, 0.12)]), 14, 0.012, 6), rbm));
      const bw = new THREE.Group(); bw.position.set(0, -0.33, 0.12); for (const s of [-1, 1]) { const l = sph(0.035, rbm, 1.2, 0.6, 0.4); l.position.x = s * 0.035; bw.add(l); } bw.add(sph(0.014, rbm)); add(bw); // 턱 아래 리본
      Object.assign(meta, { cr: 0.205, ch: 0.16, R: 0.22, H: 0.18, wrap: 1, sink: 0.08, noEye: 1 }); break; }
  }
  if (['beanie', 'trapper', 'turban', 'bonnet', 'cloche'].includes(d.b)) meta.wrap = 1; if (['cap', 'beanie', 'beret', 'flatcap', 'trapper', 'turban', 'bonnet', 'cloche'].includes(d.b)) meta.dome = 1; if (d.b === 'cap') meta.back = 0.14; meta.low = { beanie: 0.05, cap: 0.05, cloche: 0.07, turban: 0.04, bonnet: 0.03, trapper: 0.1, beret: 0.02, flatcap: 0.02 }[d.b]; // 머리를 감싸는 모자: 머리 크기에 맞춰 깊게 써요
  g.userData.meta = meta; return g;
}
const _hatC = {};
const _dimmed = new WeakSet();
function dimMats(g, f = 0.8) { g.traverse(o => { if (!o.isMesh) return; for (const M of [].concat(o.material)) { if (!M || _dimmed.has(M) || !M.color) continue; _dimmed.add(M); M.color.multiplyScalar(f); } }); return g; } // 조명에 하얗게 날지 않게 원본 색에 맞춰 낮춰요
function widenHat(src, w) { // 귀가 들어가게 모자 통만 옆으로 넓혀요. 챙은 안쪽 둘레만 같이 밀려나요
  const g = src.clone(), wz = 1 + (w - 1) * 0.3; g.userData.meta = src.userData.meta;
  g.traverse(o => { if (!o.isMesh || o === g) return;
    if (o.userData.brim != null) { const b0 = o.userData.brim, G2 = o.geometry.clone(), p = G2.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z) || 1, k = (r + b0 * (w - 1)) / r, kz = (r + b0 * (wz - 1)) / r; p.setX(i, x * k); p.setZ(i, z * kz); } G2.computeVertexNormals(); o.geometry = G2; }
    else { o.position.x *= w; o.position.z *= wz; o.scale.x *= w; o.scale.z *= wz; } }); // 귀는 양옆에 있어서 옆으로만 넓히고 앞뒤는 조금만(얼굴을 가리지 않게)
  return g;
}
function hatMesh(id) { const it = HATS.find(x => x.id === id); if (!it || !it.d) return new THREE.Group(); if (!_hatC[id]) _hatC[id] = dimMats(hatBuild(it.d), 0.9); const g = _hatC[id].clone(); g.userData.meta = _hatC[id].userData.meta; return g; }
// ---------- 안경: 렌즈 모양, 테, 코다리, 코받침, 안경다리 ----------
function glShape(sh) { // 오른쪽 렌즈 윤곽(가로 반지름 1, 안쪽이 -x)
  const P = [], N = 40, se = (n, a, b, t) => [a * Math.sign(Math.cos(t)) * Math.abs(Math.cos(t)) ** (2 / n), b * Math.sign(Math.sin(t)) * Math.abs(Math.sin(t)) ** (2 / n)];
  for (let i = 0; i < N; i++) { const t = i / N * Math.PI * 2; let x, y;
    if (sh === 'round') [x, y] = [Math.cos(t), Math.sin(t)];
    else if (sh === 'oval') [x, y] = [Math.cos(t), 0.78 * Math.sin(t)];
    else if (sh === 'rect') [x, y] = se(5, 1, 0.74, t);
    else if (sh === 'pantos') [x, y] = se(3, 1, 0.9, t);
    else if (sh === 'wayfarer') { [x, y] = se(5, 1, 0.76, t); x *= 1 + 0.17 * y; y += y > 0 ? 0.04 * x : 0; }
    else if (sh === 'aviator') { [x, y] = se(2.4, 1, 0.62, t); if (y < 0) { const u = -Math.sin(t); y = y * (1.35 + 0.55 * (1 + x) / 2); x += 0.12 * u * u * (1 - x) / 2; } } // 눈물방울: 위는 평평, 아래는 바깥쪽이 깊게 처져요
    else if (sh === 'cateye' || sh === 'catsoft') { const soft = sh === 'catsoft', k = soft ? 0.6 : 1.0; [x, y] = se(soft ? 2.4 : 2.0, 1, soft ? 0.62 : 0.55, t); if (y < 0) y *= 1 - 0.2 * Math.max(0, x); if (y > -0.2) { const w = Math.max(0, (x - 0.15) / 0.85) ** 3.5 * Math.min(1, (y + 0.2) / 0.5); y += k * w; x += k * w * 0.35; } } // 바깥 위 끝이 뾰족하게 올라가요
    else if (sh === 'trap') { [x, y] = se(5, 1, 0.74, t); x *= 1 + 0.13 * y; }
    else if (sh === 'flatrect') [x, y] = se(6, 1, 0.52, t);
    else if (sh === 'oct') { const a = Math.round((t - Math.PI / 8) / (Math.PI / 4)) * Math.PI / 4 + Math.PI / 8, r = Math.cos(Math.PI / 8) / Math.cos(t - a); x = r * Math.cos(t) * 1.05; y = r * Math.sin(t) * 0.92; }
    else if (sh === 'hex') { const a = Math.round(t / (Math.PI / 3)) * Math.PI / 3, b = t - a; const r = Math.cos(Math.PI / 6) / Math.cos(b); x = r * Math.cos(t) * 1.05; y = r * Math.sin(t) * 0.95; }
    else [x, y] = [Math.cos(t), Math.sin(t)];
    P.push([x, y]); }
  const ys = P.map(p => p[1]), cy = (Math.max(...ys) + Math.min(...ys)) / 2; return P.map(([x, y]) => [x, y - cy]); // 렌즈 위아래 가운데를 눈 높이에
}
function shapeFrom(pts, sx, sy, ox = 0) { const s = new THREE.Shape(); pts.forEach(([x, y], i) => i ? s.lineTo(ox + x * sx, y * sy) : s.moveTo(ox + x * sx, y * sy)); return s; }
function ringGeo(pts, R, t, ymin, sd = 1) { // 테: 바깥 윤곽(R+t)과 렌즈 윤곽(R) 사이. ymin이 있으면 그 위쪽만(반테 위 굵은 테)
  if (ymin == null) { const s = shapeFrom(pts.map(([x, y]) => { const l = Math.hypot(x, y) || 1; return [x + x / l * t / R, y + y / l * t / R]; }), R, R); s.holes.push(new THREE.Path(pts.map(([x, y]) => new THREE.Vector2(x * R, y * R)).reverse())); return new THREE.ShapeGeometry(s, 2); }
  const up = pts.map((p, i) => [p, i]).filter(([[x, y]]) => y * R >= ymin).map(([p]) => p).sort((a, b) => Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0])); if (up.length < 2) return null;
  const outer = up.map(([x, y]) => { const l = Math.hypot(x, y) || 1, o = Math.max(0, x * sd) ** 2, tt = t * (1 + 0.6 * o); return [x * R + x / l * tt, y * R + y / l * tt + t * 0.3 * o]; }), inner = up.map(([x, y]) => [x * R, y * R]).reverse();
  const s = new THREE.Shape(); [...outer, ...inner].forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); return new THREE.ShapeGeometry(s, 2);
}
function uvFit(g) { g.computeBoundingBox(); const b = g.boundingBox, p = g.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getX(i) - b.min.x) / (b.max.x - b.min.x || 1); uv[i * 2 + 1] = (p.getY(i) - b.min.y) / (b.max.y - b.min.y || 1); } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g; }
function lensMat(d) {
  const o = { side: THREE.DoubleSide, transparent: true, depthWrite: false };
  if (d.grad) return new THREE.MeshPhongMaterial(Object.assign(o, { map: pat('grad', d.grad[0], d.grad[1]), opacity: d.lo || 0.9, shininess: d.mir ? 70 : 40, specular: d.sh === 'wrap' || d.sh === 'shield' ? '#1a1a1a' : d.mir ? '#aaaaaa' : '#333333' }));
  if (!d.lc) return new THREE.MeshPhongMaterial(Object.assign(o, { color: CLR, opacity: 0.18, shininess: 80, specular: '#ffffff' })); // 맑은 렌즈: 눈이 보여요
  return new THREE.MeshPhongMaterial(Object.assign(o, { color: d.lc, opacity: d.lo || 0.9, shininess: d.mir ? 100 : 50, specular: d.sh === 'wrap' || d.sh === 'shield' ? '#2a2a2a' : d.mir ? '#ffffff' : '#444444' }));
}
function frameMat(d) {
  if (d.tort) return new THREE.MeshPhongMaterial({ map: pat('tort'), shininess: 60, side: THREE.DoubleSide });
  const o = { color: d.fc || '#222', shininess: 70, specular: '#999999', side: THREE.DoubleSide };
  if (d.fo) Object.assign(o, { transparent: true, opacity: d.fo }); if (d.clear) Object.assign(o, { shininess: 110, specular: '#ffffff', depthWrite: false }); return new THREE.MeshPhongMaterial(o);
}
const _glC = {};
function glassesMesh2(id, F) { // 디자인은 그림대로, 구조(렌즈·테·코다리·코받침·안경다리)와 비율은 같고 크기(k)만 캐릭터 눈에 맞춰요
  const key = id + '|' + F.k.toFixed(3) + F.yaw.toFixed(2); if (_glC[key]) return _glC[key].clone();
  const it = GLASSES.find(x => x.id === id), d = (it && it.d) || { sh: 'round', fc: '#222', ft: 0.05 }, k = F.k, g = new THREE.Group(), fm = frameMat(d), lm = lensMat(d);
  const R = GL_LR * k * (d.ws || 1), t = Math.max(0.006, (d.ft || 0.06) * R * 0.9), padM = new THREE.MeshPhongMaterial({ color: '#f4f1ea', transparent: true, opacity: 0.85, shininess: 60 });
  if (d.sh === 'shield' || d.sh === 'wrap') { // 한 장짜리 렌즈: 두 눈을 이어 덮고, 가운데 아래는 코 자리만큼 들어가요
    const Wd = k + R * 0.95, Hh = R * (d.sh === 'wrap' ? 0.72 : 0.82), P = [];
    for (let i = 0; i < 200; i++) { const a = i / 200 * Math.PI * 2; let x = Wd * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** (2 / 4), y = Hh * Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** (2 / 3); if (y < 0) y += Hh * 0.5 * Math.max(0, 1 - (x / (R * 0.42)) ** 2) ** 0.5; if (d.sh === 'wrap' && y > 0) y -= Hh * 0.12 * (x / Wd) ** 2; P.push([x, y]); }
    const fz = F.z + k * 0.36, bend = gg => { const p = gg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, p.getZ(i) - (x * x) / (Wd * 3)); } gg.computeVertexNormals(); return gg; }; // 한 장 렌즈는 얼굴보다 조금 앞에, 덜 휘게
    const lg = bend(uvFit(new THREE.ShapeGeometry(shapeFrom(P, 1, 1), 2))); const lens = new THREE.Mesh(lg, lm); lens.position.set(0, F.y, fz); g.add(lens);
    const top = new THREE.Shape(); const tp = P.filter(([, y]) => y > Hh * 0.55).sort((a, b) => a[0] - b[0]); tp.forEach(([x, y], i) => i ? top.lineTo(x, y + t) : top.moveTo(x, y + t)); [...tp].reverse().forEach(([x, y]) => top.lineTo(x, y - t * 0.3));
    const fr = new THREE.Mesh(bend(new THREE.ShapeGeometry(top, 2)), fm); fr.position.set(0, F.y, fz + 0.003); g.add(fr);
    if (d.edge) { const e = new THREE.Mesh(bend(new THREE.ShapeGeometry((() => { const s = new THREE.Shape(); tp.forEach(([x, y], i) => i ? s.lineTo(x, y + t * 1.5) : s.moveTo(x, y + t * 1.5)); [...tp].reverse().forEach(([x, y]) => s.lineTo(x, y + t * 0.9)); return s; })(), 2)), new THREE.MeshBasicMaterial({ color: d.edge })); e.position.set(0, F.y, fz + 0.005); g.add(e); }
    for (const sd of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(t * 1.1, t * 1.1, k * 1.1), fm); arm.position.set(sd * Wd * 0.98, F.y + Hh * 0.45, fz - k * 0.55 - Wd / 3); g.add(arm); }
    dimMats(g, 0.92); _glC[key] = g; return g.clone();
  }
  const pts = glShape(d.sh || 'round');
  for (const sd of [-1, 1]) {
    const side = new THREE.Group(), P = sd > 0 ? pts : pts.map(([x, y]) => [-x, y]);
    const lens = new THREE.Mesh(uvFit(new THREE.ShapeGeometry(shapeFrom(P, R, R), 2)), lm); side.add(lens);
    { const rg = ringGeo(P, R, d.rimless ? Math.max(0.003, t * 0.45) : d.top ? Math.max(0.005, t * 0.7) : t); const rim = new THREE.Mesh(d.tort ? uvFit(rg) : rg, d.rimless ? new THREE.MeshPhongMaterial({ color: '#d5dde3', transparent: true, opacity: 0.75, shininess: 90, specular: '#ffffff', side: THREE.DoubleSide, depthWrite: false }) : fm); rim.position.z = 0.003; side.add(rim); }
    if (d.top) { const tg = ringGeo(P, R, Math.max(t * 2.8, R * 0.2), R * 0.15, sd); if (tg) { const tb = new THREE.Mesh(tg, new THREE.MeshPhongMaterial({ color: d.top, shininess: 60, side: THREE.DoubleSide })); tb.position.z = 0.005; side.add(tb); } }
    if (d.studs) { const st = new THREE.Mesh(new THREE.SphereGeometry(Math.max(0.004, t * 0.45), 6, 4), new THREE.MeshPhongMaterial({ color: d.studs, shininess: 90 })); const mx = P.reduce((a, p) => (p[0] * sd > a[0] * sd && p[1] > 0 ? p : a), [0, 0]); st.position.set(mx[0] * R, mx[1] * R * 0.9, 0.012); side.add(st); }
    const pad = new THREE.Mesh(new THREE.SphereGeometry(Math.max(0.006, t * 0.9), 8, 6), padM); pad.scale.set(0.7, 1.3, 0.6); pad.position.set(-sd * R * 0.8, -R * 0.42, -Math.max(0.01, t * 1.6)); side.add(pad); // 코받침
    if (!d.chain) { const arm = new THREE.Mesh(new THREE.BoxGeometry(Math.max(0.006, t * 0.8), Math.max(0.006, t * 0.8), k * 1.1), fm); arm.position.set(sd * R * 1.0, R * 0.28, -k * 0.55); side.add(arm); }
    side.position.set(sd * k, F.y, F.z); side.rotation.y = sd * F.yaw; g.add(side);
  }
  const ix = k - R * Math.cos(F.yaw) * 0.95, bt = Math.max(0.005, t * (d.rimless ? 0.8 : d.ft >= 0.12 ? 0.85 : 0.6));
  const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-ix, F.y + R * 0.3, F.z), new THREE.Vector3(0, F.y + R * 0.5, F.bz + bt), new THREE.Vector3(ix, F.y + R * 0.3, F.z));
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 10, bt, 6, false), d.top ? new THREE.MeshPhongMaterial({ color: d.fc, shininess: 70 }) : fm)); // 코다리
  if (d.dbl) { const ty = Math.max(...pts.filter(([x]) => x < -0.3 && x > -0.6).map(([, y]) => y)) * R + t * 0.5, tx = k - R * 0.45 * Math.cos(F.yaw); const c2 = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-tx, F.y + ty, F.z + 0.004), new THREE.Vector3(0, F.y + ty + R * 0.04, F.bz + bt), new THREE.Vector3(tx, F.y + ty, F.z + 0.004)); g.add(new THREE.Mesh(new THREE.TubeGeometry(c2, 10, bt * 0.8, 6, false), fm)); } // 보잉 위 막대
  if (d.chain) { const c3 = new THREE.CatmullRomCurve3([new THREE.Vector3(-k - R, F.y, F.z), new THREE.Vector3(-k - R * 1.2, F.y - k * 1.2, F.z + 0.01), new THREE.Vector3(-k * 1.1, F.y - k * 2.6, F.z - 0.02)]); g.add(new THREE.Mesh(new THREE.TubeGeometry(c3, 16, Math.max(0.003, t * 0.35), 4, false), new THREE.MeshPhongMaterial({ color: '#151515', shininess: 60 }))); }
  dimMats(g, 0.92); _glC[key] = g; return g.clone();
}
// ---------- 나비넥타이: 통통한 양쪽 날개와 가운데 매듭 ----------
const _tieC = {};
function tieBuild(d) {
  const g = new THREE.Group(), UVS = { gingham: 1.25, stars: 1.0, hearts: 1.4, dots: 1.9, stripes: 1.0, diag: 1.6, plaidT: 0.8 }[d.p] || 1; // 무늬 크기를 그림에 맞춰요
  const P = d.p, T = P === 'rainbow' || P === 'galaxy' ? pat(P) : P ? pat(P, d.c, d.p2) : pat('velvet', d.c);
  const mat = new THREE.MeshLambertMaterial({ map: T });
  for (const sd of [-1, 1]) { const gg = new THREE.SphereGeometry(1, 40, 28), p = gg.attributes.position, uv = new Float32Array(p.count * 2); // 통통한 날개: 가운데는 좁고 바깥은 둥글게 부풀어요
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), u = (x + 1) / 2, X = sd * (0.012 + u * 0.138), h = 0.042 + 0.05 * Math.sin(Math.min(1, u * 1.15) * Math.PI / 2) ** 1.2, s = y, Y = s * h * (1 - 0.1 * u * u * (1 - Math.abs(s))) + 0.006 * u * u * Math.abs(s), dz = 0.022 + 0.024 * Math.sin(Math.min(1, u * 1.2) * Math.PI / 2), fold = z > 0 ? 1 - 0.16 * Math.exp(-(((Math.abs(s) - 0.42) / 0.13) ** 2)) * Math.min(1, u * 1.6) : 1, Z = z * dz * fold;
      p.setXYZ(i, X, Y, Z); let vv = (Y + 0.09) / 0.18; if (P === 'stripes') vv = 0.5 + (vv - 0.5) / (0.45 + 0.55 * Math.abs(X) / 0.15); uv[i * 2] = (((P === 'diag' ? sd * X : X) + 0.15) / 0.3) * UVS; uv[i * 2 + 1] = vv * UVS * (P === 'rainbow' ? 1 : 0.6); } // 사선 줄은 양쪽이 거울처럼
    gg.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); gg.computeVertexNormals(); if (sd < 0) { const ix = gg.index.array; for (let i = 0; i < ix.length; i += 3) { const tmp = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = tmp; } gg.computeVertexNormals(); } g.add(new THREE.Mesh(gg, mat)); }
  const km = d.knot ? (d.knot === '#d4a73a' ? new THREE.MeshPhongMaterial({ color: d.knot, shininess: 90, specular: '#fff3b0' }) : new THREE.MeshLambertMaterial({ color: d.knot })) : ['dots', 'stars', 'hearts', 'stripes'].includes(P) ? new THREE.MeshLambertMaterial({ color: new THREE.Color(d.c).multiplyScalar(0.92) }) : new THREE.MeshLambertMaterial({ map: T, color: '#d9d9d9' }); // 매듭은 조금 어둡게 해서 날개와 나뉘어 보여요
  const kg = new THREE.BoxGeometry(1, 1, 1, 8, 8, 8), kp = kg.attributes.position, KW = [0.034, 0.046, 0.032], KR = 0.016; for (let i = 0; i < kp.count; i++) { const v = [kp.getX(i), kp.getY(i), kp.getZ(i)].map((q, j) => q * 2 * KW[j]), c = v.map((q, j) => Math.max(-KW[j] + KR, Math.min(KW[j] - KR, q))), dd = v.map((q, j) => q - c[j]), l = Math.hypot(...dd) || 1; kp.setXYZ(i, c[0] + dd[0] / l * KR, c[1] + dd[1] / l * KR, c[2] + dd[2] / l * KR); } kg.computeVertexNormals(); { const ku = kg.attributes.uv; for (let i = 0; i < ku.count; i++) ku.setXY(i, ku.getX(i) * 0.3 * UVS, ku.getY(i) * 0.4 * UVS); } const kn = new THREE.Mesh(kg, km); kn.position.z = 0.03; g.add(kn); // 또렷한 둥근 네모 매듭
  if (d.deco === 'daisy') { for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, pe = sph(0.03, lam('#fbf6ea'), 1, 1, 0.5); pe.position.set(Math.cos(a) * 0.04, Math.sin(a) * 0.04, 0.072); g.add(pe); } const c = sph(0.022, lam('#f2c230'), 1, 1, 0.7); c.position.z = 0.088; g.add(c); }
  if (d.deco === 'berry') { const bgeo = new THREE.SphereGeometry(0.055, 20, 16), bp = bgeo.attributes.position; for (let i = 0; i < bp.count; i++) { const y = bp.getY(i) / 0.055, f = 1 - 0.45 * Math.max(0, -y) ** 1.4; bp.setX(i, bp.getX(i) * f); bp.setZ(i, bp.getZ(i) * f * 0.75); bp.setY(i, bp.getY(i) * (y < 0 ? 1.25 : 1)); } bgeo.computeVertexNormals(); const b = new THREE.Mesh(bgeo, lam('#d93a3a')); b.position.set(0, -0.012, 0.075); g.add(b); for (let i = 0; i < 5; i++) { const sd2 = sph(0.004, lam('#fbe9c8')); sd2.position.set(Math.cos(i * 1.3) * 0.028, Math.sin(i * 1.3) * 0.026 - 0.012, 0.117); g.add(sd2); } for (let i = 0; i < 4; i++) { const l = sph(0.016, lam('#4f8a3a'), 1.4, 0.5, 0.4); l.position.set(Math.cos(i * 1.57) * 0.016, 0.042, 0.08); l.rotation.z = i * 1.57; g.add(l); } }
  if (P === 'galaxy') { const sm = new THREE.MeshPhongMaterial({ color: '#f2c64a', shininess: 80, specular: '#fff3b0', side: THREE.DoubleSide }), st = (r) => { const s = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + Math.PI / 2, rr = i % 2 ? r * 0.28 : r; i ? s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } return new THREE.Mesh(new THREE.ShapeGeometry(s), sm); }; for (const [x, y, r] of [[-0.09, 0.035, 0.022], [-0.11, -0.04, 0.014], [0.1, 0.03, 0.026], [0.08, -0.045, 0.016], [0.125, -0.005, 0.01]]) { const o = st(r); o.position.set(x, y, 0.047); o.rotation.y = Math.sign(x) * 0.25; g.add(o); } } // 큰 금색 별
  if (d.deco === 'pearl') { const r = new THREE.Mesh(new THREE.TorusGeometry(0.027, 0.006, 8, 24), new THREE.MeshPhongMaterial({ color: '#d4a73a', shininess: 90 })); r.position.z = 0.07; g.add(r); const p = sph(0.026, new THREE.MeshPhongMaterial({ color: '#f8f4ee', shininess: 100, specular: '#ffffff' }), 1, 1, 0.8); p.position.z = 0.074; g.add(p); }
  return g;
}
function tieMesh(id, bend) { const it = TIES.find(x => x.id === id); if (!it || !it.d) return new THREE.Group(); if (!_tieC[id]) _tieC[id] = dimMats(tieBuild(it.d), 0.92);
  const k = Math.round((bend || 0) * 20) / 20, key = id + '|' + k; if (!k) return _tieC[id].clone();
  if (!_tieC[key]) { // 날개를 목 둘레를 따라 뒤로 살짝 감아요(옆에서 봐도 뜨지 않게)
    const g = _tieC[id].clone(true); g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.scale.set(1, 1, 1); g.updateMatrixWorld(true);
    const M = new THREE.Matrix4(), Mi = new THREE.Matrix4(), v = new THREE.Vector3();
    g.traverse(o => { if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return; o.geometry = o.geometry.clone(); M.copy(o.matrixWorld); Mi.copy(M).invert(); const p = o.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M); v.z -= k * v.x * v.x; v.applyMatrix4(Mi); p.setXYZ(i, v.x, v.y, v.z); } p.needsUpdate = true; o.geometry.computeVertexNormals(); });
    _tieC[key] = g;
  }
  return _tieC[key].clone(); }
function setAcc(e) {
  const ms = e.mesh; if (!ms || !ms.pose) return;
  if (e.isPlayer) { e.gl = shopPrev && shopPrev.key === 'gl' ? shopPrev.id : P.gl; e.ti = shopPrev && shopPrev.key === 'ti' ? shopPrev.id : P.ti; } // 상점 미리 보기는 내 화면에서만
  for (const k of ['gl', 'ti']) if (ms[k]) { ms[k].parent && ms[k].parent.remove(ms[k]); ms[k] = null; }
  const A = accPos(ms), head = ms.bones && ms.bones[1], GF = e.gl && e.gl !== 'none' ? glassesFit(ms, ms.sp) : null;
  if (e.gl && e.gl !== 'none') {
    let m; if (GF) { m = glassesMesh2(e.gl, GF); if (head) { m.position.copy(head.position).negate(); head.add(m); } else ms.pose.add(m); }
    else { m = glassesMesh(e.gl); m.position.set(0, A.face[0], A.face[1]); m.scale.setScalar(A.face[2]); ms.pose.add(m); }
    ms.gl = m;
  }
  if (e.ti && e.ti !== 'none') { // 나비넥타이: 몸 너비에 맞춰 크게, 턱·가슴 털보다 앞에
    const T = tieFit(ms, e.sp); const m = tieMesh(e.ti, T.bend); m.position.set(0, T.y, T.z); m.scale.setScalar(T.s); ms.pose.add(m); ms.ti = m;
  }
}
const TIE_HW = 0.16; // 나비넥타이 날개 끝까지(모양 단위)
const TIE_ADJ = { lizard: { y: -0.09, s: 0.72, zr: 0.5, z: -0.02 }, squirrel: { y: 0.03, s: 0.66, zr: 0.3, z: -0.035 }, mole: { y: -0.07, s: 0.85 }, turtle: { y: 0.06, s: 0.85 }, penguin: { y: -0.05, s: 0.78 } }; // 도마뱀: 턱 아래 가슴, 다람쥐: 앞발 위 목, 두더지: 입에서 조금 아래
function tieFit(ms, sp) { // 나비넥타이: 얼굴(입·코·턱·볼) 아래 목 자리를 재서 그 아래에, 자리가 좁으면 작게
  if (ms.G._tieFit) return ms.G._tieFit;
  const key = Object.keys(SPECIES_GEO).find(x => SPECIES_GEO[x] === ms.G) || 'x', V = accVerts(ms, key), n = V.length / 3, E = EYES[ms.sp || sp];
  const F = hatFit(ms), ey = E ? (E.e[0][1] + E.e[1][1]) / 2 : (ms.G.head ? ms.G.head[0] : 0.9), hw = F.hw || 0.3;
  const fz = y => { let z = -9; for (let i = 0; i < n; i++) if (Math.abs(V[i * 3]) < 0.08 && Math.abs(V[i * 3 + 1] - y) < 0.012) z = Math.max(z, V[i * 3 + 2]); return z; };
  let faceZ = -9; for (let y = ey; y > ey - 0.25; y -= 0.01) faceZ = Math.max(faceZ, fz(y)); // 얼굴 앞 끝(코·주둥이)
  let neckY = null, best = 9, chinY = null;
  const yEnd = Math.max(0.12, ey - 0.5); for (let y = ey - 0.08; y > yEnd; y -= 0.01) { const z = fz(y); if (z < -8) continue; if (chinY == null && z < faceZ - 0.07) chinY = y; if (chinY != null && z < best) { best = z; neckY = y; } if (chinY != null && z > best + 0.03) break; } // 턱 아래에서 앞쪽이 가장 들어간 곳 = 목
  if (neckY != null && neckY < yEnd + 0.03) neckY = null; // 목이 따로 없는 둥근 몸: 턱 바로 아래
  if (neckY == null) neckY = chinY != null ? chinY - 0.03 : (ms.G.mouth || ey - 0.25) - 0.1;
  const mouthY = Math.min(ms.G.mouth || 9, ey - 0.12);
  let sc = Math.max(0.8, Math.min(1.7, hw * 4.2)); // 몸 너비에 맞춰
  const room = Math.min(chinY != null ? chinY : mouthY, mouthY) - 0.02 - neckY; // 목 자리에서 얼굴 아래 끝까지
  const half = 0.085; if (room > 0 && half * sc > room + 0.05) sc = Math.max(0.6, (room + 0.05) / half);
  let y = Math.min(neckY, (chinY != null ? chinY : mouthY) - 0.01 - half * sc * 0.8);
  const A = TIE_ADJ[ms.sp || sp]; if (A) { y += A.y || 0; sc *= A.s || 1; } // 모양이 특이한 캐릭터는 따로 맞춰요
  let z = frontAt(V, y, 0.03) - 0.01 * sc + (A && A.z || 0); // 넥타이 한가운데 높이의 몸 앞면에 붙여요(배·턱이 튀어나와도 뜨지 않게)
  if (z < -8) z = frontInY(V, y, half * sc) + 0.012 * sc;
  const xw = TIE_HW * sc, hh = half * sc * 1.05, m = 0.031 * sc + 0.005, B = []; // 넥타이가 덮는 넓이 전체에서 몸 앞면을 재요(배가 가장 튀어나온 곳까지)
  for (let k = -8; k <= 8; k++) { const x = xw * k / 8; let b = -9; for (let i = 0; i < n; i++) if (Math.abs(V[i * 3] - x) < 0.022 && Math.abs(V[i * 3 + 1] - y) < hh) b = Math.max(b, V[i * 3 + 2]); B.push([x, b]); }
  const Bv = B.filter(q => q[1] > -8); let bend = 0, zc = z, bestG = 1e9;
  if (Bv.length) for (let kb = 0; kb <= 1.8001; kb += 0.1) { // 날개 전체가 몸 앞에 나오는 휨 중에서 몸과 가장 가까운 것
    const off = x => kb * x * x / sc, c = Math.max(...Bv.map(q => q[1] + m + off(q[0]))), gap = Bv.reduce((a, q) => a + (c - off(q[0]) - q[1]), 0);
    if (gap < bestG - 1e-6) { bestG = gap; bend = kb; zc = c; } }
  const R = { y, z: zc, s: sc, bend }; if (n) ms.G._tieFit = R; return R; // 몸을 못 쟀으면 다음에 다시 재요
}
function frontAt(V, y, dy) { const zs = []; for (let i = 0, n = V.length / 3; i < n; i++) if (Math.abs(V[i * 3]) < 0.045 && Math.abs(V[i * 3 + 1] - y) < dy) zs.push(V[i * 3 + 2]); if (!zs.length) return -9; zs.sort((a, b) => b - a); return zs[Math.min(zs.length - 1, 1)]; } // 가운데 줄 맨 앞(튀는 점 하나는 빼고)
function frontInY(V, y, dy) { let z = -9; for (let i = 0, n = V.length / 3; i < n; i++) if (Math.abs(V[i * 3]) < 0.13 && Math.abs(V[i * 3 + 1] - y) < dy) z = Math.max(z, V[i * 3 + 2]); return z; }
function setBubble(e, on) { const ms = e.mesh; if (on && !ms.bubble) { ms.bubble = new THREE.Mesh(bubbleGeo, bubbleMat); ms.bubble.position.y = 0.6; ms.pose.add(ms.bubble); } if (!on && ms.bubble) { ms.pose.remove(ms.bubble); ms.bubble = null; } }

function label(text, bg) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 72; const g = c.getContext('2d');
  g.fillStyle = bg; g.beginPath(); g.roundRect ? g.roundRect(4, 4, 248, 64, 30) : g.rect(4, 4, 248, 64); g.fill();
  g.fillStyle = '#fff'; g.font = '38px Jua, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 128, 38);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false })); s.scale.set(1.5, 0.42, 1); s.renderOrder = 10; scene.add(s); return s;
}
// 머리 위 닉네임과 감정 이모지
function nameTag(text, kind, lv, team, tt) {
  if (kind === 'b' && !text) { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 50; c.height = 46; g.fillStyle = team || '#7a7290'; g.beginPath(); g.roundRect ? g.roundRect(4, 8, 42, 30, 10) : g.rect(4, 8, 42, 30); g.fill(); g.fillStyle = '#fff'; g.font = '22px Jua, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('AI', 25, 24); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthWrite: false, transparent: true })); s.scale.set(0.3 * 50 / 46, 0.3, 1); s.userData.sx = s.scale.x; s.userData.hw = s.scale.x / 2; s.userData.clx = 0; s.renderOrder = 4; return s; } // 퀴즈 판의 먼 AI: 작은 "AI" 표시만
  const ai = kind === 'b', c = document.createElement('canvas'), g = c.getContext('2d'), font = '30px Jua, sans-serif'; g.font = '22px Jua, sans-serif'; const lvW = lv && !ai ? Math.ceil(g.measureText(String(lv)).width || 14) + 6 : 0, cl = lv || ai ? 38 + lvW : 0; // 클로버 옆에 레벨 숫자
  g.font = font; const T = text && TITLES[tt], ttw = T ? Math.ceil(g.measureText(T.n + ' ').width || T.n.length * 26) + 8 : 0; // 칭호: 닉네임 앞
  const tw = Math.max(30, Math.ceil(g.measureText(text).width || text.length * 26)) + ttw; c.width = tw + 28 + cl; c.height = 46;
  const bg = kind === 'm' ? '#2b2340' : kind === 'h' ? '#7048e8' : 'rgba(255,255,255,0.88)';
  g.fillStyle = team && kind === 'b' ? team : bg; g.beginPath(); g.roundRect ? g.roundRect(2, 2, c.width - 4, 42, 20) : g.rect(2, 2, c.width - 4, 42); g.fill();
  if (team) { g.lineWidth = 5; g.strokeStyle = team; g.beginPath(); g.roundRect ? g.roundRect(3, 3, c.width - 6, 40, 19) : g.rect(3, 3, c.width - 6, 40); g.stroke(); } // 축구 팀 음영
  g.font = font; g.fillStyle = kind === 'b' ? (team && team !== '#f7f5f0' ? '#fff' : '#2b2340') : '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, (c.width + cl + ttw) / 2, 25); if (T) drawTitle(g, (c.width + cl - tw) / 2 + 2, 25, tt, 30);
  if (ai) { g.fillStyle = '#7a7290'; g.beginPath(); g.roundRect ? g.roundRect(8, 10, 34, 26, 8) : g.rect(8, 10, 34, 26); g.fill(); g.fillStyle = '#fff'; g.font = '20px Jua, sans-serif'; g.fillText('AI', 25, 24); } // AI는 클로버 대신 AI
  else if (lv) { drawClover(g, 26, 20, 16, lv); g.font = '22px Jua, sans-serif'; g.textAlign = 'left'; g.fillStyle = kind === 'b' ? '#b2730f' : '#ffd23f'; g.fillText(String(lv), 42, 25); } // 이름 앞 클로버와 레벨
  const tx = new THREE.CanvasTexture(c), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, depthWrite: false, transparent: true }));
  const h = 0.3; s.scale.set(h * c.width / 46, h, 1); s.userData.sx = s.scale.x; s.userData.hw = s.scale.x / 2; s.userData.clx = lv ? (26 / c.width - 0.5) * s.scale.x : 0; s.renderOrder = 5; return s;
}
const EMOS = [null, { e: '😠', n: '화남' }, { e: '😢', n: '슬픔' }, { e: '😂', n: '웃음' }, { e: '😫', n: '좌절' }, { e: '😄', n: '기쁨' }, { e: '👍', n: '좋아' }, { e: '👋', n: '안녕' }, { e: '😎', n: '멋짐' }, { e: '😍', n: '반함' }, { e: '😱', n: '깜짝' }, { e: '🤔', n: '생각' }, { e: '🥳', n: '축하' }, { e: '😭', n: '엉엉' }, { e: '🙏', n: '부탁' }, { e: '🔥', n: '불타' }, { e: '❤️', n: '하트' }, { e: '🤣', n: '빵터짐' }, { e: '😴', n: '졸림' }, { e: '👏', n: '박수' }, { e: '💪', n: '힘내' }, { e: '🎉', n: '파티' }];
const emoMats = EMOS.map(x => x && new THREE.SpriteMaterial({ map: tex(96, 96, (g, w, h) => { g.font = '76px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(x.e, 48, 54); }), depthWrite: false, transparent: true }));
const clvSparkMat = new THREE.SpriteMaterial({ map: tex(64, 64, (g, w, h) => { const gr = g.createRadialGradient && g.createRadialGradient(32, 32, 0, 32, 32, 30); if (gr && gr.addColorStop) { gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,250,220,0.9)'); gr.addColorStop(1, 'rgba(255,240,180,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); } g.fillStyle = '#fff'; g.beginPath(); g.moveTo(32, 2); g.quadraticCurveTo(32, 32, 62, 32); g.quadraticCurveTo(32, 32, 32, 62); g.quadraticCurveTo(32, 32, 2, 32); g.quadraticCurveTo(32, 32, 32, 2); g.fill(); }), depthWrite: false, depthTest: false, transparent: true, blending: THREE.AdditiveBlending });
const camRight = new THREE.Vector3(), tagOff = new THREE.Vector3(), YAX = new THREE.Vector3(0, 1, 0);
let meRing = null, lobOnMain = true, lobCamD = 0, lobViewT = 0, lobView = store.lobView === 'all' ? 'all' : 'near', fontGen = 0; const fontAsk = new Set();
let lobBaseV = 0; const lobBase = () => lobBaseV; // 세로 폰: 가로로 긴 맵을 세로로 세워서 화면을 채워요(조이스틱 위 = 화면 위)
const tagK = () => phase === 'lobby' && lobOnMain ? Math.max(1, lobCamD / 13) : 1; // 로비에서 멀리 볼 때도 이름표는 읽히는 크기로
function fontReady(t) { try { const f = '30px Jua'; if (!document.fonts || document.fonts.check(f, t)) return; if (fontAsk.has(t)) return; fontAsk.add(t); document.fonts.load(f, t).then(() => { fontGen++; }).catch(() => {}); } catch (e) {} } // 글꼴이 아직 덜 왔으면 다 온 뒤 다시 그려요("이"만 다른 글꼴로 나오던 것)
function chatSay(e, t) { if (!e) return; const s = [...String(t || '').replace(/\s+/g, ' ').trim()]; if (!s.length) return; e.chatS = s.length > 8 ? s.slice(0, 8).join('') + '...' : s.join(''); e.chatT = 5; } // 5초 안에 또 치면 새 글로 바뀌고 다시 5초
function chatBubble(text) { // 말풍선(글자로만 그려요)
  const c = document.createElement('canvas'), g = c.getContext('2d'), font = '30px Jua, sans-serif'; g.font = font;
  const tw = Math.max(30, Math.ceil(g.measureText(text).width || text.length * 26)); c.width = tw + 32; c.height = 58;
  g.fillStyle = '#ffffff'; g.strokeStyle = '#2b2340'; g.lineWidth = 3; g.beginPath(); g.roundRect ? g.roundRect(3, 3, c.width - 6, 42, 16) : g.rect(3, 3, c.width - 6, 42); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(c.width / 2 - 9, 43); g.lineTo(c.width / 2, 55); g.lineTo(c.width / 2 + 9, 43); g.closePath(); g.fill(); g.beginPath(); g.moveTo(c.width / 2 - 9, 44); g.lineTo(c.width / 2, 55); g.lineTo(c.width / 2 + 9, 44); g.stroke();
  g.font = font; g.fillStyle = '#2b2340'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, c.width / 2, 25);
  const tx = new THREE.CanvasTexture(c), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, depthWrite: false, transparent: true })); const h = 0.38; s.scale.set(h * c.width / 58, h, 1); s.userData.sx = s.scale.x; s.renderOrder = 6; return s;
}
const _fc = new THREE.PerspectiveCamera(50, 1, 0.1, 300), _fv = new THREE.Vector3(); let _fitK = '', _fitD = 30;
function fitAllD(A, el, bw, bh, lz = 0, top = 0) { // lz: 바라보는 점을 뒤로, top: 위쪽 몇 분의 몇을 하늘·도시에 남길지 // 전체 보기: 광장 네 귀퉁이를 화면에 비춰 보며 가장 가까운 거리를 찾아요(가로·세로 모두 같은 방법)
  const key = [A.toFixed(3), el, bw | 0, bh | 0, innerWidth, innerHeight, lz, top].join(); if (key === _fitK) return _fitD;
  _fc.fov = camera.fov; _fc.aspect = camera.aspect; _fc.updateProjectionMatrix(); const VH = renderer.domElement.clientHeight || innerHeight, VW = VH * camera.aspect; const X = W / 2 + 0.3, Z = H / 2 + 0.2, Zb = H / 2 + 3.9, C = [[-X, -Zb], [X, -Zb], [-X, Z], [X, Z]]; // 뒤쪽 색 블록 계단까지
  const ok = d => { _fc.position.set(Math.sin(A) * Math.cos(el) * d, 0.5 + Math.sin(el) * d, lz + Math.cos(A) * Math.cos(el) * d); _fc.lookAt(0, 0.5, lz); _fc.updateMatrixWorld(true);
    return C.every(([x, z]) => { _fv.set(x, 0, z).project(_fc); const y = _fv.y * VH / 2; return Math.abs(_fv.x * VW / 2) <= bw / 2 * 0.95 && y >= -bh / 2 * 0.95 && y <= bh / 2 * (0.95 - 2 * top); }); };
  let lo = 4, hi = 120; for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; if (ok(m)) hi = m; else lo = m; }
  _fitK = key; _fitD = hi; return hi;
}
const _tp = new THREE.Vector3(), _tq = new THREE.Vector3();
let tagNear = null, tagNearT = 0;
function quizTagHide() { // 퀴즈 판: 이름표끼리 겹치면 카메라에서 먼 쪽을 숨겨요(나·사람·1등이 먼저)
  if (phase === 'lobby') return;
  const ppu0 = 1 / Math.tan(camera.fov * Math.PI / 360), L = [];
  for (const e of ents) { const t = e.mesh && e.mesh.tag; if (!t || !t.visible) continue; t.getWorldPosition(_tp); const dist = camera.position.distanceTo(_tp); _tp.project(camera); const pr = e === me ? 0 : e.human ? 1 : (lblFirst.visible && lblFirst.userData.e === e) ? 1 : 2; L.push({ t, pr, dist, x: _tp.x, y: _tp.y, hw: t.scale.x * ppu0 / dist / camera.aspect / 2, hh: t.scale.y * ppu0 / dist / 2 }); }
  L.sort((a, b) => a.pr - b.pr || a.dist - b.dist); const placed = [];
  for (const o of L) { if (placed.some(p => Math.abs(o.x - p.x) < (o.hw + p.hw) * 0.92 && Math.abs(o.y - p.y) < (o.hh + p.hh) * 0.92)) { o.t.visible = false; continue; } placed.push(o); }
}
function tagDeclutter() { // 로비: 내 이름표(와 말풍선)가 위에, 겹치는 남의 이름표·말풍선 묶음은 위로 비켜 떠요
  if (phase !== 'lobby' || !lobOnMain || !me || !me.mesh || !me.mesh.tag || !me.mesh.tag.visible) return;
  const ppu = 1 / (Math.tan(camera.fov * Math.PI / 360) * camera.position.distanceTo(me.mesh.root.position)); // 한 칸이 화면에서 차지하는 크기(대략)
  const box = ms => { const t = ms.tag, c = ms.cb && ms.cb.visible ? ms.cb : null; t.getWorldPosition(_tp); _tp.project(camera); const hw0 = t.scale.x * ppu / camera.aspect / 2, hh0 = t.scale.y * ppu / 2;
    if (!c) return [_tp.x, _tp.y, hw0, hh0]; c.getWorldPosition(_tq); _tq.project(camera); const hw1 = c.scale.x * ppu / camera.aspect / 2, hh1 = c.scale.y * ppu / 2, top = _tq.y + hh1, bot = _tp.y - hh0; return [_tp.x, (top + bot) / 2, Math.max(hw0, hw1), (top - bot) / 2]; };
  me.mesh.tag.renderOrder = 9; if (me.mesh.cb) me.mesh.cb.renderOrder = 9;
  const rect = s => { s.getWorldPosition(_tq); _tq.project(camera); return [_tq.x, _tq.y, s.scale.x * ppu / camera.aspect / 2, s.scale.y * ppu / 2]; };
  for (const e of ents) { const ms = e.mesh; if (!ms || !ms.tag || !ms.tag.visible || !ms.cb || !ms.cb.visible) continue; // 말풍선이 이름표를 덮지 않게(위에서 내려다보면 높이 차이가 화면에서 작아져요)
    const t = rect(ms.tag); for (let k = 0; k < 16; k++) { const c = rect(ms.cb); if (c[1] - c[3] >= t[1] + t[3]) break; ms.cb.position.y += ms.tag.scale.y * 0.4; } }
  const placed = [box(me.mesh)];
  for (const e of ents) { const ms = e !== me && e.mesh, t = ms && ms.tag; if (!t || !t.visible) continue; t.renderOrder = 5;
    for (let k = 0; k < 3; k++) { const b = box(ms); const hit = placed.some(([x, y, w, h]) => Math.abs(b[0] - x) < w + b[2] && Math.abs(b[1] - y) < h + b[3]); if (!hit) { placed.push(b); break; } t.position.y += t.scale.y * 0.7; if (ms.cb) ms.cb.position.y += t.scale.y * 0.7; } }
}
function updateTag(e, dt) { // 닉네임표와 이모지를 알파카 머리 위에
  if (e === me && phase === 'lobby') { e.name = myName(); e.lv = myLv(); e.tt = P.tt || ''; } // 로비(광장)에서도 내 머리 위에 레벨·닉네임
  const ms = e.mesh, kind = e === me ? 'm' : e.human ? 'h' : 'b', lv = cleanLv(e.lv), tc = hidden === 3 && e.fbt ? fbNames()[e.fbt].c : '', mini = kind === 'b' && phase !== 'lobby' && !!tagNear && !tagNear.has(e) && !(lblFirst.visible && lblFirst.userData.e === e), key = (mini ? '' : e.name) + '|' + kind + '|' + lv + '|' + tc + '|' + fontGen + '|' + (e.tt || ''); if (ms.tagKey !== key) fontReady(e.name);
  if (ms.tagKey !== key) { if (ms.tag) { ms.root.remove(ms.tag); ms.tag.material.map.dispose(); ms.tag.material.dispose(); } ms.tag = nameTag(mini ? '' : e.name, kind, lv, tc, e.tt); ms.tag.position.set(0, ms.G.tagY, 0); ms.root.add(ms.tag); ms.tagKey = key; }
  const tk = tagK(); ms.tag.visible = (phase !== 'lobby' || !!e.pz || (e === me && lobOnMain)) && !(podium && podium.spot && podium.spot.has(e.id)); ms.tag.position.y = (e.under ? 0.45 : Math.max(ms.G.tagY, ms.hatTop || 0)) + 0.15 * (tk - 1) + (phase === 'lobby' ? 0.2 * tk : 0); ms.tag.scale.set(ms.tag.userData.sx * tk, 0.3 * tk, 1); // 모자를 쓰면 이름표가 모자 위로
  const spk = lv && lvTier(lv).sp; // 동·은·금 클로버는 반짝반짝
  if (spk && ms.tag.visible) {
    if (!ms.spark) { ms.spark = new THREE.Sprite(clvSparkMat); ms.spark.renderOrder = 7; ms.root.add(ms.spark); }
    const tw = Math.max(0, Math.sin(now2 / 260 + e.id)), sc = 0.05 + 0.13 * tw;
    tagOff.copy(camRight).applyAxisAngle(YAX, -ms.root.rotation.y).multiplyScalar(ms.tag.userData.clx - 0.05);
    ms.spark.visible = true; ms.spark.scale.set(sc, sc, 1); ms.spark.position.set(tagOff.x, ms.tag.position.y + 0.07, tagOff.z);
  } else if (ms.spark) ms.spark.visible = false;
  if (e.chatT > 0) e.chatT -= dt;
  if (e.chatT > 0 && ms.tag.visible) { // 채팅: 닉네임 위에 8글자까지 5초
    if (!ms.cb || ms.cbKey !== e.chatS) { if (ms.cb) { ms.root.remove(ms.cb); ms.cb.material.map.dispose(); ms.cb.material.dispose(); } ms.cb = chatBubble(e.chatS); ms.cbKey = e.chatS; ms.root.add(ms.cb); }
    ms.cb.visible = e.chatT > 0; ms.cb.position.set(0, ms.tag.position.y + 0.36 * tk, 0); ms.cb.scale.set(ms.cb.userData.sx * tk, 0.38 * tk, 1);
  } else if (ms.cb) ms.cb.visible = false;
  if (e.emoT > 0) {
    e.emoT -= dt;
    if (!ms.emo) { ms.emo = new THREE.Sprite(emoMats[1]); ms.emo.renderOrder = 6; ms.root.add(ms.emo); }
    ms.emo.material = emoMats[e.emoK] || emoMats[5]; ms.emo.visible = ms.tag.visible;
    const pop = 1 + Math.max(0, (e.emoT - 2.7) / 0.3) * 0.5, sc = 0.42 * pop;
    ms.emo.scale.set(sc, sc, 1);
    tagOff.copy(camRight).applyAxisAngle(YAX, -ms.root.rotation.y).multiplyScalar(ms.tag.userData.hw + 0.24);
    ms.emo.position.set(tagOff.x, ms.tag.position.y + Math.sin(now2 / 140) * 0.02, tagOff.z);
  } else if (ms.emo) ms.emo.visible = false;
}
let now2 = 0;
function emote(e, k) {
  if (!e || !EMOS[k] || (e.emoCd || 0) > clock) return;
  e.emoCd = clock + 0.7; e.emoK = k; e.emoT = 3;
  if (mode === 'host' && net) net.all({ t: 'emo', id: e.id, k });
}
const lblMe = label('나', '#2b2340'), lblFirst = label('1등', '#f59f00'), lblCard = label('카드', '#7048e8');
lblFirst.visible = lblCard.visible = false;
const ropes = [], lureMat = new THREE.LineBasicMaterial({ color: '#ff6fae' }); // 여우 유혹하기는 분홍 줄
const lureBeadGeo = new THREE.SphereGeometry(0.055, 8, 6), lureBeadMat = new THREE.MeshBasicMaterial({ color: '#ff5fa8' }), lureFx = []; // 유혹 줄은 분홍 구슬로 굵게, 끌려가는 쪽 머리 위엔 하트
const lureHeartMat = new THREE.SpriteMaterial({ map: tex(64, 64, (g2, w2, h2) => { g2.fillStyle = '#ff4f9a'; g2.beginPath(); g2.moveTo(32, 56); g2.bezierCurveTo(4, 36, 6, 10, 22, 10); g2.bezierCurveTo(28, 10, 32, 15, 32, 20); g2.bezierCurveTo(32, 15, 36, 10, 42, 10); g2.bezierCurveTo(58, 10, 60, 36, 32, 56); g2.fill(); g2.fillStyle = 'rgba(255,255,255,0.7)'; g2.beginPath(); g2.arc(20, 20, 5, 0, 7); g2.fill(); }), depthWrite: false, transparent: true });
function lureFxAt(i) { if (!lureFx[i]) { const gr = new THREE.Group(); for (let k = 0; k < 10; k++) gr.add(new THREE.Mesh(lureBeadGeo, lureBeadMat)); const h = new THREE.Sprite(lureHeartMat); h.scale.set(0.38, 0.38, 1); h.renderOrder = 6; scene.add(gr); scene.add(h); lureFx[i] = { gr, h }; } return lureFx[i]; }
const rope = new THREE.Line(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 12 }, () => new THREE.Vector3())), new THREE.LineBasicMaterial({ color: '#7a4a24' }));
rope.visible = false; rope.frustumCulled = false; scene.add(rope);

// 침, 금색 1등
const dropGeo = new THREE.SphereGeometry(0.07, 8, 6), dropMat = new THREE.MeshLambertMaterial({ color: '#7fd8ff', emissive: '#1a5a7a' });
const sweatGeo = new THREE.SphereGeometry(0.045, 8, 6).scale(1, 1.6, 1), sweatMat = new THREE.MeshLambertMaterial({ color: '#bfeaff', emissive: '#3b8fbf', transparent: true, opacity: 0.9 });
const spitGeo = new THREE.SphereGeometry(0.07, 8, 6), spitMat = new THREE.MeshLambertMaterial({ color: '#e6fbff', emissive: '#4aa8c8' });
const spitPool = [], spits = [];
const iceGeo = new THREE.BoxGeometry(0.95, 1.3, 1.15), iceMat = new THREE.MeshLambertMaterial({ color: '#bfeeff', emissive: '#2a6a8a', transparent: true, opacity: 0.45, depthWrite: false });
const spitLbls = {}; function spitLabel(sp) { sp = cleanSp(sp); if (!spitLbls[sp]) { spitLbls[sp] = label(SPECIES[sp].Bs || '!', '#2aa7d9'); spitLbls[sp].visible = false; } return spitLbls[sp]; }
let lblSpit = spitLabel('alpaca'), lblSpitT = 0;
const starTex = tex(64, 64, (g, w, h) => { g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 7 : 30; g.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } g.closePath(); g.fill(); });
const sparkMat = new THREE.PointsMaterial({ map: starTex, color: '#ffe066', size: 0.22, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
const sparkPts = []; for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2, r = 0.45 + (i % 3) * 0.12; sparkPts.push(new THREE.Vector3(Math.cos(a) * r, (i % 5) * 0.16 - 0.2, Math.sin(a) * r)); }
const sparkle = new THREE.Points(new THREE.BufferGeometry().setFromPoints(sparkPts), sparkMat); sparkle.visible = false; scene.add(sparkle);
const silverMat = sparkMat.clone(); silverMat.color.set('#eef4ff'); const silverSparks = [];
let goldE = null;
function setGold(e) {
  if (e === goldE) return;
  if (goldE && goldE !== e && goldE.mesh) { goldE.mesh.mat.color.set(silvers.has(goldE) && gameMode !== 'team' ? '#dfe7f2' : goldE.isPlayer ? myColor() : goldE.baseColor || '#ffffff'); goldE.mesh.mat.emissive.setRGB(0, 0, 0); }
  goldE = e || null;
  if (goldE) { if (!goldE.baseColor) goldE.baseColor = '#' + goldE.mesh.mat.color.getHexString(); if (gameMode !== 'team') goldE.mesh.mat.color.set('#ffc928'); lblFirst.visible = true; /* 팀전은 팀 색 그대로, 반짝이만 */ lblFirst.userData.e = goldE; }
  else lblFirst.visible = false;
}
function frontTarget(e) { // 앞쪽 SPIT_RANGE칸 안에서 처음 만나는 알파카
  const h = Math.floor(e.size / 2), s = e.size;
  let x = e.fx > 0 ? e.gx + s : e.fx < 0 ? e.gx - 1 : e.gx + h, y = e.fy > 0 ? e.gy + s : e.fy < 0 ? e.gy - 1 : e.gy + h;
  for (let i = 0; i < SPIT_RANGE; i++, x += e.fx, y += e.fy) {
    if (x < 0 || y < 0 || x >= W || y >= H) return { t: null, x: x - e.fx, y: y - e.fy };
    const o = occ[y * W + x]; if (o >= 0 && o !== e.id) return { t: ents[o], x, y };
    if (chestAt(x, y)) return { t: null, chest: chestAtC(x, y), x, y }; // 보물상자도 맞혀요
  }
  return { t: null, x: x - e.fx, y: y - e.fy };
}
function spit(e) { // 기술 B: 침뱉기·하악질·짖기·부리쪼기·낼름
  if (phase !== 'answer' || e.spitCd > 0 || !e.alive || e.fly) return;
  e.spitCd = CC_SP.has(e.sp) ? CC_CD : SPIT_CD; e.sc = (e.sc || 0) + 1;
  skillBFx(e, true);
}
function hitLater(e, t, delay) { if (t) spits.push({ m: null, t: -delay, d: 0, target: t.id, from: e.id }); }
function chestLater(e, delay, c) { for (const k of [].concat(c)) spits.push({ m: null, t: -delay, d: 0, target: -1, from: e.id, chest: k }); }
function chestNear(e, cells) { return chests.filter(c => !c.open && cells.some(([x, y]) => x === c.x && y === c.y)); }
function ringCells(e) { const s = e.size, c = []; for (let x = e.gx - 1; x <= e.gx + s; x++) for (let y = e.gy - 1; y <= e.gy + s; y++) if (!(x >= e.gx && x < e.gx + s && y >= e.gy && y < e.gy + s)) c.push([x, y]); return c; }
function lineCells(e, n) { const c = []; for (let k = 1; k <= n; k++) for (const [x0, y0] of edgeCells(e, e.fx, e.fy)) c.push([x0 + e.fx * (k - 1), y0 + e.fy * (k - 1)]); return c; }
function peckCell(e) { const [cx, cy] = centerCell(e), h = Math.floor(e.size / 2); return [cx + e.fx * (h + 1), cy + e.fy * (h + 1)]; }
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
  const sp = bsp(e.sp); e.spitT = e.spitD = B_DUR[e.sp] || B_DUR[sp] || 0.4;
  if (e.sp === 'fox' || e.sp === 'wolf' || e.sp === 'penguin' || OWN_B.has(e.sp)) { ownBFx(e, real); if (OWN_B.has(e.sp) && (e.isPlayer || e === me)) bLabel(e); return; }
  if (sp === 'alpaca' || sp === 'mole') { spitFx(e, real ? frontTarget(e) : clientFront(e), real); return; }
  let hit = [];
  if (sp === 'cat') { if (real) { for (const id of ringHits(e)) { hit.push(ents[id]); hitLater(e, ents[id], 0.25); } chestLater(e, 0.25, chestNear(e, ringCells(e))); } hissFx(e); }
  else if (sp === 'bichon') { if (real) { for (const o of lineHits(e, SPIT_RANGE)) { hit.push(o.t); hitLater(e, o.t, 0.12 + o.k * 0.09); } chestLater(e, 0.3, chestNear(e, lineCells(e, SPIT_RANGE))); } barkFx(e); }
  else if (sp === 'bird') { const t = real ? peckTarget(e) : null; if (t) { hit.push(t); hitLater(e, t, 0.2); } else if (real) chestLater(e, 0.2, chestNear(e, [peckCell(e)])); }
  else if (sp === 'lizard') { const f = real ? frontTarget(e) : clientFront(e); tongueFx(e, f); if (real && f.t) { hit.push(f.t); hitLater(e, f.t, 0.35); } if (real && f.chest) chestLater(e, 0.35, f.chest); }
  if (e.isPlayer || hit.some(t => t.isPlayer)) {
    bLabel(e);
    if (sp === 'cat') beep(320, 0.35, 'sawtooth', 0.035, 140); else if (sp === 'bichon') { beep(620, 0.1, 'square', 0.04, 380); setTimeout(() => beep(620, 0.1, 'square', 0.04, 380), 260); }
    else if (sp === 'bird') { beep(1500, 0.05, 'triangle', 0.05); setTimeout(() => beep(1500, 0.05, 'triangle', 0.05), 300); } else beep(700, 0.2, 'sine', 0.04, 1300);
  }
}
function spitFx(e, f, real) {
  e.spitT = 0.4;
  const sz = e.size > 1 ? 2.7 : 1;
  const a = new THREE.Vector3(e.rx + e.fx * 0.45 * sz, e.mesh.G.mouth * sz, e.rz + e.fy * 0.45 * sz);
  const b = f.t ? new THREE.Vector3(f.t.rx, (f.t.mesh.G.head[0] - 0.1) * (f.t.size > 1 ? 2.7 : 1), f.t.rz) : new THREE.Vector3(wx(f.x), 0.1, wz(f.y));
  let m = spitPool.find(x => !x.visible && !spits.some(s2 => s2.m === x)); if (!m) { m = new THREE.Mesh(spitGeo, spitMat); scene.add(m); spitPool.push(m); }
  m.visible = false;
  spits.push({ m, a, b, t: -0.18, d: 0.22 + a.distanceTo(b) * 0.04, target: real && f.t ? f.t.id : -1, from: e.id, chest: real && f.chest ? f.chest : null });
  if ((e.isPlayer || (f.t && f.t.isPlayer)) && !f.quiet) { lblSpit.visible = false; lblSpit = spitLabel(e.sp); lblSpit.visible = true; lblSpit.userData.e = e; lblSpitT = 0.8; beep(900, 0.12, 'sawtooth', 0.04, 300); }
}
// 기술 B 효과: 짖는 소리 음파, 하악질 둘레 파동, 도마뱀 혀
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
// 먹구름·비·번개 그리기 (방장·손님 모두 phase 시간으로)
const cloudMat = new THREE.MeshLambertMaterial({ color: '#4b4f5e', transparent: true, opacity: 0.9, depthWrite: false }), cloudGeo = new THREE.SphereGeometry(1, 10, 8);
const shadeMat = new THREE.MeshBasicMaterial({ color: '#10131c', transparent: true, opacity: 0.3, depthWrite: false }), shadeGeo = new THREE.CircleGeometry(0.45, 20).rotateX(-Math.PI / 2);
const rainMat = new THREE.MeshBasicMaterial({ color: '#9fd3ff', transparent: true, opacity: 0.85 }), rainGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.35, 4);
const boltMat = new THREE.MeshBasicMaterial({ color: '#fff27a' }), glowMat = new THREE.MeshBasicMaterial({ color: '#ffe95c', transparent: true, depthWrite: false }), glowGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const CLOUD_Y = 4.2, boltGeos = [0, 1, 2].map(v => { const pts = [], n = 7; for (let i = 0; i <= n; i++) pts.push(new THREE.Vector3(i === 0 || i === n ? 0 : (((i * 7 + v * 3) % 5) - 2) * 0.12, CLOUD_Y - 0.4 - (CLOUD_Y - 0.45) * i / n, i === 0 || i === n ? 0 : (((i * 3 + v * 5) % 5) - 2) * 0.08)); const path = new THREE.CurvePath(); for (let i = 0; i < n; i++) path.add(new THREE.LineCurve3(pts[i], pts[i + 1])); return new THREE.TubeGeometry(path, 28, 0.06, 5, false); });
const stormObjs = [];
function stormObj(i) {
  if (stormObjs[i]) return stormObjs[i];
  const g = new THREE.Group(), cloud = new THREE.Group();
  for (const [x, y, z, r] of [[0, 0, 0, 0.55], [0.5, -0.05, 0.1, 0.42], [-0.5, -0.05, -0.05, 0.42], [0.2, 0.25, -0.1, 0.4], [-0.25, 0.2, 0.15, 0.38]]) { const m = new THREE.Mesh(cloudGeo, cloudMat); m.position.set(x, y, z); m.scale.setScalar(r); cloud.add(m); }
  { const P = pm('storm-cloud'); if (P) { cloud.clear(); P.g.scale.setScalar(1.1); cloud.add(P.g); } }
  cloud.position.y = CLOUD_Y; g.add(cloud);
  const shade = new THREE.Mesh(shadeGeo, shadeMat); shade.position.y = 0.03; g.add(shade);
  const rain = new THREE.Group(); for (let k = 0; k < 7; k++) { const d = new THREE.Mesh(rainGeo, rainMat); d.userData = { x: Math.cos(k * 2.4) * 0.35, z: Math.sin(k * 2.4) * 0.3, ph: k / 7 }; rain.add(d); } g.add(rain);
  const bolt = new THREE.Mesh(boltGeos[i % 3], boltMat); g.add(bolt);
  const glow = new THREE.Mesh(glowGeo, glowMat.clone()); glow.position.y = 0.04; g.add(glow);
  g.visible = false; scene.add(g); return (stormObjs[i] = { g, cloud, shade, rain, bolt, glow });
}
let thunderN = 0;
function stormDraw(now) {
  const on = phase === 'answer' ? storms.length : 0;
  for (let i = 0; i < Math.max(on, stormObjs.length); i++) {
    const c = i < on ? storms[i] : null, a = c ? pt - c.t0 : -1;
    if (!c || a < 0 || a > STRIKE + 0.9) { if (stormObjs[i]) stormObjs[i].g.visible = false; continue; }
    const o = stormObj(i), inA = Math.min(1, a / 0.5), outA = a > STRIKE + 0.5 ? Math.max(0, 1 - (a - STRIKE - 0.5) / 0.4) : 1;
    o.g.visible = true; o.g.position.set(wx(c.x), 0, wz(c.y));
    o.cloud.scale.setScalar(0.6 + 0.4 * inA * outA); o.cloud.position.x = Math.sin(now / 400 + i) * 0.06;
    o.shade.material.opacity = 0.3; o.shade.visible = inA * outA > 0.3;
    const raining = a > 0.4 && a < STRIKE + 0.4; o.rain.visible = raining;
    if (raining) for (const d of o.rain.children) { const u = (a * 1.6 + d.userData.ph) % 1; d.position.set(d.userData.x, CLOUD_Y - 0.35 - u * (CLOUD_Y - 0.4), d.userData.z); }
    const b = a - STRIKE; o.bolt.visible = b >= 0 && b < 0.28 && ((now / 45 | 0) % 3 !== 0);
    o.glow.visible = b >= 0 && b < 0.8; if (o.glow.visible) { o.glow.material.opacity = 0.75 * (1 - b / 0.8); }
    if (b >= 0 && !c.boom) { c.boom = true; if (thunderN++ % 2 === 0) beep(70, 0.35, 'sawtooth', 0.035, 35); }
  }
}
// 보물상자와 하트 그리기 (여러 개)
const chestWood = lam('#9a5b2c'), chestGold = new THREE.MeshLambertMaterial({ color: '#ffcf3a', emissive: '#5a3a00' });
const chestBodyG = new THREE.BoxGeometry(0.66, 0.38, 0.5), chestBandG = new THREE.BoxGeometry(0.06, 0.4, 0.52), chestLidG = new THREE.CylinderGeometry(0.25, 0.25, 0.66, 14, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), chestLockG = new THREE.BoxGeometry(0.12, 0.14, 0.05);
const heartShape = new THREE.Shape(); heartShape.moveTo(0, -0.3); heartShape.bezierCurveTo(-0.05, -0.2, -0.35, -0.05, -0.35, 0.12); heartShape.bezierCurveTo(-0.35, 0.3, -0.1, 0.36, 0, 0.18); heartShape.bezierCurveTo(0.1, 0.36, 0.35, 0.3, 0.35, 0.12); heartShape.bezierCurveTo(0.35, -0.05, 0.05, -0.2, 0, -0.3);
const heartGeo = new THREE.ExtrudeGeometry(heartShape, { depth: 0.12, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2, curveSegments: 10 }).translate(0, 0, -0.06), heartMat = new THREE.MeshLambertMaterial({ color: '#ff4d7a', emissive: '#7a0a2a' });
const starShape = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.07 : 0.17, a = i / 10 * Math.PI * 2 + Math.PI / 2; i ? starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r) : starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
const starGeo = new THREE.ShapeGeometry(starShape), starMat = new THREE.MeshBasicMaterial({ color: '#ffd83a', side: THREE.DoubleSide }), charmGeo = new THREE.ShapeGeometry(heartShape).scale(0.45, 0.45, 0.45), charmMat = new THREE.MeshBasicMaterial({ color: '#ff7aa8', side: THREE.DoubleSide });
function headRing(ms, key, geo, mat, on, now, sp) { // 머리 위로 도는 별(마비)·하트(춤에 홀림)
  if (!on) { if (ms[key]) ms[key].visible = false; return; }
  if (!ms[key]) { ms[key] = new THREE.Group(); for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(geo, mat); m.userData.ph = i / 3; ms[key].add(m); } ms.root.add(ms[key]); }
  const r = ms[key]; r.visible = true; r.position.y = (ms.G.tagY || 1.3) - 0.22;
  for (const m of r.children) { const a = (now / 1000 * sp + m.userData.ph) * Math.PI * 2; m.position.set(Math.cos(a) * 0.38, Math.sin(a * 2) * 0.04, Math.sin(a) * 0.38); m.lookAt(camera.position); }
}
const chestObjs = [];
const snowW = new THREE.MeshLambertMaterial({ color: '#f8fbff' }), snowK = new THREE.MeshLambertMaterial({ color: '#222222' }), snowO = new THREE.MeshLambertMaterial({ color: '#ff8a3d' }), snowR = new THREE.MeshLambertMaterial({ color: '#e03131' });
function snowTint(g, on) { if (g.userData.tint === on) return; g.userData.tint = on; g.traverse(o => { if (!o.isMesh || !o.material || !o.material.emissive) return; if (!o.userData.ownM) { o.material = o.material.clone(); o.userData.ownM = 1; o.userData.e0 = o.material.emissive.clone(); } o.material.emissive.copy(on ? new THREE.Color('#ff3030') : o.userData.e0); }); }
function snowmanObj() { // 펭귄 눈사람
  { const P = pm('snowman'); if (P) { const g = new THREE.Group(); g.add(P.g); scene.add(g); return g; } }
  const g = new THREE.Group(), S = (r, y, m) => { const s = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), m); s.position.y = y; g.add(s); return s; };
  S(0.34, 0.32, snowW); S(0.25, 0.8, snowW); const h = S(0.17, 1.15, snowW);
  for (const x of [-0.07, 0.07]) { const ey = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), snowK); ey.position.set(x, 1.2, 0.15); g.add(ey); }
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.16, 8).rotateX(Math.PI / 2), snowO); nose.position.set(0, 1.15, 0.22); g.add(nose);
  const sc = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.045, 6, 16).rotateX(Math.PI / 2), snowR); sc.position.y = 0.98; g.add(sc);
  scene.add(g); return g;
}
function chestObj(i) {
  if (chestObjs[i]) return chestObjs[i];
  { const P = pm('chest'); if (P) { const g = new THREE.Group(); g.add(P.g); scene.add(g); const heart = new THREE.Mesh(heartGeo, heartMat); scene.add(heart); return (chestObjs[i] = { g, lidG: P.nodes.lid || new THREE.Group(), heart }); } }
  const g = new THREE.Group(), lidG = new THREE.Group();
  const body = new THREE.Mesh(chestBodyG, chestWood); body.position.y = 0.19; g.add(body);
  for (const x of [-0.24, 0.24]) { const band = new THREE.Mesh(chestBandG, chestGold); band.position.set(x, 0.19, 0); g.add(band); }
  const lid = new THREE.Mesh(chestLidG, chestWood); lid.position.set(0, 0, 0.25); lidG.add(lid);
  const lock = new THREE.Mesh(chestLockG, chestGold); lock.position.set(0, -0.02, 0.51); lidG.add(lock);
  lidG.position.set(0, 0.38, -0.25); g.add(lidG); scene.add(g);
  const heart = new THREE.Mesh(heartGeo, heartMat); scene.add(heart);
  return (chestObjs[i] = { g, lidG, heart });
}
const snowSeen = new Map(), snowBits = [], snowBitG = new THREE.SphereGeometry(0.09, 7, 5);
function boomFx(x, z) { // 폭발: 하얀 빛·충격 고리·쿵 소리(모든 화면)
  beep(110, 0.35, 'sawtooth', 0.09, 45); beep(700, 0.12, 'square', 0.04, 200);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.62, 36).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#e7f5ff', transparent: true, opacity: 0.9, depthWrite: false })); ring.position.set(x, 0.06, z); scene.add(ring);
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.6, 14, 10), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85, depthWrite: false })); glow.position.set(x, 0.7, z); scene.add(glow);
  const t0 = performance.now(), tick = () => { const u = Math.min(1, (performance.now() - t0) / 380); ring.scale.setScalar(1 + u * 3.2); ring.material.opacity = 0.9 * (1 - u); glow.scale.setScalar(1 + u * 1.6); glow.material.opacity = 0.85 * (1 - u); if (u < 1) requestAnimationFrame(tick); else { scene.remove(ring); scene.remove(glow); ring.geometry.dispose(); glow.geometry.dispose(); } }; requestAnimationFrame(tick);
}
function snowBurst(x, z) { // 눈사람이 부서지는 모습: 눈덩이 조각이 사방으로 튀어요
  for (let k = 0; k < 16; k++) { const m = new THREE.Mesh(snowBitG, k === 0 ? snowO : k === 1 ? snowR : snowW), a = k / 16 * Math.PI * 2 + Math.random() * 0.4, v = 1.6 + Math.random() * 1.6;
    m.position.set(x, 0.35 + Math.random() * 0.8, z); m.scale.setScalar(0.6 + Math.random() * 1.2); scene.add(m); snowBits.push({ m, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 2.5 + Math.random() * 2, t: 0 }); }
}
function chestDraw(dt, now) {
  { const live = new Set(); for (const c of chests) if (c.snow) { live.add(c.id); if (mode === 'client') c.snowT = (c.snowT || 0) + dt; snowSeen.set(c.id, [c.rx != null ? c.rx : wx(c.x), c.rz != null ? c.rz : wz(c.y), c.snowT || 0]); }
    for (const [id, p] of snowSeen) if (!live.has(id)) { snowSeen.delete(id); if (phase === 'answer') { snowBurst(p[0], p[1]); if (p[2] > SNOW_FUSE - 0.5) { snowBurst(p[0], p[1]); boomFx(p[0], p[1]); } } }
    for (let i = snowBits.length - 1; i >= 0; i--) { const b = snowBits[i]; b.t += dt; b.vy -= 9 * dt; b.m.position.x += b.vx * dt; b.m.position.z += b.vz * dt; b.m.position.y = Math.max(0.05, b.m.position.y + b.vy * dt); if (b.m.position.y <= 0.05) { b.vx *= 0.8; b.vz *= 0.8; }
      b.m.scale.multiplyScalar(b.t > 0.6 ? Math.max(0, 1 - dt * 5) : 1); if (b.t > 1.1) { scene.remove(b.m); snowBits.splice(i, 1); } } }
  const show = phase !== 'lobby' && phase !== 'result' && phase !== 'loading', n = show ? chests.length : 0;
  for (let i = 0; i < Math.max(n, chestObjs.length); i++) {
    const c = i < n ? chests[i] : null; if (!c) { if (chestObjs[i]) { chestObjs[i].g.visible = chestObjs[i].heart.visible = false; if (chestObjs[i].snow) chestObjs[i].snow.visible = false; } continue; }
    const o = chestObj(i); o.g.visible = !c.taken; o.heart.visible = c.open && !c.taken;
    if (!o.snow) { o.snow = snowmanObj(); } o.snow.visible = !!c.snow; if (c.snow) { o.g.visible = false; o.heart.visible = false; }
    if (c.shake > 0) c.shake = Math.max(0, c.shake - dt);
    if (c.drop > 0) c.drop = Math.max(0, c.drop - dt * 1.6); // 하늘에서 떨어지기
    c.lidA = (c.lidA || 0) + ((c.open ? 1 : 0) - (c.lidA || 0)) * Math.min(1, dt * 6);
    if (c.rx == null) { c.rx = wx(c.x); c.rz = wz(c.y); } const kk = Math.min(1, dt * 10); c.rx += (wx(c.x) - c.rx) * kk; c.rz += (wz(c.y) - c.rz) * kk; if (c.hop > 0) c.hop = Math.max(0, c.hop - dt * 3);
    o.g.position.set(c.rx + Math.sin(now / 25) * 0.05 * (c.shake / 0.4), 0.02 + 7 * c.drop * c.drop + Math.sin((c.hop || 0) * Math.PI) * 1.2, c.rz); o.g.rotation.y = Math.PI / 8 + c.drop * 3;
    o.lidG.rotation.x = -1.9 * c.lidA + (c.shake > 0 ? Math.sin(now / 20) * 0.08 : 0);
    if (c.snow) { const s = Math.min(1, (c.sa = (c.sa || 0) + dt * 4)); o.snow.position.set(c.rx + Math.sin(now / 25) * 0.05 * (c.shake / 0.4), 0.02, c.rz); const fu = Math.min(1, (c.snowT || 0) / SNOW_FUSE), late = (c.snowT || 0) > SNOW_FUSE - 1; o.snow.scale.setScalar((0.3 + 0.7 * s) * (1 + fu * 0.28 + (late ? Math.sin(now / 35) * 0.04 : 0))); snowTint(o.snow, late && Math.sin(now / 60) > 0 ? 1 : 0); } // 3초 동안 점점 부풀고 마지막 1초는 빨갛게 깜박여요
    if (o.heart.visible) { o.heart.position.set(c.rx, 0.75 + 0.35 * c.lidA + Math.sin(now / 300 + i) * 0.08, c.rz); o.heart.rotation.y = now / 500 + i; o.heart.scale.setScalar(0.4 + 0.6 * c.lidA); }
  }
}
function spitTick(dt) {
  for (let i = spits.length - 1; i >= 0; i--) {
    const sp = spits[i]; sp.t += dt;
    if (sp.t < 0) { if (sp.m) sp.m.visible = false; continue; }
    if (sp.t >= sp.d) {
      if (sp.m) sp.m.visible = false; spits.splice(i, 1);
      if (sp.chest) chestHit(ents[sp.from], sp.chest);
      const t = sp.target >= 0 ? ents[sp.target] : null;
      if (t && t.alive) {
        if (t.shield || t.shell > 0) { t.knock = 0.2; continue; }
        if (t.under) continue;
        throwRider(t); // 땅속 두더지는 안 맞아요
        const fsp0 = ents[sp.from].sp || 'alpaca', fsp = bsp(fsp0), fs = SPECIES[fsp0] || SPECIES.alpaca;
        t.spitBan = SPIT_BAN; t.knock = 0.25; t.banBy = fs.B; ents[sp.from].hits = (ents[sp.from].hits || 0) + 1; // 마비: 모든 기술 B와 같은 2초
        if (fsp === 'lizard') t.slow = SPIT_BAN; // 낼름: 마비 동안 이동 속도 절반
        if (t.human) { say(t, `${esc(ents[sp.from].name)}의 ${fs.B}에 당했어요!<br>${SPIT_BAN}초 동안 ${t.sp === 'mole' ? '점프를 못 하고 땅속 시간이 절반이에요' : '모든 기술과 점프를 못 해요'}${fsp === 'lizard' ? '<br>움직임도 절반으로 느려져요' : ''}`, 1.6); if (t === me) beep(250, 0.25, 'sine', 0.06, 120); }
        else if (ents[sp.from].human) say(ents[sp.from], `${esc(t.name)}에게 ${fs.B} 명중! ${SPIT_BAN}초 동안 묶였어요`, 1.2);
      }
    }
  }
}

// ---------- 소리 ----------
let actx = null;
function beep(f, d = 0.12, type = 'sine', v = 0.08, f2) {
  if (!actx || P.mute) return;
  try { const o = actx.createOscillator(), g = actx.createGain(); o.type = type; o.frequency.value = f; if (f2) o.frequency.exponentialRampToValueAtTime(f2, actx.currentTime + d); g.gain.value = v; g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + d); o.connect(g); g.connect(actx.destination); o.start(); o.stop(actx.currentTime + d); } catch (e) {}
}

// ---------- 게임 상태 ----------
let myReady = false, hostOpen = false; // 친구 방 손님의 레디 상태, 방장 방이 열렸는지
let Q = [], qs = [], round = 0, phase = 'loading', pt = 0, speed = 1, camMode = 'follow', specE = null; // specE: 탈락 뒤 따라 볼 알파카
let heartCards = []; // 하트에서 나온 카드: 다음 문제 시작에 발동
let pending = null, roundFx = {}, roundFirst = null, judgeStage = 0, lastBeep = -1;
let mode = 'solo', net = null, roomCode = '', roster = [], pickDeadline = 0, pickHand = null, sendT = 0;
const keys = new Set();

function botNameSet() { return new Set(BOTS); }
function myName() { let n = (P.name || '').trim() || '나의 알파카'; if (botNameSet().has(n)) n += '(나)'; return n; }

function newGame() {
  const seatsH = mode === 'host' ? roster.filter(p => p.pid !== 'host') : [];
  applyArena(window.__oxArena && ARENAS[window.__oxArena] ? window.__oxArena : pick(ARENA_KEYS)); af = afNew(); // 경기장 7곳 중 무작위
  for (const p of roster) { p.ready = false; p.wait = false; } // 다음 판은 다시 레디
  waitRoom = false; $('mWait').classList.add('hide');
  for (const e of ents) scene.remove(e.mesh.root);
  goldE = null; spits.length = 0; spitPool.forEach(m => m.visible = false); fxClear(); holesClear(); snowsClear(); outClear(); setShrink(0); storms = []; chests = []; clearSilver();
  occ.fill(-1); ents = []; clock = 0; round = 0; pending = null; heartCards = []; hidReset(); speed = 1; puddles.clear(); xpDone = false; coinDone = false; rankDone = false; potDone = false; coinMap = null; revUntil = 0; revTk.clear(); acctGid = (roomCode || 'solo') + '-' + Date.now().toString(36);
  // 문제 20개: 최근에 나온 문제는 피해서 무작위
  const recent = new Set(store.seen.slice(-900));
  const oldG = mode === 'host' && roster.some(p => p.pid && p.pid !== 'host' && !(p.qv >= 2)), qs0 = oldG ? qs.filter(q => q.id <= 3000) : qs; // 옛 화면 손님이 있으면 그 화면에도 있는 문제(3,000개)만 내요
  const tq = roomTopic !== 'all' ? qs0.filter(q => q.cat === roomTopic) : qs0, src = tq.length >= ROUNDS ? tq : qs0; // 고른 주제의 문제만(옛 화면 손님이 있어 음악·영화를 못 내면 모든 주제로)
  let pool = src.filter(q => !recent.has(q.id)); if (pool.length < ROUNDS) pool = src.slice();
  Q = shuffle(pool.slice()).slice(0, ROUNDS);
  if (oldG && tq.length < ROUNDS && roomTopic !== 'all') try { netNote('예전 화면을 쓰는 손님이 있어 이번 판은 ' + topicName(roomTopic) + ' 대신 모든 주제로 내요. 모두 새로고침하면 돼요.', true); } catch (e) {}
  store.seen = store.seen.concat(Q.map(q => q.id)).slice(-1500); save();
  const neutral = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (regionAt(x, y) === 'N') neutral.push([x, y]);
  shuffle(neutral);
  const nH = 1 + seatsH.length, total = nH + Math.max(0, Math.min(PLAYERS - nH, P.bots | 0)); let nB = 0, nW = 0;
  for (let i = 0; i < total; i++) {
    const isP = i === 0, rm = i > 0 && i < nH ? seatsH[i - 1] : null, ai = !isP && !rm ? roomAIList()[i - nH] : null, sp = isP ? cleanSp(P.sp) : rm ? cleanSp(rm.sp) : ai ? cleanSp(ai.s) : botSp();
    const tm = gameMode === 'team' ? (isP ? P.team : rm ? (rm.team === 'W' ? 'W' : 'B') : (nB <= nW ? 'B' : 'W')) : null; if (tm === 'B') nB++; else if (tm === 'W') nW++; // 팀전: 흑·백만, AI는 인원 맞춰 나눠요
    const color = tm ? '#ffffff' : isP ? myColor() : rm ? cleanColor(rm.color) : '#ffffff'; // AI는 원래 털색, 사람은 직접 고른 색만
    const e = { id: i, isPlayer: isP, human: isP || !!rm, remote: rm ? rm.pid : null, hat: isP ? P.hat : rm ? rm.hat : 'none', gl: isP ? P.gl : rm ? rm.gl : 'none', ti: isP ? P.ti : rm ? rm.ti : 'none', inp: null, kc: 0, sc: 0, flc: 0, name: isP ? myName() : rm ? rm.name : ai ? ai.n : BOTS[i - nH], gx: 0, gy: 0, size: 1, fx: 0, fy: -1, alive: true, score: 0, firsts: 0, moveCd: 0, kickCd: 0, kickT: 0, spitCd: 0, spitT: 0, spitBan: 0, region: 'N', enter: Infinity, shield: false, leashBy: -1, leashOn: -1, fly: null, fall: null, out: 0, bot: {}, rx: 0, rz: 0, hop: 0, knock: 0, sp, ride: -1, rider: -1, under: 0, mesh: makeAlpacaMesh(color, sp), outRound: 0, lv: isP ? myLv() : rm ? cleanLv(rm.lv) : 0, tt: isP ? P.tt || '' : rm ? cleanTt(rm.tt) : '', team: tm };
    ents.push(e);
  }
  me = ents[0];
  const startCell = [11, H - 1]; // 내 자리: 남쪽 가운데
  place(me, startCell[0], startCell[1]);
  let k = 0;
  for (const e of ents) { if (e === me) continue; while (k < neutral.length && !canPlace(e, neutral[k][0], neutral[k][1])) k++; place(e, neutral[k][0], neutral[k][1]); k++; }
  for (const e of ents) { e.rx = wx(e.gx); e.rz = wz(e.gy); e.fy = e.gy < H / 2 ? 1 : -1; }
  for (const e of ents) if (e.human) setHat(e, e.hat);
  if (mode === 'host' && net) for (const e of ents) if (e.remote) net.to(e.remote, { t: 'start', you: e.id, gd: acctGid, qids: Q.map(q => q.id), seats: ents.map(f => ({ s: f.sp, n: f.name, c: '#' + f.mesh.mat.color.getHexString(), h: f.hat, g: f.gl || 'none', ti: f.ti || 'none', hu: f.human ? 1 : 0, x: f.gx, y: f.gy, l: f.lv || 0, tm: f.team || '', tt: f.tt || '' })), gm: gameMode, ar: arena });
  $('lobby').classList.add('hide'); $('friends').classList.add('hide'); closeForGame(); setTimeout(boardWant, 0); $('hud').classList.remove('hide'); setKeysHint();
  $('spd').classList.add('hide'); $('quit').classList.add('hide');
  $('qtext').textContent = '곧 시작해요!'; $('qmeta').style.visibility = 'hidden'; $('qans').textContent = ''; timerShow('', 'read');
  camMode = 'follow'; specE = null;
  $('spd').textContent = '빠르게 ×3';
  setPhase('intro'); sayAll(`${ents.length}마리 입장 완료! 이번 경기장은 <b>${ARENAS[arena].n}</b><br>${ARENAS[arena].tip}`, 3);
}
function setPhase(p) { phase = p; pt = 0; if (p !== 'result' && podium) podiumEnd(); }
function setShrink(n) { // 땅 크기: n줄씩 안쪽으로
  n = Math.max(0, Math.min(SHR_MAX, n | 0)); if (n === SHR) return false; SHR = n;
  const m = FS - 2 * n;
  for (const k in fields) { const f = fields[k], mt = f.top.material[2]; mt.map = f.texs[m] || (f.texs[m] = fieldTex(f.col, k, m)); mt.needsUpdate = true; f.sc = m / FS; }
  for (const e of ents) updateRegion(e); if (mode !== 'client') chests = chests.filter(c => !chestLost(c)); return true; // 땅이 줄면 그 자리의 보물상자도 없어져요
}
let storms = [];
const CHEST_HITS = 3; let chests = [], chestSeq = 0; const silvers = new Set(); // 퀴즈마다 보물상자(카드로 5개 더): 밀기·마비 공격 3번 맞으면 열려 하트, 하트를 얻으면 그 퀴즈는 무조건 살아남아요
const chestOnLand = c => { const m = FS - 2 * SHR, y0 = F_Y0 + SHR; if (c.y < y0 || c.y >= y0 + m) return false; for (const x0 of [O_X0, X_X0]) if (c.x >= x0 + SHR && c.x < x0 + SHR + m) return true; return false; };
const chestLost = c => { if (c.snow || c.taken) return false; const inOrig = c.y >= F_Y0 && c.y < F_Y0 + FS && ((c.x >= O_X0 && c.x < O_X0 + FS) || (c.x >= X_X0 && c.x < X_X0 + FS)); return inOrig && !chestOnLand(c); }; // 줄어 사라진 O·X 칸 위
const chestAtC = (x, y) => chests.find(c => !c.open && c.x === x && c.y === y) || null, chestAt = (x, y) => !!chestAtC(x, y);
function chestNew(drop) {
  let x, y, g = 0;
  const m = FS - 2 * SHR; if (m <= 0) return null;
  do { x = (Math.random() < 0.5 ? O_X0 : X_X0) + SHR + Math.floor(Math.random() * m); y = F_Y0 + SHR + Math.floor(Math.random() * m); } while (!chestFree(x, y, null) && g++ < 80); // 12-24: 지금 설 수 있는 O·X 칸에만
  if (!chestFree(x, y, null)) return null; // 빈 칸이 없으면 이번엔 안 나와요
  if (chests.some(c => !c.snow && !c.taken)) return null; // 경기장에는 보물상자가 늘 한 개까지(한 퀴즈에 한 개)
  const c = { x, y, hits: 0, open: false, taken: false, shake: 0, drop: drop ? 1 : 0, id: ++chestSeq, rider: -1 }; chests.push(c); return c;
}
function chestFree(x, y, self) { return x >= 0 && y >= 0 && x < W && y < H && occ[y * W + x] < 0 && !ballAt(x, y) && !chests.some(c => c !== self && !c.taken && c.x === x && c.y === y) && !ents.some(e => e.alive && (e.ghost || e.under) && e.gx === x && e.gy === y && e.size === 1); }
function chestsIn(cells) { return chests.filter(c => !c.open && cells.some(([x, y]) => x === c.x && y === c.y)); }
function chestMove(c, dx, dy, n, from) { // 캐릭터처럼 밀려요: n칸, 막히면 거기까지. 밀기도 공격이라 한 번 밀 때 타격 1번(못 밀려도)
  let k = 0; while (k < n && chestFree(c.x + dx * (k + 1), c.y + dy * (k + 1), c)) k++;
  if (c.snow) { snowBreak(c, from); return false; } // 눈사람은 밀기 한 번에 부서지고, 부순 캐릭터는 3초 얼어요
  if (k) { c.x += dx * k; c.y += dy * k; } c.shake = 0.3; if (from) chestHit(from, c); if (chestLost(c)) { const i = chests.indexOf(c); if (i >= 0) chests.splice(i, 1); } return k > 0; // 사라진 땅으로 밀리면 떨어져 없어져요
}
function snowFuse(dt) { for (const c of chests.slice()) if (c.snow) { c.snowT = (c.snowT || 0) + dt; if (c.snowT >= SNOW_FUSE) snowBoom(c); } } // 방장(혼자 할 때는 내) 화면에서만 셈
function snowBoom(c) { // 눈사람 폭발: 둘레 8칸에 있는 캐릭터를 눈사람 반대쪽으로 1칸(뒤가 막히면 제자리). 그림·소리는 모든 화면의 chestDraw가 눈사람이 사라질 때 보여요
  const i = chests.indexOf(c); if (i < 0) return; chests.splice(i, 1);
  for (const t of ents) { if (!t.alive || t.ghost || t.under || t.fly) continue; const n = t.size || 1, cx = t.gx + (n - 1) / 2, cy = t.gy + (n - 1) / 2;
    if (c.x < t.gx - 1 || c.x > t.gx + n || c.y < t.gy - 1 || c.y > t.gy + n) continue; const dx = Math.sign(Math.round((cx - c.x) * 2)), dy = Math.sign(Math.round((cy - c.y) * 2));
    throwRider(t); if (t.shield || t.shell > 0) { t.knock = 0.25; continue; }
    if ((dx || dy) && canPlace(t, t.gx + dx, t.gy + dy)) place(t, t.gx + dx, t.gy + dy); t.knock = 0.35; if (t.human) say(t, '펑! 눈사람이 터져 밀려났어요', 1.1); }
}
function snowBreak(c, from) {
  const i = chests.indexOf(c); if (i < 0) return; chests.splice(i, 1);
  if (from && from.alive) { from.snowIce = SNOW_ICE; from.frozen = true; from.knock = 0.3; if (from.human) say(from, `눈사람을 부쉈어요!<br>${SNOW_ICE}초 동안 몸이 얼었어요`, 1.4); }
  beep(900, 0.18, 'triangle', 0.05, 300);
}
function chestFling(c) { // 두더지가 밑에서 튀어나오면 무작위 방향으로 1칸(막히면 그다음 빈 칸)
  for (const [dx, dy] of shuffle([[1, 0], [-1, 0], [0, 1], [0, -1]])) for (let k = 1; k < W + H; k++) {
    const x = c.x + dx * k, y = c.y + dy * k; if (x < 0 || y < 0 || x >= W || y >= H) break;
    if (chestFree(x, y, c)) { c.x = x; c.y = y; c.hop = 1; if (chestLost(c)) { const i = chests.indexOf(c); if (i >= 0) chests.splice(i, 1); } return true; }
  }
  return false;
}
function chestHit(from, c) {
  if (!c || c.open || c.snow || !chests.includes(c)) return; c.hits++; c.shake = 0.4;
  if (c.hits >= CHEST_HITS) { c.open = true; sayAll('보물상자가 열렸어요! 하트를 먼저 가져가면 이번 문제는 무조건 살아남고 카드도 한 장 받아요', 2); beep(880, 0.25, 'triangle', 0.05, 1320); }
  else if (from && from.isPlayer) beep(300, 0.12, 'square', 0.04);
}
function heartTick() { // 하트 칸을 지나가거나 그 칸에 있으면 얻어요
  if (!(phase === 'cards' || phase === 'read' || phase === 'answer')) return;
  for (const c of chests) { if (!c.open || c.taken) continue;
    for (const e of ents) { if (!e.alive || e.under || e.fly || e.fall || e.heart || c.x < e.gx || c.x >= e.gx + e.size || c.y < e.gy || c.y >= e.gy + e.size) continue;
      c.taken = true; e.heart = true; e.hearts = (e.hearts || 0) + 1; addSilver(e); const ck = drawCard(2, 'shield'), cc = CARDS[ck], others = ents.filter(f => f.alive && f !== e);
      heartCards.push({ holder: e.id, type: ck, target: cc.cat ? Math.floor(Math.random() * CATS.length) : cc.map ? ARENA_KEYS.indexOf(pick(ARENA_KEYS.filter(x => x !== arena))) : cc.t && others.length ? pick(others).id : null });
      sayAll(`${esc(e.name)}이(가) 하트를 얻었어요! 이번 문제는 무조건 살아남아요<br>하트에서 <b>${cc.n}</b> 카드가 나왔어요${ck === 'blank' ? '' : '. 다음 문제에 발동해요'}`, 2.2); if (e === me) beep(1046, 0.3, 'triangle', 0.06, 1568); break; } }
}
function addSilver(e) { // 하트를 얻은 캐릭터: 1등 금색과 같은 반짝임, 색만 은색
  if (!e || !e.mesh || silvers.has(e)) return; silvers.add(e);
  if (!e.baseColor) e.baseColor = '#' + e.mesh.mat.color.getHexString(); if (e !== goldE && gameMode !== 'team') e.mesh.mat.color.set('#dfe7f2');
}
function dropSilver(e) { if (!silvers.delete(e) || !e.mesh || e === goldE) return; e.mesh.mat.color.set(e.isPlayer ? myColor() : e.baseColor || '#ffffff'); e.mesh.mat.emissive.setRGB(0, 0, 0); }
function clearSilver() { for (const e of [...silvers]) dropSilver(e); }
function fearTick(dt) {
  if (phase !== 'answer') return;
  for (const h of ents) { if (!h.fear || !h.alive || h.fly || h.under) continue;
    if (h.fearCd > 0) { h.fearCd -= dt; continue; }
    let any = false;
    for (const [x0, y0] of edgeCells(h, h.fx, h.fy)) {
      const line = []; let x = x0, y = y0, ok = true;
      while (x >= 0 && y >= 0 && x < W && y < H) { const o = occ[y * W + x], t = o >= 0 ? ents[o] : null, c = t ? null : chestAtC(x, y); if ((!t && !c) || t === h) break;
        if (t && (t.size !== 1 || t.shield || t.shell > 0 || t.frozen || !t.alive)) { ok = false; break; } line.push(t || { chest: c }); x += h.fx; y += h.fy; }
      if (!line.length || !ok || x < 0 || y < 0 || x >= W || y >= H || chests.some(c => !c.taken && c.x === x && c.y === y)) continue; // 줄 끝이 벽이면 못 밀어요
      for (let i = line.length - 1; i >= 0; i--) { const t = line[i]; if (t.chest) { t.chest.x += h.fx; t.chest.y += h.fy; continue; } place(t, t.gx + h.fx, t.gy + h.fy); t.fx = -h.fx; t.fy = -h.fy; t.hop = 1; } // 1등을 바라본 채 뒷걸음질
      any = true; if (line.some(t => t.human)) for (const t of line) if (t.human) say(t, `${esc(h.name)}의 공포에 뒷걸음질쳤어요!`, 1);
    }
    if (any) h.fearCd = 0.3;
  }
}
function planStorm() { // 정글 경기장: O·X 땅마다 먹구름 5개, 서로 다른 칸
  storms = []; if (arena !== 'jungle') return;
  for (const k of ['O', 'X']) { const [x0, y0, n] = fieldBox(k), used = new Set();
    for (let i = 0; i < STORM_N; i++) { let x, y, g = 0; do { x = x0 + Math.floor(Math.random() * n); y = y0 + Math.floor(Math.random() * n); } while (used.has(y * W + x) && g++ < 40); used.add(y * W + x); storms.push({ x, y, t0: rnd(1, ANSWER - 3.2), hit: false }); } }
  if (mode === 'host' && net) net.all({ t: 'storm', c: storms.map(c => [c.x, c.y, Math.round(c.t0 * 100)]) });
}
const STRIKE = 1.8; // 먹구름이 나온 뒤 번개가 치기까지(초)
function stormTick() { // 방장 화면: 번개 맞은 칸의 캐릭터 감전
  if (phase !== 'answer') return;
  for (const c of storms) { if (c.hit || pt < c.t0 + STRIKE) continue; c.hit = true;
    for (const e of ents) { if (!e.alive || e.under || e.ride >= 0 || e.fly || c.x < e.gx || c.x >= e.gx + e.size || c.y < e.gy || c.y >= e.gy + e.size) continue;
      e.shock = SHOCK; e.knock = 0.3; if (e.human) say(e, '번개에 맞아 감전됐어요!<br>3초 동안 움직일 수 없어요', 1.6); if (e === me) beep(160, 0.4, 'sawtooth', 0.06, 60); }
  }
}

// ---------- 경기장 효과 (정글은 위의 먹구름 번개) ----------
const AF_BAN = 3, AF_WARN = 0.6, SUN_SLOW = 5, HOLE_SLOW = 3, GRAB_D = 3.2, GRAB_LIFT = 4.2;
function afNew() { return { spout: null, oases: [], holes: [], suns: [], grabs: [] }; }
let af = afNew();
function boxCell(k, m = 1) { const [x0, y0, n] = fieldBox(k); return [x0 + Math.floor(Math.random() * (n - m + 1)), y0 + Math.floor(Math.random() * (n - m + 1))]; }
function planArena() { // 방장: 답 고르기가 시작될 때 이번 문제의 효과를 정해요
  af = afNew(); if (mode === 'client') return;
  if (arena === 'sea') { // 물기둥: 왼쪽이나 오른쪽 밖에서 들어와 반대쪽 밖으로, 위·가운데·아래 3칸이 들쭉날쭉
    const dir = Math.random() < 0.5 ? 1 : -1, cys = []; let cy = 1 + Math.floor(Math.random() * (H - 2));
    for (let i = 0; i < W + 6; i++) { cys.push(cy); cy = Math.max(1, Math.min(H - 2, cy + pick([-1, 0, 0, 1]))); }
    af.spout = { dir, t0: 0.4, d: 8.6, cys, hit: new Set() };
  } else if (arena === 'desert') { for (const t0 of [0.3, 5]) for (const k of ['O', 'X']) { const [x, y] = boxCell(k, 2); af.oases.push({ x, y, t0, d: 4.4, hit: new Set() }); } }
  else if (arena === 'cave') { for (const k of ['O', 'X']) { let c, n = 0; do c = boxCell(k); while ((occ[c[1] * W + c[0]] >= 0 || chestAt(c[0], c[1])) && n++ < 60); af.holes.push({ x: c[0], y: c[1] }); } }
  else if (arena === 'beach') { for (const t0 of [0.3, 5]) { const [x, y] = boxCell(Math.random() < 0.5 ? 'O' : 'X', 3); af.suns.push({ x, y, t0, d: 4.5, hit: new Set() }); } }
  else if (arena === 'gate' || arena === 'cyber') af.grabs = [rnd(0.6, 2.8), rnd(3.4, ANSWER - GRAB_D - 0.4)].map(t0 => ({ t0, done: false }));
  if (mode === 'host' && net) net.all({ t: 'afx', sp: af.spout && [af.spout.dir, af.spout.t0, af.spout.d, af.spout.cys], oa: af.oases.map(o => [o.x, o.y, o.t0, o.d]), ho: af.holes.map(o => [o.x, o.y]), su: af.suns.map(o => [o.x, o.y, o.t0, o.d]) });
}
function afFromMsg(m) { // 손님: 방장이 정한 효과를 그리기만 해요
  af = afNew(); const num = v => +v || 0, L = v => Array.isArray(v) ? v.filter(Array.isArray) : [];
  if (Array.isArray(m.sp) && Array.isArray(m.sp[3])) af.spout = { dir: m.sp[0] < 0 ? -1 : 1, t0: num(m.sp[1]), d: Math.max(1, num(m.sp[2])), cys: m.sp[3].slice(0, W + 6).map(v => Math.max(1, Math.min(H - 2, v | 0))), hit: new Set() };
  af.oases = L(m.oa).slice(0, 8).map(a => ({ x: a[0] | 0, y: a[1] | 0, t0: num(a[2]), d: num(a[3]), hit: new Set() }));
  af.holes = L(m.ho).slice(0, 2).map(a => ({ x: a[0] | 0, y: a[1] | 0 }));
  af.suns = L(m.su).slice(0, 4).map(a => ({ x: a[0] | 0, y: a[1] | 0, t0: num(a[2]), d: num(a[3]), hit: new Set() }));
}
const spoutX = S => { const u = (pt - S.t0) / S.d; return S.dir > 0 ? -2.5 + (W + 4) * u : W + 1.5 - (W + 4) * u; };
const inBox = (e, x, y, w, h) => e.gx < x + w && e.gx + e.size > x && e.gy < y + h && e.gy + e.size > y;
const afOk = e => e.alive && !e.under && !e.fly && !(e.ride >= 0) && !e.rideC;
function pushChain(e, dx, dy) { // e를 1칸 밀어요. 그 칸에 누가 있으면 줄줄이 함께 1칸씩
  const line = [e]; let x = e.gx + dx, y = e.gy + dy;
  for (;;) {
    if (x < 0 || y < 0 || x >= W || y >= H) return false;
    const o = occ[y * W + x], t = o >= 0 ? ents[o] : null, c = t ? null : chestAtC(x, y);
    if (!t && !c) break;
    if (t) { if (t === e || t.size !== 1 || !t.alive || t.shield || t.shell > 0 || t.frozen || t.fly) return false; line.push(t); } else line.push({ chest: c });
    x += dx; y += dy;
  }
  for (let i = line.length - 1; i >= 0; i--) { const t = line[i]; if (t.chest) { t.chest.x += dx; t.chest.y += dy; t.chest.shake = 0.3; continue; }
    const fx = t.rx, fz = t.rz; place(t, t.gx + dx, t.gy + dy); t.jump = { fx, fz, t: 0, d: 0.3, h: 0.5 }; t.jc = (t.jc || 0) + 1; }
  return true;
}
function spoutHit(e) { // 물기둥: 3초 마비 + 무작위 1칸 밀림(밀린 자리의 캐릭터들은 마비 없이 같이 밀려요)
  if (e.shield || e.frozen) { e.knock = 0.3; return; }
  e.spitBan = Math.max(e.spitBan || 0, AF_BAN); e.banBy = '물기둥'; e.knock = 0.3;
  if (e.size === 1) for (const [dx, dy] of shuffle([[1, 0], [-1, 0], [0, 1], [0, -1]])) if (pushChain(e, dx, dy)) break;
  if (e.human) say(e, '물기둥에 휩쓸렸어요!<br>3초 동안 모든 기술과 점프를 못 해요', 1.5);
  if (e === me) beep(330, 0.35, 'sine', 0.06, 140);
}
function holeWarp(e, i) { // 블랙홀: 다른 블랙홀 옆으로 나오고 3초 느려져요
  const o = af.holes[1 - i]; let spot = null;
  for (const [dx, dy] of shuffle([[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]])) { const x = o.x + dx, y = o.y + dy; if (x >= 0 && y >= 0 && x < W && y < H && canPlace(e, x, y)) { spot = [x, y]; break; } }
  if (spot) e.holeIn = -1; else if (canPlace(e, o.x, o.y)) { spot = [o.x, o.y]; e.holeIn = 1 - i; } else { e.holeIn = i; return; }
  place(e, spot[0], spot[1]); e.jump = { fx: wx(o.x), fz: wz(o.y), t: 0, d: 0.35, h: 0.9 }; e.jc = (e.jc || 0) + 1; e.slow = Math.max(e.slow || 0, HOLE_SLOW);
  if (e.human) say(e, '블랙홀에 빨려 들어가 다른 블랙홀로 나왔어요!<br>3초 동안 느려져요', 1.4);
  if (e === me) beep(220, 0.35, 'sine', 0.06, 880);
}
function grabOne(k) { // 독수리(광화문)·인형뽑기 집게(사이버펑크): 한 명을 들어 원래 자리 9×9칸 안에 내려놓아요
  const L = ents.filter(e => afOk(e) && e.size === 1 && !e.jump && !e.shield && !e.frozen && !(e.leashBy >= 0) && !(e.leashOn >= 0));
  if (!L.length) return null; const e = pick(L);
  const tx = Math.max(0, Math.min(W - 1, e.gx + Math.floor(Math.random() * 9) - 4)), ty = Math.max(0, Math.min(H - 1, e.gy + Math.floor(Math.random() * 9) - 4));
  const spot = canPlace(e, tx, ty) ? [tx, ty] : freeCellNear(e, tx, ty, null); if (!spot) return null; // 떨어진 자리에 누가 있으면 튕겨서 가까운 빈자리로
  const fx = e.rx, fz = e.rz; place(e, spot[0], spot[1]); e.fly = { fx, fz, t: 0, d: GRAB_D, c: k, tx: wx(tx), tz: wz(ty) };
  if (mode === 'host' && net) net.all({ t: 'grab', i: e.id, k, x: tx, y: ty });
  sayAll(k === 'eagle' ? `독수리가 ${esc(e.name)}을(를) 낚아챘어요!` : `인형뽑기 집게가 ${esc(e.name)}을(를) 집었어요!`, 1.4);
  if (e === me) beep(660, 0.3, 'triangle', 0.06, 1200);
  return e;
}
function arenaTick() { // 방장 화면: 효과 판정
  if (phase !== 'answer' || mode === 'client') return;
  const S = af.spout;
  if (S && pt >= S.t0 && pt <= S.t0 + S.d) { const ci = Math.round(spoutX(S)), cy = S.cys[ci + 3];
    if (cy != null) for (const e of ents) { if (!afOk(e) || e.jump || S.hit.has(e.id) || !inBox(e, ci, cy - 1, 1, 3)) continue; S.hit.add(e.id); spoutHit(e); } }
  for (const o of af.oases) { if (pt < o.t0 + AF_WARN || pt > o.t0 + o.d) continue;
    for (const e of ents) { if (!afOk(e) || e.jump || o.hit.has(e.id) || !inBox(e, o.x, o.y, 2, 2)) continue; o.hit.add(e.id);
      if (e.shield) { e.knock = 0.2; continue; }
      e.spitBan = Math.max(e.spitBan || 0, AF_BAN); e.banBy = '오아시스'; e.knock = 0.25; if (e.human) say(e, '오아시스를 밟았어요!<br>3초 동안 모든 기술과 점프를 못 해요', 1.4); } }
  for (const o of af.suns) { if (pt < o.t0 + AF_WARN || pt > o.t0 + o.d) continue;
    for (const e of ents) { if (!afOk(e) || !inBox(e, o.x, o.y, 3, 3)) continue; e.slow = Math.max(e.slow || 0, SUN_SLOW);
      if (!o.hit.has(e.id)) { o.hit.add(e.id); if (e.human) say(e, '따가운 햇빛! 5초 동안 느려져요', 1.2); } } }
  if (af.holes.length === 2) for (const e of ents) { if (!afOk(e) || e.jump || e.size !== 1) continue; const i = af.holes.findIndex(o => o.x === e.gx && o.y === e.gy); if (i < 0) { e.holeIn = -1; continue; } if (e.holeIn !== i) holeWarp(e, i); }
  for (const G of af.grabs) if (!G.done && pt >= G.t0) { G.done = true; grabOne(arena === 'gate' ? 'eagle' : 'claw'); }
}
// 효과 그리기 (방장·손님 모두)
const sm3 = u => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
const basic = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o, depthWrite: o >= 1, side: THREE.DoubleSide });
let spoutObj = null;
function makeSpout() {
  { const P = pm('waterspout'); if (P) { const g = new THREE.Group(); g.add(P.g); g.visible = false; scene.add(g); return { g, outer: P.nodes.funnel || new THREE.Group(), inner: new THREE.Group(), drops: new THREE.Group(), M: P }; } }
  const g = new THREE.Group(), outer = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 0.42, 4.6, 22, 8, true), basic('#7fe3ff', 0.45)), inner = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.25, 4.4, 18, 8, true), basic('#e9fbff', 0.5));
  outer.position.y = inner.position.y = 2.3; g.add(outer, inner);
  const foam = new THREE.Mesh(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), basic('#ffffff', 0.55)); foam.scale.set(0.55, 1, 1.55); foam.position.y = 0.04; g.add(foam);
  const drops = new THREE.Group(); for (let k = 0; k < 10; k++) { const d = new THREE.Mesh(SML, basic('#b9f1ff', 0.8)); d.scale.setScalar(0.07); d.userData.k = k; drops.add(d); } g.add(drops);
  g.visible = false; scene.add(g); return { g, outer, inner, drops };
}
const oasisObjs = [], holeObjs = [], sunObjs = [], carrierObjs = [];
function makeOasis() {
  { const P = pm('oasis'); if (P) { const g = new THREE.Group(); P.g.position.y = -0.2; g.add(P.g); g.visible = false; scene.add(g); return { g, water: { material: {} }, shine: new THREE.Object3D() }; } }
  const g = new THREE.Group();
  const sand = new THREE.Mesh(new THREE.CircleGeometry(1.02, 28).rotateX(-Math.PI / 2), basic('#ffe3a6', 0.95)); sand.position.y = 0.025;
  const water = new THREE.Mesh(new THREE.CircleGeometry(0.85, 28).rotateX(-Math.PI / 2), basic('#3ec9e6', 0.9)); water.position.y = 0.035;
  const shine = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.45, 24).rotateX(-Math.PI / 2), basic('#dffaff', 0.7)); shine.position.y = 0.04;
  const palm = new THREE.Group(), tr = new THREE.Mesh(CYL, lam('#a0703f')); tr.scale.set(0.06, 1.1, 0.06); tr.position.y = 0.55; palm.add(tr);
  for (let k = 0; k < 5; k++) { const lf = new THREE.Mesh(SML, lam('#3fb54a')); lf.scale.set(0.42, 0.05, 0.13); lf.position.set(Math.cos(k * 1.26) * 0.3, 1.08, Math.sin(k * 1.26) * 0.3); lf.rotation.y = -k * 1.26; lf.rotation.z = -0.35; palm.add(lf); }
  palm.position.set(0.72, 0, -0.72); g.add(sand, water, shine, palm); g.visible = false; scene.add(g); return { g, water, shine };
}
function makeHole() {
  { const P = pm('black-hole'); if (P) { const g = new THREE.Group(); P.g.scale.setScalar(1.5); g.add(P.g); // 보이는 소용돌이만 1.5배(판정 칸은 그대로)
    g.visible = false; scene.add(g); return { g, r1: P.g, r2: new THREE.Object3D() }; } }
  const g = new THREE.Group(), disc = new THREE.Mesh(new THREE.CircleGeometry(0.46, 28).rotateX(-Math.PI / 2), basic('#0b0716')); disc.position.y = 0.03;
  const r1 = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.5, 28, 1, 0, Math.PI * 1.4).rotateX(-Math.PI / 2), basic('#b26bff', 0.9)), r2 = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.3, 24, 1, 0, Math.PI * 1.2).rotateX(-Math.PI / 2), basic('#ff7de9', 0.85));
  r1.position.y = 0.04; r2.position.y = 0.045; g.add(disc, r1, r2); g.visible = false; scene.add(g); return { g, r1, r2 };
}
function makeSun() {
  { const P = pm('sun'); if (P) { const g = new THREE.Group(), beam = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 2.05, 5.0, 4, 1, true).rotateY(Math.PI / 4), basic('#ffe066', 0.16)), spot = new THREE.Mesh(new THREE.PlaneGeometry(3, 3).rotateX(-Math.PI / 2), basic('#ffb52e', 0.38)); beam.position.y = 2.5; spot.position.y = 0.035; P.g.rotation.x = 0.3; P.g.position.y = 5.2; g.add(P.g, beam, spot); g.visible = false; scene.add(g); return { g, ball: P.g, halo: new THREE.Object3D(), beam, spot, M: P }; } }
  const g = new THREE.Group(), ball = new THREE.Mesh(SML, basic('#fff2a8')); ball.scale.setScalar(0.65); ball.position.y = 7.5;
  const halo = new THREE.Mesh(SML, basic('#ffd34d', 0.35)); halo.scale.setScalar(1.05); halo.position.y = 7.5;
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 2.05, 5.0, 4, 1, true).rotateY(Math.PI / 4), basic('#ffe066', 0.16)); beam.position.y = 2.5;
  const spot = new THREE.Mesh(new THREE.PlaneGeometry(3, 3).rotateX(-Math.PI / 2), basic('#ffb52e', 0.38)); spot.position.y = 0.035;
  g.add(ball, halo, beam, spot); g.visible = false; scene.add(g); return { g, ball, halo, beam, spot };
}
function makeCarrier(k) {
  const g = new THREE.Group(), parts = {}, P = pm(k);
  if (P) { g.add(P.g); parts.M = P; if (k === 'eagle') { parts.wl = P.nodes.wingL || new THREE.Object3D(); parts.wr = P.nodes.wingR || new THREE.Object3D(); } else { const cable = new THREE.Mesh(CYL, lam('#59607a')); cable.scale.set(0.035, 1, 0.035); g.add(cable); parts.cable = cable; parts.fingers = []; } }
  else if (k === 'eagle') {
    const brown = lam('#6b4426'), white = lam('#fbf7ee'), gold = lam('#f2b632');
    const body = new THREE.Mesh(SML, brown); body.scale.set(0.3, 0.26, 0.5); g.add(body);
    const head = new THREE.Mesh(SML, white); head.scale.setScalar(0.19); head.position.set(0, 0.16, 0.48); g.add(head);
    const beak = new THREE.Mesh(CONE, gold); beak.scale.set(0.07, 0.16, 0.07); beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.13, 0.68); g.add(beak);
    const tail = new THREE.Mesh(SML, white); tail.scale.set(0.2, 0.05, 0.25); tail.position.set(0, 0.02, -0.55); g.add(tail);
    for (const s of [-1, 1]) { const w = new THREE.Group(), wm = new THREE.Mesh(SML, brown); wm.scale.set(0.75, 0.04, 0.28); wm.position.x = s * 0.7; w.add(wm); w.position.set(s * 0.2, 0.08, 0); g.add(w); parts[s < 0 ? 'wl' : 'wr'] = w; }
    for (const s of [-1, 1]) { const leg = new THREE.Mesh(CYL, gold); leg.scale.set(0.035, 0.3, 0.035); leg.position.set(s * 0.12, -0.32, 0.05); g.add(leg); }
  } else {
    const steel = new THREE.MeshLambertMaterial({ color: '#c9d2e3', emissive: '#22283a' }), neon = basic('#ff4fd8');
    const cable = new THREE.Mesh(CYL, lam('#59607a')); cable.scale.set(0.035, 1, 0.035); g.add(cable); parts.cable = cable;
    const hub = new THREE.Mesh(CYL, steel); hub.scale.set(0.3, 0.22, 0.3); hub.position.y = 0.35; g.add(hub);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.035, 8, 24).rotateX(Math.PI / 2), neon); ring.position.y = 0.3; g.add(ring);
    parts.fingers = [];
    for (let k = 0; k < 3; k++) { const f = new THREE.Group(), seg = new THREE.Mesh(CYL, steel); seg.scale.set(0.04, 0.55, 0.04); seg.position.y = -0.27; f.add(seg); f.position.set(Math.cos(k * 2.09) * 0.24, 0.25, Math.sin(k * 2.09) * 0.24); f.rotation.y = -k * 2.09; g.add(f); parts.fingers.push(f); }
  }
  g.visible = false; scene.add(g); return { g, k, ...parts };
}
function arenaDraw(now) {
  const on = phase === 'answer';
  const S = on ? af.spout : null, sa = S ? pt - S.t0 : -1;
  if (S && sa >= 0 && sa <= S.d) { const o = spoutObj || (spoutObj = makeSpout()), xg = spoutX(S), c0 = Math.floor(xg), f = xg - c0, ya = S.cys[Math.max(0, Math.min(S.cys.length - 1, c0 + 3))], yb = S.cys[Math.max(0, Math.min(S.cys.length - 1, c0 + 4))];
    o.g.visible = true; o.g.position.set(wx(xg), 0, wz(ya + (yb - ya) * sm3(f)));
    o.outer.rotation.y = (o.M ? -1 : 1) * now / 160; o.inner.rotation.y = -now / 110; if (o.M && o.M.nodes.drops) o.M.nodes.drops.rotation.y = -now / 400; o.outer.position.x = Math.sin(now / 230) * 0.15; o.inner.position.x = Math.sin(now / 170 + 1) * 0.1;
    for (const d of o.drops.children) { const u = (now / 700 + d.userData.k / 10) % 1, a = d.userData.k * 0.63 + now / 300; d.position.set(Math.cos(a) * (0.5 + u), 0.2 + u * 3.6, Math.sin(a) * (0.5 + u) * 1.2); }
  } else if (spoutObj) spoutObj.g.visible = false;
  const oa = on ? af.oases : [];
  for (let i = 0; i < Math.max(oa.length, oasisObjs.length); i++) { const o = oa[i], a = o ? pt - o.t0 : -1;
    if (!o || a < 0 || a > o.d) { if (oasisObjs[i]) oasisObjs[i].g.visible = false; continue; }
    const O = oasisObjs[i] || (oasisObjs[i] = makeOasis()), grow = sm3(a / AF_WARN) * (a > o.d - 0.3 ? sm3((o.d - a) / 0.3) : 1);
    O.g.visible = true; O.g.position.set(wx(o.x) + 0.5, 0, wz(o.y) + 0.5); O.g.scale.setScalar(Math.max(0.01, grow));
    O.water.material.opacity = a < AF_WARN ? 0.35 + 0.35 * Math.abs(Math.sin(now / 90)) : 0.9; O.shine.scale.setScalar(1 + 0.2 * Math.sin(now / 250)); }
  const ho = on ? af.holes : [];
  for (let i = 0; i < Math.max(ho.length, holeObjs.length); i++) { const o = ho[i]; if (!o) { if (holeObjs[i]) holeObjs[i].g.visible = false; continue; }
    const O = holeObjs[i] || (holeObjs[i] = makeHole()); O.g.visible = true; O.g.position.set(wx(o.x), 0, wz(o.y)); O.r1.rotation.y = (O.r1.isGroup ? -now / 400 : now / 250); O.r2.rotation.y = -now / 160; O.g.scale.setScalar(1 + 0.06 * Math.sin(now / 200 + i)); }
  const su = on ? af.suns : [];
  for (let i = 0; i < Math.max(su.length, sunObjs.length); i++) { const o = su[i], a = o ? pt - o.t0 : -1;
    if (!o || a < 0 || a > o.d) { if (sunObjs[i]) sunObjs[i].g.visible = false; continue; }
    const O = sunObjs[i] || (sunObjs[i] = makeSun()), k = sm3(a / AF_WARN) * (a > o.d - 0.3 ? sm3((o.d - a) / 0.3) : 1);
    O.g.visible = true; O.g.position.set(wx(o.x) + 1, 0, wz(o.y) + 1); O.ball.position.y = O.halo.position.y = 5.2 + (1 - k) * 3; // 전체 화면에서도 보이게 조금 낮게
    O.beam.material.opacity = 0.18 * k; O.spot.material.opacity = (a < AF_WARN ? 0.15 : 0.32 + 0.08 * Math.sin(now / 120)) * k; O.halo.scale.setScalar(1 + 0.12 * Math.sin(now / 200)); if (O.M && O.M.nodes.rays) O.M.nodes.rays.rotation.z = now / 1500; }
  let n = 0;
  for (const e of ents) { const F = e.fly; if (!F || !F.c || !e.mesh) continue;
    const O = carrierObjs[n] && carrierObjs[n].k === F.c ? carrierObjs[n] : (carrierObjs[n] && scene.remove(carrierObjs[n].g), carrierObjs[n] = makeCarrier(F.c)); n++;
    const a = F.t, rel = F.c === 'eagle' ? 2.4 : 2.9, top = (e.mesh.root.position.y || 0) + 1.05, P = new THREE.Vector3(e.rx, top, e.rz);
    if (a < 0.7) { const u = sm3(a / 0.7); P.set(e.rx + (F.c === 'eagle' ? 7 : 0) * (1 - u), top + 9 * (1 - u), e.rz - (F.c === 'eagle' ? 3 : 0) * (1 - u)); }
    else if (a > rel) { const u = a - rel; P.set(e.rx + (F.c === 'eagle' ? u * 7 : 0), (F.c === 'eagle' ? GRAB_LIFT + 1.05 : top) + u * 12, e.rz - (F.c === 'eagle' ? u * 3 : 0)); }
    O.g.visible = true; O.g.position.copy(P);
    if (F.c === 'eagle') { const dx = (F.tx != null ? F.tx : e.rx) - F.fx, dz = (F.tz != null ? F.tz : e.rz) - F.fz; O.g.rotation.y = Math.abs(dx) + Math.abs(dz) > 0.01 ? Math.atan2(dx, dz) : 0; const fl = Math.sin(now / 70) * 0.6; O.wl.rotation.z = fl; O.wr.rotation.z = -fl; }
    else { const len = Math.max(0.5, 16 - P.y); O.cable.scale.y = len; O.cable.position.y = (O.M ? 0.95 : 0.45) + len / 2; const open = a < 0.6 || a > rel ? 0.55 : 0.12; if (O.M) OXProps.clawOpen(O.M, open > 0.3 ? 1 : 0.35); else for (const f of O.fingers) f.rotation.z = open; O.g.rotation.y = now / 900; }
  }
  for (let i = n; i < carrierObjs.length; i++) if (carrierObjs[i]) carrierObjs[i].g.visible = false;
}

// ---------- 히든 스테이지: 4·5번 문제 사이 올라타자(얼음 덩이), 9·10번 사이 거대 보물상자 ----------
const HID3_T = 20; // 축구(초)
const HID1_T = 15, ICE_H = 0.5, BUMP_STUN = 2, HID2_T = 26, COIN_T = 8, GS = 9, GIANT_HITS = 20, COIN_XP = { g: 5, s: 3, b: 1 };
let ball = null, hidBy = -1; const FB = { x0: O_X0, x1: X_X0 + FS - 1, y0: F_Y0, y1: F_Y0 + FS - 1, mid: (O_X0 + FS - 1 + X_X0) / 2 }; // 축구: 공, 이어 붙인 경기장
const ballAt = (x, y) => hidden === 3 && !!ball && ball.x === x && ball.y === y;
// 축구 골대: 경기장 양쪽 끝 바깥 칸(왼쪽 x=0, 오른쪽 x=W-1)의 가운데 4줄. 캐릭터는 못 들어가고 공만 들어가요(로비도 같은 자리)
const GOAL_Y0 = F_Y0 + 3, GOAL_Y1 = F_Y0 + 6; const goalCell = (x, y) => (x === 0 || x === W - 1) && y >= GOAL_Y0 && y <= GOAL_Y1;
let fbScore = { R: 0, B: 0 };
function makeGoal(side) { // 골대 모양(흰 기둥·가로대, 그물). side -1 = 왼쪽, 1 = 오른쪽
  const g = new THREE.Group(), wm = new THREE.MeshLambertMaterial({ color: '#ffffff' }), nm = new THREE.MeshBasicMaterial({ color: '#f4f8ff', transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false });
  const w = GOAL_Y1 - GOAL_Y0 + 1, hgt = 1.25, dep = 0.85, x0 = wx(side < 0 ? 0 : W - 1) + side * 0.15, z0 = wz(GOAL_Y0) - 0.5, z1 = wz(GOAL_Y1) + 0.5;
  { const dm = new THREE.MeshLambertMaterial({ color: '#5a6170' }), base = new THREE.Mesh(new THREE.BoxGeometry(dep + 0.1, 0.06, w + 0.2), dm); base.position.set(x0 + side * (dep / 2 - 0.5), 0.03, (z0 + z1) / 2); g.add(base); } // 바닥 받침(밝은 바닥에서도 보이게)
  for (const z of [z0, z1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, hgt, 10), wm); p.position.set(x0 - side * 0.5, hgt / 2, z); g.add(p); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, hgt, 8), wm); b.position.set(x0 + side * (dep - 0.5), hgt / 2, z); g.add(b); }
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, w, 10).rotateX(Math.PI / 2), wm); bar.position.set(x0 - side * 0.5, hgt, (z0 + z1) / 2); g.add(bar);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(w, hgt).rotateY(Math.PI / 2), nm); back.position.set(x0 + side * (dep - 0.5), hgt / 2, (z0 + z1) / 2); g.add(back);
  const top = new THREE.Mesh(new THREE.PlaneGeometry(dep, w).rotateX(-Math.PI / 2), nm); top.position.set(x0 + side * (dep / 2 - 0.5), hgt, (z0 + z1) / 2); g.add(top);
  for (const z of [z0, z1]) { const sd = new THREE.Mesh(new THREE.PlaneGeometry(dep, hgt), nm); sd.position.set(x0 + side * (dep / 2 - 0.5), hgt / 2, z); g.add(sd); }
  return g;
}
function goalBurst(x, z) { for (let k = 0; k < 18; k++) { const m = new THREE.Mesh(snowBitG, k % 3 ? new THREE.MeshBasicMaterial({ color: ['#ffd23f', '#ff5c7a', '#4fd08c'][k % 3] }) : snowW), a = k / 18 * Math.PI * 2, v = 2 + Math.random() * 2; m.position.set(x, 0.6, z); scene.add(m); snowBits.push({ m, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 3 + Math.random() * 2, t: 0 }); } }
const fbNames = () => gameMode === 'team' ? { R: { n: '흑', c: '#3a3840' }, B: { n: '백', c: '#f7f5f0' } } : { R: { n: '빨강', c: '#ff5c5c' }, B: { n: '파랑', c: '#4aa3ff' } };
let hidden = 0, hidL = 0, hidDone = {}, giant = null, coins = null, hidOut = 0; const hidWhite = new Set(); // 올라타자: hidWhite = 얼음 덩이 칸
function hidReset() { if (W !== BASE_W) runGrid(false, false); ball = null; hidBy = -1; for (const e of ents) e.fbt = null; hidden = 0; hidL = 0; hidDone = {}; giant = null; coins = null; hidOut = 0; hidWhite.clear(); }
// 올라타자: 얼음 칸은 점프로만 올라가요. 얼음 위에 있는 캐릭터는 같은 덩이 안에서 걷거나 내려올 수 있어요
const onIceCell = (x, y) => hidden === 1 && hidWhite.has(y * W + x);
function onIce(e) { const [cx, cy] = centerCell(e); return onIceCell(cx, cy); }
function iceBlocked(e, x, y, s) { // 얼음 칸으로 걸어서·밀려서 올라가려 하면 막아요
  if (hidden !== 1 || !hidWhite.size || e._iceOK) return false;
  let to = false; for (const [cx, cy] of cellsOf(e, x, y, s)) if (onIceCell(cx, cy)) { to = true; break; }
  if (!to) return false;
  for (const [cx, cy] of cellsOf(e)) if (onIceCell(cx, cy)) return false;
  return true;
}
function iceBlocks(need) { // 흰 바닥에 직사각형 얼음 덩이를 need칸만큼. 덩이끼리는 옆으로 붙지 않게 한 칸 띄워요
  const ice = hidWhite; ice.clear(); if (need <= 0) return;
  const SZ = [[2, 1], [1, 2], [2, 2], [3, 1], [1, 3], [3, 2], [2, 3]];
  const ok = (x, y, w, h, pass) => {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const cx = x + i, cy = y + j;
      if (cx < 0 || cy < 0 || cx >= W || cy >= H || ice.has(cy * W + cx)) return false;
      if (chests.length && chestAt(cx, cy)) return false;
      if (pass < 2 && occ[cy * W + cx] >= 0) return false;
      if (pass < 1) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + dx, ny = cy + dy; if ((nx < x || nx >= x + w || ny < y || ny >= y + h) && nx >= 0 && ny >= 0 && nx < W && ny < H && ice.has(ny * W + nx)) return false; } }
    return true; };
  for (let pass = 0; pass < 3 && ice.size < need; pass++) for (let t = 0; t < 1500 && ice.size < need; t++) {
    const rem = need - ice.size, cs = SZ.filter(([w, h]) => w * h <= rem), [w, h] = cs.length ? pick(cs) : [1, 1];
    const x = Math.floor(Math.random() * (W - w + 1)), y = Math.floor(Math.random() * (H - h + 1));
    if (ok(x, y, w, h, pass)) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) ice.add((y + j) * W + x + i);
  }
}
const inGiant = (x, y) => giant && !giant.open && x >= giant.x && x < giant.x + GS && y >= giant.y && y < giant.y + GS;
function hidLim() { if (mode === 'client') return hidL || ANSWER; return hidden === 4 ? RUN_T : hidden === 3 ? HID3_T : hidden === 1 ? HID1_T : giant && giant.openT != null ? giant.openT + COIN_T : HID2_T; }
function hidText() {
  $('qmeta').style.visibility = 'hidden';
  if (hidden === 1) { $('qtext').innerHTML = `히든 스테이지: 올라타자!<br>얼음 덩이에 점프로만 올라갈 수 있어요 (얼음 ${hidWhite.size}칸)`; $('qans').textContent = `얼음에 못 올라가면 탈락이에요 (${hidOut}마리 모자라요)`; }
  else if (hidden === 4) runText();
  else if (hidden === 3) { const N = fbNames(), my = me && me.fbt ? N[me.fbt].n : ''; $('qtext').innerHTML = `히든 스테이지: 축구!<br>${N.R.n} 팀은 X 쪽으로, ${N.B.n} 팀은 O 쪽으로 공을 차요`; $('qans').textContent = my ? `나는 ${my} 팀이에요. ${me.fbt === 'R' ? 'X' : 'O'} 쪽으로 차요` : '공이 있는 쪽 팀이 져요'; }
  else { $('qtext').innerHTML = `히든 스테이지: 거대 보물상자!<br>${GIANT_HITS}번 공격하면 금·은·동 코인이 쏟아져요`; $('qans').textContent = '금 5 · 은 3 · 동 1 경험치'; }
}
function nextStage() { // 문제 사이: 히든 스테이지가 있으면 먼저
  if (hidden) { if (hidden === 4) runGrid(false, true); hidden = 0; hidWhite.clear(); giant = null; coins = null; ball = null; for (const e of ents) e.fbt = null; if (!ents.some(e => e.alive)) { finishGame(); return; } }
  else { const hc = [pending, ...heartCards].find(p => p && p.type === 'hidden'); // 히든 스테이지 카드: 다음 판이 히든 스테이지, 종류는 랜덤
    if (hc && round < ROUNDS && ents.some(e => e.alive)) { if (pending === hc) pending = null; heartCards = heartCards.filter(p => p !== hc); hidBy = hc.holder; startHidden(1 + Math.floor(Math.random() * 4)); return; } }
  startRound();
}
function startHidden(k) {
  hidDone[k] = true; hidden = k; giant = null; coins = null; hidWhite.clear(); hidOut = 0; ball = null; const byE = ents[hidBy]; hidBy = -1; const by = byE ? `${esc(byE.name)}의 히든 스테이지 카드!<br>` : '';
  roundFx = {}; roundFirst = null; judgeStage = 0; setGold(null); storms = []; af = afNew(); chests = []; lblFirst.visible = false;
  for (const e of ents) { e.dance = false; e.shock = 0; e._gk = e.kc || 0; e._gs = e.sc || 0; if (!e.human && e.alive) e.bot = { cd: MOVE_CD, stuck: 0 }; }
  if (k === 1) { // 올라타자: 살아남은 수의 10분의 1(반올림)만 떨어지게, 얼음 칸은 나머지 수만큼
    const alive = ents.filter(e => e.alive).length; hidOut = Math.round(alive / 10);
    for (const e of ents) { if (e.ride >= 0) dismount(e); if (e.rideC) dismountC(e); }
    iceBlocks(alive - hidOut);
    sayAll(`${by}히든 스테이지: <b>올라타자</b>!<br>얼음 덩이에 점프로만 올라가요. 얼음 ${hidWhite.size}칸, 못 올라가면 탈락이에요`, 3);
  } else if (k === 4) { runStart(by);
  } else if (k === 3) { // 축구: O·X 땅을 이어 붙이고, 가운데에 공이 떨어져요. 캐릭터를 절반씩 두 팀으로
    for (const e of ents) { if (e.ride >= 0) dismount(e); if (e.rideC) dismountC(e); e.fbt = null; e.fbTouch = 0; }
    const al = shuffle(ents.filter(e => e.alive));
    if (gameMode === 'team') for (const e of al) e.fbt = e.team === 'B' ? 'R' : 'B';
    else al.forEach((e, i) => { e.fbt = i % 2 ? 'B' : 'R'; });
    fbScore = { R: 0, B: 0 }; fbLineUp(al);
    ball = { x: Math.random() < 0.5 ? Math.floor(FB.mid) : Math.ceil(FB.mid), y: F_Y0 + Math.floor(FS / 2) - (Math.random() < 0.5 ? 1 : 0), kc: 0, shake: 0, hop: 0 };
    const o = occ[ball.y * W + ball.x]; if (o >= 0 && ents[o]) { const e = ents[o], spot = freeCellNear(e, e.gx, e.gy, null, e.size); if (spot) place(e, spot[0], spot[1]); }
    const N = fbNames(); sayAll(`${by}히든 스테이지: <b>축구</b>!<br>${N.R.n} 팀은 오른쪽(X) 골대, ${N.B.n} 팀은 왼쪽(O) 골대에 넣어요. ${HID3_T}초 동안 골을 더 넣은 팀이 이겨요(같으면 공이 우리 쪽에 있는 팀이 져요)`, 3.2);
  } else { // 가운데 9×9 거대 보물상자: 그 자리의 캐릭터는 밀려나요
    giant = { x: Math.floor((W - GS) / 2), y: Math.floor((H - GS) / 2), hits: 0, open: false, openT: null, shake: 0 };
    for (const e of ents) { if (!e.alive) continue; if (!cellsOf(e).some(([x, y]) => inGiant(x, y))) continue;
      if (e.ride >= 0) dismount(e); if (e.rideC) dismountC(e); if (e.under) { e.under = 0; }
      const spot = freeCellNear(e, e.gx, e.gy, null, e.size); if (!spot) continue; const fx = e.rx, fz = e.rz; place(e, spot[0], spot[1]); e.jump = { fx, fz, t: 0, d: 0.45, h: 1.2 }; e.jc = (e.jc || 0) + 1; }
    sayAll(`${by}히든 스테이지: <b>거대 보물상자</b>!<br>${GIANT_HITS}번 공격하면 금·은·동 코인이 쏟아져요`, 3);
  }
  setPhase('answer'); lastBeep = -1; hidText(); beep(523, 0.25, 'triangle', 0.06, 1046);
}
function giantNear(e) { // 상자 바로 옆(8방향)이거나, 바라보는 방향 3칸 안에 상자가 있으면 공격으로 쳐요
  if (!giant) return false;
  for (const [x, y] of cellsOf(e)) for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) if (inGiant(x + dx, y + dy)) return true;
  for (let k = 1; k <= 3; k++) if (inGiant(e.gx + e.fx * k, e.gy + e.fy * k)) return true;
  return false;
}
function fbLineUp(al) { // 축구 시작 전: R 팀(오른쪽으로 차요)은 왼쪽 끝부터, B 팀은 오른쪽 끝부터 줄을 서요
  for (const e of al) setOcc(e, -1);
  for (const t of ['R', 'B']) { const L = al.filter(e => e.fbt === t); let n = 0; const rows = FB.y1 - FB.y0 + 1;
    for (const e of L) { let put = false; while (!put && n < rows * 10) { const col = Math.floor(n / rows), row = n % rows, x = t === 'R' ? FB.x0 + col : FB.x1 - col, y = FB.y0 + (row % 2 ? rows - 1 - (row >> 1) : row >> 1); n++; if (canPlace(e, x, y)) { const fx = e.rx, fz = e.rz; place(e, x, y); e.fx = t === 'R' ? 1 : -1; e.fy = 0; e.jump = { fx, fz, t: 0, d: 0.5, h: 1.0 }; e.jc = (e.jc || 0) + 1; put = true; } }
      if (!put) { const sp = freeCellNear(e, e.gx, e.gy, null, e.size); if (sp) place(e, sp[0], sp[1]); else setOcc(e, e.id); } } }
}
// ---------- 히든 스테이지 4: 장애물 달리기 (20×110, 12-25 jeong: 1분 30초쯤에 끝나게. 처음엔 200칸) ----------
// 출발은 아래쪽 끝(y 195~199)에 사람부터 왼쪽으로 붙여 줄 서고, 결승선은 반대쪽 끝(y 0)이에요. 출발에서 20칸마다(y 179, 159 … 19) 폭 전체를 2단 얼음벽이 막아요.
// 얼음벽 한 칸은 밀기 공격 3번(여럿이 때린 수를 더해요)에 위 한 단이 내려앉아 1단이 되고, 1단은 점프로 넘거나 3번 더 밀어 없애요.
// 점프로 앞 캐릭터들을 넘다가 2단 벽에 부딪히면 벽 앞 칸으로 미끄러져 떨어지고, 거기 있던 캐릭터는 자기 점프처럼 뒤로 처음 빈칸까지 밀려나요.
// 1등이 결승선(y 0)에 들어오면 바로 끝나고, 시간(RUN_T초)이 다 되면 가장 앞선 캐릭터가 1등이에요. 결승선에서 먼 순서로 살아 있는 수의 10분의 1(반올림, 적어도 1)이 탈락해요(같은 줄이면 늦게 온 쪽이 뒤).
// 달리는 동안만 격자를 20×200 으로 바꾸고(W·H), 트랙은 원래 경기장에서 x 로 RUN_OX 만큼 떨어뜨려 그려요. 끝나면 살아남은 캐릭터를 O·X 땅 빈칸에 다시 세워요.
const RUN_W = 20, RUN_GAP = 20, RUN_HITS = 3, RUN_OX = 200; let RUN_L = 110, RUN_T = 120, RUN_NW = Math.floor((RUN_L - 2) / RUN_GAP);
let runWalls = null, runHitsA = null, runFin = null, runObj = null, gridJust = false, runTxtT = 0; const runFx = [];
const runRowIdx = y => { if (hidden !== 4 || W !== RUN_W || y <= 0) return -1; const d = RUN_L - 1 - y; if (d <= 0 || d % RUN_GAP) return -1; const i = d / RUN_GAP - 1; return i < RUN_NW ? i : -1; };
const runRowY = i => RUN_L - 1 - RUN_GAP * (i + 1);
function runH(x, y) { if (!runWalls || x < 0 || x >= RUN_W) return 0; const i = runRowIdx(y); return i < 0 ? 0 : runWalls[i * RUN_W + x]; }
const runCmp = (a, b) => a.gy - b.gy || (a.runAt || 0) - (b.runAt || 0);
const runLead = () => ents.filter(e => e.alive).sort(runCmp)[0] || null;
function runGrid(on, put) { // 격자 바꾸기. put: 끝날 때 살아남은 캐릭터를 O·X 땅에 다시 세워요(방장)
  const al = ents.filter(e => e.alive);
  W = on ? RUN_W : BASE_W; H = on ? RUN_L : BASE_H; gOX = on ? RUN_OX : 0; occ = new Int16Array(W * H).fill(-1); gridJust = true;
  if (!on) { runWalls = null; runHitsA = null; runFin = null; runFx.length = 0; } outClear(); // 탈락한 캐릭터는 바뀐 경기장 둘레에 다시 서요
  if (!put) { for (const e of al) if (inGrid(e.gx, e.gy)) setOcc(e, e.id); return; }
  for (const e of shuffle(al.slice())) { let sp = null;
    for (let t = 0; t < 400 && !sp; t++) { const x = (Math.random() < 0.5 ? O_X0 : X_X0) + Math.floor(Math.random() * FS), y = F_Y0 + Math.floor(Math.random() * FS); if (regionAt(x, y) !== 'N' && canPlace(e, x, y)) sp = [x, y]; }
    if (!sp) sp = freeCellNear(e, O_X0 + 4, F_Y0 + 4, null, e.size); if (!sp) continue;
    place(e, sp[0], sp[1]); e.rx = wx(e.gx); e.rz = wz(e.gy); e.fx = 0; e.fy = 1; e.jump = { fx: e.rx, fz: e.rz, t: 0, d: 0.5, h: 1.2 }; e.jc = (e.jc || 0) + 1; }
}
function runStart(by) {
  for (const e of ents) { if (e.ride >= 0) dismount(e); if (e.rideC) dismountC(e); e.under = 0; e.size = 1; e.leashOn = -1; e.leashBy = -1; e.runAt = 0; e._ry = null; }
  holesClear(); snowsClear(); outClear(); chests = [];
  runWalls = new Uint8Array(RUN_NW * RUN_W).fill(2); runHitsA = new Uint8Array(RUN_NW * RUN_W); runFin = null; runFx.length = 0;
  runGrid(true, false);
  const al = ents.filter(e => e.alive).sort((a, b) => (a === me ? -1 : b === me ? 1 : 0) || (b.human ? 1 : 0) - (a.human ? 1 : 0) || a.id - b.id); // 사람 먼저, 왼쪽부터
  al.forEach((e, i) => { const x = i % RUN_W, y = RUN_L - 1 - Math.floor(i / RUN_W); place(e, x, y); e.fx = 0; e.fy = -1; e.rx = wx(x); e.rz = wz(y); e.jump = null; e.fall = null; e.hop = 0; });
  sayAll(`${by}히든 스테이지: <b>장애물 달리기</b>!<br>20칸마다 2단 얼음벽이 있어요. 밀기 3번이면 한 단이 내려앉고, 1단은 점프로 넘어요.<br>1등이 결승선에 들어오면 끝, 맨 뒤 10분의 1은 탈락이에요`, 3.6);
}
function runText() {
  const al = ents.filter(e => e.alive).sort(runCmp), r = me && me.alive ? al.indexOf(me) + 1 : 0;
  $('qtext').innerHTML = '히든 스테이지: 장애물 달리기!<br>얼음벽은 밀기 3번에 한 단씩, 1단은 점프로 넘어요';
  $('qans').textContent = runFin && ents[runFin.id] ? `${ents[runFin.id].name} 1등으로 도착!` : me && me.alive ? `결승선까지 ${me.gy}칸 · 내 순위 ${r}/${al.length}` : `선두는 결승선까지 ${al[0] ? al[0].gy : 0}칸`;
}
function runTick() { // 방장: 줄을 옮긴 때를 적고, 1등이 결승선에 오면 바로 끝내요
  for (const e of ents) if (e.alive && e._ry !== e.gy) { e._ry = e.gy; e.runAt = pt; }
  if (!runFin) { const w = ents.filter(e => e.alive && e.gy <= 0).sort((a, b) => (a.runAt || 0) - (b.runAt || 0))[0]; if (w) { runFin = { id: w.id, t: pt }; pt = Math.max(pt, RUN_T); } }
}
function runEnd() {
  const al = ents.filter(e => e.alive).sort(runCmp), win = runFin ? ents[runFin.id] : al[0], k = al.length > 1 ? Math.max(1, Math.round(al.length / 10)) : 0, out = al.slice(al.length - k);
  for (const e of out) { e.heart = false; eliminate(e, `장애물 달리기에서 맨 뒤쪽이라 탈락이에요<br>결승선까지 ${e.gy}칸 남았어요`); }
  sayAll(`장애물 달리기 끝! ${win ? `<b>${esc(win.name)}</b> ${runFin ? '1등으로 결승선에 들어왔어요' : '가장 앞섰어요'}` : ''}<br>맨 뒤 ${k}마리가 탈락했어요`, 2.8); judgeSounds(k);
  al.forEach((h, i) => { if (h.human && h.alive) say(h, `${i + 1}등! ${h === win && runFin ? '결승선에 1등으로 들어왔어요' : `결승선까지 ${h.gy}칸 남았어요`}`, 2.8); });
}
function runLanding(e, dx, dy) { // 점프 자리: 캐릭터와 1단 벽은 넘고, 2단 벽에 닿으면 그 앞 칸(crash), 옆 벽 밖이면 떨어져요
  for (let k = 1; k < W + H; k++) {
    const x = e.gx + dx * k, y = e.gy + dy * k;
    if (y < 0 || y + e.size > H) return null;
    if (x < 0 || x + e.size > W) return { fall: true, k, x, y };
    const h = runH(x, y); if (h >= 2) return { crash: true, k, x: e.gx + dx * (k - 1), y: e.gy + dy * (k - 1) };
    if (h === 1) continue; if (canPlace(e, x, y)) return { fall: false, k, x, y };
  }
  return null;
}
function runCrash(e, L, fx, fz, y0) { // 2단 얼음벽에 부딪혀 미끄러져 떨어져요. 벽 앞 칸의 캐릭터는 뒤로 점프해 밀려나고 그 자리에 내가 떨어져요
  if (L.k <= 1) { e.jump = { fx, fz, t: 0, d: 0.35, h: 1.3, y0 }; e.bump = 0.4; e.knock = 0.3; if (e.human) say(e, '얼음벽이 2단이라 못 넘어요!<br>밀기 3번이면 한 단이 내려앉아요', 1.2); return; }
  for (let k = 1; k < L.k - 1; k++) { const o = occ[(e.gy + e.fy * k) * W + e.gx + e.fx * k]; if (o >= 0 && ents[o]) ents[o].knock = 0.3; }
  const o = occ[L.y * W + L.x], t = o >= 0 ? ents[o] : null;
  if (t && t !== e) runBack(t, -e.fx, -e.fy, e);
  if (canPlace(e, L.x, L.y)) place(e, L.x, L.y);
  e.jump = { fx, fz, t: 0, d: 0.32 + L.k * 0.09, h: 2.3 + L.k * 0.08, y0 }; e.knock = 0.35;
  beep(260, 0.18, 'square', 0.05, 140); if (e.human) say(e, '2단 얼음벽에 부딪혀 미끄러졌어요!', 1.2);
}
function runBack(t, dx, dy, by) { // 뒤로 강제 점프: 자기 점프처럼 줄 끝의 처음 빈칸까지
  if (t.ride >= 0) dismount(t); if (t.rideC) dismountC(t);
  const L = runLanding(t, dx, dy); let sp = L && !L.fall && !L.crash ? [L.x, L.y] : null;
  if (!sp && L && L.crash && L.k > 1 && canPlace(t, L.x, L.y)) sp = [L.x, L.y];
  if (!sp) sp = freeCellNear(t, t.gx, t.gy, null, t.size); if (!sp) return;
  const fx = t.rx, fz = t.rz, k = Math.abs(sp[0] - t.gx) + Math.abs(sp[1] - t.gy); place(t, sp[0], sp[1]);
  t.jump = { fx, fz, t: 0, d: 0.25 + k * 0.09, h: 0.9 + k * 0.15 }; t.jc = (t.jc || 0) + 1; t.knock = 0.3;
  if (t.human) say(t, `${esc(by.name)}이(가) 얼음벽에 부딪혀 떨어지면서 뒤로 밀려났어요!`, 1.4);
}
function runDirs(e) { // 밀기가 닿는 쪽: 뒷발차기는 뒤, 날개치기는 양옆, 나머지는 앞. 오줌·올라타기·땅속은 벽을 못 때려요
  const sp = e.sp, b = bsp(sp);
  if (b === 'alpaca' && sp !== 'rabbit') return [[-e.fx, -e.fy]];
  if (sp === 'bird') return [[e.fy, -e.fx], [-e.fy, e.fx]];
  if (b === 'mole' || sp === 'lizard' || sp === 'snake' || sp === 'bichon') return [];
  return [[e.fx, e.fy]];
}
function runWallHit(e) {
  if (!runWalls) return;
  for (const [dx, dy] of runDirs(e)) { const x = e.gx + dx, y = e.gy + dy, i = runRowIdx(y); if (i < 0 || x < 0 || x >= RUN_W) continue; const j = i * RUN_W + x; if (!runWalls[j]) continue;
    e.hits = (e.hits || 0) + 1;
    if (++runHitsA[j] >= RUN_HITS) { runHitsA[j] = 0; runWalls[j]--; runFxAdd(j); beep(880, 0.2, 'triangle', 0.05, 300); } else beep(1300, 0.06, 'square', 0.03); }
}
function runFxAdd(j) { runFx.push({ j, t: 0 }); const i = Math.floor(j / RUN_W), x = j % RUN_W; try { snowBurst(wx(x), wz(runRowY(i))); } catch (er) {} }
function runWallStr() { let s = ''; for (let j = 0; j < runWalls.length; j++) s += String.fromCharCode(48 + runWalls[j] * 3 + runHitsA[j]); return s; }
function runWallSet(str) {
  const fresh = !runWalls; if (fresh) { runWalls = new Uint8Array(RUN_NW * RUN_W).fill(2); runHitsA = new Uint8Array(RUN_NW * RUN_W); }
  for (let j = 0; j < Math.min(str.length, runWalls.length); j++) { const v = Math.max(0, Math.min(8, str.charCodeAt(j) - 48)), h = Math.floor(v / 3); if (!fresh && h < runWalls[j]) runFxAdd(j); runWalls[j] = h; runHitsA[j] = v % 3; }
}
function runNextWall(y) { for (let i = 0; i < RUN_NW; i++) { const wy = runRowY(i); if (wy < y) return i; } return -1; }
function runPickX(e) { // 다음 벽에서 가장 덜 남은 칸 쪽(가까울수록 좋아요)
  const i = runNextWall(e.gy); if (i < 0) return e.gx; let best = e.gx, bs = 1e9;
  for (let x = Math.max(0, e.gx - 5); x <= Math.min(RUN_W - 1, e.gx + 5); x++) { const j = i * RUN_W + x, left = runWalls[j] * RUN_HITS - runHitsA[j], s = left * 2 + Math.abs(x - e.gx) * 1.2 + Math.random() * 1.5; if (s < bs) { bs = s; best = x; } }
  return best;
}
function runBot(e, b) { // AI: 앞으로 달리고, 앞이 2단 벽이면 밀기(뒷발은 돌아서, 날개는 옆으로 서서), 1단이면 점프, 막히면 옆으로 비켜요
  if (pt < 1.6 + (e.id % 10) * 0.08 || e.stun > 0 || e.frozen || e.jump || e.fly) return;
  const ay = e.gy - 1, h = ay >= 0 ? runH(e.gx, ay) : 0, can = runDirs({ sp: e.sp, fx: 0, fy: -1 }).length > 0;
  if (h === 0) {
    if (ay >= 0 && occ[ay * W + e.gx] < 0 && tryMove(e, 0, -1)) { e.fx = 0; e.fy = -1; b.stuck = 0; return; }
    b.stuck = (b.stuck || 0) + (b.cd || MOVE_CD); const tx = runPickX(e), sx = Math.sign(tx - e.gx) || (Math.random() < 0.5 ? -1 : 1);
    if (tryMove(e, sx, 0) || tryMove(e, -sx, 0)) { e.fx = 0; e.fy = -1; return; }
    if (b.stuck > 0.9 && e.jumpCd <= 0 && e.spitBan <= 0 && Math.random() < 0.3) { e.fx = 0; e.fy = -1; jump(e); b.stuck = 0; } return;
  }
  if (h === 1) { if (e.jumpCd <= 0 && e.spitBan <= 0) { e.fx = 0; e.fy = -1; jump(e); return; } }
  if (can && e.kickCd <= 0 && e.spitBan <= 0) { const bk = bsp(e.sp) === 'alpaca' && e.sp !== 'rabbit'; if (bk) { e.fx = 0; e.fy = 1; } else if (e.sp === 'bird') { e.fx = 1; e.fy = 0; } else { e.fx = 0; e.fy = -1; } skillA(e); return; }
  if (!can || Math.random() < 0.15) { const tx = runPickX(e), sx = Math.sign(tx - e.gx); if (sx && tryMove(e, sx, 0)) { e.fx = 0; e.fy = -1; } }
}
function runCrackTex(n) { return tex(64, 64, (g, w, h) => { g.fillStyle = '#b4e2fa'; g.fillRect(0, 0, w, h); g.fillStyle = '#dff4ff'; g.fillRect(4, 4, w * 0.45, h * 0.45); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 3; g.strokeRect(2, 2, w - 4, h - 4);
  g.strokeStyle = '#3f7fa8'; g.lineWidth = 2.5; const P = [[[8, 10], [26, 30], [20, 44], [34, 58]], [[56, 6], [38, 24], [44, 40], [60, 52]], [[6, 50], [22, 38], [40, 34]]]; for (let k = 0; k < n * 1.5 && k < P.length; k++) { g.beginPath(); g.moveTo(...P[k][0]); for (const p of P[k].slice(1)) g.lineTo(...p); g.stroke(); } }); }
function runBuild() {
  const G = new THREE.Group(), cx = wx(0) + (RUN_W - 1) / 2, cz = wz(0) + (RUN_L - 1) / 2;
  const tt = tex(128, 128, (g, w, h) => { g.fillStyle = '#e9ad74'; g.fillRect(0, 0, w, h); g.fillStyle = '#dea06a'; g.fillRect(0, 0, w / 2, h / 2); g.fillRect(w / 2, h / 2, w / 2, h / 2); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; g.strokeRect(0, 0, w / 2, h / 2); g.strokeRect(w / 2, h / 2, w / 2, h / 2); });
  tt.wrapS = tt.wrapT = THREE.RepeatWrapping; tt.repeat.set(RUN_W / 2, RUN_L / 2);
  G.add(flat(RUN_W, RUN_L, new THREE.MeshLambertMaterial({ map: tt }), cx, 0.012, cz));
  const rail = new THREE.MeshLambertMaterial({ color: '#ffffff' }), railR = new THREE.MeshLambertMaterial({ color: '#ff5470' });
  for (const sx of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.45, RUN_L + 1), rail); m.position.set(cx + sx * (RUN_W / 2 + 0.2), 0.22, cz); G.add(m); for (let y = 0; y < RUN_L; y += 10) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.47, 5), railR); r.position.set(m.position.x, 0.22, wz(y) + 2); G.add(r); } }
  const sl = flat(RUN_W, 0.25, new THREE.MeshBasicMaterial({ color: '#ffffff' }), cx, 0.02, wz(RUN_L - 5) - 0.5); G.add(sl); // 출발선
  const ck = tex(256, 32, (g, w, h) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? '#111111' : '#ffffff'; g.fillRect(i * 16, j * 16, 16, 16); } });
  G.add(flat(RUN_W, 1, new THREE.MeshBasicMaterial({ map: ck }), cx, 0.025, wz(0))); // 결승선(바둑판)
  const post = new THREE.MeshLambertMaterial({ color: '#ffd23f' }); for (const sx of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 3.6, 12), post); p.position.set(cx + sx * (RUN_W / 2 + 0.3), 1.8, wz(0)); G.add(p); }
  const bt = tex(1024, 96, (g, w, h) => { g.fillStyle = '#ff5470'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.font = 'bold 64px Jua, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('결승선  FINISH', w / 2, h / 2 + 3); });
  const ban = new THREE.Mesh(new THREE.BoxGeometry(RUN_W + 1, 0.9, 0.15), [lam('#ff5470'), lam('#ff5470'), lam('#ff5470'), lam('#ff5470'), new THREE.MeshBasicMaterial({ map: bt }), new THREE.MeshBasicMaterial({ map: bt })]); ban.position.set(cx, 3.4, wz(0)); G.add(ban);
  const box = new THREE.BoxGeometry(0.98, 0.98, 0.98), N = RUN_NW * RUN_W * 2, walls = [0, 1, 2].map(n => { const m = new THREE.InstancedMesh(box, new THREE.MeshLambertMaterial({ map: runCrackTex(n), transparent: true, opacity: 0.93, emissive: '#245a7a', emissiveIntensity: 0.18 }), N); m.frustumCulled = false; m.count = 0; G.add(m); return m; });
  for (let i = 0; i < RUN_NW; i++) { const c = tex(128, 64, (g, w, h) => { g.fillStyle = 'rgba(0,0,0,0)'; g.clearRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.font = 'bold 40px Jua, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(`${runRowY(i)}칸`, w / 2, h / 2); }), s = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.8).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: c, transparent: true, depthWrite: false })); s.position.set(cx - RUN_W / 2 - 1.3, 0.03, wz(runRowY(i))); G.add(s); } // 벽 옆에 결승선까지 남은 칸
  scene.add(G); return { G, walls };
}
const _rm = new THREE.Matrix4();
function runDraw(dt) {
  if (!runObj) runObj = runBuild(); runObj.G.visible = true;
  for (let k = runFx.length - 1; k >= 0; k--) { runFx[k].t += dt; if (runFx[k].t > 0.4) runFx.splice(k, 1); }
  const c = [0, 0, 0], put = (n, x, y, z) => { _rm.makeTranslation(x, y, z); runObj.walls[n].setMatrixAt(c[n]++, _rm); };
  if (runWalls) for (let i = 0; i < RUN_NW; i++) { const z = wz(runRowY(i)); for (let x = 0; x < RUN_W; x++) { const j = i * RUN_W + x, h = runWalls[j], hit = runHitsA[j]; if (!h) continue; const X = wx(x);
    if (h >= 2) { put(0, X, 0.5, z); put(hit, X, 1.5, z); } else { const f = runFx.find(q => q.j === j), d = f ? Math.max(0, 1 - f.t / 0.3) : 0; put(hit, X, 0.5 + d, z); } } }
  for (let n = 0; n < 3; n++) { runObj.walls[n].count = c[n]; runObj.walls[n].instanceMatrix.needsUpdate = true; }
  if ((runTxtT -= dt) <= 0 && phase === 'answer') { runTxtT = 0.3; runText(); }
}
function hidTick(dt) { // 방장: 히든 스테이지 판정
  if (hidden === 4) { runTick(); return; }
  if (hidden === 3 && ball && ball.goal && pt - ball.goal.t > 1) ballCenter();
  if (hidden === 3 && ball && !ball.goal) { if (ballStuck()) { ball.stk = ball.stk || pt; if (pt - ball.stk > 1) { ball.stk = 0; ballCenter(); } } else ball.stk = 0; } // 12-27 jeong: 모서리 등 어느 쪽에서도 밀어 꺼낼 수 없으면 1초 뒤 가운데로
  if (hidden === 2 && giant) {
    if (!giant.open) {
      for (const e of ents) { const n = Math.max(0, (e.kc || 0) - (e._gk || 0)) + Math.max(0, (e.sc || 0) - (e._gs || 0)); e._gk = e.kc || 0; e._gs = e.sc || 0;
        if (n && e.alive && pt > 1.2 && giantNear(e)) { giant.hits += n; giant.shake = 0.3; if (e === me) beep(300, 0.08, 'square', 0.04); } }
      if (giant.hits >= GIANT_HITS) { giant.open = true; giant.openT = pt; coins = Array.from({ length: W * H }, () => { const r = Math.random(); return r < 0.1 ? 'g' : r < 0.4 ? 's' : 'b'; });
        sayAll('거대 보물상자가 열렸어요! 금·은·동 코인이 쏟아져요<br>코인 위를 지나가면 주워요', 2.4); beep(880, 0.4, 'triangle', 0.06, 1760); }
    }
    if (coins && pt > giant.openT + 0.9) for (const e of ents) { if (!e.alive || e.under || e.fly) continue; for (const [x, y] of cellsOf(e)) { const i = y * W + x, c = coins[i]; if (!c) continue; coins[i] = 0; e.coinXp = (e.coinXp || 0) + COIN_XP[c]; e.coinN = (e.coinN || 0) + 1; e.coinG = (e.coinG || 0) + COIN_GIANT[c]; const cc = e.coinC || (e.coinC = { g: 0, s: 0, b: 0 }); cc[c] = (cc[c] | 0) + 1; if (e === me && e.coinN % 3 === 1) beep(c === 'g' ? 1568 : c === 's' ? 1318 : 1046, 0.06, 'triangle', 0.03); } }
  }
}
function hidEnd() {
  if (hidden === 4) { runEnd(); for (const e of ents) if (e.ice) { e.ice = false; iceNotify(e, false); } setPhase('pick'); pickWait = 3; timerShow('', 'read'); return; }
  if (hidden === 3 && ball) {
    const N = fbNames(), side = ball.x < FB.mid ? 'O' : 'X', byGoal = fbScore.R !== fbScore.B, lose = byGoal ? (fbScore.R < fbScore.B ? 'R' : 'B') : side === 'O' ? 'R' : 'B', win = lose === 'R' ? 'B' : 'R';
    const losers = shuffle(ents.filter(e => e.alive && e.fbt === lose)).sort((a, b) => (a.fbTouch || 0) - (b.fbTouch || 0)), k = Math.round(losers.length / 10);
    for (const e of losers.slice(0, k)) { e.heart = false; eliminate(e, `${N[lose].n} 팀이 졌어요. 공을 ${e.fbTouch || 0}번만 차서 탈락이에요`); }
    sayAll(`축구 끝! ${byGoal ? `골 수 ${fbScore.R} : ${fbScore.B},` : `골 수가 같아서(${fbScore.R} : ${fbScore.B}) 공이 ${side} 쪽에 있는 팀이 졌어요.`} <b>${N[win].n} 팀</b> 승리!<br>${N[lose].n} 팀에서 공을 적게 찬 ${k}마리가 탈락했어요`, 2.6); judgeSounds(k);
    for (const hh of humans()) if (hh.alive && hh.fbt) say(hh, `${hh.fbt === win ? '우리 팀이 이겼어요!' : '우리 팀이 졌지만 살아남았어요!'} 공을 ${hh.fbTouch || 0}번 찼어요`, 2.6);
  } else if (hidden === 1) {
    // 얼음 칸은 살아남은 수의 10분의 1만큼 모자라요. 얼음에 못 올라간 캐릭터는 모두 떨어져요
    let out = 0;
    for (const e of ents.filter(e => e.alive && (e.under || !onIce(e)))) { out++; e.heart = false; eliminate(e, '얼음 덩이에 못 올라가서 떨어졌어요!<br>올라타자에서 탈락이에요'); }
    sayAll(`올라타자 끝! ${out}마리가 떨어졌어요`, 2.4); for (const hh of humans()) if (hh.alive) say(hh, `얼음 위에서 살아남았어요! ${out}마리가 떨어졌어요`, 2.4); judgeSounds(out);
  } else {
    if (!giant || !giant.open) sayAll('시간 안에 거대 보물상자를 열지 못했어요', 2.2);
    for (const hh of humans()) say(hh, giant && giant.open ? `코인 ${hh.coinN || 0}개, 경험치 +${hh.coinXp || 0}을 모았어요<br>게임이 끝나면 더해 줘요` : '시간 안에 거대 보물상자를 열지 못했어요', 2.4);
    if (giant) giant.gone = true; coins = null;
  }
  for (const e of ents) if (e.ice) { e.ice = false; iceNotify(e, false); }
  setPhase('pick'); pickWait = 2.6; timerShow('', 'read');
}
function hidBot(e, dt) { // AI: 반타작은 가까운 흰 칸으로, 보물상자는 옆에 붙어 침 뱉기, 열리면 코인 줍기
  if (e.leashBy >= 0 || e.fly || e.moveCd > 0) return;
  const b = e.bot || (e.bot = { cd: MOVE_CD, stuck: 0 }); e.moveCd = (b.cd || MOVE_CD) * cdMul(e);
  let want = null;
  if (hidden === 4) { runBot(e, b); return; }
  if (hidden === 1) { if (pt < 0.4 + (e.id % 7) * 0.12 || e.stun > 0 || onIce(e) || e.ride >= 0 || e.rideC) return;
    if (e.under) { jump(e); return; }
    const DIRS4 = [[1, 0], [-1, 0], [0, 1], [0, -1]]; let freeD = null, takenD = null;
    for (const [dx, dy] of shuffle(DIRS4.slice())) { if (!edgeCells(e, dx, dy).some(([x, y]) => onIceCell(x, y))) continue;
      e._iceOK = true; const fr = canPlace(e, e.gx + dx, e.gy + dy); e._iceOK = false;
      if (fr) { freeD = [dx, dy]; break; } if (!takenD && edgeHits(e, dx, dy).size) takenD = [dx, dy]; }
    const anyFree = [...hidWhite].some(i => occ[i] < 0);
    const go = freeD || (!anyFree && takenD && Math.random() < 0.35 ? takenD : null);
    if (go) { if (e.jumpCd > 0 || e.spitBan > 0) return; e.fx = go[0]; e.fy = go[1]; jump(e); return; }
    const nearIce = (i, free) => { const x = i % W, y = (i / W) | 0; for (const [dx, dy] of DIRS4) { const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < W && ny < H && hidWhite.has(ny * W + nx) && (!free || occ[ny * W + nx] < 0)) return true; } return false; };
    want = i => occ[i] < 0 && !hidWhite.has(i) && nearIce(i, anyFree); }
  else if (hidden === 3 && ball) { if (!e.fbt || e.stun > 0 || pt < 1.2) return;
    const d = e.fbt === 'R' ? 1 : -1, bx = ball.x - d, by = ball.y; // 공 뒤에서 상대 쪽으로 차요
    if (e.gx === bx && e.gy === by) { tryMove(e, d, 0); return; }
    const tgt = ballFree(bx, by) || (e.gx === bx && e.gy === by) ? [bx, by] : [bx - d * (1 + (e.id % 2)), by + ((e.id % 3) - 1)];
    const mx = Math.sign(tgt[0] - e.gx), my = Math.sign(tgt[1] - e.gy);
    const dirs = Math.abs(tgt[0] - e.gx) >= Math.abs(tgt[1] - e.gy) ? [[mx, 0], [0, my]] : [[0, my], [mx, 0]];
    for (const [ax, ay] of dirs) { if (!ax && !ay) continue; const nx = e.gx + ax, ny = e.gy + ay; if (nx === ball.x && ny === ball.y && ax !== d) continue; if (tryMove(e, ax, ay)) { b.stuck = 0; return; } }
    b.stuck += b.cd || MOVE_CD; if (b.stuck > 0.6) { const [ax, ay] = pick([[0, 1], [0, -1], [-d, 0]]); tryMove(e, ax, ay); b.stuck = 0; } return; }
  else if (giant && !giant.open) {
    if (giantNear(e) && pt > 1.2) { if (e.gx + e.size <= giant.x) { e.fx = 1; e.fy = 0; } else if (e.gx >= giant.x + GS) { e.fx = -1; e.fy = 0; } else if (e.gy + e.size <= giant.y) { e.fx = 0; e.fy = 1; } else { e.fx = 0; e.fy = -1; }
      if (e.spitCd <= 0 && e.spitBan <= 0 && Math.random() < 0.6) skillB(e); return; }
    want = i => { const x = i % W, y = (i / W) | 0; return occ[i] < 0 && !inGiant(x, y) && (inGiant(x + 1, y) || inGiant(x - 1, y) || inGiant(x, y + 1) || inGiant(x, y - 1)); };
  } else if (coins) want = i => coins[i] && occ[i] < 0;
  if (!want) return;
  let best = null, bd = 1e9; for (let i = 0; i < W * H; i++) { if (!want(i)) continue; const d = Math.abs(i % W - e.gx) + Math.abs(((i / W) | 0) - e.gy) + Math.random() * 1.5; if (d < bd) { bd = d; best = i; } }
  if (best == null) return; const dx = Math.sign(best % W - e.gx), dy = Math.sign(((best / W) | 0) - e.gy);
  const dirs = Math.abs(best % W - e.gx) >= Math.abs(((best / W) | 0) - e.gy) ? [[dx, 0], [0, dy]] : [[0, dy], [dx, 0]];
  for (const [mx, my] of dirs) if ((mx || my) && tryMove(e, mx, my)) { b.stuck = 0; return; }
  b.stuck += b.cd || MOVE_CD; if (b.stuck > 0.6) { const [mx, my] = pick([[1, 0], [-1, 0], [0, 1], [0, -1]]); tryMove(e, mx, my); }
}
function hidSnap() { return hidden ? { hd: hidden, rw: hidden === 4 && runWalls ? runWallStr() : undefined, rf: hidden === 4 && runFin ? runFin.id : undefined, bl: hidden === 3 && ball ? [ball.x, ball.y, ball.kc % 1000, ball.lob || 0, fbScore.R, fbScore.B] : undefined, ft: hidden === 3 ? ents.map(e => e.fbt || '-').join('') : undefined, hl: +hidLim().toFixed(2), hw: hidden === 1 ? [...hidWhite] : undefined, ho: hidden === 1 ? hidOut : undefined, gc: giant ? [giant.x, giant.y, giant.hits, giant.open ? 1 : 0, giant.openT == null ? -1 : +giant.openT.toFixed(2), giant.gone ? 1 : 0] : undefined, cn: coins ? coins.map(c => c || '-').join('') : undefined } : { hd: 0 }; }
function hidFromSnap(m) {
  const was = hidden; hidden = m.hd === 1 || m.hd === 2 || m.hd === 3 || m.hd === 4 ? m.hd : 0; hidL = +m.hl || 0;
  if (!hidden) { if (was) { hidWhite.clear(); giant = null; coins = null; ball = null; for (const e of ents) e.fbt = null; } if (W !== BASE_W) runGrid(false, false); return; }
  if (hidden === 4) { if (W !== RUN_W) runGrid(true, false); if (typeof m.rw === 'string') runWallSet(m.rw); runFin = m.rf != null && ents[m.rf | 0] ? { id: m.rf | 0 } : null; } else if (W !== BASE_W) runGrid(false, false);
  if (hidden === 3 && Array.isArray(m.bl)) { const [x, y, kc, lob, sr, sb] = m.bl.map(v => v | 0); if (!ball) ball = { x, y, kc, shake: 0, hop: 0 }; if (kc !== ball.kc) { ball.hop = 1; ball.lob = lob; } if ((sr | 0) + (sb | 0) > fbScore.R + fbScore.B) goalFx(x); fbScore = { R: sr | 0, B: sb | 0 }; ball.x = x; ball.y = y; ball.kc = kc; }
  if (hidden === 3 && typeof m.ft === 'string') ents.forEach((e, i) => { const c = m.ft[i]; e.fbt = c === 'R' || c === 'B' ? c : null; });
  if (Array.isArray(m.hw)) { hidWhite.clear(); for (const i of m.hw.slice(0, W * H)) hidWhite.add(i | 0); }
  if (m.ho != null) hidOut = Math.max(0, m.ho | 0);
  if (Array.isArray(m.gc)) { const [x, y, hits, op, ot, gone] = m.gc; if (!giant) giant = { x: x | 0, y: y | 0, hits: 0, open: false, openT: null, shake: 0 }; if ((hits | 0) > giant.hits) giant.shake = 0.3; giant.hits = hits | 0; giant.open = !!op; giant.openT = ot >= 0 ? +ot : null; giant.gone = !!gone; }
  coins = typeof m.cn === 'string' && m.cn.length === W * H ? [...m.cn].map(c => c === 'g' || c === 's' || c === 'b' ? c : 0) : (giant && giant.open && !giant.gone ? coins : null);
  if (!was) hidText();
}
// 그리기
let hidTiles = null, giantObj = null, coinMesh = null, fbObj = null; const _hm = new THREE.Matrix4(), _hq = new THREE.Quaternion(), _hs = new THREE.Vector3(), _hp = new THREE.Vector3(), _hc = new THREE.Color();
function hidDraw(now, dt) {
  const show = hidden && (phase === 'answer' || phase === 'pick' || phase === 'judge');
  // 올라타자: 흰 바닥과 직사각형 얼음 덩이
  if (show && hidden === 1) {
    if (!hidTiles) { const G = new THREE.Group(), floor = new THREE.Mesh(new THREE.PlaneGeometry(W, H).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#f4f7fb' })); floor.position.y = 0.015; G.add(floor);
      const IM = pgeo('ice'), ice = IM ? new THREE.InstancedMesh(IM.g, IM.m, W * H) : new THREE.InstancedMesh(new THREE.BoxGeometry(1, ICE_H, 1), new THREE.MeshLambertMaterial({ color: '#bfe9ff', emissive: '#2a5f80', emissiveIntensity: 0.25, transparent: true, opacity: 0.88 }), W * H); ice.userData.m = !!IM; ice.frustumCulled = false; G.add(ice);
      const top = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.98, 0.98).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#eaf8ff', transparent: true, opacity: 0.55 }), W * H); top.frustumCulled = false; G.add(top);
      G.userData = { ice, top }; hidTiles = G; scene.add(G); }
    const { ice, top } = hidTiles.userData; let n = 0;
    for (const i of hidWhite) { const x = i % W, y = (i / W) | 0; _hm.makeTranslation(wx(x), (ice.userData.m ? 0 : ICE_H / 2) + 0.02, wz(y)); ice.setMatrixAt(n, _hm); _hm.makeTranslation(wx(x), ICE_H + 0.03, wz(y)); top.setMatrixAt(n, _hm); n++; }
    ice.count = top.count = n; top.visible = !ice.userData.m; ice.instanceMatrix.needsUpdate = true; top.instanceMatrix.needsUpdate = true; hidTiles.visible = true;
  } else if (hidTiles) hidTiles.visible = false;
  if (show && hidden === 4 && W === RUN_W) runDraw(dt); else if (runObj) runObj.G.visible = false;
  // 축구: 이어 붙인 초록 경기장, 가운데 선, 공
  if (show && hidden === 3) {
    if (!fbObj) { const G = new THREE.Group(), w = FB.x1 - FB.x0 + 1, h = FB.y1 - FB.y0 + 1;
      const turf = new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#58b85c' })); turf.position.set(wx(FB.x0) + (w - 1) / 2, 0.022, wz(FB.y0) + (h - 1) / 2); G.add(turf);
      for (let i = 0; i < w; i += 2) { const s = new THREE.Mesh(new THREE.PlaneGeometry(1, h).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#4fa953' })); s.position.set(wx(FB.x0 + i), 0.024, turf.position.z); G.add(s); }
      const lineM = new THREE.MeshBasicMaterial({ color: '#ffffff' }), mid = new THREE.Mesh(new THREE.PlaneGeometry(0.12, h).rotateX(-Math.PI / 2), lineM); mid.position.set(wx(FB.mid), 0.03, turf.position.z); G.add(mid);
      const ring = new THREE.Mesh(new THREE.RingGeometry(1.8, 1.95, 40).rotateX(-Math.PI / 2), lineM); ring.position.set(wx(FB.mid), 0.03, turf.position.z); G.add(ring);
      { const mk = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false }), lx = (wx(FB.x0) + wx(FB.mid)) / 2 - 0.5, rx = (wx(FB.mid) + wx(FB.x1)) / 2 + 0.5, R = Math.min(h * 0.3, (FB.mid - FB.x0) * 0.3); // 어느 쪽이 O·X인지 잔디 위에 크게
        const o = new THREE.Mesh(new THREE.RingGeometry(R * 0.72, R, 40).rotateX(-Math.PI / 2), mk); o.position.set(lx, 0.028, turf.position.z); G.add(o);
        for (const a of [Math.PI / 4, -Math.PI / 4]) { const x = new THREE.Mesh(new THREE.PlaneGeometry(R * 2.3, R * 0.28).rotateX(-Math.PI / 2).rotateY(a), mk); x.position.set(rx, 0.028, turf.position.z); G.add(x); } }
      const ballG = new THREE.Group(), bm = new THREE.Mesh(new THREE.SphereGeometry(0.34, 20, 14), new THREE.MeshLambertMaterial({ color: '#ffffff' })); ballG.add(bm);
      const pm = new THREE.MeshLambertMaterial({ color: '#222222' }); for (let i = 0; i < 12; i++) { const ph = Math.acos(1 - 2 * (i + 0.5) / 12), th = i * 2.4, p = new THREE.Mesh(new THREE.CircleGeometry(0.1, 5), pm); p.position.setFromSphericalCoords(0.342, ph, th); p.lookAt(0, 0, 0); p.rotateY(Math.PI); ballG.add(p); }
      { const P = window.OXProps && OXProps.make('soccer-ball'); if (P) { ballG.clear(); ballG.add(P.g); } }
      G.add(makeGoal(-1)); G.add(makeGoal(1)); scene.add(G); scene.add(ballG); fbObj = { G, ballG }; }
    fbObj.G.visible = true;
    if (ball) { const kk = Math.min(1, dt * (ball.hop > 0 && ball.lob ? 4.5 : 12)); if (ball.rx == null) { ball.rx = wx(ball.x); ball.rz = wz(ball.y); } const ox = ball.rx, oz = ball.rz; ball.rx += (wx(ball.x) - ball.rx) * kk; ball.rz += (wz(ball.y) - ball.rz) * kk;
      if (ball.hop > 0) ball.hop = Math.max(0, ball.hop - dt * (ball.lob ? 2.2 / (0.5 + ball.lob * 0.25) : 3)); const drop = Math.max(0, 1 - pt / 1.2);
      fbObj.ballG.visible = true; fbObj.ballG.position.set(ball.rx, 0.36 + 9 * drop * drop + Math.sin(ball.hop * Math.PI) * (ball.lob ? 0.9 + ball.lob * 0.15 : 0.5), ball.rz); fbObj.ballG.rotation.x += (ball.rz - oz) * 3; fbObj.ballG.rotation.z -= (ball.rx - ox) * 3; }
  } else if (fbObj) { fbObj.G.visible = false; fbObj.ballG.visible = false; }
  // 거대 보물상자
  if (show && hidden === 2 && giant && !giant.gone && !(giant.open && giant.openT != null && pt > giant.openT + 1.2)) {
    if (!giantObj) { const G = new THREE.Group(), body = new THREE.Mesh(new THREE.BoxGeometry(GS - 0.2, 2.2, GS - 0.2), chestWood); body.position.y = 1.1; G.add(body);
      for (const x of [-2.6, 2.6]) { const band = new THREE.Mesh(new THREE.BoxGeometry(0.5, 2.25, GS), chestGold); band.position.set(x, 1.1, 0); G.add(band); }
      const lidG = new THREE.Group(), lid = new THREE.Mesh(new THREE.CylinderGeometry(GS / 2 - 0.1, GS / 2 - 0.1, GS - 0.2, 24, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), chestWood); lid.scale.set(1, 0.45, 1); lid.position.z = GS / 2 - 0.1; lidG.add(lid);
      const lock = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.3, 0.3), chestGold); lock.position.set(0, -0.2, GS - 0.05); lidG.add(lock); lidG.position.set(0, 2.2, -GS / 2 + 0.1); G.add(lidG);
      scene.add(G); giantObj = { G, lidG };
      { const P = pm('giant-chest'); if (P && P.nodes.lid) { G.clear(); P.g.scale.set(0.97, 1, 1.56); G.add(P.g); giantObj.lidG = P.nodes.lid; } } }
    const o = giantObj, drop = Math.max(0, 1 - pt / 1.2); if (giant.shake > 0) giant.shake = Math.max(0, giant.shake - dt);
    o.G.visible = true; o.G.position.set(wx(giant.x) + (GS - 1) / 2 + Math.sin(now / 25) * 0.12 * (giant.shake / 0.3), 14 * drop * drop, wz(giant.y) + (GS - 1) / 2);
    const op = giant.open && giant.openT != null ? Math.min(1, (pt - giant.openT) / 0.6) : 0; o.lidG.rotation.x = -1.9 * op; o.G.scale.setScalar(1 - 0.6 * Math.max(0, (pt - (giant.openT || 0) - 0.6) / 0.6) * (giant.open ? 1 : 0));
  } else if (giantObj) giantObj.G.visible = false;
  // 코인
  if (show && hidden === 2 && coins && giant && giant.openT != null) {
    if (!coinMesh) { const CM = pgeo('coin-lo'); coinMesh = CM ? new THREE.InstancedMesh(CM.g, CM.m, W * H) : new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 14).rotateX(Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#3a2a00' }), W * H); coinMesh.frustumCulled = false; scene.add(coinMesh); }
    const cx = wx(giant.x) + (GS - 1) / 2, cz = wz(giant.y) + (GS - 1) / 2, a = pt - giant.openT;
    for (let i = 0; i < W * H; i++) { const c = coins[i], x = wx(i % W), z = wz((i / W) | 0), u = Math.max(0, Math.min(1, (a - 0.3 - ((i * 37) % 60) / 100) / 0.6));
      if (!c || u <= 0) { _hs.set(0, 0, 0); } else _hs.set(1, 1, 1);
      _hp.set(cx + (x - cx) * u, 0.3 + Math.sin(u * Math.PI) * 2.5, cz + (z - cz) * u); _hq.setFromAxisAngle(_up, now / 300 + i); _hm.compose(_hp, _hq, _hs); coinMesh.setMatrixAt(i, _hm);
      coinMesh.setColorAt(i, _hc.set(c === 'g' ? '#efb32c' : c === 's' ? '#c3c2c6' : '#d98048')); }
    coinMesh.instanceMatrix.needsUpdate = true; if (coinMesh.instanceColor) coinMesh.instanceColor.needsUpdate = true; coinMesh.visible = true;
    if (hidden === 2 && giant) $('qans').textContent = '코인 위를 지나가면 주워요';
  } else { if (coinMesh) coinMesh.visible = false; if (show && hidden === 2 && giant && !giant.open) $('qans').textContent = `공격 ${giant.hits}/${GIANT_HITS}`; }
}

let bannerT = 0;
function banner(html, t = 2.2) { const b = $('banner'), q = $('qbox').getBoundingClientRect(); b.style.top = Math.round((q.bottom || 140) + 6) + 'px'; b.innerHTML = html; b.classList.add('on'); bannerT = t; }
function say(e, html, t) { if (!e) return; if (e === me) banner(html, t); else if (e.remote && net) net.to(e.remote, { t: 'ban', h: html, d: t }); }
function sayAll(html, t) { banner(html, t); if (mode === 'host' && net) net.all({ t: 'ban', h: html, d: t }); }
const humans = () => ents.filter(e => e.human);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function startRound() {
  round++;
  let q = Q[round - 1];
  roundFx = {}; roundFirst = null; judgeStage = 0; setGold(null); storms = []; af = afNew(); chests = []; clearSilver(); for (const e of ents) e.heart = false; for (const e of ents) { e.dance = false; e.shock = 0; }
  const shrunk = setShrink(Math.floor((round - 1) / SHR_EVERY)); chestNew(false); holesNew(); const shrMsg = shrunk ? `O·X 땅이 네 방향에서 한 줄씩 줄었어요! 이제 ${FS - 2 * SHR}×${FS - 2 * SHR}칸이에요` : '';
  const catP = [pending, ...heartCards].find(p => p && p.type === 'cat' && ents[p.holder] && ents[p.holder].alive);
  if (catP) {
    const cat = CATS[catP.target] || pick(CATS), used = new Set(Q.map(x => x.id)), recent = new Set(store.seen.slice(-900));
    const oq = mode === 'host' && roster.some(p => p.pid && p.pid !== 'host' && !(p.qv >= 2)) ? qs.filter(x => x.id <= 3000) : qs; // 옛 화면 손님이 있으면 음악·영화는 못 골라요(그 화면엔 없어서 문제가 어긋나요)
    let pool = oq.filter(x => x.cat === cat && !used.has(x.id) && !recent.has(x.id)); if (!pool.length) pool = oq.filter(x => x.cat === cat && !used.has(x.id));
    if (pool.length) { Q[round - 1] = q = pick(pool); store.seen.push(q.id); }
  }
  // 봇 계획
  for (const e of ents) if (!e.human && e.alive) {
    const knows = Math.random() < KNOW[q.stars];
    e.bot = { knows, react: rnd(0.3, 3.8), follower: Math.random() < 0.12, flipper: Math.random() < 0.04, decided: false, side: null, tx: e.gx, ty: e.gy, stuck: 0, cd: MOVE_CD };
  }
  // 카드 효과 발동 (1등이 고른 카드, 하트에서 나온 카드)
  const msgs = [];
  for (const p of [pending, ...heartCards]) if (p && ents[p.holder]) {
    const h = ents[p.holder], t = p.target != null ? ents[p.target] : null, c = CARDS[p.type];
    if (h.alive) {
      if (p.type === 'shield') { h.shield = true; setBubble(h, true); msgs.push(`${esc(h.name)}의 <b>1회 무적</b> 발동!`); }
      else if (p.type === 'all') { roundFx.all = true; msgs.push(`${esc(h.name)}의 <b>전체 생존</b> 발동! 이번 판은 아무도 떨어지지 않아요`); }
      else if (p.type === 'big') {
        let best = null, bd = 1e9;
        for (let y = h.gy - 3; y <= h.gy + 1; y++) for (let x = h.gx - 3; x <= h.gx + 1; x++) if (canPlace(h, x, y, 3)) { const d = Math.abs(x + 1 - h.gx) + Math.abs(y + 1 - h.gy); if (d < bd) { bd = d; best = [x, y]; } }
        if (!best) best = freeCellNear(h, h.gx - 1, h.gy - 1, null, 3);
        if (best) { place(h, best[0], best[1], 3); msgs.push(`${esc(h.name)}의 <b>덩치 커지기</b>! 9칸을 차지해요`); }
        else msgs.push(`${esc(h.name)}의 덩치 커지기… 자리가 없어 실패했어요`);
      }
      else if (p.type === 'chest5') { chestNew(true); msgs.push(`${esc(h.name)}의 <b>보물상자 5개</b>! 하늘에서 보물상자가 떨어져요`); }
      else if (p.type === 'fear') { h.fear = true; h.fearCd = 0; msgs.push(`${esc(h.name)}의 <b>공포</b>! 이번 문제 동안 정면 앞 캐릭터가 뒷걸음질쳐요`); }
      else if (p.type === 'blank') msgs.push(`${esc(h.name)}의 카드는 <b>꽝</b>이었어요`);
      else if (p.type === 'cheat') { h.cheatR = round; h.cheatA = q.a; if (h.bot) h.bot.knows = true; if (h.remote && net) net.to(h.remote, { t: 'cheat', r: round, a: q.a }); msgs.push(`${esc(h.name)}의 <b>컨닝페이퍼</b>! 이번 문제 정답은 ${esc(h.name)}만 봐요`); }
      else if (p.type === 'fast') { h.fast = true; msgs.push(`${esc(h.name)}의 <b>속도 2배</b>! 이번 문제 동안 두 배 빨라요`); }
      else if (p.type === 'ghost') { setOcc(h, -1); h.ghost = true; msgs.push(`${esc(h.name)}의 <b>관통</b>!<br>이번 문제 동안 다른 알파카를 뚫고 지나가요`); }
      else if (c && c.t) { h.ice = p.type; h.iceAt = rnd(1.5, 8); msgs.push(`${esc(h.name)}이(가) <b>${c.n}</b> 카드를 들고 있어요!<br>이번 문제 동안 알파카를 눌러서 바로 써요`); iceNotify(h, p.type); }
      else if (p.type === 'cat') msgs.push(`${esc(h.name)}의 <b>종목 고르기</b>!<br>이번 문제는 '${esc(q.cat)}' 종목이에요`);
      else if (p.type === 'map') { const k = ARENA_KEYS[p.target] || pick(ARENA_KEYS.filter(x => x !== arena)); setArenaAll(k); msgs.push(`${esc(h.name)}의 <b>맵 선택</b>! 이번 문제부터 <b>${ARENAS[k].n}</b> 경기장이에요<br>${ARENAS[k].tip}`); }
      if (msgs.length) { lblCard.visible = true; lblCard.userData.e = h; }
    }
  }
  pending = null; heartCards = [];
  if (shrMsg) { if (msgs.length) msgs.unshift(shrMsg); else sayAll(shrMsg, 2.4); }
  if (msgs.length) { sayAll(msgs.join('<br>'), 2.4); beep(660, 0.2, 'triangle'); setPhase('cards'); $('qmeta').style.visibility = 'hidden'; $('qtext').textContent = `${round}번 문제 전에 카드가 발동해요`; $('qans').textContent = ''; timerShow('', 'read'); }
  else { setPhase('read'); showQuestion(q); }
}
function showQuestion(q) {
  $('qmeta').style.visibility = 'visible';
  $('qno').textContent = `${round}/${ROUNDS}번 문제`;
  $('qcat').textContent = q.cat;
  $('qstar').textContent = '★'.repeat(q.stars) + '☆'.repeat(5 - q.stars);
  $('qtext').textContent = q.q; $('qans').textContent = '';
  if (me && me.alive && me.cheatR === round && me.cheatA) $('qans').innerHTML = `컨닝페이퍼: 정답은 <b>${me.cheatA === 'O' ? 'O' : 'X'}</b>`;
}

// ---------- 이동·뒷발차기 ----------
function tryMove(e, dx, dy) {
  if (e.frozen || e.stun > 0 || e.shock > 0 || e.shell > 0) return false; // 얼었거나 뒷발에 맞아 굳은 동안은 못 움직여요
  e.fx = dx; e.fy = dy;
  if (e.leashBy >= 0 || !e.alive || e.fly) return false;
  if (e.ride >= 0 || e.rideC) return false; // 올라탄 동안은 업힌 캐릭터를 따라가요
  if (hidden === 3 && ball && phase === 'answer' && cellsOf(e, e.gx + dx, e.gy + dy).some(([x, y]) => x === ball.x && y === ball.y)) { kickBall(e, dx, dy, 1); return false; }
  if (!e.human && onHole(e, e.gx + dx, e.gy + dy)) return false; // AI 는 함정 구멍을 피해 가요
  if (canPlace(e, e.gx + dx, e.gy + dy)) { place(e, e.gx + dx, e.gy + dy); e.hop = 1; slip(e, dx, dy); if (e.leashOn >= 0) pull(ents[e.leashOn]); return true; }
  return false;
}
const ballFree = (x, y) => (goalCell(x, y) || (x >= FB.x0 && x <= FB.x1 && y >= FB.y0 && y <= FB.y1 && occ[y * W + x] < 0 && !chestAt(x, y))) && !(ball && goalCell(ball.x, ball.y));
function kickBall(e, dx, dy, n) { // 몸으로 밀면 차는 방향으로 n칸 굴러가요(막히면 거기까지). 공을 움직인 횟수가 터치 수예요
  if (!ball || pt < 1.2 || mode === 'client' || ball.goal) return false;
  let k = 0; while (k < n && ballFree(ball.x + dx * (k + 1), ball.y + dy * (k + 1))) k++;
  if (!k) { ball.shake = 0.3; return false; }
  ball.x += dx * k; ball.y += dy * k; ball.kc = (ball.kc || 0) + 1; ball.hop = 1; ball.lob = 0; e.fbTouch = (e.fbTouch || 0) + 1; ball.by = e.id; if (e === me || e.isPlayer) beep(520, 0.06, 'square', 0.04); goalCheck(); return true;
}
function lobBall(e, dx, dy) { // 밀기 기술: 공이 떠올라 미는 방향으로 1칸, 내려앉을 자리가 막혀 있으면 점프처럼 그다음 빈칸(골대 안이면 골)
  if (!ball || pt < 1.2 || mode === 'client' || ball.goal) return false;
  let land = null; for (let k = 1; k < W; k++) { const x = ball.x + dx * k, y = ball.y + dy * k; if (!inGrid(x, y)) break; if (ballFree(x, y)) { land = [x, y, k]; break; } }
  if (!land) { let bd = 1e9; for (let y = FB.y0; y <= FB.y1; y++) for (let x = FB.x0; x <= FB.x1; x++) if (ballFree(x, y) && !(x === ball.x && y === ball.y)) { const d = Math.abs(x - ball.x - dx) + Math.abs(y - ball.y - dy); if (d < bd) { bd = d; land = [x, y, 1]; } } }
  if (!land) { ball.shake = 0.3; return false; }
  ball.x = land[0]; ball.y = land[1]; ball.kc = (ball.kc || 0) + 1; ball.hop = 1; ball.lob = Math.min(3, land[2]); e.fbTouch = (e.fbTouch || 0) + 1; ball.by = e.id; if (e === me || e.isPlayer) beep(600, 0.1, 'triangle', 0.05, 900); goalCheck(); return true;
}
function goalCheck() { // 공이 골대 안에 들어가면 골: R 팀은 오른쪽(X 쪽), B 팀은 왼쪽(O 쪽)에 넣어요
  if (!ball || !goalCell(ball.x, ball.y) || ball.goal) return; const team = ball.x === W - 1 ? 'R' : 'B'; fbScore[team]++; ball.goal = { t: pt, team };
  const N = fbNames(), by = ents[ball.by]; sayAll(`⚽ 골! <b>${N[team].n} 팀</b>${by ? ` (${esc(by.name)})` : ''}<br>${N.R.n} ${fbScore.R} : ${fbScore.B} ${N.B.n}`, 2); goalFx(ball.x);
}
function goalFx(x) { beep(784, 0.15, 'triangle', 0.06); setTimeout(() => beep(1046, 0.25, 'triangle', 0.06), 150); try { goalBurst(wx(x), wz((GOAL_Y0 + GOAL_Y1) / 2)); } catch (er) {} }
function ballStuck() { // 공 뒤에 설 칸과 굴러갈 칸이 둘 다 있는 쪽이 하나도 없으면 꺼낼 수 없어요(사람은 비킬 수 있으니 빼고 셈)
  const stand = (x, y) => x >= 0 && y >= 0 && x < W && y < H && !goalCell(x, y) && !chestAt(x, y);
  const roll = (x, y) => goalCell(x, y) || (x >= FB.x0 && x <= FB.x1 && y >= FB.y0 && y <= FB.y1 && !chestAt(x, y));
  return ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => stand(ball.x - dx, ball.y - dy) && roll(ball.x + dx, ball.y + dy));
}
function ballCenter() { // 골이 들어간 뒤 공을 가운데 빈칸으로
  const cx = Math.floor(FB.mid), cy = F_Y0 + Math.floor(FS / 2) - 1; let best = null, bd = 1e9; ball.goal = null; const gx = ball.x, gy = ball.y; ball.x = -9; ball.y = -9;
  for (let y = FB.y0; y <= FB.y1; y++) for (let x = FB.x0; x <= FB.x1; x++) if (ballFree(x, y)) { const d = Math.abs(x - cx - 0.5) + Math.abs(y - cy - 0.5); if (d < bd) { bd = d; best = [x, y]; } }
  if (best) { ball.x = best[0]; ball.y = best[1]; } else { ball.x = gx; ball.y = gy; } ball.kc = (ball.kc || 0) + 1; ball.hop = 1; ball.lob = 2; ball.rx = null;
}
function ballHit(e, cells, dx, dy, n) { if (hidden === 3 && ball && cells.some(([x, y]) => x === ball.x && y === ball.y)) lobBall(e, dx, dy); } // 밀기 기술: 공이 떠올라 넘어가요
function pull(t) { // 목줄에 묶인 알파카를 주인 쪽으로 한 칸
  const h = ents[t.leashBy]; if (!h || !t.alive || t.frozen) return;
  if (dist(t, h) <= 1) return;
  const [hx, hy] = centerCell(h);
  const opts = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [dx, dy, Math.abs(t.gx + dx - hx) + Math.abs(t.gy + dy - hy)]).sort((a, b) => a[2] - b[2]);
  for (const [dx, dy] of opts) if (canPlace(t, t.gx + dx, t.gy + dy)) { t.fx = -dx; t.fy = -dy; place(t, t.gx + dx, t.gy + dy); t.hop = 1; return; }
}
// 뒤쪽 칸들(커진 알파카는 위·가운데·아래 3칸)에 있는 알파카들
function backHits(e) {
  const bx = -e.fx, by = -e.fy, s = e.size, hit = new Set();
  for (let i = 0; i < s; i++) {
    const x = bx ? (bx > 0 ? e.gx + s : e.gx - 1) : e.gx + i, y = by ? (by > 0 ? e.gy + s : e.gy - 1) : e.gy + i;
    if (x < 0 || y < 0 || x >= W || y >= H) continue;
    const o = occ[y * W + x]; if (o >= 0 && o !== e.id && ents[o] && ents[o].alive) hit.add(o);
  }
  return hit;
}
function edgeCells(e, dx, dy) { // (dx,dy) 쪽으로 몸 바로 옆 칸들
  const s = e.size, out = [];
  for (let i = 0; i < s; i++) {
    const x = dx ? (dx > 0 ? e.gx + s : e.gx - 1) : e.gx + i, y = dy ? (dy > 0 ? e.gy + s : e.gy - 1) : e.gy + i;
    if (x >= 0 && y >= 0 && x < W && y < H) out.push([x, y]);
  }
  return out;
}
function edgeHits(e, dx, dy) { const hit = new Set(); for (const [x, y] of edgeCells(e, dx, dy)) { const o = occ[y * W + x]; if (o >= 0 && o !== e.id && ents[o] && ents[o].alive) hit.add(o); } return hit; }
function pushHits(e, hit, dx, dy, how) { // 맞은 캐릭터를 (dx,dy)로 1칸 밀고 1초 굳혀요
  let pushed = false;
  for (const id of hit) {
    const t = ents[id];
    throwRider(t);
    if (t.shield || t.frozen || t.shell > 0) { t.knock = 0.25; continue; }
    t.stun = 1; e.hits = (e.hits || 0) + 1;
    if (canPlace(t, t.gx + dx, t.gy + dy)) { place(t, t.gx + dx, t.gy + dy); t.knock = 0.3; pushed = true; }
    if (t.human) say(t, `${esc(e.name)}의 ${how}에 맞았어요!<br>1초 동안 굳었어요`, 1.2);
  }
  if (hit.size > 1 && e.human) say(e, `${how}로 ${hit.size}마리를 한 번에 밀었어요!`, 1);
  if (e.isPlayer || hit.has(0)) beep(pushed ? 180 : 120, 0.12, 'square', 0.06);
}
function banMsg(e, what) { if (e.human && (e !== me || bannerT <= 0.3)) say(e, `${e.banBy || '침'}에 당해서 ${Math.ceil(e.spitBan)}초 동안 ${josa(what, '을', '를')} 못 해요`, 1); }
const guarded = t => !t || !t.alive || t.shield || t.shell > 0 || t.under || t.ghost;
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
function frontPush(e, how) { // 바로 앞 캐릭터와 보물상자를 1칸 밀고, 눈사람은 부숴요
  pushHits(e, edgeHits(e, e.fx, e.fy), e.fx, e.fy, how); for (const c of chestsIn(edgeCells(e, e.fx, e.fy))) chestMove(c, e.fx, e.fy, 1, e); ballHit(e, edgeCells(e, e.fx, e.fy), e.fx, e.fy, 2);
}
function ownBFx(e, real) { // 여우 유혹하기, 늑대 공포, 펭귄 눈사람 (real: 방장 화면)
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
  if (e.sp === 'fox') { beep(880, 0.25, 'sine', 0.04, 1320);
    if (!real) return; const f = lineHits(e, SPIT_RANGE).find(o => o.t.alive && !o.t.under && !o.t.ghost); const t = f && f.t;
    if (!t) return; if (t.shield || t.shell > 0) { t.knock = 0.2; return; }
    if (e.leashOn >= 0 || e.leashBy >= 0 || t.leashBy >= 0 || t.leashOn >= 0 || t.fly || t.ride >= 0 || t.rideC) { if (e.human) say(e, `${esc(t.name)}은(는) 지금 유혹할 수 없어요`, 1); return; }
    t.leashBy = e.id; e.leashOn = t.id; t.lureT = LURE_T; t.spitBan = Math.max(t.spitBan || 0, LURE_T); t.banBy = '유혹하기'; t.knock = 0.25; e.hits = (e.hits || 0) + 1;
    if (t.human) say(t, `${esc(e.name)}의 유혹하기에 홀렸어요!<br>${LURE_T}초 동안 끌려다녀요`, 1.6);
  } else if (e.sp === 'wolf') { beep(440, 0.9, 'sawtooth', 0.04, 660);
    if (!real) return; for (const o of lineHits(e, SPIT_RANGE)) { const t = o.t; if (!t.alive || t.under) continue; if (t.shield || t.shell > 0) { t.knock = 0.2; continue; }
      t.stun = Math.max(t.stun || 0, FEAR_T); t.spitBan = Math.max(t.spitBan || 0, FEAR_T); t.banBy = '공포'; t.feared = FEAR_T; t.knock = 0.3; e.hits = (e.hits || 0) + 1;
      if (t.human) say(t, `${esc(e.name)}의 울부짖음에 공포에 질렸어요!<br>${FEAR_T}초 동안 얼어붙었어요`, 1.6); }
  } else if (e.sp === 'penguin') { beep(1200, 0.15, 'triangle', 0.04, 900);
    if (!real) return; const cells = edgeCells(e, e.fx, e.fy), c0 = cells[Math.floor(cells.length / 2)];
    if (!c0 || !chestFree(c0[0], c0[1], null) || (hidden === 3 && ballAt(c0[0], c0[1]))) { if (e.human) say(e, '앞이 막혀서 눈사람을 못 세워요', 1); return; }
    chests.push({ x: c0[0], y: c0[1], hits: 0, open: false, taken: false, shake: 0, drop: 0, id: ++chestSeq, rider: -1, snow: 1, snowT: 0 });
  }
}
function skillA(e) { const c0 = e.kickCd; skillA0(e); if (hidden === 4 && e.kickCd > 0 && !(c0 > 0)) runWallHit(e); } // 장애물 달리기: 밀기가 얼음벽에 닿으면 금이 가요
function skillA0(e) { // 기술1: 캐릭터마다 달라요
  if (phase !== 'answer' || !e.alive || e.fly) return;
  const sp = bsp(e.sp);
  if (sp === 'mole') { if (e.under) emerge(e); else burrow(e); return; }
  if (e.kickCd > 0) return;
  if (e.spitBan > 0) { banMsg(e, SPECIES[sp].A); return; }
  if (e.shell > 0) return;
  throwRider(e);
  if (e.sp === 'turtle' || e.sp === 'rabbit') { e.kickCd = KICK_CD; e.kickT = 0.35; e.kc = (e.kc || 0) + 1; frontPush(e, e.sp === 'turtle' ? '박치기' : '앞발차기'); return; }
  if (e.sp === 'squirrel') { e.kickCd = CC_CD; e.kickT = 0.45; e.kc = (e.kc || 0) + 1; e.jc = (e.jc || 0) + 1; if (!e.jump) e.jump = { fx: e.rx, fz: e.rz, t: 0, d: 0.4, h: 0.7 };
    for (const id of edgeHits(e, e.fx, e.fy)) { const t = ents[id]; if (!guarded(t)) { t.spitBan = Math.max(t.spitBan || 0, SQ_BAN); t.banBy = '점프 박치기'; } }
    frontPush(e, '점프 박치기'); return; }
  if (e.sp === 'kangaroo') { e.kickCd = KICK_CD; e.kickT = 0.45; e.kc = (e.kc || 0) + 1; pushFar(e, edgeHits(e, e.fx, e.fy), e.fx, e.fy, '꼬리 발차기', 2); for (const c of chestsIn(edgeCells(e, e.fx, e.fy))) chestMove(c, e.fx, e.fy, 2, e); ballHit(e, edgeCells(e, e.fx, e.fy), e.fx, e.fy, 3); return; }
  if (e.sp === 'fox' || e.sp === 'wolf' || e.sp === 'penguin') { e.kickCd = KICK_CD; e.kickT = e.sp === 'fox' ? 0.5 : 0.35; e.kc = (e.kc || 0) + 1; frontPush(e, e.sp === 'fox' ? '꼬리치기' : e.sp === 'wolf' ? '물어뜯기' : '박치기'); return; }
  if (sp === 'alpaca') { kick(e); return; }
  if (sp === 'bichon') { pee(e); return; }
  if (sp === 'lizard' && e.sp !== 'snake') { ride(e); return; }
  if (e.sp === 'snake') { ride(e); return; }
  e.kickCd = KICK_CD; e.kickT = 0.35; e.kc = (e.kc || 0) + 1;
  if (e.sp === 'fox') { e.kickT = 0.5; frontPush(e, '꼬리치기'); return; }
  if (e.sp === 'wolf') { frontPush(e, '물어뜯기'); return; }
  if (e.sp === 'penguin') { frontPush(e, '박치기'); return; }
  if (sp === 'cat') { pushHits(e, edgeHits(e, e.fx, e.fy), e.fx, e.fy, '냥냥펀치'); for (const c of chestsIn(edgeCells(e, e.fx, e.fy))) chestMove(c, e.fx, e.fy, 1, e); ballHit(e, edgeCells(e, e.fx, e.fy), e.fx, e.fy, 2); }
  else if (sp === 'bird') { pushHits(e, edgeHits(e, e.fy, -e.fx), e.fy, -e.fx, '날개치기'); pushHits(e, edgeHits(e, -e.fy, e.fx), -e.fy, e.fx, '날개치기'); for (const c of chestsIn(edgeCells(e, e.fy, -e.fx))) chestMove(c, e.fy, -e.fx, 1, e); for (const c of chestsIn(edgeCells(e, -e.fy, e.fx))) chestMove(c, -e.fy, e.fx, 1, e); }
}
function skillB(e) { // 기술2: 맞은 캐릭터를 2초 마비(두더지는 나오기)
  if (phase !== 'answer' || !e.alive || e.fly) return;
  if (e.sp === 'mole') { if (e.under) emerge(e); return; }
  if (e.spitCd > 0) return;
  if (e.spitBan > 0) { banMsg(e, (SPECIES[e.sp] || SPECIES.alpaca).B); return; }
  if (e.shell > 0) return;
  throwRider(e);
  if (e.sp === 'turtle') { if (e.leashBy >= 0 || e.ride >= 0) return; e.shell = SHELL_T; e.spitCd = SHELL_T + SHELL_CD; e.sc = (e.sc || 0) + 1; e.spitT = e.spitD = 0.4; beep(300, 0.2, 'sine', 0.04, 160);
    if (e.human) say(e, `등껍질에 숨었어요! ${SHELL_T}초 동안 어떤 기술도 안 맞아요<br>그동안은 못 움직여요`, 1.4); return; }
  spit(e);
}
// 비숑 오줌: 뒤 칸에 남기고, 밟으면 움직이던 방향으로 1칸 미끄러져요
const puddles = new Map();
function pee(e) {
  const cells = edgeCells(e, -e.fx, -e.fy), c = cells[Math.floor(cells.length / 2)];
  if (!c) { if (e.human) say(e, '뒤가 벽이라 오줌을 쌀 수 없어요', 1); return; }
  const k = c[1] * W + c[0]; if (puddles.has(k)) return;
  const mine = [...puddles].filter(([, p]) => p.o === e.id); if (mine.length >= 3) puddles.delete(mine[0][0]);
  puddles.set(k, { o: e.id, x: c[0], y: c[1] });
  e.kickCd = 3; e.kickT = 0.35; e.kc = (e.kc || 0) + 1;
  if (e.isPlayer) beep(520, 0.2, 'sine', 0.04, 300);
}
function slip(e, dx, dy) {
  if (e.ghost || e.under || e.ride >= 0 || !puddles.size) return;
  if (!cellsOf(e).some(([x, y]) => puddles.has(y * W + x))) return;
  if (canPlace(e, e.gx + dx, e.gy + dy)) { place(e, e.gx + dx, e.gy + dy); e.knock = 0.25; }
  if (e.human) say(e, '오줌을 밟고 미끄러졌어요!', 1);
}
// 도마뱀 올라타기: 앞 캐릭터 위에 3초, 내려온 뒤 5초 대기
function ride(e) {
  if (e.ride >= 0) return;
  if (e.leashBy >= 0 || e.leashOn >= 0 || e.ghost || e.size > 1) { if (e.human) say(e, '지금은 올라탈 수 없어요', 1); return; }
  if (hidden === 1) { if (e.human) say(e, '올라타자에선 얼음 덩이에 점프로만 올라가요', 1.2); return; }
  let t = null; for (const id of edgeHits(e, e.fx, e.fy)) { t = ents[id]; break; }
  if (!t && !e.rideC) { const c = chestsIn(edgeCells(e, e.fx, e.fy)).find(k => k.rider < 0); if (c) { setOcc(e, -1); e.rideC = c; c.rider = e.id; e.rideT = 3; e.gx = c.x; e.gy = c.y; updateRegion(e); e.kickCd = 8; e.kickT = 0.35; e.kc = (e.kc || 0) + 1; if (e.human) say(e, '보물상자 위에 올라탔어요! 3초 동안 앉아 있어요', 1.4); return; } }
  if (!t || t.rider >= 0 || t.under || t.fly || t.ride >= 0) { if (e.human) say(e, '바로 앞에 올라탈 캐릭터가 없어요', 1); return; }
  setOcc(e, -1); e.ride = t.id; e.rideT = 3; t.rider = e.id; e.kickCd = 8; e.kickT = 0.35; e.kc = (e.kc || 0) + 1; follow(e);
  if (e.human) say(e, `${esc(t.name)} 위에 올라탔어요! 3초 동안 같이 움직여요`, 1.4);
  if (t.human) say(t, `${esc(e.name)}이(가) 내 위에 올라탔어요!`, 1.4);
}
function follow(e) { const t = ents[e.ride]; if (!t) return; const h = Math.floor(t.size / 2); e.gx = t.gx + h; e.gy = t.gy + h; updateRegion(e); }
function dismount(e) {
  e.mount = false; const t = ents[e.ride]; if (t && t.rider === e.id) t.rider = -1; e.ride = -1;
  if (!e.alive) return;
  const spot = canPlace(e, e.gx, e.gy) ? [e.gx, e.gy] : freeCellNear(e, e.gx, e.gy, null);
  if (spot) { const fx = e.rx, fz = e.rz; place(e, spot[0], spot[1]); e.jump = { fx, fz, t: 0, d: 0.3, h: 0.5 }; e.jc = (e.jc || 0) + 1; }
  e.kickCd = Math.min(e.kickCd, 5);
}
// 두더지: 3초 동안 땅속, 나오기로 일찍 나와요
function burrow(e) {
  if (e.kickCd > 0 || e.under || e.leashBy >= 0 || e.leashOn >= 0) return;
  if (e.size > 1) { if (e.human) say(e, '덩치가 커서 땅속으로 못 들어가요', 1); return; }
  const half = e.spitBan > 0; setOcc(e, -1); e.under = half ? 1.5 : 3; e.kickCd = 6; if (half && e.human) say(e, `${e.banBy || '침'}에 맞아서 땅속에 1.5초만 있을 수 있어요`, 1.2); e.kickT = 0.35; e.kc = (e.kc || 0) + 1;
  if (e.isPlayer) beep(300, 0.2, 'triangle', 0.05, 120);
}
function flyOne(e) { // 무작위 방향으로 1칸, 그 칸에 누가 있으면 그다음 빈 칸까지. 벽 밖으로만 나가는 방향은 피하고, 모두 막히면 떨어져요
  let land = null, fallL = null;
  for (const [dx, dy] of shuffle([[1, 0], [-1, 0], [0, 1], [0, -1]])) {
    for (let k = 1; k < W + H; k++) {
      const x = e.gx + dx * k, y = e.gy + dy * k;
      if (x < 0 || y < 0 || x + e.size > W || y + e.size > H) { fallL = fallL || { fall: true, dx, dy, k, x, y }; break; }
      if (canPlace(e, x, y)) { land = { fall: false, dx, dy, k, x, y }; break; }
    }
    if (land) break;
  }
  return land || fallL;
}
function emerge(e) {
  if (!e.under) return;
  e.under = 0; e.kickCd = 3;
  if (canPlace(e, e.gx, e.gy)) { setOcc(e, e.id); e.hop = 1; updateRegion(e); return; }
  // 위에 있던 캐릭터와 두더지가 각각 무작위 방향으로 1칸(막히면 그다음 빈 칸) 날아가요. 날아간 캐릭터는 2초 마비, 두더지는 마비 없어요
  const o0 = occ[e.gy * W + e.gx], v = o0 >= 0 ? ents[o0] : null;
  if (v && v.alive) {
    if (v.shield || v.frozen || v.shell > 0) v.knock = 0.3; // 무적·얼음은 안 날아가요
    else {
      const L = flyOne(v), fx = v.rx, fz = v.rz; v.fx = L.dx; v.fy = L.dy; v.jc = (v.jc || 0) + 1;
      if (L.fall) { setOcc(v, -1); v.gx = L.x; v.gy = L.y; v.jump = { fx, fz, t: 0, d: 0.3 + L.k * 0.09, h: 1.1 + L.k * 0.15 }; v.fallAfterJump = true; eliminate(v, `${esc(e.name)}이(가) 땅에서 튀어나와 벽 밖으로 날아갔어요!<br>탈락이에요`); }
      else {
        place(v, L.x, L.y); v.jump = { fx, fz, t: 0, d: 0.3 + L.k * 0.09, h: 1.1 + L.k * 0.15 };
        v.spitBan = SPIT_BAN; v.banBy = '두더지'; e.hits = (e.hits || 0) + 1; // 날아간 캐릭터는 2초 마비
        if (v.human) say(v, `${esc(e.name)}이(가) 발밑에서 튀어나와 날아갔어요!<br>${SPIT_BAN}초 동안 모든 기술과 점프를 못 해요`, 1.6);
      }
    }
  }
  { const cc = chestAtC(e.gx, e.gy); if (cc) chestFling(cc); } // 위에 있던 보물상자도 날아가요
  const L = flyOne(e), fx = e.rx, fz = e.rz; e.fx = L.dx; e.fy = L.dy; e.jc = (e.jc || 0) + 1;
  if (L.fall) { e.gx = L.x; e.gy = L.y; e.jump = { fx, fz, t: 0, d: 0.3 + L.k * 0.09, h: 1.2 + L.k * 0.15 }; e.fallAfterJump = true; eliminate(e, '땅에서 튀어 올라 벽 밖으로 떨어졌어요!<br>탈락이에요'); return; }
  place(e, L.x, L.y); e.jump = { fx, fz, t: 0, d: 0.3 + L.k * 0.09, h: 1.2 + L.k * 0.15 };
  if (e.human) say(e, '위에 누가 있어서 같이 튀어 올랐어요!', 1);
}
function dismountC(e) { const c = e.rideC; if (c) c.rider = -1; e.rideC = null; if (!e.alive) return; const spot = canPlace(e, e.gx, e.gy) ? [e.gx, e.gy] : freeCellNear(e, e.gx, e.gy, null); if (spot) { const fx = e.rx, fz = e.rz; place(e, spot[0], spot[1]); e.jump = { fx, fz, t: 0, d: 0.3, h: 0.5 }; e.jc = (e.jc || 0) + 1; } e.kickCd = Math.min(e.kickCd, 5); }
function specialTick(dt) { // 올라타기·땅속 시간 처리
  for (const e of ents) {
    if (e.rideC) { const c = e.rideC; if (!e.alive || !chests.includes(c) || c.open) dismountC(e); else { e.rideT -= dt; e.gx = c.x; e.gy = c.y; updateRegion(e); if (e.rideT <= 0) dismountC(e); } }
    if (e.ride >= 0) { const t = ents[e.ride]; if (!e.alive) { if (t && t.rider === e.id) t.rider = -1; e.ride = -1; e.mount = false; } else if (!t || !t.alive || t.fly) dismount(e); else { e.rideT -= dt; follow(e); if (e.rideT <= 0) dismount(e); } }
    if (e.under > 0 && e.alive) { e.under -= dt; if (e.under <= 0) { e.under = 0.001; emerge(e); } }
  }
}
function laneTarget(e, off) { // 앞쪽 off번째 줄(-1,0,1)에서 처음 만나는 캐릭터
  const [cx, cy] = centerCell(e), h = Math.floor(e.size / 2), px = e.fy, py = -e.fx;
  let x = cx + e.fx * (h + 1) + px * off, y = cy + e.fy * (h + 1) + py * off;
  for (let i = 0; i < SPIT_RANGE; i++, x += e.fx, y += e.fy) {
    if (x < 0 || y < 0 || x >= W || y >= H) return { t: null, x: x - e.fx, y: y - e.fy };
    const o = occ[y * W + x]; if (o >= 0 && o !== e.id) return { t: ents[o], x, y };
  }
  return { t: null, x: x - e.fx, y: y - e.fy };
}
function kick(e) {
  if (phase !== 'answer' || e.kickCd > 0 || !e.alive || e.fly) return;
  if (e.spitBan > 0) { banMsg(e, '뒷발차기'); return; }
  e.kickCd = KICK_CD; e.kickT = 0.35; e.kc = (e.kc || 0) + 1;
  const bx = -e.fx, by = -e.fy, hit = backHits(e);
  let pushed = false;
  for (const id of hit) {
    const t = ents[id];
    throwRider(t);
    if (t.shield || t.frozen || t.shell > 0) { t.knock = 0.25; continue; }
    t.stun = 1; e.hits = (e.hits || 0) + 1; // 맞으면 1초 동안 굳어요
    if (canPlace(t, t.gx + bx, t.gy + by)) { const two = canPlace(t, t.gx + 2 * bx, t.gy + 2 * by) ? 2 : 1; place(t, t.gx + bx * two, t.gy + by * two); t.knock = 0.3; pushed = true; } // 2칸, 뒤가 막히면 1칸
    if (t.human) say(t, `${esc(e.name)}에게 뒷발로 차여 밀려났어요!<br>1초 동안 굳었어요`, 1.2);
  }
  for (const c of chestsIn(edgeCells(e, bx, by))) if (chestMove(c, bx, by, 2, e)) pushed = true; // 보물상자도 2칸
  ballHit(e, edgeCells(e, bx, by), bx, by, 3); // 축구공은 3칸
  if (e.size > 1 && hit.size > 1 && e.human) say(e, `뒷발차기로 ${hit.size}마리를 한 번에 찼어요!`, 1);
  if (e.isPlayer || hit.has(0)) beep(pushed ? 180 : 120, 0.12, 'square', 0.06);
}

// ---------- 봇 ----------
function pickTarget(e) {
  const b = e.bot;
  if (e.region === b.side) { b.tx = e.gx; b.ty = e.gy; return; }
  let best = null, bd = 1e9;
  for (let k = 0; k < 8; k++) {
    const [fx0, fy0, fn] = fieldBox(b.side), x = fx0 + Math.floor(Math.random() * Math.max(1, fn - e.size + 1)), y = fy0 + Math.floor(Math.random() * Math.max(1, fn - e.size + 1));
    if (!canPlace(e, x, y)) continue;
    const d = Math.abs(x - e.gx) + Math.abs(y - e.gy); if (d < bd) { bd = d; best = [x, y]; }
  }
  if (best) { b.tx = best[0]; b.ty = best[1]; } else { b.tx = b.side === 'O' ? O_X0 + 5 : X_X0 + 4; b.ty = F_Y0 + 4; }
}
function bfsStep(e, side) { // 비어 있는 칸만 지나 정답 칸까지 가는 첫 걸음
  const s0 = e.size, h = Math.floor(s0 / 2), N = W * H, prev = new Int16Array(N).fill(-2), qx = new Int16Array(N), qy = new Int16Array(N);
  let qh = 0, qt = 0; prev[e.gy * W + e.gx] = -1; qx[qt] = e.gx; qy[qt++] = e.gy;
  while (qh < qt) {
    const x = qx[qh], y = qy[qh++];
    if ((x !== e.gx || y !== e.gy) && regionAt(x + h, y + h) === side) {
      let c = y * W + x, p = prev[c]; while (p !== -1 && prev[p] !== -1) { c = p; p = prev[c]; }
      return [c % W - e.gx, Math.floor(c / W) - e.gy];
    }
    for (const [dx, dy] of DIRS) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx > W - s0 || ny > H - s0) continue; const k = ny * W + nx; if (prev[k] !== -2 || !canPlace(e, nx, ny)) continue; prev[k] = y * W + x; qx[qt] = nx; qy[qt++] = ny; }
  }
  return null;
}
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
function squeeze(e, dx, dy) { if (!e.human && onHole(e, e.gx + dx, e.gy + dy)) return false; // 붐비는 곳에서 봇끼리 자리를 바꿔 비집고 지나가기
  if (e.size !== 1 || e.ghost || e.under || e.ride >= 0 || e.stun > 0 || e.shock > 0) return false; // 칸을 차지하지 않은 캐릭터는 자리 바꾸기 안 해요
  const x = e.gx + dx, y = e.gy + dy; if (x < 0 || y < 0 || x >= W || y >= H) return false;
  const o = ents[occ[y * W + x]]; if (!o || o.human || o.frozen || o.size !== 1 || o.leashBy >= 0 || o.leashOn >= 0 || o.fly || !o.alive || o.rider >= 0 || o.stun > 0 || o.shock > 0) return false;
  if (o.bot && o.bot.side && o.region === o.bot.side && regionAt(e.gx, e.gy) !== o.bot.side) { // 자리 잡은 알파카는 안쪽으로 한 칸 밀고 들어감
    if (canPlace(o, x + dx, y + dy) && regionAt(x + dx, y + dy) === o.bot.side) { place(o, x + dx, y + dy); o.hop = 1; return tryMove(e, dx, dy); }
    return false;
  }
  occ[e.gy * W + e.gx] = o.id; occ[y * W + x] = e.id;
  o.gx = e.gx; o.gy = e.gy; e.gx = x; e.gy = y; e.fx = dx; e.fy = dy; e.hop = 1; o.hop = 1;
  updateRegion(e); updateRegion(o); return true;
}
function botTick(e, dt) {
  const b = e.bot, q = Q[round - 1];
  if (e.ice === 'revive' && pt > (e.iceAt || 3)) { const d = ents.filter(f => !f.alive && !f.left); if (d.length) useIce(e, pick(d)); }
  if (e.ice && e.ice !== 'revive' && pt > (e.iceAt || 3)) { const others = ents.filter(f => f.alive && f !== e && !f.frozen && (e.ice !== 'send' || f.region !== 'N') && (e.ice !== 'leash' || (f.leashBy < 0 && f.leashOn < 0 && !f.ghost))); if (others.length) useIce(e, pick(others)); else e.iceAt = pt + 1; }
  if (!b || e.leashBy >= 0 || e.fly) return;
  if (!b.decided) { if (pt < b.react) return; b.decided = true; b.side = b.knows ? q.a : (q.a === 'O' ? 'X' : 'O'); pickTarget(e); }
  if (b.follower && !b.followed && pt > 6) {
    b.followed = true; let o = 0, x = 0; for (const f of ents) if (f.alive) { if (f.region === 'O') o++; else if (f.region === 'X') x++; }
    const maj = o >= x ? 'O' : 'X', share = Math.max(o, x) / Math.max(1, o + x); if (maj !== b.side && share > 0.6 && Math.random() < 0.5) { b.side = maj; pickTarget(e); }
  }
  if (b.flipper && !b.flipped && pt > 8.1) { b.flipped = true; b.side = b.side === 'O' ? 'X' : 'O'; pickTarget(e); }
  if (e.moveCd <= 0) {
    e.moveCd = b.cd * cdMul(e);
    if (e.region === b.side) {
      // 정답 칸 안: 가운데 길 쪽 입구를 비켜 주려고 가끔 안쪽으로 한 칸
      // 정답 칸 가장자리에 서 있으면 안쪽으로 들어가 입구를 비켜 줌
      const [cx, cy] = centerCell(e), [x0, y0, fn] = fieldBox(b.side), mx = x0 + (fn - 1) / 2, my = y0 + (fn - 1) / 2;
      const ex = fn > 4 && (cx - x0 <= 1 || cx - x0 >= fn - 2), ey = fn > 4 && (cy - y0 <= 1 || cy - y0 >= fn - 2);
      if ((ex || ey) && Math.random() < 0.6) { const ix = ex ? Math.sign(mx - cx) : 0, iy = ey ? Math.sign(my - cy) : 0; if (!(ix && tryMove(e, ix, 0)) && iy) tryMove(e, 0, iy); }
    } else {
      const st = bfsStep(e, b.side);
      let moved = st ? tryMove(e, st[0], st[1]) : false;
      if (!moved) {
        b.stuck += b.cd;
        const tx = b.side === 'O' ? O_X0 + 4 : X_X0 + 5, ty = F_Y0 + 4 + (e.id % 3) - 1;
        const dx = Math.sign(tx - e.gx), dy = Math.sign(ty - e.gy);
        const dirs = Math.abs(tx - e.gx) >= Math.abs(ty - e.gy) ? [[dx, 0], [0, dy]] : [[0, dy], [dx, 0]];
        for (const [mx, my] of dirs) { if (!(mx || my)) continue; if (tryMove(e, mx, my)) { moved = true; break; } if (b.stuck > 0.35 && squeeze(e, mx, my)) { moved = true; break; } }
      }
      if (!moved && b.stuck > 0.6 && e.kickCd <= 0 && !e.frozen && phase === 'answer') { const bk = bsp(e.sp) === 'alpaca' && e.sp !== 'rabbit', sx = bk ? -e.fx : e.fx, sy = bk ? -e.fy : e.fy; // 눈사람에 막히면 밀기로 부숴요
        if (!['bird', 'bichon', 'lizard', 'snake', 'mole'].includes(e.sp) && chestsIn(edgeCells(e, sx, sy)).some(c => c.snow)) { skillA(e); moved = true; } }
      if (!moved && b.stuck > 0.5 && e.jumpCd <= 0 && phase === 'answer') { const L = jumpLanding(e); if (L && !L.fall && L.k > 1) { jump(e); moved = true; } }
      if (moved) b.stuck = 0;
    }
  }
  // 앞에 누가 있으면 가끔 침뱉기
  const sp = bsp(e.sp);
  if (sp === 'mole') { if (!e.under && e.kickCd <= 0 && phase === 'answer' && b.stuck > 0.4 && Math.random() < dt * 3) burrow(e); return; }
  if (e.spitCd <= 0 && e.spitBan <= 0 && Math.random() < dt * 0.12 && (e.sp === 'fox' || e.sp === 'wolf')) { if (lineHits(e, SPIT_RANGE).length) skillB(e); }
  else if (e.spitCd <= 0 && e.spitBan <= 0 && Math.random() < dt * 0.12 && e.sp === 'penguin') { if (Math.random() < 0.3) skillB(e); }
  else if (e.spitCd <= 0 && e.spitBan <= 0 && Math.random() < dt * 0.5 && e.sp === 'turtle') { if (edgeHits(e, e.fx, e.fy).size || backHits(e).size) skillB(e); }
  else if (e.spitCd <= 0 && e.spitBan <= 0 && Math.random() < dt * 0.12 && (e.sp === 'kangaroo' || e.sp === 'snake' || e.sp === 'rabbit')) { if (peckTarget(e)) skillB(e); }
  else if (e.spitCd <= 0 && e.spitBan <= 0 && Math.random() < dt * 0.12) { if (sp === 'cat' ? ringHits(e).size : sp === 'bichon' ? lineHits(e, SPIT_RANGE).length : sp === 'bird' ? peckTarget(e) : (frontTarget(e).t || frontTarget(e).chest)) skillB(e); }
  // 기술1: 캐릭터마다 맞는 때에 가끔
  if (e.kickCd <= 0 && Math.random() < dt * 0.7) {
    if (sp === 'alpaca' && e.sp !== 'rabbit') { if (backHits(e).size) skillA(e); }
    else if (sp === 'cat' || e.sp === 'wolf' || e.sp === 'penguin' || e.sp === 'rabbit') { if (edgeHits(e, e.fx, e.fy).size) skillA(e); }
    else if (sp === 'bird') { if (edgeHits(e, e.fy, -e.fx).size || edgeHits(e, -e.fy, e.fx).size) skillA(e); }
    else if (sp === 'bichon') { if (Math.random() < 0.25) skillA(e); }
    else if (sp === 'lizard') { if (Math.random() < 0.3 && edgeHits(e, e.fx, e.fy).size) skillA(e); }
  }
}

// ---------- 판정 ----------
function flyOpposite(e) {
  if (!e.alive || e.region === 'N') return false;
  const to = e.region === 'O' ? 'X' : 'O';
  const [cx, cy] = centerCell(e);
  if (e.size > 1) { setOcc(e, -1); e.size = 1; e.gx = cx; e.gy = cy; setOcc(e, e.id); }
  const tx = cx + (to === 'X' ? 12 : -12);
  const spot = freeCellNear(e, tx, cy, to);
  if (!spot) return false;
  const fx = e.rx, fz = e.rz;
  place(e, spot[0], spot[1]);
  e.fly = { fx, fz, t: 0, d: 0.75 }; e.flc = (e.flc || 0) + 1;
  beep(500, 0.5, 'sawtooth', 0.05, 1200);
  return true;
}
function firstIn(region, excludeId) {
  let best = null;
  for (const e of ents) if (e.alive && e.region === region && e.id !== excludeId && (!best || e.enter < best.enter)) best = e;
  return best;
}
function showAnswer(q) { $('qans').innerHTML = `정답은 <b style="color:${q.a === 'O' ? 'var(--o)' : 'var(--x)'}">${q.a}</b>${q.note ? ' · ' + esc(q.note) : ''}`; }
function judgeSounds(out) { // 이 기기의 내 알파카 기준 소리와 버튼
  const q = Q[round - 1];
  if (!me.alive && me.outRound === round) { beep(400, 0.8, 'sine', 0.08, 90); if (mode === 'solo') $('spd').classList.remove('hide'); $('quit').textContent = mode === 'solo' ? '대기실로' : '방 나가기'; $('quit').classList.toggle('hide', mode === 'host'); setTimeout(waitBtns, 0); }
  else if (me.alive && me.region === q.a) { beep(880, 0.15, 'triangle'); setTimeout(() => beep(1175, 0.2, 'triangle'), 120); }
  if (out) setTimeout(() => beep(300, 0.6, 'sine', 0.04, 80), 50);
}
function unghost(e) {
  e.ghost = false;
  if (!e.alive) return;
  if (!canPlace(e, e.gx, e.gy)) { const sp = freeCellNear(e, e.gx, e.gy, e.region === 'N' ? null : e.region) || freeCellNear(e, e.gx, e.gy, null); if (sp) { e.gx = sp[0]; e.gy = sp[1]; } }
  setOcc(e, e.id); updateRegion(e);
}
function jumpLanding(e) { // 앞 칸부터 알파카를 밟고 넘어가 처음 빈 칸, 벽 밖이면 null
  if (hidden === 4) return runLanding(e, e.fx, e.fy);
  for (let k = 1; k < W + H; k++) {
    const x = e.gx + e.fx * k, y = e.gy + e.fy * k;
    if (x < 0 || y < 0 || x + e.size > W || y + e.size > H) return { fall: true, k, x, y };
    if (canPlace(e, x, y)) return { fall: false, k, x, y };
  }
  return null;
}
function turnAround(e) { // 그 자리에서 바로 뒤로 돌기
  if (phase !== 'answer' || !e.alive || e.frozen || e.stun > 0 || e.fly || e.jump) return;
  e.fx = -e.fx || 0; e.fy = -e.fy || 0; e.hop = 1;
}
function jump(e) {
  const dj = e.sp === 'bird' && !!e.jump && !e.dj && !e.fallAfterJump && e.alive; // 뱁새: 점프 중에 한 번 더
  if (phase !== 'answer' || !e.alive || e.fly || (e.jumpCd > 0 && !dj) || e.frozen || e.stun > 0 || e.shock > 0 || e.leashBy >= 0 || e.ride >= 0 || e.rideC) return;
  if (e.under) { emerge(e); return; }
  if (e.spitBan > 0) { banMsg(e, '점프'); return; }
  if (e.shell > 0) return;
  if (e.rider >= 0) throwRider(e); // 태운 캐릭터가 점프하면 떨어져요
  if (!dj) { const mt = mountTarget(e); if (mt) { mountOn(e, mt); return; } }
  if (hidden === 1 && phase === 'answer') { iceJump(e, dj); return; }
  const L = jumpLanding(e); if (!L) return;
  e.jumpCd = JUMP_CD; e.jc = (e.jc || 0) + 1; if (dj) e.dj = true;
  const fx = e.rx, fz = e.rz, y0 = dj && e.mesh ? e.mesh.root.position.y : 0;
  if (L.crash) { runCrash(e, L, fx, fz, y0); return; } // 장애물 달리기: 2단 얼음벽에 부딪혔어요
  for (let k = 1; k < L.k; k++) { const x = e.gx + e.fx * k, y = e.gy + e.fy * k; const o = occ[y * W + x]; if (o >= 0 && ents[o]) ents[o].knock = 0.3; }
  if (L.fall) { // 벽 밖으로 떨어져 탈락
    setOcc(e, -1); e.gx = L.x; e.gy = L.y; e.jump = { fx, fz, t: 0, d: 0.25 + L.k * 0.09, h: 0.9 + L.k * 0.15, y0 }; e.fallAfterJump = true;
    eliminate(e, '벽 밖으로 떨어졌어요!<br>탈락이에요');
    return;
  }
  place(e, L.x, L.y); e.jump = { fx, fz, t: 0, d: 0.25 + L.k * 0.09, h: 0.9 + L.k * 0.15 + (dj ? 0.3 : 0), y0 };
  if (e.leashOn >= 0) pull(ents[e.leashOn]);
  if (e === me || e.human) beep(620, 0.12, 'triangle', 0.05, 900);
}
function iceJump(e, dj) { // 올라타자: 바로 앞 칸으로 점프. 이미 누가 있으면 부딪혀서 그 캐릭터는 1칸 날아가고 나는 제자리로, 둘 다 2초 마비
  const x = e.gx + e.fx, y = e.gy + e.fy;
  if (x < 0 || y < 0 || x + e.size > W || y + e.size > H) { if (e.human) say(e, '벽 밖으로는 점프할 수 없어요', 1); return; }
  const fx = e.rx, fz = e.rz, y0 = dj && e.mesh ? e.mesh.root.position.y : 0;
  e._iceOK = true; const free = canPlace(e, x, y); e._iceOK = false;
  if (free) {
    e.jumpCd = JUMP_CD; e.jc = (e.jc || 0) + 1; if (dj) e.dj = true;
    place(e, x, y); e.jump = { fx, fz, t: 0, d: 0.34, h: 1.0 + ICE_H + (dj ? 0.3 : 0), y0 };
    if (e.leashOn >= 0) pull(ents[e.leashOn]);
    if (e === me || e.human) beep(620, 0.12, 'triangle', 0.05, 900);
    return;
  }
  const hit = [...edgeHits(e, e.fx, e.fy)].map(i => ents[i]).filter(t => t && t.alive && !t.under);
  if (!hit.length) return; // 보물상자 같은 것에 막혔어요
  e.jumpCd = JUMP_CD; e.jc = (e.jc || 0) + 1; if (dj) e.dj = true;
  e.jump = { fx, fz, t: 0, d: 0.4, h: 1.0 + ICE_H, y0 }; e.bump = 0.4; // 부딪힌 뒤 점프하기 직전 칸으로 다시 떨어져요
  e.stun = BUMP_STUN; e.knock = 0.4;
  for (const t of hit) {
    if (t.ride >= 0) dismount(t); if (t.rideC) dismountC(t);
    t.stun = BUMP_STUN; t.knock = 0.4; t.fx = e.fx; t.fy = e.fy;
    t._iceOK = true; const can = canPlace(t, t.gx + e.fx, t.gy + e.fy); t._iceOK = false;
    if (can) { const tfx = t.rx, tfz = t.rz; t._iceOK = true; place(t, t.gx + e.fx, t.gy + e.fy); t._iceOK = false; t.jump = { fx: tfx, fz: tfz, t: 0, d: 0.35, h: 0.9 }; t.jc = (t.jc || 0) + 1; }
    if (t.human) say(t, `${esc(e.name)}이(가) 점프로 부딪혀서 날아갔어요!<br>2초 동안 마비예요`, 1.4);
  }
  if (e.human) say(e, `${esc(hit[0].name)}에게 부딪혔어요!<br>2초 동안 마비예요`, 1.4);
  if (e === me || hit.includes(me)) beep(160, 0.15, 'square', 0.06);
}
function eliminate(e, why) {
  if (e.heart && e.alive) { const spot = freeCellNear(e, Math.max(0, Math.min(W - e.size, e.gx)), Math.max(0, Math.min(H - e.size, e.gy)), null, e.size); if (spot) { e.fallAfterJump = false; place(e, spot[0], spot[1]); if (e.human) say(e, '하트 덕분에 떨어지지 않았어요!', 1.6); return; } }
  e.alive = false; e.outRound = round; setOcc(e, -1); e.under = 0;
  if (e.ride >= 0) { const t = ents[e.ride]; if (t && t.rider === e.id) t.rider = -1; e.ride = -1; e.mount = false; }
  if (e.rider >= 0) { const r = ents[e.rider]; if (r && r.ride === e.id && r.alive) dismount(r); }
  if (!e.fallAfterJump) e.fall = { v: 0, y: 0 };
  if (e.leashOn >= 0 && ents[e.leashOn]) { ents[e.leashOn].leashBy = -1; e.leashOn = -1; }
  if (e.leashBy >= 0 && ents[e.leashBy]) { ents[e.leashBy].leashOn = -1; e.leashBy = -1; }
  if (e.ice) { e.ice = false; iceNotify(e, false); }
  if (e.human) say(e, why, 2.4);
  if (e === me) { beep(400, 0.8, 'sine', 0.08, 90); if (mode === 'solo') $('spd').classList.remove('hide'); $('quit').textContent = mode === 'solo' ? '대기실로' : '방 나가기'; $('quit').classList.toggle('hide', mode === 'host'); setTimeout(waitBtns, 0); }
}
// 대상 카드(반대로 보내기·목줄·얼음): 문제 중에 알파카를 눌러 바로 발동
function useIce(h, t) {
  if (!h || !t || !h.ice || !h.alive || t === h || (phase !== 'read' && phase !== 'answer' && phase !== 'cards')) return false;
  if (h.ice === 'revive' ? t.alive || t.left : !t.alive) return false; // 부활: 탈락해서 관전 중인 캐릭터만, 나간 사람은 안 돼요
  const k = h.ice, fail = msg => { if (h.human) say(h, msg, 1.4); return false; };
  if (t.under) return fail(`${esc(t.name)}은(는) 땅속에 있어서 고를 수 없어요`);
  if (t.ride >= 0 && k !== 'ice') dismount(t);
  if (k === 'ice') {
    t.frozen = true; t.cardIce = true; t.knock = 0.3;
    sayAll(`${esc(h.name)}이(가) ${esc(t.name)}을(를) 얼렸어요!<br>이번 문제 동안 꼼짝 못 해요`, 2);
    beep(1300, 0.3, 'triangle', 0.05, 600);
  } else if (k === 'send') {
    if (t.region === 'N') return fail(`${esc(t.name)}은(는) 가운데 길에 있어서 못 날려요.<br>O나 X 땅에 있는 알파카를 눌러 주세요`);
    if (t.leashBy >= 0 && ents[t.leashBy]) { ents[t.leashBy].leashOn = -1; t.leashBy = -1; }
    if (t.leashOn >= 0 && ents[t.leashOn]) { ents[t.leashOn].leashBy = -1; t.leashOn = -1; }
    const wasFrozen = t.frozen; t.frozen = false;
    if (!flyOpposite(t)) { t.frozen = wasFrozen; return fail('반대쪽에 빈자리가 없어서 못 날려요'); }
    t.frozen = wasFrozen;
    sayAll(`${esc(h.name)}의 <b>반대로 보내기</b>!<br>${esc(t.name)}이(가) 반대쪽으로 날아가요`, 2);
  } else if (k === 'leash') {
    if (h.leashOn >= 0 || h.leashBy >= 0) return fail('지금은 목줄을 채울 수 없어요');
    if (t.leashBy >= 0 || t.leashOn >= 0 || t.fly) return fail(`${esc(t.name)}은(는) 이미 목줄에 묶여 있어요`);
    if (t.ghost) return fail(`${esc(t.name)}은(는) 관통 중이라 목줄을 못 채워요`);
    const spot = freeCellNear(t, h.gx, h.gy + 1, null);
    if (spot) place(t, spot[0], spot[1]);
    t.leashBy = h.id; h.leashOn = t.id;
    sayAll(`${esc(h.name)}의 <b>목줄</b>!<br>${esc(t.name)}을(를) 끌고 다녀요`, 2);
    beep(520, 0.2, 'triangle', 0.05);
  } else if (k === 'revive') {
    if (!reviveEnt(t, h)) return fail('살아날 빈자리가 없어요');
    if (t.human) say(t, `${esc(h.name)}이(가) 부활시켜 줬어요! 다시 달려요`, 2);
    sayAll(`${esc(h.name)}의 <b>부활</b>! ${esc(t.name)}이(가) 다시 살아났어요`, 2); beep(990, 0.3, 'triangle', 0.05, 1480);
  } else return false;
  h.ice = false; iceNotify(h, false);
  return true;
}
function reviveEnt(t, near) { // 탈락한 캐릭터를 가운데 길에 다시 세워요(부활 카드·코인 부활·눈덩이 부활)
  outGone(t);
  const h = near || t; const spot = freeCellNear(t, 11 + (t.id % 2), 7, 'N') || freeCellNear(t, h.gx, h.gy, null); if (!spot) return false;
  t.alive = true; t.fall = null; t.fallAfterJump = false; t.outRound = 0; t.size = 1; t.dance = false; t.frozen = false; place(t, spot[0], spot[1]); t.rx = wx(t.gx); t.rz = wz(t.gy); t.jump = { fx: t.rx, fz: t.rz, t: 0, d: 0.6, h: 2.2 }; t.jc = (t.jc || 0) + 1; if (t.mesh) t.mesh.root.visible = true;
  if (!t.human) { const q = Q[round - 1]; t.bot = { knows: q ? Math.random() < KNOW[q.stars] : true, react: rnd(0.2, 1), follower: false, flipper: false, decided: false, side: null, tx: t.gx, ty: t.gy, stuck: 0, cd: MOVE_CD }; }
  if (t === me) revivedMe();
  return true;
}
// ---------- 함정 구멍과 눈덩이 ----------
// 함정 구멍: 문제마다 O·X 땅 넓이의 10%(반올림)씩 새로 뚫어요. 밟거나 지나가면 바로 떨어져요(점프로 넘으면 괜찮고, 내려앉으면 떨어져요).
// 눈덩이: 탈락한 캐릭터는 경기장 둘레를 돌며 5초마다 눈덩이를 던져요. 맞으면 날아온 쪽으로 1칸 밀리고, 막혀 있으면 2초 동안 얼어요.
// 눈덩이에 밀려 함정에 빠지면 던진 사람이 다음 문제에 무료로 부활해요(코인 부활 3번에 안 들어가요).
const HOLE_PCT = 0.1, SNOW_CD = 5, SNOW_SPEED = 7, SNOW_FREEZE = 2;
const holes = new Set(); let holeKey = '';
const holeAt = (x, y) => holes.has(y * W + x);
function onHole(e, x = e.gx, y = e.gy, s = e.size) { if (!holes.size) return false; for (const [cx, cy] of cellsOf(e, x, y, s)) if (holeAt(cx, cy)) return true; return false; }
const trapMesh = new THREE.InstancedMesh(new THREE.CircleGeometry(0.43, 22), new THREE.MeshBasicMaterial({ color: '#120c18' }), 64), trapRim = new THREE.InstancedMesh(new THREE.RingGeometry(0.42, 0.5, 22), new THREE.MeshBasicMaterial({ color: '#6b4f3a' }), 64);
for (const m of [trapMesh, trapRim]) { m.count = 0; m.frustumCulled = false; m.renderOrder = 1; scene.add(m); }
function holesDraw() {
  const M = new THREE.Matrix4(), R = new THREE.Matrix4().makeRotationX(-Math.PI / 2); let n = 0;
  for (const i of holes) { if (n >= 64) break; const x = i % W, y = (i / W) | 0; M.makeTranslation(wx(x), 0.02, wz(y)).multiply(R); trapMesh.setMatrixAt(n, M); M.makeTranslation(wx(x), 0.025, wz(y)).multiply(R); trapRim.setMatrixAt(n, M); n++; }
  trapMesh.count = trapRim.count = n; trapMesh.instanceMatrix.needsUpdate = trapRim.instanceMatrix.needsUpdate = true; holeKey = [...holes].join('.');
}
function holesClear() { if (!holes.size && !trapMesh.count) return; holes.clear(); holesDraw(); }
function holesOk(k, H) { // 구멍을 뚫어도 가운데 길에서 남은 칸 모두에 걸어서 갈 수 있어야 해요
  const [x0, y0, n] = fieldBox(k), ex = k === 'O' ? x0 + n - 1 : x0, seen = new Set(), q = [];
  for (let y = y0; y < y0 + n; y++) { const i = y * W + ex; if (!H.has(i)) { seen.add(i); q.push(i); } }
  while (q.length) { const i = q.pop(), x = i % W, y = (i / W) | 0; for (const [dx, dy] of DIRN) { const nx = x + dx, ny = y + dy, j = ny * W + nx; if (nx < x0 || ny < y0 || nx >= x0 + n || ny >= y0 + n || H.has(j) || seen.has(j)) continue; seen.add(j); q.push(j); } }
  return seen.size === n * n - H.size;
}
function holesNew() { // 방장·혼자: 문제가 시작될 때
  holes.clear();
  if (!hidden) for (const k of ['O', 'X']) {
    const [x0, y0, n] = fieldBox(k), want = Math.round(n * n * HOLE_PCT), cand = [];
    for (let y = y0; y < y0 + n; y++) for (let x = x0; x < x0 + n; x++) if (occ[y * W + x] < 0 && !chestAt(x, y)) cand.push(y * W + x);
    for (let t = 0; t < 60; t++) { shuffle(cand); const H = new Set(cand.slice(0, want)); if (holesOk(k, H)) { for (const i of H) holes.add(i); break; } }
  }
  holesDraw();
}
function holesFromSnap(ho) { if (typeof ho !== 'string' || ho === holeKey) return; holes.clear(); for (const v of ho.split('.')) { const i = parseInt(v, 10); if (i >= 0 && i < W * H) holes.add(i); } holesDraw(); }
function holeFall(e) {
  const by = e.hitBy >= 0 && clock - (e.hitT || 0) < 3 ? ents[e.hitBy] : null;
  eliminate(e, '앗, 함정 구멍에 빠졌어요!'); if (e.alive) return;
  e.fall = { v: 3, y: 0 }; sayAll(`${esc(e.name)}이(가) 함정 구멍에 빠졌어요!`, 1.4); beep(320, 0.5, 'sine', 0.06, 70);
  if (by && by !== e && !by.alive && !by.left) { by.freeRev = true; say(by, `눈덩이로 ${esc(e.name)}을(를) 떨어뜨렸어요!<br>다음 문제에 무료로 부활해요`, 2.6); }
}
const playPh = () => phase === 'read' || phase === 'answer' || phase === 'cards' || phase === 'judge';
// 탈락한 캐릭터는 경기장 밖(격자 바깥 OUT_M 칸 안)을 자유롭게 걸어요. 경기장 안으로는 못 들어가요. 서로 겹치지 않아요.
const OUT_M = 4, SNOW_MAX = 13, outOcc = new Map(); const okey = (x, y) => x + ',' + y;
const inGrid = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
const outOk = (x, y) => !inGrid(x, y) && x >= -OUT_M && y >= -OUT_M && x < W + OUT_M && y < H + OUT_M;
function ringOn(e) { return !!(e && !e.alive && !e.left && e.ox != null && !podium && hidden !== 4 && (playPh() || phase === 'pick')); }
function outPlace(e) { // 다 떨어진 뒤 밖으로: 떨어진 자리에서 가장 가까운 빈 밖 칸
  let best = null, bd = 1e9; for (let y = -OUT_M; y < H + OUT_M; y++) for (let x = -OUT_M; x < W + OUT_M; x++) { if (!outOk(x, y) || outOcc.has(okey(x, y)) || tankAt(x, y)) continue; const d = Math.abs(x - e.gx) + Math.abs(y - e.gy) + (Math.random() * 0.5); if (d < bd) { bd = d; best = [x, y]; } }
  if (!best) return false; e.ox = best[0]; e.oy = best[1]; outOcc.set(okey(e.ox, e.oy), e.id); e.rx = wx(e.ox); e.rz = wz(e.oy);
  if (e.ox < 0) { e.fx = 1; e.fy = 0; } else if (e.ox >= W) { e.fx = -1; e.fy = 0; } else if (e.oy < 0) { e.fx = 0; e.fy = 1; } else { e.fx = 0; e.fy = -1; } return true;
}
function outGone(e) { if (e.ox != null && outOcc.get(okey(e.ox, e.oy)) === e.id) outOcc.delete(okey(e.ox, e.oy)); e.ox = e.oy = null; tankOff(e); }
function outClear() { outOcc.clear(); for (const e of ents) { e.ox = e.oy = null; e.tank = null; } tankReset(); }
function outMove(e, dx, dy, turn) { // 밖에서 한 칸
  if (e.snowIce > 0) return false; if (e.tank != null && tanks[e.tank]) return tankDrive(e, tanks[e.tank], dx, dy, turn);
  e.fx = dx; e.fy = dy; if (turn) return false; const x = e.ox + dx, y = e.oy + dy;
  let tx = x, ty = y; if (!outOk(x, y)) return false; const t0 = tankAt(x, y);
  if (t0 && t0.rider < 0 && e.human && tanksOn() && !((e.mountBan || 0) > clock)) return tankMount(e, t0); // 빈 탱크로 걸어가면 올라타요(사람만)
  if (t0 || outOcc.has(okey(x, y))) { let k = 2; for (; k <= 4; k++) { tx = e.ox + dx * k; ty = e.oy + dy * k; if (!outOk(tx, ty)) return false; if (!outOcc.has(okey(tx, ty)) && !tankAt(tx, ty)) break; } if (k > 4) return false; } // 앞에 다른 캐릭터나 탱크가 서 있으면 넘어서 처음 빈칸으로(3칸까지, 막혀서 못 가는 일이 없게)
  outOcc.delete(okey(e.ox, e.oy)); e.ox = tx; e.oy = ty; outOcc.set(okey(tx, ty), e.id); return true;
}
function outSnap() { return ents.filter(e => e.ox != null).map(e => e.id + '.' + e.ox + '.' + e.oy).join(','); }
function outFromSnap(v) { if (typeof v !== 'string') return; const seen = new Set(); for (const p of v ? v.split(',') : []) { const [i, x, y] = p.split('.').map(n => parseInt(n, 10)); const e = ents[i]; if (!e || !Number.isFinite(x) || !Number.isFinite(y)) continue; seen.add(e); if (e.ox == null) { e.rx = wx(x); e.rz = wz(y); } e.ox = x; e.oy = y; } for (const e of ents) if (!seen.has(e)) e.ox = e.oy = null; }
// ---------- 탱크 대포 (jeong 12-25): 탈락한 캐릭터가 탱크에 올라타 박치기로 레버를 밀면 대포에서 큰 눈덩이가 나가요 ----------
// jeong 12-25: 1인용으로 작게, 한 칸짜리. 처음엔 왼쪽 10대·오른쪽 10대였다가 O 쪽 북·서·남, X 쪽 북·동·남 6대로 바뀜. 대포는 늘 경기장 쪽. 올라탄 채 조이스틱을 옆으로 밀면 그 변을 따라 한 칸씩, 뒤로 밀면 내려요.
// 크기: 소품 스레드 모델(폭 3.12, 앞뒤 3.73)을 0.32배로(폭 한 칸). 탄 캐릭터는 0.45배로, 판 위 레버 바로 뒤에 서서 머리가 레버 공에 닿아요.
const TANK_CD = 2, TANK_PUSH = 0.3, TANK_S = 0.32, TANK_RIDE = 0.45, tanks = [], tankMeshes = [];
function tankSeat(t) { const m = tankMeshes[t.i], I = m && m.userData.info, S = m ? m.userData.s : TANK_S, lb = I && I.leverBase ? I.leverBase : [0.946, 1.277, 0.717], lx = lb[0] * S, lz = lb[2] * S - TANK_RIDE * 0.62, y = (I && I.deckY ? I.deckY : 1.223) * S, fx = t.fx, fz = t.fy; return [t.rx + lz * fx + lx * fz, t.rz + lz * fz - lx * fx, y]; } // 판 위, 레버 바로 뒤(박치기하면 머리가 레버에 닿아요)
function tankSpots() { const ox = Math.round(5 * W / BASE_W), xx = W - 1 - ox, my = Math.floor(H / 2); return [[ox, -2, 0, 1], [-2, my, 1, 0], [ox, H + 1, 0, -1], [xx, -2, 0, 1], [W + 1, my - 1, -1, 0], [xx, H + 1, 0, -1]]; } // jeong 12-25: 왼쪽(O) 절반의 북·서·남, 오른쪽(X) 절반의 북·동·남에 한 대씩, 6대. 각 변 가운데쯤, 대포는 경기장 쪽
function tankReset() { tanks.length = 0; tankSpots().forEach((p, i) => tanks.push({ i, x: p[0], y: p[1], fx: p[2], fy: p[3], rider: -1, cd: 0, lev: 0, rec: 0, rx: wx(p[0]), rz: wz(p[1]) })); }
function tankAt(x, y) { for (const t of tanks) if (t.x === x && t.y === y) return t; return null; }
function tanksOn() { return W === BASE_W && H === BASE_H && hidden !== 4 && !podium && phase !== 'lobby' && phase !== 'loading' && phase !== 'result'; }
function tankOff(e) { if (e.tank != null) { const t = tanks[e.tank]; if (t && t.rider === e.id) t.rider = -1; } e.tank = null; }
function tankMount(e, t) { outOcc.delete(okey(e.ox, e.oy)); e.ox = t.x; e.oy = t.y; outOcc.set(okey(t.x, t.y), e.id); t.rider = e.id; e.tank = t.i; e.fx = t.fx; e.fy = t.fy; e.throwT = 0.4; if (e === me) say(e, '탱크에 탔어요! 💥 박치기로 발사, 옆으로 밀면 이동, 뒤로 밀면 내려요', 2.2); return true; }
function tankGetOff(e, t, dirs) { for (const [ax, ay] of dirs) { const gx = t.x + ax, gy = t.y + ay; if (outOk(gx, gy) && !outOcc.has(okey(gx, gy)) && !tankAt(gx, gy)) { outOcc.delete(okey(t.x, t.y)); t.rider = -1; e.tank = null; e.ox = gx; e.oy = gy; outOcc.set(okey(gx, gy), e.id); e.mountBan = clock + 0.6; return true; } } return false; }
function tankDrive(e, t, dx, dy, turn) { // 올라탄 채 조이스틱
  e.fx = t.fx; e.fy = t.fy; if (turn || (dx === t.fx && dy === t.fy)) return false; // 경기장 쪽은 그대로(대포는 늘 경기장을 봐요)
  const side = dx !== -t.fx || dy !== -t.fy, nx = t.x + dx, ny = t.y + dy, inSide = t.fy ? nx >= 0 && nx < W : ny >= 0 && ny < H;
  if (side && inSide) { if (!outOk(nx, ny) || outOcc.has(okey(nx, ny)) || tankAt(nx, ny)) return false; outOcc.delete(okey(t.x, t.y)); t.x = nx; t.y = ny; e.ox = nx; e.oy = ny; outOcc.set(okey(nx, ny), e.id); return true; }
  if (!tankGetOff(e, t, [[dx, dy], [t.fy, t.fx], [-t.fy, -t.fx], [t.fx, t.fy]])) return false; e.fx = dx; e.fy = dy; e.throwT = 0.4; return true; // 뒤로(또는 변 끝에서 옆으로) 밀면 내려요. 막혔으면 옆, 그다음 앞 칸으로
}
const RJ_T = 0.45; // 탈락한 캐릭터의 점프(밖에서): 앞 칸으로 폴짝. 앞이 사람이 탄 탱크면 부딪혀 둘 다 떨어져요(jeong 12-25)
function ringJump(e) { // 방장·혼자
  if (!ringOn(e) || e.tank != null || (e.rjCd || 0) > clock || e.snowIce > 0) return false; e.rjCd = clock + JUMP_CD; e.rjT = RJ_T;
  const fx = e.ox + e.fx, fy = e.oy + e.fy, t = tankAt(fx, fy), r = t && t.rider >= 0 ? ents[t.rider] : null; let hit = -1;
  if (t && r && r !== e && r.tank === t.i) { // 부딪힘: 탄 사람은 탱크 옆 바닥으로 떨어지고, 점프한 사람도 튕겨 제자리에 떨어져요. 둘 다 1초 못 움직여요
    tankGetOff(r, t, [[e.fx, e.fy], [e.fy, e.fx], [-e.fy, -e.fx], [-t.fx, -t.fy], [t.fx, t.fy]]); r.rjT = RJ_T; r.snowIce = Math.max(r.snowIce || 0, 1); e.snowIce = Math.max(e.snowIce || 0, 1); r.knock = 0.3; e.knock = 0.3; hit = r.id;
    say(r, `${e.name}이(가) 점프로 부딪혀 탱크에서 떨어졌어요!`, 1.6); say(e, '탱크에 부딪혀 둘 다 떨어졌어요!', 1.4); beep(300, 0.15, 'square', 0.05, 120);
  } else if (outOk(fx, fy) && !outOcc.has(okey(fx, fy)) && !t) { outOcc.delete(okey(e.ox, e.oy)); e.ox = fx; e.oy = fy; outOcc.set(okey(fx, fy), e.id); }
  if (mode === 'host' && net) net.all({ t: 'rjump', id: e.id, hit }); return true;
}
function ringJumpGo() { if (!me || !ringOn(me) || me.tank != null) return; if (mode === 'client') { if ((me.rjCd || 0) > clock) return; me.rjCd = clock + JUMP_CD; me.rjT = RJ_T; if (net) net.send({ t: 'rjump' }); return; } ringJump(me); }
function tankFire(e) { // 방장·혼자: 눈덩이는 탱크 앞 칸 줄에서 날아가요
  const t = tanks[e.tank]; if (!t || t.rider !== e.id || !ringOn(e) || !snowOk() || t.cd > clock || e.snowIce > 0) return false;
  t.cd = clock + TANK_CD; e.snowCd = t.cd; const m = { a: [t.x, t.y], v: [t.fx, t.fy], by: e.id, i: ++snowSeq, tk: t.i }; snowSpawn(m, true);
  if (mode === 'host' && net) net.all(Object.assign({ t: 'snow' }, m)); return true;
}
function tankMuzzle(t) { const m = tankMeshes[t.i], I = m && m.userData.info; if (I && I.muzzleWorld) { const S = m.userData.s, lx = I.muzzleWorld[0] * S, lz = I.muzzleWorld[2] * S; return [t.rx + lz * t.fx + lx * t.fy, I.muzzleWorld[1] * S, t.rz + lz * t.fy - lx * t.fx]; } return [t.rx + t.fx * 0.7, 0.5, t.rz + t.fy * 0.7]; } // 포구 자리(모델 기준 → 장면)
function tankSnap() { return tanks.map(t => [t.x, t.y, t.rider]); }
function tankFromSnap(v) { if (!Array.isArray(v)) return; if (tanks.length !== v.length) tankReset(); for (const e of ents) e.tank = null;
  v.forEach((a, i) => { const t = tanks[i]; if (!t || !Array.isArray(a)) return; t.x = a[0] | 0; t.y = a[1] | 0; t.rider = a[2] == null ? -1 : a[2] | 0; const e = ents[t.rider]; if (e) e.tank = i; }); }
function tankModel() { // 소품 스레드가 만든 3D 모델(props/snow-tank.glb). 아직 안 읽혔으면 null
  const P = window.OXProps && OXProps.make('snow-tank'); if (!P || !P.nodes.lever || !P.nodes.cannon) return null; const g = new THREE.Group(); P.g.scale.setScalar(TANK_S); g.add(P.g);
  g.userData = { lev: P.nodes.lever, can: P.nodes.cannon, can0: P.nodes.cannon.position.clone(), info: P.info, s: TANK_S, push: P.info.push || 0.45 }; return g;
}
function tankMesh() { // 그림(jeong 12-25)을 보고 만든 임시 모양: 초록 몸통, 크림 갑판, 갈색 바퀴띠, 주황·하늘 바퀴, 하늘 대포와 주황 나팔 입구, 줄무늬 레버와 주황 공. 3D 모델이 오면 바꿔요
  const L = c => new THREE.MeshLambertMaterial({ color: c }), g = new THREE.Group(), add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
  add(new THREE.BoxGeometry(0.7, 0.3, 0.86), L('#7cc96b'), 0, 0.27, 0); add(new THREE.BoxGeometry(0.62, 0.05, 0.78), L('#f6e7c4'), 0, 0.44, 0);
  add(new THREE.BoxGeometry(0.62, 0.12, 0.08), L('#f6e7c4'), 0, 0.2, 0.43);
  for (const sx of [-1, 1]) { add(new THREE.BoxGeometry(0.16, 0.28, 0.94), L('#6b5a4e'), sx * 0.42, 0.16, 0);
    for (const wz2 of [-0.28, 0, 0.28]) { const w = add(new THREE.CylinderGeometry(0.085, 0.085, 0.03, 16), L('#f28c28'), sx * 0.51, 0.16, wz2); w.rotation.z = Math.PI / 2; const w2 = add(new THREE.CylinderGeometry(0.045, 0.045, 0.035, 12), L('#7cc8ee'), sx * 0.515, 0.16, wz2); w2.rotation.z = Math.PI / 2; }
    add(new THREE.SphereGeometry(0.08, 12, 8), L('#7cc8ee'), sx * 0.33, 0.44, 0.38); }
  const can = new THREE.Group(); can.position.set(0, 0.5, 0.3); g.add(can); can.rotation.x = -0.25;
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.36, 16), L('#7cc8ee')); b.rotation.x = Math.PI / 2; b.position.z = 0.18; can.add(b);
  const bell = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.05, 10, 20), L('#f28c28')); bell.position.z = 0.37; can.add(bell);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.1, 16), L('#24408f')); hole.position.z = 0.365; can.add(hole);
  add(new THREE.SphereGeometry(0.11, 12, 8), L('#7cc8ee'), 0, 0.47, 0.28);
  const lev = new THREE.Group(); lev.position.set(0.24, 0.46, 0.12); g.add(lev);
  for (let k = 0; k < 6; k++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.09, 10), L(k % 2 ? '#f28c28' : '#f6e7c4')); p.position.y = 0.045 + k * 0.09; lev.add(p); }
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 10), L('#f28c28')); knob.position.y = 0.6; lev.add(knob);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 12), L('#7cc8ee')); lev.add(base);
  const PH = 0.9; g.scale.setScalar(PH); g.userData = { can, lev, ph: true, can0: can.position.clone(), push: 0.75, s: PH, info: { deckY: 0.46, leverBase: [0.24, 0.46, 0.12], muzzleWorld: [0, 0.6, 0.68] } }; return g; // 임시 모양도 모델과 비슷한 크기로
}
function tankDraw(dt) {
  const on = tanksOn(); for (let i = 0; i < Math.max(tanks.length, tankMeshes.length); i++) { const t = tanks[i]; let m = tankMeshes[i];
    if (!t || !on) { if (m) m.visible = false; continue; } if (!m || (m.userData.ph && window.OXProps && OXProps.ready.includes('snow-tank'))) { const n = tankModel() || (m && m.userData.ph ? m : tankMesh()); if (m && n !== m) scene.remove(m); if (n !== m) { m = tankMeshes[i] = n; scene.add(m); } if (t.rx == null) { t.rx = wx(t.x); t.rz = wz(t.y); } }
    m.visible = true; const k = Math.min(1, dt * 10); t.rx += (wx(t.x) - t.rx) * k; t.rz += (wz(t.y) - t.rz) * k; m.position.set(t.rx, 0, t.rz); m.rotation.y = Math.atan2(t.fx, t.fy);
    if (t.lev > 0) t.lev = Math.max(0, t.lev - dt); const el = TANK_PUSH + 0.3 - t.lev, lk = t.lev <= 0 ? 0 : el < 0.2 ? 0 : el < TANK_PUSH ? (el - 0.2) / (TANK_PUSH - 0.2) : Math.max(0, 1 - (el - TANK_PUSH) / 0.3); m.userData.lev.rotation.x = lk * m.userData.push; // 머리가 닿는 순간(0.2초) 레버가 앞으로 눌리고, 0.3초에 대포가 쏘고, 천천히 돌아와요
    if (t.rec > 0) t.rec = Math.max(0, t.rec - dt); const rc = Math.sin(t.rec / 0.25 * Math.PI), U = m.userData; if (U.info) U.can.position.set(U.can0.x, U.can0.y - (U.info.aim ? U.info.aim[1] : 0) * rc * 0.12, U.can0.z - (U.info.aim ? U.info.aim[2] : 1) * rc * 0.12); else U.can.position.z = U.can0.z - rc * 0.08; } // 쏠 때 대포가 뒤로 살짝 밀려요
}
const snows = [], snowGeo = new THREE.SphereGeometry(0.27, 12, 9), snowMat = new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#3a4a5a' }); let snowSeq = 0;
const snowOk = () => (phase === 'read' || phase === 'answer') && !hidden && !podium;
function snowThrow(e) { // 방장·혼자: 보는 방향으로 곧게, 최대 13칸
  if (e.tank != null) return tankFire(e); // 탱크 위에서는 박치기로 레버를 밀어 대포를 쏴요
  if (!ringOn(e) || !snowOk() || (e.snowCd || 0) > clock || e.snowIce > 0) return false;
  e.snowCd = clock + SNOW_CD + (e.human ? 0 : rnd(1, 4) + (ents.length > 40 ? 6 : 0)); e.throwT = 0.4;
  const m = { a: [e.ox, e.oy], v: [e.fx, e.fy], by: e.id, i: ++snowSeq }; snowSpawn(m, true);
  if (mode === 'host' && net) net.all(Object.assign({ t: 'snow' }, m));
  return true;
}
function snowSpawn(m, host) {
  if (!m || !Array.isArray(m.a) || !Array.isArray(m.v)) return; const by = ents[m.by | 0], dx = Math.sign(m.v[0] | 0), dy = dx ? 0 : Math.sign(m.v[1] | 0); if (!dx && !dy) return;
  const tk = m.tk != null && tanks[m.tk | 0] ? tanks[m.tk | 0] : null, mesh = new THREE.Mesh(snowGeo, snowMat); mesh.scale.setScalar(tk ? 1.35 : 0.8); scene.add(mesh);
  const sn = { x0: m.a[0] | 0, y0: m.a[1] | 0, dx, dy, k: 0, t: 0, by: m.by | 0, i: m.i | 0, mesh, host: !!host, off: null, tk: tk ? tk.i : null, hold: tk ? TANK_PUSH : SNOW_HOLD }; snows.push(sn); snowPlace(sn);
  if (tk) { tk.lev = TANK_PUSH + 0.3; if (by) { by.fx = dx; by.fy = dy; by.headP = TANK_PUSH + 0.25; } } // 탱크: 박치기로 레버를 밀면 대포가 쏴요
  else if (by) { by.fx = dx; by.fy = dy; by.throwP = SNOW_HOLD + 0.27; } if (by === me) beep(880, 0.08, 'triangle', 0.04, 1200); // 캐릭터가 그 방향으로 돌아서서 몸을 젖혔다가 던져요
}
function snowWho(x, y, by) { // 그 칸에 있는 캐릭터(경기장 안은 살아 있는, 밖은 탈락한)
  if (inGrid(x, y)) { const id = occ[y * W + x], t = id >= 0 ? ents[id] : null; if (t && t.alive && !t.jump && !t.fly && !t.under && t.id !== by) return t; if (chestAt(x, y)) return 'wall'; return null; }
  const id = outOcc.get(okey(x, y)); const t = id != null ? ents[id] : null; if (t && t.id !== by && !t.jump) return t; const tk = tanksOn() ? tankAt(x, y) : null; if (!tk || tk.rider === by) return null; const r = ents[tk.rider]; return r && r.tank === tk.i && !r.jump ? r : 'wall'; // 탱크에 맞으면 탄 사람이 맞고, 빈 탱크는 막아요
}
const SNOW_HOLD = 0.18; // 손에 들고 몸을 젖히는 시간(초). 그동안은 날아가지 않아요
function snowPlace(s) { // 눈덩이 그리는 자리: 들고 있을 땐 던지는 캐릭터 바로 앞, 날아가면 그 자리에서 곧게(칸 줄과 차이는 2칸 안에 사라져요)
  const by = ents[s.by], gx = wx(s.x0) + s.dx * s.k, gz = wz(s.y0) + s.dy * s.k;
  if (s.tk != null && tanks[s.tk]) { const t = tanks[s.tk]; if (s.t < s.hold) { const mz = tankMuzzle(t); s.mesh.visible = s.t > s.hold * 0.6; s.mesh.position.set(mz[0], mz[1], mz[2]); return; } if (!s.off) { s.mesh.visible = true; t.rec = 0.25; const mz = tankMuzzle(t); snowPuff(mz[0], mz[2]); } } // 대포 입구에서 나가요
  if (s.t < s.hold) { const bx = by && by.ox != null ? by.rx : wx(s.x0), bz = by && by.ox != null ? by.rz : wz(s.y0); s.mesh.position.set(bx + s.dx * 0.3, 0.55 + s.t * 1.2, bz + s.dy * 0.3); return; }
  if (!s.off) { const p = s.mesh.position; s.off = [p.x - wx(s.x0), p.z - wz(s.y0), p.y]; if (Math.hypot(s.off[0], s.off[1]) > 2) s.off = [0, 0, p.y]; }
  const f = Math.max(0, 1 - s.k / 2); s.mesh.position.set(gx + s.off[0] * f, s.off[2] + (0.95 - s.off[2]) * Math.min(1, s.k / 1.5) - Math.max(0, s.k - SNOW_MAX + 3) * 0.2, gz + s.off[1] * f);
}
function snowTick(dt) {
  for (let i = snows.length - 1; i >= 0; i--) { const s = snows[i]; s.t += dt; const k1 = Math.min(SNOW_MAX + 0.4, Math.max(0, s.t - s.hold) * SNOW_SPEED * (s.tk != null ? 1.3 : 1));
    if (s.host) for (let c = Math.floor(s.k) + 1; c <= Math.min(SNOW_MAX, Math.floor(k1)); c++) { const t = snowWho(s.x0 + s.dx * c, s.y0 + s.dy * c, s.by); if (t) { s.dead = true; s.k = c; if (t !== 'wall') snowHit(s, t); if (mode === 'host' && net) net.all({ t: 'snowx', i: s.i, k: c }); break; } }
    if (!s.dead) s.k = k1;
    snowPlace(s); if (s.t >= s.hold) s.mesh.rotation.x += dt * 8;
    if (s.dead || s.k >= SNOW_MAX + 0.4) { scene.remove(s.mesh); snows.splice(i, 1); snowPuff(wx(s.x0) + s.dx * s.k, wz(s.y0) + s.dy * s.k); } }
  for (let i = puffs.length - 1; i >= 0; i--) { const p = puffs[i]; p.t += dt; const u = p.t / 0.45; if (u >= 1) { scene.remove(p.m); p.m.material.dispose(); puffs.splice(i, 1); continue; } p.m.scale.setScalar(0.4 + u * 1.4); p.m.material.opacity = 0.9 * (1 - u); }
}
const puffs = [], puffGeo = new THREE.RingGeometry(0.15, 0.42, 20).rotateX(-Math.PI / 2);
function snowPuff(x, z) { const m = new THREE.Mesh(puffGeo, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false })); m.position.set(x, 0.35, z); scene.add(m); puffs.push({ m, t: 0 }); }
function snowStop(m) { const s = snows.find(x => x.i === (m.i | 0)); if (s) { s.k = Math.min(SNOW_MAX, +m.k || s.k); s.dead = true; } }
function snowHit(s, t) { // 방장·혼자: 처음 닿은 캐릭터가 맞아요. 날아온 쪽으로 1칸 밀리고, 막혀 있으면 2초 얼어요(탈락한 캐릭터도 같아요, 다만 탈락·부활은 없어요)
  const sx = s.dx, sy = s.dy;
  if (!t.alive) { if (!outMove(t, sx, sy)) { t.snowIce = Math.max(t.snowIce || 0, SNOW_FREEZE); t.knock = 0.3; say(t, `눈덩이에 맞아 ${SNOW_FREEZE}초 동안 얼었어요!`, 1.2); } else { t.knock = 0.3; t.fx = -sx; t.fy = -sy; say(t, '눈덩이에 맞아 한 칸 밀렸어요!', 1.2); } beep(420, 0.12, 'square', 0.04, 200); return; }
  if (t.shield) { say(t, '1회 무적이 눈덩이를 막았어요!', 1.2); return; }
  if (t.ride < 0 && !t.rideC && !t.frozen && canPlace(t, t.gx + sx, t.gy + sy)) {
    const ox = t.rx, oz = t.rz; place(t, t.gx + sx, t.gy + sy); t.jump = { fx: ox, fz: oz, t: 0, d: 0.25, h: 0.3 }; t.hitBy = s.by; t.hitT = clock; t.knock = 0.3;
    say(t, '눈덩이에 맞아 한 칸 밀렸어요!', 1.2);
  } else { t.snowIce = Math.max(t.snowIce || 0, SNOW_FREEZE); t.frozen = true; t.knock = 0.3; t.hitBy = s.by; t.hitT = clock; say(t, `눈덩이에 맞아 ${SNOW_FREEZE}초 동안 얼었어요!`, 1.4); }
  beep(420, 0.12, 'square', 0.04, 200);
}
function trapTick(dt) { // 방장·혼자: 매 프레임
  snowTick(dt); tankDraw(dt);
  if (mode === 'client') return;
  for (const t of tanks) if (t.rider >= 0) { const r = ents[t.rider]; if (!r || r.tank !== t.i || r.alive || r.left || r.ox !== t.x || r.oy !== t.y) { if (r && r.tank === t.i) r.tank = null; t.rider = -1; } } // 부활하거나 나간 사람은 탱크에서 내려요
  if (phase !== 'answer') for (const e of ents) if (e.snowIce > 0) { e.snowIce -= dt; if (e.snowIce <= 0) { e.snowIce = 0; if (!e.cardIce) e.frozen = false; } }
  if (holes.size && playPh()) for (const e of ents) if (e.alive && !e.jump && !e.fly && !e.under && !e.ghost && e.ride < 0 && !e.rideC && !e.onChest && onHole(e)) holeFall(e);
  if ((playPh() || phase === 'pick') && hidden !== 4) { const cap = ents.length > 40 ? 8 : 12; let nAI = ents.filter(x => !x.human && x.ox != null).length;
    for (const e of ents) if (!e.alive && !e.left && e.ox == null && e.fall && e.fall.y <= -8 && (e.human || nAI < cap)) { if (outPlace(e) && !e.human) nAI++; } }
  if (me && !me.alive && me.ox != null && me.moveCd <= 0 && !podium) { const d = heldDir(); if (d) { outMove(me, d[0], d[1], turnOnly()); me.moveCd = MOVE_CD; } }
  for (const e of ents) if (e.remote && !e.alive && e.ox != null && e.inp && e.inp.d && e.moveCd <= 0) { outMove(e, e.inp.d[0], e.inp.d[1], e.inp.turn); e.moveCd = MOVE_CD; }
  if (snowOk()) for (const e of ents) if (!e.human && ringOn(e)) aiSnow(e, dt);
}
function aiSnow(e, dt) { // 탈락한 AI: 밖을 걷다가 앞 13칸 안에 캐릭터가 있으면 던져요
  if (e.snowCd == null || e.snowCd < clock - 30) e.snowCd = clock + rnd(1, 4); if ((e.aiT = (e.aiT || 0) - dt) > 0) return; e.aiT = 0.3 + Math.random() * 0.3;
  if (e.snowCd <= clock) { for (const [dx, dy] of shuffle([[1, 0], [-1, 0], [0, 1], [0, -1]])) { for (let c = 1; c <= SNOW_MAX; c++) { const t = snowWho(e.ox + dx * c, e.oy + dy * c, e.id); if (t === 'wall') break; if (t && t.alive) { e.fx = dx; e.fy = dy; snowThrow(e); return; } if (t) break; } } }
  const ds = shuffle([[1, 0], [-1, 0], [0, 1], [0, -1]]); for (const [dx, dy] of ds) if (outMove(e, dx, dy)) break;
}
function snowsClear() { for (const x of snows) scene.remove(x.mesh); snows.length = 0; for (const p of puffs) scene.remove(p.m); puffs.length = 0; }
function snowGo() { // 내 눈덩이 버튼
  if (!me || !ringOn(me) || !snowOk()) return;
  if ((me.snowCd || 0) > clock) return;
  if (mode === 'client') { me.snowCd = clock + (me.tank != null ? TANK_CD : SNOW_CD); if (net) net.send({ t: 'snow' }); return; }
  snowThrow(me);
}
function snowUi() {
  const b = $('snowB'); if (!b) return; const on = !!(me && ringOn(me) && snowOk());
  b.classList.toggle('hide', !on); if (!on) return; const left = Math.max(0, (me.snowCd || 0) - clock);
  const tk = me.tank != null, txt = left > 0 ? `${tk ? '💥' : '❄️'}<br>${Math.ceil(left)}` : tk ? '💥<br>박치기' : '❄️<br>눈덩이'; if (b.innerHTML !== txt) b.innerHTML = txt; b.classList.toggle('cd', left > 0);
}
function freeRevives() { // 문제 사이: 눈덩이로 떨어뜨린 사람은 무료로 부활(코인 부활 횟수와 따로)
  for (const e of ents) if (e.freeRev) { e.freeRev = false; if (!e.alive && !e.left && reviveEnt(e)) { say(e, '눈덩이로 떨어뜨린 덕분에 무료로 부활했어요!', 2.2); sayAll(`${esc(e.name)}이(가) 눈덩이 덕분에 부활했어요!`, 1.8); } }
}
// ---------- 코인 부활: 탈락하면 다음 문제 전에 코인을 내고 살아나요(한 판 3번까지 100·300·500) ----------
const REV_COST = [100, 300, 500], REV_WAIT = 7;
let revUntil = 0, revBusy = false, revUiK = '', revUiT = 0; const revTk = new Set();
const revCanAsk = e => e && e.human && !e.alive && !e.left && !e.revNo && (e.revN | 0) < REV_COST.length && e.revR !== round;
function revPending() { // 방장·혼자: 아직 부활을 고르는 사람이 있으면 다음 문제를 잠깐 기다려요(기다림방에 간 사람은 빼고)
  return ents.some(e => revCanAsk(e) && !(e.remote && (roster.find(p => p.pid === e.remote) || {}).wait) && !(e === me && waitRoom));
}
function revOpen() { revUntil = ents.some(revCanAsk) ? clock + REV_WAIT : 0; }
function revCoins() { return P.coins | 0; }
function revUi(force) { // 내 화면: 부활 창
  const B = $('revBox'); if (!B) return;
  const show = !!(me && phase === 'pick' && revCanAsk(me) && !waitRoom && round < ROUNDS);
  if (!show) { if (!B.classList.contains('hide')) B.classList.add('hide'); revUiK = ''; if (mode === 'client') revUntil = 0; return; }
  const n = (me.revN | 0) + 1, cost = REV_COST[n - 1], have = revCoins(), short = Math.max(0, cost - have), left = Math.max(0, Math.ceil((mode === 'client' ? revUntil || clock + REV_WAIT : revUntil) - clock));
  if (mode === 'client' && !revUntil) revUntil = clock + REV_WAIT;
  const k = [n, cost, have, left, revBusy].join(); if (k === revUiK && !force) return; revUiK = k;
  B.classList.remove('hide');
  $('revT').textContent = `부활할까요? (${n}/${REV_COST.length}번째)`;
  $('revS').textContent = short ? `코인이 ${short.toLocaleString()}개 모자라요 · 가진 코인 🪙 ${have.toLocaleString()}` : `다음 문제가 시작되기 전에 골라요 · ${left}초 · 가진 코인 🪙 ${have.toLocaleString()}`;
  const g = $('revGo'); g.textContent = revBusy ? '부활하는 중…' : `💫 부활하기 🪙 ${cost.toLocaleString()}`; g.disabled = !!short || revBusy;
}
async function revGo() {
  if (revBusy || !revCanAsk(me) || phase !== 'pick') return;
  const n = (me.revN | 0) + 1, cost = REV_COST[n - 1]; let tk = '';
  revBusy = true; revUi(true);
  try {
    if (ACCT_ON && ACCT_TOK) { // 가입한 사람: 서버가 코인을 빼고 표(tk)를 줘요
      const r = await acctCall('revive', 'POST', { gid: acctGid, n });
      if (r.error) { banner(r.error === 'coins' ? '코인이 모자라서 부활하지 못했어요' : (r.msg || '부활하지 못했어요. 다시 눌러 주세요'), 2); if (r.me) acctApply(r.me); return; }
      if (r.me) acctApply(r.me); tk = r.tk || '';
    } else { // 가입하지 않고 노는 사람: 기기에 있는 코인에서
      if ((P.coins | 0) < cost) { revUi(true); return; }
      P.coins = (P.coins | 0) - cost; save();
    }
    me.revN = n; me.revR = round; coinPop(`🪙 -${cost.toLocaleString()} 코인으로 부활!`);
    if (mode === 'client' && net) net.send({ t: 'revive', n, tk, gid: acctGid });
    else revDo(me, n);
  } finally { revBusy = false; revUi(true); }
}
function revNo() { if (!me) return; me.revR = round; me.revNo = true; revUi(true); if (mode === 'client' && net) net.send({ t: 'revive', no: 1 }); }
function revDo(e, n) { // 방장·혼자: 실제로 살려요
  if (!e || e.alive || e.left) return false;
  e.revN = n; e.revR = round;
  if (!reviveEnt(e)) { if (e.human) say(e, '살아날 빈자리가 없어요', 1.6); return false; }
  say(e, `코인으로 부활했어요! (${n}/${REV_COST.length})`, 2); sayAll(`${esc(e.name)}이(가) 코인으로 부활했어요!`, 1.8); beep(990, 0.3, 'triangle', 0.05, 1480);
  return true;
}
async function revHost(e, m) { // 방장: 손님이 보낸 부활(표가 있으면 서버에서 확인하고 살려요)
  if (m.no) { e.revR = round; e.revNo = true; return; }
  const n = m.n | 0; if (!revCanAsk(e) || n !== (e.revN | 0) + 1 || phase === 'over' || phase === 'result' || phase === 'lobby') return;
  const tk = typeof m.tk === 'string' ? m.tk.slice(0, 200) : '';
  if (tk) {
    if (revTk.has(tk) || m.gid !== acctGid) return; revTk.add(tk);
    if (ACCT_BASE) { const r = await acctCall('revive-ok?tk=' + encodeURIComponent(tk) + '&gid=' + encodeURIComponent(acctGid)); if (!r.ok || (r.n | 0) !== n) { net.to(e.remote, { t: 'revno' }); return; } }
  }
  e.revR = round; revDo(e, n);
}
function revivedMe() { camMode = 'follow'; specE = null; $('quit').classList.add('hide'); $('spd').classList.add('hide'); }
function iceNotify(h, on) { if (h === me) showIceBtn(on); else if (h.remote && net) net.to(h.remote, { t: 'ice', on: on || false }); }
let myCard = false; // 내가 들고 있는 대상 카드 종류
function showIceBtn(on) { myCard = CARDS[on] && CARDS[on].t ? on : false; $('iceBtn').classList.toggle('hide', !myCard); if (myCard) { $('iceBtn').textContent = CARDS[myCard].dead ? `${CARDS[myCard].n} 쓰기: 살릴 캐릭터 고르기` : `${CARDS[myCard].n} 쓰기: 알파카 누르기`; banner(CARDS[myCard].dead ? `<b>${CARDS[myCard].n}</b> 카드를 쓸 수 있어요!<br>버튼을 눌러 살릴 캐릭터를 골라 주세요` : `<b>${CARDS[myCard].n}</b> 카드를 쓸 수 있어요!<br>${CARDS[myCard].v} 알파카를 화면에서 눌러 주세요`, 2.4); } if (!on && !$('mTgt').classList.contains('hide') && iceChoosing) { $('mTgt').classList.add('hide'); clearInterval(pickTimer); iceChoosing = false; } }
let iceChoosing = false;
let lobbyAng = 0, lobbyDrag = null;
canvas.addEventListener('wheel', ev => { if (phase === 'lobby') { ev.preventDefault(); lobbyAng += (ev.deltaY || ev.deltaX) * 0.004; return; } if (!zoomOn()) return; ev.preventDefault(); zoomSet(camZoom * Math.exp(Math.max(-60, Math.min(60, ev.deltaY)) * (ev.ctrlKey ? 0.012 : 0.0018))); }, { passive: false }); // 게임 중: 마우스 휠·터치패드 확대축소로 화면 확대·축소
// ---------- 게임 화면 확대·축소 (jeong 12-25): 폰은 두 손가락, PC는 마우스 휠. 경기장 화면(캔버스)에 두 손가락이 다 닿아야 해요(조이스틱·버튼·목록은 그대로) ----------
let camZoom = 1, zoomD0 = 0, zoomK0 = 1; const ZOOM_MIN = 0.45, ZOOM_MAX = 1.6, zoomPts = new Map(), _zv = new THREE.Vector3();
function zoomOn() { return phase !== 'lobby' && phase !== 'loading' && !podium; }
function zoomSet(k) { camZoom = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, k)); }
function zoomGap() { const [a, b] = [...zoomPts.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); }
canvas.addEventListener('pointerdown', ev => { if (ev.pointerType !== 'touch' || !zoomOn()) return; zoomPts.set(ev.pointerId, [ev.clientX, ev.clientY]); if (zoomPts.size === 2) { zoomD0 = zoomGap(); zoomK0 = camZoom; } });
canvas.addEventListener('pointermove', ev => { if (!zoomPts.has(ev.pointerId)) return; zoomPts.set(ev.pointerId, [ev.clientX, ev.clientY]); if (zoomPts.size === 2 && zoomD0 > 24 && zoomOn()) zoomSet(zoomK0 * zoomD0 / Math.max(24, zoomGap())); }); // 벌리면 가까이, 오므리면 멀리
for (const t of ['pointerup', 'pointercancel', 'pointerleave']) canvas.addEventListener(t, ev => { zoomPts.delete(ev.pointerId); if (zoomPts.size < 2) zoomD0 = 0; });
document.addEventListener('gesturestart', ev => { if (zoomOn()) ev.preventDefault(); }); // 아이폰: 화면 전체가 확대되지 않게
canvas.addEventListener('pointerdown', ev => { if (phase === 'lobby') lobbyDrag = { x: ev.clientX, a: lobbyAng }; });
addEventListener('pointermove', ev => { if (lobbyDrag && phase === 'lobby') lobbyAng = lobbyDrag.a - (ev.clientX - lobbyDrag.x) * 0.012; });
for (const id of ['shopBig', 'bagBig']) $(id).addEventListener('pointerdown', ev => { if (phase === 'lobby') { lobbyDrag = { x: ev.clientX, a: lobbyAng }; ev.preventDefault(); } }); // 상점·가방: 좌우로 밀면 캐릭터를 360도 돌려 봐요
addEventListener('pointerup', () => { lobbyDrag = null; }); addEventListener('pointercancel', () => { lobbyDrag = null; });
function tapUse(id) { // 내가 고른 알파카에게 대상 카드 쓰기
  const t = ents[id]; if (!myCard || !t) return;
  if (mode === 'client') { if (net) net.send({ t: 'useice', target: id }); }
  else useIce(me, t);
}
canvas.addEventListener('pointerdown', ev => { // 탈락했으면 누른 알파카를 따라 봐요
  if (!me || me.alive || phase === 'lobby' || phase === 'result' || ringOn(me)) return; // 밖을 다니는 동안엔 화면을 눌러도 다른 캐릭터로 안 바뀌어요
  const r = canvas.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top, v = new THREE.Vector3();
  let best = null, bd = Math.max(48, r.width * 0.06);
  for (const e of ents) { if (!e.alive || !e.mesh.root.visible || e.under) continue; v.set(e.rx, e.mesh.root.position.y + 0.6 * (e.size > 1 ? 2.7 : 1), e.rz).project(camera); if (v.z > 1) continue; const d = Math.hypot((v.x + 1) / 2 * r.width - x, (1 - v.y) / 2 * r.height - y); if (d < bd) { bd = d; best = e; } }
  if (best) { specE = best; specUI(); }
});
let lobTap = null; // 로비: 다른 사람 캐릭터를 짧게 누르면 정보 창과 친구 요청(12-24 jeong). 끌면 시점 돌리기라 짧게 누를 때만
canvas.addEventListener('pointerdown', ev => { lobTap = phase === 'lobby' ? { x: ev.clientX, y: ev.clientY, t: performance.now() } : null; });
canvas.addEventListener('pointerup', ev => { const s = lobTap; lobTap = null; if (!s || phase !== 'lobby' || !me || view !== 'main') return; if (performance.now() - s.t > 350 || Math.hypot(ev.clientX - s.x, ev.clientY - s.y) > 10) return; lobbyPick(ev.clientX, ev.clientY); });
function lobbyPick(cx, cy) { // 누른 곳에서 가장 가까운 사람(광장에 있는 사람만, AI·나는 빼고)
  const r = canvas.getBoundingClientRect(), x = cx - r.left, y = cy - r.top, v = new THREE.Vector3(); let best = null, bd = Math.max(40, r.width * 0.05);
  for (const e of ents) { if (e === me || !e.pz || !e.mesh.root.visible) continue; v.set(e.rx, e.mesh.root.position.y + 0.6, e.rz).project(camera); if (v.z > 1) continue; const d = Math.hypot((v.x + 1) / 2 * r.width - x, (1 - v.y) / 2 * r.height - y); if (d < bd) { bd = d; best = e; } }
  if (best) openPzSeat(best); return best; }
function openPzSeat(e) { // 방의 칸 창을 같이 써요: 레벨·닉네임·대표캐릭터와 친구 요청(강제퇴장 없음)
  const p = { name: e.name, ak: e.ak || '', lv: e.lv }, sp = cleanSp(e.sp); seatK = '';
  $('seatName').textContent = p.name; $('seatPic').innerHTML = SP_ICON[sp] ? `<img src="${SP_ICON[sp]}" alt="${esc(SPECIES[sp].n)}">` : SPECIES[sp].i;
  $('seatLv').textContent = 'Lv ' + cleanLv(p.lv); $('seatNick').textContent = p.name; $('seatSp').textContent = '대표 캐릭터 · ' + SPECIES[sp].n;
  $('seatInfo').classList.remove('hide'); $('seatInfoB').classList.add('hide'); $('seatKick').classList.add('hide');
  const fb = $('seatFr'); fb.classList.remove('hide'); fb.textContent = frIs(p) ? '친구예요' : frSentTo(p) ? '요청 보냄' : '친구 요청'; fb.disabled = frIs(p) || !!frSentTo(p); fb.onclick = () => friendReq(p);
  $('mSeat').classList.remove('hide'); }
canvas.addEventListener('pointerdown', ev => { // 화면에서 알파카를 눌러 고르기
  if (!myCard || !me || !me.alive || (phase !== 'read' && phase !== 'answer' && phase !== 'cards') || (CARDS[myCard] && CARDS[myCard].dead)) return;
  const r = canvas.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top, v = new THREE.Vector3();
  let best = null, bd = Math.max(44, r.width * 0.05);
  for (const e of ents) {
    if (!e.alive || e === me || !e.mesh.root.visible || e.under) continue;
    v.set(e.rx, e.mesh.root.position.y + 0.6 * (e.size > 1 ? 2.7 : 1), e.rz).project(camera); if (v.z > 1) continue;
    const d = Math.hypot((v.x + 1) / 2 * r.width - x, (1 - v.y) / 2 * r.height - y); if (d < bd) { bd = d; best = e; }
  }
  if (best) { ev.preventDefault(); tapUse(best.id); } else banner(`${CARDS[myCard].v} 알파카를 정확히 눌러 주세요`, 1.2);
});
function chooseIce() {
  iceChoosing = true;
  if (!myCard) return;
  openTargets(myCard, (k, id) => { iceChoosing = false; if (id == null) { banner('고를 알파카가 없어요', 1.2); return; } tapUse(id); }, true);
}
function judgeTick() {
  const q = Q[round - 1];
  if (judgeStage === 0) {
    judgeStage = 1;
    if (roundFx.send) { const t = ents[roundFx.send.t]; if (flyOpposite(t)) sayAll(`${esc(t.name)}이(가) 반대쪽으로 날아가요!`, 1.4); }
    if (roundFx.fling != null) { const f = firstIn(q.a, roundFx.fling); if (f && flyOpposite(f)) sayAll(`정답 칸 1등 ${esc(f.name)}이(가) 날아가요!`, 1.4); }
  }
  if (judgeStage === 1 && pt > (roundFx.send || roundFx.fling != null ? 0.95 : 0.25)) {
    judgeStage = 2;
    const wrong = q.a === 'O' ? 'X' : 'O';
    const winners = ents.filter(e => e.alive && e.region === q.a);
    const losers = ents.filter(e => e.alive && e.region !== q.a);
    roundFirst = winners.reduce((b, e) => (!b || e.enter < b.enter) ? e : b, null);
    for (const e of winners) { e.score += 10 * q.stars; e.dance = true; e.correct = (e.correct || 0) + 1; } // 맞힌 알파카는 다음 문제까지 춤
    const winSet = new Set(winners); for (const e of ents) { if (winSet.has(e)) { e.streak = (e.streak || 0) + 1; const [x, c] = rwOf(e.streak); e.rwXp = (e.rwXp || 0) + x; e.rwC = (e.rwC || 0) + c; e.rwN = (e.rwN || 0) + 1; e.rwLast = [e.streak, x, c, round]; } else e.streak = 0; } // 맞힌 만큼 보상: 틀리거나 떨어져 있으면 연속이 끊겨요(부활한 뒤 맞힌 것도 세요)
    if (roundFirst && roundFirst.team) for (const e of ents) if (e !== roundFirst && e.team === roundFirst.team) e.score += 10; // 팀전: 1등 팀 전원도 1등 점수
    if (roundFirst) { roundFirst.score += 10; roundFirst.firsts++; lblFirst.visible = true; lblFirst.userData.e = roundFirst; }
    setGold(roundFirst);
    let saved = 0, out = 0;
    if (!roundFx.all) {
      for (const e of losers) {
        if (e.heart) { saved++; if (e.human) { say(e, '하트 덕분에 살아남았어요!', 2); e.savedR = round; } continue; }
        if (e.shield) { e.shield = false; setBubble(e, false); saved++; if (e.human) { say(e, '1회 무적 덕분에 살아남았어요!', 2); e.savedR = round; } continue; }
        e.alive = false; e.outRound = round; setOcc(e, -1); e.fall = { v: 0, y: 0 }; out++;
        if (e.leashOn >= 0) { ents[e.leashOn].leashBy = -1; e.leashOn = -1; }
        if (e.leashBy >= 0) { ents[e.leashBy].leashOn = -1; e.leashBy = -1; }
      }
      if (out) { fields[wrong].drop = 1; if (mode === 'host' && net) net.all({ t: 'drop', k: wrong }); }
    }
    showAnswer(q);
    for (const h of humans()) {
      if (h.savedR === round) continue;
      if (!h.alive && h.outRound === round) say(h, `앗, 떨어졌어요!<br>${round}번 문제에서 탈락했어요`, 2.6);
      else if (roundFx.all) say(h, `전체 생존 카드! 이번 판은 아무도 떨어지지 않아요`, 2.2);
      else if (h.alive && h.region === q.a) say(h, `정답! ${losers.length ? `${out}마리가 떨어졌어요` : '모두 맞혔어요'}${roundFirst === h ? '<br>내가 이번 판 1등!' : ''}${h.rwLast && h.rwLast[3] === round ? `<br><small>${h.rwLast[0] >= 2 ? h.rwLast[0] + '연속 정답 · ' : ''}경험치 +${h.rwLast[1]} · 🪙 +${h.rwLast[2]}</small>` : ''}`, 2.2);
      else if (out) say(h, `${out}마리가 떨어졌어요`, 1.8);
    }
    judgeSounds(out);
    for (const e of ents) if (!e.human && Math.random() < 0.05) emote(e, e.alive ? (Math.random() < 0.5 ? 5 : 3) : (Math.random() < 0.5 ? 2 : 4)); // AI도 가끔 감정 표현
  }
  if (judgeStage === 2 && pt > (ents.some(e => e.alive) ? 3.3 : 2)) { judgeStage = 3; endRound(); } // 모두 탈락하면 바로 결과로
}
function endRound() {
  // 이번 판 효과 정리
  for (const e of ents) {
    if (e.size > 1 && e.alive) { const [cx, cy] = centerCell(e); setOcc(e, -1); e.size = 1; e.gx = cx; e.gy = cy; setOcc(e, e.id); updateRegion(e); }
    if (e.shield) { e.shield = false; setBubble(e, false); }
    e.leashBy = -1; e.leashOn = -1;
    if (e.ice) { e.ice = false; iceNotify(e, false); }
    e.frozen = false; e.cardIce = false; e.snowIce = 0; e.fast = false; e.fear = false; e.shell = 0; e.poison = 0; e.stars = 0; e.charm = 0;
    if (e.ride >= 0) dismount(e); if (e.rideC) dismountC(e); if (e.under) emerge(e);
    if (e.ghost) unghost(e);
  }
  lblCard.visible = false; puddles.clear(); chests = []; for (const e of ents) e.heart = false; clearSilver();
  const alive = ents.filter(e => e.alive).length;
  holesClear();
  if (round >= ROUNDS || alive === 0) { finishGame(); return; }
  freeRevives(); revOpen();
  if (roundFirst && roundFirst.alive) {
    setPhase('pick');
    const hand = [drawCard(), drawCard(), drawCard()], h = roundFirst;
    const others = ents.filter(e => e.alive && e !== h);
    if (h.isPlayer) { pickWait = 1e9; openCards(hand, (type, target) => { pending = { holder: me.id, type, target }; pickWait = target != null ? 1.2 : 0.3; }); }
    else if (h.remote && net) { pickWait = 1e9; pickHand = hand; pickDeadline = clock + 22; net.to(h.remote, { t: 'cards', hand }); sayAll(`이번 판 1등 ${esc(h.name)}이(가) 카드를 고르고 있어요`, 2); }
    else { const type = pick(hand); pending = { holder: h.id, type, target: CARDS[type].cat ? Math.floor(Math.random() * CATS.length) : CARDS[type].map ? ARENA_KEYS.indexOf(pick(ARENA_KEYS.filter(x => x !== arena))) : CARDS[type].t && others.length ? pick(others).id : null }; sayAll(`이번 판 1등 ${esc(h.name)}이(가) 카드를 뽑았어요<br>다음 판에 공개돼요`, 1.6); pickWait = 1.8; }
  } else { setPhase('pick'); pickWait = 0.6; }
}
let pickWait = 0, pickTimer = null, xpDone = false, coinDone = false, coinMap = null, rankDone = false, potDone = false;
// 리셋물약(12-28 jeong): 퀴즈 1·2·3등이 한 판마다 1개씩 받아 가방에 쌓여요. 알파카 모험에서 모두 쓰러지면 1개로 부활해요. 같은 기기의 두 화면이 같이 써요(가입 계정 서버 저장은 아직)
const POT_KEY = 'aoxPotion.v1', potN = () => { try { return Math.max(0, +localStorage.getItem(POT_KEY) || 0); } catch (e) { return 0; } }, potAdd = n => { try { localStorage.setItem(POT_KEY, String(potN() + n)); } catch (e) {} };
function fitCard(b) { // 설명이 카드 밖으로 넘치지 않게 글씨를 줄여요
  const sm = b.querySelector('small'); let f = 20, g = 13;
  b.style.fontSize = f + 'px'; if (sm) sm.style.fontSize = g + 'px';
  for (let i = 0; i < 14 && b.scrollHeight > b.clientHeight + 1; i++) { f = Math.max(13, f - 1); g = Math.max(9, g - 0.5); b.style.fontSize = f + 'px'; if (sm) sm.style.fontSize = g + 'px'; }
}
function openCards(hand, done) {
  const box = $('cards');
  box.innerHTML = hand.map((k, i) => `<button data-i="${i}" aria-label="${i + 1}번째 카드">?</button>`).join('');
  $('mCard').classList.remove('hide');
  let left = 8; $('cardLeft').textContent = `${left}초 안에 고르지 않으면 저절로 뽑아요`;
  let chosen = false;
  const choose = i => {
    if (chosen) return; chosen = true; clearInterval(pickTimer);
    const k = hand[i], c = CARDS[k], b = box.children[i];
    b.classList.add('open'); b.innerHTML = `${c.n}<small>${c.d}</small>`; fitCard(b); beep(780, 0.18, 'triangle');
    setTimeout(() => { $('mCard').classList.add('hide'); if (c.cat) openCats(k, done); else if (c.map) openMaps(k, done); else done(k, null); }, 1400);
  };
  [...box.children].forEach((b, i) => b.onclick = () => choose(i));
  clearInterval(pickTimer);
  pickTimer = setInterval(() => { left--; $('cardLeft').textContent = `${left}초 안에 고르지 않으면 저절로 뽑아요`; if (left <= 0) choose(Math.floor(Math.random() * 3)); }, 1000);
}
function openCats(k, done) {
  $('tgtTitle').textContent = '다음 문제 종목을 골라요';
  const box = $('tgt');
  box.innerHTML = CATS.map((c, i) => `<button data-i="${i}">${esc(c)}</button>`).join('');
  $('mTgt').classList.remove('hide');
  let left = 10, fin = false;
  const set = i => { if (fin) return; fin = true; clearInterval(pickTimer); $('mTgt').classList.add('hide'); banner(`다음 문제는 '${esc(CATS[i])}' 종목이에요`, 1.4); done(k, i); };
  [...box.children].forEach(b => b.onclick = () => set(+b.dataset.i));
  $('tgtLeft').textContent = `${left}초 안에 고르지 않으면 무작위로 정해요`;
  clearInterval(pickTimer);
  pickTimer = setInterval(() => { left--; $('tgtLeft').textContent = `${left}초 안에 고르지 않으면 무작위로 정해요`; if (left <= 0) set(Math.floor(Math.random() * CATS.length)); }, 1000);
}
function openMaps(k, done) { // 맵 선택 카드: 지금 경기장을 뺀 6곳 중에서
  $('tgtTitle').textContent = '다음 문제부터 쓸 경기장을 골라요';
  const box = $('tgt'), list = ARENA_KEYS.filter(x => x !== arena);
  box.innerHTML = list.map(x => `<button data-k="${x}">${ARENAS[x].n}</button>`).join('');
  $('mTgt').classList.remove('hide');
  let left = 10, fin = false;
  const set = x => { if (fin) return; fin = true; clearInterval(pickTimer); $('mTgt').classList.add('hide'); banner(`다음 문제부터 '${ARENAS[x].n}' 경기장이에요`, 1.4); done(k, ARENA_KEYS.indexOf(x)); };
  [...box.children].forEach(b => b.onclick = () => set(b.dataset.k));
  $('tgtLeft').textContent = `${left}초 안에 고르지 않으면 무작위로 정해요`;
  clearInterval(pickTimer);
  pickTimer = setInterval(() => { left--; $('tgtLeft').textContent = `${left}초 안에 고르지 않으면 무작위로 정해요`; if (left <= 0) set(pick(list)); }, 1000);
}
function openTargets(k, done, noAuto) {
  const list = CARDS[k] && CARDS[k].dead ? ents.filter(e => !e.alive && !e.left) : ents.filter(e => e.alive && e !== me);
  if (!list.length) { done(k, null); return; }
  $('tgtTitle').textContent = `${CARDS[k].n}: 누구에게 쓸까요?`;
  const box = $('tgt');
  box.innerHTML = list.map(e => `<button data-id="${e.id}">${esc(e.name)}</button>`).join('');
  $('mTgt').classList.remove('hide');
  let left = 10, fin = false;
  const set = id => { if (fin) return; fin = true; clearInterval(pickTimer); $('mTgt').classList.add('hide'); if (!noAuto) banner(`${CARDS[k].n} 카드를 ${esc(ents[id].name)}에게 다음 판에 써요`, 1.4); done(k, id); };
  [...box.children].forEach(b => b.onclick = () => set(+b.dataset.id));
  $('tgtLeft').textContent = `${left}초 안에 고르지 않으면 무작위로 정해요`;
  clearInterval(pickTimer);
  pickTimer = setInterval(() => { left--; $('tgtLeft').textContent = `${left}초 안에 고르지 않으면 무작위로 정해요`; if (left <= 0) set(pick(list).id); }, 1000);
  if (noAuto) { clearInterval(pickTimer); $('tgtLeft').textContent = `${CARDS[k].v} 알파카를 고르세요. 화면에서 알파카를 직접 눌러도 돼요. 이번 문제가 끝나면 카드가 사라져요.`; }
}

// 탈락 후 대기실로 나가면 남은 판을 빠르게 계산
function quickFinish() {
  clearInterval(pickTimer); $('mCard').classList.add('hide'); $('mTgt').classList.add('hide');
  // 진행 중이던 판(아직 판정 전)은 봇 확률로 처리
  const from = (phase === 'pick' || (phase === 'judge' && judgeStage >= 2)) ? round + 1 : Math.max(round, 1);
  for (let r = from; r <= ROUNDS; r++) {
    const q = Q[r - 1]; const alive = ents.filter(e => e.alive); if (!alive.length) break;
    const win = alive.filter(e => !e.isPlayer && Math.random() < KNOW[q.stars]);
    for (const e of alive) if (!win.includes(e)) { e.alive = false; e.outRound = r; }
    for (const e of win) { e.score += 10 * q.stars; e.correct = (e.correct || 0) + 1; }
    for (const e of ents) { if (win.includes(e)) { e.streak = (e.streak || 0) + 1; const [x, c] = rwOf(e.streak); e.rwXp = (e.rwXp || 0) + x; e.rwC = (e.rwC || 0) + c; e.rwN = (e.rwN || 0) + 1; } else e.streak = 0; } // 맞힌 만큼 보상도 같은 규칙으로
    if (win.length) { const f = pick(win); f.score += 10; f.firsts++; }
    round = r;
  }
  finishGame();
}
// 순위: 살아남은 알파카는 점수 순, 탈락한 알파카는 늦게 탈락한 순(같으면 점수 순)
function placeOrder(list) { // 순위: 끝까지 살아남은 캐릭터 먼저(탈락은 늦게 떨어진 순), 같으면 맞힌 문제 수, 그다음 공격 적중 수, 그다음 점수
  return list.slice().sort((a, b) => (b.alive - a.alive) || (a.alive ? 0 : (b.outRound || 0) - (a.outRound || 0)) || (b.correct || 0) - (a.correct || 0) || (b.hits || 0) - (a.hits || 0) || b.score - a.score || a.id - b.id);
}
function finishGame() {
  holesClear(); snowsClear(); outClear();
  clearInterval(pickTimer); setPhase('result');
  const order = placeOrder(ents), earned = new Map(), xpm = new Map();
  order.forEach((e, i) => { const v = (e.alive ? 100 : 0) + ([100, 50, 20][i] || 0); if (v) earned.set(e.id, v); xpm.set(e.id, (i < 3 ? XP_TOP[i] : XP_LAST) + (e.coinXp || 0) + (e.rwXp || 0)); }); // 거대 보물상자 코인 경험치는 탈락해도 더해요 // 살아남으면 100P, 1·2·3등은 100·50·20P 더
  if (gameMode === 'team') { const T = teamResult(); earned.clear(); for (const e of ents) earned.set(e.id, e.team === T.win ? 150 : e.alive ? 100 : 0); }
  const T2 = gameMode === 'team' ? teamResult() : null, cm = new Map(); // 이번 판 상점 코인: 판 끝 + 하트 상자 + 거대 보물상자(탈락해도 그대로)
  order.forEach((e, i) => cm.set(e.id, (T2 ? (e.team === T2.win ? COIN_TEAM.win : COIN_TEAM.lose) : i < 3 ? COIN_END.place[i] : e.alive ? COIN_END.alive : COIN_END.out) + COIN_HEART * (e.hearts || 0) + (e.coinG || 0) + (e.rwC || 0)));
  coinMap = cm; // 팀전: 이긴 팀 전원 150P(개인전 2등과 같아요), 진 팀은 살아남으면 100P
  if (mode === 'host' && net) net.all({ t: 'end', es: ents.map(e => [e.score, e.alive ? 1 : 0, e.outRound || 0, earned.get(e.id) || 0, xpm.get(e.id) || XP_LAST, e.correct || 0, e.hits || 0, e.coinXp || 0, cm.get(e.id) || 0, e.rwXp || 0, e.rwC || 0, e.rwN || 0]) });
  showResults(earned, xpm);
}
function teamResult() { // 팀 점수 합이 높은 팀이 우승, 같으면 마지막 1등의 팀
  const tot = { B: 0, W: 0 }; for (const e of ents) if (e.team) tot[e.team] += e.score;
  const win = tot.B === tot.W ? ((placeOrder(ents)[0] || {}).team || 'B') : tot.B > tot.W ? 'B' : 'W'; return { tot, win };
}
function showResults(earned, xpm) {
  setPhase('result'); clearInterval(pickTimer); $('mCard').classList.add('hide'); $('mTgt').classList.add('hide');
  const surv = placeOrder(ents).filter(e => e.alive);
  if (!rankDone) { rankDone = true; for (const e of ents) { // 한 판에 한 번만 누적 랭킹에 더해요(12-27 jeong: 포인트를 없애고 경험치 하나로)
    if (e === me) continue; const v = (xpm && xpm.get(e.id)) || XP_LAST;
    store.rx[e.name] = (store.rx[e.name] || 0) + v;
  } }
  const lv0 = myLv(), gain = xpDone ? 0 : (xpm && xpm.get(me.id)) || XP_LAST;
  if (!xpDone) { xpDone = true; P.xp += gain; } // 순위만큼 경험치: 1·2·3등은 더, 4등부터는 모두 같아요
  const lv1 = myLv(); me.lv = lv1; const coinUp = lv1 > lv0 ? (lv1 - lv0) * COIN_PER_LV : 0;
  const gameCoin = (coinMap && coinMap.get(me.id)) || 0; let gotCoin = 0;
  if (!coinDone) { coinDone = true; gotCoin = gameCoin + coinUp; P.coins = (P.coins | 0) + gotCoin; } // 한 판에 한 번만 더해요
  store.games = (store.games || 0) + 1; save(); if (ACCT_ON) acctResult(gain); // 로그인했으면 서버가 경험치·코인을 다시 셈해 줘요
  roomProfile(); // 친구 방에도 새 클로버·경험치를 알려요
  const xpLine = `<p class="xpres">${cloverImg(lv1)} 경험치 +${gain.toLocaleString()}${me.rwXp || me.coinXp ? `(${[me.rwXp ? `맞힌 문제 ${me.rwN || 0}개 +${me.rwXp}` : '', me.coinXp ? `보물상자 +${me.coinXp}` : ''].filter(Boolean).join(' · ')})` : ''}${lv1 > lv0 ? ` · <b>레벨 업! ${lvName(lv1)}(Lv ${lv1})가 됐어요</b>` : ` · ${lvName(lv1)} Lv ${lv1}`}</p>
    <p class="xpres">🪙 상점 코인 +${(gameCoin + coinUp).toLocaleString()}${me.hearts || me.coinG || me.rwC || coinUp ? ` (${[`판 끝 ${gameCoin - COIN_HEART * (me.hearts || 0) - (me.coinG || 0) - (me.rwC || 0)}`, me.rwC ? `맞힌 문제 ${me.rwC}` : '', me.hearts ? `하트 상자 ${COIN_HEART * me.hearts}` : '', me.coinG ? `거대 보물상자 ${me.coinG}` : '', coinUp ? `레벨 업 ${coinUp}` : ''].filter(Boolean).join(' · ')})` : ''} · 가진 코인 ${(P.coins | 0).toLocaleString()}</p>`;
  const myRank = surv.indexOf(me), xpOf = e => (xpm && xpm.get(e.id)) || XP_LAST;
  const all = placeOrder(ents), win = all[0], myPlace = all.indexOf(me), potGot = myPlace >= 0 && myPlace < 3;
  if (potGot && !potDone) { potDone = true; potAdd(1); }
  const potLine = potGot ? `<p class="xpres"><img src="rpg/art/potion.png" alt="" style="width:24px;height:24px;vertical-align:-6px;margin-right:3px">리셋물약 +1 (가방에 ${potN()}개 · 알파카 모험에서 부활할 때 써요)</p>` : '';
  const title = !surv.length ? (win === me ? '모두 탈락! 가장 오래 버틴 내가 1등이에요' : `모두 탈락했어요. ${esc(win.name)}이(가) 1등이에요`) : me.alive ? (myRank === 0 ? '우승! 최고의 알파카예요' : `끝까지 살아남았어요 (${myRank + 1}등)`) : `${me.outRound}번 문제에서 탈락했어요`;
  const rows = all.slice(0, 10).map((e, i) => `<tr class="${e === me ? 'me' : ''}"><td>${i + 1}</td><td>${e.human ? cloverImg(e.lv) + titleHtml(e.tt) : '<span class="ai">AI</span>'}${esc(e.name)}${e.team ? ` <small>${TEAMS[e.team].n}</small>` : ''}${e.alive ? '' : ` <small class="nw">(${e.outRound}번 탈락)</small>`}</td><td class="nw">${e.correct || 0}개 맞힘 · 적중 ${e.hits || 0}</td><td>+${xpOf(e).toLocaleString()}</td></tr>`).join('');
  const meRow = all.indexOf(me) >= 10 ? `<tr class="me"><td>${all.indexOf(me) + 1}</td><td>${cloverImg(me.lv)}${esc(me.name)}</td><td class="nw">${me.correct || 0}개 맞힘 · 적중 ${me.hits || 0}</td><td>+${xpOf(me).toLocaleString()}</td></tr>` : '';
  const T = gameMode === 'team' ? teamResult() : null, title2 = T ? `${TEAMS[T.win].n}팀 우승! ${me.team === T.win ? '우리 팀이 이겼어요' : '아쉽게 졌어요'}` : title;
  const teamLine = T ? `<p class="big">흑팀 ${T.tot.B.toLocaleString()}점 : 백팀 ${T.tot.W.toLocaleString()}점</p>` : '';
  $('res').innerHTML = `<h2>${title2}</h2>${teamLine}<p class="big">생존 ${surv.length}마리 · 내 점수 ${me.score}점</p>${xpLine}${potLine}<p class="cash">${T ? `팀전은 팀원 점수를 합해 많은 팀이 이겨요. 표 오른쪽은 받은 경험치(순위 경험치 + 맞힌 문제마다 ${RW_XP}, 연속이면 더)예요.` : surv.length ? `순위는 끝까지 살아남은 순서, 같으면 맞힌 문제 수, 그다음 공격 적중 수예요. 표 오른쪽은 받은 경험치: 1등 ${XP_TOP[0]}·2등 ${XP_TOP[1]}·3등 ${XP_TOP[2]}·4등부터 ${XP_LAST}에 맞힌 문제마다 ${RW_XP}(3·5·10연속부터 더)을 더해요.` : `모두 탈락하면 가장 늦게 탈락한 순서(같으면 맞힌 문제 수, 그다음 적중 수)로 순위를 정해요. 표 오른쪽은 받은 경험치(1등 ${XP_TOP[0]}·2등 ${XP_TOP[1]}·3등 ${XP_TOP[2]}·4등부터 ${XP_LAST}, 맞힌 문제마다 ${RW_XP}, 연속이면 더)예요.`}</p><table>${rows}${meRow}</table><button class="main" id="toLobby">대기방으로</button><button id="toMain">로비로</button>`;
  if (waitRoom || forcing) { setTimeout(() => backFromWait(mode === 'client'), 0); }
  else if (!podium || podium.gid !== acctGid) { const info = { top: all.slice(0, 3), xp0: P.xp - gain, xp1: P.xp, coinUp, team: T ? TEAMS[T.win].n + '팀' : '' }; podiumStart(info, () => { if (phase === 'result') $('mRes').classList.remove('hide'); }); if (podium) podium.gid = acctGid; } // 12-24 시상대를 먼저 보여 주고 결과 창
  $('toLobby').onclick = () => { $('mRes').classList.add('hide'); openLobby(); };
  $('toMain').onclick = () => { $('mRes').classList.add('hide'); leaveRoom(''); if (phase !== 'lobby') openLobby(); setView('main'); };
}

// ---------- 시상대(12-24 jeong): 한 판이 끝나면 1·2·3등을 시상대에 세우고 금·은·동 메달, 시상 그림. 1·2·3등 안에 든 내 기기에는 레벨·경험치 게이지와 레벨 업 장면 ----------
var podium = null; const POD_H = [1.0, 0.7, 0.46], POD_X = [0, -1.5, 1.5], POD_COL = [['#fff4b0', '#ffc928', '#b07d0a'], ['#ffffff', '#c9d2dc', '#7c8794'], ['#ffd9b0', '#d98a4a', '#8a4f1f']], POD_N = ['금', '은', '동'];
function podCanvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; try { draw(c.getContext('2d'), w, h); } catch (e) {} return c; }
function podTex(c) { const t = new THREE.CanvasTexture(c); if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace; return t; }
function drawMedal(g, w, h, i, part) { // 메달: 리본 V자 + 둥근 메달(금속 빛) + 가운데 숫자와 별. part: 'r' 리본만, 'd' 메달만
  const [hi, mid, lo] = POD_COL[i], cx = w / 2, cy = h * 0.64, r = w * 0.33;
  if (part !== 'd') for (const [s, col] of [[-1, i === 0 ? '#e8414f' : i === 1 ? '#3f7fe0' : '#2fae6b'], [1, i === 0 ? '#ff6b78' : i === 1 ? '#6ea4ff' : '#4fd08c']]) { g.fillStyle = col; g.beginPath(); g.moveTo(cx + s * w * 0.06, cy - r * 0.6); g.lineTo(cx + s * w * 0.36, 0); g.lineTo(cx + s * w * 0.14, 0); g.lineTo(cx - s * w * 0.1, cy - r * 0.7); g.closePath(); g.fill(); }
  if (part === 'r') return; const gr = g.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.1, cx, cy, r); gr.addColorStop(0, hi); gr.addColorStop(0.55, mid); gr.addColorStop(1, lo);
  g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); g.lineWidth = r * 0.12; g.strokeStyle = lo; g.stroke();
  g.lineWidth = r * 0.05; g.strokeStyle = hi; g.beginPath(); g.arc(cx, cy, r * 0.74, 0, 7); g.stroke();
  g.fillStyle = lo; g.font = `bold ${Math.round(r * 0.95)}px Jua, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(i + 1), cx, cy + r * 0.06);
  g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(cx - r * 0.42, cy - r * 0.45, r * 0.18, r * 0.09, -0.7, 0, 7); g.fill();
}
function drawStar(g, x, y, r, col) { g.fillStyle = col; g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); }
function drawAward(g, w, h) { // 시상 그림: 남색 바탕에 빛줄기, 트로피, 월계수, 리본 글자
  const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#2a2468'); bg.addColorStop(1, '#5b3a9a'); g.fillStyle = bg; g.beginPath(); g.roundRect ? g.roundRect(0, 0, w, h, h * 0.08) : g.rect(0, 0, w, h); g.fill();
  const cx = w / 2, cy = h * 0.6; g.save(); g.globalAlpha = 0.16; g.fillStyle = '#fff6c0'; for (let k = 0; k < 18; k++) { const a = k * Math.PI / 9; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, w, a, a + Math.PI / 22); g.closePath(); g.fill(); } g.restore();
  for (let k = 0; k < 26; k++) drawStar(g, (k * 97 % 100) / 100 * w, h * 0.3 + (k * 53 % 100) / 100 * h * 0.65, h * (0.012 + (k % 3) * 0.008), k % 2 ? '#ffe680' : '#ffffff');
  for (const s of [-1, 1]) for (let k = 0; k < 7; k++) { const a = Math.PI * (0.62 + k * 0.08), x = cx + s * Math.cos(a) * h * 0.3 * -1, y = cy + 10 + Math.sin(a) * h * 0.3; g.save(); g.translate(x, y); g.rotate(s * (a - Math.PI)); g.fillStyle = k % 2 ? '#5fbf5a' : '#3f9a44'; g.beginPath(); g.ellipse(0, 0, h * 0.06, h * 0.025, 0, 0, 7); g.fill(); g.restore(); }
  const tg = g.createLinearGradient(cx - h * 0.15, 0, cx + h * 0.15, 0); tg.addColorStop(0, '#b07d0a'); tg.addColorStop(0.45, '#fff1a0'); tg.addColorStop(1, '#c48d10'); g.fillStyle = tg; // 트로피
  g.beginPath(); g.moveTo(cx - h * 0.15, cy - h * 0.2); g.lineTo(cx + h * 0.15, cy - h * 0.2); g.quadraticCurveTo(cx + h * 0.15, cy + h * 0.06, cx, cy + h * 0.08); g.quadraticCurveTo(cx - h * 0.15, cy + h * 0.06, cx - h * 0.15, cy - h * 0.2); g.fill();
  g.lineWidth = h * 0.025; g.strokeStyle = '#d9a520'; for (const s of [-1, 1]) { g.beginPath(); g.arc(cx + s * h * 0.15, cy - h * 0.12, h * 0.06, s < 0 ? Math.PI * 0.5 : -Math.PI * 0.5, s < 0 ? Math.PI * 1.5 : Math.PI * 0.5, s > 0); g.stroke(); }
  g.fillRect(cx - h * 0.025, cy + h * 0.07, h * 0.05, h * 0.08); g.fillRect(cx - h * 0.1, cy + h * 0.15, h * 0.2, h * 0.05); drawStar(g, cx, cy - h * 0.08, h * 0.06, '#fffbe0');
  const ry = h * 0.17, rw = w * 0.5; g.fillStyle = '#c2283a'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx + s * rw / 2, ry - h * 0.07); g.lineTo(cx + s * (rw / 2 + h * 0.12), ry - h * 0.07); g.lineTo(cx + s * (rw / 2 + h * 0.07), ry); g.lineTo(cx + s * (rw / 2 + h * 0.12), ry + h * 0.07); g.lineTo(cx + s * rw / 2, ry + h * 0.07); g.fill(); }
  g.fillStyle = '#e8414f'; g.fillRect(cx - rw / 2, ry - h * 0.09, rw, h * 0.18); g.fillStyle = '#fff'; g.font = `bold ${Math.round(h * 0.12)}px Jua, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('시상식', cx, ry + 2);
}
function drawBlock(g, w, h, i, e) { // 시상대 앞면: 위에 색 띠, 가운데에 이름(머리 위 이름표 대신, 시상 그림을 가리지 않게)
  const [hi, mid, lo] = POD_COL[i], gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#e6e9f2'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const bh = Math.round(h * 0.13); g.fillStyle = mid; g.fillRect(0, 0, w, bh); g.textAlign = 'center'; g.textBaseline = 'middle';
  const nm = e ? String(e.name || '') : '', ai = e && !e.human; let fs = Math.min((h - bh) * 0.6, 64); g.font = `bold ${fs}px Jua, sans-serif`;
  while (fs > 18 && g.measureText(nm).width + (ai ? fs * 1.3 : 0) > w * 0.9) { fs -= 2; g.font = `bold ${fs}px Jua, sans-serif`; }
  const tw = g.measureText(nm).width, cy = bh + (h - bh) * 0.5, x0 = w / 2 - (tw + (ai ? fs * 1.3 : 0)) / 2;
  if (ai) { g.fillStyle = '#8a93a3'; g.beginPath(); g.roundRect ? g.roundRect(x0, cy - fs * 0.42, fs * 1.1, fs * 0.84, fs * 0.2) : g.rect(x0, cy - fs * 0.42, fs * 1.1, fs * 0.84); g.fill(); g.fillStyle = '#fff'; g.font = `bold ${Math.round(fs * 0.55)}px Jua, sans-serif`; g.fillText('AI', x0 + fs * 0.55, cy + 1); g.font = `bold ${fs}px Jua, sans-serif`; }
  g.fillStyle = e === me ? '#e8590c' : lo; g.textAlign = 'left'; g.fillText(nm, x0 + (ai ? fs * 1.3 : 0), cy + 2); g.strokeStyle = hi; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8);
}
function medalOn(e, i) { // 메달을 넥타이처럼 몸에: 줄은 목에서, 메달은 목 아래 가슴·배에(넥타이를 찼으면 그 아래)
  const ms = e.mesh; if (!ms || !ms.pose) return null; let T = null; try { T = tieFit(ms, e.sp); } catch (er) {}
  const sc = T ? T.s : 1, r = 0.085 * Math.max(0.85, Math.min(1.5, sc)), k = r / 42, tie = e.ti && e.ti !== 'none';
  const ny = (T ? T.y : (ms.G.mouth || 0.8) - 0.15) - (tie ? 0 : (e.sp === 'lizard' ? 0.13 : 0.07) * sc), cy = ny - (tie ? 0.09 * sc + r * 0.95 : r * 1.05);
  let V = null; try { const key = Object.keys(SPECIES_GEO).find(x => SPECIES_GEO[x] === ms.G) || 'x'; V = accVerts(ms, key); } catch (er) {}
  const fz = (y, dy) => V ? frontInY(V, y, dy) : -9, zd = Math.max(fz(cy, r), T ? T.z - 0.03 : -9), zr = Math.max(fz(ny - 0.02, 0.04), fz(cy + r, 0.03));
  const g = new THREE.Group(), mk = (part, z, ro) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(128 * k, 160 * k), new THREE.MeshBasicMaterial({ map: podTex(podCanvas(128, 160, (q, w, h) => drawMedal(q, w, h, i, part))), transparent: true, alphaTest: 0.05, depthWrite: part === 'd' })); m.position.set(0, cy + 22 * k - ny, z); m.renderOrder = ro; g.add(m); return m; }; g.position.y = ny; // 목을 축으로 흔들려요
  mk('r', Math.max(-8, tie && T ? Math.min(zr, T.z - 0.012) : zr) + 0.008, 1); mk('d', Math.max(-8, zd) + 0.018, 2);
  g.scale.setScalar(0.001); ms.pose.add(g); return g;
}
function podiumStart(info, done) { // info: { top: [엔티티 최대 3], me 자리, 경험치 전후 }
  podiumEnd(); const top = info.top.filter(Boolean); if (!top.length) { done(); return; }
  setGold(null); lblFirst.visible = false; lblCard.visible = false; // 지난 문제 1등 금색·라벨은 끄고
  const c = { x: 0, z: wz(H - 1) + 4.2 }, grp = new THREE.Group(); grp.position.set(c.x, 0, c.z); scene.add(grp);
  const spot = new Map(), meds = [];
  top.forEach((e, i) => { const h = POD_H[i], x = POD_X[i];
    const side = new THREE.MeshLambertMaterial({ color: '#f4f5fa' }), topM = new THREE.MeshLambertMaterial({ color: POD_COL[i][1] }), front = new THREE.MeshLambertMaterial({ map: podTex(podCanvas(320, 320 * h / 1.3 | 0 || 160, (g, w, hh) => drawBlock(g, w, hh, i, e))) });
    const b = new THREE.Mesh(new THREE.BoxGeometry(1.3, h, 1.3), [side, side, topM, side, front, side]); b.position.set(x, h / 2, 0); grp.add(b);
    const md = medalOn(e, i); if (md) meds.push({ s: md, e, i, t0: 1.1 + (2 - i) * 0.55, h });
    e.fall = null; e.fly = null; e.under = 0; e.ride = -1; e.rideC = null; e.onChest = null; e.shell = 0; e.frozen = false; e.iceY = 0; e.bump = 0; e.fx = 0; e.fy = 1; e.size = e.size || 1;
    spot.set(e.id, { x: c.x + x, z: c.z, h }); e.rx = c.x + x; e.rz = c.z; e.jump = { fx: e.rx, fz: e.rz, t: -0.25 * (2 - i), d: 0.7, h: 0.4, y0: 5 };
  });
  const bd = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 3.2), new THREE.MeshBasicMaterial({ map: podTex(podCanvas(720, 360, drawAward)), transparent: true })); bd.position.set(0, 2.75, -1.6); grp.add(bd); // 시상 그림
  const N = LITE ? 70 : 150, cf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.09, 0.15), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), N), cfd = []; cf.frustumCulled = false; grp.add(cf);
  const cols = ['#ff5c7a', '#ffd23f', '#4fd08c', '#5aa8ff', '#c77dff', '#ffffff'].map(s => new THREE.Color(s));
  for (let k = 0; k < N; k++) { cfd.push({ x: (Math.random() - 0.5) * 7, y: 3 + Math.random() * 6, z: (Math.random() - 0.5) * 3, r: Math.random() * 6, v: 0.8 + Math.random() * 1.2, w: 2 + Math.random() * 5 }); cf.setColorAt(k, cols[k % cols.length]); }
  const myI = top.indexOf(me);
  podium = { c, grp, spot, meds, cf, cfd, t: 0, done, myI, info, fx: [], shown: false };
  document.body.classList.add('podOn'); $('pod').classList.remove('hide');
  const T = info.team;
  $('pod').innerHTML = `${T ? `<div class="podT">${esc(T)} 우승!</div>` : ''}<div id="podXp" class="hide"></div><div id="podLv" class="hide"></div><button id="podGo" class="main">결과 보기</button>`;
  $('podGo').onclick = () => podiumFinish();
  beep(523, 0.14, 'triangle', 0.05); setTimeout(() => beep(659, 0.14, 'triangle', 0.05), 160); setTimeout(() => beep(784, 0.3, 'triangle', 0.06), 320);
  if (myI >= 0) setTimeout(() => { if (podium && podium.info === info) podXp(info); }, 2600);
  else podium.auto = 5.5; // 4등부터는 시상대만 잠깐 보고 결과 창으로
}
function podXp(info) { // 1·2·3등 안에 든 나: 레벨과 경험치 게이지가 받은 만큼 차요. 레벨이 오르면 레벨 업 장면
  const box = $('podXp'); box.classList.remove('hide');
  const x0 = info.xp0, x1 = info.xp1, L0 = lvOf(x0), L1 = lvOf(x1), D = Math.min(6, 1.4 + 0.7 * (L1 - L0)) * 1000, t0 = performance.now();
  box.innerHTML = `<div class="pxL"><span id="pxClv"></span><b id="pxLv"></b><span id="pxNm"></span></div><div class="pxBar"><i id="pxFill"></i></div><div class="pxT"><span id="pxTxt"></span><b>경험치 +${(x1 - x0).toLocaleString()}</b></div>`;
  let shownL = L0;
  const paint = v => { const L = lvOf(v); $('pxClv').innerHTML = cloverImg(L); $('pxLv').textContent = `Lv ${L}`; $('pxNm').textContent = lvName(L);
    if (L >= LV_MAX) { $('pxFill').style.width = '100%'; $('pxTxt').textContent = '최고 레벨이에요'; return L; }
    const cur = v - LV_NEED[L], need = LV_NEED[L + 1] - LV_NEED[L]; $('pxFill').style.width = (100 * Math.max(0, cur) / need).toFixed(1) + '%'; $('pxTxt').textContent = `${Math.max(0, Math.round(cur)).toLocaleString()} / ${need.toLocaleString()}`; return L; };
  paint(x0);
  const step = () => { if (!podium || podium.info !== info) return; const u = Math.min(1, (performance.now() - t0) / D), v = x0 + (x1 - x0) * (1 - (1 - u) ** 2), L = paint(u >= 1 ? x1 : v);
    if (L > shownL) { shownL = L; if (L === L1) podLevelUp(L, info.coinUp, true); else { box.classList.remove('pxUp'); void box.offsetWidth; box.classList.add('pxUp'); beep(660 + 40 * (L % 8), 0.1, 'triangle', 0.04); } } // 여러 레벨이 한 번에 오르면 중간 레벨은 게이지만 번쩍, 마지막 레벨에서 큰 장면
    if (u < 1) setTimeout(step, 16); else { podium.xpDone = performance.now(); if (L1 === L0) podium.auto = 4; } };
  setTimeout(step, 16); beep(880, 0.08, 'sine', 0.03);
}
function podLevelUp(L, coin, last) { // 환상적인 레벨 업: 빛줄기, 큰 클로버, 반짝이, 내 캐릭터 둘레 빛기둥과 고리
  if (!podium) return; const el = $('podLv'); el.classList.remove('hide', 'go'); void el.offsetWidth; el.classList.add('go');
  const big = podCanvas(220, 220, g => drawClover(g, 110, 104, 86, L));
  el.innerHTML = `<div class="plRays"></div><div class="plGlow"></div><div class="plHead"><img class="plClv" src="${big.toDataURL ? big.toDataURL() : ''}" alt=""><div class="plTxt">LEVEL UP!</div></div><div class="plSub">Lv ${L} · ${esc(lvName(L))}${L >= LV_MAX ? ' · 최고 레벨!' : ''}${coin ? ` · 🪙 +${coin.toLocaleString()}` : ''}</div>${Array.from({ length: 22 }, (_, k) => `<i class="plSp" style="--a:${k * 16.4}deg;--d:${120 + (k * 37 % 90)}px;--t:${(k % 5) * 0.06}s"></i>`).join('')}`;
  [523, 659, 784, 1047].forEach((f, k) => setTimeout(() => beep(f, 0.18, 'triangle', 0.06), k * 110)); setTimeout(() => beep(1319, 0.5, 'sine', 0.05), 480);
  const sp = podium.spot.get(me.id); if (sp) { me.jump = { fx: sp.x, fz: sp.z, t: 0, d: 0.6, h: 0.9 };
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.62, 40), new THREE.MeshBasicMaterial({ color: '#ffe36b', transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.set(sp.x - podium.c.x, sp.h + 0.05, 0);
    const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.75, 4, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#ffd86b', transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); pil.position.set(sp.x - podium.c.x, sp.h + 2, 0);
    podium.grp.add(ring, pil); podium.fx.push({ ring, pil, t: 0 }); }
  clearTimeout(podium.lvT); podium.lvT = setTimeout(() => { el.classList.add('hide'); if (last && podium) podium.auto = 3.5; }, last ? 3000 : 900);
}
function podiumTick(dt) { // render 에서 매 장면 불러요
  const P0 = podium; P0.t += dt;
  for (const m of P0.meds) { const u = Math.max(0, Math.min(1, (P0.t - m.t0) / 0.45)), s = u <= 0 ? 0.001 : (u < 1 ? 1 + Math.sin(u * Math.PI) * 0.6 : 1); m.s.scale.setScalar(s); m.s.rotation.z = u < 1 ? Math.sin(u * Math.PI * 3) * 0.25 : Math.sin(P0.t * 2.5 + m.i) * 0.06; if (u > 0 && !m.snd) { m.snd = 1; beep([1047, 880, 740][m.i], 0.16, 'triangle', 0.05); } }
  const o = new THREE.Object3D(); for (let k = 0; k < P0.cfd.length; k++) { const p = P0.cfd[k]; p.y -= p.v * dt; p.r += p.w * dt; if (p.y < 0) { p.y = 5 + Math.random() * 2; p.x = (Math.random() - 0.5) * 7; } o.position.set(p.x + Math.sin(p.r * 0.5) * 0.2, p.y, p.z); o.rotation.set(p.r, p.r * 0.7, 0); o.updateMatrix(); P0.cf.setMatrixAt(k, o.matrix); } P0.cf.instanceMatrix.needsUpdate = true;
  for (const f of P0.fx) { f.t += dt; const u = f.t / 1.6; f.ring.scale.setScalar(1 + u * 5); f.ring.material.opacity = Math.max(0, 1 - u); f.pil.material.opacity = Math.max(0, 0.25 * (1 - u)); f.pil.scale.set(1 - u * 0.4, 1, 1 - u * 0.4); f.pil.rotation.y += dt * 2; }
  if (P0.auto != null) { P0.auto -= dt; if (P0.auto <= 0) podiumFinish(); }
}
function podiumFinish() { const d = podium && podium.done; podiumEnd(); if (d) d(); }
function podiumEnd() {
  if (!podium) return; const P0 = podium; podium = null; clearTimeout(P0.lvT); scene.remove(P0.grp); for (const m of P0.meds) { if (m.s.parent) m.s.parent.remove(m.s); m.s.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); } // 몸에 단 메달도 떼요
  P0.grp.traverse(o => { if (o.geometry) o.geometry.dispose(); const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms) { if (m.map) m.map.dispose(); m.dispose(); } });
  document.body.classList.remove('podOn'); const el = $('pod'); if (el) { el.classList.add('hide'); el.innerHTML = ''; }
}

// ---------- 12-24 jeong: 퀘스트(오늘·영구, 코인 수령), 업적(칭호·캐릭터 열기), 칭호(닉네임 앞, 두껍고 반짝이는 테두리) ----------
const TITLES = { t1: { n: '똑똑한', c: '#ffffff' }, t2: { n: '영리한', c: '#ffd84a' }, t3: { n: '천재', c: '#3fcf6a' }, t4: { n: '도사', c: '#3f8cff' }, t5: { n: '박사', c: '#a35cff' }, t6: { n: '신', c: '#ff3b3b', b: '#ffd34d' } }; // 신은 빨간 글씨에 금색 테두리(jeong)
const cleanTt = t => TITLES[t] ? t : '';
const PET_ACH = { cat: { games: 3 }, bichon: { correct: 50 }, bird: { survive: 3 }, lizard: { box: 5 }, mole: { games: 10 }, penguin: { top3: 5 }, fox: { wins: 3 }, wolf: { push: 30 }, rabbit: { correct: 300 }, kangaroo: { survive: 15 }, camel: { games: 50 }, snake: { wins: 15 }, turtle: { box: 50 }, squirrel: { lv: 10 } }; // 서버 cf/quests.js 의 ACH 와 같아요
const achText = nd => Object.keys(nd).map(k => `${ST_N[k] || k} ${nd[k].toLocaleString()}${k === 'lv' ? '' : '번'}`).join(' · ');
const ST_N = { games: '판', correct: '정답', top3: '3등 안', survive: '생존', box: '보물상자', push: '밀기 성공', teamwin: '팀전 승리', wins: '1등', lv: '레벨' };
var QST = null, ACHV = null, questT = 0, qTab = 'd';
function titleHtml(tt) { const T = TITLES[tt]; return T ? `<b class="ttl${tt === 't6' ? ' god' : ''}" style="--c:${T.c}">${T.n}</b>` : ''; }
function drawTitle(g, x, y, tt, size) { // 이름표 캔버스: 두꺼운 테두리 + 위쪽 반짝 빛
  const T = TITLES[tt]; if (!T) return 0; g.save(); g.font = `${size}px Jua, sans-serif`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const w = Math.ceil(g.measureText(T.n).width || T.n.length * size * 0.9);
  g.lineWidth = size * 0.28; g.strokeStyle = T.b || (tt === 't1' ? '#2b2340' : '#1d1433'); g.strokeText(T.n, x, y);
  if (T.b) { g.lineWidth = size * 0.1; g.strokeStyle = '#fff6c0'; g.strokeText(T.n, x, y); }
  let fill = T.c; if (g.createLinearGradient) { const gr = g.createLinearGradient(0, y - size / 2, 0, y + size / 2); if (gr && gr.addColorStop) { gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.35, T.c); gr.addColorStop(1, T.c); fill = gr; } }
  g.fillStyle = fill; g.fillText(T.n, x, y); g.restore(); return w;
}
async function questLoad(force) { // 로비에 들어올 때 한 번(1분 안에는 다시 안 물어요)
  if (!ACCT_ON || !ACCT_TOK) { QST = null; questGlow(); return null; } const now = Date.now(); if (!force && now - questT < 60000 && QST) { questGlow(); return QST; } questT = now;
  const r = await acctCall('quests'); if (!r.error) { QST = r; if (r.newAch && r.newAch.length) achToast(r.newAch); } questGlow(); if (!$('mQuest').classList.contains('hide')) renderQuest(); return QST;
}
function questGlow() { const b = $('questBtn'); if (b) b.classList.toggle('glow', !!(QST && (QST.ready || QST.glow))); }
function qRow(name, n, need, coins, st, id) { const pct = Math.min(100, 100 * n / Math.max(1, need));
  return `<li class="${st === 'ready' ? 'rdy' : st === 'got' ? 'got' : ''}"><div class="qn"><b>${esc(name)}</b><small>${Math.min(n, need).toLocaleString()} / ${need.toLocaleString()}</small></div><div class="qbar"><i style="width:${pct.toFixed(1)}%"></i></div><span class="qc">🪙 ${coins.toLocaleString()}</span>${st === 'ready' ? `<button class="main" data-q="${id}">수령하기</button>` : st === 'got' ? '<span class="qok">받았어요</span>' : '<span class="qing">진행 중</span>'}</li>`; }
function renderQuest() {
  const B = $('qBody'); [...$('qSeg').children].forEach(b => b.classList.toggle('on', b.dataset.k === qTab));
  if (!ACCT_ON) { B.innerHTML = '<p class="qEmpty">가입하고 로그인하면 퀘스트를 할 수 있어요. 환경설정의 계정에서 가입하거나 로그인해요.</p>'; $('qAll').classList.add('hide'); $('qNote').textContent = ''; return; }
  if (!QST) { B.innerHTML = '<p class="qEmpty">퀘스트를 불러오는 중이에요…</p>'; $('qAll').classList.add('hide'); return; }
  const done = q => q.claimed ? 'got' : q.ready || (q.done && !q.claimed) ? 'ready' : 'ing';
  if (qTab === 'd') B.innerHTML = `<ul class="qList">${(QST.daily || []).map(q => qRow(q.name, q.n | 0, q.need | 0, q.coins | 0, done(q), q.id)).join('')}</ul>`;
  else B.innerHTML = `<ul class="qList">${(QST.perm || []).map(p => { const st = p.steps || [], nx = st.find(s => !s.claimed) || st[st.length - 1]; if (!nx) return ''; const rd = st.filter(s => !s.claimed && (s.ready || s.done));
    return qRow(`${p.name} ${nx.need.toLocaleString()}번${rd.length > 1 ? ` (받을 것 ${rd.length}개)` : ''}`, p.n | 0, nx.need | 0, (rd[0] || nx).coins | 0, rd.length ? 'ready' : nx.claimed ? 'got' : 'ing', (rd[0] || nx).id) + `<li class="qsteps">${st.map(s => `<span class="${s.claimed ? 'got' : s.ready || s.done ? 'rdy' : ''}">${s.need.toLocaleString()}번 🪙${s.coins.toLocaleString()}</span>`).join('')}</li>`; }).join('')}</ul>`;
  const any = (QST.daily || []).some(q => done(q) === 'ready') || (QST.perm || []).some(p => (p.steps || []).some(s => !s.claimed && (s.ready || s.done)));
  $('qAll').classList.toggle('hide', !any);
  const left = QST.resetAt ? Math.max(0, QST.resetAt * 1000 - Date.now()) : 0, hh = Math.floor(left / 3600000), mm = Math.floor(left / 60000) % 60;
  $('qNote').textContent = qTab === 'd' ? `오늘 퀘스트는 밤 12시에 새로 바뀌어요${left ? ` (${hh}시간 ${mm}분 남음)` : ''}.${QST.winsToday >= (QST.winDayMax || 1e9) ? ` 오늘 1등 ${QST.winDayMax}번을 다 셌어요.` : ''}` : '영구 퀘스트는 쌓인 횟수로 세요. 한 단계씩 받을 수 있어요.';
}
async function questClaim(id, btn) {
  if (btn) btn.disabled = true; const r = await acctCall('claim', 'POST', { id });
  if (r.error) { netNote(r.error === 'claimed' ? '이미 받았어요.' : r.error === 'notdone' ? '아직 다 하지 않았어요.' : (r.msg || '받지 못했어요. 다시 눌러 주세요.'), true); if (btn) btn.disabled = false; await questLoad(true); return; }
  if (r.me) acctApply(r.me); if (r.quests) QST = r.quests; questGlow(); renderQuest(); try { renderLobby(); } catch (e) {}
  const c = (r.got && r.got.coins) | 0; if (c) { coinPop(`🪙 +${c.toLocaleString()} 코인을 받았어요`); beep(880, 0.1, 'triangle', 0.05); setTimeout(() => beep(1320, 0.18, 'triangle', 0.05), 110); }
}
function coinPop(t) { const el = document.createElement('div'); el.className = 'coinPop'; el.textContent = t; document.body.appendChild(el); setTimeout(() => el.remove(), 2200); }
async function achLoad() { if (!ACCT_ON || !ACCT_TOK) { ACHV = null; return null; } const r = await acctCall('achievements'); if (!r.error) { ACHV = r; const t = typeof r.title === 'string' ? r.title : r.title && r.title.id; P.tt = cleanTt(t || ''); if (r.newAch && r.newAch.length) achToast(r.newAch); } return ACHV; }
function achToast(list) { for (const a of list || []) { const isT = a.kind === 'title', T = TITLES[a.reward]; coinPop(isT ? `🏅 업적 달성! 칭호 "${T ? T.n : a.reward}"를 얻었어요` : `🏅 업적 달성! ${(SPECIES[a.reward] || {}).n || a.reward} 캐릭터가 열렸어요`); } }
function renderAch() {
  const B = $('aBody'); if (!ACCT_ON) { B.innerHTML = '<p class="qEmpty">가입하고 로그인하면 업적과 칭호를 모을 수 있어요.</p>'; return; }
  if (!ACHV) { B.innerHTML = '<p class="qEmpty">업적을 불러오는 중이에요…</p>'; return; }
  const L = ACHV.list || [], have = new Set((ACHV.titles || []).map(t => t.id || t)), cur = P.tt || '';
  const need = a => Object.keys(a.need || {}).map(k => { const v = (a.prog || {})[k] | 0, n = a.need[k]; return `<span class="${v >= n ? 'ok' : ''}">${ST_N[k] || k} ${v.toLocaleString()}/${n.toLocaleString()}</span>`; }).join('');
  const pct = a => { const ks = Object.keys(a.need || {}); if (!ks.length) return 0; return 100 * ks.reduce((s, k) => s + Math.min(1, ((a.prog || {})[k] | 0) / a.need[k]), 0) / ks.length; };
  const tl = L.filter(a => a.kind === 'title'), pl = L.filter(a => a.kind === 'pet');
  B.innerHTML = `<h3>칭호 <small>얻은 칭호를 눌러 닉네임 앞에 달아요</small></h3><ul class="aList">${tl.map(a => { const T = TITLES[a.reward] || { n: a.name }; const on = cur === a.reward;
      return `<li class="${a.done ? 'done' : ''}"><span class="aT">${titleHtml(a.reward) || esc(T.n)}</span><div class="aN">${need(a)}</div><div class="qbar"><i style="width:${pct(a).toFixed(1)}%"></i></div>${a.done || have.has(a.reward) ? `<button data-t="${a.reward}" class="${on ? 'main' : ''}">${on ? '다는 중' : '달기'}</button>` : '<span class="qing">🔒</span>'}</li>`; }).join('')}</ul>
    ${cur ? '<button id="ttOff" class="ttOff">칭호 떼기</button>' : ''}
    <h3>캐릭터 <small>${ACHV.lock ? '업적을 깨야 살 수 있어요' : '베타 동안은 업적을 깨지 않아도 상점에서 살 수 있어요'}</small></h3><ul class="aList pets">${pl.map(a => { const S = SPECIES[a.reward] || {}; const own = P.ownSp && P.ownSp.includes(a.reward);
      return `<li class="${a.done ? 'done' : ''}"><span class="aP">${SP_ICON[a.reward] ? `<img src="${SP_ICON[a.reward]}" alt="">` : S.i || ''}<b>${esc(S.n || a.reward)}</b></span><div class="aN">${need(a)}</div><div class="qbar"><i style="width:${pct(a).toFixed(1)}%"></i></div><span class="${a.done ? 'qok' : 'qing'}">${a.done ? (own ? '가졌어요' : '열렸어요') : '🔒'}</span></li>`; }).join('')}</ul>`;
}
async function titleSet(t) { const r = await acctCall('title', 'POST', { id: t }); if (r.error) { netNote(r.error === 'locked' ? '아직 얻지 못한 칭호예요.' : (r.msg || '칭호를 바꾸지 못했어요.'), true); return; } if (r.me) acctApply(r.me); P.tt = cleanTt(typeof r.title === 'string' ? r.title : r.title && r.title.id || ''); save(); roomProfile(); renderAch(); try { renderLobby(); } catch (e) {} }

$('questBtn').onclick = () => { $('mQuest').classList.remove('hide'); renderQuest(); questLoad(true); };
$('qClose').onclick = () => $('mQuest').classList.add('hide');
$('qSeg').addEventListener('click', ev => { const b = ev.target.closest('button[data-k]'); if (!b) return; qTab = b.dataset.k; renderQuest(); });
$('qBody').addEventListener('click', ev => { const b = ev.target.closest('button[data-q]'); if (b) questClaim(b.dataset.q, b); });
$('qAll').onclick = () => questClaim('all', $('qAll'));
$('achBtn').onclick = () => { $('mAch').classList.remove('hide'); renderAch(); achLoad().then(renderAch); };
$('aClose').onclick = () => $('mAch').classList.add('hide');
$('aBody').addEventListener('click', ev => { const b = ev.target.closest('button[data-t]'); if (b) { titleSet(P.tt === b.dataset.t ? '' : b.dataset.t); return; } if (ev.target.closest('#ttOff')) titleSet(''); });
// ---------- 대기실 ----------
function renderRank() {
  const list = Object.entries(store.rx).map(([k, v]) => ({ me: false, name: k, v })); // 12-27: 누적 경험치 순(나는 내 경험치 전체)
  list.push({ me: true, name: myName(), v: P.xp | 0 });
  for (const b of BOTS) if (!(b in store.rx)) list.push({ me: false, name: b, v: 0 });
  list.sort((a, b) => b.v - a.v || (b.me - a.me));
  const mi = list.findIndex(x => x.me);
  const show = list.slice(0, 15); if (mi >= 15) show.push(list[mi]);
  $('rank').innerHTML = `<ol>${show.map(x => `<li class="${x.me ? 'me' : ''}"><span class="n">${list.indexOf(x) + 1}</span><span>${x.me ? cloverImg(myLv()) : ''}${esc(x.name)}${x.me ? '' : '<span class="bot">AI</span>'}</span><span>${x.v.toLocaleString()}</span></li>`).join('')}</ol><p class="cash">누적 경험치 순 · 게임 ${store.games || 0}판 · 이 기기에만 저장돼요</p>`;
}
const helloMsg = () => ({ t: 'hello', ak: acctNick(), tt: P.tt || '', name: myName(), color: myColor(), hat: P.hat, gl: P.gl, ti: P.ti, gm: store.games | 0, sp: P.sp, lv: myLv(), u: P.uid, x: P.xp | 0, rp: myRep(), tm: P.team, qv: 2 }); // qv 2: 음악·영화 문제(3001~4000)를 가진 화면
const cleanRep = r => r && typeof r === 'object' ? { sp: cleanSp(r.sp), color: cleanColor(r.color), hat: cleanHat(r.hat), gl: cleanGl(r.gl), ti: cleanTi(r.ti) } : null;
const cleanUid = u => String(u || '').replace(/[^a-z0-9]/gi, '').slice(0, 12);
function roomProfile() { socTrack(); if (me && phase === 'lobby') me.mesh.mat.color.set(myColor()); if (mode === 'host' && roster[0]) { Object.assign(roster[0], { tt: P.tt || '', name: myName(), color: myColor(), hat: P.hat, gl: P.gl, ti: P.ti, gm: store.games | 0, sp: P.sp, lv: myLv(), uid: P.uid, xp: P.xp | 0, rep: myRep(), team: P.team }); sendRoster(); renderRoom(); } else if (mode === 'client' && net) net.send(helloMsg()); }
function renderLevel() { // 대기실: 내 클로버와 경험치 게이지
  const L = myLv(), t = lvTier(L), cv = $('lvClover');
  if (cv) { try { const g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height); drawClover(g, 48, 46, 40, L); } catch (e) {} cv.classList.toggle('sp', !!t.sp); cv.setAttribute('aria-label', lvName(L)); }
  $('lvName').textContent = `${lvName(L)} · Lv ${L}`;
  if (L >= LV_MAX) { $('lvBar').style.width = '100%'; $('lvTxt').textContent = `최고 레벨이에요! 누적 경험치 ${P.xp.toLocaleString()}`; }
  else {
    const cur = P.xp - LV_NEED[L], need = LV_NEED[L + 1] - LV_NEED[L];
    $('lvBar').style.width = (100 * cur / need).toFixed(1) + '%';
    $('lvTxt').textContent = `경험치 ${cur.toLocaleString()} / ${need.toLocaleString()} · 다음: ${lvName(L + 1)}`;
  }
  $('lvGauge').setAttribute('aria-valuenow', L >= LV_MAX ? 100 : Math.floor(100 * (P.xp - LV_NEED[L]) / (LV_NEED[L + 1] - LV_NEED[L])));
}
function pickSp(k) { // 가진 캐릭터는 고르고, 없는 캐릭터는 크게보기에만 보여요(게임에는 가진 캐릭터만)
  k = cleanSp(k); lobbyAng = 0;
  if (!ownSp(k)) { if (viewSp() === k) return; peekSp = k; newPreview(); renderLobby(); shopRefresh(); return; }
  if (P.sp === k && !peekSp) return;
  peekSp = null; P.sp = k; P.rep = { sp: k, color: '#ffffff', hat: P.hat, gl: P.gl, ti: P.ti }; save(); newPreview(); renderLobby(); roomProfile(); shopRefresh(); try { $('rSel').classList.add('hide'); $('rSelBtn').classList.remove('on'); } catch (e) {} // 방: 고르면 창이 닫혀요
}
const ownTiles = id => { $(id).innerHTML = SP_KEYS.filter(ownSp).map(k => `<button data-k="${k}" class="${viewSp() === k ? 'on' : ''}" aria-label="${SPECIES[k].n}" title="${SPECIES[k].n}">${SP_ICON[k] ? `<img src="${SP_ICON[k]}" alt="">` : SPECIES[k].i}</button>`).join(''); [...$(id).children].forEach(b => b.onclick = () => pickSp(b.dataset.k)); };
function shopRefresh() { if (!$('mShop').classList.contains('hide')) renderShop(); if (!$('mBag').classList.contains('hide')) renderBag(); }
function renderBig() { try { keyLabels(); } catch (e) {} // 크게보기: 캐릭터 이름, 아래에 레벨·클로버·닉네임
  const L = myLv(), S = SPECIES[viewSp()] || SPECIES.alpaca, tag = `<b class="lvN">Lv ${L}</b>${cloverImg(L)}<span class="nk">${titleHtml(P.tt)}${esc(myName())}</span>`;
  for (const i of ['', '2']) { $('bvName' + i).textContent = S.n + (ownSp(viewSp()) ? '' : ' 🔒'); $('bvTag' + i).innerHTML = tag; }
  for (const i of ['3', '4']) $('bvName' + i).textContent = S.n + (ownSp(viewSp()) ? '' : ' 🔒');
}
let bagCat = 'hat', bagPg = 0;
const BAG_N = 100; // 10×10칸
function renderBag() { // 가방: 고른 캐릭터·색 변경·보유 캐릭터, 오른쪽엔 가진 물건 10×10칸과 이전·다음
  ownTiles('bagOwn'); renderBig();
  [...$('bagSeg').children].forEach(b => { b.classList.toggle('on', b.dataset.c === bagCat); b.onclick = () => { bagCat = b.dataset.c; bagPg = 0; renderBag(); }; });
  const S = SHOP[bagCat], own = S ? S.list.filter(it => it.id === 'none' || P.owned.includes(it.id)) : [], pages = Math.max(1, Math.ceil(own.length / BAG_N)); bagPg = Math.min(bagPg, pages - 1);
  const pg = own.slice(bagPg * BAG_N, bagPg * BAG_N + BAG_N);
  $('bagL').innerHTML = Array.from({ length: BAG_N }, (_, n) => { const it = pg[n]; if (!it) return '<button class="e" disabled aria-label="빈 칸"></button>';
    const on = P[S.key] === it.id, ic = itemIc(it.id), nm = it.id === 'none' ? '안 쓰기' : it.name;
    return `<button data-i="${it.id}" class="${on ? 'on' : ''}" title="${nm}" aria-label="${nm}${on ? ' (착용 중)' : ''}">${ic}</button>`; }).join('');
  [...$('bagL').querySelectorAll('button[data-i]')].forEach(b => b.onclick = () => { if (b.dataset.i !== 'none' && !P.owned.includes(b.dataset.i)) return; P[S.key] = b.dataset.i; if (P.rep) Object.assign(P.rep, { hat: P.hat, gl: P.gl, ti: P.ti }); save(); if (me && phase === 'lobby') setHat(me, P.hat); roomProfile(); renderBag(); renderFriends(); });
  if (!$('bagPot')) { const d = document.createElement('div'); d.id = 'bagPot'; d.style.cssText = 'margin:6px 0;font-size:14px;font-weight:700;color:#7a4b1c'; $('bagSeg').after(d); } $('bagPot').innerHTML = `<img src="rpg/art/potion.png" alt="" style="width:28px;height:28px;vertical-align:-8px;margin-right:4px">리셋물약 ${potN()}개 (퀴즈 1·2·3등 보상 · 알파카 모험 부활용)`;
  $('bagPg').textContent = `${bagPg + 1} / ${pages}`; $('bagPrev').disabled = bagPg <= 0; $('bagNext').disabled = bagPg >= pages - 1;
}
$('bagPrev').onclick = () => { bagPg = Math.max(0, bagPg - 1); renderBag(); }; $('bagNext').onclick = () => { bagPg++; renderBag(); };
function openBag() { lobbyAng = 0; $('swSlot').append($('sw')); renderLobby(); renderBag(); $('mBag').classList.remove('hide'); }
let roomTab = 'sp', rBagCat = 'hat';
function roomTabTo(t) { roomTab = roomTab === t ? 'sp' : t; renderRoom(); }
const ITEM_IMG_OK = {}; function itemsPreload(tries = 0) { for (const f of ['items/glasses.jpg', 'items/hats.jpg', 'items/ties.jpg']) { if (ITEM_IMG_OK[f]) continue; const im = new Image(); im.onload = () => { ITEM_IMG_OK[f] = 1; if (tries) { if (!$('mShop').classList.contains('hide')) renderShop(); if (!$('mBag').classList.contains('hide')) renderBag(); } }; im.onerror = () => { if (tries < 4) setTimeout(() => itemsPreload(tries + 1), 2000 * (tries + 1)); }; im.src = f + '?v=' + BUILD.replace(/\D/g, ''); } } // 상품 그림을 미리 불러오고, 실패하면 다시 불러요
setTimeout(() => itemsPreload(), 1500);
const itemIc = id => { const I = ITEM_ICON[id]; if (!I) return id === 'none' ? '🚫' : '✨'; const rows = Math.ceil(I[2] / 8), c = I[1] % 8, r = Math.floor(I[1] / 8); // 만든 3D 물건을 찍은 묶음 그림에서 한 칸
  return `<i class="itI" style="background-image:url('${I[0]}?v=${BUILD.replace(/\D/g, '')}');background-size:800% ${rows * 100}%;background-position:${c / 7 * 100}% ${rows > 1 ? r / (rows - 1) * 100 : 0}%"></i>`; };
function renderRoomBag() { // 대기창 가방: 가진 물건을 누르면 왼쪽 캐릭터에 바로 씌워요
  [...$('rBagSeg').children].forEach(b => { b.classList.toggle('on', b.dataset.c === rBagCat); b.onclick = () => { rBagCat = b.dataset.c; renderRoomBag(); }; });
  const S = SHOP[rBagCat], own = S.list.filter(it => it.id === 'none' || P.owned.includes(it.id));
  $('rBagL').innerHTML = own.map(it => { const on = P[S.key] === it.id, nm = it.id === 'none' ? '안 쓰기' : it.name; return `<button data-i="${it.id}" class="${on ? 'on' : ''}" title="${nm}" aria-label="${nm}${on ? ' (착용 중)' : ''}">${itemIc(it.id)}<small>${nm}</small></button>`; }).join('');
  $('rBagNote').textContent = own.length > 1 ? '' : `아직 가진 ${josa(S.n, '이', '가')} 없어요. 로비의 상점에서 받을 수 있어요.`;
  [...$('rBagL').querySelectorAll('button[data-i]')].forEach(b => b.onclick = () => { if (b.dataset.i !== 'none' && !P.owned.includes(b.dataset.i)) return; P[S.key] = b.dataset.i; if (P.rep) Object.assign(P.rep, { hat: P.hat, gl: P.gl, ti: P.ti }); save(); if (me && phase === 'lobby') setHat(me, P.hat); roomProfile(); renderRoomBag(); renderFriends(); });
}
function openDye() { $('mDye').querySelector('.panel').insertBefore($('sw'), $('mDye').querySelector('.panel p')); $('mDye').classList.remove('hide'); }
function renderSpInfo() { // 고른 캐릭터 설명
  const vs = viewSp(), S = SPECIES[vs], I = SP_INFO[vs] || SP_INFO.alpaca;
  $('spDesc').innerHTML = `<b class="spn">${S.i} ${esc(S.n)}</b><span class="spf">${esc(I.f)}</span><span class="skl"><b>${esc(S.A)}</b><kbd>${keyName(KEYS.skillA)}</kbd> ${esc(I.a)}</span><span class="skl"><b>${esc(S.B)}</b><kbd>${keyName(KEYS.skillB)}</kbd> ${esc(I.b)}</span><small>마비되면 모든 기술과 점프를 못 해요(두더지는 점프만 못 하고 땅속 시간이 절반). 화면의 캐릭터는 스크롤하거나 끌어서 돌려 볼 수 있어요.</small>`;
}
function renderLobby() {
  $('nm').value = P.name;
  P.sp = cleanSp(P.sp);
  $('spk').classList.add('g74');
  $('spk').innerHTML = SP_KEYS.map(k => `<button data-k="${k}" class="${viewSp() === k ? 'on' : ''}${ownSp(k) ? '' : ' lk'}" aria-label="${SPECIES[k].n}" title="${SPECIES[k].n}" aria-pressed="${P.sp === k}">${SP_ICON[k] ? `<img src="${SP_ICON[k]}" alt="">` : `<span>${SPECIES[k].i}</span>`}</button>`).join('') + Array.from({ length: Math.max(0, 28 - SP_KEYS.length) }, () => '<button class="q" disabled aria-label="아직 없는 캐릭터">?</button>').join('');
  renderSpInfo(); renderLevel(); renderBig();
  [...$('spk').querySelectorAll('button[data-k]')].forEach(b => b.onclick = () => pickSp(b.dataset.k)); // 고른 캐릭터가 곧 대표 캐릭터, 없는 캐릭터는 크게보기로만
  $('bots').value = P.bots; $('botsLbl').textContent = `· ${P.bots}마리 (나까지 ${P.bots + 1}마리)`; $('start').textContent = `게임 시작 (${P.bots + 1}마리)`;
  $('sw').innerHTML = `<button data-c="" class="orig ${!P.dye ? 'on' : ''}" aria-label="원래 털색">원래</button>` + PALETTE.filter(c => c !== '#ffffff').map(c => `<button data-c="${c}" style="background:${c}" class="${c === P.dye ? 'on' : ''}" aria-label="색 ${c}"></button>`).join('') + `<label>직접 <input type="color" id="cc" value="${P.dye || '#ffffff'}" aria-label="직접 고른 색"></label>`;
  [...$('sw').querySelectorAll('button')].forEach(b => b.onclick = () => { P.dye = b.dataset.c || null; save(); renderLobby(); roomProfile(); });
  $('cc').oninput = ev => { P.dye = ev.target.value; save(); if (me) me.mesh.mat.color.set(myColor()); };
  $('cc').onchange = () => { renderLobby(); roomProfile(); };
  if (me) { me.mesh.mat.color.set(myColor()); setHat(me, P.hat); }
  { const r = myRep(), S = SPECIES[r.sp] || SPECIES.alpaca; $('repNote').textContent = `대표 캐릭터: ${S.i} ${S.n}${P.rep ? '' : ' (아직 안 정했어요)'}`; }
  renderRank(); renderRoom();
}
function openLobby() {
  peekSp = null; setTimeout(() => { try { questLoad(); if (!ACHV) achLoad(); } catch (e) {} }, 900); // 로비에 오면 퀘스트를 물어 빛나게(1분에 한 번)
  lobbyAng = 0; applyArena(''); af = afNew(); hidReset();
  showIceBtn(false);
  setPhase('lobby'); clearInterval(pickTimer); pickHand = null;
  if (mode === 'host') setTimeout(sendRoster, 50);
  $('hud').classList.add('hide'); $('lobby').classList.remove('hide'); $('friends').classList.remove('hide'); placeFriends();
  if (!ents.length || !me || mode === 'client' || !ents[0].isPlayer) { newPreview(); }
  else if (!me.alive) { me.alive = true; me.fall = null; const s = freeCellNear(me, 11, 6, null); if (s) place(me, s[0], s[1]); me.rx = wx(me.gx); me.rz = wz(me.gy); }
  for (const e of ents) { e.leashBy = e.leashOn = -1; setBubble(e, false); }
  lblFirst.visible = lblCard.visible = false; rope.visible = false; setGold(null); for (const e of ents) e.dance = false;
  fields.O.drop = fields.X.drop = 0;
  me.fx = 0; me.fy = 1;
  lobbyClear(); renderLobby(); boardWant();
}
function newPreview() { // 대기실에서 보여줄 알파카들
  lobbyAng = 0;
  for (const e of ents) scene.remove(e.mesh.root);
  occ.fill(-1); ents = [];
  for (let i = 0; i < 30; i++) {
    const e = { id: i, isPlayer: i === 0, name: i ? BOTS[i - 1] : myName(), gx: 0, gy: 0, size: 1, fx: 0, fy: 1, alive: true, region: 'N', enter: Infinity, sp: i ? (i % 3 ? 'alpaca' : SP_KEYS[i % SP_KEYS.length]) : viewSp(), ride: -1, rider: -1, under: 0, mesh: null, rx: 0, rz: 0, hop: 0, knock: 0, kickT: 0, leashBy: -1, leashOn: -1 };
    e.mesh = makeAlpacaMesh(i ? '#ffffff' : myColor(), e.sp);
    ents.push(e);
    const s = i === 0 ? [11, 6] : freeCellNear(e, Math.floor(Math.random() * W), Math.floor(Math.random() * H), null);
    place(e, s[0], s[1]); e.rx = wx(e.gx); e.rz = wz(e.gy); e.fx = pick([-1, 0, 1]); e.fy = e.fx ? 0 : pick([-1, 1]);
  }
  me = ents[0]; me.fx = 0; me.fy = 1; me.lv = myLv(); me.human = true; me.mesh.mat.color.set(myColor()); setHat(me, P.hat); lobbyClear();
  if (PZ && PZ.ok) { if (pzPos) { setOcc(me, -1); me.gx = pzPos[0]; me.gy = pzPos[1]; me.rx = wx(me.gx); me.rz = wz(me.gy); setOcc(me, me.id); } pzClearSlots(); for (const [id, q] of PZ.others) pzAdd(id, q.info, q.x, q.z, q.d); } // 캐릭터를 바꿔도 광장 사람들과 내 자리는 그대로
}
$('bots').addEventListener('input', ev => { P.bots = Math.max(0, Math.min(PLAYERS - 1, +ev.target.value | 0)); save(); renderRoom(); if (mode === 'host') sendRoster(); });
$('nm').addEventListener('input', ev => { P.name = ev.target.value.slice(0, 10); save(); if (me) me.name = myName(); renderRank(); if (mode === 'host' && roster[0]) { roster[0].name = myName(); sendRoster(); renderRoom(); } else if (mode === 'client' && net) net.send(helloMsg()); });
$('start').onclick = () => {
  if (mode === 'client' || $('start').disabled) return;
  if (!modelsAll && allModelsP) { $('start').textContent = '캐릭터 불러오는 중…'; $('start').disabled = true; allModelsP.then(() => { $('start').disabled = false; $('start').textContent = '게임 시작'; $('start').onclick(); }); return; } // 한 판은 모든 캐릭터가 온 뒤에
  try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); actx.resume && actx.resume(); } catch (e) {}
  newGame();
};
$('cam').onclick = () => { camZoom = 1; if (me && !me.alive) { specE = null; specUI(); return; } camMode = camMode === 'follow' ? 'over' : 'follow'; };
// 탈락 뒤 관전: 살아 있는 알파카를 골라 따라 보기
function specList() { return ents.filter(e => e.alive && e !== me).sort((a, b) => (b.human - a.human) || a.id - b.id); }
function specStep(d) { const L = specList(); if (!L.length) { specE = null; specUI(); return; } const i = specE ? L.indexOf(specE) : -1; specE = L[((i < 0 ? (d > 0 ? -1 : 0) : i) + d + L.length) % L.length]; specUI(); }
let specKey = '';
let specRoamTip = false;
function specUI() {
  const on = !!me && !me.alive && phase !== 'lobby' && phase !== 'result' && phase !== 'intro';
  if (specE && !specE.alive) { const L = specList(); specE = L.length ? L[0] : null; }
  const roam = on && ringOn(me), why = on && !roam ? (hidden === 4 ? 'run' : 'wait') : ''; // 탈락해도 경기장 밖을 다닐 수 있으면 조이스틱·뒤로돌기·눈덩이 버튼을 그대로 보여 줘요
  const key = on + '|' + roam + '|' + why + '|' + (specE ? specE.id + specE.name : '-'); if (key === specKey) return; specKey = key;
  $('specBar').classList.toggle('hide', !on || (roam && !specE)); if (roam && !specE && !specRoamTip && me) { specRoamTip = true; say(me, '조이스틱으로 다니고 ❄️ 로 던져요. 탱크에 타면 💥', 2.6); } if (!on) specRoamTip = false; document.body.classList.toggle('spec', on); document.body.classList.toggle('roam', roam); if (!on) return; // 밖을 다닐 땐 아래 안내 줄을 숨기고(버튼에 가려 잘렸어요) 한 번만 말풍선으로
  $('specName').textContent = specE ? `${specE.name} 따라 보는 중${roam ? ' · 조이스틱을 움직이면 내 캐릭터로 돌아와요' : ''}` : why === 'run' ? '장애물 달리기 중에는 관전만 해요. 끝나면 다시 경기장 밖을 다녀요' : why === 'wait' ? '떨어지는 중이에요. 곧 경기장 밖을 다닐 수 있어요' : roam ? '조이스틱으로 다니고 ❄️ 로 던져요' : '전체 보기 · 알파카를 누르면 따라 봐요';
}
$('snowB').onclick = () => snowGo(); $('revGo').onclick = () => revGo(); $('revNo').onclick = () => revNo();
$('specPrev').onclick = () => specStep(-1); $('specNext').onclick = () => specStep(1); $('specAll').onclick = () => { specE = null; specUI(); };
$('spd').onclick = () => { speed = speed === 1 ? 3 : 1; $('spd').textContent = speed === 1 ? '빠르게 ×3' : '보통 속도'; };
$('quit').onclick = () => { if (mode === 'client') { leaveRoom('방에서 나왔어요'); return; } if (phase !== 'result') quickFinish(); };

// ---------- 입력 ----------
const KEYMAP = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }; // 이동은 방향키(Q·W·E·R은 기술)
const CODEK = { KeyQ: 'q', KeyW: 'w', KeyE: 'e', KeyR: 'r', KeyA: 'a', KeyS: 's', KeyD: 'd', KeyJ: 'j', KeyK: 'k', KeyL: 'l', KeyB: 'b' }; // 한글 입력 상태에서도 키 자리로 읽어요
const normKey = ev => (KEYMAP[ev.key] || ev.key === ' ' || ev.key === 'Shift') ? ev.key : (CODEK[ev.code] || ev.key);
addEventListener('keydown', ev0 => {
  if (ev0.target && ev0.target.tagName === 'INPUT') return;
  const ev = { key: normKey(ev0), preventDefault: () => ev0.preventDefault() };
  if (ev.key === 'Shift') shiftHeld = true;
  if (KEYMAP[ev.key]) { keys.add(ev.key); keyOrder = ev.key; ev.preventDefault(); }
  { const code = ev0.key === ' ' ? 'Space' : ev0.code; let hit = ''; for (const a in KEYS) if (KEYS[a] === code) hit = a; // 단축키(환경설정에서 바꿔요): 스페이스 점프, Q·W 스킬, R 뒤로 돌기
    if (hit) { if (code === 'Space' && document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); doKey(KEY_ACT[hit]); ev.preventDefault(); }
    const dm = /^Digit([1-6])$/.exec(ev0.code || ''); if (dm && (!document.activeElement || document.activeElement === document.body || document.activeElement.tagName === 'BUTTON')) sendEmo(emoSlotK(+dm[1])); }
});
let keyOrder = null;
var KEY_DEF = { jump: 'Space', skillA: 'KeyQ', skillB: 'KeyW', turn: 'KeyR' }, KEY_ACT = { jump: 'jump', skillA: 'kick', skillB: 'spit', turn: 'turn' }, KEY_ST = 'aoxKeys2'; // 12-24 jeong: 스페이스 점프, Q 첫째 스킬, W 둘째 스킬, R 뒤로 돌기(예전 저장값은 안 써요)
function keyLoad() { const m = Object.assign({}, KEY_DEF); try { const o = JSON.parse(localStorage.getItem(KEY_ST) || 'null'); if (o && typeof o === 'object') for (const k in KEY_DEF) if (typeof o[k] === 'string' && /^(Key[A-Z]|Space)$/.test(o[k])) m[k] = o[k]; } catch (e) {} const seen = new Set(); for (const k in m) { if (seen.has(m[k])) return Object.assign({}, KEY_DEF); seen.add(m[k]); } return m; }
var KEYS = keyLoad();
var keyName = c => c === 'Space' ? '스페이스' : /^Key[A-Z]$/.test(c) ? c.slice(3) : c;
function keySet(a, code) { if (!KEY_DEF[a] || !/^(Key[A-Z]|Space)$/.test(code)) return false; for (const b in KEYS) if (b !== a && KEYS[b] === code) KEYS[b] = KEYS[a]; KEYS[a] = code; try { localStorage.setItem(KEY_ST, JSON.stringify(KEYS)); } catch (e) {} keyLabels(); return true; } // 이미 쓰는 키면 서로 바꿔요
function keyReset() { KEYS = Object.assign({}, KEY_DEF); try { localStorage.removeItem(KEY_ST); } catch (e) {} keyLabels(); }
function doKey(kind) { if (phase === 'lobby') { if (kind === 'turn') pzTurn(); else pzAct(kind); } else act(kind); }
function pzTurn() { if (phase !== 'lobby' || !me || !pzOn() || pzBusy()) return; me.fx = -me.fx; me.fy = -me.fy; if (!me.fx && !me.fy) me.fy = 1; if (PZ) PZ.move(me.gx, me.gy, Math.atan2(me.fx, me.fy), me.pzY || 0); }
function keyLabels() { // PC 버튼 글자, 게임 안 안내
  const S = SPECIES[(me && me.sp) || P.sp] || SPECIES.alpaca;
  for (const [a, n] of [['skillA', S.A], ['skillB', S.B], ['jump', '점프']]) { const b = document.querySelector('#pcAct [data-a="' + a + '"]'); if (b) { b.querySelector('b').textContent = n; b.querySelector('kbd').textContent = keyName(KEYS[a]); b.setAttribute('aria-label', n + ' (' + keyName(KEYS[a]) + ')'); } }
  try { setKeysHint(); } catch (e) {}
}
addEventListener('keyup', ev => { keys.delete(normKey(ev)); if (ev.key === 'Shift') shiftHeld = false; if (ev.key === ' ' && !(ev.target && ev.target.tagName === 'INPUT')) ev.preventDefault(); });
addEventListener('blur', () => { keys.clear(); shiftHeld = false; });
let padTurn = false, shiftHeld = false, padDir = null, touch = matchMedia('(pointer:coarse)').matches;
function showTouch() { touch = true; { const pa = $('pcAct'); if (pa) pa.classList.add('hide'); } $('joy').classList.remove('hide'); $('kick').classList.remove('hide'); $('spit').classList.remove('hide'); $('jumpB').classList.remove('hide'); $('turnB').classList.remove('hide'); $('keys').classList.add('hide'); }
if (touch) showTouch();
addEventListener('touchstart', () => { if (!touch) showTouch(); }, { once: true, passive: true });
// 화면 조이스틱: 손가락을 민 쪽(가로·세로 중 큰 쪽)으로 한 칸씩 계속 이동 (게임 안, 그리고 폰 로비 광장에서 같은 조작)
for (const [joy, knob] of [[$('joy'), $('knob')], [$('pzJoy'), $('pzJoy') && $('pzJoy').querySelector('.knob')]]) { if (!joy || !knob) continue; let pid = null;
  const setKnob = (x, y) => { knob.style.transform = `translate(${x}px,${y}px)`; };
  const moveTo = ev => {
    const r = joy.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    let dx = ev.clientX - cx, dy = ev.clientY - cy; const len = Math.hypot(dx, dy), max = r.width * 0.36;
    if (len > max) { dx *= max / len; dy *= max / len; }
    setKnob(dx, dy);
    padDir = len < 12 ? null : Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)];
    padTurn = len < max * 0.6 && !(me && !me.alive && me.ox != null); knob.style.background = padDir && padTurn ? '#ffe08a' : '';
  };
  const end = ev => { if (ev.pointerId !== pid) return; pid = null; padDir = null; padTurn = false; setKnob(0, 0); knob.style.background = ''; };
  joy.addEventListener('pointerdown', ev => { ev.preventDefault(); pid = ev.pointerId; try { joy.setPointerCapture(pid); } catch (e) {} if (me && !me.alive && specE && ringOn(me)) { specE = null; specUI(); } moveTo(ev); }); // 탈락한 뒤 남을 따라 보다가 조이스틱을 잡으면 내 캐릭터로
  joy.addEventListener('pointermove', ev => { if (ev.pointerId === pid) { ev.preventDefault(); moveTo(ev); } });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) joy.addEventListener(t, end);
}
$('kick').addEventListener('pointerdown', ev => { ev.preventDefault(); act('kick'); });
$('spit').addEventListener('pointerdown', ev => { ev.preventDefault(); act('spit'); });
$('jumpB').addEventListener('pointerdown', ev => { ev.preventDefault(); act('jump'); });
$('turnB').addEventListener('pointerdown', ev => { ev.preventDefault(); act('turn'); });
// 가로 전체화면: 주소창 없이 게임 화면만
async function goFull() {
  const d = document, el = d.documentElement, on = d.fullscreenElement || d.webkitFullscreenElement;
  try {
    if (on) { await (d.exitFullscreen || d.webkitExitFullscreen).call(d); return; }
    const rq = el.requestFullscreen || el.webkitRequestFullscreen; if (!rq) throw new Error('no');
    await rq.call(el); try { await screen.orientation.lock('landscape'); } catch (e) {}
  } catch (e) {
    const msg = /iPhone|iPod/.test(navigator.userAgent) ? '아이폰은 버튼으로 전체화면을 켤 수 없어요. 사파리에서 공유 → 홈 화면에 추가로 연 다음 폰을 가로로 돌려 주세요.' : inClaude ? '이 페이지 안에서는 전체화면을 켤 수 없어요. 게임 웹사이트에서 해 주세요.' : '이 브라우저는 전체화면을 막고 있어요. 폰을 가로로 돌려서 해 주세요.';
    if (phase === 'lobby') { $('fsNote').textContent = msg; $('fsNote').classList.remove('hide'); } else banner(msg, 3);
  }
}
function fsLabel() { const on = document.fullscreenElement || document.webkitFullscreenElement; $('fsBtn').textContent = on ? '전체화면 끄기' : '📺 가로 전체화면으로 하기'; $('fsBtn2').textContent = on ? '전체화면 끄기' : '전체화면'; }
$('fsBtn').onclick = goFull; $('fsBtn2').onclick = goFull;
document.addEventListener('fullscreenchange', fsLabel); document.addEventListener('webkitfullscreenchange', fsLabel);
$('emoBtn').addEventListener('click', ev => { ev.preventDefault(); $('emoBar').classList.toggle('hide'); });
$('emoBar').innerHTML = EMOS.map((x, i) => x ? `<button data-k="${i}" aria-label="${x.n}">${x.e}<small>${x.n}</small></button>` : '').join('');
[...$('emoBar').children].forEach(b => b.addEventListener('click', ev => { ev.preventDefault(); sendEmo(+b.dataset.k); }));
// 숫자 1~5 단축키마다 고른 이모지(환경설정에서 바꿔요)
const EMO_DEF = [1, 2, 3, 4, 5, 6];
function emoSlots() { try { const a = JSON.parse(localStorage.getItem('aoxEmoKeys') || 'null'); if (Array.isArray(a) && (a.length === 5 || a.length === 6)) return EMO_DEF.map((d, i) => EMOS[a[i] | 0] ? a[i] | 0 : d); } catch (e) {} return EMO_DEF.slice(); } // 예전 5칸은 그대로, 6번만 채워요
function emoSlotK(n) { return emoSlots()[n - 1] || n; }
function emoBarBuild() { const s = emoSlots(); $('emoBar').innerHTML = s.map((k, i) => `<button data-k="${k}" aria-label="${EMOS[k].n}">${EMOS[k].e}<small>${i + 1} ${EMOS[k].n}</small></button>`).join(''); [...$('emoBar').children].forEach(b => b.addEventListener('click', ev => { ev.preventDefault(); sendEmo(+b.dataset.k); })); }
let emoHeld = 0;
function emoRowBuild() { const el = $('emoSl'); if (!el) return; const s = emoSlots(); el.innerHTML = s.map((k, i) => `<button data-i="${i}" aria-label="${i + 1}번 ${EMOS[k].n}" title="${i + 1}번 ${EMOS[k].n}">${EMOS[k].e}<i>${i + 1}</i></button>`).join(''); el.classList.toggle('pick', !!emoHeld);
  [...el.children].forEach(b => b.onclick = ev => { ev.preventDefault(); const i = +b.dataset.i; if (emoHeld) { const k = emoHeld; emoHeld = 0; emoSet(i, k); emoPopBuild(); } else sendEmo(emoSlots()[i]); }); }
function emoPopBuild() { const el = $('emoAllL'); if (!el) return; el.innerHTML = EMOS.map((x, k) => x ? `<button data-k="${k}" class="${emoHeld === k ? 'on' : ''}" aria-label="${x.n}" title="${x.n}">${x.e}</button>` : '').join('');
  [...el.children].forEach(b => { const k = +b.dataset.k; let st = null, gh = null;
    const over = (x, y) => { const t = document.elementFromPoint(x, y); return t && t.closest ? t.closest('#emoSl button') : null; };
    b.addEventListener('pointerdown', ev => { ev.preventDefault(); st = { x: ev.clientX, y: ev.clientY, mv: false }; try { b.setPointerCapture(ev.pointerId); } catch (e) {} });
    b.addEventListener('pointermove', ev => { if (!st) return; if (!st.mv && Math.hypot(ev.clientX - st.x, ev.clientY - st.y) > 8) { st.mv = true; gh = document.createElement('div'); gh.className = 'emoGhost'; gh.textContent = EMOS[k].e; document.body.append(gh); }
      if (gh) { gh.style.left = ev.clientX + 'px'; gh.style.top = ev.clientY + 'px'; for (const s of document.querySelectorAll('#emoSl button')) s.classList.toggle('over', s === over(ev.clientX, ev.clientY)); } });
    const end = ev => { if (!st) return; const mv = st.mv; st = null; if (gh) { gh.remove(); gh = null; } for (const s of document.querySelectorAll('#emoSl button')) s.classList.remove('over');
      if (mv) { const t = ev && over(ev.clientX, ev.clientY); if (t) { emoHeld = 0; emoSet(+t.dataset.i, k); emoPopBuild(); } } else { emoHeld = emoHeld === k ? 0 : k; emoPopBuild(); emoRowBuild(); } };
    b.addEventListener('pointerup', end); b.addEventListener('pointercancel', () => { st = null; if (gh) { gh.remove(); gh = null; } }); }); }
function emoSet(slot, k) { const s = emoSlots(); if (slot >= 0 && slot < 6 && EMOS[k]) { s[slot] = k; try { localStorage.setItem('aoxEmoKeys', JSON.stringify(s)); } catch (e) {} emoBarBuild(); emoRowBuild(); } }
emoBarBuild();
function turnOnly() { return padDir ? padTurn : shiftHeld; }
let drvLock = null; function heldDir() { const d = heldDir0(), t = drvTank(); if (t) drvLock = [t.fx, t.fy]; else if (!d || !me || me.alive || me.ox == null) drvLock = null; const f = t ? [t.fx, t.fy] : drvLock; return d && f ? [(-f[1] * d[0] - f[0] * d[1]) || 0, (f[0] * d[0] - f[1] * d[1]) || 0] : d; } // 내린 뒤에도 손을 떼기 전까진 같은 방향으로(뒤로 계속 누르면 탱크에서 멀어져요) // 탱크 운전자 시점에선 화면 위 = 탱크 앞(대포 쪽), 화면 아래 = 뒤로 내리기, 좌우 = 화면에 보이는 좌우
function drvTank() { return me && !me.alive && me.tank != null && tanks[me.tank] && phase !== 'lobby' && !podium && !specE ? tanks[me.tank] : null; } // 내가 탄 탱크(운전자 시점)
function heldDir0() {
  if (padDir) return padDir;
  if (keyOrder && keys.has(keyOrder)) return KEYMAP[keyOrder];
  for (const k of keys) if (KEYMAP[k]) return KEYMAP[k];
  return null;
}

// ---------- 메인 루프 ----------
let lobBvH = 0;
function bigRect() { // 보이는 크게보기 칸(로비 또는 방 창)
  if (phase !== 'lobby') return null;
  if (!$('mShop').classList.contains('hide') || !$('mBag').classList.contains('hide')) { const r = $(!$('mShop').classList.contains('hide') ? 'shopBig' : 'bagBig').getBoundingClientRect(); return r.width > 20 && r.height > 20 ? r : null; }
  const el = !$('mRoom').classList.contains('hide') && $('mRoom').classList.contains('step2') ? $('bigView2') : $('mRoom').classList.contains('hide') ? $('bigView') : null;
  if (!el) return null; const r = el.getBoundingClientRect(); return r.width > 20 && r.height > 20 ? r : null;
}
let lobFreeT = -1, lobFreeV = null;
function lobFree(bv) { // 로비 가까이 보기: 채팅 칸(글자판이 올라오면 그 위까지)을 뺀 남은 칸의 가운데에 내 캐릭터가 오게
  const now = performance.now(); if (now - lobFreeT < 150 && lobFreeV) return lobFreeV; lobFreeT = now;
  const cx = bv.left + bv.width / 2, cy = bv.top + bv.height / 2, dk = $('lbDock'); let r = dk && dk.offsetParent !== null ? dk.getBoundingClientRect() : null;
  const head = 150, half = 70; // 캐릭터와 머리 위 이름표가 차지하는 대략의 크기(px)
  if (!r || r.width < 10 || r.bottom < cy - head || r.top > cy + 60 || r.right < cx - half || r.left > cx + half) return (lobFreeV = [cx, cy]);
  const vv = window.visualViewport, vb = vv ? vv.offsetTop + vv.height : innerHeight, top = Math.max(bv.top, 0), bot = Math.min(bv.bottom, vb);
  const upH = r.top - top, leftW = r.left - bv.left; let out;
  if (upH >= 200 || upH >= leftW * 0.9) out = [cx, top + Math.max(head, upH * 0.62)]; // 채팅 위쪽 칸(이름표 자리 때문에 조금 아래로)
  else out = [bv.left + leftW / 2, Math.min(cy, bot - 60)];                            // 채팅 왼쪽 칸
  return (lobFreeV = out);
}
let lobbyCovT = -1, lobbyCovV = false;
function lobbyHide(e) { // 상점·가방이 열리면 내 캐릭터만, 로비에선 카메라와 내 캐릭터 사이·바로 옆에 선 캐릭터는 안 보이게
  if (!me) return false;
  const now = performance.now(); if (now - lobbyCovT > 100) { lobbyCovT = now; lobbyCovV = !$('mShop').classList.contains('hide') || !$('mBag').classList.contains('hide'); }
  if (lobbyCovV) return true;
  return false;
}
function lobbyFade(e) { // 로비: 카메라와 내 캐릭터 사이에 바짝 선 캐릭터만 반투명(숨기지 않아요)
  if (!me || lobView === 'all') return false;
  const mx = me.rx, mz = me.rz, dx = e.rx - mx, dz = e.rz - mz;
  const cx = camera.position.x - mx, cz = camera.position.z - mz, L2 = cx * cx + cz * cz; if (L2 < 1e-6) return false;
  const t = (dx * cx + dz * cz) / L2; if (t <= 0.02) return false;
  const px = dx - cx * Math.min(t, 1), pz = dz - cz * Math.min(t, 1); return t <= 1.05 && px * px + pz * pz < 0.7 * 0.7 && dx * dx + dz * dz < 3.2 * 3.2;
}
function setFade(ms, on) { if (!!ms.faded === on || !ms.mat) return; ms.faded = on; const m = ms.mat; if (on) { if (m.__op == null) { m.__op = m.opacity; m.__tr = m.transparent; } m.transparent = true; m.opacity = 0.35; m.depthWrite = false; } else if (m.__op != null) { m.opacity = m.__op; m.transparent = m.__tr; m.depthWrite = true; } m.needsUpdate = true; } // 몸만 반투명(모자 등은 같은 재질을 함께 써서 그대로)
function lobbyClear() { // 로비에 들어올 때: 내 캐릭터 앞(카메라 쪽)과 바로 옆 칸에 선 캐릭터는 다른 빈 자리로 비켜요
  if (!me || mode === 'client') return;
  for (const e of ents) { if (e === me || !e.alive) continue; const dx = e.gx - me.gx, dy = e.gy - me.gy; if ((Math.abs(dx) <= 1 && Math.abs(dy) <= 1) || (Math.abs(dx) <= 1 && dy > 0)) { for (let k = 0; k < 20; k++) { const s = freeCellNear(e, Math.floor(Math.random() * W), Math.floor(Math.random() * H), null); if (s && !(Math.abs(s[0] - me.gx) <= 2 && s[1] >= me.gy - 1)) { place(e, s[0], s[1]); e.rx = wx(e.gx); e.rz = wz(e.gy); break; } } } }
}
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
let last = performance.now();
const camPos = new THREE.Vector3(0, 20, 20), camLook = new THREE.Vector3(), camLookS = new THREE.Vector3();
// ---------- 광장: Cloudflare 주소에서 열면 로비 배경에서 접속한 사람들이 같이 돌아다녀요(주소가 없거나 끊기면 지금 로비 그대로) ----------
let PZ = null, pzRooms = [], pzRoomKey = '', pzPos = null;
const CF_HOME = 'https://alpaca-ox-quiz.mdr5234.workers.dev'; // jeong의 Cloudflare 무료 주소
const CF_BASE = () => /\.workers\.dev$/.test(location.hostname) ? location.origin : NET_TAG || /\.github\.io$/.test(location.hostname) ? CF_HOME : ''; // 시험판은 깃허브에서 열어도 같은 광장·중계로
const PZ_URL = () => window.__oxPlazaUrl !== undefined ? window.__oxPlazaUrl : CF_BASE();
const pzOn = () => !!(PZ && PZ.ok);
const pzBusy = () => !$('lbPop').classList.contains('hide') || document.activeElement === $('chatIn') || !$('mShop').classList.contains('hide') || !$('mBag').classList.contains('hide') || !$('mRoom').classList.contains('hide') || !$('mSet').classList.contains('hide');
function pzMe() { return { n: myName(), sp: cleanSp(P.sp), c: myColor(), h: P.hat, g: P.gl, t: P.ti, lv: myLv(), u: P.uid || '', ak: acctNick(), tt: P.tt || '' }; } // u: 도배 정지를 새로고침해도 이어 가려고(서버는 다른 사람에게 안 보내요)
function pzWant() {
  const want = phase === 'lobby' && !inClaude && !!PZ_URL() && !!window.AoxPlaza && !!me;
  if (want && !PZ) {
    if (pzPos) { setOcc(me, -1); me.gx = pzPos[0]; me.gy = pzPos[1]; me.rx = wx(me.gx); me.rz = wz(me.gy); setOcc(me, me.id); } else { const sx = Math.max(1, Math.min(W - 2, 11 + Math.round((Math.random() - 0.5) * 8))), sy = Math.max(1, Math.min(H - 2, 6 + Math.round((Math.random() - 0.5) * 6))); setOcc(me, -1); me.gx = sx; me.gy = sy; me.rx = wx(sx); me.rz = wz(sy); setOcc(me, me.id); } // 광장에서는 사람마다 다른 자리에서 시작
    try {
      PZ = window.AoxPlaza.connect({ url: PZ_URL(), ns: 'aox1' + NET_TAG, me: pzMe(), x: me.gx, z: me.gy, d: Math.atan2(me.fx, me.fy), on: {
        add: (id, info, x, z, d, y) => pzAdd(id, info, x, z, d, y), move: (id, x, z, d, y) => pzMove(id, x, z, d, false, y), act: (id, k) => pzActOf(pzSlot(id), k), obj: (i, hp, up, by, x, z) => pzObjSet(i, hp, up, by, x, z), ball: (x, z, vx, vz, by, air, goal) => pzBallSet(x, z, vx, vz, false, air, goal), frq: () => frSync(true), fix: (x, z) => pzFix(x, z), emo: (id, k) => { const e = pzSlot(id), n = parseInt(k, 10); if (e && phase === 'lobby' && EMOS[n]) { e.emoK = n; e.emoT = 3; } }, quota: (p, full) => pzQuota(p, full), gone: id => pzGone(id), chat: (id, t, n) => { const e = pzSlot(id); chatAdd(n || (e && e.name) || '광장 친구', cleanChat(t)); chatSay(e, cleanChat(t)); }, chatMine: t => { chatAdd(myName(), cleanChat(t)); chatSay(me, cleanChat(t)); }, chatWarn: (w, mu) => { if (w === 'mute' && mu) muteSet(+mu); }, chatWarn: w => chatAdd('알림', w === 'fast' ? '조금 천천히 보내 주세요.' : w === 'many' ? '너무 자주 보냈어요. 잠깐 쉬었다 보내 주세요.' : '같은 말은 그만 보내 주세요.'),
        rooms: list => { pzRooms = Array.isArray(list) ? list.slice(0, 40) : []; renderRoomList(); }, welcome: (id, rooms, objs) => { pzRooms = Array.isArray(rooms) ? rooms.slice(0, 40) : []; pzRoomKey = ''; renderRoomList(); pzObjsBuild(objs); if (PZ && PZ.ball) pzBallSet(PZ.ball.x, PZ.ball.z, PZ.ball.vx, PZ.ball.vz, true, 0, PZ.ball.goal, true); },
        status: st => { if (st === 'open') pzClearSlots(); if (st === 'closed') { pzRooms = []; renderRoomList(); } if (st === 'quota') pzQuota(100, true); } } });
    } catch (e) { PZ = null; }
  }
  if (!want && PZ) { try { PZ.close(); } catch (e) {} PZ = null; pzRooms = []; pzRoomKey = ''; pzObjsBuild([]); if (pzB && pzB.g) pzB.g.visible = false; if (pzGoals) pzGoals.visible = false; pzFxClear(); me.pzY = 0; for (const e of ents) if (e.pz) pzFree(e); }
}
function pzClearSlots() { for (const e of ents) if (e !== me && !e.pz) { setOcc(e, -1); } } // 광장이 켜지면 꾸밈용 AI는 비켜요
function pzSlot(id) { return ents.find(e => e.pz === id); }
function pzAdd(id, info, x, z, d, y) {
  if (phase !== 'lobby' || !info) return;
  let e = pzSlot(id) || ents.find(q => q !== me && !q.pz); if (!e) return;
  const sp = cleanSp(info.sp), col = cleanColor(info.c);
  if (e.sp !== sp || !e.pz) { scene.remove(e.mesh.root); e.sp = sp; e.mesh = makeAlpacaMesh(col, sp); }
  else e.mesh.mat.color.set(col);
  setOcc(e, -1); e.pz = id; e.name = cleanName(info.n); e.lv = cleanLv(info.lv); e.ak = cleanAk(info.ak); e.tt = cleanTt(info.tt); e.human = true; e.gl = cleanGl(info.g); e.ti = cleanTi(info.t); setHat(e, cleanHat(info.h));
  pzMove(id, x, z, d, true, y);
}
function pzMove(id, x, z, d, snap, y) {
  const e = pzSlot(id); if (!e) return; e.pzY = Math.max(0, Math.min(2, +y || 0)); // 얼음 위에 올라탄 높이
  e.gx = Math.max(0, Math.min(W - 1, Math.round(+x || 0))); e.gy = Math.max(0, Math.min(H - 1, Math.round(+z || 0)));
  const a = +d || 0; e.fx = Math.round(Math.sin(a)); e.fy = Math.round(Math.cos(a)); if (!e.fx && !e.fy) e.fy = 1;
  if (snap) { e.rx = wx(e.gx); e.rz = wz(e.gy); }
}
function pzFix(x, z) { if (!me || phase !== 'lobby') return; const nx = Math.max(0, Math.min(W - 1, Math.round(+x || 0))), ny = Math.max(0, Math.min(H - 1, Math.round(+z || 0))); setOcc(me, -1); me.gx = nx; me.gy = ny; setOcc(me, me.id); if (Math.hypot(wx(nx) - me.rx, wz(ny) - me.rz) > 2.5) { me.rx = wx(nx); me.rz = wz(ny); } } // 서버가 겹친 자리를 고쳐 줬어요
function pzGone(id) { const e = pzSlot(id); if (e) pzFree(e); }
function pzFree(e) { e.ak = ''; e.tt = ''; e.pz = null; e.human = false; e.pzY = 0; e.name = BOTS[(e.id - 1 + BOTS.length) % BOTS.length]; } // 빈 자리는 광장이 켜져 있으면 안 보여요
// 광장 보물상자·얼음: 자리와 남은 횟수는 서버가 정하고(모두 같은 화면), 여기서는 새 소품 모델로 그리기만 해요
const PZ_ICE_H = 0.5; let pzObjs = [];
const pzObjAt = (x, y) => pzObjs.find(o => o.x === x && o.z === y);
const pzManAt = (x, y) => ents.some(e => e !== me && e.pz && e.gx === x && e.gy === y); // 광장의 다른 사람
const pzBallAt = (x, y) => !!pzB && Math.abs(pzB.x - x) < 0.6 && Math.abs(pzB.z - y) < 0.6;
const pzCanStep = (x, y) => { if (pzManAt(x, y) || pzSnowAt(x, y) || goalCell(x, y)) return false; if (pzBallAt(x, y) && !me.jump) { const bx = x + (x - me.gx), by = y + (y - me.gy), ob = pzObjAt(bx, by); if (bx < 0 || by < 0 || bx >= W || by >= H || pzManAt(bx, by) || (ob && ob.up)) return false; } const o = pzObjAt(x, y); if (!o) return true; if (o.k === 'box') return false; return !o.up || !!me.jump || (me.pzY || 0) > 0; }; // 사람이 선 칸, 밀 수 없는 공, 상자는 못 지나가요, 얼음은 점프로 올라타요 // 상자는 못 지나가요, 얼음은 점프로 올라타요(부서지면 그냥 땅)
function pzHitTarget() { let best = null, bd = 9; for (const o of pzObjs) { if (!o.up) continue; const d = Math.hypot(o.x - me.gx, o.z - me.gy); if (d <= 2 && d < bd) { bd = d; best = o; } } return best; }
function pzCamDir(d) { // 조이스틱·방향키는 화면 기준(위 = 화면 안쪽): 카메라를 돌려도 같은 쪽으로 걸어요
  if (!d) return d; const a = lobbyAng + lobBase(), wxv = Math.cos(a) * d[0] + Math.sin(a) * d[1], wzv = -Math.sin(a) * d[0] + Math.cos(a) * d[1];
  return Math.abs(wxv) >= Math.abs(wzv) ? [Math.sign(wxv), 0] : [0, Math.sign(wzv)];
}
function pzBtnNames() { // 광장 버튼: 고른 캐릭터의 기술 이름(늑대면 물어뜯기·공포), 캐릭터를 바꾸면 바로
  const S = SPECIES[cleanSp((me && me.sp) || P.sp)] || SPECIES.alpaca;
  for (const [id, h, n] of [['pzKick', S.Al, S.A], ['pzSpit', S.Bl, S.B]]) { const b = $(id); if (b && b.dataset.n !== n) { b.dataset.n = n; b.innerHTML = h; b.setAttribute('aria-label', n); } }
}
function pzActOf(e, k) { // 다른 사람의 점프·스킬을 내 화면에서도
  if (!e || phase !== 'lobby') return;
  if (k === 'jump') { if (!e.jump) e.jump = { fx: e.rx, fz: e.rz, t: 0, d: 0.5, h: 0.9, lob: 1 }; e.jc = (e.jc || 0) + 1; }
  else if (k === 'kick' || k === 'push' || k === 'skill' || k === 'dash') { e.kickT = 0.35; e.kc = (e.kc || 0) + 1; pzFx(e, 'kick'); }
  else if (k === 'spit') { e.sc = (e.sc || 0) + 1; e.hop = 1; bLabel(e); pzFx(e, 'spit'); }
}
// ---------- 광장(로비) 기술 효과: 퀴즈 판과 같은 효과를 로비에서도 ----------
// 광장은 사람마다 자기 자리를 서버에 보내요. 그래서 기술을 쓴 사람과 보는 사람 모두 같은 계산을 하고, 맞은 사람이 "나"면 내가 직접 밀리거나 묶여요(서버가 그 자리를 다른 사람에게 알려요).
// 로비에는 탈락이 없어요: 밀려도 빈칸까지만, 땅속·올라타기·등껍질은 끝나면 그 자리로 돌아와요.
const PZ_SNOW_T = 8, PZ_PUD_T = 10; let pzSnows = [];
const pzLive = e => e && (e === me || e.pz) && !e.lunder && !(e.shell > 0);
function pzWho(x, y, not) { for (const e of ents) if (e !== not && (e === me || e.pz) && e.gx === x && e.gy === y) return e; return null; }
const pzSnowAt = (x, y) => pzSnows.some(s => s.x === x && s.y === y);
function pzLine(e, n, all) { const out = []; for (let k = 1; k <= n; k++) { const x = e.gx + e.fx * k, y = e.gy + e.fy * k; if (x < 0 || y < 0 || x >= W || y >= H) break; if (pzSnowAt(x, y)) break; const o = pzObjAt(x, y); if (o && (o.k === 'box' || o.up)) break; const t = pzWho(x, y, e); if (t) { out.push(t); if (!all) break; } } return out; }
function pzRing(e) { const out = []; for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) { if (!dx && !dy) continue; const t = pzWho(e.gx + dx, e.gy + dy, e); if (t) out.push(t); } return out; }
function pzFx(e, kind) { // e 가 kind(kick = 기술1, spit = 기술2)를 썼을 때
  if (!e || phase !== 'lobby') return; const sp = e.sp, b = bsp(sp), F = [e.fx, e.fy], fr = () => pzLine(e, 1), HT = [];
  const add = (list, o) => { for (const t of list) if (t) HT.push(Object.assign({ t }, o)); };
  if (kind === 'kick') {
    { const dirs = sp === 'alpaca' || sp === 'camel' ? [[-e.fx, -e.fy]] : sp === 'bird' ? [[e.fy, -e.fx], [-e.fy, e.fx]] : b === 'mole' || sp === 'lizard' || sp === 'snake' || sp === 'bichon' ? [] : [F]; // 미는 쪽 바로 앞 눈사람은 부서지고, 부순 캐릭터는 3초 얼어요(만든 펭귄도 같아요)
      for (const [dx, dy] of dirs) { const i = pzSnows.findIndex(s => s.x === e.gx + dx && s.y === e.gy + dy); if (i < 0) continue; const s = pzSnows[i]; scene.remove(s.g); pzSnows.splice(i, 1); try { snowBurst(wx(s.x), wz(s.y)); } catch (er) {} beep(900, 0.18, 'triangle', 0.05, 300);
        e.frozen = true; e.snowIce = SNOW_ICE; e.knock = 0.3; if (e === me) banner(`눈사람을 부쉈어요!<br>${SNOW_ICE}초 동안 몸이 얼었어요`, 1.4); } }
    if (b === 'mole') { if (e.lunder) pzUp(e); else { e.lunder = 3; e.kickT = 0.35; } return; }
    if (sp === 'lizard' || sp === 'snake') { const t = fr()[0]; if (t && !t.lride && !(t.shell > 0)) { e.lride = t; e.lrideT = 3; if (t === me) banner(`${esc(e.name)}이(가) 내 위에 올라탔어요!`, 1.2); } return; }
    if (b === 'bichon' && sp === 'bichon') { const x = e.gx - e.fx, y = e.gy - e.fy; if (x >= 0 && y >= 0 && x < W && y < H) { const mine = [...puddles].filter(([, p]) => p.o === e.id); if (mine.length >= 3) puddles.delete(mine[0][0]); puddles.set(y * W + x, { o: e.id, x, y, t: PZ_PUD_T }); } return; }
    if (sp === 'alpaca' || sp === 'camel') { add(pzLine({ gx: e.gx, gy: e.gy, fx: -e.fx, fy: -e.fy }, 1), { push: [-e.fx, -e.fy, 2], how: '뒷발차기' }); }
    else if (sp === 'bird') { add(pzLine({ gx: e.gx, gy: e.gy, fx: e.fy, fy: -e.fx }, 1), { push: [e.fy, -e.fx, 1], how: '날개치기' }); add(pzLine({ gx: e.gx, gy: e.gy, fx: -e.fy, fy: e.fx }, 1), { push: [-e.fy, e.fx, 1], how: '날개치기' }); }
    else if (sp === 'kangaroo') add(fr(), { push: [F[0], F[1], 2], how: '꼬리 발차기' });
    else if (sp === 'squirrel') { add(fr(), { push: [F[0], F[1], 1], ban: SQ_BAN, how: '점프 박치기' }); if (!e.jump) e.jump = { fx: e.rx, fz: e.rz, t: 0, d: 0.4, h: 0.7 }; }
    else add(fr(), { push: [F[0], F[1], 1], how: (SPECIES[sp] || SPECIES.alpaca).A });
  } else {
    const BN = (SPECIES[sp] || SPECIES.alpaca).B;
    if (b === 'mole' && sp === 'mole') { if (e.lunder) pzUp(e); return; }
    if (sp === 'turtle') { e.shell = SHELL_T; e.spitT = e.spitD = 0.4; return; }
    if (sp === 'penguin') { const x = e.gx + e.fx, y = e.gy + e.fy; if (x >= 0 && y >= 0 && x < W && y < H && !pzWho(x, y) && !pzObjAt(x, y) && !pzSnowAt(x, y) && !pzBallAt(x, y)) { const g = snowmanObj(); g.position.set(wx(x), 0, wz(y)); pzSnows.push({ x, y, t: PZ_SNOW_T, g }); } return; }
    if (sp === 'alpaca' || sp === 'camel' || sp === 'lizard') add(pzLine(e, SPIT_RANGE), { ban: SPIT_BAN, slow: sp === 'lizard' ? SPIT_BAN : 0, how: BN });
    else if (sp === 'cat') add(pzRing(e), { ban: SPIT_BAN, how: BN });
    else if (sp === 'bichon') add(pzLine(e, SPIT_RANGE, true), { ban: SPIT_BAN, how: BN });
    else if (sp === 'bird' || sp === 'rabbit') add(fr(), { ban: SPIT_BAN, how: BN });
    else if (sp === 'fox') add(pzLine(e, SPIT_RANGE), { lure: LURE_T, ban: LURE_T, how: BN });
    else if (sp === 'wolf') add(pzLine(e, SPIT_RANGE, true), { stun: FEAR_T, ban: FEAR_T, fear: 1, how: BN });
    else if (sp === 'squirrel') add(pzRing(e), { stun: DANCE_T, ban: DANCE_T, charm: 1, how: BN });
    else if (sp === 'kangaroo') add(fr(), { stun: PUNCH_STUN, stars: 1, how: BN });
    else if (sp === 'snake') add(fr(), { slow: POISON_T, poison: 1, how: BN });
  }
  for (const h of HT) { const t = h.t; if (!pzLive(t)) { if (t) t.knock = 0.2; continue; }
    t.knock = 0.3; if (h.stars) t.stars = h.stun; if (h.charm) t.charm = h.stun; if (h.fear) t.feared = h.stun; if (h.poison) t.poison = h.slow; if (h.ban) { t.spitBan = Math.max(t.spitBan || 0, h.ban); t.banBy = h.how; } if (h.stun) t.stun = Math.max(t.stun || 0, h.stun); if (h.slow) t.slow = Math.max(t.slow || 0, h.slow);
    if (t.lride) { t.lride = null; t.lrideT = 0; }
    if (t === me) pzHitMe(e, h); }
}
function pzHitMe(e, h) { // 내가 맞았어요: 밀리기·묶이기는 내 화면이 정하고, 자리는 광장 서버가 모두에게 알려요
  const msg = [];
  if (h.push) { const [dx, dy, n] = h.push, fx = me.rx, fz = me.rz; let k = 0; while (k < n) { const x = me.gx + dx, y = me.gy + dy; if (x < 0 || y < 0 || x >= W || y >= H || !pzCanStep(x, y) || pzSnowAt(x, y)) break; setOcc(me, -1); me.gx = x; me.gy = y; setOcc(me, me.id); k++; } if (k) me.jump = { fx, fz, t: 0, d: 0.25, h: 0.3, lob: 1 }; me.stun = Math.max(me.stun || 0, 1); msg.push(k ? `${k}칸 밀렸어요` : '밀렸지만 막혀 있었어요'); }
  if (h.lure) { me.lureBy = e; me.lureT = h.lure; msg.push(`${h.lure}초 동안 끌려다녀요`); }
  if (h.stun && !h.push) msg.push(`${h.stun}초 동안 못 움직여요`);
  if (h.ban) msg.push(`${h.ban}초 동안 기술과 점프를 못 해요`);
  if (h.slow) msg.push(`${h.slow}초 동안 느려져요`);
  banner(`${esc(e.name)}의 ${esc(h.how || '기술')}에 맞았어요!<br>${msg.join(', ')}`, 1.4); beep(220, 0.15, 'square', 0.05);
}
function pzUp(e) { e.lunder = 0; e.hop = 1; if (e === me) { const t = pzWho(me.gx, me.gy, me); if (t) { const sp = freeAround(me.gx, me.gy); if (sp) { setOcc(me, -1); me.gx = sp[0]; me.gy = sp[1]; setOcc(me, me.id); } } } }
function freeAround(x, y) { for (let r = 1; r < 6; r++) for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) { const nx = x + dx, ny = y + dy; if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || nx < 0 || ny < 0 || nx >= W || ny >= H) continue; if (pzCanStep(nx, ny) && !pzSnowAt(nx, ny)) return [nx, ny]; } return null; }
function pzFxClear() { for (const e of ents) { e.lunder = 0; e.lride = null; e.lrideT = 0; e.lureT = 0; e.lureBy = null; if (e.snowIce > 0) { e.snowIce = 0; e.frozen = false; } } for (const x of pzSnows) scene.remove(x.g); pzSnows = []; for (const [k, p] of puddles) if (p.t != null) puddles.delete(k); }
function pzFxTick(dt) { // 광장 효과 시간: 땅속·올라타기·끌려가기·눈사람·오줌
  for (const e of ents) { if (e.snowIce > 0 && phase === 'lobby') { e.snowIce -= dt; if (e.snowIce <= 0) { e.snowIce = 0; e.frozen = false; } } if (e.lunder > 0) { e.lunder -= dt; if (e.lunder <= 0) pzUp(e); } if (e.lrideT > 0) { e.lrideT -= dt; if (e.lrideT <= 0 || !e.lride || !(e.lride === me || e.lride.pz)) { e.lride = null; e.lrideT = 0; e.hop = 1; } } }
  for (let i = pzSnows.length - 1; i >= 0; i--) { const s = pzSnows[i]; s.t -= dt; s.g.visible = phase === 'lobby' && pzOn(); if (s.t <= 0 || phase !== 'lobby') { scene.remove(s.g); pzSnows.splice(i, 1); try { snowBurst(wx(s.x), wz(s.y)); } catch (er) {} } }
  if (phase === 'lobby') for (const [k, p] of puddles) if (p.t != null && (p.t -= dt) <= 0) puddles.delete(k);
  if (!me || phase !== 'lobby') return;
  if (me.lureT > 0) { me.lureT -= dt; const h = me.lureBy; if (!h || !(h === me || h.pz) || me.lureT <= 0) { me.lureT = 0; me.lureBy = null; } else if ((me.lureStep = (me.lureStep || 0) - dt) <= 0 && Math.abs(h.gx - me.gx) + Math.abs(h.gy - me.gy) > 1) { me.lureStep = 0.22; const opts = [[1, 0], [-1, 0], [0, 1], [0, -1]].sort((a, b) => (Math.abs(me.gx + a[0] - h.gx) + Math.abs(me.gy + a[1] - h.gy)) - (Math.abs(me.gx + b[0] - h.gx) + Math.abs(me.gy + b[1] - h.gy))); for (const [dx, dy] of opts) { const x = me.gx + dx, y = me.gy + dy; if (x >= 0 && y >= 0 && x < W && y < H && pzCanStep(x, y) && !pzSnowAt(x, y)) { setOcc(me, -1); me.gx = x; me.gy = y; setOcc(me, me.id); me.fx = -dx; me.fy = -dy; break; } } } }
}
const pzStuck = () => me && (me.frozen || me.stun > 0 || me.shell > 0 || me.lureT > 0 || me.lrideT > 0);
function pzSlide(dx, dy) { // 오줌을 밟으면 1칸 더 미끄러져요
  const p = puddles.get(me.gy * W + me.gx); if (!p || p.o === me.id || p.t == null) return; const x = me.gx + dx, y = me.gy + dy;
  if (x >= 0 && y >= 0 && x < W && y < H && pzCanStep(x, y) && !pzSnowAt(x, y)) { setOcc(me, -1); me.gx = x; me.gy = y; setOcc(me, me.id); me.knock = 0.25; } banner('오줌을 밟고 미끄러졌어요!', 1);
}
function pzObjMesh(o) { // 새 소품 모델(아직 안 읽혔으면 잠시 간단한 모양)
  const name = o.k === 'box' ? 'chest' : o.hp < 3 ? 'ice-cracked' : 'ice', P = window.OXProps && OXProps.make(name); o.mk = P ? name : '';
  if (P) { if (o.k === 'box') P.g.scale.setScalar(1.2); return P; }
  const m = o.k === 'box' ? new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.55, 0.6), new THREE.MeshLambertMaterial({ color: '#b5713a' })) : new THREE.Mesh(new THREE.BoxGeometry(1, PZ_ICE_H, 1), new THREE.MeshLambertMaterial({ color: '#bfe9ff', transparent: true, opacity: 0.8 }));
  m.position.y = o.k === 'box' ? 0.275 : PZ_ICE_H / 2; const g = new THREE.Group(); g.add(m); return { g, nodes: {} };
}
function pzObjPut(o) { if (o.g) scene.remove(o.g); const P = pzObjMesh(o); o.g = P.g; o.lid = P.nodes.lid || null; o.g.position.set(wx(o.x), 0, wz(o.z)); o.g.rotation.y = o.k === 'box' ? (o.z < H / 2 ? 0 : Math.PI) : 0; scene.add(o.g); }
function pzObjsBuild(list) {
  for (const o of pzObjs) { if (o.g) scene.remove(o.g); for (const s of o.bits || []) scene.remove(s); }
  pzObjs = (Array.isArray(list) ? list : []).slice(0, 40).filter(o => o && (o.k === 'box' || o.k === 'ice')).map(o => ({ i: o.i | 0, k: o.k, x: Math.max(0, Math.min(W - 1, Math.round(+o.x || 0))), z: Math.max(0, Math.min(H - 1, Math.round(+o.z || 0))), hp: +o.hp || 0, up: o.up ? 1 : 0, lidA: o.up ? 0 : -1.2, pop: 1, shake: 0 }));
  if (window.OXProps) for (const n of ['chest', 'ice', 'ice-cracked', 'soccer-ball']) OXProps.load(n).catch(() => {});
  for (const o of pzObjs) pzObjPut(o);
}
function pzObjSet(i, hp, up, by, x, z) {
  const o = pzObjs.find(q => q.i === i); if (!o) return; const was = o.up, hp0 = o.hp; o.hp = +hp || 0; o.up = up ? 1 : 0;
  if (o.up && !was && x != null && z != null) { o.x = Math.max(0, Math.min(W - 1, Math.round(+x || 0))); o.z = Math.max(0, Math.min(H - 1, Math.round(+z || 0))); if (o.g) { o.g.position.set(wx(o.x), 0, wz(o.z)); o.g.rotation.y = o.k === 'box' ? (o.z < H / 2 ? 0 : Math.PI) : 0; } } // 상자는 다른 자리에 다시 생겨요
  if (o.up && !was) { o.pop = 0; o.lidA = 0; for (const s of o.bits || []) scene.remove(s); o.bits = null; } // 다시 생겨요
  else if (o.hp < hp0 || (!o.up && was)) o.shake = 0.3;
  if (!o.up && was && o.k === 'ice') pzShatter(o); // 얼음이 부서져요
  if (o.k === 'ice' && o.up && (o.hp < 3) !== (o.mk === 'ice-cracked')) pzObjPut(o); // 금 간 얼음
}
function pzShatter(o) { o.bits = []; const m = new THREE.MeshLambertMaterial({ color: '#cdeeff', transparent: true, opacity: 0.9 }); for (let k = 0; k < 10; k++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.16), m); s.position.set(wx(o.x) + (Math.random() - 0.5) * 0.6, 0.3, wz(o.z) + (Math.random() - 0.5) * 0.6); s.userData.v = [(Math.random() - 0.5) * 3, 2 + Math.random() * 2, (Math.random() - 0.5) * 3]; s.userData.t = 0.8; scene.add(s); o.bits.push(s); } }
let pzB = null; // 광장 축구공: 서버가 굴리고(모두 같은 자리), 여기서는 사이 프레임을 이어 그리고 굴러간 만큼 돌려요
function pzBallSet(x, z, vx, vz, snap, air, goal, quiet) { // air: 떠서 날아가는 남은 ms(그동안 x,z 는 내려앉을 칸), goal: -1 왼쪽 골대, 1 오른쪽
  if (!pzB) pzB = { x: +x || 0, z: +z || 0, rx: +x || 0, rz: +z || 0, g: null, q: new THREE.Quaternion() };
  Object.assign(pzB, { x: +x || 0, z: +z || 0, vx: +vx || 0, vz: +vz || 0, t: 0 }); if (snap) { pzB.rx = pzB.x; pzB.rz = pzB.z; pzB.lob = null; }
  if (+air > 0 && !snap) pzB.lob = { fx: pzB.rx, fz: pzB.rz, t: 0, d: Math.min(1.5, +air / 1000) };
  const gs = +goal || 0; if (gs && !pzB.goal && !quiet) pzGoalShow(gs); pzB.goal = gs;
}
let pzGoals = null, pzGoalFx = null;
function pzGoalShow(side) { // 로비 골: "골!" 글씨와 반짝이(점수·코인 없음)
  const x = side < 0 ? 0 : W - 1, c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'); g.font = 'bold 84px Jua, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 12; g.strokeStyle = '#ffffff'; g.strokeText('골!', 128, 66); g.fillStyle = '#ff5c2a'; g.fillText('골!', 128, 66);
  if (pzGoalFx) { scene.remove(pzGoalFx.s); pzGoalFx.s.material.map.dispose(); pzGoalFx.s.material.dispose(); }
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, transparent: true })); sp.scale.set(2.6, 1.3, 1); sp.renderOrder = 20; sp.position.set(wx(x) - Math.sign(side) * 1.2, 2.2, wz((GOAL_Y0 + GOAL_Y1) / 2)); scene.add(sp);
  const bits = []; for (let k = 0; k < 18; k++) { const m = new THREE.Mesh(snowBitG, new THREE.MeshBasicMaterial({ color: ['#ffd23f', '#ff5c7a', '#4fd08c'][k % 3] })), a = k / 18 * Math.PI * 2, v = 2 + Math.random() * 2; m.position.set(wx(x), 0.6, wz((GOAL_Y0 + GOAL_Y1) / 2)); scene.add(m); bits.push({ m, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 3 + Math.random() * 2 }); }
  pzGoalFx = { s: sp, bits, t: 0 }; beep(784, 0.15, 'triangle', 0.05); setTimeout(() => beep(1046, 0.25, 'triangle', 0.05), 150);
}
const _bAx = new THREE.Vector3(), _bQ = new THREE.Quaternion();
let pzShowT = false; // 시험 그림용(서버 없이 로비 공·골대 보기)
function pzBallTick(dt) {
  if (!pzB) return; const vis = phase === 'lobby' && (pzOn() || pzShowT);
  if (!pzGoals) { pzGoals = new THREE.Group(); pzGoals.add(makeGoal(-1)); pzGoals.add(makeGoal(1)); scene.add(pzGoals); } pzGoals.visible = vis;
  if (pzGoalFx) { const f = pzGoalFx; f.t += dt; f.s.position.y = 2.2 + Math.min(0.5, f.t); f.s.material.opacity = Math.max(0, 1 - Math.max(0, f.t - 1.1) * 2.5); f.s.visible = vis;
    for (const b of f.bits) { b.vy -= 9 * dt; b.m.position.x += b.vx * dt; b.m.position.z += b.vz * dt; b.m.position.y = Math.max(0.05, b.m.position.y + b.vy * dt); b.m.visible = vis && f.t < 1.1; }
    if (f.t > 1.6) { scene.remove(f.s); f.s.material.map.dispose(); f.s.material.dispose(); for (const b of f.bits) { scene.remove(b.m); b.m.material.dispose(); } pzGoalFx = null; } }
  if (!pzB.g) { const P = window.OXProps && OXProps.make('soccer-ball'); if (P) { pzB.g = new THREE.Group(); P.g.scale.setScalar(0.75); pzB.g.add(P.g); scene.add(pzB.g); } else return; }
  const ox = pzB.rx, oz = pzB.rz; let hy = 0;
  if (pzB.lob) { const L = pzB.lob; L.t += dt; const u = Math.min(1, L.t / L.d); pzB.rx = L.fx + (pzB.x - L.fx) * u; pzB.rz = L.fz + (pzB.z - L.fz) * u; hy = Math.sin(u * Math.PI) * (0.9 + 0.25 * Math.hypot(pzB.x - L.fx, pzB.z - L.fz)); if (u >= 1) { pzB.lob = null; pzB.t = 0; } } // 점프처럼 떠올라 내려앉아요
  else { pzB.t += dt; const tx = pzB.x + pzB.vx * Math.min(pzB.t, 0.3), tz = pzB.z + pzB.vz * Math.min(pzB.t, 0.3), k = Math.min(1, dt * 10); pzB.rx += (tx - pzB.rx) * k; pzB.rz += (tz - pzB.rz) * k; }
  const dx = pzB.rx - ox, dz = pzB.rz - oz, dd = Math.hypot(dx, dz);
  if (dd > 1e-4) { _bAx.set(dz, 0, -dx).normalize(); _bQ.setFromAxisAngle(_bAx, dd / 0.25); pzB.g.quaternion.premultiply(_bQ); } // 굴러간 거리만큼 회전
  pzB.g.position.set(wx(pzB.rx), 0.25 + hy, wz(pzB.rz)); pzB.g.visible = vis;
}
function pzQuota(p, full) { // 하루 무료 사용량: 거의 차면 한 줄, 다 차면 안내
  if (full || p >= 100) { netNote('오늘은 자리가 다 찼어요. 아침 9시에 다시 열려요.', true); chatAdd('알림', '오늘은 자리가 다 찼어요. 아침 9시에 다시 열려요.'); }
  else if (p >= 80) chatAdd('알림', '오늘 서버 사용량이 거의 찼어요.');
}
function pzObjTick(dt) {
  pzBallTick(dt);
  for (const o of pzObjs) {
    if (!o.g) continue; if (!o.mk && window.OXProps && (o.rt = (o.rt || 0) - dt) <= 0) { o.rt = 1; if (OXProps.ready.includes(o.k === 'box' ? 'chest' : o.hp < 3 ? 'ice-cracked' : 'ice')) pzObjPut(o); } // 모델이 읽히면 바꿔 끼워요
    const vis = phase === 'lobby' && pzOn(); o.g.visible = vis && (o.k === 'box' || !!o.up);
    o.pop = Math.min(1, (o.pop == null ? 1 : o.pop) + dt * 3); const sc = (o.k === 'box' ? 1.2 : 1) * (0.2 + 0.8 * (1 - Math.pow(1 - o.pop, 3)));
    o.g.scale.setScalar(sc); o.shake = Math.max(0, o.shake - dt); const j = o.shake > 0 ? Math.sin(o.shake * 60) * 0.06 : 0; o.g.position.x = wx(o.x) + j;
    if (o.lid) { const ta = o.up ? 0 : -1.2; o.lidA += (ta - o.lidA) * Math.min(1, dt * 8); o.lid.rotation.x = o.lidA; } // 열린 상자는 뚜껑이 열려 있어요
    if (o.bits) for (const s of o.bits) { const u = s.userData; u.t -= dt; u.v[1] -= dt * 9; s.position.x += u.v[0] * dt; s.position.y = Math.max(0.06, s.position.y + u.v[1] * dt); s.position.z += u.v[2] * dt; s.visible = vis && u.t > 0; }
  }
}
function pzTick(dt) {
  pzWant(); try { pzObjTick(dt); } catch (e) {} const pj = $('pzJoy'), jOn = !!(touch && pzOn() && me && !pzBusy()); if (pj && pj.classList.contains('hide') === jOn) { pj.classList.toggle('hide', !jOn); $('pzAct').classList.toggle('hide', !jOn); $('bigView').classList.toggle('act', jOn); if (!jOn) { padDir = null; padTurn = false; } } // 폰 로비: 광장이 켜졌을 때만 조이스틱(왼쪽 아래)과 점프·스킬(오른쪽 아래) // 폰 로비: 광장이 켜졌을 때만 조이스틱
  pzBtnNames();
  if (!pzOn() || !me) return;
  me.moveCd = Math.max(0, (me.moveCd || 0) - dt);
  pzFxTick(dt);
  if (!pzBusy() && me.moveCd <= 0 && !pzStuck()) { const dd = pzCamDir(heldDir()); if (dd) { const nx = me.gx + dd[0], ny = me.gy + dd[1]; me.fx = dd[0]; me.fy = dd[1]; if (nx >= 0 && ny >= 0 && nx < W && ny < H && pzCanStep(nx, ny)) { setOcc(me, -1); me.gx = nx; me.gy = ny; setOcc(me, me.id); pzSlide(dd[0], dd[1]); } me.moveCd = MOVE_CD * (me.slow > 0 ? 2 : 1); } }
  { const o = pzObjAt(me.gx, me.gy); me.pzY = o && o.k === 'ice' && o.up ? PZ_ICE_H : 0; } // 얼음 위에 서 있으면 그만큼 위에
  PZ.move(me.gx, me.gy, Math.atan2(me.fx, me.fy), me.pzY); pzPos = [me.gx, me.gy];
  if ((pzTick.t = (pzTick.t || 0) - dt) <= 0) { pzTick.t = 2; const mk = JSON.stringify(pzMe()); if (mk !== pzTick.mk) { pzTick.mk = mk; PZ.setMe(pzMe()); } } // 이름·옷이 바뀌면 알려요
  const host = mode === 'host' && hostOpen && roomCode, room = host ? { c: roomCode, n: roomName || myName() + '의 방', p: Math.max(1, roster.length), mx: ROOM_CAP(), lk: !!roomPriv, md: gameMode, st: 'wait', tp: roomTopic } : null, rk = room ? JSON.stringify(room) : '';
  if (rk !== pzRoomKey) { pzRoomKey = rk; if (room) PZ.announceRoom(room); else PZ.removeRoom(); }
}
function update(dt) {
  revUi();
  if (mode === 'client') { clientUpdate(dt); return; }
  pt += dt; clock += dt;
  if (bannerT > 0) { bannerT -= dt; if (bannerT <= 0) $('banner').classList.remove('on'); }
  for (const e of ents) { if (e.moveCd > 0) e.moveCd -= dt; if (e.kickCd > 0) e.kickCd -= dt; if (e.spitCd > 0) e.spitCd -= dt; if (e.spitBan > 0) e.spitBan -= dt; if (e.jumpCd > 0) e.jumpCd -= dt; if (e.stun > 0) e.stun -= dt; if (e.slow > 0) e.slow -= dt; if (e.shock > 0) e.shock -= dt; if (e.shell > 0) e.shell -= dt; if (e.poison > 0) e.poison -= dt; if (e.stars > 0) e.stars -= dt; if (e.charm > 0) e.charm -= dt; }
  spitTick(dt); specialTick(dt); stormTick(); arenaTick(); heartTick(); fearTick(dt); trapTick(dt); snowUi();
  if (phase === 'intro' && pt > 3) startRound();
  else if (phase === 'cards' && pt > 2.4) { setPhase('read'); showQuestion(Q[round - 1]); }
  else if (phase === 'read') { timerShow(`읽는 중<br>${Math.ceil(READ - pt)}`, 'read'); if (pt >= READ) { setPhase('answer'); planStorm(); planArena(); beep(1046, 0.15, 'triangle'); lastBeep = -1; } }
  else if (phase === 'answer') {
    const LIM = hidden ? hidLim() : ANSWER, left = Math.max(0, LIM - pt); timerShow(Math.ceil(left), left <= 3 ? 'hurry' : '');
    const s = Math.ceil(left); if (s <= 3 && s !== lastBeep && s > 0) { lastBeep = s; beep(740, 0.09, 'square', 0.04); }
    if (me.alive && me.moveCd <= 0) { const d = heldDir(); if (d) { if (me.frozen) {} else if (turnOnly()) { me.fx = d[0]; me.fy = d[1]; } else { tryMove(me, d[0], d[1]); me.moveCd = MOVE_CD * cdMul(me); } } }
    for (const e of ents) if (!e.human && e.alive) { if (hidden) hidBot(e, dt); else botTick(e, dt); }
    for (const e of ents) if (e.remote && e.alive && e.inp && e.inp.d && e.moveCd <= 0) { if (e.frozen) {} else if (e.inp.turn) { e.fx = e.inp.d[0]; e.fy = e.inp.d[1]; } else { tryMove(e, e.inp.d[0], e.inp.d[1]); e.moveCd = MOVE_CD * cdMul(e); } }
    if (!hidden) setGold(firstIn(Q[round - 1].a, -1)); // 지금 정답 칸에 가장 먼저 들어와 버티는 알파카가 금색
    for (const e of ents) if (e.alive && e.leashBy >= 0) { e.pullT = (e.pullT || 0) - dt; if (e.pullT <= 0) { e.pullT = 0.15; pull(e); } }
    for (const e of ents) if (e.lureT > 0) { e.lureT -= dt; if (e.lureT <= 0 || !e.alive) { e.lureT = 0; const h = ents[e.leashBy]; if (h && h.leashOn === e.id) h.leashOn = -1; e.leashBy = -1; } } // 여우 유혹하기 끝
    for (const e of ents) if (e.feared > 0) e.feared -= dt;
    snowFuse(dt);
    for (const e of ents) if (e.snowIce > 0) { e.snowIce -= dt; if (e.snowIce <= 0) { e.snowIce = 0; if (!e.cardIce) e.frozen = false; } } // 눈사람을 부숴 언 몸: 3초 뒤 녹아요(눈사람은 그 문제가 끝날 때까지 남아요)
    if (hidden) hidTick(dt);
    if (pt < LIM && !ents.some(e => e.alive)) pt = LIM; // 문제 중에 모두 떨어지면 바로 판정
    if (pt >= LIM) for (const e of ents) if (e.under && e.alive) emerge(e); // 판정 전에 땅속 두더지는 나와요
    if (pt >= LIM && hidden) hidEnd();
    else if (pt >= LIM) { setPhase('judge'); timerShow('0', 'hurry'); for (const e of ents) if (e.ice) { e.ice = false; iceNotify(e, false); } }
  }
  else if (phase === 'judge') judgeTick();
  else if (phase === 'pick') {
    if (pickHand && clock > pickDeadline) { const h = roundFirst, type = pick(pickHand), others = ents.filter(e => e.alive && e !== h); pending = { holder: h.id, type, target: CARDS[type].cat ? Math.floor(Math.random() * CATS.length) : CARDS[type].map ? ARENA_KEYS.indexOf(pick(ARENA_KEYS.filter(x => x !== arena))) : CARDS[type].t && others.length ? pick(others).id : null }; pickHand = null; pickWait = 0.5; }
    pickWait -= dt; if (pickWait <= 0 && (clock >= revUntil || !revPending())) nextStage();
  }
  if (mode === 'host' && net) { sendT -= dt; if (sendT <= 0) { sendT = 0.08; net.all(snapshot()); } }
  if (touch && me) skillButtons(false);
  hudTick();
}
function timerShow(t, cls) { const el = $('timer'); el.className = cls; el.innerHTML = t; }
let hudT = 0;
function skillButtons(client) { // 캐릭터에 맞는 기술 버튼 글자와 대기 표시
  const S = SPECIES[me.sp] || SPECIES.alpaca, ban = me.spitBan > 0 && me.sp !== 'mole', kb = $('kick'), sb = $('spit'), jb = $('jumpB');
  const al = ban ? `금지<br>${Math.ceil(me.spitBan)}` : me.sp === 'mole' && me.under ? '나오기' : S.Al;
  kb.classList.toggle('cd', ban || (!client && me.kickCd > 0 && !(me.sp === 'mole' && me.under))); if (kb.innerHTML !== al) kb.innerHTML = al;
  sb.classList.toggle('cd', me.sp === 'mole' ? !me.under : ban || (!client && me.spitCd > 0)); const bl = ban ? `금지<br>${Math.ceil(me.spitBan)}` : S.Bl; if (sb.innerHTML !== bl) sb.innerHTML = bl;
  jb.classList.toggle('cd', me.spitBan > 0 || (!client && me.jumpCd > 0)); const jl = me.spitBan > 0 ? `금지<br>${Math.ceil(me.spitBan)}` : '점프'; if (jb.innerHTML !== jl) jb.innerHTML = jl;
}
function setKeysHint() { const S = SPECIES[(me && me.sp) || P.sp] || SPECIES.alpaca, k = a => keyName(KEYS[a]); $('keys').textContent = `이동: 방향키 · 방향만: Shift+방향키 · 점프: ${k('jump')} · ${S.A}: ${k('skillA')} · ${S.B}: ${k('skillB')} · 뒤로 돌기: ${k('turn')} · 이모지: 1~6${window.aoxDesktop ? ' · 메뉴: Esc' : ''}`; }
function hudTick() {
  specUI();
  if (phase === 'lobby' || !me || !me.mesh) return;
  hudT -= 1; if (hudT > 0) return; hudT = 10;
  const alive = ents.filter(e => e.alive);
  $('alive').textContent = `${alive.length}/${ents.length}`;
  $('myscore').textContent = `${me.score || 0}점`;
  $('myst').textContent = !me.alive ? '관전 중' : me.frozen ? '얼어서 못 움직여요' : me.ghost ? '관통 중' : me.fast ? '속도 2배' : me.leashBy >= 0 ? '목줄에 묶여 끌려가는 중' : me.size > 1 ? '덩치가 커졌어요' : me.shield ? '1회 무적 중' : me.region === 'O' ? '지금 O 땅' : me.region === 'X' ? '지금 X 땅' : '가운데 길';
  const top = alive.slice().sort((a, b) => b.score - a.score).slice(0, 5);
  $('top5').innerHTML = top.map(e => `<li>${esc(e.name)} ${e.score}</li>`).join('');
}
let put = (s, e, h) => { if (!e || !e.mesh || !e.mesh.root.visible) { s.visible = false; return; } s.position.set(e.rx, (e.mesh.root.position.y) + h * (e.size > 1 ? 2.7 : 1), e.rz); };
function walkTo(e, tx, tz, dt) { const ddx = tx - e.rx, ddz = tz - e.rz, dd = Math.hypot(ddx, ddz), st = (dd > 1.6 ? 22 : (1 / MOVE_CD + 0.6) / cdMul(e)) * dt; if (dd <= st) { e.rx = tx; e.rz = tz; } else { e.rx += ddx / dd * st; e.rz += ddz / dd * st; } }
function render(dt, now) {
  const k = Math.min(1, dt * 16);
  for (const e of ents) {
    const pd = podium ? podium.spot.get(e.id) : null, ms = e.mesh, s = pd ? 1 : e.size, tx = pd ? pd.x : wx(e.gx) + (s - 1) / 2, tz = pd ? pd.z : wz(e.gy) + (s - 1) / 2; // 시상대: 1·2·3등은 시상대 위, 나머지는 숨겨요
    let y = 0;
    if (e.jump) { const J = e.jump; J.t += dt; const u = Math.min(1, J.t / J.d); if (J.lob) walkTo(e, tx, tz, dt); else { e.rx = J.fx + (tx - J.fx) * u; e.rz = J.fz + (tz - J.fz) * u; } y = (J.y0 || 0) * (1 - u) + Math.sin(u * Math.PI) * J.h; if (u >= 1) { e.jump = null; e.dj = false; if (e.fallAfterJump) { e.fallAfterJump = false; e.fall = { v: 2, y: 0 }; } } }
    else if (e.fly && e.fly.c) { // 독수리·집게에 들려 옮겨지는 중: 들어 올리고, 옮기고, 떨어뜨리거나 내려놓아요
      const F = e.fly; F.t += dt; const a = F.t, ex = F.tx != null ? F.tx : tx, ez = F.tz != null ? F.tz : tz; let px = F.fx, pz = F.fz;
      if (a >= 0.7 && a < 1.3) y = GRAB_LIFT * sm3((a - 0.7) / 0.6);
      else if (a >= 1.3 && a < 2.4) { const u = sm3((a - 1.3) / 1.1); px = F.fx + (ex - F.fx) * u; pz = F.fz + (ez - F.fz) * u; y = GRAB_LIFT; }
      else if (a >= 2.4) { px = ex; pz = ez; if (F.c === 'eagle') { const u = Math.min(1, (a - 2.4) / 0.45); y = GRAB_LIFT * (1 - u * u); } else y = GRAB_LIFT * (1 - sm3((a - 2.4) / 0.5)); }
      e.rx = px; e.rz = pz;
      if (a >= F.d) { e.fly = null; if (Math.hypot(ex - tx, ez - tz) > 0.1) e.jump = { fx: ex, fz: ez, t: 0, d: 0.35, h: 0.8 }; else e.hop = 1; } }
    else if (e.fly) { e.fly.t += dt; const u = Math.min(1, e.fly.t / e.fly.d); e.rx = e.fly.fx + (tx - e.fly.fx) * u; e.rz = e.fly.fz + (tz - e.fly.fz) * u; y = Math.sin(u * Math.PI) * 5; ms.pose.rotation.z = u * Math.PI * 2; if (u >= 1) { e.fly = null; ms.pose.rotation.z = 0; } }
    else if (!ringOn(e)) walkTo(e, tx, tz, dt); // 경기장 밖을 다니는 탈락한 캐릭터는 아래에서 밖 칸으로만 걸어요(예전엔 경기장 안 옛 자리로도 끌려가 제자리걸음처럼 보였어요)
    if (e.hop > 0) { e.hop = Math.max(0, e.hop - dt * 7); y += Math.sin((1 - e.hop) * Math.PI) * 0.08 * (ms.gait ? 1 - ms.gait.w : 1); }
    if (phase === 'lobby') { e.pzYr = (e.pzYr || 0) + ((pzOn() ? e.pzY || 0 : 0) - (e.pzYr || 0)) * Math.min(1, dt * 12); y += e.pzYr; } // 광장: 얼음 위에 올라탄 높이
    if (ms.model) { const rg0 = ringOn(e), mv = (rg0 ? (e.tank != null ? 0 : Math.hypot(wx(e.ox) - e.rx, wz(e.oy) - e.rz)) : Math.hypot(tx - e.rx, tz - e.rz)) > 0.02 && !e.jump && !e.fly && !e.fall; ms.walk = mv ? (ms.walk || 0) + dt * 14 : 0; ms.bob = mv ? Math.abs(Math.sin(ms.walk)) * 0.09 : (ms.bob || 0) * 0.7; if (!ms.gait) y += ms.bob; } // 걷는 동안 몸 전체가 통통
    const rg = ringOn(e);
    if (rg) { const st = e.tank != null && tanks[e.tank] ? tankSeat(tanks[e.tank]) : null; walkTo(e, st ? st[0] : wx(e.ox), st ? st[1] : wz(e.oy), dt); y = st ? st[2] : 0; ms.root.visible = true; if (e.throwT > 0) { e.throwT -= dt; y += Math.sin(Math.max(0, e.throwT) / 0.4 * Math.PI) * 0.25; } if (e.rjT > 0) { e.rjT = Math.max(0, e.rjT - dt); y += Math.sin((1 - e.rjT / RJ_T) * Math.PI) * 0.7; } }
    else if (e.fall && !e.jump) { e.fall.v += dt * 18; e.fall.y -= e.fall.v * dt; y = e.fall.y; if (e.fall.y < -8) { ms.root.visible = false; } }
    else ms.root.visible = true;
    if (podium && !pd) ms.root.visible = false;
    if (phase === 'lobby' && e !== me && (lobbyHide(e) || (pzOn() && !e.pz))) ms.root.visible = false;
    if (hidden === 4 && W === RUN_W && (e.rz > camera.position.z + 1 || e.rz < camera.position.z - 48)) ms.root.visible = false; // 장애물 달리기: 먼 캐릭터는 안 그려요 // 상점·가방에선 내 캐릭터만
    setFade(ms, (phase === 'lobby' && e !== me && ms.root.visible && lobbyFade(e)) || rg);
    if ((e.rideC || e.onChest) && !e.fall && !e.jump) y = 0.42; // 보물상자 위
    if (e.ride >= 0 && ents[e.ride] && ents[e.ride].mesh && !e.fall) { const t = ents[e.ride]; e.rx = t.rx; e.rz = t.rz; y = t.mesh.root.position.y + (t.mesh.G.top + (t.mesh.gait ? t.mesh.gait.g.position.y : 0)) * (t.size > 1 ? 2.7 : 1); } // 올라탄 도마뱀
    const iy = hidden === 1 && !pd && !e.fall && e.ride < 0 && onIce(e) ? ICE_H : 0; e.iceY = (e.iceY || 0) + (iy - (e.iceY || 0)) * Math.min(1, dt * (e.jump ? 6 : 14)); if (!e.fall) y += e.iceY;
    if (pd) y += pd.h;
    let bo = 0; if (e.bump > 0) { e.bump -= dt; bo = Math.sin(Math.max(0, 1 - e.bump / 0.4) * Math.PI) * 0.45; }
    ms.root.position.set(e.rx + e.fx * bo, y, e.rz + e.fy * bo);
    if (e.lride && e.lride.mesh && phase === 'lobby') { const t = e.lride; e.rx = t.rx; e.rz = t.rz; ms.root.position.set(t.rx, t.mesh.root.position.y + (t.mesh.G.top || 1) * 0.9, t.rz); }
    ms.pose.visible = !e.under && !e.lunder; // 땅속 두더지는 그림자만
    if ((e.under || e.lunder > 0) && e.alive) { if (!ms.hole) { ms.hole = new THREE.Mesh(holeGeo, holeMat); ms.hole.rotation.x = -Math.PI / 2; ms.hole.position.y = 0.03; ms.root.add(ms.hole); } ms.hole.visible = true; ms.hole.scale.setScalar(1 + Math.sin(now / 90) * 0.06); } else if (ms.hole) ms.hole.visible = false;
    const sc = (s === 1 ? 1 : 2.7) * (rg ? (e.tank != null && tanks[e.tank] ? TANK_RIDE : 0.75) : 1); ms.root.scale.setScalar(sc + (ms.root.scale.x - sc) * 0.85);
    const ang = Math.atan2(e.fx, e.fy), cur = ms.root.rotation.y, dA = Math.atan2(Math.sin(ang - cur), Math.cos(ang - cur)); ms.root.rotation.y = cur + dA * Math.min(1, dt * 14);
    if (ms.gait) OXWalk.track(e, ms, dt, !e.jump && !e.fly && !e.fall && !e.frozen && !e.under && !(e.ride >= 0));
    if (ms.snk) snakeCrawl(e, ms, dt);
    if (rg && e.throwP > 0) { e.throwP = Math.max(0, e.throwP - dt); const u = 1 - e.throwP / (SNOW_HOLD + 0.27); ms.pose.rotation.x = u < 0.4 ? -0.45 * (u / 0.4) : -0.45 + 0.95 * Math.sin((u - 0.4) / 0.6 * Math.PI); e.thrPose = true; } // 눈덩이 던지기: 뒤로 젖혔다가 앞으로
    else if (rg && e.headP > 0) { e.headP = Math.max(0, e.headP - dt); const u = 1 - e.headP / (TANK_PUSH + 0.25); ms.pose.rotation.x = u < 0.3 ? -0.3 * (u / 0.3) : -0.3 + 0.95 * Math.sin(Math.min(1, (u - 0.3) / 0.5) * Math.PI); ms.pose.position.z = Math.max(0, Math.sin(Math.min(1, (u - 0.3) / 0.5) * Math.PI)) * 0.3; e.thrPose = true; } // 박치기: 고개를 젖혔다가 앞으로 쿵
    else if (e.thrPose) { e.thrPose = false; ms.pose.rotation.x = 0; ms.pose.position.z = 0; }
    if (e.kickT > 0) { e.kickT -= dt; const u = 1 - e.kickT / 0.35, a = Math.sin(u * Math.PI), sp = bsp(e.sp); // 기술1 동작
      if (e.sp === 'fox') { const u2 = 1 - e.kickT / 0.5; ms.pose.rotation.y = u2 * Math.PI * 2; } // 꼬리치기: 한 바퀴 돌기
      else if (e.sp === 'wolf') { ms.pose.rotation.x = 0.35 * a; ms.pose.position.z = 0.25 * a; } // 물어뜯기: 앞으로 덥석
      else if (e.sp === 'penguin') { ms.pose.rotation.x = u < 0.4 ? -0.3 * (u / 0.4) : -0.3 + 0.9 * Math.sin((u - 0.4) / 0.6 * Math.PI); ms.pose.position.z = u < 0.4 ? -0.05 : 0.3 * Math.sin((u - 0.4) / 0.6 * Math.PI); } // 박치기: 뒤로 젖혔다가 머리로 쿵
      else if (sp === 'alpaca') { ms.legs.rotation.x = a * 1.5; ms.pose.rotation.x = a * (ms.G.kickTilt || 0.35); }
      else if (sp === 'cat') { for (const r of ms.arms) r.rotation.x = -a * 1.7; ms.pose.rotation.x = -a * (ms.model ? 0.3 : 0.2); }
      else if (sp === 'bird') { for (const r of ms.arms) r.rotation.z = r.userData.sd * a * 1.4; if (ms.model && !ms.bones) ms.pose.rotation.z = Math.sin(u * 25) * 0.15 * a; }
      else if (sp === 'bichon') { ms.legs.rotation.x = a * 0.6; ms.pose.rotation.z = a * 0.25; }
      else if (sp === 'lizard') { ms.pose.rotation.x = -a * 0.5; }
      else { for (const r of ms.arms) r.rotation.x = a * 1.2; ms.pose.rotation.z = Math.sin(u * 20) * 0.1; }
    } else { ms.legs.rotation.x *= 0.8; ms.pose.rotation.x *= 0.8; ms.pose.rotation.y = 0; }
    if (e.knock > 0) { e.knock -= dt; ms.pose.position.y = Math.abs(Math.sin(e.knock * 20)) * 0.05; } else ms.pose.position.y = 0;
    if (e.spitT > 0) { e.spitT -= dt; const sp = bsp(e.sp), u = Math.min(1, 1 - e.spitT / (e.spitD || 0.4)), env = bEnv(u);
      if (e.sp === 'fox') { ms.pose.rotation.z = Math.sin(u * 30) * 0.08 * env; } // 유혹하기: 엉덩이를 살랑살랑
      else if (e.sp === 'wolf') { ms.pose.rotation.x = -0.45 * env; ms.pose.position.z = -0.05 * env; } // 공포: 하늘을 보고 아우~
      else if (e.sp === 'penguin') { ms.pose.rotation.x = 0.25 * env; ms.pose.position.y = Math.abs(Math.sin(u * 18)) * 0.06; } // 눈사람: 몸을 숙여 눈 굴리기
      else if (sp === 'bird') { const th = bThrust(u); ms.pose.rotation.x = 0.32 * env + 0.15 * th; ms.pose.position.z = 0.18 * th; } // 부리쪼기: 몸을 숙이고 얼굴을 앞으로 두 번
      else if (sp === 'cat') { ms.pose.rotation.x = 0.05 * env; ms.pose.position.z = -0.06 * env; } // 하악질: 뒤로 살짝 물러서며 등 굽히기
      else if (sp === 'lizard') { ms.pose.rotation.x = 0.08 * env; ms.pose.position.z = 0.1 * env; } // 낼름: 앞으로 내밀기
      else if (sp === 'bichon') { const p = (u * 2) % 1; ms.pose.rotation.x = p < 0.35 ? -0.18 * (p / 0.35) : -0.18 + 0.32 * Math.sin((p - 0.35) / 0.65 * Math.PI); ms.pose.position.z = 0.06 * env; } // 짖기: 멍, 멍
      else { ms.pose.rotation.x = u < 0.45 ? -0.35 * (u / 0.45) : -0.35 + 0.75 * Math.sin((u - 0.45) / 0.55 * Math.PI); ms.pose.position.z = u < 0.45 ? -0.06 : 0.12 * Math.sin((u - 0.45) / 0.55 * Math.PI); } } else ms.pose.position.z = ms.model && e.sp === 'cat' && e.kickT > 0 ? Math.sin((1 - e.kickT / 0.35) * Math.PI) * 0.18 : 0; // 모델 고양이 펀치는 몸 전체로 앞으로
    if (e.spitBan > 0 && e.alive) {
      if (!ms.drop) { ms.drop = new THREE.Mesh(dropGeo, dropMat); ms.drop.position.set(0.05, ms.G.head[0] + 0.19, ms.G.head[1] - 0.13); ms.pose.add(ms.drop); }
      if (!ms.sweat) { ms.sweat = new THREE.Group(); for (let i = 0; i < 4; i++) { const d = new THREE.Mesh(sweatGeo, sweatMat); d.userData.ph = i / 4; d.userData.sx = (i % 2 ? 1 : -1) * (0.2 + (i > 1 ? 0.05 : 0)); ms.sweat.add(d); } ms.pose.add(ms.sweat); }
      ms.drop.visible = ms.sweat.visible = true; ms.drop.scale.setScalar(1 + Math.sin(now / 120) * 0.12);
      for (const d of ms.sweat.children) { const u = (now / 700 + d.userData.ph) % 1; d.position.set(d.userData.sx * (ms.G.sweatW || 1) * (1 + u * 0.4), ms.G.head[0] + 0.1 - u * 0.45, ms.G.head[1] - 0.16 - u * 0.05); d.scale.setScalar(u < 0.8 ? 1 : (1 - u) * 5); }
      ms.pose.rotation.z = Math.sin(now / 45) * 0.05; // 덜덜 떨기
    } else { if (ms.drop) ms.drop.visible = false; if (ms.sweat) ms.sweat.visible = false; if (!e.fly) ms.pose.rotation.z = 0; }
    if (e.stun > 0 && e.alive && !e.dance) ms.pose.rotation.z = Math.sin(now / 55) * 0.14; // 뒷발에 맞아 비틀
    if (e.shock > 0 && e.alive) { ms.pose.rotation.z = Math.sin(now / 25) * 0.1; if (e !== goldE) { const f = (now / 70 | 0) % 2; ms.mat.emissive.setRGB(0.55 * f, 0.5 * f, 0.05 * f); } ms.shocked = true; } // 감전: 지지직 떨며 번쩍
    else if (ms.shocked) { ms.shocked = false; if (e !== goldE) ms.mat.emissive.setRGB(0, 0, 0); }
    { const pz = e.poison > 0 && e.alive; if (pz !== !!ms.poisoned && e !== goldE && !(e.shock > 0)) { ms.poisoned = pz; if (pz) { ms.col0 = ms.mat.color.clone(); ms.mat.color.multiply(new THREE.Color(0.72, 0.42, 0.95)); ms.mat.emissive.setRGB(0.2, 0.02, 0.3); } else { if (ms.col0) ms.mat.color.copy(ms.col0); ms.mat.emissive.setRGB(0, 0, 0); } } } // 맹독: 보라색
    headRing(ms, 'starRing', starGeo, starMat, e.stars > 0 && e.alive, now, 0.9); headRing(ms, 'charmRing', charmGeo, charmMat, e.charm > 0 && e.alive && !(e.stars > 0), now, 0.6);
    // 정답 알파카 댄스: 두 발로 일어서서 좌우로 흔들기
    const dancing = e.dance && e.alive && !e.fly && !e.jump && !e.fall && !(e.frozen) && e.kickT <= 0 && e.spitT <= 0;
    if (dancing) {
      const u = now / 1000 + e.id * 0.37, beat = Math.sin(u * 9);
      const th = -0.8 + Math.sin(u * 4.5) * 0.08; // 뒷발을 축으로 몸을 세워요
      ms.pose.rotation.x = th;
      ms.pose.rotation.z = Math.sin(u * 4.5) * 0.28;
      ms.pose.position.set(Math.sin(u * 4.5) * 0.06, -0.25 * Math.sin(th) + Math.abs(beat) * 0.12, -0.25 + 0.25 * Math.cos(th));
      ms.legs.rotation.x = Math.sin(u * 9) * 0.25;
      for (const a of ms.arms) { const sd = a.userData.sd; a.rotation.x = -1.5 + Math.sin(u * 9 + (sd > 0 ? 0 : Math.PI)) * 0.45; a.rotation.z = sd * (0.35 + Math.sin(u * 4.5) * 0.15); } // 앞다리를 팔처럼 번갈아 흔들기
      ms.danceY = Math.sin(u * 2.2) * 0.7;
    } else { if (ms.danceY) { ms.danceY = 0; ms.pose.position.x = 0; } for (const a of ms.arms) { a.rotation.x *= 0.8; a.rotation.z *= 0.8; } }
    if (ms.bones) animRig(e, ms, dt, now, dancing);
    if (ms.gait) OXWalk.pose(e, ms, dt, now, dancing || e.kickT > 0 || e.spitT > 0 || !!e.jump || !!e.fly || !!e.fall || e.stun > 0 || e.ride >= 0);
    if (ms.snk) { const hb = ms.bones[1], kc = ms.snk.kc || 1; hb.position.y = (ms.arch ? hb.position.y : hb.userData.y0) / kc; } // 똬리가 줄어도 머리는 제자리
    if (ms.lids) blink(e, ms, now);
    const gh = !!e.ghost && e.alive; if (ms.mat.transparent !== gh) { ms.mat.transparent = gh; ms.mat.opacity = gh ? 0.45 : 1; ms.mat.needsUpdate = true; }
    if (e.frozen && e.alive) { if (!ms.ice) { ms.ice = new THREE.Mesh(iceGeo, iceMat); ms.ice.position.y = 0.62; ms.root.add(ms.ice); } ms.ice.visible = true; } else if (ms.ice) ms.ice.visible = false;
    if (phase === 'lobby' && !e.isPlayer) ms.pose.rotation.y = Math.sin(now / 900 + e.id) * 0.25; else ms.pose.rotation.y = ms.danceY || 0;
  }
  for (const k2 of ['O', 'X']) { const f = fields[k2], g2 = f.grp.scale.x + (f.sc - f.grp.scale.x) * Math.min(1, dt * 3); f.grp.scale.set(g2, 1, g2); f.pit.scale.set(g2, 1, g2); if (f.drop > 0) { f.drop = Math.max(0, f.drop - dt * 0.45); f.grp.position.y = -Math.sin(Math.min(1, f.drop) * Math.PI) * 2.2; } else f.grp.position.y = 0; }
  for (const c of clouds) { c.position.x += dt * 0.8; if (c.position.x > 100) c.position.x = -100; c.visible = cloudsOn && !tankView; }
  // 금색 1등 반짝임
  if (goldE && goldE.alive && goldE.mesh.root.visible && phase !== 'lobby') {
    const sz = goldE.size > 1 ? 2.7 : 1; sparkle.visible = true; sparkle.position.set(goldE.rx, goldE.mesh.root.position.y + 0.7 * sz, goldE.rz); sparkle.scale.setScalar(sz);
    sparkle.rotation.y += dt * 1.6; sparkMat.size = 0.16 + Math.abs(Math.sin(now / 160)) * 0.14; sparkMat.opacity = 0.65 + Math.sin(now / 90) * 0.3;
    if (gameMode !== 'team') goldE.mesh.mat.emissive.setRGB(0.35 + Math.sin(now / 150) * 0.2, 0.25 + Math.sin(now / 150) * 0.12, 0);
  } else sparkle.visible = false;
  { let si = 0; for (const e of silvers) { if (!e.alive || e === goldE || !e.mesh.root.visible || phase === 'lobby') continue; // 하트 얻은 캐릭터: 은색 반짝이
    const sp2 = silverSparks[si] || (silverSparks[si] = (() => { const pt2 = new THREE.Points(sparkle.geometry, silverMat); scene.add(pt2); return pt2; })()); si++;
    const sz = e.size > 1 ? 2.7 : 1; sp2.visible = true; sp2.position.set(e.rx, e.mesh.root.position.y + 0.7 * sz, e.rz); sp2.scale.setScalar(sz); sp2.rotation.y += dt * 1.6;
    if (!(e.shock > 0) && gameMode !== 'team') { const v = 0.28 + Math.sin(now / 150) * 0.14; e.mesh.mat.emissive.setRGB(v, v * 1.02, v * 1.1); } }
    silverMat.size = 0.16 + Math.abs(Math.sin(now / 160)) * 0.14; silverMat.opacity = 0.65 + Math.sin(now / 90) * 0.3;
    for (let k = si; k < silverSparks.length; k++) silverSparks[k].visible = false; }
  fxTick(dt); stormDraw(now); arenaDraw(now); hidDraw(now, dt); chestDraw(dt, now);
  for (const sp of spits) { if (sp.t < 0 || !sp.m) continue; const m = sp.m; m.visible = true; const u = Math.min(1, sp.t / sp.d); m.position.set(sp.a.x + (sp.b.x - sp.a.x) * u, sp.a.y + (sp.b.y - sp.a.y) * u + Math.sin(u * Math.PI) * 0.25, sp.a.z + (sp.b.z - sp.a.z) * u); }
  if (lblSpit.visible) { lblSpitT -= dt; if (lblSpitT <= 0 || !lblSpit.userData.e) lblSpit.visible = false; else put(lblSpit, lblSpit.userData.e, 2.5); }
  // 이름표
  put = (s, e, h) => { if (!e || !e.mesh || !e.mesh.root.visible) { s.visible = false; return; } s.position.set(e.rx, (e.mesh.root.position.y) + h * (e.size > 1 ? 2.7 : 1), e.rz); };
  lblMe.visible = false; now2 = now; camRight.setFromMatrixColumn(camera.matrixWorld, 0); camRight.y = 0; camRight.normalize();
  tagNearT -= dt; if (tagNearT <= 0) { tagNearT = 0.4; if (phase === 'lobby' || !me) tagNear = null; else { const f = me.alive ? me : (specE && specE.alive ? specE : me); tagNear = new Set(ents.filter(e => e.alive && !e.human && e !== me).sort((a, b) => (a.rx - f.rx) ** 2 + (a.rz - f.rz) ** 2 - (b.rx - f.rx) ** 2 - (b.rz - f.rz) ** 2).slice(0, 8)); } } // 퀴즈 판: 나와 가까운 AI 8명만 이름 전체
  for (const e of ents) if (e.mesh) updateTag(e, dt);
  try { tagDeclutter(); } catch (e) {}
  try { quizTagHide(); } catch (e) {}
  if (lblFirst.visible) put(lblFirst, lblFirst.userData.e, 2.15);
  if (lblCard.visible) put(lblCard, lblCard.userData.e, lblCard.userData.e === lblFirst.userData.e && lblFirst.visible ? 2.5 : 2.15);
  // 목줄
  { let ri = 0, li = 0; if (phase !== 'lobby') for (const holder of ents) { if (!holder.alive || !(holder.leashOn >= 0) || !ents[holder.leashOn]) continue;
    const rp = ri === 0 ? rope : (ropes[ri] || (ropes[ri] = (() => { const r = rope.clone(); r.geometry = rope.geometry.clone(); scene.add(r); return r; })())); ri++;
    rp.material = holder.sp === 'fox' ? lureMat : rope.userData.mat0 || (rope.userData.mat0 = rope.material);
    const t = ents[holder.leashOn]; const a = new THREE.Vector3(holder.rx, 0.75 * (holder.size > 1 ? 2.7 : 1), holder.rz), b = new THREE.Vector3(t.rx, 0.95, t.rz);
    const pos = rp.geometry.attributes.position; for (let i = 0; i < 12; i++) { const u = i / 11; pos.setXYZ(i, a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u - Math.sin(u * Math.PI) * 0.3, a.z + (b.z - a.z) * u); } pos.needsUpdate = true; rp.visible = true;
    if (holder.sp === 'fox') { const L = lureFxAt(li++); L.gr.visible = L.h.visible = true; L.gr.children.forEach((m, k) => { const u = (k + 0.5) / 10; m.position.set(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u - Math.sin(u * Math.PI) * 0.3, a.z + (b.z - a.z) * u); }); L.h.position.set(t.rx, (t.mesh ? t.mesh.root.position.y : 0) + 1.55 + Math.sin(now / 160) * 0.08, t.rz); } }
    for (let k = li; k < lureFx.length; k++) lureFx[k].gr.visible = lureFx[k].h.visible = false;
    if (ri === 0) rope.visible = false; for (let k = Math.max(1, ri); k < ropes.length; k++) if (ropes[k]) ropes[k].visible = false; }
  // 오줌 자국
  let pi = 0; for (const p of puddles.values()) { let m = puddleMeshes[pi]; if (!m) { m = new THREE.Mesh(puddleGeo, puddleMat); m.rotation.x = -Math.PI / 2; m.position.y = 0.035; scene.add(m); puddleMeshes.push(m); } m.visible = phase !== 'lobby'; m.position.x = wx(p.x); m.position.z = wz(p.y); pi++; }
  for (; pi < puddleMeshes.length; pi++) puddleMeshes[pi].visible = false;
  // 카메라
  const narrow = innerWidth / innerHeight < 0.8; tankView = false; const camKind0 = camKind; camKind = '';
  if (phase === 'lobby' || phase === 'loading') {
    const bv = bigRect(), a = lobbyAng, onLob = bv && $('mRoom').classList.contains('hide') && $('mShop').classList.contains('hide') && $('mBag').classList.contains('hide'); lobOnMain = !!onLob;
    if (onLob && phase === 'lobby') { // 로비 광장: 위에서 내려다보기. 가까이 보기는 맵 절반쯤과 내 캐릭터가 가운데, 전체 보기는 광장 전체를 고정 카메라로
      lobBaseV = bv.width < bv.height ? Math.PI / 2 : 0; const k = 2 * Math.tan(camera.fov * Math.PI / 360) / innerHeight, bw = bv.width, bh = bv.height, A = a + lobBase(), el = lobView === 'all' ? (lobBaseV ? 1.2 : 0.45) : 0.64; let d, lx, lz;
      if (lobView === 'all') { const cs = Math.abs(Math.cos(A)), sn = Math.abs(Math.sin(A)), sx = (W + 3) * cs + (H + 3) * sn, sz = (W + 3) * sn + (H + 3) * cs; lz = lobBaseV ? 0 : -3; d = fitAllD(A, el, bw, bh, lz, lobBaseV ? 0 : 0.3); lx = 0; void sx; void sz; } // 맵 네 귀퉁이가 보이는 칸 안에 여백을 두고 들어오는 거리
      else { d = Math.min(18, Math.max(0.65 / (0.11 * k * bh), 4.5 / (k * bw))); lx = me ? me.rx : 0; lz = me ? me.rz : 0; }
      lobCamD = d; camPos.set(lx + Math.sin(A) * Math.cos(el) * d, 0.5 + Math.sin(el) * d, lz + Math.cos(A) * Math.cos(el) * d); camLook.set(lx, 0.5, lz);
    } else { if (onLob && !store.lbFold) lobBvH = bv.height; const bh = bv ? (onLob && store.lbFold ? Math.min(bv.height, lobBvH || bv.height * 0.45) : bv.height) : 0, r = bv ? Math.max(2.2, Math.min(16, lobbyCovV ? 2.0 * innerHeight / Math.min(bv.height, bv.width * 1.05) : 2.42 * innerHeight / bh)) : 3.4; const lx = me ? me.rx : wx(11), lz = me ? me.rz : wz(6), af2 = a + (me && !onLob ? Math.atan2(me.fx, me.fy) : 0); camPos.set(lx + Math.sin(af2) * r, 0.75 + 0.34 * r, lz + Math.cos(af2) * r); camLook.set(lx, 0.75, lz); // 창을 접어도 캐릭터 크기는 그대로, 광장만 넓게. 대기실: 처음엔 정면, 스크롤·드래그로 돌려 봐요. 상점·가방 칸은 머리부터 발까지 다 들어오게
    }
  } else if (podium) { const d = narrow ? 12.5 : 6.2; camPos.set(podium.c.x, 1.7 + d * 0.2, podium.c.z + d); camLook.set(podium.c.x, narrow ? 1.8 : 1.55, podium.c.z); podiumTick(dt); // 시상대를 앞에서
  } else if (hidden === 4 && W === RUN_W && me) { const f = me.alive ? me : (specE && specE.alive ? specE : runLead()) || me, cx = gOX + (f.rx - gOX) * (narrow ? 0.25 : 0.6); camPos.set(cx, narrow ? 24 : 10, f.rz + (narrow ? 17 : 10)); camLook.set(cx, 0, f.rz - (narrow ? 8 : 4)); // 폰 세로는 트랙 폭 20칸이 다 보이게 높이 // 장애물 달리기: 내 뒤에서 결승선 쪽을 바라봐요
  } else if ((tankView = !!(drvTank() && ringOn(me)))) { // 탱크에 타면 운전자 시점(jeong 12-25 21:55): 운전자 바로 뒤 낮은 곳에서 대포 너머 경기장을 레이싱 게임처럼 봐요. 내리거나 떨어지면 원래 화면으로
    const t = tanks[me.tank], sp = tankSeat(t), fx = t.fx, fz = t.fy, bk = narrow ? 4.0 : 3.2, hy = narrow ? 3.5 : 2.5; camPos.set(sp[0] - fx * bk, sp[2] + hy, sp[1] - fz * bk); camLook.set(sp[0] + fx * 6, 0, sp[1] + fz * 6); camKind = 'tank';
  } else if ((camMode === 'follow' && me && me.alive) || (me && !me.alive && ringOn(me) && !specE) || (specE && specE.alive && me && !me.alive)) { // 탈락해서 밖을 다닐 땐 시야 버튼과 상관없이 내 캐릭터를 가운데에
    const f = me.alive || !specE ? me : specE, big = f.size > 1 ? 1.8 : 1, roam = f === me && !me.alive; if (roam) { camPos.set(f.rx, (narrow ? 11 : 8) + 0.6, f.rz + (narrow ? 9 : 8)); camLook.set(f.rx, 0.6, f.rz); camKind = 'roam'; } // 탈락 뒤 걸어 다닐 땐 내 캐릭터가 늘 화면 정중앙(jeong 12-25 21:55): 배경이 움직여요
    else { camPos.set(f.rx * 0.85, (narrow ? 11 : 8) * big, f.rz + (narrow ? 9 : 8) * big); camLook.set(f.rx * 0.9, 0, f.rz - 1.5); }
  } else { camPos.set(0, narrow ? 46 : 21, narrow ? 24 : 15); camLook.set(0, 0, 0.5); }
  if (camZoom !== 1 && zoomOn()) { _zv.subVectors(camPos, camLook).multiplyScalar(camZoom); camPos.copy(camLook).add(_zv); } // 두 손가락·휠 확대·축소: 보는 곳은 그대로, 거리만
  { const cd = camPos.distanceTo(camLook); scene.fog.near = Math.max(45, cd + 12); scene.fog.far = scene.fog.near + 75; } // 멀리서 볼 때(탱크 시야·축소) 경기장이 안개에 묻히지 않게
  const lob = phase === 'lobby' || phase === 'loading', vw = innerWidth, vh = innerHeight;
  const bvr = lob && bigRect();
  if (bvr) { const fc = lobOnMain && lobView !== 'all' ? lobFree(bvr) : null; camera.setViewOffset(vw, vh, vw / 2 - (fc ? fc[0] : bvr.left + bvr.width / 2), vh / 2 - (fc ? fc[1] : bvr.top + bvr.height * (lobOnMain ? 0.5 : 0.47)), vw, vh); } // 크게보기 칸 가운데에 내 캐릭터가 오게(발밑 이름표에 발이 가리지 않게 조금 위로)
  else if (lob && !narrow && vw > 700) camera.setViewOffset(vw, vh, DESK ? 0 : Math.min(220, vw * 0.25), 0, vw, vh);
  else if (lob) camera.setViewOffset(vw, vh, 0, vh * 0.31, vw, vh);
  else if (DESK && !narrow && camKind !== 'roam') camera.setViewOffset(vw, vh, 0, -vh * 0.09, vw, vh); else if (camera.view && camera.view.enabled) camera.clearViewOffset();
  if (camKind !== camKind0) camBlend = 0.45; if (camBlend > 0) camBlend -= dt; // 시점이 바뀔 때(타기·내리기·떨어지기)만 잠깐 부드럽게 넘어가요
  if (lobViewT > 0) lobViewT -= dt; let sm = lob && lobOnMain && !lobbyDrag && lobViewT <= 0 ? 1 : 1 - Math.exp(-dt * (lobOnMain ? 8 : 3.5)); if (camKind && !lob) sm = camBlend > 0 ? 1 - Math.exp(-dt * 9) : 1; camera.position.lerp(camPos, sm); camLookS.lerp(camLook, sm); camera.lookAt(camLookS); // 탈락 뒤·탱크 시점은 카메라가 캐릭터에 딱 붙어 따라가요(늦게 따라오면 화면 가운데에서 벗어나요)
  { if (!meRing) { meRing = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.62, 36).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: 0.95, depthWrite: false })); meRing.renderOrder = 3; scene.add(meRing); }
    meRing.visible = !!(me && me.mesh && phase === 'lobby' && lobOnMain && lobView === 'all'); if (meRing.visible) { meRing.position.set(me.rx, 0.04 + (me.pzYr || 0), me.rz); const s = (1 + 0.06 * Math.sin(now / 200)) * (me.size || 1); meRing.scale.set(s, 1, s); } } // 전체 보기: 내 캐릭터 발밑 고리
  modelLod(); shadowsDraw();
  renderer.render(scene, camera);
}
function loop(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  try { if (phase === 'lobby') pzTick(dt); else { if (pzGoals) pzGoals.visible = false; if (pzGoalFx) pzGoalFx.s.visible = false; if (PZ) pzWant(); } } catch (e) {} // 광장: 로비에서만 켜고, 퀴즈에 들어가면 닫아요
  if (phase !== 'loading' && phase !== 'lobby' && phase !== 'result') { const sub = speed === 3 ? 3 : 1; for (let i = 0; i < sub; i++) update(dt); }
  try { rpgPortalTick(dt); } catch (e) {}
  if (!rpgFr) render(dt, now); // 모험 화면이 떠 있는 동안 로비는 그리지 않아요(광장 연결은 그대로)
  requestAnimationFrame(loop);
}

// ---------- 친구 방 (방장 기기가 게임을 진행) ----------
const DIRN = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const dirCode = e => DIRN.findIndex(d => d[0] === e.fx && d[1] === e.fy);
function snapshot() {
  return { t: 's', q: Q[round - 1] ? Q[round - 1].id : -1, ph: phase, pt: +pt.toFixed(2), r: round, js: judgeStage, g: goldE ? goldE.id : -1, f: lblFirst.visible && lblFirst.userData.e ? lblFirst.userData.e.id : -1, c: lblCard.visible && lblCard.userData.e ? lblCard.userData.e.id : -1,
    e: ents.map(e => [e.gx, e.gy, Math.max(0, dirCode(e)), e.size, (e.alive ? 1 : 0) | (e.shield ? 2 : 0) | (e.frozen ? 4 : 0) | (e.ghost ? 8 : 0) | (e.fast ? 16 : 0) | (e.dance ? 32 : 0) | (e.stun > 0 ? 64 : 0) | (e.under ? 128 : 0) | (e.slow > 0 ? 256 : 0) | (e.shock > 0 ? 512 : 0) | (e.heart ? 1024 : 0) | (e.rideC ? 2048 : 0) | (e.poison > 0 ? 4096 : 0) | (e.shell > 0 ? 8192 : 0) | (e.stars > 0 ? 16384 : 0) | (e.charm > 0 ? 32768 : 0) | (e.mount ? 65536 : 0), e.score, e.kc % 1000, e.sc % 1000, Math.max(0, Math.round(e.spitBan * 10)), e.leashOn, e.flc % 1000, (e.jc || 0) % 1000, e.ride >= 0 ? e.ride : -1]), ...hidSnap(), pd: [...puddles.keys()], ch: chests.map(c => c.snow ? [c.x, c.y, 4, c.id, Math.round((c.snowT || 0) * 10)] : [c.x, c.y, c.open ? (c.taken ? 3 : 2) : c.hits, c.id]), ho: holeKey, ou: outSnap(), tk: tankSnap() };
}
function sendEmo(k) { // 내 알파카 머리 위에 감정 이모지
  if (me && EMOS[k] && phase === 'lobby') { const t = performance.now() / 1000; if ((me.emoCd || 0) > t) return; me.emoCd = t + 0.7; me.emoK = k; me.emoT = 3; if (PZ && PZ.emo && pzOn()) PZ.emo(String(k)); return; } // 로비: 광장 사람들에게도
  if (!me || !EMOS[k] || phase === 'lobby') return;
  $('emoBar').classList.add('hide');
  if (mode === 'client') { if ((me.emoCd || 0) > performance.now() / 1000) return; me.emoCd = performance.now() / 1000 + 0.7; me.emoK = k; me.emoT = 3; if (net) net.send({ t: 'emo', k }); return; }
  emote(me, k);
}
function act(kind) {
  if (me && !me.alive && (kind === 'kick' || kind === 'spit')) { snowGo(); return; } // 탈락해서 둘레에 있으면 기술 키가 눈덩이
  if (me && !me.alive && kind === 'jump') { ringJumpGo(); return; } // 밖에서도 점프(탱크에 탄 사람에게 부딪히기)
  if (!me || phase !== 'answer') return;
  if (mode === 'client') { if (net) net.send({ t: kind }); return; }
  if (kind === 'kick') skillA(me); else if (kind === 'jump') jump(me); else if (kind === 'turn') turnAround(me); else skillB(me);
}
const cleanName = n => String(n || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 10) || '알파카';
const cleanColor = c => /^#[0-9a-f]{6}$/i.test(c) ? c : '#f6ead7';
const cleanHat = h => HATS.some(x => x.id === h) ? h : 'none';
function uniqName(n, pid) { let m = n, k = 2; while (roster.some(p => p.pid !== pid && p.name === m) || BOTS.includes(m)) m = n.slice(0, 8) + k++; return m; }
document.addEventListener('visibilitychange', () => { // 다른 앱에 갔다 오면 연결 서버에 다시 붙어요
  try { if (document.visibilityState === 'visible' && net && net.peer && net.peer.disconnected && !net.peer.destroyed) net.peer.reconnect(); } catch (e) {}
  if (document.visibilityState === 'visible' && net) keepAwake(true);
});
let wakeLock = null;
function keepAwake(on) { try { if (on && navigator.wakeLock && !wakeLock && document.visibilityState === 'visible') navigator.wakeLock.request('screen').then(w => { wakeLock = w; w.addEventListener('release', () => { wakeLock = null; }); }, () => {}); else if (!on && wakeLock) { wakeLock.release(); wakeLock = null; } } catch (e) {} }
const ROOM100 = () => !!(window.AoxRoom && AoxRoom.usable()); // Cloudflare 주소: 서버가 나눠 주는 100명 방, 깃허브 주소: 지금 연결(12명)
const ROOM_CAP = () => ROOM100() ? PLAYERS : 12; // 서버는 아직 100명까지 받아요(본판과 같이 써요). 51번째 사람은 방장이 '가득 찼어요'로 돌려보내요
function transport() { if (window.__oxTransport) return window.__oxTransport(); if (ROOM100()) return AoxRoom.transport({ ns: 'aox1' + NET_TAG }); return peerTransport(); }
// 아주 작은 MQTT(3.1.1) 웹소켓 클라이언트: 연결·구독·보내기(QoS 0)만
function mqttLite(url, onReady, onFail) {
  const enc = new TextEncoder(), dec = new TextDecoder();
  const C = { ok: false, closed: false, onmsg: null, onclose: null };
  let ws; try { ws = new WebSocket(url, 'mqtt'); } catch (e) { setTimeout(() => onFail && onFail('ws'), 0); C.closed = true; C.sub = C.pub = C.close = () => {}; return C; }
  ws.binaryType = 'arraybuffer';
  const vlen = n => { const o = []; do { let b = n % 128; n = Math.floor(n / 128); if (n > 0) b |= 128; o.push(b); } while (n > 0); return o; };
  const str = s => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
  const pkt = (h, body) => { const a = new Uint8Array(1 + vlen(body.length).length + body.length); const L = vlen(body.length); a[0] = h; a.set(L, 1); a.set(body, 1 + L.length); return a; };
  const send = a => { try { if (ws.readyState === 1) ws.send(a); } catch (e) {} };
  let pid = 1, buf = new Uint8Array(0), ping = 0, last = Date.now();
  const cid = 'aox' + Math.random().toString(36).slice(2, 12);
  const dead = why => { // 끊겼거나 응답이 없으면 정리하고 알려요(바깥에서 다시 이어요)
    if (C.closed) return; C.closed = true; clearInterval(ping); clearTimeout(cto); const was = C.ok; C.ok = false;
    ws.onclose = ws.onmessage = ws.onerror = null; try { ws.close(); } catch (e) {}
    if (was) { C.onclose && C.onclose(); } else onFail && onFail(why || 'closed');
  };
  const cto = setTimeout(() => { if (!C.ok) dead('timeout'); }, 10000); // 10초 안에 연결이 안 되면 실패
  ws.onopen = () => send(pkt(0x10, [...str('MQTT'), 4, 2, 0, 30, ...str(cid)]));
  ws.onmessage = ev => {
    last = Date.now();
    const d = new Uint8Array(ev.data), nb = new Uint8Array(buf.length + d.length); nb.set(buf); nb.set(d, buf.length); buf = nb;
    for (;;) {
      if (buf.length < 2) break; let mul = 1, len = 0, i = 1, b;
      do { if (i >= buf.length) return; b = buf[i++]; len += (b & 127) * mul; mul *= 128; } while (b & 128);
      if (buf.length < i + len) break;
      const h0 = buf[0], t = h0 >> 4, body = buf.subarray(i, i + len); buf = buf.slice(i + len);
      if (t === 2) { if (body[1] === 0) { C.ok = true; clearTimeout(cto); ping = setInterval(() => { if (Date.now() - last > 50000) dead('stale'); else send(new Uint8Array([0xc0, 0])); }, 15000); onReady && onReady(C); } else dead('refused'); }
      else if (t === 3) { const tl = (body[0] << 8) | body[1], topic = dec.decode(body.subarray(2, 2 + tl)), off = 2 + tl + (((h0 >> 1) & 3) ? 2 : 0); if (C.onmsg) C.onmsg(topic, dec.decode(body.subarray(off))); }
    }
  };
  ws.onerror = () => { if (!C.ok) dead('ws'); };
  ws.onclose = () => dead('closed');
  C.sub = topic => { const id = pid++ & 0xffff || 1; send(pkt(0x82, [id >> 8, id & 255, ...str(topic), 0])); };
  C.pub = (topic, s) => { const t = str(topic), p = enc.encode(s), body = new Uint8Array(t.length + p.length); body.set(t); body.set(p, t.length); send(pkt(0x30, body)); };
  C.close = () => { if (C.closed) return; C.closed = true; clearInterval(ping); clearTimeout(cto); send(new Uint8Array([0xe0, 0])); ws.onclose = ws.onmessage = ws.onerror = null; try { ws.close(); } catch (e) {} };
  return C;
}

// Supabase 실시간(Broadcast) 웹소켓 클라이언트: 표·데이터는 쓰지 않고 방 안 메시지만 주고받아요
// 주제(topic) 하나가 채널 하나예요. 받는 사람만 그 채널에 들어가서, 메시지가 필요한 사람에게만 가요
function sbLite(base, key, onReady, onFail) {
  const C = { ok: false, closed: false, onmsg: null, onclose: null }, chans = {};
  let ws, ref = 0, hb = 0, last = Date.now();
  const url = base.replace(/^http/, 'ws').replace(/\/+$/, '') + '/realtime/v1/websocket?apikey=' + encodeURIComponent(key) + '&vsn=1.0.0';
  try { ws = new WebSocket(url); } catch (e) { setTimeout(() => onFail && onFail('ws'), 0); C.closed = true; C.sub = C.pub = C.close = () => {}; return C; }
  const send = o => { try { if (ws.readyState === 1) ws.send(JSON.stringify(o)); } catch (e) {} };
  const dead = why => {
    if (C.closed) return; C.closed = true; clearInterval(hb); clearTimeout(cto); const was = C.ok; C.ok = false;
    ws.onclose = ws.onmessage = ws.onerror = null; try { ws.close(); } catch (e) {}
    if (was) { C.onclose && C.onclose(); } else onFail && onFail(why || 'closed');
  };
  const cto = setTimeout(() => { if (!C.ok) dead('timeout'); }, 10000);
  const cname = t => t.replace(/\//g, '-'); // aox1/abcde/c/xy → 채널 aox1-abcde-c-xy
  const join = c => { c.jr = String(++ref); c.joined = false; const p = { config: { broadcast: { ack: false, self: false }, presence: { key: '' }, postgres_changes: [], private: false } }; if (/^eyJ/.test(key)) p.access_token = key; send({ topic: 'realtime:' + c.n, event: 'phx_join', payload: p, ref: c.jr, join_ref: c.jr }); };
  const chan = t => { const n = cname(t); let c = chans[n]; if (!c) { c = chans[n] = { n, t, q: [], sub: false }; join(c); } return c; };
  ws.onopen = () => { C.ok = true; clearTimeout(cto); hb = setInterval(() => { if (Date.now() - last > 70000) dead('stale'); else send({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: String(++ref) }); }, 25000); onReady && onReady(C); };
  ws.onmessage = ev => {
    last = Date.now();
    let m; try { m = JSON.parse(ev.data); } catch (e) { return; } if (!m || typeof m.topic !== 'string') return;
    const c = chans[m.topic.replace(/^realtime:/, '')]; if (!c) return;
    if (m.event === 'phx_reply' && m.ref === c.jr) { if (m.payload && m.payload.status === 'ok') { c.joined = true; for (const x of c.q) { x.join_ref = c.jr; send(x); } c.q = []; } else setTimeout(() => !C.closed && join(c), 3000); return; }
    if (m.event === 'phx_error' || m.event === 'phx_close') { if (!C.closed) setTimeout(() => !C.closed && join(c), 1000); return; }
    if (m.event === 'broadcast' && m.payload && c.sub && C.onmsg) { const p = m.payload.payload; if (p && typeof p.s === 'string') C.onmsg(c.t, p.s); }
  };
  ws.onerror = () => { if (!C.ok) dead('ws'); };
  ws.onclose = () => dead('closed');
  C.sub = t => { chan(t).sub = true; };
  C.pub = (t, s) => { const c = chan(t), o = { topic: 'realtime:' + c.n, event: 'broadcast', payload: { type: 'broadcast', event: 'm', payload: { s } }, ref: String(++ref), join_ref: c.jr }; if (c.joined) send(o); else if (c.q.length < 40) c.q.push(o); };
  C.close = () => { if (C.closed) return; C.closed = true; clearInterval(hb); clearTimeout(cto); for (const n in chans) send({ topic: 'realtime:' + n, event: 'phx_leave', payload: {}, ref: String(++ref), join_ref: chans[n].jr }); ws.onclose = ws.onmessage = ws.onerror = null; try { ws.close(); } catch (e) {} };
  return C;
}
// Cloudflare 무료 중계(Workers + Durable Objects, relay-cf 폴더): 같은 방 코드는 같은 중계 객체에 붙어요
function cfLite(base, room, onReady, onFail) {
  const C = { ok: false, closed: false, onmsg: null, onclose: null };
  let ws, hb = 0, last = Date.now();
  const url = base.replace(/^http/, 'ws').replace(/\/+$/, '') + '/ws?room=' + encodeURIComponent(room);
  try { ws = new WebSocket(url); } catch (e) { setTimeout(() => onFail && onFail('ws'), 0); C.closed = true; C.sub = C.pub = C.close = () => {}; return C; }
  const send = s => { try { if (ws.readyState === 1) ws.send(s); } catch (e) {} };
  const dead = why => {
    if (C.closed) return; C.closed = true; clearInterval(hb); clearTimeout(cto); const was = C.ok; C.ok = false;
    ws.onclose = ws.onmessage = ws.onerror = null; try { ws.close(); } catch (e) {}
    if (was) { C.onclose && C.onclose(); } else onFail && onFail(why || 'closed');
  };
  const cto = setTimeout(() => { if (!C.ok) dead('timeout'); }, 10000);
  ws.onopen = () => { C.ok = true; clearTimeout(cto); hb = setInterval(() => { if (Date.now() - last > 70000) dead('stale'); else send('ping'); }, 25000); onReady && onReady(C); }; // ping은 서버가 깨지 않고 바로 답해요(요금 없음)
  ws.onmessage = ev => {
    last = Date.now(); if (ev.data === 'pong') return;
    let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
    if (m && typeof m.t === 'string' && typeof m.d === 'string' && C.onmsg) C.onmsg(m.t, m.d);
  };
  ws.onerror = () => { if (!C.ok) dead('ws'); };
  ws.onclose = () => dead('closed');
  C.sub = t => send(JSON.stringify({ s: t }));
  C.pub = (t, s) => send(JSON.stringify({ p: t, d: s }));
  C.close = () => { if (C.closed) return; C.closed = true; clearInterval(hb); clearTimeout(cto); ws.onclose = ws.onmessage = ws.onerror = null; try { ws.close(1000); } catch (e) {} };
  return C;
}
const relayClient = (u, ok, no) => u && u.cf ? cfLite(u.cf, u.room, ok, no) : typeof u === 'object' && u ? sbLite(u.sb, u.k, ok, no) : mqttLite(u, ok, no);
// 끊기면 저절로 다시 잇는 중계 연결(휴대폰에서 다른 앱에 다녀와도 방이 살아 있게)
const liveRelays = new Set();
function keepRelay(u, onUp, onDown) {
  const P = { ok: false, closed: false, failed: false, onmsg: null, subs: [], cur: null }; let tries = 0, tm = 0;
  const go = () => {
    tm = 0; if (P.closed) return;
    const R = relayClient(u, () => { if (R !== P.cur || P.closed) return; tries = 0; P.ok = true; P.failed = false; for (const t of P.subs) R.sub(t); onUp && onUp(P); }, () => down(R));
    R.onclose = () => down(R); R.onmsg = (t, p) => { if (R === P.cur && P.onmsg) P.onmsg(t, p); }; P.cur = R;
  };
  const down = R => { if (R !== P.cur || R.gone) return; R.gone = true; const was = P.ok; P.ok = false; if (!was) P.failed = true; onDown && onDown(P); if (!P.closed) tm = setTimeout(go, Math.min(15000, 1000 * 2 ** Math.min(tries++, 4))); };
  P.sub = t => { if (!P.subs.includes(t)) P.subs.push(t); if (P.ok) P.cur.sub(t); };
  P.pub = (t, s) => { if (P.ok) P.cur.pub(t, s); };
  P.wake = () => { if (!P.closed && !P.ok && tm) { clearTimeout(tm); go(); } }; // 화면이 다시 켜지면 바로 다시 이어요
  P.close = () => { P.closed = true; clearTimeout(tm); liveRelays.delete(P); if (P.cur) P.cur.close(); };
  liveRelays.add(P); go(); return P;
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') for (const P of liveRelays) P.wake(); });

// 친구 방 연결: 직접 연결(PeerJS)과 중계 서버(Supabase 실시간 + 무료 공개 MQTT)를 함께 써요. 먼저 붙는 쪽으로 들어가요
const SB_URL = 'https://itcyydbdcxgegvsbcgmv.supabase.co', SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Iml0Y3l5ZGJkY3hnZWd2c2JjZ212Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQxMjY1NzMsImV4cCI6MjEwOTcwMjU3M30.6HJwqOe49_5TbFn3puQ4WZgM5t9AJLRUxbJYHZ_eEsU'; // 공개(anon) 키: 브라우저에 넣어도 되는 키예요. 실시간 방송만 써요
const CF_RELAY_F = () => window.__oxPlazaUrl !== undefined ? '' : CF_BASE(); // Cloudflare 무료 주소에서 열면 같은 주소의 중계를 써요 // Cloudflare 중계 주소(relay-cf 를 배포한 뒤 https://alpaca-ox-relay.<계정>.workers.dev 를 넣어요). 비어 있으면 안 써요
// 중계 목록: Cloudflare(무료 한도 안에서 먼저) → Supabase → 공개 MQTT. 방 코드를 붙여서 같은 방은 같은 곳에 모여요
const RELAYS = code => (window.__oxRelays || [CF_RELAY_F() && { cf: CF_RELAY_F() }, { sb: SB_URL, k: SB_KEY }, 'wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt']).filter(Boolean).map(u => u && u.cf ? { cf: u.cf, room: String(code || '').toLowerCase() } : u);
const NET_TAG = /\/preview\//.test(location.pathname) ? 'p' : ''; // 시험 주소와 웹판은 방·목록을 따로 써요(버전이 달라 섞이지 않게)
const RELAY_NS = 'aox1' + NET_TAG + '/', BUILD = '12-28 00:30', RELAY_TO = 25000;
// ---------- 열린 방 목록: 방장은 무료 공개 중계(Supabase 실시간·공개 MQTT 전부)에 몇 초마다 방 정보를 알리고, 방 만들기 창은 그걸 모아 보여 줘요 ----------
const BOARD_T = RELAY_NS + 'rooms', BOARD_EVERY = 4000, BOARD_TTL = 13000;
let board = null, boardRooms = {}, boardTimer = 0, boardT0 = 0;
function relayBoard() {
  const B = { rs: [], onmsg: null, up: null };
  for (const u of RELAYS('rooms')) { const R = keepRelay(u, () => B.up && B.up()); R.sub(BOARD_T); R.onmsg = (t, p) => { if (t === BOARD_T && B.onmsg) B.onmsg(p); }; B.rs.push(R); }
  B.pub = s => { for (const R of B.rs) R.pub(BOARD_T, s); };
  B.close = () => { for (const R of B.rs) R.close(); };
  return B;
}
// ---------- 방 이름·공개/비공개: 암호는 방장만 알고(목록·방송에 안 실어요), 손님이 들어올 때 방장이 한 번 쓰는 질문으로 확인해요 ----------
let roomKeyD = ''; // 이어받은 방장은 암호 대신 암호로 만든 열쇠만 알아요
const TOPICS = [['all', '🎲', '전체'], ['역사', '📜', '역사'], ['수도', '🏙️', '수도'], ['과학', '🔬', '과학'], ['수학', '➗', '수학'], ['상식', '💡', '상식'], ['넌센스', '🤪', '넌센스'], ['영어', '🔤', '영어'], ['속담·사자성어', '📖', '속담·사자성어'], ['음악', '🎵', '음악'], ['영화', '🎬', '영화']]; // 12-24 jeong: 방을 만들 때 퀴즈 주제(문제의 cat)
const cleanTopic = t => TOPICS.some(x => x[0] === t) ? t : 'all', topicName = t => (TOPICS.find(x => x[0] === t) || TOPICS[0])[2];
var roomTopic = 'all', findTopic = 'all', roomListLast = [];
let roomKind = 'make', roomName = '', roomPriv = false, roomKey = '', roomAuth = new Set(), roomChal = {}, joinKey = '', joinInfo = null;
const cleanRoomName = n => String(n || '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);
function sha256(str) { // 작은 SHA-256(브라우저마다 안전한 연결이 아니어도 돌아가게)
  const K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
  const b = Array.from(unescape(encodeURIComponent(str)), c => c.charCodeAt(0)), l = b.length * 8; b.push(0x80); while (b.length % 64 !== 56) b.push(0); for (let i = 7; i >= 0; i--) b.push(i > 3 ? 0 : (l >>> (i * 8)) & 255);
  let H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19]; const r = (x, n) => (x >>> n) | (x << (32 - n)), W = new Array(64);
  for (let o = 0; o < b.length; o += 64) { for (let i = 0; i < 16; i++) W[i] = (b[o + i * 4] << 24) | (b[o + i * 4 + 1] << 16) | (b[o + i * 4 + 2] << 8) | b[o + i * 4 + 3];
    for (let i = 16; i < 64; i++) { const s0 = r(W[i - 15], 7) ^ r(W[i - 15], 18) ^ (W[i - 15] >>> 3), s1 = r(W[i - 2], 17) ^ r(W[i - 2], 19) ^ (W[i - 2] >>> 10); W[i] = (W[i - 16] + s0 + W[i - 7] + s1) | 0; }
    let [a, bb, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) { const t1 = (h + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + W[i]) | 0, t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & bb) ^ (a & c) ^ (bb & c))) | 0; h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = bb; bb = a; a = (t1 + t2) | 0; }
    H = H.map((x, i) => (x + [a, bb, c, d, e, f, g, h][i]) | 0); }
  return H.map(x => (x >>> 0).toString(16).padStart(8, '0')).join('');
}
const pwKey = (code, pw) => sha256('aox-room|' + String(code).toUpperCase() + '|' + pw); // 방마다 다른 열쇠(암호 자체는 어디에도 안 보내요)
function askPw(info, bad) { // 비공개 방 암호 창
  joinInfo = info; $('pwRoom').textContent = info.n ? `${info.n}` : `방 코드 ${info.c}`; $('pwIn').value = ''; $('pwErr').textContent = bad || ''; $('mPw').classList.remove('hide'); setTimeout(() => { try { $('pwIn').focus(); } catch (e) {} }, 50);
}
function pwSubmit() {
  const pw = $('pwIn').value; if (!pw) { $('pwErr').textContent = '암호를 넣어 주세요.'; return; }
  const info = joinInfo; if (!info) return; joinKey = pwKey(info.c, pw); $('mPw').classList.add('hide'); $('pwIn').value = '';
  if (net && mode === 'client' && roomCode === info.c && info.n2) { net.send({ ...helloMsg(), pp: sha256(info.n2 + '|' + joinKey) }); netNote('암호를 확인하는 중…'); return; } // 방장이 물어본 뒤
  if (net) return; $('code').value = info.c; view = 'room'; gameMode = 'solo'; myReady = false; joinRoom(info.c); boardWant(); renderRoom();
}
function pwCancel() { $('mPw').classList.add('hide'); joinKey = ''; if (net && mode === 'client' && !roster.length) leaveRoom('비공개 방 들어가기를 그만뒀어요.', true); joinInfo = null; }
function boardWant() {
  const listen = phase === 'lobby' && roomPick && view !== 'room' && roomKind === 'find', host = mode === 'host' && hostOpen;
  const want = (listen || host) && (!inClaude || !!window.__oxBoard);
  if (want && !board) { try { board = window.__oxBoard ? window.__oxBoard() : relayBoard(); board.onmsg = boardIn; board.up = () => boardTick(); boardT0 = Date.now(); } catch (e) { board = null; } }
  if (!want && board) { board.close(); board = null; boardRooms = {}; }
  clearInterval(boardTimer); boardTimer = board ? setInterval(boardTick, BOARD_EVERY) : 0;
  if (board) boardTick(); renderRoomList();
}
function boardTick() {
  if (!board) return;
  if (mode === 'host' && hostOpen && roomCode) board.pub(JSON.stringify({ v: 1, c: roomCode, n: myName(), r: roomName || '', p: roomPriv ? 1 : 0, g: gameMode, tp: roomTopic, k: Math.max(1, roster.length), mx: ROOM_CAP(), s: phase === 'lobby' || phase === 'result' ? 'w' : 'p', a: cleanSp(P.sp), l: myLv() }));
  const now = Date.now(); for (const c in boardRooms) if (now - boardRooms[c].t > BOARD_TTL) delete boardRooms[c];
  renderRoomList();
}
function boardIn(p) {
  let o; try { o = typeof p === 'string' && p.length < 600 ? JSON.parse(p) : null; } catch (e) { return; }
  if (!o || o.v !== 1 || typeof o.c !== 'string' || !/^[A-Z2-9]{5}$/.test(o.c)) return;
  if (o.z) { delete boardRooms[o.c]; renderRoomList(); return; }
  if (!boardRooms[o.c] && Object.keys(boardRooms).length >= 40) return;
  boardRooms[o.c] = { c: o.c, n: cleanName(o.n), r: cleanRoomName(o.r), p: o.p ? 1 : 0, g: o.g === 'team' ? 'team' : 'solo', k: Math.max(1, Math.min(100, o.k | 0)), mx: Math.max(1, Math.min(100, o.mx | 0 || 12)), s: o.s === 'p' ? 'p' : 'w', a: cleanSp(o.a), l: cleanLv(o.l), tp: cleanTopic(o.tp), t: Date.now() };
  renderRoomList();
}
function renderRoomList() {
  const ul = $('roomList'); if (!ul || $('vMain').classList.contains('hide') || $('mRoom').classList.contains('hide')) return;
  const now = Date.now(), pzr = pzRooms.filter(r => r && typeof r.c === 'string' && /^[A-Z2-9]{5}$/.test(r.c)).map(r => ({ c: r.c, n: cleanName(r.by || ''), r: cleanRoomName(r.n), p: r.lk ? 1 : 0, g: r.md === 'team' ? 'team' : 'solo', k: Math.max(1, Math.min(100, r.p | 0)), mx: Math.max(1, Math.min(100, r.mx | 0 || 12)), s: r.st === 'play' ? 'p' : 'w', a: cleanSp(r.sp), l: 0, tp: cleanTopic(r.tp), t: now }));
  const all = Object.assign({}, boardRooms); for (const r of pzr) all[r.c] = Object.assign({}, all[r.c] || {}, r); // 광장 목록과 중계 목록을 합쳐요
  roomListLast = Object.values(all).filter(r => now - r.t <= BOARD_TTL && r.c !== roomCode); topicChips('fTopic', findTopic, true);
  const rs = roomListLast.filter(r => findTopic === 'all' || r.tp === findTopic).sort((a, b) => (a.s === 'p') - (b.s === 'p') || (a.k >= (a.mx || 12)) - (b.k >= (b.mx || 12)) || b.t - a.t);
  const html = rs.map(r => { const ic = SP_ICON[r.a] ? `<img src="${SP_ICON[r.a]}" alt="">` : (SPECIES[r.a] || SPECIES.alpaca).i, st = r.s === 'p' ? '<b class="rst">게임 중</b>' : r.k >= (r.mx || 12) ? '<b class="rst">가득 참</b>' : `<button data-c="${r.c}"${r.p ? ' data-p="1"' : ''}>${r.p ? '🔒 들어가기' : '들어가기'}</button>`;
    return `<li class="${r.s === 'p' || r.k >= (r.mx || 12) ? 'off' : ''}"><span class="ri">${ic}</span><span class="rn"><b>${r.p ? '🔒 ' : ''}${esc(r.r || r.n + '의 방')}</b><small>${r.tp && r.tp !== 'all' ? `<i class="rtp">${esc(topicName(r.tp))}</i> ` : ''}방장 ${esc(r.n)} · ${r.g === 'team' ? '팀전' : '개인전'} · ${r.k}/${r.mx || 12}명 · ${r.p ? '비공개' : '공개'}</small></span>${st}</li>`; }).join('');
  if (ul.innerHTML !== html) ul.innerHTML = html;
  $('roomListNote').textContent = !board ? (inClaude ? '이 Claude 페이지에서는 열린 방을 볼 수 없어요. 게임 웹사이트에서 열어 주세요.' : '') : rs.length ? (rs.some(r => r.s === 'p') ? '게임 중인 방은 그 판이 끝나면 들어갈 수 있어요.' : '') : now - boardT0 < 6000 ? '열린 방을 찾는 중이에요…' : '지금 열린 방이 없어요. 개인전이나 팀전을 눌러 방을 만들어 보세요.';
}
function peerTransport() {
  const T = { conns: {}, peer: null, relays: [], sn: 0 };
  T.host = (code, cb) => {
    const rt = RELAY_NS + code.toLowerCase(); let opened = false, peerFail = null;
    const open = () => { if (!opened) { opened = true; cb.open(); } };
    const failCheck = () => { if (!opened && peerFail && T.relays.every(p => p.failed)) cb.error(peerFail); };
    if (window.Peer) {
      try {
        const peer = T.peer = new Peer('alpacaox' + NET_TAG + '-' + code.toLowerCase(), { debug: 0 });
        peer.on('open', open);
        peer.on('error', er => { const t = er && er.type || 'error'; if (t === 'unavailable-id') { peerFail = t; cb.error(t); return; } if (!peerFail) peerFail = t; failCheck(); });
        peer.on('disconnected', () => { try { if (!T.closed) peer.reconnect(); } catch (e) {} });
        peer.on('connection', c => {
          c.on('open', () => { T.conns[c.peer] = c; });
          c.on('data', d => cb.msg(c.peer, d));
          c.on('close', () => { if (T.conns[c.peer] === c) { delete T.conns[c.peer]; cb.leave(c.peer); } });
          c.on('error', () => {});
        });
      } catch (e) { peerFail = 'browser-incompatible'; }
    } else peerFail = 'browser-incompatible';
    const relayIn = (R, p) => {
      let o; try { o = JSON.parse(p); } catch (e) { return; }
      if (!o || typeof o.f !== 'string' || o.f.length > 24) return; const pid = 'r-' + o.f; let c = T.conns[pid];
      if (o.hi) { if (!c) c = T.conns[pid] = { open: true, relay: true, send: m => c.R.pub(rt + '/c/' + o.f, JSON.stringify(m)), close: () => { if (T.conns[pid] === c) { delete T.conns[pid]; cb.leave(pid); } } }; c.R = R; c.last = Date.now(); c.send({ t: '_ok' }); return; }
      if (!c) return; c.R = R; c.last = Date.now();
      if (o.bye) { c.close(); return; }
      if (o.m && typeof o.m === 'object' && o.m.t !== '_p') cb.msg(pid, o.m);
    };
    const rs = () => cb.relay && cb.relay(T.relays.filter(p => p.ok).length, T.relays.filter(p => p.failed).length, T.relays.length, !peerFail);
    for (const u of RELAYS(code)) { const R = keepRelay(u, () => { rs(); open(); }, () => { rs(); failCheck(); }); R.sub(rt + '/h'); R.onmsg = (tp, p) => relayIn(R, p); T.relays.push(R); }
    T.rTimer = setInterval(() => { const now = Date.now(); for (const k in T.conns) { const c = T.conns[k]; if (!c.relay) continue; if (now - c.last > RELAY_TO) c.close(); else if (now - (c.lp || 0) > 3000) { c.lp = now; c.send({ t: '_p' }); } } }, 1000);
    setTimeout(failCheck, 0);
  };
  T.join = (code, cb) => { // 방장이 잠깐 다른 앱에 가 있어도 붙을 때까지 계속 다시 시도해요
    const rt = RELAY_NS + code.toLowerCase(); let done = false, tries = 0, relayOn = false;
    const startRelay = () => { // 중계 서버로도 같이 찾아요
      if (done || relayOn || T.closed) return; relayOn = true; cb.status && cb.status(-1);
      const me = Math.random().toString(36).slice(2, 12);
      const js = () => { if (!done) cb.status && cb.status(-2, T.relays.filter(p => p.ok).length, T.relays.filter(p => p.failed && !p.ok).length, T.relays.length); };
      const list = RELAYS(code), t0 = Date.now(); let cfR = null; // Cloudflare가 살아 있으면 다른 중계는 조금 늦게 인사해서 Cloudflare로 붙게 해요
      for (const u of list) {
        const R = keepRelay(u, () => { if (done && T.R !== R) { R.close(); return; } js(); if (done) return; const w = !u.cf && cfR && !cfR.failed ? 2000 - (Date.now() - t0) : 0; if (w > 0) setTimeout(() => { if (!done && R.ok) R.pub(rt + '/h', JSON.stringify({ f: me, hi: 1 })); }, w); else R.pub(rt + '/h', JSON.stringify({ f: me, hi: 1 })); }, js);
        if (u.cf) cfR = R;
        R.sub(rt + '/c/' + me);
        const hi = () => { if (done || R.closed) return; R.pub(rt + '/h', JSON.stringify({ f: me, hi: 1 })); setTimeout(hi, 2500); }; setTimeout(hi, 2500);
        R.onmsg = (tp, p) => {
          let m; try { m = JSON.parse(p); } catch (e) { return; } if (!m || typeof m !== 'object') return;
          if (!done && m.t === '_ok') {
            done = true; T.R = R; T.last = Date.now(); for (const o of T.relays) if (o !== R) o.close();
            if (T.peer) { try { T.peer.destroy(); } catch (e) {} }
            T.conns.host = { open: true, relay: true, send: x => R.pub(rt + '/h', JSON.stringify({ f: me, m: x })) };
            T.bye = () => R.pub(rt + '/h', JSON.stringify({ f: me, bye: 1 }));
            T.rTimer = setInterval(() => { if (T.closed) return; if (Date.now() - T.last > RELAY_TO) { clearInterval(T.rTimer); if (T.conns.host && T.conns.host.relay) { T.conns.host = null; R.close(); cb.close(); } } else if (R.ok) R.pub(rt + '/h', JSON.stringify({ f: me, m: { t: '_p' } })); }, 3000);
            cb.open(); return;
          }
          if (T.R === R) { T.last = Date.now(); if (m.t === '_ok') R.pub(rt + '/h', JSON.stringify({ f: me, m: { t: '_p' } })); else if (m.t !== '_p') cb.msg('host', m); }
        };
        T.relays.push(R);
      }
    };
    let peer = null;
    try { if (window.Peer) peer = T.peer = new Peer({ debug: 0 }); } catch (e) { peer = null; }
    if (!peer) { startRelay(); return; }
    const attempt = () => {
      if (done || T.closed || peer.destroyed) return;
      tries++; if (!relayOn) cb.status && cb.status(tries); // 중계로 넘어간 뒤엔 중계 상태만 보여요
      const c = peer.connect('alpacaox' + NET_TAG + '-' + code.toLowerCase(), { reliable: true, serialization: 'json' });
      const to = setTimeout(() => { if (!done && !c.open) { try { c.close(); } catch (e) {} attempt(); } }, 6000);
      c.on('open', () => { if (done) { try { c.close(); } catch (e) {} return; } clearTimeout(to); done = true; for (const o of T.relays) o.close(); T.conns.host = c; cb.open(); });
      c.on('data', d => { if (T.conns.host === c) cb.msg('host', d); });
      c.on('close', () => { if (T.conns.host === c) cb.close(); });
      c.on('error', () => {});
    };
    peer.on('open', attempt);
    peer.on('error', () => { if (!done) startRelay(); }); // 직접 연결 서버가 안 되면 바로 중계 서버로
    peer.on('disconnected', () => { try { if (!T.closed && !done) peer.reconnect(); } catch (e) {} });
    setTimeout(startRelay, 1500);
  };
  T.send = m => { const c = T.conns.host; if (c && c.open) c.send(m); };
  T.to = (pid, m) => { const c = T.conns[pid]; if (c && c.open) c.send(m); };
  T.all = m => { const sn = m && m.t === 's' ? ++T.sn : 0; for (const k in T.conns) { const c = T.conns[k]; if (!c.open) continue; if (c.relay && sn && sn % 2) continue; c.send(m); } }; // 중계로 붙은 손님은 장면을 절반만 보내요
  T.kick = pid => { const c = T.conns[pid]; if (c) c.close(); };
  T.close = () => { T.closed = true; try { T.bye && T.bye(); } catch (e) {} clearInterval(T.rTimer); for (const R of T.relays) R.close(); try { T.peer && T.peer.destroy(); } catch (e) {} };
  return T;
}
function netNote(t, warn) { for (const id of ['netNote', 'netNote1']) { const n = $(id); if (n) { n.textContent = t; n.classList.toggle('warn', !!warn); } } const l = $('lnet'); if (l) { l.textContent = t; l.classList.toggle('warn', !!warn); } }
const SITE = /\.workers\.dev$/.test(location.hostname) ? location.origin + '/' + (NET_TAG ? 'preview/' : '') : NET_TAG ? CF_HOME + '/preview/' : 'https://suminjeong-60.github.io/alpaca-ox-quiz/'; // 시험판 초대 링크는 새 주소로
function netBlocked() { // 친구 방을 못 여는 이유를 바로 알려요
  if (window.__oxTransport) return false;
  if (inClaude) { netNote(`이 Claude 페이지에서는 친구 방을 만들 수 없어요. 게임 웹사이트 ${SITE} 에서 만들어 주세요.`, true); return true; }
  if (false) { netNote('친구 방 연결 도구를 불러오지 못했어요. 새로고침하거나 다른 인터넷(와이파이·데이터)으로 다시 해 주세요.', true); return true; }
  return false;
}
let netTimer = 0;
const inClaude = (() => { try { return !!window.claude || /claude\.(ai|site)$|claudeusercontent/.test(location.hostname); } catch (e) { return true; } })();
function makeRoom() {
  if (net) return;
  if (netBlocked()) return;
  const AB = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let old = null; try { old = JSON.parse(sessionStorage.getItem('aoxRoom')); } catch (e) {}
  const reuse = old && typeof old.c === 'string' && /^[A-Z2-9]{5}$/.test(old.c) && Date.now() - old.t < 30 * 60000 && !makeRoom.fresh; makeRoom.fresh = false;
  roomCode = reuse ? old.c : Array.from({ length: 5 }, () => AB[Math.floor(Math.random() * AB.length)]).join('');
  try { sessionStorage.setItem('aoxRoom', JSON.stringify({ c: roomCode, t: Date.now() })); } catch (e) {}
  mode = 'host'; net = transport(); netNote('방을 여는 중…');
  const myNet = net; let opened = false;
  clearTimeout(netTimer); netTimer = setTimeout(() => { if (!opened && net === myNet) { closeNet(); netNote('연결 서버가 응답하지 않아 방을 열지 못했어요. 잠시 뒤 다시 하거나 다른 인터넷으로 해 주세요.', true); } }, 15000);
  roster = [{ pid: 'host', ak: acctNick(), tt: P.tt || '', name: myName(), color: myColor(), hat: P.hat, gl: P.gl, ti: P.ti, gm: store.games | 0, sp: P.sp, lv: myLv(), uid: P.uid, xp: P.xp | 0, rep: myRep(), team: P.team }]; renderRoom();
  net.host(roomCode, {
    open: () => { opened = true; hostOpen = true; clearTimeout(netTimer); boardWant(); netNote('방이 열렸어요. 친구 목록의 초대 버튼이나 방 코드·링크로 친구를 불러요.'); keepAwake(true); renderRoom(); socFlush(); },
    relay: (ok, fail, n, peerOk) => { if (!hostOpen) return; netNote(`방이 열렸어요. 초대를 보낸 뒤 이 화면으로 돌아와 켜 두세요. (직접 연결 ${peerOk ? '준비됨' : '안 됨'} · 중계 서버 ${ok}/${n})`, !peerOk && !ok); },
    error: t => { if (t === 'quota') { clearTimeout(netTimer); leaveRoom('오늘은 자리가 다 찼어요. 아침 9시에 다시 열려요.', true); netNote('오늘은 자리가 다 찼어요. 아침 9시에 다시 열려요.', true); return; } if (opened && t !== 'unavailable-id' && t !== 'browser-incompatible') return; clearTimeout(netTimer); if (t === 'unavailable-id' && reuse) return; if (t === 'unavailable-id' && !opened) { net.close(); net = null; mode = 'solo'; makeRoom.fresh = true; makeRoom(); } else { closeNet(); netNote(t === 'browser-incompatible' ? '이 브라우저는 친구 방을 지원하지 않아요. 크롬이나 사파리 최신 버전으로 열어 주세요.' : `방을 열지 못했어요(${String(t).slice(0, 30)}). 인터넷 연결을 확인하고 다시 해 주세요.`, true); } },
    leave: pid => onLeave(pid),
    msg: (pid, m) => hostMsg(pid, m),
  });
}
function hostMsg(pid, m) {
  if (!m || typeof m !== 'object') return;
  if (roomBanP.has(pid) || (m.t === 'hello' && roomBan.has(cleanUid(m.u)))) { roomBanP.add(pid); net.to(pid, { t: m.t === 'hello' ? 'banned' : 'kicked' }); return; } // 쫓겨난 사람은 그 방에 다시 못 들어와요
  if (roomPriv && !roomAuth.has(pid) && m.t !== 'hello') return; // 비공개 방: 암호 확인 전엔 아무것도 안 받아요
  if (m.t === 'hello') {
    if (phase !== 'lobby' && phase !== 'result') { net.to(pid, { t: 'busy' }); return; }
    if (roomPriv && !roomAuth.has(pid)) { // 방장이 한 번 쓰는 질문(n)을 보내고, 손님은 암호로 만든 답(pp)만 보내요
      const C = roomChal[pid];
      if (C && typeof m.pp === 'string' && m.pp === sha256(C.n + '|' + (roomKeyD || pwKey(roomCode, roomKey)))) { roomAuth.add(pid); delete roomChal[pid]; }
      else { const tries = C ? C.k + (m.pp ? 1 : 0) : 0; if (tries >= 5) { net.to(pid, { t: 'pwlock' }); return; } const n = Math.random().toString(36).slice(2) + Date.now().toString(36); roomChal[pid] = { n, k: tries }; net.to(pid, { t: 'pw', n, bad: !!(C && m.pp), name: roomName }); return; }
    }
    if (roster.length >= ROOM_CAP() && !roster.some(p => p.pid === pid)) { net.to(pid, { t: 'full' }); return; }
    const p = roster.find(x => x.pid === pid) || (roster.push({ pid }), roster[roster.length - 1]);
    p.name = uniqName(cleanName(m.name), pid); p.color = cleanColor(m.color); p.hat = cleanHat(m.hat); p.gl = cleanGl(m.gl); p.ti = cleanTi(m.ti); p.gm = Math.max(0, m.gm | 0); p.sp = cleanSp(m.sp); p.lv = cleanLv(m.lv); p.uid = cleanUid(m.u); p.ak = cleanAk(m.ak); p.tt = cleanTt(m.tt); p.xp = Math.max(0, +m.x || 0) | 0; p.qv = m.qv | 0; p.rep = cleanRep(m.rp); p.team = m.tm === 'W' ? 'W' : 'B'; if (gameMode === 'team') p.color = TEAMS[p.team].c; touchFriends();
    sendRoster(); renderRoom(); return;
  }
  if (m.t === 'chat') { roomChatIn(pid, m.c); return; }
  if (m.t === 'frq') { frqRelay(cleanAk(m.ak)); return; }
  if (m.t === 'wait') { const p = roster.find(x => x.pid === pid); if (p) { p.wait = !!m.on; sendRoster(); } return; }
  if (m.t === 'ready') { const p = roster.find(x => x.pid === pid); if (p && (phase === 'lobby' || phase === 'result')) { p.ready = !!m.on; sendRoster(); renderRoom(); } return; }
  const e = ents.find(x => x.remote === pid);
  if (!e) return;
  if (m.t === 'in') { const d = Array.isArray(m.d) ? DIRN.find(x => x[0] === m.d[0] && x[1] === m.d[1]) : null; e.inp = { d: d || null, turn: !!m.turn }; }
  else if (m.t === 'kick') { if (phase === 'answer') skillA(e); }
  else if (m.t === 'spit') { if (phase === 'answer') skillB(e); }
  else if (m.t === 'useice') { const t = ents[m.target | 0], ok = useIce(e, t); if (!ok && e.ice) net.to(pid, { t: 'ice', on: e.ice }); }
  else if (m.t === 'jump') jump(e);
  else if (m.t === 'rjump') ringJump(e);
  else if (m.t === 'turn') turnAround(e);
  else if (m.t === 'emo') emote(e, m.k | 0);
  else if (m.t === 'revive') revHost(e, m);
  else if (m.t === 'snow') snowThrow(e);
  else if (m.t === 'pick' && phase === 'pick' && pickHand && roundFirst === e) {
    const type = pickHand.includes(m.type) ? m.type : pick(pickHand), tg = ents[m.target];
    pending = { holder: e.id, type, target: CARDS[type].cat ? (m.target >= 0 && m.target < CATS.length ? m.target | 0 : 0) : CARDS[type].map ? (m.target >= 0 && m.target < ARENA_KEYS.length ? m.target | 0 : -1) : null };
    pickHand = null; pickWait = 0.8;
  }
}
function onLeave(pid) {
  roomAuth.delete(pid); delete roomChal[pid];
  const i = roster.findIndex(p => p.pid === pid); if (i > 0) roster.splice(i, 1);
  const e = ents.find(x => x.remote === pid);
  if (e) { e.remote = null; e.human = false; e.inp = null; e.left = true; if (e.alive) { sayAll(`${esc(e.name)}이(가) 나가서 AI가 대신해요`, 1.6); const q = Q[round - 1]; e.bot = { knows: q ? Math.random() < KNOW[q.stars] : true, react: 0, decided: false, side: null, tx: e.gx, ty: e.gy, stuck: 0, cd: MOVE_CD }; } }
  sendRoster(); renderRoom();
}
function sendRoster() { if (net && mode === 'host') net.all({ t: 'roster', bv: BUILD, ai: roomAIList().map(a => [a.s, a.n]), code: roomCode, rn: roomName, tp: roomTopic, rp: roomPriv ? 1 : 0, ps: roster.map(p => ({ s: p.sp, n: p.name, c: p.color, h: p.hat, g: p.gl || 'none', ti: p.ti || 'none', gm: p.gm | 0, l: p.lv || 0, host: p.pid === 'host' ? 1 : 0, r: p.pid === 'host' || p.ready ? 1 : 0, u: p.uid || '', ak: p.ak || '', tt: p.tt || '', x: p.xp || 0, rp: p.rep || null, tm: p.team || 'B', w: p.wait ? 1 : 0 })), bots: P.bots, gm: gameMode, bn: [...roomBan].slice(0, 200) }); }
function joinRoom(code) {
  code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  if (!code || net) { if (!code) netNote('방 코드를 넣어 주세요.'); return; }
  if (netBlocked()) return;
  mode = 'client'; net = transport(); roomCode = code; roster = []; netNote('방에 들어가는 중…'); renderRoom();
  const timer = setTimeout(() => { if (mode === 'client' && !roster.length) { closeNet(); netNote('방장에게 연결하지 못했어요. 방장이 게임 화면을 켜 둔 채인지 확인하고 들어가기를 다시 눌러 주세요. 계속 안 되면 와이파이나 데이터를 바꿔 보세요.', true); } }, 120000);
  net.join(code, {
    open: () => { netNote('방장과 연결됐어요. 대기실 정보를 받는 중…'); net.send(helloMsg()); keepAwake(true); },
    status: (n, a, b, c) => { if (n === -3) { netNote('방장 연결이 끊겼어요. 다시 붙거나 다른 사람이 방장을 이어받을 때까지 기다리는 중…'); return; } if (n === -1) netNote('직접 연결이 안 돼서 중계 서버로 연결하는 중… 잠시만 기다려 주세요'); else if (n === -2) netNote(a ? `중계 서버 ${a}/${c}곳에 연결했어요. 방장 응답을 기다리는 중… 방장도 새로고침한 최신 버전이어야 해요` : b >= c ? '중계 서버에 하나도 연결할 수 없어요. 이 브라우저나 인터넷이 막고 있어요. 크롬에서 열어 보거나 와이파이·데이터를 바꿔 보세요.' : '중계 서버에 연결하는 중…', a === 0 && b >= c); else if (n > 1) netNote(`방장을 찾는 중… (${n}번째 시도) 방장이 게임 화면을 켜 두어야 들어갈 수 있어요`); },
    error: t => { clearTimeout(timer); closeNet(); if (t === 'quota') { netNote('오늘은 자리가 다 찼어요. 아침 9시에 다시 열려요.', true); renderRoom(); return; } netNote(t === 'peer-unavailable' ? '방을 찾지 못했어요. 코드를 확인하거나 방장이 방을 열어 두었는지 확인해 주세요.' : t === 'browser-incompatible' ? '이 브라우저는 친구 방을 지원하지 않아요. 크롬이나 사파리 최신 버전으로 열어 주세요.' : `연결하지 못했어요(${String(t).slice(0, 30)}). 인터넷 연결을 확인해 주세요.`, true); },
    close: () => { clearTimeout(timer); if (mode === 'client') leaveRoom('방장이 방을 닫았어요', true); },
    msg: (from, m) => { if (from === 'host') clientMsg(m); },
    promote(mem) { clearTimeout(timer); takeOver(this, mem); },
  });
}
function takeOver(cb, mem) { // 방장이 돌아오지 않으면 서버가 고른 손님(나)이 방장을 이어받아요
  if (!net || mode !== 'client' || typeof net.becomeHost !== 'function') { leaveRoom('방장이 방을 닫았어요', true); return; }
  const inGame = phase !== 'lobby' && phase !== 'result';
  mode = 'host'; hostOpen = true; roomKeyD = joinKey; roomKey = ''; roomAI = roomAIc.slice(); roomAIc = []; roomBan = new Set(roomBanC); roomBanP = new Set(); botsWant = roomBots | 0; roomChal = {}; myReady = false;
  roomAuth = new Set((Array.isArray(mem) ? mem : []).map(id => 'm-' + String(id).slice(0, 40)));
  roster = [{ pid: 'host', ak: acctNick(), tt: P.tt || '', name: myName(), color: myColor(), hat: P.hat, gl: P.gl, ti: P.ti, gm: store.games | 0, sp: P.sp, lv: myLv(), uid: P.uid, xp: P.xp | 0, rep: myRep(), team: P.team }];
  cb.msg = (pid, m) => hostMsg(pid, m); cb.leave = pid => onLeave(pid); cb.open = () => {}; cb.status = () => {}; cb.close = () => leaveRoom('방 연결이 끊겼어요', true);
  net.becomeHost();
  try { sessionStorage.setItem('aoxRoom', JSON.stringify({ c: roomCode, t: Date.now() })); } catch (e) {}
  if (inGame) { waitRoom = false; $('mWait').classList.add('hide'); $('mRes').classList.add('hide'); openLobby(); }
  view = 'room'; renderRoom(); boardWant(); keepAwake(true);
  netNote(inGame ? '방장이 나가서 내가 방장이 됐어요. 하던 게임은 끝나고 모두 대기실로 돌아와요.' : '방장이 나가서 내가 방장이 됐어요. 친구들이 레디하면 시작할 수 있어요.');
  const ask = () => { if (net && mode === 'host') net.all({ t: 'rehello', g: inGame ? 1 : 0 }); }; // 남은 손님에게 다시 인사(hello)를 받아 명단을 새로 만들어요
  for (const ms of [800, 2500, 6000]) setTimeout(ask, ms);
}
// ---------- 친구 방 대기실: 탈락하면 대기실에서 기다렸다가 다음 게임을 이어서 ----------
let waitRoom = false, forcing = false, forceArm = 0;
const roomOn = () => !!net && (mode === 'host' ? hostOpen : roster.length > 0);
const roomGame = () => roomOn() && phase !== 'lobby' && phase !== 'result';
function waitBtns() {
  $('toWait').classList.toggle('hide', !(roomGame() && me && !me.alive && !waitRoom));
  $('forceEnd').classList.toggle('hide', !(mode === 'host' && roomGame() && roster.length > 1));
}
function goWait() {
  if (!roomGame() || !me || me.alive) return;
  waitRoom = true; if (mode === 'client') net.send({ t: 'wait', on: 1 }); else { if (roster[0]) roster[0].wait = true; sendRoster(); }
  $('mWait').classList.remove('hide'); renderWait(); waitBtns(); beep(620, 0.1, 'triangle', 0.05);
  if (mode === 'host' && !ents.some(e => e.alive && e.remote)) quickFinish(); // 살아 있는 친구가 없으면 남은 판은 바로 끝내요
}
function watchGame() { waitRoom = false; $('mWait').classList.add('hide'); if (mode === 'client' && net) net.send({ t: 'wait', on: 0 }); else if (roster[0]) { roster[0].wait = false; sendRoster(); } waitBtns(); }
function forceEnd(now) {
  if (!(mode === 'host' && roomGame())) return;
  if (!now && Date.now() - forceArm > 3000) { forceArm = Date.now(); $('forceEnd').textContent = '한 번 더 누르면 모두 대기실로'; setTimeout(() => { if (Date.now() - forceArm >= 2900) $('forceEnd').textContent = '강제 퇴장'; }, 3000); return; }
  forceArm = 0; $('forceEnd').textContent = '강제 퇴장'; forcing = true; sayAll('방장이 게임을 끝내고 모두 대기실로 돌아가요', 2);
  finishGame(); // 지금까지의 결과로 끝내요(살아 있는 캐릭터는 생존으로)
}
function backFromWait(auto) { // 기다리던 사람은 결과 화면 없이 바로 대기실로
  const f = forcing; waitRoom = false; forcing = false; $('mWait').classList.add('hide');
  if (phase !== 'lobby') openLobby();
  if (mode === 'host' && net) { if (f) net.all({ t: 'tolobby' }); for (const p of roster) p.wait = false; sendRoster(); }
  if (mode === 'client' && net && auto && !myReady) { myReady = true; net.send({ t: 'ready', on: true }); }
  view = 'room'; renderRoom(); waitBtns();
  netNote(mode === 'host' ? '대기실로 돌아왔어요. 친구가 레디하면 바로 다음 게임을 시작할 수 있어요.' : '대기실로 돌아왔어요. 레디해 두었어요. 방장이 시작하면 바로 이어서 해요.');
}
function renderWait() {
  if (!waitRoom) return;
  const alive = ents.filter(e => e.alive).length, q = Math.max(1, round);
  const row = p => { const e = ents.find(x => x.human && x.name === p.name), st = p.wait || (e && e === me && waitRoom) ? '대기실에서 기다리는 중' : e && e.alive ? '<b class="on">게임 중</b>' : '탈락해서 구경 중';
    return `<li><span>${(SPECIES[p.sp] || SPECIES.alpaca).i} ${esc(p.name)}${p.host || p.pid === 'host' ? ' <small>방장</small>' : ''}</span><span>${st}</span></li>`; };
  $('waitBox').innerHTML = `<h2>대기실</h2><p class="cash">방 코드 ${esc(roomCode)} · 게임이 아직 진행 중이에요 (${q}/${ROUNDS}번 문제, 살아 있는 캐릭터 ${alive}마리)</p><ul>${roster.map(row).join('')}</ul>
    <p class="cash">${mode === 'host' ? '게임이 끝나면 바로 이 방 대기실로 돌아와요. 친구가 레디하면 다음 게임을 시작할 수 있어요.' : '게임이 끝나면 바로 이 방 대기실로 돌아가 레디돼요. 방장이 시작하면 이어서 해요.'}</p>
    <div class="wbtn"><button id="wWatch">게임 구경하기</button>${mode === 'host' ? '<button id="wForce" class="main">강제 퇴장 (모두 대기실로)</button>' : '<button id="wLeave">방 나가기</button>'}</div>`;
  $('wWatch').onclick = watchGame;
  if ($('wForce')) $('wForce').onclick = () => forceEnd(true);
  if ($('wLeave')) $('wLeave').onclick = () => leaveRoom('방에서 나왔어요');
}
$('toWait').onclick = goWait; $('forceEnd').onclick = () => forceEnd(false);
setInterval(() => { try { waitBtns(); if (waitRoom && roomGame()) renderWait(); } catch (e) {} }, 500);
function closeNet() { if (mode === 'client' && view === 'room') { view = 'main'; roomPick = true; } /* 못 들어간 손님은 첫 화면으로 */ if (board && mode === 'host' && roomCode) { try { board.pub(JSON.stringify({ v: 1, c: roomCode, z: 1 })); } catch (e) {} } try { sessionStorage.removeItem('aoxRoom'); } catch (e) {} keepAwake(false); if (net) net.close(); net = null; mode = 'solo'; roster = []; roomCode = ''; myReady = false; hostOpen = false; renderRoom(); setTimeout(boardWant, 800); }
function setView(v) { view = v; if (v === 'main') { gameMode = 'solo'; if (me && phase === 'lobby') me.mesh.mat.color.set(myColor()); } renderRoom(); }
function leaveRoom(msg, stay) { // stay: 방장이 닫았거나 못 들어간 손님은 방 만들기 창 첫 화면(열린 방 목록)으로
  if (mode === 'client') roomKind = 'find'; roomAuth = new Set(); roomChal = {}; joinKey = ''; roomKeyD = '';
  waitRoom = false; $('mWait').classList.add('hide'); roomAI = []; roomAIc = []; roomBan = new Set(); roomBanP = new Set(); roomBanC = []; botsWant = PLAYERS - 1;
  closeNet(); view = 'main'; roomPick = !!stay; roomTopic = 'all'; selShut(); try { $('rChatLog').innerHTML = ''; $('rSel').classList.add('hide'); } catch (e) {} gameMode = 'solo'; if (me && phase === 'lobby') me.mesh.mat.color.set(myColor()); // 방에서 나오면 캐릭터 선택 창은 닫힌 채로
  if (phase !== 'lobby') { $('mRes').classList.add('hide'); $('mCard').classList.add('hide'); $('mTgt').classList.add('hide'); openLobby(); }
  netNote(msg || ''); renderRoom(); boardWant();
}
let roomAI = [], roomAIc = [], botsWant = PLAYERS - 1, roomBan = new Set(), roomBanP = new Set(), roomBanC = []; // 방 AI(이름·종): 방장이 정해 손님에게 보내서 모두 같은 AI를 봐요
const AI_ADJ = A1.concat(['포근', '반들', '꼬질', '야무진', '날쌘', '수줍은', '해맑은', '느릿', '통통', '방긋', '깜찍', '용감한', '신난', '꿈꾸는', '배고픈', '똘똘', '까칠', '다정한', '엉뚱', '든든']); // 꾸미는 말 30개 × 15마리
function mkRoomAI() { const used = new Set(), out = []; for (let j = 0; j < PLAYERS - 1; j++) { const s = SP_KEYS[Math.random() * SP_KEYS.length | 0], free = AI_ADJ.filter(a => !used.has(a + SPECIES[s].n)), n = (free.length ? free[Math.random() * free.length | 0] : AI_ADJ[j % AI_ADJ.length] + '꼬마') + SPECIES[s].n; used.add(n); out.push({ s, n }); } return out; }
let seatList = { h: [], a: [] }, seatK = '';
function openSeat(k) { // 방 칸을 누르면: 정보보기(누구나), 강제퇴장(방장만, 나는 빼고)
  const ai = k[0] === 'a', p = (ai ? seatList.a : seatList.h)[+k.slice(1)]; if (!p) return; seatK = k;
  const mine = !ai && (p.pid === 'me' || (p.uid && p.uid === P.uid) || (mode !== 'client' && p.pid === 'host'));
  $('seatName').textContent = ai ? p.n : (mine ? myName() : p.name); $('seatInfo').classList.add('hide'); $('seatInfoB').classList.remove('hide');
  $('seatKick').classList.toggle('hide', mode === 'client' || mine); { const fb = $('seatFr'), can = !ai && !mine && !!p.uid; fb.classList.toggle('hide', !can); if (can) { fb.textContent = frIs(p) ? '친구예요' : frSentTo(p) ? '요청 보냄' : '친구 요청'; fb.disabled = frIs(p) || !!frSentTo(p); fb.onclick = () => friendReq(p); } } $('mSeat').classList.remove('hide');
}
function seatInfo() { const ai = seatK[0] === 'a', p = (ai ? seatList.a : seatList.h)[+seatK.slice(1)]; if (!p) return;
  const mine = !ai && (p.pid === 'me' || (p.uid && p.uid === P.uid) || (mode !== 'client' && p.pid === 'host')), sp = cleanSp(ai ? p.s : mine ? P.sp : p.sp);
  $('seatPic').innerHTML = SP_ICON[sp] ? `<img src="${SP_ICON[sp]}" alt="${esc(SPECIES[sp].n)}">` : SPECIES[sp].i;
  $('seatLv').textContent = ai ? 'AI' : 'Lv ' + cleanLv(mine ? myLv() : p.lv); $('seatNick').textContent = ai ? p.n : mine ? myName() : p.name; $('seatSp').textContent = '대표 캐릭터 · ' + SPECIES[sp].n;
  $('seatInfo').classList.remove('hide'); }
function seatKick() { if (mode === 'client') return; const ai = seatK[0] === 'a', i = +seatK.slice(1);
  if (ai) { const a = seatList.a[i]; const j = roomAIList().indexOf(a); if (j >= 0) roomAI.splice(j, 1); botsWant = Math.max(0, P.bots - 1); }
  else { const p = seatList.h[i]; if (!p || p.pid === 'host' || !p.pid) return; if (p.uid) roomBan.add(p.uid); roomBanP.add(p.pid); if (net) net.to(p.pid, { t: 'kicked' }); roster = roster.filter(x => x.pid !== p.pid); }
  $('mSeat').classList.add('hide'); renderRoom(); sendRoster(); }
function lobbyTip(t) { const el = $('lobbyTip'); if (!el) return; el.textContent = t; el.classList.remove('hide'); clearTimeout(lobbyTip.t); lobbyTip.t = setTimeout(() => el.classList.add('hide'), 5000); }
function roomAIList() { if (mode === 'client') return roomAIc; if (!roomAI.length) roomAI = mkRoomAI(); return roomAI; }
function renderRoom() {
  const inRoom = view === 'room', netOn = !!net && (mode === 'host' ? hostOpen : roster.length > 0);
  const win = phase === 'lobby' && (inRoom || roomPick);
  if (win && !$('lbPop').classList.contains('hide')) selShut(); // 방 창이 열리면 캐릭터 선택 팝업은 닫아요
  $('mRoom').classList.toggle('hide', !win); $('mRoom').classList.toggle('step2', inRoom); for (const id of ['lobby', 'lbPop']) $(id).classList.toggle('underRoom', inRoom && win); // 방 화면 뒤 로비 글자·버튼이 큰 캐릭터 칸으로 비치지 않게
  $('vMain').classList.toggle('hide', inRoom); $('vMake').classList.toggle('hide', roomKind !== 'make'); $('vFind').classList.toggle('hide', roomKind !== 'find'); $('mRoom').setAttribute('aria-label', roomKind === 'find' ? '방 찾기' : '방 만들기'); $('rRoom').classList.toggle('hide', !inRoom); $('vRoom').classList.toggle('hide', !inRoom);
  { const box = inRoom && win ? $('rSelSlot') : $('lbSel'); if ($('spk').parentNode !== box) box.append($('spk'), $('spDesc')); } // 방 안에서도 같은 선택 창
  if (inRoom && win) { roomTab = 'sp'; if ($('sw').parentNode !== $('rSwSlot')) $('rSwSlot').append($('sw')); renderRoomBag(); } // 방 화면: 캐릭터 선택·색 변경·가방이 오른쪽에 함께, 누르면 큰 캐릭터에 바로
  renderRoomList();
  $('roomBox').classList.toggle('hide', !netOn);
  $('botsBox').classList.toggle('hide', mode === 'client');
  [...$('gmSeg').children].forEach(b => { b.classList.toggle('on', b.dataset.g === gameMode); b.disabled = mode === 'client'; });
  $('teamBox').classList.toggle('hide', gameMode !== 'team');
  [...$('teamSeg').children].forEach(b => b.classList.toggle('on', b.dataset.t === P.team));
  const nH = Math.max(1, roster.length);
  $('bots').max = String(PLAYERS - nH); P.bots = Math.max(0, Math.min(PLAYERS - nH, botsWant | 0)); // 방장이 고른 AI 수, 사람이 늘어 자리가 없으면 AI가 빠져요
  const total = mode === 'client' ? nH + (roomBots | 0) : nH + P.bots;
  const guests = mode === 'host' ? roster.filter(p => p.pid !== 'host') : [], nReady = guests.filter(p => p.ready).length, waitReady = guests.length > 0 && nReady < guests.length;
  $('start').classList.toggle('hide', mode === 'client');
  $('start').disabled = mode === 'client' || waitReady || (mode === 'host' && !hostOpen);
  $('start').textContent = mode === 'host' && !hostOpen ? '방을 여는 중…' : waitReady ? `레디 ${nReady}/${guests.length}` : '게임 시작';
  $('readyBtn').classList.toggle('hide', !(mode === 'client' && netOn));
  $('readyBtn').textContent = myReady ? '레디 취소' : '레디'; $('readyBtn').classList.toggle('on', myReady);
  $('botsLbl').textContent = `· ${P.bots}마리 (사람까지 ${nH + P.bots}마리)`;
  $('roomTitle').textContent = (netOn ? `${roomPriv ? '🔒 ' : ''}${roomName || '방'} · 코드 ${roomCode}` : mode === 'client' ? '방에 들어가는 중…' : '내 방') + (roomTopic !== 'all' ? ` · ${topicName(roomTopic)}` : '');
  if (netOn) $('invite').value = (window.aoxDesktop || !/^https?:$/.test(location.protocol) || NET_TAG ? SITE : location.origin + location.pathname) + '?room=' + roomCode;
  const list = roster.length ? roster : [{ pid: mode === 'client' ? 'me' : 'host', name: myName(), color: myColor(), sp: P.sp, lv: myLv(), uid: P.uid, team: P.team }];
  const mineP = p => p.pid === 'me' || (p.uid && p.uid === P.uid) || (mode !== 'client' && p.pid === 'host');
  list.sort((a, b) => mineP(b) - mineP(a)); // 내 칸이 맨 앞, 들어온 사람은 내 옆부터
  const AIs = roomAIList().slice(0, Math.max(0, Math.min(PLAYERS - list.length, mode === 'client' ? roomBots | 0 : P.bots)));
  const cell = (p, ai) => { const mine = !ai && (p.pid === 'me' || (p.uid && p.uid === P.uid) || (mode !== 'client' && p.pid === 'host')); if (mine) p = Object.assign({}, p, { sp: P.sp, name: myName(), lv: myLv() }); const sp = cleanSp(p.sp), ic = SP_ICON[sp] ? `<img src="${SP_ICON[sp]}" alt="">` : (SPECIES[sp] || SPECIES.alpaca).i, me = mine;
    const st = ai ? '<span class="st rdy">레디 중</span>' : (mode === 'client' ? !!p.host : p.pid === 'host') ? '<span class="st hst">방장</span>' : p.ready ? '<span class="st rdy">레디 중</span>' : '<span class="st">고르는 중</span>';
    const fr = !ai && p.uid && p.uid !== P.uid ? (frIs(p) ? '<b class="frd">친구</b>' : frSentTo(p) ? '<b class="frs">요청 보냄</b>' : `<button class="addFr" data-u="${p.uid}" aria-label="${esc(p.name)}에게 친구 요청">+친구</button>`) : '';
    const tm = gameMode === 'team' && !ai ? (p.team === 'W' ? ' tW' : ' tB') : '';
    return `<li class="${ai ? 'ai' : 'hu'}${me ? ' me' : ''}${tm}" data-k="${p.__k}" role="button" tabindex="0"><span class="ic">${ic}</span><span class="lv">${ai ? 'AI' : 'Lv ' + cleanLv(p.lv)}</span><span class="nm">${ai ? '' : titleHtml(p.tt)}${esc(ai ? p.n : p.name)}</span>${st}${fr}</li>`; };
  const empty = Math.max(0, PLAYERS - list.length - AIs.length);
  $('roster').innerHTML = list.map((p, i) => cell(Object.assign({}, p, { __k: 'h' + i }), false)).join('') + AIs.map((a, i) => cell({ sp: a.s, n: a.n, __k: 'a' + i }, true)).join('') + '<li class="emp"><span class="ic">·</span><span class="nm">공석</span></li>'.repeat(empty);
  seatList = { h: list, a: AIs };
  const ctl = mode !== 'client' ? `<span class="aiCtl"><button id="aiMinus" aria-label="AI 한 명 빼기">−</button><input id="aiNum" type="number" inputmode="numeric" min="0" max="${PLAYERS - list.length}" value="${AIs.length}" aria-label="AI 수"><button id="aiPlus" aria-label="AI 한 명 더하기">+</button></span>` : '';
  if (!(document.activeElement && document.activeElement.id === 'aiNum')) $('rCount').innerHTML = `사람 ${list.length} · AI ${AIs.length}${ctl}${empty ? ` · 공석 ${empty}` : ''}`;
  if (ctl && $('aiMinus')) { const setB = n => { botsWant = Math.max(0, Math.min(PLAYERS - list.length, n | 0)); renderRoom(); if (mode === 'host') sendRoster(); }; $('aiMinus').onclick = () => setB(P.bots - 1); $('aiPlus').onclick = () => setB(P.bots + 1); $('aiNum').onchange = ev => setB(+ev.target.value); }
  [...$('roster').querySelectorAll('li[data-k]')].forEach(li => { li.onclick = ev => { if (ev.target.closest('.addFr')) return; openSeat(li.dataset.k); }; li.onkeydown = ev => { if (ev.key === 'Enter') openSeat(li.dataset.k); }; });
  [...$('roster').querySelectorAll('.addFr')].forEach(b => b.onclick = () => { const p = roster.find(x => x.uid === b.dataset.u); if (p) friendReq(p); });
  $('roomNote').textContent = mode === 'host' ? (netOn ? `방 코드 ${roomCode}` : '') : mode === 'client' ? '' : '혼자서 AI와 해요. 모자란 자리는 AI가 채워요.';
  renderFriends();
}
// ---------- 친구 목록 (이 기기에 저장, 같이 방에서 논 사람만) ----------
const repBadge = r => { r = r || { sp: 'alpaca', color: '#f6ead7' }; return `<i class="rep" style="background:#fff6e8">${(SPECIES[r.sp] || SPECIES.alpaca).i}</i>`; };
// ---------- 친구 요청(12-24 jeong): 누르면 요청 → 받은 쪽이 승낙·거절 → 서로 친구. 계정 서버에 저장(가입한 사람끼리)
var cleanAk = s => String(s || '').replace(/[^0-9A-Za-z가-힣_]/g, '').slice(0, 10);
function acctNick() { return ACCT_ON && ACCT_ME && ACCT_ME.nick ? cleanAk(ACCT_ME.nick) : ''; }
var FR = { friends: [], incoming: [], outgoing: [] }, frSent = {}, frAsked = new Set(), frQ = [], frSyncT = 0; // var: 위쪽에서 먼저 불려도 되게
var frIs = p => !!(store.friends[p.uid] || (p.ak && FR.friends.some(f => f.nick === p.ak)));
var frSentTo = p => !!(p.ak && (FR.outgoing.some(f => f.nick === p.ak) || Date.now() - (frSent[p.ak] || 0) < 86400000));
async function friendReq(p) {
  if (!acctNick()) { lobbyTip('가입하고 로그인하면 친구를 저장할 수 있어요.'); netNote('가입하고 로그인하면 친구를 저장할 수 있어요.', true); return; }
  if (!p || !p.ak) { lobbyTip('상대가 가입하지 않아서 친구 요청을 보낼 수 없어요.'); netNote('상대가 가입하지 않아서 친구 요청을 보낼 수 없어요.', true); return; }
  if (p.ak === acctNick()) return;
  const r = await acctCall('friends', 'POST', { nick: p.ak, act: 'add' });
  if (!r || r.error) { const t = (r && r.msg) || '친구 요청을 보내지 못했어요. 잠시 뒤 다시 해 주세요.'; lobbyTip(t); netNote(t, true); return; }
  if (r.st === 'ok') { lobbyTip(`${p.name}님과 친구가 됐어요.`); frSync(); }
  else { frSent[p.ak] = Date.now(); netNote(`${p.name}님에게 친구 요청을 보냈어요.`); if (net && !r.again) { if (mode === 'client') net.send({ t: 'frq', ak: p.ak }); else frqRelay(p.ak); } if (!r.again && PZ && PZ.frq && phase === 'lobby') PZ.frq(p.ak); } // 같은 방이면 방 연결로, 로비면 광장 연결로 바로 알려요(아니면 상대가 다음에 들어올 때 봐요)
  $('mSeat').classList.add('hide'); if (view === 'room') renderRoom(); renderFriends(); }
function frqRelay(ak) { if (mode !== 'host' || !ak) return; const t = roster.find(x => x.ak === ak); if (!t) return; if (t.pid === 'host') frSync(true); else if (net) net.to(t.pid, { t: 'frq' }); }
async function frSync(now) { // 받은 요청·친구 목록 불러오기(들어올 때, 같은 방에서 알림이 오면 바로, 그 밖에는 1분마다)
  if (!acctNick()) return; const r = await acctCall('friends', 'GET'); if (!r || r.error || !Array.isArray(r.friends)) return;
  FR = { friends: r.friends || [], incoming: r.incoming || [], outgoing: r.outgoing || [] };
  for (const f of FR.incoming) if (!frAsked.has(f.nick)) { frAsked.add(f.nick); frQ.push(f); }
  renderFriends(); try { if (view === 'room') renderRoom(); } catch (e) {} frqShow(); }
function frqShow() { // 퀴즈 판 중에는 가리지 않게 판이 끝난 뒤에 보여요
  if (!frQ.length || !$('mFrq').classList.contains('hide')) return; if (phase !== 'lobby' && phase !== 'result') { clearTimeout(frqShow.t); frqShow.t = setTimeout(frqShow, 2000); return; }
  const f = frQ.shift(); if (!FR.incoming.some(x => x.nick === f.nick)) { frqShow(); return; }
  const S = SPECIES[cleanSp(f.pet)] || SPECIES.alpaca; $('frqPic').innerHTML = SP_ICON[cleanSp(f.pet)] ? `<img src="${SP_ICON[cleanSp(f.pet)]}" alt="${esc(S.n)}">` : S.i;
  $('frqTxt').textContent = `${cleanName(f.nick)}님이 친구가 되고 싶어 해요`; $('frqLv').textContent = `Lv ${cleanLv(f.lv)} · ${S.n}`; $('mFrq').classList.remove('hide'); beep(988, 0.1, 'triangle', 0.06);
  $('frqYes').onclick = () => frAnswer(f.nick, true); $('frqNo').onclick = () => frAnswer(f.nick, false); }
async function frAnswer(nick, yes) { $('mFrq').classList.add('hide'); const r = await acctCall('friends', 'POST', { nick, act: yes ? 'accept' : 'decline' }); if (r && r.error) lobbyTip(r.msg || '처리하지 못했어요.'); else if (yes) { lobbyTip(`${cleanName(nick)}님과 친구가 됐어요.`); if (net) { if (mode === 'client') net.send({ t: 'frq', ak: nick }); else frqRelay(nick); } if (PZ && PZ.frq && phase === 'lobby') PZ.frq(nick); } await frSync(); setTimeout(frqShow, 300); } // 승낙하면 보낸 사람 화면도 바로
async function frRemove(nick) { const r = await acctCall('friends', 'POST', { nick, act: 'remove' }); if (r && r.error) lobbyTip(r.msg || '지우지 못했어요.'); await frSync(); }
setInterval(() => { if (document.visibilityState !== 'visible' || !acctNick() || (phase !== 'lobby' && phase !== 'result')) return; frSyncT++; if (!(pzOn() && phase === 'lobby') || frSyncT % 5 === 0) frSync(); }, 60000); // 광장에 붙어 있으면 알림이 바로 오니 5분마다만 물어요(무료 사용량 아끼기)
function addFriend(p) { if (!p.uid || p.uid === P.uid) return; store.friends[p.uid] = { uid: p.uid, name: p.name, lv: cleanLv(p.lv), xp: p.xp | 0, rep: p.rep || { sp: p.sp, color: p.color, hat: p.hat || 'none', gl: p.gl || 'none', ti: p.ti || 'none' }, games: p.gm | 0, last: Date.now() }; save(); }
function touchFriends() { let ch = false; for (const p of roster) { const f = p.uid && store.friends[p.uid]; if (!f) continue; Object.assign(f, { name: p.name, lv: cleanLv(p.lv), xp: p.xp | 0, rep: p.rep || f.rep, games: p.gm != null ? p.gm | 0 : f.games, last: Date.now() }); ch = true; } if (ch) save(); }
function renderFriends() {
  $('frMe').innerHTML = `<button class="fr" data-me="1">${repBadge(myRep())}<span>${cloverImg(myLv())}${esc(myName())}<small>나 · Lv ${myLv()}</small></span></button>`;
  const L = Object.values(store.friends).sort((a, b) => (socOn(b.uid) - socOn(a.uid)) || (b.last || 0) - (a.last || 0));
  $('frList').innerHTML = L.map(f => { const on = socOn(f.uid), st = SOC.st[f.uid]; return `<li><button class="fr" data-u="${f.uid}">${repBadge(f.rep)}<span><span class="frn"><i class="dot ${on ? 'on' : 'off'}" aria-label="${on ? '접속 중' : '접속 안 함'}"></i>${cloverImg(f.lv)}${esc(f.name)}</span><small>Lv ${cleanLv(f.lv)} · ${on ? (st === 'game' ? '게임 중' : '접속 중') : '접속 안 함'}</small></span></button><button class="inv" data-u="${f.uid}"${on ? '' : ' disabled'}>초대</button></li>`; }).join('');
  if (FR.incoming.length || FR.friends.length) { // 계정 친구: 받은 요청을 맨 위에, 그다음 서로 친구
    const sp = f => { const k = cleanSp(f.pet); return SP_ICON[k] ? `<img class="frPet" src="${SP_ICON[k]}" alt="">` : (SPECIES[k] || SPECIES.alpaca).i; };
    const top = FR.incoming.map(f => `<li class="frReq"><span class="frx">${sp(f)}<span><b>${esc(cleanName(f.nick))}</b><small>친구 요청 · Lv ${cleanLv(f.lv)}</small></span></span><button class="main frY" data-n="${esc(f.nick)}">승낙</button><button class="frN" data-n="${esc(f.nick)}">거절</button></li>`).join('')
      + FR.friends.filter(f => !Object.values(store.friends).some(x => x.name === f.nick)).map(f => `<li class="frAcct"><span class="frx">${sp(f)}<span>${cloverImg(cleanLv(f.lv))}${esc(cleanName(f.nick))}<small>Lv ${cleanLv(f.lv)}</small></span></span><button class="frDel" data-n="${esc(f.nick)}" aria-label="${esc(f.nick)} 친구 삭제">삭제</button></li>`).join('');
    $('frList').insertAdjacentHTML('afterbegin', top);
    [...$('frList').querySelectorAll('.frY')].forEach(b => b.onclick = () => frAnswer(b.dataset.n, true));
    [...$('frList').querySelectorAll('.frN')].forEach(b => b.onclick = () => frAnswer(b.dataset.n, false));
    [...$('frList').querySelectorAll('.frDel')].forEach(b => b.onclick = () => { if (b.dataset.arm) { frRemove(b.dataset.n); return; } b.dataset.arm = '1'; b.textContent = '한 번 더'; setTimeout(() => { if (b.isConnected) { delete b.dataset.arm; b.textContent = '삭제'; } }, 3000); });
  }
  $('frNote').textContent = Date.now() - SOC.noteT < 12000 ? SOC.note : !L.length && !FR.friends.length && !FR.incoming.length ? "방에서 '+친구'로 요청을 보내고 상대가 승낙하면 여기에 나와요." : !L.length ? '' : SOC.blocked ? '친구 접속 표시와 바로 초대는 게임 웹사이트에서 돼요.' : !SOC.ok ? '친구 접속 상태를 확인하는 중…' : '초록불 친구는 접속 중이에요. 초대를 누르면 바로 초대가 가요.';
  $('frMe').querySelector('button').onclick = () => openFriend(null);
  [...$('frList').querySelectorAll('.fr')].forEach(b => b.onclick = () => openFriend(b.dataset.u));
  [...$('frList').querySelectorAll('.inv')].forEach(b => b.onclick = () => inviteFriend(store.friends[b.dataset.u]));
}
function inviteFriend(f) { // 코드 없이 바로 초대: 방이 없으면 방을 열고 보내요
  if (!f) return;
  if (!socOn(f.uid)) { socNote(`${f.name}님은 지금 접속해 있지 않아요.`); return; }
  if (phase !== 'lobby') { socNote('게임이 끝난 뒤 초대할 수 있어요.'); return; }
  const inNet = !!net && (mode === 'host' ? hostOpen : roster.length > 0);
  if (inNet) { socSendInv(f); return; }
  if (net && mode === 'host') { if (!SOC.wait.includes(f.uid)) SOC.wait.push(f.uid); socNote(`방이 열리면 바로 ${f.name}님에게 초대를 보내요.`); return; }
  if (net) { socNote('방에 들어가는 중이에요. 잠시 뒤 다시 눌러 주세요.'); return; }
  SOC.wait = [f.uid]; view = 'room'; gameMode = 'solo'; myReady = false; makeRoom(); renderRoom();
  if (net) socNote(`방을 열고 ${f.name}님에게 초대를 보내는 중…`); else SOC.wait = [];
}
const accName = r => { r = r || {}; const a = [HATS, GLASSES, TIES].map((L, i) => L.find(x => x.id === [r.hat, r.gl, r.ti][i])).filter(x => x && x.id !== 'none').map(x => x.name); return a.length ? ' · ' + a.join(' · ') : ''; };
function openFriend(uid) {
  const isMe = !uid, f = isMe ? { name: myName(), lv: myLv(), xp: P.xp | 0, rep: myRep(), games: store.games | 0 } : store.friends[uid]; if (!f) return;
  const r = f.rep || { sp: 'alpaca', color: '#f6ead7', hat: 'none' }, S = SPECIES[r.sp] || SPECIES.alpaca, L = cleanLv(f.lv || lvOf(f.xp || 0)), on = !isMe && socOn(uid);
  $('frCard').innerHTML = `<div class="frBig" style="background:#fff6e8">${S.i}</div><h2>${isMe ? '' : `<i class="dot ${on ? 'on' : 'off'}"></i>`}${esc(f.name)}${isMe ? ' (나)' : ''}</h2>${isMe ? '' : `<p class="cash">${on ? (SOC.st[uid] === 'game' ? '지금 게임 중이에요' : '지금 접속 중이에요') : '지금은 접속해 있지 않아요'}</p>`}
    <table class="frInfo"><tbody><tr><td>레벨</td><td>${cloverImg(L)} ${esc(lvName(L))} · Lv ${L}</td></tr><tr><td>대표 캐릭터</td><td>${S.i} ${S.n}${accName(r)}</td></tr><tr><td>판수</td><td>${f.games != null ? (f.games | 0).toLocaleString() + '판' : '아직 몰라요'}</td></tr><tr><td>누적 경험치</td><td>${(f.xp || 0).toLocaleString()}</td></tr></tbody></table>` +
    (isMe ? `<button id="frSetRep" class="main">지금 고른 캐릭터를 대표로 정하기</button><p class="cash">대표 캐릭터는 친구 목록에서 친구에게 보여요.</p>` : `${f.last ? `<p class="cash">마지막으로 같이 논 날 ${new Date(f.last).toLocaleDateString('ko-KR')}</p>` : ''}<button id="frInv" class="main"${on ? '' : ' disabled'}>${on ? '초대하기' : '접속하면 초대할 수 있어요'}</button><button id="frDel">친구 삭제</button>`) + `<button id="frClose">닫기</button>`;
  $('mFriend').classList.remove('hide');
  const close = () => $('mFriend').classList.add('hide'); $('frClose').onclick = close;
  if (isMe) $('frSetRep').onclick = () => { setRep(); openFriend(null); };
  else { $('frInv').onclick = () => { close(); inviteFriend(f); }; $('frDel').onclick = () => { delete store.friends[uid]; save(); socUnfollow(uid); close(); renderRoom(); }; }
}
// ---------- 친구 접속 표시·바로 초대 (산백 Supabase 실시간: 방송과 접속 표시만 써요, 표는 안 써요) ----------
// 내 채널 aox1-u-<내 번호>: 접속하면 '여기 있어요'를 알리고(presence), 초대를 받아요. 친구 채널에는 들어가서 접속 여부만 봐요.
const SOC = { ws: null, ok: false, on: {}, st: {}, chans: {}, wait: [], note: '', noteT: 0, ref: 0, tries: 0, last: 0, blocked: false, lastMeta: '' };
const socCfg = () => { try { const o = JSON.parse(localStorage.getItem('aoxSocTest') || 'null'); if (o && typeof o.sb === 'string') return o; } catch (e) {} return { sb: SB_URL, k: SB_KEY }; };
const socTopic = uid => 'aox1-u-' + uid;
function socOn(uid) { return SOC.ok && !!SOC.on[uid]; }
function socNote(t) { SOC.note = t; SOC.noteT = Date.now(); const n = $('frNote'); if (n) n.textContent = t; }
function socSend(o) { try { if (SOC.ws && SOC.ws.readyState === 1) SOC.ws.send(JSON.stringify(o)); } catch (e) {} }
function socJoin(uid) {
  const n = socTopic(uid), c = SOC.chans[n] || (SOC.chans[n] = { uid, q: [], refs: new Set() });
  c.jr = String(++SOC.ref); c.joined = false; c.refs = new Set();
  const k = socCfg().k, p = { config: { broadcast: { ack: false, self: false }, presence: { key: uid === P.uid ? P.uid : '', enabled: true }, postgres_changes: [], private: false } }; if (/^eyJ/.test(k)) p.access_token = k;
  socSend({ topic: 'realtime:' + n, event: 'phx_join', payload: p, ref: c.jr, join_ref: c.jr });
}
const socMeta = () => ({ n: myName(), lv: myLv(), g: store.games | 0, x: P.xp | 0, rp: myRep(), s: phase === 'lobby' || phase === 'result' || phase === 'loading' ? 'lobby' : 'game' });
function socTrack() {
  const n = socTopic(P.uid), c = SOC.chans[n]; if (!SOC.ok || !c || !c.joined) return;
  const m = socMeta(), j = JSON.stringify(m); if (j === SOC.lastMeta) return; SOC.lastMeta = j;
  socSend({ topic: 'realtime:' + n, event: 'presence', payload: { type: 'presence', event: 'track', payload: m }, ref: String(++SOC.ref), join_ref: c.jr });
}
function socPub(uid, obj) {
  if (!SOC.ok) return false; const n = socTopic(uid); if (!SOC.chans[n]) socJoin(uid);
  const c = SOC.chans[n], o = { topic: 'realtime:' + n, event: 'broadcast', payload: { type: 'broadcast', event: 'm', payload: { s: JSON.stringify(obj) } }, ref: String(++SOC.ref), join_ref: c.jr };
  if (c.joined) socSend(o); else if (c.q.length < 10) c.q.push(o); return true;
}
const socMine = () => ({ f: P.uid, n: myName(), lv: myLv(), x: P.xp | 0, rp: myRep(), gm: store.games | 0 });
function socSendInv(f) { if (socPub(f.uid, Object.assign({ t: 'inv', to: f.uid, c: roomCode }, socMine()))) socNote(`${f.name}님에게 초대를 보냈어요. 수락하면 이 방으로 들어와요.`); else socNote('친구 연결이 끊겨 있어요. 잠시 뒤 다시 눌러 주세요.'); }
function socFlush() { const w = SOC.wait.splice(0); for (const u of w) if (store.friends[u]) socSendInv(store.friends[u]); }
function socAdded(uid) { socFollow(uid); socPub(uid, Object.assign({ t: 'fr', to: uid }, socMine())); } // 친구 추가하면 상대 목록에도 나를 넣어요
function socFollow(uid) { if (SOC.ok && uid && !SOC.chans[socTopic(uid)]) socJoin(uid); }
function socUnfollow(uid) { const n = socTopic(uid), c = SOC.chans[n]; if (!c) return; socSend({ topic: 'realtime:' + n, event: 'phx_leave', payload: {}, ref: String(++SOC.ref), join_ref: c.jr }); delete SOC.chans[n]; delete SOC.on[uid]; }
let socSaveT = 0;
function socPres(c, joins, leaves) { // 친구 채널: 주인(친구 번호)이 접속해 있는지
  if (c.uid === P.uid) return; const was = !!SOC.on[c.uid];
  const J = joins && joins[c.uid], Lv = leaves && leaves[c.uid];
  if (J && Array.isArray(J.metas)) for (const m of J.metas) { c.refs.add(m.phx_ref || 'x'); const f = store.friends[c.uid];
    if (f && m) { if (m.n) f.name = cleanName(m.n); if (m.lv) f.lv = cleanLv(m.lv); if (m.x != null) f.xp = Math.max(0, +m.x || 0) | 0; if (m.g != null) f.games = Math.max(0, m.g | 0); if (m.rp) f.rep = cleanRep(m.rp) || f.rep; SOC.st[c.uid] = m.s === 'game' ? 'game' : 'lobby'; clearTimeout(socSaveT); socSaveT = setTimeout(save, 3000); } }
  if (Lv && Array.isArray(Lv.metas)) for (const m of Lv.metas) c.refs.delete(m.phx_ref || 'x');
  SOC.on[c.uid] = c.refs.size > 0; if (was !== SOC.on[c.uid] || J) renderFriends();
}
function socMsg(m) {
  if (!m || typeof m !== 'object' || m.to !== P.uid) return; const uid = cleanUid(m.f); if (!uid || uid === P.uid) return;
  const who = { uid, name: cleanName(m.n), lv: cleanLv(m.lv), xp: Math.max(0, +m.x || 0) | 0, rep: cleanRep(m.rp), gm: Math.max(0, m.gm | 0) };
  if (m.t === 'inv') showInvite(Object.assign(who, { code: String(m.c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6) }));
  else if (m.t === 'dec') socNote(`${(store.friends[uid] || who).name}님이 초대를 거절했어요.`);
  else if (m.t === 'fr' && !store.friends[uid]) { addFriend(who); socFollow(uid); socNote(`${who.name}님이 나를 친구로 추가해서 내 친구 목록에도 넣었어요.`); renderFriends(); }
}
function showInvite(v) { // 초대 받기: 수락하면 그 사람 방으로 바로 들어가요
  if (!v.code) return; clearTimeout(showInvite.t);
  const S = SPECIES[(v.rep && v.rep.sp) || 'alpaca'] || SPECIES.alpaca, busy = phase !== 'lobby' && phase !== 'result';
  $('invP').innerHTML = `<div class="frBig" style="background:${cleanColor(v.rep && v.rep.color)}">${S.i}</div><h2>${esc(v.name)}님이 방에 초대했어요</h2><p class="big">${cloverImg(v.lv)} Lv ${v.lv}</p>${busy ? '<p class="cash">지금은 게임 중이에요. 게임이 끝난 뒤 수락할 수 있어요.</p>' : ''}<button id="invYes" class="main"${busy ? ' disabled' : ''}>수락</button><button id="invNo">거절</button>`;
  $('mInv').classList.remove('hide'); beep(988, 0.12, 'triangle', 0.08); setTimeout(() => beep(1319, 0.14, 'triangle', 0.08), 130);
  const close = () => { clearTimeout(showInvite.t); $('mInv').classList.add('hide'); };
  showInvite.t = setTimeout(close, 60000);
  if (busy) { showInvite.v = v; const iv = setInterval(() => { if ($('mInv').classList.contains('hide') || showInvite.v !== v) { clearInterval(iv); return; } if (phase === 'lobby' || phase === 'result') { clearInterval(iv); showInvite(v); } }, 1000); }
  $('invNo').onclick = () => { close(); socPub(v.uid, Object.assign({ t: 'dec', to: v.uid }, socMine())); };
  $('invYes').onclick = () => {
    close(); if (phase === 'result') { $('mRes').classList.add('hide'); openLobby(); } if (phase !== 'lobby') return;
    if (!store.friends[v.uid]) { addFriend(v); socFollow(v.uid); }
    if (net) closeNet(); view = 'room'; gameMode = 'solo'; myReady = false; joinRoom(v.code); renderRoom();
  };
}
function socStart() {
  if (SOC.ws) return; if (inClaude || typeof WebSocket === 'undefined') { SOC.blocked = true; renderFriends(); return; }
  const cfg = socCfg(); let ws;
  try { ws = new WebSocket(cfg.sb.replace(/^http/, 'ws').replace(/\/+$/, '') + '/realtime/v1/websocket?apikey=' + encodeURIComponent(cfg.k) + '&vsn=1.0.0'); } catch (e) { socRetry(); return; }
  SOC.ws = ws; SOC.last = Date.now();
  ws.onopen = () => {
    SOC.ok = true; SOC.tries = 0; SOC.chans = {}; SOC.on = {}; SOC.lastMeta = ''; socJoin(P.uid);
    Object.values(store.friends).sort((a, b) => (b.last || 0) - (a.last || 0)).slice(0, 80).forEach(f => socJoin(f.uid));
    clearInterval(SOC.hb); SOC.hb = setInterval(() => { if (Date.now() - SOC.last > 70000) { try { ws.close(); } catch (e) {} } else socSend({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: String(++SOC.ref) }); }, 25000);
    renderFriends();
  };
  ws.onmessage = ev => {
    SOC.last = Date.now(); let m; try { m = JSON.parse(ev.data); } catch (e) { return; } if (!m || typeof m.topic !== 'string') return;
    const n = m.topic.replace(/^realtime:/, ''), c = SOC.chans[n]; if (!c) return;
    if (m.event === 'phx_reply' && m.ref === c.jr) { if (m.payload && m.payload.status === 'ok') { c.joined = true; for (const x of c.q) { x.join_ref = c.jr; socSend(x); } c.q = []; if (c.uid === P.uid) { SOC.lastMeta = ''; socTrack(); } } else setTimeout(() => { if (SOC.ok && SOC.chans[n] === c) socJoin(c.uid); }, 5000); return; }
    if (m.event === 'phx_error' || m.event === 'phx_close') { setTimeout(() => { if (SOC.ok && SOC.chans[n] === c) socJoin(c.uid); }, 2000); return; }
    if (m.event === 'presence_state') socPres(c, m.payload, null);
    else if (m.event === 'presence_diff' && m.payload) socPres(c, m.payload.joins, m.payload.leaves);
    else if (m.event === 'broadcast' && c.uid === P.uid && m.payload) { const p = m.payload.payload; if (p && typeof p.s === 'string' && p.s.length < 4000) { let o; try { o = JSON.parse(p.s); } catch (e) { return; } socMsg(o); } }
  };
  ws.onclose = ws.onerror = () => { if (SOC.ws !== ws) return; SOC.ws = null; SOC.ok = false; SOC.on = {}; clearInterval(SOC.hb); try { ws.close(); } catch (e) {} renderFriends(); socRetry(); };
}
function socRetry() { clearTimeout(SOC.rt); SOC.rt = setTimeout(socStart, Math.min(30000, 2000 * 2 ** Math.min(SOC.tries++, 4))); }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && !SOC.ws && !SOC.blocked) { clearTimeout(SOC.rt); socStart(); } });
setInterval(socTrack, 4000); // 이름·레벨·게임 중 여부가 바뀌면 친구에게 알려요
setTimeout(socStart, 1200);
// ---------- 상점 (모자·선글라스·나비넥타이) ----------
const SHOP = { hat: { list: HATS, key: 'hat', n: '모자' }, gl: { list: GLASSES, key: 'gl', n: '안경' }, ti: { list: TIES, key: 'ti', n: '나비넥타이' } };
let shopNoteT = 0; new MutationObserver(() => { clearTimeout(shopNoteT); if ($('shopNote').textContent) shopNoteT = setTimeout(() => { $('shopNote').textContent = ''; }, 3000); }).observe(document.getElementById('shopNote'), { childList: true, characterData: true, subtree: true });
let shopKind = 'sp';
function renderShop() { // 클로버 상점: 왼쪽 고른 캐릭터·보유 캐릭터, 오른쪽 애니멀·모자·안경·넥타이·기타
  ownTiles('shopOwn'); renderBig();
  $('coinTxt').textContent = `🪙 ${(P.coins | 0).toLocaleString()}`;
  [...$('shopSeg').children].forEach(b => { b.classList.toggle('on', b.dataset.c === shopKind); b.onclick = () => { shopKind = b.dataset.c; shopPrevClear(); renderShop(); }; });
  const price = (own, p) => own ? '' : BETA_FREE ? (p ? `<s>🪙 ${p}</s> 베타 무료` : '베타 무료') : p ? `🪙 ${p}` : '준비 중';
  const card = (key, icon, name, own, on, pr) => `<div class="shItem${on ? ' on' : ''}${own ? '' : ' lk'}"><button class="pv" data-v="${key}" aria-label="${name} 미리 보기"><span class="ic">${icon}</span><b>${name}</b></button><div class="shRow">${on ? '<span class="wearing">착용 중</span>' : own ? `<button class="wear" data-w="${key}">착용하기</button>` : `<span class="pr">🪙 ${pr}</span><button class="buy" data-b="${key}">구매하기</button>`}</div></div>`;
  if (shopKind === 'sp') { // 애니멀: 그림을 누르면 크게보기로 보고, 구매하기로 사요
    const lock = !!(ACHV && ACHV.lock), unl = new Set(ACHV && ACHV.unlocked || []); // 업적으로 여는 캐릭터: 베타 동안은 잠금이 꺼져 있어 조건만 보여 줘요
    $('shopL').innerHTML = SP_KEYS.map(k => { let h = card(k, `<span class="spI">${SP_ICON[k] ? `<img src="${SP_ICON[k]}" alt="">` : SPECIES[k].i}</span>`, SPECIES[k].n, ownSp(k), P.sp === k && !peekSp, SP_PRICE[k] || 1000).replace('>착용 중<', '>선택 중<').replace('>착용하기<', '>고르기<');
      const nd = PET_ACH[k]; if (!ownSp(k) && nd) { const open = unl.has(k); h = h.replace('</b></button>', `</b><small class="achNeed${open ? ' ok' : ''}">🏅 ${open ? '업적 달성' : achText(nd)}</small></button>`); if (lock && !open) h = h.replace(/<button class="buy"[^>]*>구매하기<\/button>/, '<span class="lockB">🔒 업적을 깨면 열려요</span>'); }
      return h; }).join('');
  } else if (shopKind === 'etc') { $('shopL').innerHTML = ''; }
  else {
    const S = SHOP[shopKind];
    $('shopL').innerHTML = S.list.map(it => it.id === 'none' ? card('none', itemIc('none'), it.name, true, P[S.key] === 'none' && !(shopPrev && shopPrev.key === S.key && shopPrev.id !== 'none'), 0).replace('>착용하기<', '>벗기<') : card(it.id, itemIc(it.id), it.name, P.owned.includes(it.id), P[S.key] === it.id, it.price)).join('');
  }
  $('shopL').querySelectorAll('.shItem').forEach(c => { const pv = c.querySelector('.pv'); if (pv && shopPrev && shopPrev.id === pv.dataset.v) c.classList.add('pvOn'); });
  $('shopL').querySelectorAll('.pv').forEach(b => b.onclick = () => shopPreview(b.dataset.v));
  $('shopL').querySelectorAll('.wear').forEach(b => b.onclick = () => shopWear(b.dataset.w));
  $('shopL').querySelectorAll('.buy').forEach(b => b.onclick = () => buyAsk(b.dataset.b));
  $('shopNote').textContent = shopKind === 'etc' ? '아직 물건이 없어요.' : ''; // 안내 글은 없음(살 수 없을 때만 잠깐)
}
let shopPrev = null, buyBusy = false, buyWhat = null; // 미리 보기(저장·전송 안 함), 구매 창
function applyLook() { if (me && phase === 'lobby') setHat(me, shopPrev && shopPrev.key === 'hat' ? shopPrev.id : P.hat); }
function shopPreview(id) { // 그림을 누르면 사지 않고 왼쪽 캐릭터에 씌워 봐요
  if (shopKind === 'sp') { pickSp(id); return; }
  const S = SHOP[shopKind]; if (!S) return; shopPrev = shopPrev && shopPrev.key === S.key && shopPrev.id === id ? null : { key: S.key, id }; applyLook(); renderShop();
}
function shopPrevClear() { if (shopPrev) { shopPrev = null; applyLook(); } }
function shopWear(id) { // 가진 것을 쓰기(애니멀은 고르기)
  if (shopKind === 'sp') { pickSp(id); return; }
  const S = SHOP[shopKind]; if (!S || (id !== 'none' && !P.owned.includes(id))) return; shopPrev = null;
  P[S.key] = id; if (P.rep) Object.assign(P.rep, { hat: P.hat, gl: P.gl, ti: P.ti }); save(); applyLook(); roomProfile(); renderShop(); renderFriends();
}
function buyInfo(id) { if (shopKind === 'sp') { const k = cleanSp(id); return { sp: true, id: k, name: SPECIES[k].n, price: SP_PRICE[k] || 1000, icon: `<span class="spI">${SP_ICON[k] ? `<img src="${SP_ICON[k]}" alt="">` : SPECIES[k].i}</span>` }; }
  const S = SHOP[shopKind], it = S && S.list.find(x => x.id === id); return it && it.id !== 'none' ? { id: it.id, name: it.name, price: it.price, icon: itemIc(it.id) } : null; }
function buyAsk(id) { if (shopKind === 'sp' && ACHV && ACHV.lock && PET_ACH[id] && !(ACHV.unlocked || []).includes(id)) { netNote(`업적(${achText(PET_ACH[id])})을 깨면 살 수 있어요.`, true); return; } // 정식판: 업적으로 열기 // 정말 구매하시겠습니까?
  const B = buyInfo(id); if (!B || (B.sp ? ownSp(B.id) : P.owned.includes(B.id))) return; buyWhat = B; buyBusy = false;
  const short = !BETA_FREE && (P.coins | 0) < B.price; // 베타 동안은 펫·모자·안경·넥타이 모두 무료(구매하기를 눌러야 열려요)
  $('buyIc').innerHTML = B.icon; $('buyName').textContent = B.name; $('buyPrice').innerHTML = BETA_FREE ? `<s>🪙 ${B.price}</s> 베타 무료` : `🪙 ${B.price}`;
  $('buyQ').textContent = short ? `코인이 부족해요. ${B.price - (P.coins | 0)}개가 더 있어야 해요.` : '정말 구매하시겠습니까?';
  $('buyOk').disabled = short; $('buyOk').classList.toggle('hide', short); $('mBuy').classList.remove('hide');
}
function buyDo() {
  const B = buyWhat; if (!B || buyBusy) return; buyBusy = true; // 두 번 눌러도 한 번만
  if (B.sp ? ownSp(B.id) : P.owned.includes(B.id)) { $('mBuy').classList.add('hide'); return; }
  if (ACCT_ON) { $('buyOk').disabled = true; acctBuy(B).then(r => { // 로그인했으면 서버가 코인 확인·차감·잠금 해제
    if (r.error && r.status !== 409) { buyBusy = false; $('buyQ').textContent = r.status === 402 ? '코인이 부족해요.' : (r.msg || '사지 못했어요. 다시 눌러 주세요.'); $('buyOk').disabled = r.status === 402; return; }
    beep(880, 0.1, 'triangle'); $('mBuy').classList.add('hide'); buyWhat = null; renderShop(); $('shopNote').textContent = `${B.name}을(를) 샀어요. 가방에 넣었어요.`; }); return; }
  if (!BETA_FREE) { if ((P.coins | 0) < B.price) { $('buyQ').textContent = '코인이 부족해요.'; $('buyOk').disabled = true; return; } P.coins = (P.coins | 0) - B.price; }
  if (B.sp) P.ownSp.push(B.id); else P.owned.push(B.id); save(); beep(880, 0.1, 'triangle'); // 사면 가방으로(바로 쓰지는 않아요)
  $('mBuy').classList.add('hide'); buyWhat = null; renderShop(); $('shopNote').textContent = `${B.name}을(를) 샀어요. 가방에 넣었어요.`;
}
$('buyOk').onclick = buyDo; $('buyNo').onclick = () => { $('mBuy').classList.add('hide'); buyWhat = null; };
$('viewBtn').onclick = () => { lobView = lobView === 'all' ? 'near' : 'all'; store.lobView = lobView; save(); lobViewT = 0.7; $('viewBtn').setAttribute('aria-pressed', lobView === 'all' ? 'true' : 'false'); $('viewBtn').classList.toggle('on', lobView === 'all'); }; // 로비 시점: 가까이(내 캐릭터 가운데) ↔ 광장 전체(카메라 고정)
$('viewBtn').classList.toggle('on', lobView === 'all');
$('shopBtn').onclick = () => { lobbyAng = 0; $('mSet').classList.add('hide'); $('mBag').classList.add('hide'); renderShop(); $('mShop').classList.remove('hide'); };
$('shopClose').onclick = () => { $('mShop').classList.add('hide'); $('mBuy').classList.add('hide'); shopPrevClear(); };
// ---------- 환경설정 (사운드, 화면, 조작키, 이모지 단축키) ----------
const isFull = () => window.aoxDesktop ? !!window.__aoxFull : !!(document.fullscreenElement || document.webkitFullscreenElement);
function setScreen(full) { if (window.aoxDesktop) window.aoxDesktop.setFullscreen(full); else if (isFull() !== full) goFull(); }
let emoPick = 0;
let keyCap = null;
function renderSettings() {
  const s = emoSlots(), full = isFull();
  if ($('setMore').parentNode !== $('lbHold')) $('lbHold').append($('setMore')); // 이름·레벨·랭킹·규칙·버전은 환경설정 안에
  $('setP').innerHTML = `<h2>환경설정</h2>
    <h3>사운드</h3><div class="seg" id="sndSeg"><button data-v="1" class="${P.mute ? '' : 'on'}">켜기</button><button data-v="0" class="${P.mute ? 'on' : ''}">끄기</button></div>
    <h3>화면</h3><div class="seg" id="scrSeg"><button data-v="win" class="${full ? '' : 'on'}">창 모드</button><button data-v="full" class="${full ? 'on' : ''}">전체화면</button></div>${window.aoxDesktop ? '<p class="cash">F11이나 Alt+Enter로도 바꿔요.</p>' : ''}
    ${touch ? '' : '<h3>조작키</h3>'}<table class="frInfo keysT${touch ? ' hide' : ''}"><tbody><tr><td>이동</td><td><kbd>←</kbd><kbd>↑</kbd><kbd>↓</kbd><kbd>→</kbd></td></tr><tr><td>방향만 바꾸기</td><td><kbd>Shift</kbd>+방향키</td></tr>${[['jump', '점프'], ['skillA', '첫째 스킬 (' + (SPECIES[P.sp] || SPECIES.alpaca).A + ')'], ['skillB', '둘째 스킬 (' + (SPECIES[P.sp] || SPECIES.alpaca).B + ')'], ['turn', '뒤로 돌기']].map(([a, n]) => `<tr><td>${n}</td><td><button class="keyB" data-a="${a}" aria-label="${n} 키 바꾸기">${keyName(KEYS[a])}</button></td></tr>`).join('')}<tr><td>이모지</td><td><kbd>1</kbd>~<kbd>6</kbd></td></tr></tbody></table>${touch ? '' : '<p class="cash" id="keyNote">키를 누른 다음 바꿀 키를 누르세요. 다른 동작이 쓰던 키면 서로 바뀌어요.</p><button id="keyReset">처음 값으로</button>'}
    <h3>이모지 단축키</h3><p class="cash">숫자 칸을 고른 다음 아래에서 이모지를 누르세요.</p><div class="emoSlots">${s.map((k, i) => `<button data-i="${i}" class="${i === emoPick ? 'on' : ''}" aria-label="${i + 1}번 ${EMOS[k].n}">${EMOS[k].e}<small>${i + 1}</small></button>`).join('')}</div>
    <div class="emoAll">${EMOS.map((x, k) => x ? `<button data-k="${k}" class="${s[emoPick] === k ? 'on' : ''}" title="${x.n}" aria-label="${x.n}">${x.e}</button>` : '').join('')}</div>
    ${ACCT_ON && ACCT_ME ? `<h3>계정</h3><p class="cash">${esc(ACCT_ME.email || '')}(으)로 로그인했어요. 기록은 서버에 저장돼요.</p><button id="acctOut">로그아웃</button> <button id="acctDel">탈퇴</button><div id="acctDelF" class="hide"><p class="cash">탈퇴하면 계정과 레벨, 코인, 가진 것, 친구가 모두 바로 지워지고 되돌릴 수 없어요.</p><input id="acctDelPw" type="password" autocomplete="current-password" placeholder="비밀번호" maxlength="128"> <button id="acctDelGo">탈퇴하기</button><p id="acctDelE" class="cash"></p></div><p class="cash"><a href="${PRIV_URL()}" target="_blank" rel="noopener">개인정보 처리방침</a></p>` : ACCT_BASE ? '<h3>계정</h3><p class="cash">지금은 이 기기에만 저장돼요.</p><button id="acctIn">가입·로그인</button>' : ''}
    <div id="setSlot"></div>
    ${window.aoxDesktop ? '<button id="setQuit">게임 종료</button>' : ''}<button id="setClose" class="main">닫기</button>`;
  $('setSlot').append($('setMore')); $('nm').value = P.name; renderLevel(); renderRank();
  if ($('acctOut')) $('acctOut').onclick = acctLogout;
  if ($('acctDel')) { $('acctDel').onclick = () => { $('acctDelF').classList.toggle('hide'); $('acctDelPw').value = ''; $('acctDelE').textContent = ''; }; $('acctDelGo').onclick = acctDelete; } if ($('acctIn')) $('acctIn').onclick = () => { $('mSet').classList.add('hide'); acctStart(true).then(on => { if (on) { newPreview(); openLobby(); } }); };
  [...$('sndSeg').children].forEach(b => b.onclick = () => { P.mute = b.dataset.v === '0'; save(); if (!P.mute) beep(660, 0.1); renderSettings(); });
  [...$('scrSeg').children].forEach(b => b.onclick = () => { setScreen(b.dataset.v === 'full'); setTimeout(renderSettings, 400); });
  [...$('setP').querySelectorAll('.emoSlots button')].forEach(b => b.onclick = () => { emoPick = +b.dataset.i; renderSettings(); });
  [...$('setP').querySelectorAll('.keyB')].forEach(b => b.onclick = () => { // 단축키 바꾸기: 누른 다음 새 키
    if (keyCap) keyCap(); b.textContent = '키를 누르세요…'; b.classList.add('on');
    const f = ev => { ev.preventDefault(); ev.stopPropagation(); const code = ev.key === ' ' ? 'Space' : ev.code; if (code === 'Escape') { keyCap(); renderSettings(); return; }
      if (!/^(Key[A-Z]|Space)$/.test(code)) { const n = $('keyNote'); if (n) n.textContent = '글자 키(A~Z)나 스페이스만 쓸 수 있어요.'; return; }
      keyCap(); keySet(b.dataset.a, code); renderSettings(); };
    addEventListener('keydown', f, true); keyCap = () => { removeEventListener('keydown', f, true); keyCap = null; }; });
  if ($('keyReset')) $('keyReset').onclick = () => { if (keyCap) keyCap(); keyReset(); renderSettings(); };
  [...$('setP').querySelectorAll('.emoAll button')].forEach(b => b.onclick = () => { emoSet(emoPick, +b.dataset.k); emoPick = (emoPick + 1) % 6; renderSettings(); });
  $('setClose').onclick = () => { if (keyCap) keyCap(); $('mSet').classList.add('hide'); };
  if ($('setQuit')) $('setQuit').onclick = () => window.aoxDesktop.quit();
}
function openSettings() { $('mShop').classList.add('hide'); renderSettings(); $('mSet').classList.remove('hide'); }
$('setBtn').onclick = openSettings;
window.aoxUi = { openSettings, openShop: () => $('shopBtn').onclick(), renderSettings };
document.addEventListener('fullscreenchange', () => { if (!$('mSet').classList.contains('hide')) renderSettings(); });
window.addEventListener('aoxscreen', () => { if (!$('mSet').classList.contains('hide')) renderSettings(); });
function setRep() { P.rep = { sp: cleanSp(P.sp), color: '#ffffff', hat: P.hat, gl: P.gl, ti: P.ti }; save(); renderLobby(); roomProfile(); }
function placeFriends() {} // 새 로비: 친구 목록은 늘 오른쪽 칸에 있어요
addEventListener('resize', () => { try { placeFriends(); } catch (e) {} });
let roomBots = 0;
$('readyBtn').onclick = () => { if (mode !== 'client' || !net) return; myReady = !myReady; net.send({ t: 'ready', on: myReady }); beep(myReady ? 720 : 420, 0.1, 'triangle', 0.05); renderRoom(); };
function clientMsg(m) {
  if (!m || typeof m !== 'object') return;
  if (m.t === 'roster') { if (typeof m.bv === 'string' && m.bv !== BUILD && !clientMsg.vw) { clientMsg.vw = 1; netNote('방장과 게임 버전이 달라요. 둘 다 새로고침하면 같은 버전이 돼요.', true); lobbyTip('방장과 게임 버전이 달라요. 새로고침해 주세요.'); } roomBanC = Array.isArray(m.bn) ? m.bn.slice(0, 200).map(cleanUid).filter(Boolean) : roomBanC; if (Array.isArray(m.ai)) roomAIc = m.ai.slice(0, PLAYERS - 1).map(a => ({ s: cleanSp(a && a[0]), n: cleanName(a && a[1]) || 'AI' })); roomName = cleanRoomName(m.rn); roomTopic = cleanTopic(m.tp); roomPriv = !!m.rp; roster = (Array.isArray(m.ps) ? m.ps : []).slice(0, 100).map(p => ({ sp: cleanSp(p.s), name: cleanName(p.n), color: cleanColor(p.c), hat: cleanHat(p.h), gl: cleanGl(p.g), ti: cleanTi(p.ti), gm: Math.max(0, p.gm | 0), lv: cleanLv(p.l), host: !!p.host, ready: !!p.r, uid: cleanUid(p.u), ak: cleanAk(p.ak), tt: cleanTt(p.tt), xp: Math.max(0, +p.x || 0) | 0, rep: cleanRep(p.rp), team: p.tm === 'W' ? 'W' : 'B', wait: !!p.w })); const gm = m.gm === 'team' ? 'team' : 'solo'; if (gm !== gameMode) { gameMode = gm; if (me && phase === 'lobby') me.mesh.mat.color.set(myColor()); } touchFriends(); roomBots = Math.max(0, Math.min(99, m.bots | 0)); netNote(''); renderRoom(); }
  else if (m.t === 'pw') { const n = String(m.n || '').slice(0, 40); if (joinKey && !m.bad) { net.send({ ...helloMsg(), pp: sha256(n + '|' + joinKey) }); netNote('암호를 확인하는 중…'); } else { joinKey = ''; netNote('비공개 방이에요. 암호를 넣어 주세요.'); askPw({ c: roomCode, n: cleanRoomName(m.name), n2: n }, m.bad ? '암호가 맞지 않아요. 다시 넣어 주세요.' : ''); } }
  else if (m.t === 'pwlock') { $('mPw').classList.add('hide'); joinKey = ''; leaveRoom('암호를 여러 번 틀려서 들어가지 못했어요.', true); }
  else if (m.t === 'busy') { leaveRoom('이 방은 지금 게임 중이에요. 끝나면 다시 들어와 주세요.', true); }
  else if (m.t === 'full') { leaveRoom('방이 가득 찼어요.', true); }
  else if (m.t === 'kicked') { leaveRoom('', false); lobbyTip('방장이 방에서 내보냈어요. 그 방에는 다시 들어갈 수 없어요.'); }
  else if (m.t === 'banned') { leaveRoom('', false); lobbyTip('이 방에는 다시 들어갈 수 없어요.'); }
  else if (m.t === 'chat') roomChatShow(m.n, m.c, m.mine);
  else if (m.t === 'frq') frSync(true);
  else if (m.t === 'mute') muteSet(+m.mu || 0);
  else if (m.t === 'start') { myReady = false; for (const p of roster) p.ready = false; waitRoom = false; $('mWait').classList.add('hide'); clientStart(m); }
  else if (m.t === 'rehello') { if (m.g && phase !== 'lobby') { $('mRes').classList.add('hide'); backFromWait(true); } net.send(helloMsg()); if (myReady) net.send({ t: 'ready', on: true }); netNote('방장이 바뀌었어요. 새 방장과 이어졌어요.'); }
  else if (m.t === 'tolobby') { if (phase !== 'lobby') { $('mRes').classList.add('hide'); backFromWait(true); } }
  else if (m.t === 's') applySnap(m);
  else if (m.t === 'ban') banner(String(m.h || ''), Math.min(4, +m.d || 2));
  else if (m.t === 'drop' && fields[m.k]) fields[m.k].drop = 1;
  else if (m.t === 'storm' && Array.isArray(m.c)) storms = m.c.slice(0, 20).filter(Array.isArray).map(a => ({ x: a[0] | 0, y: a[1] | 0, t0: (a[2] | 0) / 100, hit: true }));
  else if (m.t === 'afx') afFromMsg(m);
  else if (m.t === 'cheat' && me && (m.a === 'O' || m.a === 'X')) { me.cheatR = m.r | 0; me.cheatA = m.a; if (Q[round - 1] && (phase === 'read' || phase === 'answer') && round === me.cheatR) showQuestion(Q[round - 1]); }
  else if (m.t === 'arena' && ARENAS[m.a]) applyArena(m.a);
  else if (m.t === 'grab') { const e = ents[m.i | 0]; if (e && (m.k === 'eagle' || m.k === 'claw')) e.fly = { fx: e.rx, fz: e.rz, t: 0, d: GRAB_D, c: m.k, tx: wx(Math.max(0, Math.min(W - 1, m.x | 0))), tz: wz(Math.max(0, Math.min(H - 1, m.y | 0))) }; }
  else if (m.t === 'ice') showIceBtn(m.on);
  else if (m.t === 'snow') snowSpawn(m);
  else if (m.t === 'rjump') { const a = ents[m.id | 0], b = ents[m.hit | 0]; if (a && a !== me) a.rjT = RJ_T; if (m.hit >= 0 && b) { b.rjT = RJ_T; if (b === me) say(me, `${a ? a.name : '누군가'}이(가) 점프로 부딪혀 탱크에서 떨어졌어요!`, 1.6); } }
  else if (m.t === 'snowx') snowStop(m);
  else if (m.t === 'revno') banner('방장이 부활을 확인하지 못했어요', 2.4);
  else if (m.t === 'emo') { const e = ents[m.id | 0]; if (e && EMOS[m.k | 0] && e !== me) { e.emoK = m.k | 0; e.emoT = 3; } }
  else if (m.t === 'cards' && Array.isArray(m.hand)) { const hand = m.hand.filter(k => CARDS[k]).slice(0, 3); if (hand.length === 3) openCards(hand, (type, target) => net && net.send({ t: 'pick', type, target })); }
  else if (m.t === 'end' && Array.isArray(m.es)) {
    const earned = new Map();
    const xpm = new Map(); m.es.forEach((a, i) => { const e = ents[i]; if (!e || !Array.isArray(a)) return; e.score = a[0] | 0; if (!a[1] && e.alive) { e.alive = false; } e.outRound = a[2] | 0; earned.set(i, a[3] | 0); xpm.set(i, Math.max(0, Math.min(XP_TOP[0] + 5 * W * H + RW_MAXX, a[4] | 0)) || XP_LAST); e.correct = a[5] | 0; e.hits = a[6] | 0; e.coinXp = Math.max(0, Math.min(5 * W * H, a[7] | 0)); if (e === me) coinMap = new Map([[i, Math.max(0, Math.min(10000, a[8] | 0))]]); e.rwXp = Math.max(0, Math.min(RW_MAXX, a[9] | 0)); e.rwC = Math.max(0, Math.min(RW_MAXC, a[10] | 0)); e.rwN = Math.max(0, Math.min(ROUNDS, a[11] | 0)); });
    showResults(earned, xpm);
  }
}
function closeForGame() { // 판이 시작되면 열린 창을 모두 닫아요(방 화면, 캐릭터 선택·구경, 가방, 색 변경, 상점 등)
  for (const id of ['mShop', 'mSet', 'mRoom', 'mDye', 'mBag', 'mSeat', 'mBuy', 'mPw', 'mFriend', 'mInv', 'lbPop', 'mWait']) { const el = $(id); if (el) el.classList.add('hide'); }
  for (const id of ['lobby', 'lbPop']) { const el = $(id); if (el) el.classList.remove('underRoom'); }
  try { $('selBtn').classList.remove('on'); } catch (e) {} peekSp = null; try { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); } catch (e) {}
}
function clientStart(m) {
  if (!Array.isArray(m.seats) || !Array.isArray(m.qids)) return;
  try { closeForGame(); } catch (e) {}
  try { clientStart2(m); } catch (e) { console.error(e); try { closeForGame(); $('lobby').classList.add('hide'); $('hud').classList.remove('hide'); if (phase === 'lobby') setPhase('intro'); } catch (e2) {} } // 중간에 오류가 나도 화면은 게임으로
}
function clientStart2(m) {
  for (const e of ents) scene.remove(e.mesh.root);
  goldE = null; spits.length = 0; spitPool.forEach(x => x.visible = false); fxClear(); holesClear(); snowsClear(); outClear(); setShrink(0); storms = []; chests = []; clearSilver();
  occ.fill(-1); ents = []; clock = 0; round = 0; speed = 1; puddles.clear(); xpDone = false; coinDone = false; rankDone = false; potDone = false; coinMap = null; acctGid = typeof m.gd === 'string' && m.gd && m.gd.length <= 40 ? m.gd : (roomCode || 'solo') + '-' + Date.now().toString(36); revUntil = 0; revTk.clear();
  const byId = new Map(qs.map(q => [q.id, q]));
  Q = m.qids.slice(0, ROUNDS).map(id => byId.get(id)).filter(Boolean); gameMode = m.gm === 'team' ? 'team' : 'solo'; applyArena(ARENAS[m.ar] ? m.ar : 'jungle'); af = afNew(); hidReset();
  m.seats.slice(0, PLAYERS).forEach((st, i) => {
    const e = { id: i, isPlayer: i === m.you, human: !!st.hu, remote: null, hat: cleanHat(st.h), gl: cleanGl(st.g), ti: cleanTi(st.ti), name: cleanName(st.n), gx: st.x | 0, gy: st.y | 0, size: 1, fx: 0, fy: -1, alive: true, score: 0, firsts: 0, moveCd: 0, kickCd: 0, kickT: 0, spitCd: 0, spitT: 0, spitBan: 0, kc: 0, sc: 0, flc: 0, region: 'N', enter: Infinity, shield: false, leashBy: -1, leashOn: -1, fly: null, fall: null, bot: {}, rx: 0, rz: 0, hop: 0, knock: 0, sp: cleanSp(st.s), ride: -1, rider: -1, under: 0, mesh: makeAlpacaMesh(cleanColor(st.c), cleanSp(st.s)), outRound: 0, lv: cleanLv(st.l), tt: cleanTt(st.tt), team: st.tm === 'B' || st.tm === 'W' ? st.tm : null };
    e.rx = wx(e.gx); e.rz = wz(e.gy); ents.push(e);
    if (e.human) setHat(e, e.hat);
  });
  me = ents[m.you] || ents[0];
  setKeysHint(); $('mRes').classList.add('hide'); $('lobby').classList.add('hide'); $('friends').classList.add('hide'); $('hud').classList.remove('hide');
  $('spd').classList.add('hide'); $('quit').classList.add('hide');
  $('qtext').textContent = '곧 시작해요!'; $('qmeta').style.visibility = 'hidden'; $('qans').textContent = ''; timerShow('', 'read');
  camMode = 'follow'; specE = null; cPhase = ''; lastRev = 0; setPhase('intro');
}
let cPhase = '', lastRev = 0, inKey = '', inT = 0;
function applySnap(m) {
  if (mode !== 'client' || !Array.isArray(m.e) || !ents.length) return;
  const newRound = (m.r | 0) !== round; round = Math.max(0, Math.min(ROUNDS, m.r | 0)); judgeStage = m.js | 0; setShrink(Math.floor((Math.max(1, round) - 1) / SHR_EVERY)); if (newRound) { storms = []; af = afNew(); }
  if (round > 0 && Q[round - 1] && m.q !== Q[round - 1].id) { const nq = qs.find(x => x.id === m.q); if (nq) { Q[round - 1] = nq; if (phase === 'read' || phase === 'answer') showQuestion(nq); } }
  hidFromSnap(m); holesFromSnap(m.ho); outFromSnap(m.ou); tankFromSnap(m.tk); const gj = gridJust; gridJust = false;
  if (m.ph !== phase || newRound) { const prev = phase; phase = String(m.ph); pt = +m.pt || 0; onClientPhase(prev); }
  else if (Math.abs(pt - m.pt) > 0.3) pt = +m.pt || 0;
  m.e.forEach((a, i) => {
    const e = ents[i]; if (!e || !Array.isArray(a)) return;
    const [gx, gy, dc, size, fl, score, kc, sc, ban, lo, flc, jc, rd] = a;
    if (e.flcSeen && jc !== e.jc && hidden === 1 && gx === e.gx && gy === e.gy) e.bump = 0.4;
    if (e.flcSeen && jc !== e.jc) e.jump = { fx: e.rx, fz: e.rz, t: 0, d: 0.35, h: 1.1, y0: e.jump && e.mesh ? e.mesh.root.position.y : 0 }; e.jc = jc;
    if (flc !== e.flc) { if (e.flcSeen) e.fly = { fx: e.rx, fz: e.rz, t: 0, d: 0.75 }; e.flc = flc; }
    if ((gx !== e.gx || gy !== e.gy) && !e.fly && !e.jump) e.hop = 1;
    e.gx = gx | 0; e.gy = gy | 0; e.size = size === 3 ? 3 : 1; const d = DIRN[dc] || DIRN[0]; e.fx = d[0]; e.fy = d[1];
    const alive = !!(fl & 1); if (e.alive && !alive) { e.alive = false; if (e.jump) e.fallAfterJump = true; else e.fall = { v: 0, y: 0 }; e.outRound = round; if (e === me) { beep(400, 0.8, 'sine', 0.08, 90); $('quit').textContent = '방 나가기'; $('quit').classList.remove('hide'); setTimeout(waitBtns, 0); } } else if (!e.alive && alive) { e.alive = true; e.fall = null; if (e === me) revivedMe(); }
    const sh = !!(fl & 2); if (sh !== e.shield) { e.shield = sh; setBubble(e, sh); }
    e.frozen = !!(fl & 4); e.ghost = !!(fl & 8); e.fast = !!(fl & 16); e.dance = !!(fl & 32); e.stun = fl & 64 ? 0.5 : 0; e.under = fl & 128 ? 1 : 0; e.slow = fl & 256 ? 1 : 0; e.shock = fl & 512 ? 1 : 0; e.heart = !!(fl & 1024); e.onChest = !!(fl & 2048); e.poison = fl & 4096 ? 1 : 0; e.shell = fl & 8192 ? 1 : 0; e.stars = fl & 16384 ? 1 : 0; e.charm = fl & 32768 ? 1 : 0; e.mount = !!(fl & 65536); e.ride = Number.isInteger(rd) && ents[rd] ? rd : -1;
    e.score = score | 0;
    if (e.flcSeen && kc !== e.kc) e.kickT = 0.35; e.kc = kc;
    if (e.flcSeen && sc !== e.sc) skillBFx(e, false); e.sc = sc;
    e.spitBan = (ban | 0) / 10; e.leashOn = lo | 0; e.flcSeen = true;
    const [cx, cy] = centerCell(e); e.region = regionAt(cx, cy);
  });
  if (gj) for (const e of ents) { e.rx = wx(e.gx); e.rz = wz(e.gy); e.jump = null; e.hop = 0; } // 경기장이 바뀌었으면 새 자리로 바로
  for (const e of ents) e.leashBy = -1; for (const e of ents) if (e.leashOn >= 0 && ents[e.leashOn]) ents[e.leashOn].leashBy = e.id;
  for (const e of ents) e.rider = -1; for (const e of ents) if (e.ride >= 0 && ents[e.ride]) ents[e.ride].rider = e.id;
  if (Array.isArray(m.ch)) { const nc = []; for (const a of m.ch.slice(0, 300)) { if (!Array.isArray(a)) continue; const [cx, cy, st, cid] = a.map(v => v | 0); let c = chests.find(k => k.id === cid); if (!c) c = { x: cx, y: cy, hits: 0, open: false, taken: false, shake: 0, drop: chests.length || nc.length ? 1 : 0, id: cid, rider: -1 }; c.x = cx; c.y = cy; if (st === 4) { c.snow = 1; c.snowT = (a[4] | 0) / 10; nc.push(c); continue; } if (st < 2 && st > c.hits) c.shake = 0.4; c.hits = Math.min(2, st); c.open = st >= 2; c.taken = st === 3; nc.push(c); } chests = nc; } else chests = [];
  for (const e of ents) { if (e.heart && e.alive) addSilver(e); else if (silvers.has(e)) dropSilver(e); }
  if (Array.isArray(m.pd)) { puddles.clear(); for (const k of m.pd.slice(0, 400)) if (Number.isInteger(k) && k >= 0 && k < W * H) puddles.set(k, { o: -1, x: k % W, y: Math.floor(k / W) }); }
  setGold(m.g >= 0 ? ents[m.g] : null);
  if (m.f >= 0 && ents[m.f]) { lblFirst.visible = true; lblFirst.userData.e = ents[m.f]; } else if (!goldE) lblFirst.visible = false;
  if (m.c >= 0 && ents[m.c]) { lblCard.visible = true; lblCard.userData.e = ents[m.c]; } else lblCard.visible = false;
  if (phase === 'judge' && judgeStage >= 2 && lastRev !== round && Q[round - 1]) { lastRev = round; showAnswer(Q[round - 1]); judgeSounds(0); }
}
function clientFront(e, off = 0) { // 손님 화면용: 앞쪽 3칸 안의 캐릭터 (모양만)
  for (let k = 1; k <= SPIT_RANGE; k++) { const x = e.gx + e.fx * k + e.fy * off, y = e.gy + e.fy * k - e.fx * off; const t = ents.find(f => f !== e && f.alive && !f.under && !(f.ride >= 0) && x >= f.gx && x < f.gx + f.size && y >= f.gy && y < f.gy + f.size); if (t) return { t, x, y }; }
  return { t: null, x: e.gx + e.fx * SPIT_RANGE, y: e.gy + e.fy * SPIT_RANGE };
}
function onClientPhase(prev) {
  const q = Q[round - 1];
  if (phase === 'read' && q) showQuestion(q);
  else if (phase === 'cards') { $('qmeta').style.visibility = 'hidden'; $('qtext').textContent = `${round}번 문제 전에 카드가 발동해요`; $('qans').textContent = ''; timerShow('', 'read'); }
  else if (phase === 'answer') { if (hidden) hidText(); else if (q && prev !== 'read') showQuestion(q); beep(1046, 0.15, 'triangle'); lastBeep = -1; }
}
function clientUpdate(dt) {
  pt += dt; clock += dt;
  trapTick(dt); snowUi();
  if (bannerT > 0) { bannerT -= dt; if (bannerT <= 0) $('banner').classList.remove('on'); }
  for (const e of ents) if (e.spitBan > 0) e.spitBan -= dt;
  spitTick(dt);
  if (phase === 'read') timerShow(`읽는 중<br>${Math.max(1, Math.ceil(READ - pt))}`, 'read');
  else if (phase === 'answer') {
    const left = Math.max(0, (hidden ? hidLim() : ANSWER) - pt); timerShow(Math.ceil(left), left <= 3 ? 'hurry' : '');
    const s2 = Math.ceil(left); if (s2 <= 3 && s2 !== lastBeep && s2 > 0) { lastBeep = s2; beep(740, 0.09, 'square', 0.04); }
  }
  // 내 입력을 방장에게
  const d = me && (me.alive || me.ox != null) ? heldDir() : null, key = d ? d.join(',') + (turnOnly() ? 't' : '') : '';
  inT -= dt;
  if (net && (key !== inKey || inT <= 0)) { inKey = key; inT = 0.5; net.send({ t: 'in', d: d || null, turn: d ? turnOnly() : false }); }
  if (touch && me) skillButtons(true);
  hudTick();
}
$('iceBtn').onclick = () => chooseIce();
function roomSetup() { // 방 이름·공개/비공개·암호를 정해요
  roomName = cleanRoomName($('rName').value) || `${myName()}의 방`; P.roomName = cleanRoomName($('rName').value); save();
  roomPriv = $('rPriv').classList.contains('on'); roomAuth = new Set(); roomChal = {}; roomKeyD = '';
  if (roomPriv) { const pw = $('rPw').value; if (pw.length < 4) { netNote('비공개 방은 암호를 4글자 이상 넣어 주세요.', true); $('rPw').focus(); return false; } roomKey = pw; } else roomKey = ''; // 암호는 방장 기기 안에만(보내지 않아요)
  return true;
}
function roomVis(priv) { $('rPub').classList.toggle('on', !priv); $('rPriv').classList.toggle('on', priv); $('rPwRow').classList.toggle('hide', !priv); }
$('rPub').onclick = () => roomVis(false); $('rPriv').onclick = () => roomVis(true);
function topicChips(id, cur, find) { // 주제 칩: 방 만들기(고른 주제로 문제를 내요)와 방 찾기(그 주제 방만 보여요)
  const el = $(id); if (!el) return; const html = TOPICS.map(([k, ic, n]) => `<button data-t="${k}" class="${cur === k ? 'on' : ''}" aria-pressed="${cur === k}">${ic} ${find && k === 'all' ? '모든 주제' : n}</button>`).join('');
  if (el.innerHTML !== html) el.innerHTML = html;
}
$('rTopic').addEventListener('click', ev => { const b = ev.target.closest('button[data-t]'); if (!b) return; roomTopic = cleanTopic(b.dataset.t); P.roomTopic = roomTopic; save(); topicChips('rTopic', roomTopic); });
$('fTopic').addEventListener('click', ev => { const b = ev.target.closest('button[data-t]'); if (!b) return; findTopic = cleanTopic(b.dataset.t); renderRoomList(); });
$('randRoom').onclick = () => { // 랜덤방: 공개이고 아직 시작하지 않았고 자리가 남은 방 중 하나(주제를 골랐으면 그 주제 방만)
  if (net) return; const ok = roomListLast.filter(r => !r.p && r.s !== 'p' && r.k < (r.mx || 12) && (findTopic === 'all' || r.tp === findTopic));
  if (!ok.length) { netNote(findTopic === 'all' ? '지금 바로 들어갈 수 있는 공개방이 없어요. 방을 만들어 보세요.' : `지금 들어갈 수 있는 ${topicName(findTopic)} 공개방이 없어요. 다른 주제를 골라 보거나 방을 만들어 보세요.`, true); return; }
  const r = ok[Math.floor(Math.random() * ok.length)], b = $('roomList').querySelector(`button[data-c="${r.c}"]`); if (b) b.click(); else { findTopic = 'all'; renderRoomList(); const b2 = $('roomList').querySelector(`button[data-c="${r.c}"]`); if (b2) b2.click(); }
};
$('findRoom').onclick = () => { roomKind = 'find'; roomPick = true; netNote(''); boardWant(); renderRoom(); };
$('pwOk').onclick = pwSubmit; $('pwNo').onclick = pwCancel; $('pwIn').addEventListener('keydown', ev => { if (ev.key === 'Enter') pwSubmit(); });
$('seatInfoB').onclick = seatInfo; $('seatKick').onclick = seatKick; $('seatClose').onclick = () => $('mSeat').classList.add('hide');
$('mkRoom').onclick = () => { botsWant = PLAYERS - 1; roomKind = 'make'; roomTopic = cleanTopic(P.roomTopic); topicChips('rTopic', roomTopic); $('rName').value = P.roomName || ''; $('rName').placeholder = `${myName()}의 방`; roomVis(false); $('rPw').value = ''; roomPick = true; netNote(''); boardWant(); renderRoom(); }; // 방 만들기 창: 개인전·팀전 고르기, 열린 방 목록, 방 코드
[...$('rMode').children].forEach(b => b.onclick = () => { if (net) return; if (!roomSetup()) return; view = 'room'; gameMode = b.dataset.g === 'team' ? 'team' : 'solo'; myReady = false; makeRoom(); boardWant(); if (me && phase === 'lobby') me.mesh.mat.color.set(myColor()); renderRoom(); });
let closeArm = 0;
$('rClose').onclick = () => { // ✕: 고르는 단계면 창만 닫고, 방 안이면 방을 나가요(친구가 있는 방장은 한 번 더 눌러야 해요)
  if (view !== 'room') { roomPick = false; boardWant(); renderRoom(); return; }
  if (mode === 'host' && roster.length > 1 && Date.now() - closeArm > 3000) { closeArm = Date.now(); netNote('한 번 더 ✕를 누르면 방을 닫아요. 들어와 있는 친구들도 로비로 돌아가요.', true); return; }
  closeArm = 0; leaveRoom(mode === 'client' ? '방에서 나왔어요' : '');
};
$('backLobby').onclick = () => $('rClose').onclick();
function pzAct(kind) { // 광장: 게임과 같은 점프·스킬 버튼. 점프는 앞이 얼음이면 올라타고, 공격은 2칸 안의 보물상자·얼음을 때려요(서버가 3번째에 열거나 부숴요)
  if (phase !== 'lobby' || !me || !pzOn() || pzBusy()) return;
  if (me.shell > 0 || me.frozen) return; // 등껍질 안, 언 몸으로는 아무것도 못 해요
  if (me.spitBan > 0) { banner(`${esc(me.banBy || '기술')}에 맞아서 ${Math.ceil(me.spitBan)}초 동안 기술과 점프를 못 해요`, 1); return; }
  if (kind === 'jump') { if (me.jump || me.lunder > 0) return; const fx = me.rx, fz = me.rz, nx = me.gx + me.fx, ny = me.gy + me.fy, o = pzObjAt(nx, ny);
    if (o && o.k === 'ice' && o.up && nx >= 0 && ny >= 0 && nx < W && ny < H) { setOcc(me, -1); me.gx = nx; me.gy = ny; setOcc(me, me.id); }
    me.jump = { fx, fz, t: 0, d: 0.5, h: 0.9, lob: 1 }; me.jc = (me.jc || 0) + 1; if (PZ.act) PZ.act('jump'); return; }
  const now = performance.now(), sp = me.sp, b = bsp(sp);
  if (kind === 'kick') { if ((me.pzKickAt || 0) > now) return; const cd = b === 'mole' ? (me.lunder ? 3 : 6) : sp === 'lizard' || sp === 'snake' ? 8 : sp === 'squirrel' ? CC_CD : KICK_CD; me.pzKickAt = now + cd * 1000; const kb = $('pzKick'); if (kb) { kb.classList.add('cd'); setTimeout(() => kb.classList.remove('cd'), cd * 1000); } me.kickT = 0.35; me.kc = (me.kc || 0) + 1; }
  else { if (b === 'mole' && sp === 'mole' && !me.lunder) return; if ((me.pzSpitAt || 0) > now) return; const cd = sp === 'turtle' ? SHELL_T + SHELL_CD : sp === 'mole' ? 0 : CC_SP.has(sp) ? CC_CD : SPIT_CD; me.pzSpitAt = now + cd * 1000; const sb = $('pzSpit'); if (sb && cd) { sb.classList.add('cd'); setTimeout(() => sb.classList.remove('cd'), cd * 1000); } me.sc = (me.sc || 0) + 1; me.hop = 1; bLabel(me); } // 미는 기술 3초, 마비·침묵 기술 3초(퀴즈 판과 같게)
  pzFx(me, kind);
  const t = pzHitTarget(); if (t) t.shake = 0.3; // 맞는 모습은 바로, 열림·부서짐은 서버가 알려 준 것만
  if (PZ.act) { if (t) PZ.act(kind, t.i); else PZ.act(kind); }
}
for (const [id, k] of [['pzKick', 'kick'], ['pzSpit', 'spit'], ['pzJump', 'jump']]) $(id).addEventListener('pointerdown', ev => { ev.preventDefault(); pzAct(k); });
// 로비: 캐릭터 선택은 팝업(친구 목록도 그 안), 오른쪽 아래 채팅·캐릭터선택 버튼
$('lbPop').querySelector('.lpBox').append($('lbSel'), $('friends'));
const selOpen = on => { if (!on && peekSp && !$('lbPop').classList.contains('hide')) { peekSp = null; newPreview(); } $('lbPop').classList.toggle('hide', !on); $('selBtn').classList.toggle('on', !!on); $('selBtn').setAttribute('aria-expanded', on ? 'true' : 'false'); if (on) { try { renderLobby(); } catch (e) {} } };
$('selBtn').onclick = () => selOpen($('lbPop').classList.contains('hide'));
// 이모지 칸(캐릭터선택 왼쪽 1~6)과 채팅 왼쪽 이모지 버튼, PC 버튼(가방 아래)
emoRowBuild(); emoPopBuild(); muteShow();
$('rChatF').addEventListener('submit', ev => { ev.preventDefault(); const v = $('rChatIn').value; if (!v.trim()) return; if (muteLeft() > 0) { muteShow(); return; } $('rChatIn').value = ''; roomChatSend(v); });
$('rEmoPk').onclick = ev => { ev.preventDefault(); const p = $('rEmoPop'), on = p.classList.contains('hide'); p.classList.toggle('hide', !on); if (on && !p.children.length) { p.innerHTML = EMOS.map((x, k) => x ? `<button type="button" data-k="${k}" aria-label="${x.n}" title="${x.n}">${x.e}</button>` : '').join(''); [...p.children].forEach(b => b.onclick = () => { const i = $('rChatIn'); i.value = (i.value + EMOS[+b.dataset.k].e).slice(0, 60); p.classList.add('hide'); i.focus(); }); } }; // 방: 이모지를 글에 넣어요
$('rSelBtn').onclick = () => { $('rSel').classList.toggle('hide'); $('rSelBtn').classList.toggle('on', !$('rSel').classList.contains('hide')); };
$('rSelX').onclick = () => { $('rSel').classList.add('hide'); $('rSelBtn').classList.remove('on'); };
$('emoPk').onclick = ev => { if (ev) ev.preventDefault(); const p = $('emoPop'), on = p.classList.contains('hide'); p.classList.toggle('hide', !on); $('emoPk').setAttribute('aria-expanded', on ? 'true' : 'false'); if (!on) { emoHeld = 0; emoRowBuild(); } emoPopBuild(); };
if (!touch) $('pcAct').classList.remove('hide');
for (const b of document.querySelectorAll('#pcAct button')) b.addEventListener('pointerdown', ev => { ev.preventDefault(); doKey(KEY_ACT[b.dataset.a]); });
keyLabels();
// 뒤로 가기·Esc: 열린 창이나 방을 먼저 닫고, 주소는 그대로(시험 주소 /preview/ 에 머물러요)
const NAV_CLOSE = [['rEmoPop', null], ['rSel', 'rSelX'], ['emoPop', 'emoPk'], ['mSeat', 'seatClose'], ['mPw', 'pwNo'], ['mBuy', 'buyNo'], ['mFriend', 'frClose'], ['mInv', null], ['mDye', 'dyeClose'], ['mSet', 'setClose'], ['lbPop', 'lpClose'], ['mBag', 'bagClose'], ['mShop', 'shopClose']];
function navTop() { for (const [m, b] of NAV_CLOSE) { const el = $(m); if (el && !el.classList.contains('hide') && !el.classList.contains('underRoom')) return [m, b]; } if (phase === 'lobby' && !$('mRoom').classList.contains('hide')) return ['mRoom', 'rClose']; return null; }
function navCloseTop() { const t = navTop(); if (!t) return false; const b = t[1] && $(t[1]); if (b && b.onclick) b.onclick(); else if (b) b.click(); else $(t[0]).classList.add('hide'); return true; }
let navGuarded = false;
function navGuard() { if (navGuarded || !history.pushState) return; if (!navTop() && phase === 'lobby') return; try { history.pushState({ aox: 1 }, '', location.href); navGuarded = true; } catch (e) {} } // 주소를 꼭 그대로 적어요(base 때문에 빈 주소는 웹판으로 가요)
addEventListener('popstate', () => { navGuarded = false; if (phase !== 'lobby') { navGuard(); return; } navCloseTop(); setTimeout(navGuard, 0); }); // 게임 중에는 뒤로 가기로 나가지 않아요
addEventListener('keydown', ev => { if (ev.key !== 'Escape' && ev.key !== 'Esc') return; if (navCloseTop()) ev.preventDefault(); });
setInterval(navGuard, 500); $('lpClose').onclick = () => selOpen(false); $('lbPop').addEventListener('pointerdown', ev => { if (ev.target === $('lbPop')) selOpen(false); });
$('dyeBtn').onclick = () => { selOpen(false); openDye(); }; $('bagBtn').onclick = () => { selOpen(false); openBag(); };
// 채팅: 욕설·성 관련 단어는 글자 수만큼 ♡(서버도 같은 목록으로 다시 걸러요)
const BAD_WORDS = ['씨발', '씨빨', '씨바', '씨팔', '시발', '시빨', '시팔', '씹', '십발', '십팔', 'ㅅㅂ', 'ㅆㅂ', 'ㅅ1ㅂ', '시1발', '씨1발', '시8', '씨8', 'ㅅ8', '18놈', '18년', '병신', '븅신', '빙신', '병1신', 'ㅂㅅ', '개새끼', '개새기', '개색기', '개색히', '개세끼', '개쉐이', '개새', '새끼', '쌔끼', '색히', '좆', '좇', '좃', '존나', '졸라', '조낸', 'ㅈㄴ', '지랄', 'ㅈㄹ', '미친놈', '미친년', '미친새', '미친', '미췬', 'ㅁㅊ', '염병', '엠창', '니미', '느금', '니애미', '느그애미', '애미', '애비', '썅', '쌍년', '쌍놈', '개년', '개놈', '닥쳐', '꺼져', '등신', '또라이', '돌아이', '찐따', '후레자식', '호로새끼', '보지', '보짓', '자지', '잠지', '섹스', '쎅스', '성교', '야동', '포르노', '딸딸이', '딸치', '자위', '강간', '성폭행', '페니스', '음경', '음란', '젖꼭지', '빠구리', '떡치', '떡쳐', '창녀', '걸레년', '갈보', '오르가즘', '정액', 'fuck', 'fuk', 'fck', 'shit', 'bitch', 'btch', 'sex', 'porn', 'dick', 'pussy', 'cock', 'cunt', 'nigger', 'whore', 'slut', 'asshole', 'motherfucker'];
const CHAT_OK = ['보지마', '보지말', '보지않', '보지도', '보지만', '보지요', '보지는', '보지못', '안보지', '미친듯', '시바견', '씹어', '씹고', '씹는', '씹다', '씹으', '꼭꼭씹'];
function cleanChat(t) {
  t = String(t || '').replace(/[\u0000-\u001f\u200b-\u200f\u2028-\u202e\ufeff]/g, '').slice(0, 60); const keep = [], map = [];
  for (let i = 0; i < t.length; i++) if (!/[\s.,·~!?@#$%^&*()\-_=+[\]{}|\\/:;'"`<>…ㆍ]/.test(t[i])) { keep.push(t[i].toLowerCase()); map.push(i); } // 사이에 띄어쓰기·기호를 넣어도 걸러요
  const k = keep.join(''), hit = new Array(t.length).fill(false), safe = new Array(k.length).fill(false);
  for (const w of CHAT_OK) { let p = k.indexOf(w); while (p >= 0) { for (let j = p; j < p + w.length; j++) safe[j] = true; p = k.indexOf(w, p + 1); } } // 보지 마, 씹어 먹다 같은 보통 말은 그대로
  for (const w of BAD_WORDS) { let p = k.indexOf(w); while (p >= 0) { let ok = true; for (let j = p; j < p + w.length; j++) if (safe[j]) ok = false; if (ok) for (let j = p; j < p + w.length; j++) hit[map[j]] = true; p = k.indexOf(w, p + 1); } }
  let o = ''; for (let i = 0; i < t.length; i++) o += hit[i] ? '♡' : t[i];
  for (const re of [CHAT_PHONE, CHAT_LINK]) { if (!re) continue; re.lastIndex = 0; o = o.replace(re, '♡♡♡'); } // 전화번호·링크도 ♡♡♡(서버 filter.js 와 같은 모양)
  return o;
}
var CHAT_PHONE = /(?:\+?82[\s.-]?)?0\d{1,2}[\s.-]?\d{3,4}[\s.-]?\d{4}|\d{3,4}[\s.-]\d{4}(?![\d])|\d{9,}/g;
var CHAT_LINK = /(?:https?:\/\/|www\.)\S+|\b[\w-]+(?:\.[\w-]+)*\.(?:com|net|org|kr|co|io|me|gg|xyz|app|dev|ly|link|site|info|tv|kakao)\b(?:\/\S*)?|open\.kakao\S*/gi;
const chatLines = [];
// ---------- 채팅 도배 정지(12-24 jeong): 같은 글을 연속 5번 보내면 3분 동안 채팅 정지. 띄어쓰기·문장부호만 다른 것도 같은 글. 이모지·움직이기·게임은 그대로
var MUTE_N = 5, MUTE_MS = 180000, MUTE_K = 'aoxMute', CHAT_REP_CHARS = 0; // CHAT_REP_CHARS: 한 글 안에서 같은 글자를 이만큼 이어 쓰면 정지(0 = 끔, 켜려면 숫자)
var chatNorm = t => { const s = String(t || '').toLowerCase().replace(/[\s\p{P}]/gu, ''); return s || String(t || '').trim(); };
var muteUntil = 0, muteTm = 0, chatMy = { k: '', n: 0 }; // var: 위쪽 초기화에서 먼저 불려도 되게
try { muteUntil = +localStorage.getItem(MUTE_K) || 0; } catch (e) {}
setTimeout(() => { try { muteShow(); } catch (e) {} }, 0);
function muteLeft() { return Math.max(0, muteUntil - Date.now()); }
function muteSet(until) { if (!(until > Date.now())) return; muteUntil = Math.max(muteUntil, until); try { localStorage.setItem(MUTE_K, String(muteUntil)); } catch (e) {} muteShow(); }
function muteShow() { const left = muteLeft(), on = left > 0, txt = on ? `도배로 채팅이 정지됐어요 ${Math.floor(left / 60000)}:${String(Math.floor(left / 1000) % 60).padStart(2, '0')}` : '채팅';
  for (const id of ['chatIn', 'rChatIn']) { const el = $(id); if (!el) continue; el.placeholder = txt; el.classList.toggle('muted', on); }
  clearTimeout(muteTm); if (on) muteTm = setTimeout(muteShow, 1000); }
function chatGate(t) { // 보내기 전에: 정지 중이면 막고, 같은 글 연속 횟수를 세요(서버·방장도 따로 세요)
  if (muteLeft() > 0) { muteShow(); return false; }
  const k = chatNorm(t); chatMy = k === chatMy.k ? { k, n: chatMy.n + 1 } : { k, n: 1 };
  const rep = CHAT_REP_CHARS > 0 && new RegExp('(.)\\1{' + (CHAT_REP_CHARS - 1) + ',}', 'u').test(String(t));
  if (chatMy.n >= MUTE_N || rep) { chatMy = { k: '', n: 0 }; muteSet(Date.now() + MUTE_MS); chatAdd('알림', '같은 글을 연속으로 보내서 3분 동안 채팅이 정지됐어요.'); return false; }
  return true; }
// 방 채팅: 방장이 받아 거르고(욕설·번호·링크는 ♡), 도배를 세고, 그 방 사람에게만 보내요. 저장하지 않아요.
var roomMutes = new Map(), roomSpam = new Map();
function roomChatIn(pid, raw) { if (mode !== 'host') return;
  const p = pid === 'host' ? roster.find(x => x.pid === 'host') || { name: myName() } : roster.find(x => x.pid === pid); if (!p) return;
  const t = cleanChat(String(raw || '').slice(0, 60)).trim(); if (!t) return;
  const key = p.uid || pid, now = Date.now(), mu = roomMutes.get(key) || 0;
  const tell = until => { if (pid === 'host') muteSet(until); else if (net) net.to(pid, { t: 'mute', mu: until }); };
  if (mu > now) { tell(mu); return; }
  const s = roomSpam.get(key) || { k: '', n: 0, last: 0 }, k = chatNorm(t); if (now - s.last < 700) return; // 너무 빠른 글은 버려요
  s.n = k === s.k ? s.n + 1 : 1; s.k = k; s.last = now; roomSpam.set(key, s);
  if (s.n >= MUTE_N) { s.n = 0; const until = now + MUTE_MS; roomMutes.set(key, until); tell(until); return; }
  const out = { t: 'chat', n: p.name || myName(), c: t }; if (net) net.all(out); roomChatShow(out.n, t, pid === 'host'); }
function roomChatShow(n, t, mine) { const L = $('rChatLog'); if (!L) return; const li = document.createElement('li'), b = document.createElement('b'); b.textContent = cleanName(n); li.append(b, document.createTextNode(cleanChat(String(t || '').slice(0, 60)))); if (mine) li.className = 'me';
  const atEnd = L.scrollHeight - L.scrollTop - L.clientHeight < 30; L.append(li); while (L.children.length > 60) L.firstChild.remove(); if (atEnd) L.scrollTop = L.scrollHeight; }
function roomChatSend(raw) { const t = cleanChat(String(raw || '').trim()); if (!t || !chatGate(t)) return; if (mode === 'client') { if (net) net.send({ t: 'chat', c: t }); } else if (mode === 'host') roomChatIn('host', t); }
function chatAdd(name, text) { // 이름과 글은 글자로만(HTML로 풀리지 않게)
  chatLines.push([String(name || '').slice(0, 12), text]); if (chatLines.length > 4) chatLines.shift();
  const ol = $('chatLog'); ol.textContent = ''; for (const [n, t] of chatLines) { const li = document.createElement('li'), b = document.createElement('b'); b.textContent = n; li.append(b, document.createTextNode(t)); ol.append(li); }
}
$('chatF').addEventListener('submit', ev => { ev.preventDefault(); const raw = $('chatIn').value.trim(); if (!raw) return; const t = cleanChat(raw); if (!chatGate(t)) return; $('chatIn').value = ''; if (PZ && typeof PZ.chat === 'function' && pzOn()) PZ.chat(t); else { chatAdd(myName(), t); chatSay(me, t); } }); // 광장에 붙어 있으면 서버가 거른 글(chatMine)로 내 화면에도 그려요
{ const dock = $('lbDock'), vv = window.visualViewport; const kb = () => { const off = vv ? Math.max(0, innerHeight - vv.height - vv.offsetTop) : 0; dock.style.setProperty('--kb', (off + 8) + 'px'); };
  $('chatIn').addEventListener('focus', () => { if (touch) { dock.classList.add('typing'); kb(); } }); $('chatIn').addEventListener('blur', () => { dock.classList.remove('typing'); });
  if (vv) vv.addEventListener('resize', () => { if (dock.classList.contains('typing')) kb(); }); } // 폰 자판이 올라와도 입력칸이 보이게
$('dyeBtn2').onclick = () => roomTabTo('dye'); $('bagBtn2').onclick = () => roomTabTo('bag');
{ const cov = () => document.body.classList.toggle('cover', !$('mShop').classList.contains('hide') || !$('mBag').classList.contains('hide') || (!$('mRoom').classList.contains('hide') && $('mRoom').classList.contains('step2'))); const mo = new MutationObserver(cov); for (const id of ['mShop', 'mBag', 'mRoom']) mo.observe($(id), { attributes: true, attributeFilter: ['class'] }); } // 창이 열리면 로비 단추는 가려요(3D 캐릭터는 보이게)
$('dyeClose').onclick = () => $('mDye').classList.add('hide'); $('bagClose').onclick = () => { $('mBag').classList.add('hide'); if (peekSp) { peekSp = null; newPreview(); renderLobby(); } };
for (const id of ['mDye', 'mBag']) $(id).addEventListener('click', ev => { if (ev.target.id === id) $(id).classList.add('hide'); });
$('roomList').addEventListener('click', ev => { const b = ev.target.closest('button[data-c]'); if (!b || net) return; const c = b.dataset.c; if (!/^[A-Z2-9]{5}$/.test(c)) return; if (b.dataset.p) { const r = boardRooms[c] || (() => { const q = pzRooms.find(x => x && x.c === c); return q && { r: cleanRoomName(q.n), n: cleanName(q.by) }; })(); askPw({ c, n: r ? (r.r || r.n + '의 방') : '' }); return; } joinKey = ''; $('code').value = c; view = 'room'; gameMode = 'solo'; myReady = false; joinRoom(c); boardWant(); renderRoom(); });
[...$('gmSeg').children].forEach(b => b.onclick = () => { if (mode === 'client') return; gameMode = b.dataset.g; if (mode === 'host') { for (const p of roster) p.color = gameMode === 'team' ? TEAMS[p.team === 'W' ? 'W' : 'B'].c : p.color; roomProfile(); sendRoster(); } if (me && phase === 'lobby') me.mesh.mat.color.set(myColor()); renderRoom(); });
[...$('teamSeg').children].forEach(b => b.onclick = () => { P.team = b.dataset.t === 'W' ? 'W' : 'B'; save(); roomProfile(); renderRoom(); });
$('setRep').onclick = () => setRep();
$('joinRoom').onclick = () => { if (!$('code').value.trim()) { netNote('방 코드를 넣어 주세요.'); return; } if (net) return; view = 'room'; myReady = false; joinRoom($('code').value); boardWant(); renderRoom(); };
$('code').addEventListener('keydown', ev => { if (ev.key === 'Enter') $('joinRoom').onclick(); });
$('copyInv').onclick = () => { const v = $('invite').value; try { navigator.clipboard.writeText(v).then(() => { $('copyInv').textContent = '복사했어요'; }, () => { $('invite').select(); }); } catch (e) { $('invite').select(); } };

// ---------- 시작 ----------
function selShut() { const el = $('lbPop'); if (!el || el.classList.contains('hide')) return; if (peekSp && phase === 'lobby') { peekSp = null; try { newPreview(); } catch (e) {} } el.classList.add('hide'); $('selBtn').classList.remove('on'); $('selBtn').setAttribute('aria-expanded', 'false'); } // 캐릭터 선택 창 닫기(잠긴 캐릭터 구경도 끝)
let booted = false, modelQ = []; // modelQ: 아직 안 받은 캐릭터 순서(광장·방에서 보이는 캐릭터를 먼저 받아요)
let modelsAll = false, allModelsP = null;
function swapPh(sp) { for (const e of ents) if (e.mesh && e.mesh.__ph === sp) { const par = e.mesh.root.parent, col = e.mesh.mat ? '#' + e.mesh.mat.color.getHexString() : '#ffffff', old = e.mesh.root; if (par) par.remove(old); e.mesh = makeAlpacaMesh(col, sp); e.mesh.root.position.copy(old.position); e.mesh.root.rotation.copy(old.rotation); if (par) par.add(e.mesh.root); setHat(e, e.hatId || 'none'); } }
async function boot() {
  const nM = Object.keys(MODEL_SPECS).length; let doneM = 0, slow = false; const t0 = performance.now();
  const frac = {}; for (const sp in MODEL_SPECS) frac[sp] = 0; let shownPct = 0, firstL = null;
  const show = () => { if ($('loading').classList.contains('hide')) return;
    $('ltxt').textContent = slow ? '인터넷이 느려서 조금 더 걸려요. 3D 캐릭터를 계속 불러오는 중…' : '알파카들을 깨우는 중…';
    const L = firstL || Object.keys(frac); let sum = 0; for (const sp of L) sum += frac[sp]; const pct = Math.max(shownPct, Math.floor(sum / L.length * 100)); shownPct = pct; // 게이지는 뒤로 가지 않아요
    $('lfill').style.width = pct + '%'; $('lpct').textContent = pct + '%'; $('lcnt').textContent = `캐릭터 ${Math.min(doneM, L.length)}/${L.length}`; };
  show();
  const slowT = setInterval(() => { if (!slow && performance.now() - t0 > 20000) { slow = true; show(); } }, 1000);
  // 옛 도형 캐릭터는 절대 쓰지 않아요: 3D 캐릭터가 모두 올 때까지 불러오기 화면을 두고, 실패하면 자동으로 다시 받아요
  const loadRetry = async (sp, m) => { for (let k = 0; ; k++) { try { return await loadAlpacaModel(m.url, m.h, f => { if (f > frac[sp]) { frac[sp] = f; show(); } }); } catch (e) { slow = true; show(); console.warn(SPECIES[sp].n + ' 3D 캐릭터를 다시 불러와요', e); await new Promise(r => setTimeout(r, Math.min(10000, 2000 * (k + 1)))); } } };
  const got = (sp, r) => { models[sp] = r; if (sp === 'alpaca') alpacaModel = r; frac[sp] = 1; doneM++; show(); if (booted) swapPh(sp); };
  const first = [...new Set(['alpaca', cleanSp(P.sp || 'alpaca')])].filter(sp => MODEL_SPECS[sp]); // 첫 화면은 알파카와 내 캐릭터만 기다리고 나머지는 로비에서 받아요
  firstL = first; const firstP = Promise.all(first.map(sp => loadRetry(sp, MODEL_SPECS[sp]).then(r => got(sp, r))));
  const rest = modelQ = Object.keys(MODEL_SPECS).filter(sp => !first.includes(sp));
  const modelP = firstP.then(() => Promise.all([0, 1, 2].map(async () => { while (rest.length) { const sp = rest.shift(); got(sp, await loadRetry(sp, MODEL_SPECS[sp])); } }))).then(() => { modelsAll = true; });
  allModelsP = modelP;
  try {
    const res = await fetch('questions-v2.json'); // 4,000문제(음악·영화 포함). 본판의 옛 화면은 questions.json(3,000문제)을 그대로 읽어요
    qs = await res.json();
  } catch (e) { clearInterval(slowT); $('ltxt').textContent = '문제를 불러오지 못했어요. 새로고침해 주세요.'; return; }
  const acctP = acctProbe(), acctOn = await acctP; // 계정 서버가 있으면 가입·로그인부터
  let rcJoined = false;
  try { const rc = new URLSearchParams(location.search).get('room'); if (rc && !acctOn && !(inClaude && !window.__oxTransport)) { $('code').value = rc.toUpperCase().slice(0, 6); view = 'room'; joinRoom(rc); rcJoined = true; } } catch (e) {}
  await firstP; clearInterval(slowT);
  $('loading').classList.add('hide');
  if (acctOn) { await acctStart(); P.sp = cleanSp(P.sp); }
  newPreview(); openLobby(); booted = true; preloadArenas();
  if (inClaude && !window.__oxTransport) netBlocked();
  try { const rc = new URLSearchParams(location.search).get('room'); if (rc && !rcJoined) { $('code').value = rc.toUpperCase().slice(0, 6); setTimeout(() => { view = 'room'; joinRoom(rc); renderRoom(); }, 400); } else if (rcJoined) { view = 'room'; renderRoom(); } } catch (e) {}
  requestAnimationFrame(t => { last = t; loop(t); });
}
// ---------- 계정: 이메일로 가입·로그인 → 닉네임 → 대표펫 → 복구 코드. 레벨·경험치·코인·펫·아이템·착용은 서버(/api, cf/accounts.js)에 ----------
const ACCT_TOKK = 'alpacaOX.tok' + NET_TAG;
let ACCT_BASE = '', ACCT_TOK = '', ACCT_ME = null, acctT = 0, acctBusy = false, acctSync = null;
async function acctCall(path, method, body) { // 오류는 { error, msg }(msg 는 서버가 준 한국어 그대로)
  const ac = typeof AbortController === 'function' ? new AbortController() : null, to = ac && setTimeout(() => ac.abort(), 10000);
  try { const r = await fetch(ACCT_BASE + '/api/' + path, { method: method || 'GET', headers: Object.assign({ 'content-type': 'application/json' }, ACCT_TOK ? { authorization: 'Bearer ' + ACCT_TOK } : {}), body: body ? JSON.stringify(body) : undefined, signal: ac && ac.signal });
    const j = await r.json().catch(() => ({})); if (r.ok && !j.error) return j; return Object.assign({ error: j.error || 'http' + r.status, status: r.status, msg: j.msg || '' }, j);
  } catch (e) { return { error: 'net', msg: '연결이 잠깐 안 돼요. 다시 눌러 주세요.' }; } finally { if (to) clearTimeout(to); }
}
async function acctProbe() { // 계정 서버가 있으면 켜고(깃허브 시험판은 새 주소로), 없으면 지금처럼 가입 없이
  const base = window.__oxAcctUrl !== undefined ? window.__oxAcctUrl : CF_BASE();
  if (!base || inClaude || window.aoxDesktop) return false;
  ACCT_BASE = base; const r = await acctCall('nick-ok?n=' + encodeURIComponent('확인')); if (r.error === 'net' || (r.status && r.status >= 404)) { ACCT_BASE = ''; return false; } return true;
}
const acctSnap = () => ({ nick: P.name, pet: P.sp, h: P.hat || 'none', g: P.gl || 'none', t: P.ti || 'none', c: P.dye || 'none' });
function acctApply(me) { // 서버 값이 기준이에요
  if (!me) return; ACCT_ME = me; P.name = me.nick || P.name; setTimeout(() => { try { frSync(); } catch (e) {} }, 500); P.ownSp = Array.isArray(me.pets) && me.pets.length ? me.pets.filter(k => SPECIES[k]) : [cleanSp(me.pet)]; P.sp = cleanSp(me.pet || P.ownSp[0]); if (!P.ownSp.includes(P.sp)) P.ownSp.push(P.sp);
  P.owned = ['none', ...(me.items || [])]; const q = me.equip || {}; P.hat = q.h || 'none'; P.gl = q.g || 'none'; P.ti = q.t || 'none'; P.dye = q.c && q.c !== 'none' ? q.c : null; P.rep = null;
  if (me.title !== undefined) P.tt = cleanTt(typeof me.title === 'string' ? me.title : me.title && me.title.id || '');
  if (typeof me.xp === 'number') P.xp = me.xp; if (typeof me.coins === 'number') P.coins = me.coins; if (typeof me.games === 'number') store.games = me.games;
  acctSync = acctSnap(); try { localStorage.setItem(LS, JSON.stringify(store)); } catch (e) {} const nm = $('nm'); if (nm) nm.value = P.name;
}
function acctDirty() { clearTimeout(acctT); acctT = setTimeout(acctPush, 700); } // 닉네임·대표펫·착용이 바뀌면 서버에도
async function acctPush() {
  if (!ACCT_ON || !ACCT_TOK || !acctSync) return; const now = acctSnap(), was = acctSync; acctSync = now;
  if (now.nick !== was.nick && now.nick.trim().length >= 2) { const r = await acctCall('nick', 'POST', { nick: now.nick.trim() }); if (r.error) { acctSync.nick = was.nick; if (r.msg) netNote(r.msg); } }
  if (now.pet !== was.pet && P.ownSp.includes(now.pet)) { const r = await acctCall('pet', 'POST', { sp: now.pet }); if (r.error) acctSync.pet = was.pet; }
  if (now.h !== was.h || now.g !== was.g || now.t !== was.t || now.c !== was.c) { const r = await acctCall('equip', 'POST', { equip: { h: now.h, g: now.g, t: now.t, c: now.c } }); if (r.error) Object.assign(acctSync, { h: was.h, g: was.g, t: was.t, c: was.c }); }
}
async function acctBuy(B) { const r = await acctCall('buy', 'POST', { kind: B.sp ? 'pet' : 'item', id: B.id }); if (r.me) acctApply(r.me); return r; } // 코인 확인·차감·잠금 해제는 서버가 한 번에
function acctResult(gain) { // 판이 끝나면 결과를 서버에(같은 판 번호는 한 번만)
  if (!ACCT_ON || !ACCT_TOK || !me) return; const ord = placeOrder(ents), place = ord.indexOf(me) + 1, T2 = gameMode === 'team' ? teamResult() : null, cc = me.coinC || {};
  const body = { gid: acctGid || ((roomCode || 'solo') + '-' + Date.now()), mode: gameMode === 'team' ? 'team' : 'solo', place, alive: !!me.alive, win: !!(T2 && me.team === T2.win), box: { h: me.hearts | 0, g: cc.g | 0, s: cc.s | 0, b: cc.b | 0 }, xp: gain | 0, qv: 1, st: { correct: me.correct | 0, push: me.hits | 0 }, rw: { n: me.rwN | 0, x: me.rwXp | 0, c: me.rwC | 0 } }; // rw: 맞힌 만큼 보상(12-27 시험판부터, 서버는 rw가 있을 때만 그만큼 더 받아요) // qv: 퀘스트·업적도 세요(시험판)
  acctCall('result', 'POST', body).then(r => { if (r.quest) { QST = Object.assign(QST || {}, { glow: !!r.quest.glow, ready: !!r.quest.ready }); questT = 0; questGlow(); if (r.quest.newAch && r.quest.newAch.length) setTimeout(() => achToast(r.quest.newAch), 6000); } if (r.me) { acctApply(r.me); if (phase === 'result') { const ct = document.querySelector('#coinTxt'); if (ct) ct.textContent = `🪙 ${(P.coins | 0).toLocaleString()}`; } } });
}
const PRIV_URL = () => NET_TAG ? 'preview/privacy.html' : 'privacy.html';
async function acctDelete() { // 탈퇴: 비밀번호를 한 번 더 받아 서버에서 모든 기록을 지워요(비밀번호는 보내기만 하고 어디에도 남기지 않아요)
  const pw = $('acctDelPw').value; $('acctDelPw').value = ''; if (!pw) { $('acctDelE').textContent = '비밀번호를 넣어 주세요'; return; }
  $('acctDelGo').disabled = true; const r = await acctCall('delete', 'POST', { password: pw }); $('acctDelGo').disabled = false;
  if (r.error || !r.ok) { $('acctDelE').textContent = r.msg || '탈퇴하지 못했어요. 잠시 뒤 다시 해 주세요'; return; }
  ACCT_TOK = ''; ACCT_ON = false; ACCT_ME = null; try { localStorage.removeItem(ACCT_TOKK); } catch (e) {} store.guest = false; save(); lobbyTip('탈퇴했어요. 계정과 기록을 모두 지웠어요.'); setTimeout(() => location.reload(), 1500);
}
function acctLogout() { if (ACCT_TOK) acctCall('logout', 'POST'); ACCT_TOK = ''; ACCT_ON = false; ACCT_ME = null; try { localStorage.removeItem(ACCT_TOKK); } catch (e) {} store.guest = false; save(); location.reload(); }
function acctStart(force) { // 처음 화면: 로그인돼 있으면 바로 로비, 아니면 가입·로그인 / 만 14세 미만은 가입 없이(기기 저장)
  return new Promise(async done => {
    let tok = ''; try { tok = localStorage.getItem(ACCT_TOKK) || ''; } catch (e) {}
    const finish = () => { $('mAuth').classList.add('hide'); ACCT_ON = true; store.guest = false; save(); done(true); };
    const guest = () => { $('mAuth').classList.add('hide'); ACCT_ON = false; store.guest = true; save(); done(false); };
    let isNew = true, pet = null, nick = '', email = '', pw = '';
    const err = (n, t) => { $('auErr' + (n === 1 ? '' : n)).textContent = t || ''; };
    const step = n => { for (const i of [1, 2, 3, 4, 5]) $('auS' + i).classList.toggle('hide', i !== n); $('mAuth').classList.remove('hide'); for (const i of [1, 2, 3, 4, 5]) err(i, ''); if (n === 2) { $('auNick').value = nick || (P.name && !/^나의 /.test(P.name) ? P.name : ''); } if (n === 3) pets(); };
    const tab = nw => { isNew = nw; $('auTabNew').classList.toggle('on', nw); $('auTabIn').classList.toggle('on', !nw); $('auGo').textContent = nw ? '다음' : '로그인'; $('auPw').autocomplete = nw ? 'new-password' : 'current-password'; $('auPw').placeholder = nw ? '비밀번호 (8자 이상)' : '비밀번호'; $('auChecks').classList.toggle('hide', !nw); $('auForgot').classList.toggle('hide', nw); err(1, ''); };
    $('auAgreeT').innerHTML = `<a href="${PRIV_URL()}" target="_blank" rel="noopener">개인정보 처리방침</a>에 동의해요`;
    $('auTabNew').onclick = () => tab(true); $('auTabIn').onclick = () => tab(false); $('auGuest').onclick = guest;
    $('auForgot').onclick = () => { $('auREmail').value = $('auEmail').value; step(5); };
    const go = async () => {
      if (acctBusy) return; email = $('auEmail').value.trim(); pw = $('auPw').value;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return err(1, '이메일을 확인해 주세요.');
      if (isNew) {
        if (pw.length < 8) return err(1, '비밀번호는 8자 이상이에요.');
        if (!$('auAge').checked) return err(1, '만 14세 미만이면 아래 "가입 없이 놀기"로 들어가요.');
        if (!$('auAgree').checked) return err(1, '개인정보 처리방침에 동의해야 가입할 수 있어요.');
        step(2); return;
      }
      acctBusy = true; $('auGo').disabled = true; err(1, '');
      const r = await acctCall('login', 'POST', { email, password: pw }); acctBusy = false; $('auGo').disabled = false;
      if (r.error) return err(1, r.msg || '이메일이나 비밀번호가 맞지 않아요.');
      $('auPw').value = ''; pw = ''; ACCT_TOK = r.token; try { localStorage.setItem(ACCT_TOKK, r.token); } catch (e) {} acctApply(r.me); finish();
    };
    $('auGo').onclick = go; for (const id of ['auEmail', 'auPw']) $(id).onkeydown = ev => { if (ev.key === 'Enter') go(); };
    const nickGo = async () => { if (acctBusy) return; const n = $('auNick').value.trim(); if (n.length < 2) return err(2, '닉네임은 2~10자로 정해 주세요.');
      acctBusy = true; const r = await acctCall('nick-ok?n=' + encodeURIComponent(n)); acctBusy = false; if (r.error && r.error !== 'net') return err(2, r.msg || '이 닉네임은 쓸 수 없어요.'); if (r.ok === false) return err(2, r.msg || '이미 쓰는 닉네임이에요.'); nick = n; step(3); };
    $('auNickGo').onclick = nickGo; $('auNick').onkeydown = ev => { if (ev.key === 'Enter') nickGo(); }; $('auBack2').onclick = () => step(1); $('auBack3').onclick = () => step(2);
    const pets = () => { $('auPets').innerHTML = SP_KEYS.map(k => `<button data-k="${k}" class="${pet === k ? 'on' : ''}" aria-pressed="${pet === k}">${SP_ICON[k] ? `<img src="${SP_ICON[k]}" alt="">` : `<span style="font-size:34px">${SPECIES[k].i}</span>`}${SPECIES[k].n}</button>`).join('');
      for (const b of $('auPets').children) b.onclick = () => { pet = b.dataset.k; for (const c of $('auPets').children) { c.classList.toggle('on', c === b); c.setAttribute('aria-pressed', c === b); } $('auPetGo').disabled = false; const nm2 = SPECIES[pet].n, jj = (nm2.charCodeAt(nm2.length - 1) - 0xac00) % 28 ? '과' : '와'; $('auPetGo').textContent = `${nm2}${jj} 시작`; }; };
    const showCode = code => { $('auCode').textContent = code || ''; step(4); };
    $('auPetGo').onclick = async () => { if (!pet || acctBusy) return; acctBusy = true; $('auPetGo').disabled = true;
      const items = (P.owned || []).filter(x => x && x !== 'none').slice(0, 10), imp = (P.xp | 0) > 0 || (P.coins | 0) > 0 || items.length ? { import: { xp: P.xp | 0, coins: P.coins | 0, items } } : {}; // 이 기기 기록은 한 번만 옮겨요(서버가 한도까지만 받아요)
      const r = await acctCall('signup', 'POST', Object.assign({ email, password: pw, nick, pet, age14: true, agree: true }, imp)); acctBusy = false; $('auPetGo').disabled = false;
      if (r.error) { if (/email|mail/i.test(r.error) || /이메일/.test(r.msg || '')) { step(1); tab(true); return err(1, r.msg || '이미 가입한 이메일이에요. 로그인해 주세요.'); } if (/nick/i.test(r.error)) { step(2); return err(2, r.msg); } return err(3, r.msg || '가입하지 못했어요. 다시 눌러 주세요.'); }
      $('auPw').value = ''; pw = ''; ACCT_TOK = r.token; try { localStorage.setItem(ACCT_TOKK, r.token); } catch (e) {} acctApply(r.me); showCode(r.recovery);
    };
    $('auCopy').onclick = async () => { const t = $('auCode').textContent; let ok = false; try { await navigator.clipboard.writeText(t); ok = true; } catch (e) {} if (!ok) try { const ta = document.createElement('textarea'); ta.value = t; document.body.append(ta); ta.select(); ok = document.execCommand('copy'); ta.remove(); } catch (e) {} err(4, ok ? '복사했어요. 메모장 같은 곳에 붙여 넣어 두세요.' : '복사가 안 되면 코드를 길게 눌러 복사해 주세요.'); };
    $('auDone').onclick = () => { $('auCode').textContent = ''; finish(); };
    $('auBack5').onclick = () => { step(1); tab(false); };
    $('auRGo').onclick = async () => { if (acctBusy) return; const em = $('auREmail').value.trim(), code = $('auRCode').value.trim().toUpperCase(), np = $('auRPw').value;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) return err(5, '이메일을 확인해 주세요.'); if (code.replace(/[^A-Z0-9]/g, '').length < 8) return err(5, '복구 코드를 확인해 주세요.'); if (np.length < 8) return err(5, '새 비밀번호는 8자 이상이에요.');
      acctBusy = true; const r = await acctCall('recover', 'POST', { email: em, code, password: np }); acctBusy = false;
      if (r.error) return err(5, r.msg || '이메일이나 복구 코드가 맞지 않아요.');
      $('auRPw').value = ''; $('auRCode').value = ''; ACCT_TOK = r.token; try { localStorage.setItem(ACCT_TOKK, r.token); } catch (e) {} acctApply(r.me); showCode(r.recovery); $('auS4').querySelector('.auQ').textContent = '새 복구 코드를 적어 두세요';
    };
    tab(true);
    if (tok) { ACCT_TOK = tok; const r = await acctCall('me'); if (r.me) { acctApply(r.me); finish(); return; } ACCT_TOK = ''; if (r.status === 401 || r.status === 403) try { localStorage.removeItem(ACCT_TOKK); } catch (e) {} }
    if (store.guest && !force) { done(false); return; } // 가입 없이 놀기를 고른 기기는 그대로(환경설정에서 가입·로그인)
    step(1);
  });
}
// ---------- 알파카 모험(RPG) 연동(12-28 jeong): 로비 버튼·광장 입구 → 확인 → 같은 화면 위에 모험을 띄워요 ----------
// 로비·친구·채팅·광장 연결은 그 밑에 그대로 두고, 모험 화면을 닫으면 바로 로비로 돌아와요. 모험 파일은 누를 때만 읽어요
let rpgFr = null, rpgPortal = null, rpgPortT = 0, rpgPortAway = true;
const RPG_PX = () => BASE_W - 3; // 입구: 광장 뒤쪽 오른편, 맨 뒷줄 바로 뒤
function rpgKeysUp() { keys.clear(); shiftHeld = false; padDir = null; padTurn = false; for (const k of document.querySelectorAll('.knob')) { k.style.transform = ''; k.style.background = ''; } }
function rpgAsk() { if (rpgFr || phase !== 'lobby') return; rpgKeysUp(); $('mRpg').classList.remove('hide'); }
// 모험 주소: 시험 주소는 <base href="../"> 라서 'rpg/' 만 쓰면 없는 /rpg/ 로 가요(01-02 하늘색 화면에서 멈춘 원인). 지금 페이지 주소를 기준으로 만들어요
const RPG_URL = () => location.origin + location.pathname.replace(/[^/]*$/, '') + 'rpg/?from=lobby';
let rpgLd = null; // 모험을 여는 동안 보이는 창: 불러오는 중 → 안 되면 이유와 다시 시도·로비로
function rpgLoad(st, why) {
  if (!rpgLd) { rpgLd = document.createElement('div'); rpgLd.id = 'rpgLd'; rpgLd.innerHTML = '<div class="rl"><b>🦙 알파카 모험</b><p id="rlT"></p><small id="rlW"></small><div class="buyBtns"><button id="rlHome">🏠 로비로</button><button id="rlAgain" class="main">다시 시도</button></div></div>'; document.body.appendChild(rpgLd);
    rpgLd.querySelector('#rlHome').onclick = rpgClose; rpgLd.querySelector('#rlAgain').onclick = () => { const o = rpgFr; if (o) { rpgFr = null; o.remove(); } rpgOpen(true); }; }
  if (st === 'hide') { rpgLd.classList.add('hide'); return; }
  rpgLd.classList.remove('hide'); rpgLd.classList.toggle('bad', st === 'bad'); rpgLd.classList.toggle('slow', st === 'slow' || st === 'bad');
  rpgLd.querySelector('#rlT').textContent = st === 'bad' ? '모험을 열지 못했어요' : st === 'slow' ? '아직 불러오는 중이에요. 연결이 느리면 조금 더 걸려요' : st === 'up' ? '3D 그림을 불러오는 중…' : '모험을 여는 중…';
  rpgLd.querySelector('#rlW').textContent = why || '';
}
let rpgWait = null, rpgUp = false;
function rpgOpen(again) {
  $('mRpg').classList.add('hide'); if (rpgFr) return; rpgKeysUp(); rpgUp = false; rpgLoad('open');
  const f = document.createElement('iframe'); f.id = 'rpgFr'; f.title = '알파카 모험'; f.src = RPG_URL(); f.allow = 'fullscreen; autoplay';
  f.addEventListener('load', () => { if (f !== rpgFr) return; let ok = false; try { const d = f.contentDocument; ok = !!(d && d.getElementById('load')); } catch (e) { ok = true; } // 모험 페이지가 아니면(없는 주소·오류 화면) 바로 알려요
    if (!ok) rpgLoad('bad', '모험 페이지를 찾지 못했어요. 다시 시도해도 같으면 알려 주세요'); });
  document.body.appendChild(f); rpgFr = f; document.body.classList.add('inRpg'); setTimeout(() => { try { f.focus(); } catch (e) {} }, 300);
  clearTimeout(rpgWait); rpgWait = setTimeout(function w() { if (f !== rpgFr || !rpgLd || rpgLd.classList.contains('hide') || rpgLd.classList.contains('bad')) return; rpgLoad('slow', rpgUp ? '모험 화면은 열렸고 3D 그림을 받는 중이에요' : '모험 페이지가 아직 안 왔어요. 인터넷 연결을 봐 주세요'); rpgWait = setTimeout(() => { if (f === rpgFr && rpgLd && !rpgLd.classList.contains('hide')) rpgLoad('bad', rpgUp ? '3D 그림을 받다가 멈췄어요. 연결이 느리거나 끊겼어요' : '모험 페이지를 받지 못했어요. 연결이 끊겼어요'); }, 40000); }, 12000);
}
function rpgClose() {
  clearTimeout(rpgWait); if (rpgLd) rpgLoad('hide'); if (!rpgFr) return; const f = rpgFr; rpgFr = null; document.body.classList.remove('inRpg'); try { f.src = 'about:blank'; } catch (e) {} f.remove(); // 모험 화면을 통째로 지워 그래픽 메모리를 돌려줘요
  rpgKeysUp(); rpgPortT = 0; rpgPortAway = false; try { window.focus(); } catch (e) {} last = performance.now();
  if (phase === 'lobby') { renderLobby(); placeFriends(); }
}
function rpgPack(o) { // 소품 모양을 글자로 + 무늬 그림은 점 자료로 같이(모험 화면이 바로 그려요)
  if (!o || !o.children.length) return null; o.updateMatrixWorld(true); const j = o.toJSON(), px = {}; // 자리(행렬)를 먼저 맞춰야 글자로 옮겨져요
  o.traverse(m => { if (!m.isMesh) return; for (const M of [].concat(m.material)) { const im = M && M.map && M.map.image; if (im && im.uuid && im.getContext && !px[im.uuid]) { try { px[im.uuid] = { w: im.width, h: im.height, d: im.getContext('2d').getImageData(0, 0, im.width, im.height).data }; } catch (e) {} } } });
  return { j, px };
}
window.__oxRpgHost = { // 모험 화면이 읽어 가요: 닉네임·대표 캐릭터·가진 캐릭터·쓴 소품(퀴즈 기록은 읽기만)
  info: () => ({ name: acctNick() || myName(), sp: cleanSp(P.sp), rep: P.rep && P.rep.sp ? cleanSp(P.rep.sp) : cleanSp(P.sp), own: (P.ownSp || []).slice(), hat: P.hat || 'none', gl: P.gl || 'none', ti: P.ti || 'none' }),
  hat: id => { try { return rpgPack(hatMesh(id)); } catch (e) { return null; } },
  gl: (id, F) => { try { return rpgPack(glassesMesh2(id, F)); } catch (e) { return null; } },
  ti: (id, bend) => { try { return rpgPack(tieMesh(id, bend)); } catch (e) { return null; } },
  back: () => setTimeout(rpgClose, 0),
  acct: (path, method, body) => { // 모험 저장·지갑: 로그인했을 때만 서버로(코인은 퀴즈와 한 지갑). 받은 코인은 로비에도 바로
    if (!ACCT_ON || !ACCT_TOK || !/^rpg(\/|$)/.test(String(path))) return Promise.resolve({ error: 'login' });
    return acctCall(path, method, body).then(r => { const c = r && r.me && typeof r.me.coins === 'number' ? r.me.coins : r && typeof r.coins === 'number' && !r.error ? r.coins : null;
      if (c != null) { P.coins = c; if (ACCT_ME) ACCT_ME.coins = c; try { localStorage.setItem(LS, JSON.stringify(store)); } catch (e) {} } return r; });
  },
};
function rpgPortalMesh() { // 보랏빛 소용돌이 고리 + "알파카 모험" 글씨
  const g = new THREE.Group(), cv = document.createElement('canvas'); cv.width = 128; cv.height = 128; const c = cv.getContext('2d');
  if (c && c.createRadialGradient) { const gr = c.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.25, '#d9b8ff'); gr.addColorStop(0.6, '#7b3fe4'); gr.addColorStop(1, '#2a0f5c'); c.fillStyle = gr; c.fillRect(0, 0, 128, 128);
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 5; for (let k = 0; k < 3; k++) { c.beginPath(); for (let a = 0; a < 5.5; a += 0.1) { const r = 6 + a * 10, t = a + k * 2.1; c.lineTo(64 + Math.cos(t) * r, 64 + Math.sin(t) * r); } c.stroke(); } }
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.62, 32), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, opacity: 0.92, side: THREE.DoubleSide })); disc.position.y = 0.85; g.add(disc);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.07, 10, 40), new THREE.MeshBasicMaterial({ color: '#c79bff' })); ring.position.y = 0.85; g.add(ring);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.85, 0.12, 24), new THREE.MeshLambertMaterial({ color: '#5a3c8c' })); base.position.y = 0.06; g.add(base);
  const lc = document.createElement('canvas'); lc.width = 256; lc.height = 64; const l = lc.getContext('2d');
  if (l && l.fillText) { l.fillStyle = 'rgba(42,15,92,.82)'; l.beginPath(); if (l.roundRect) l.roundRect(4, 6, 248, 52, 26); else l.rect(4, 6, 248, 52); l.fill(); l.fillStyle = '#fff'; l.font = '30px Jua, sans-serif'; l.textAlign = 'center'; l.textBaseline = 'middle'; l.fillText('⚔️ 알파카 모험', 128, 33); }
  const lab = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(lc), depthTest: false, transparent: true })); lab.scale.set(1.9, 0.48, 1); lab.position.y = 1.9; lab.renderOrder = 990; g.add(lab);
  g.userData = { disc, ring }; return g;
}
function rpgPortalTick(dt) {
  const on = phase === 'lobby' && W === BASE_W && !rpgFr;
  if (!on) { if (rpgPortal) rpgPortal.visible = false; return; }
  if (!rpgPortal) { rpgPortal = rpgPortalMesh(); scene.add(rpgPortal); }
  rpgPortal.visible = true; rpgPortal.position.set(wx(RPG_PX()), 0, wz(0) - 1.05); const U = rpgPortal.userData; U.disc.rotation.z -= dt * 1.6; U.ring.scale.setScalar(1 + Math.sin(performance.now() / 260) * 0.04);
  const near = me && me.gy === 0 && Math.abs(me.gx - RPG_PX()) <= 1 && $('mRpg').classList.contains('hide');
  if (!near) { rpgPortT = 0; rpgPortAway = true; return; }
  if (!rpgPortAway) return; rpgPortT += dt; if (rpgPortT > 0.35) { rpgPortAway = false; rpgAsk(); }
}
$('rpgBtn').onclick = () => { selOpen(false); rpgAsk(); }; $('rpgNo').onclick = () => { $('mRpg').classList.add('hide'); }; $('rpgGo').onclick = rpgOpen;
addEventListener('message', ev => { if (ev.origin !== location.origin || !ev.data || !rpgFr || ev.source !== rpgFr.contentWindow) return; const t = ev.data.t; // 모험 화면이 알려 줘요
  if (t === 'rpgBack') rpgClose(); else if (t === 'rpgUp') { rpgUp = true; if (rpgLd && !rpgLd.classList.contains('bad')) rpgLoad('up'); } else if (t === 'rpgReady') { clearTimeout(rpgWait); rpgLoad('hide'); } else if (t === 'rpgErr') rpgLoad('bad', '오류: ' + String(ev.data.m || '').slice(0, 120)); });
// 테스트·디버그용 훅
window.__ox = { rpgAsk, rpgOpen, rpgClose, rpgPortalTick, get rpgFr() { return rpgFr; }, get rpgPortal() { return rpgPortal; }, get camZoom() { return camZoom; }, get camKind() { return camKind; }, heldDir, ringJump, drvTank, tanks, tankAt, tankMount: (e, t) => tankMount(e, t), outMove: (e, dx, dy) => outMove(e, dx, dy), set runLen(v) { RUN_L = v[0]; RUN_T = v[1]; RUN_NW = Math.floor((RUN_L - 2) / RUN_GAP); }, get runWalls() { return runWalls; }, get runHits() { return runHitsA; }, get runFin() { return runFin; }, runH, get gridWH() { return [W, H, gOX]; }, runWallHit, runLanding, get occA() { return occ; }, pzBallSetT: (...a) => pzBallSet(...a), pzBallTickT: dt => { pzShowT = true; pzBallTick(dt); }, pzCanStepT: (x, y) => pzCanStep(x, y), get pzB() { return pzB; }, get pzGoals() { return pzGoals; }, get pzGoalFx() { return pzGoalFx; }, get fbScore() { return fbScore; }, lobBall, goalCell, pzActT: k => pzAct(k), get pzSnows() { return pzSnows; }, puddles, holes, snowSpawn, placeT: (e, x, y) => place(e, x, y), get snows() { return snows; }, snowThrow, ringOn, snowGo, outMove, get outOcc() { return outOcc; }, holesNew, onHole, tryMove, revPending, revDo, hostMsgT: (p, m) => hostMsg(p, m), get acctGid() { return acctGid; }, get revUntil() { return revUntil; }, get clockNow() { return clock; }, chestOnLand: c => !chestLost(c), get propsKit() { return { makeSun, makeSpout, makeOasis, makeHole, makeCarrier, chestObj, snowmanObj, stormObj }; }, get P() { return P; }, acctStart, save, get acctOn() { return ACCT_ON; }, pzOn, pzTick, pzAct, get camera() { return camera; }, get lobbyAngV() { return lobbyAng; }, set lobbyAngV(v) { lobbyAng = v; }, get pzObjs() { return pzObjs; }, get PZ() { return PZ; }, get pzRooms() { return pzRooms; }, lobbyHide, lobbyClear, get lobbyAng() { return lobbyAng; }, showResults, placeOrder, snap: () => snapshot(), hidFromSnap, get ball() { return ball; }, clearBall() { ball = null; for (const e of ents) e.fbt = null; }, kickBall, get hidBy() { return hidBy; }, set hidBy(v) { hidBy = v; }, nextStage, get FB() { return FB; }, get hidden() { return hidden; }, get giant() { return giant; }, get coins() { return coins; }, hidWhite, startHidden, useIce, get heartCards() { return heartCards; }, drawCard, CARDS, setPending2(p) { pending = p; }, startRound, get arena() { return arena; }, get af() { return af; }, applyArena, planArena, grabOne, pushChain, ARENAS, get chests() { return chests; }, silvers, chestNew, fearTick, jump, emerge, eliminate, get storms() { return storms; }, fieldBox, fields, lvOf, LV_NEED, get xp() { return P.xp; }, get model() { return alpacaModel; }, get models() { return models; }, makeRoom, joinRoom, leaveRoom, get mode() { return mode; }, get roster() { return roster; }, step(dt) { if (phase !== 'loading' && phase !== 'lobby' && phase !== 'result') update(dt); render(dt, performance.now()); }, setPending(p) { pending = p; }, get Q() { return Q; }, get judgeStage() { return judgeStage; }, get pending() { return pending; }, get roundFx() { return roundFx; }, get roundFirst() { return roundFirst; }, get phase() { return phase; }, get round() { return round; }, get ents() { return ents; }, get me() { return me; }, kick, tryMove, showCard: showIceBtn, get puddles() { return puddles; }, skillA, skillB, setSpeed: s => speed = s, quickFinish, get podium() { return podium; }, set ACHVT(v) { ACHV = v; renderAch(); }, questLoad, titleHtml, set pzRoomsT(v) { pzRooms = v; renderRoomList(); }, get roomTopic() { return roomTopic; }, medalOn, podiumEnd, podiumFinish, podXp, podLevelUp, occ: () => occ, W, H };
boot();
}
