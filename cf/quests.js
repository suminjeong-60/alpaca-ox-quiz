// 퀘스트·업적·칭호 값표(서버가 이것만 보고 판정·지급해요). 바꿀 땐 이 파일만 고치면 돼요.
// - 오늘 퀘스트: 한국 시간 자정에 바뀌어요. 매일 DAILY 중 3개(날짜로 정해서 모두 같아요). 보상은 코인만.
// - 영구 퀘스트: 누적. 단계마다 코인, '수령하기'로 받아요(같은 보상은 한 번만).
// - 업적: 조건을 넘으면 저절로 달성 → 칭호 또는 캐릭터가 열려요(수령 버튼 없음).
// 세는 값(st): games 판, wins 1등(팀전 승 포함), top3 3등 안, correct 맞힌 문제, survive 끝까지 생존, box 연 상자, push 밀기 성공, teamwin 팀전 승, lv 레벨, days 논 날
export const STAT_KEYS = ['games', 'wins', 'top3', 'correct', 'survive', 'box', 'push', 'teamwin', 'days'];
export const PER_GAME_MAX = { correct: 25, box: 20, push: 40 }; // 한 판에 셀 수 있는 최대(기기가 보낸 값을 여기서 잘라요)
// 하루(한국 날짜)에 퀘스트·업적으로 세는 1등 수 상한. 한 판이 6~8분이라 40번 1등 하려면 쉬지 않고 이겨도 5시간쯤 걸려서 정직한 사람은 거의 안 걸려요.
// 고친 기기로 1분마다 '1등'을 보내도 하루 40번까지만 세져서, 신의(1등 1,500번)는 최소 38일 걸려요. 계정의 판·1등 기록(users)과 판 코인은 그대로 받아요.
export const WIN_DAY_MAX = 40;

// 칭호: 닉네임 앞에 붙는 말과 글씨 색(화면은 두꺼운 반짝이는 테두리로, border 가 있으면 그 색 테두리)
export const TITLES = [
  { id: 't1', name: '똑똑한', color: '#ffffff' },
  { id: 't2', name: '영리한', color: '#ffd84a' },
  { id: 't3', name: '천재', color: '#3fcf6a' },
  { id: 't4', name: '도사', color: '#3f8cff' },
  { id: 't5', name: '박사', color: '#a35cff' },
  { id: 't6', name: '신의', color: '#ff3b3b', border: '#ffd34d' }, // 신의는 금색 테두리(jeong 결정)
]; // 검정(#111111)은 아직 칭호가 없어요(jeong 확인 전)

export const DAILY = [ // 오늘 퀘스트 후보
  { id: 'games3', name: '판 3번 하기', k: 'games', need: 3, coins: 60 },
  { id: 'correct20', name: '문제 20개 맞히기', k: 'correct', need: 20, coins: 60 },
  { id: 'top3x1', name: '3등 안에 1번 들기', k: 'top3', need: 1, coins: 80 },
  { id: 'survive1', name: '끝까지 1번 살아남기', k: 'survive', need: 1, coins: 70 },
  { id: 'box3', name: '보물상자 3개 열기', k: 'box', need: 3, coins: 60 },
  { id: 'push10', name: '밀기 10번 성공하기', k: 'push', need: 10, coins: 50 },
  { id: 'teamwin1', name: '팀전 1번 이기기', k: 'teamwin', need: 1, coins: 80 },
  { id: 'win1', name: '1등 1번 하기', k: 'wins', need: 1, coins: 100 },
];
export const DAILY_N = 3;

export const PERM = [ // 영구 퀘스트: [필요 횟수, 코인]
  { id: 'win', name: '1등', k: 'wins', steps: [[3, 100], [5, 150], [10, 250], [30, 500], [50, 800], [100, 1500], [300, 3000]] },
  { id: 'games', name: '판 하기', k: 'games', steps: [[10, 100], [30, 200], [100, 400], [300, 800], [1000, 2000]] },
  { id: 'correct', name: '문제 맞히기', k: 'correct', steps: [[100, 100], [500, 300], [2000, 600], [5000, 1500]] },
  { id: 'survive', name: '끝까지 살아남기', k: 'survive', steps: [[5, 100], [20, 200], [50, 400], [200, 1000]] },
  { id: 'box', name: '보물상자 열기', k: 'box', steps: [[10, 100], [50, 250], [200, 600]] },
  { id: 'lv', name: '레벨 달성', k: 'lv', steps: [[5, 200], [10, 500], [20, 1000], [32, 3000]] },
];

export const ACH = [ // 업적: 조건을 모두 넘으면 달성
  // 칭호(점점 어렵게, 신의는 1등 1,500번·정답 5만 개: 하루 10판이면 2년쯤)
  { id: 'a_t1', kind: 'title', reward: 't1', need: { correct: 100 } },
  { id: 'a_t2', kind: 'title', reward: 't2', need: { correct: 500, wins: 10 } },
  { id: 'a_t3', kind: 'title', reward: 't3', need: { correct: 2000, wins: 50 } },
  { id: 'a_t4', kind: 'title', reward: 't4', need: { correct: 5000, wins: 150, lv: 15 } },
  { id: 'a_t5', kind: 'title', reward: 't5', need: { correct: 15000, wins: 400, lv: 22 } },
  { id: 'a_t6', kind: 'title', reward: 't6', need: { correct: 50000, wins: 1500, lv: 32 } },
  // 캐릭터 열기(알파카와 가입 때 고른 펫은 처음부터 열려 있어요)
  { id: 'a_cat', kind: 'pet', reward: 'cat', need: { games: 3 } },
  { id: 'a_bichon', kind: 'pet', reward: 'bichon', need: { correct: 50 } },
  { id: 'a_bird', kind: 'pet', reward: 'bird', need: { survive: 3 } },
  { id: 'a_lizard', kind: 'pet', reward: 'lizard', need: { box: 5 } },
  { id: 'a_mole', kind: 'pet', reward: 'mole', need: { games: 10 } },
  { id: 'a_penguin', kind: 'pet', reward: 'penguin', need: { top3: 5 } },
  { id: 'a_fox', kind: 'pet', reward: 'fox', need: { wins: 3 } },
  { id: 'a_wolf', kind: 'pet', reward: 'wolf', need: { push: 30 } },
  { id: 'a_rabbit', kind: 'pet', reward: 'rabbit', need: { correct: 300 } },
  { id: 'a_kangaroo', kind: 'pet', reward: 'kangaroo', need: { survive: 15 } },
  { id: 'a_camel', kind: 'pet', reward: 'camel', need: { games: 50 } },
  { id: 'a_snake', kind: 'pet', reward: 'snake', need: { wins: 15 } },
  { id: 'a_turtle', kind: 'pet', reward: 'turtle', need: { box: 50 } },
  { id: 'a_squirrel', kind: 'pet', reward: 'squirrel', need: { lv: 10 } },
];

// 한국 날짜(자정에 바뀜)와 다음 자정(초)
export const kstDay = t => new Date((t + 9 * 3600) * 1000).toISOString().slice(0, 10);
export const kstNext = t => { const d = Math.floor((t + 9 * 3600) / 86400) + 1; return d * 86400 - 9 * 3600; };
// 그날의 오늘 퀘스트 3개(날짜로 섞어서 모두 같아요)
export function dailyFor(day) {
  let h = 2166136261; for (const ch of day) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
  const rnd = () => { h = (h + 0x6d2b79f5) >>> 0; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; // mulberry32
  const idx = DAILY.map((q, i) => i), out = [];
  while (out.length < DAILY_N && idx.length) out.push(DAILY[idx.splice(Math.floor(rnd() * idx.length), 1)[0]]);
  return out;
}
// 판 결과에서 이번 판에 더할 값(기기가 보낸 값을 한도 안으로)
export function gainOf(b) {
  const st = b.st || {}, g = { games: 1, wins: 0, top3: 0, correct: 0, survive: 0, box: 0, push: 0, teamwin: 0 };
  if (b.mode === 'team') { if (b.win) { g.wins = 1; g.teamwin = 1; } }
  else { const pl = Math.floor(+b.place || 99); if (pl === 1) g.wins = 1; if (pl >= 1 && pl <= 3) g.top3 = 1; if (b.alive) g.survive = 1; }
  for (const k of ['correct', 'push']) g[k] = Math.max(0, Math.min(PER_GAME_MAX[k], Math.floor(+st[k] || 0)));
  const bx = b.box || {}; let n = 0; for (const k of ['h', 'g', 's', 'b']) n += Math.max(0, Math.floor(+bx[k] || 0)); g.box = Math.min(PER_GAME_MAX.box, n);
  return g;
}

// 방 주제(퀴즈 카테고리): 방장이 고르고, 방 찾기에서 거를 때 써요. 'all' = 모든 주제
export const TOPICS = ['all', '역사', '수도', '과학', '수학', '상식', '넌센스', '영어', '속담·사자성어', '음악', '영화']; // 12-25: 음악·영화는 맨 뒤에 더하기만(시험판 주제)

// 코인 부활: 한 판에 3번까지, 1·2·3번째 값(코인). 눈덩이로 상대를 떨어뜨려 얻는 부활은 무료라서 여기에 안 들어가요(서버에 보내지 않아요).
export const REVIVE_COINS = [100, 300, 500];
