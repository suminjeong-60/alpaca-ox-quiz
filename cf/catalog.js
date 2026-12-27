// 서버가 쓰는 값표: 펫·아이템 값, 레벨표, 판 보상. 게임(preview/game.js)의 값과 같게 맞춰 두세요.
// 이 파일은 tools/ 가 아니라 cf/ 안에 있어서 게임 파일로 올라가지 않아요.
export const PETS = ["alpaca", "cat", "bichon", "bird", "lizard", "mole", "penguin", "fox", "wolf", "rabbit", "kangaroo", "camel", "snake", "turtle", "squirrel"];
export const FIRST_PETS = PETS; // 처음 고를 수 있는 펫(지금은 전부)
export const PET_PRICE = 1000;
export const ITEMS = {"gm1": 520, "gm2": 480, "gm3": 440, "gm4": 450, "gm5": 450, "gm6": 530, "gm7": 470, "gm8": 490, "gm9": 560, "gm10": 460, "gm11": 580, "gm12": 430, "gm13": 570, "gm14": 440, "gm15": 550, "gw1": 460, "gw2": 450, "gw3": 470, "gw4": 550, "gw5": 540, "gw6": 530, "gw7": 530, "gw8": 490, "gw9": 440, "gw10": 500, "gw11": 510, "gw12": 450, "gw13": 560, "gw14": 470, "gw15": 520, "gw16": 460, "gw17": 480, "gw18": 560, "hm1": 450, "hm2": 520, "hm3": 430, "hm4": 460, "hm5": 470, "hm6": 560, "hm7": 490, "hm8": 510, "hm9": 450, "hm10": 470, "hm11": 520, "hm12": 480, "hm13": 550, "hm14": 580, "hm15": 540, "hw1": 460, "hw2": 520, "hw3": 470, "hw4": 470, "hw5": 460, "hw6": 530, "hw7": 550, "hw8": 540, "hw9": 470, "hw10": 480, "hw11": 540, "hw12": 520, "hw13": 550, "hw14": 580, "hw15": 560, "tb1": 450, "tb2": 460, "tb3": 470, "tb4": 480, "tb5": 480, "tb6": 490, "tb7": 470, "tb8": 530, "tb9": 530, "tb10": 560, "tb11": 580, "tb12": 460, "tb13": 570, "tb14": 480, "tb15": 540}; // 아이템 id → 값(코인)
// 레벨: 게임과 같은 식(8색 × 네 잎 = 32레벨)
const CL_W = [1, 1.25, 1.5, 1.75], CL_BASE = 9010, CL_G = 2.185;
export const LV_MAX = 32;
export const LV_NEED = [0, 0];
for (let L = 1; L < LV_MAX; L++) { const k = Math.floor((L - 1) / 4), n = (L - 1) % 4; LV_NEED[L + 1] = LV_NEED[L] + Math.round(CL_BASE * CL_G ** k * CL_W[n] / 10) * 10; }
export const lvOf = xp => { let L = 1; while (L < LV_MAX && xp >= LV_NEED[L + 1]) L++; return L; };
const XP_LAST = Math.ceil(LV_NEED[2] / 20);
export const XP_MAX_GAME = XP_LAST * 3;        // 한 판 최대 경험치(1등)
export const COIN_PER_LV = 100;                // 레벨이 오를 때마다
export const COIN_SOLO = [50, 40, 30];         // 개인전 1·2·3등
export const COIN_SURVIVE = 20, COIN_OUT = 10; // 개인전 생존·탈락
export const COIN_TEAM_WIN = 40, COIN_TEAM_LOSE = 10;
export const COIN_BOX = { h: 10, g: 5, s: 3, b: 1 }, COIN_BOX_MAX = 100; // 상자 하트·거대 상자 금·은·동, 한 판 최대
// 맞힌 만큼 보상(12-27 jeong, 시험판부터): 맞힌 문제마다 경험치 20·코인 1, 3연속부터 경험치 +10, 5연속 +20·코인 +1, 10연속 +30·코인 +2. 게임의 RW_ 값과 같게
export const RW_XP = 20, RW_COIN = 1, RW_SX = [[10, 30], [5, 20], [3, 10]], RW_SC = [[10, 2], [5, 1]], RW_ROUNDS = 20;
const rwOf = s => [RW_XP + ((RW_SX.find(([n]) => s >= n) || [0, 0])[1]), RW_COIN + ((RW_SC.find(([n]) => s >= n) || [0, 0])[1])];
export const rwMaxFor = n => { let x = 0, c = 0; for (let s = 1; s <= Math.min(RW_ROUNDS, n); s++) { const [a, b] = rwOf(s); x += a; c += b; } return [x, c]; }; // n문제를 모두 연속으로 맞혔을 때가 가장 많아요
export const RESULT_GAP_SEC = 60;              // 판 결과는 60초에 한 번까지
// 폰(기기)에 있던 기록을 가입할 때 한 번 옮길 때의 한도(기기 값은 고칠 수 있어서)
// 계정 보관 기간: 마지막 접속 뒤 이 날수가 지나면 계정과 기록을 지워요. 바꿀 땐 여기 한 곳만(0이면 지우지 않아요. 지금은 시험이라 1년)
export const RETAIN_DAYS = 365;
export const IMPORT_MAX_LV = 10, IMPORT_MAX_COINS = 3000, IMPORT_MAX_ITEMS = 10;
