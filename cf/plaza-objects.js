// 광장(로비 오픈월드)에 놓는 물건. 서버가 상태를 맡아서 모두에게 똑같이 보여요.
// 자리는 광장 좌표(지금 로비 격자 칸: x 0~23, z 0~13). 오픈월드를 넓히면 여기 자리만 바꾸면 돼요.
// - box(보물상자): 공격(밀기 등) 3번 맞으면 열려요. OPEN_SEC 뒤 다시 닫힌 상자로 생겨요. 코인은 주지 않아요.
// - ice(얼음 장애물): 올라탈 수 있고(높이는 화면이 정해요), 공격 3번이면 부서져요. BACK_SEC 뒤 다시 생겨요.
export const OBJS = [
  { k: 'box', x: 3, z: 2 }, { k: 'box', x: 20, z: 2 }, { k: 'box', x: 3, z: 11 }, { k: 'box', x: 20, z: 11 },
  { k: 'ice', x: 7, z: 4 }, { k: 'ice', x: 16, z: 4 }, { k: 'ice', x: 7, z: 9 }, { k: 'ice', x: 16, z: 9 }, { k: 'ice', x: 11, z: 2 }, { k: 'ice', x: 12, z: 11 },
];
export const HP = { box: 3, ice: 3 };          // 몇 번 맞으면 열리거나 부서지는지
export const BACK_SEC = { box: 30, ice: 20 };  // 열리거나 부서진 뒤 다시 생기기까지(초)
export const HIT_RANGE = 2;                    // 이 거리(칸) 안에서만 때릴 수 있어요(서버가 확인)
export const HIT_GAP_MS = 350;                 // 한 사람이 때리는 간격(이보다 빠른 건 버려요)
export const ACTIONS = ['jump', 'push', 'kick', 'spit', 'skill', 'dash', 'shell', 'snow', 'dig', 'fly']; // 다른 사람에게 보여 줄 동작 이름
