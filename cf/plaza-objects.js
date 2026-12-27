// 광장(로비 오픈월드)에 놓는 물건. 서버가 상태를 맡아서 모두에게 똑같이 보여요.
// 좌표는 광장 좌표(지금 로비 격자 칸: x 0~MAP_W-1, z 0~MAP_H-1). 오픈월드를 넓히면 MAP_W·MAP_H 와 얼음 자리만 바꾸면 돼요.
// - box(보물상자): BOX_N 개를 빈 곳에 무작위로 놓아요. 공격 3번에 열리고, 30초 뒤 다른 무작위 자리에 새로 생겨요. 코인은 주지 않아요.
// - ice(얼음 장애물): 정해진 자리. 올라탈 수 있고(높이는 화면이 정해요), 공격 3번이면 부서져요. 20초 뒤 같은 자리에 다시 생겨요.
// - ball(축구공): 1개, 무작위 자리. 몸으로 밀거나 스킬로 차면 굴러가고 벽·상자·얼음에 튕겨요. 광장이 비었다가 다시 켜지면 상자·공 자리를 새로 골라요.
export const MAP_W = 24, MAP_H = 14;
export const ICE = [{ x: 7, z: 4 }, { x: 16, z: 4 }, { x: 7, z: 9 }, { x: 16, z: 9 }, { x: 11, z: 2 }, { x: 12, z: 11 }];
export const BOX_N = 5;
export const GAP = 2;                          // 물건끼리 최소 이만큼(칸) 떨어뜨려 길을 막지 않게
export const HP = { box: 3, ice: 3 };          // 몇 번 맞으면 열리거나 부서지는지
export const BACK_SEC = { box: 30, ice: 20 };  // 열리거나 부서진 뒤 다시 생기기까지(초)
export const HIT_RANGE = 2;                    // 이 거리(칸) 안에서만 때릴 수 있어요(서버가 확인)
export const HIT_GAP_MS = 350;                 // 한 사람이 때리는 간격(이보다 빠른 건 버려요)
export const BALL = { r: 0.35, push: 4, kick: 9, kickRange: 1.6, touch: 0.8, drag: 1.6, stop: 0.15, bounce: 0.7, maxSpeed: 12, stuckMs: 1000 }; // 칸/초
export const ACTIONS = ['jump', 'push', 'kick', 'spit', 'skill', 'dash', 'shell', 'snow', 'dig', 'fly']; // 다른 사람에게 보여 줄 동작 이름
export const KICKS = ['push', 'kick', 'skill', 'dash']; // 공을 차는 동작
// 축구 골대: 왼쪽 끝(x=0)과 오른쪽 끝(x=MAP_W-1)의 가운데 4줄(z GOAL.z0~z1). 사람은 못 들어가고 공만 들어가요.
// 공이 골대 칸에 들어가면 골: 모두에게 알리고 GOAL.resetMs 뒤 가운데(가까운 빈칸)로 옮겨요. 점수·코인은 없어요.
export const GOAL = { z0: 5, z1: 8, resetMs: 1000 };
export const goalCell = (x, z) => (x === 0 || x === MAP_W - 1) && z >= GOAL.z0 && z <= GOAL.z1;
// 밀기 동작(KICKS)으로 차면 공이 떠올라 바라보는 쪽으로 1칸 넘어가요. 내려앉을 칸에 사람·물건이 있으면 그다음 빈칸(점프와 같아요).
export const LOB = { ms: 550 };
