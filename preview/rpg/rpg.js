// 레츠고알파카: 알파카 모험 1단계(햇살 해변) 시험판. 게임(game.js)과 따로 돌아가요.
// jeong 12-27: 만들어 보고 괜찮다고 하면 나중에 게임에 합치기. 설계는 docs/rpg-design.md
// 그림은 새로 만들지 않아요(jeong 12-27). 지금 있는 모델·배경과 도형으로 만들고, 그림이 오면 ART 만 바꿔요.
(() => {
'use strict';
window.addEventListener('error', e => { const L = document.getElementById('load'); if (L && !L.classList.contains('hide')) L.textContent = '불러오다 멈췄어요: ' + (e.message || e); });
const $ = id => document.getElementById(id);
const ROOT = location.pathname.includes('/preview/rpg/') ? '../../' : '../';
const VER = '01-02-05'; // 화면 왼쪽 아래 작은 글자로도 보여요(폰에서 새 판인지 알 수 있게)
// 그림 주소: 'rpg/...' 그림은 이 페이지 폴더(rpg/) 안에 있어요. 예전에는 사이트 맨 위(ROOT)에서 찾아서 /rpg/art/... 가 없어 바닥·동굴 그림이 폰에서 안 나왔어요(12-28 고침)
const AP = u => /^rpg\//.test(u) ? u.slice(4) : ROOT + u;

// ---------- 그림 자리(아스트라 그림이 오면 여기만 바꿔요) ----------
// 파일은 저장소 rpg/art/ 에 넣고 'rpg/art/이름.png' 처럼 적어요. 네 방향 그림은 { f: 정면, l: 왼쪽 보는 옆, r: 오른쪽 보는 옆, b: 뒤 }.
// 비어 있으면(null) 지금처럼 도형·있는 모델로 그려요.
const ART = {
  field: null, // 지역 배경은 REGIONS[지역].bg
  caveBg: null, // 지역 그림은 REGIONS[지역].caveBg. 12-27 아스트라 그림(1672×941을 1280×720 jpg로 줄임). 가운데 제단 위에 스핑크스
  sphinx: null,
  crab: null,
  gateClosed: null,
  gateOpen: null,
  boulder: null,
  shop: null,
  board: null,
  pickup: { fan: null, conch: null, star: null, pearl: null },
  // 바닥 그림 4장(jeong이 아스트라로 뽑아 줄 이어 붙는 그림). 파일을 rpg/art/에 넣고 이름을 적으면 모래밭·길·풀밭·물가가 부드럽게 섞여요. 하나도 없으면 지금처럼 색으로
  ground: { sand: 'rpg/art/ground-sand.jpg', path: 'rpg/art/ground-path.jpg', grass: 'rpg/art/ground-grass.jpg', wet: 'rpg/art/ground-wet.jpg' }, // 12-28 아스트라 그림 4장(2048 → 폰용 512 jpg). 원본은 refs-rpg/ground-beach/
};

// ---------- 캐릭터와 상성 ----------
const SP = {
  alpaca: ['알파카', '🦙', '힘'], camel: ['낙타', '🐫', '힘'], kangaroo: ['캥거루', '🦘', '힘'], rabbit: ['토끼', '🐰', '힘'],
  turtle: ['거북이', '🐢', '단단'], penguin: ['펭귄', '🐧', '단단'], mole: ['두더지', '🐹', '단단'], lizard: ['도마뱀', '🦎', '단단'],
  cat: ['고양이', '🐱', '재주'], bichon: ['비숑', '🐶', '재주'], fox: ['여우', '🦊', '재주'], wolf: ['늑대', '🐺', '재주'], snake: ['뱀', '🐍', '재주'],
  bird: ['뱁새', '🐦', '날쌤'], squirrel: ['다람쥐', '🐿️', '날쌤'],
  sphinx: ['스핑크스 고양이', '🦁', '재주'], // 광화문까지 다 깨면 받는 선물 캐릭터(설계서 6번). 상점에서는 안 팔아요
};
const BEATS = { 힘: '단단', 단단: '재주', 재주: '날쌤', 날쌤: '힘' };
// 캐릭터마다 본게임(퀴즈)의 기술 두 개를 그대로: [기술1 이름, 기술2 이름, 기술1 종류, 기술2 종류]. 시간은 게임 값(기술1 3초마다, 마비·침묵 2초, 점프 1초)
const SKL = {
  alpaca: ['뒷발차기', '침뱉기', 'back', 'spit'], camel: ['뒷발차기', '침뱉기', 'back', 'spit'], cat: ['냥냥펀치', '하악질', 'front', 'hiss'],
  bichon: ['오줌싸기', '짖기', 'pee', 'bark'], bird: ['날개치기', '부리쪼기', 'wings', 'peck'], lizard: ['올라타기', '낼름', 'ride', 'lick'],
  mole: ['땅속으로', '나오기', 'burrow', 'emerge'], penguin: ['박치기', '눈사람', 'front', 'snowman'], fox: ['꼬리치기', '유혹하기', 'front', 'lure'],
  wolf: ['물어뜯기', '공포', 'front', 'fear'], rabbit: ['앞발차기', '박치기', 'front', 'bonk'], kangaroo: ['꼬리 발차기', '더블펀치', 'front2', 'punch'],
  snake: ['올라타기', '맹독감염', 'ride', 'poison'], sphinx: ['앞발 내려치기', '수수께끼', 'paw', 'riddle'], turtle: ['박치기', '등껍질 숨기', 'front', 'shell'], squirrel: ['점프 박치기', '귀여운 춤', 'hop', 'dance'],
};
// 기술2 데미지(12-28 jeong: 모든 캐릭터 기술에 데미지). 기술1 한 번(20~24)을 1로, 묶기·침묵이 같이 있는 기술은 조금 낮게. 상성이면 2배
const DMG_B = { spit: 0.6, hiss: 0.5, bark: 0.5, lick: 0.6, bonk: 0.8, fear: 0.5, dance: 0.5, lure: 0.6, riddle: 0.6, shell: 0.6, poison: 0.3, poiTick: 0.25, burrow: 0.5 };
const SK_T = { kick: 0.5, cc: 0.5, ban: 2, jump: 1, ride: 3, rideCd: 0.5, under: 3, shell: 3, shellCd: 0.5, poison: 5, snow: 10, pee: 12 };
const MH = { sphinx: 1.3, alpaca: 1.35, camel: 1.5, kangaroo: 1.4, turtle: 1.0, mole: 1.0, lizard: 0.95, snake: 1.1 };
const HEARTS = 5, HPM = HEARTS * 20; // 체력은 숫자로(하트 1개 = 20). 꽃게 체력 = clawHp × 20

// ---------- 숫자(설계서 기본값) ----------
const N = {
  dayCap: 600, clawHp: 3, clawCoin: [1, 2], shellRespawn: 40, clawRespawn: 30, boardMax: 3, boardReward: 30,
  qReward: [30, 40, 50], caveFirst: 100, caveAgain: 40, caveAgainGap: 3600, caveNeed: 5,
  readT: 3, ansT: 10, aCd: 0.8, bCd: 3, stunT: 2, speed: 5,
};
// ---------- 지역(라운드) ----------
// 순서(jeong 12-28 "묻지말고 알아서 다해"): 해변 → 사이버펑크 → 정글 → 사막 → 깊은 바다 → 수정 동굴 → 광화문. 퀴즈게임 경기장 배경(arena-*.jpg)을 바탕으로 만들어요.
// 지역마다: 몬스터 3종(보통 2 + 대장 1), 마을 사람 3(촌장·상점 주인·의뢰인), 줍는 물건 4, 길막이, 스핑크스 방, 보상 소품. 그림(프롬프트 zip v2)이 오기 전에는 있는 모델·도형으로 대신해요
// 스핑크스 문제 카테고리는 지역마다 하나(jeong 12-28). 스포츠 문제는 없어서 있는 카테고리로 정했어요
// 보상 소품: 게임 소품 78개 중 지역 느낌. [id, 이름, 묶음 그림, 칸, 칸 수]
const REGIONS = {
  beach: { deco: 'beach', name: '햇살 해변', short: '해변', cat: '상식', next: 'cyber', bg: 'arena-beach.jpg', caveBg: 'rpg/art/cave-interior.jpg', roomFloor: 'rpg/art/room-floor-beach.jpg', gate: 'cave', gateN: '피라미드', block: { n: '큰 바위', look: 'boulder' },
    chief: { n: '촌장 알파카', i: '🦙', sp: 'alpaca', tint: '#fff3bf' }, keeper: { n: '상점 주인 펠리컨', i: '🐦', sp: 'bird', tint: '#ffffff', s: 1.25 }, client: { n: '의뢰인 아기 물범', i: '🦭', sp: 'mole', tint: '#dee2e6' }, shopN: '해변 상점',
    mons: [{ k: 'crab', n: '꽃게', look: 'crab', hp: 60, coin: [1, 2], dmg: 18, n0: 6 }, { k: 'hermit', n: '소라게', look: 'hermit', hp: 80, coin: [2, 3], dmg: 20, n0: 3, spd: 0.85 }, { k: 'octo', n: '왕 문어', look: 'octo', hp: 360, coin: [15, 20], dmg: 28, boss: 1, s: 1 }],
    picks: { fan: ['부채 조개', 0xffa8c5, 2, 0.5, '🐚'], conch: ['소라', 0xffa94d, 3, 0.25, '🐌'], star: ['불가사리', 0xffd43b, 4, 0.18, '⭐'], pearl: ['진주조개', 0xf8f9fa, 8, 0.07, '🦪'] },
    land: '모래밭', quests: [
      { t: '부채 조개 5개 모아 오기', d: '모래밭에 있는 분홍 부채 조개 5개를 주워 와 주세요.', w: '모래밭 곳곳의 분홍 부채 조개' },
      { t: '꽃게·소라게 6마리 혼내 주기', d: '해변을 어지럽히는 꽃게와 소라게 6마리를 혼내 주세요. 둘 다 단단해서 힘 캐릭터가 2배로 세요.', w: '모래밭을 돌아다니는 꽃게·소라게' },
      { t: '왕 문어 혼내고 바위 밀기', d: '북쪽 동굴 입구를 막은 큰 바위를 대장 왕 문어가 지키고 있어요. 왕 문어를 혼낸 뒤 바위를 밀어 주세요. 바위는 힘 캐릭터만 밀 수 있어요.', w: '북쪽 동굴 입구 앞 큰 바위' }],
    items: [['g:beach:tiara', '조개 왕관', 'gear', 0, 0], ['g:beach:glasses', '불가사리 안경', 'gear', 0, 0], ['g:beach:lei', '꽃목걸이', 'gear', 0, 0], ['g:beach:shellhat', '소라 모자', 'gear', 0, 0], ['hm8', '파나마 밀짚모자', 'items/hats.jpg', 7, 30], ['hw3', '꽃무늬 띠 밀짚 썬캡', 'items/hats.jpg', 17, 30], ['hw8', '꽃 장식 밀짚 보터', 'items/hats.jpg', 22, 30], ['hw12', '챙 넓은 밀짚 모자', 'items/hats.jpg', 26, 30],
      ['hm4', '베이지 벙거지', 'items/hats.jpg', 3, 30], ['hw4', '하늘 잎무늬 벙거지', 'items/hats.jpg', 18, 30], ['gm9', '파란 거울 보잉 선글라스', 'items/glasses.jpg', 8, 33], ['gm13', '주황 스포츠 고글', 'items/glasses.jpg', 12, 33],
      ['gw4', '빨간 고양이눈 선글라스', 'items/glasses.jpg', 18, 33], ['tb4', '하늘 별 나비넥타이', 'items/ties.jpg', 3, 15]],
    col: { base: 0xe2bf7e, plaza: 0xebcf98, path: 0xecd09a, sea: 0x4dabf7, wet: 0xc9a466, foam: 0xffffff, sky: 0x9fdcff, mLand: '#e8c88a', mSea: '#74c0fc', mPlaza: '#f5e0b5', mGate: '#a07a4c' },
    room: null },
  cyber: { deco: 'city', name: '네온 사이버 시티', short: '사이버펑크', cat: '과학', next: 'jungle', bg: 'arena-cyber.jpg', caveBg: 'rpg/art/room-cyber.jpg', altarY: 0.37, ground: { sand: 'rpg/art/ground-cyber.jpg', path: 'rpg/art/path-cyber.jpg', tile: 8, ptile: 6 }, gate: 'dome', gateN: '사이버 신전', block: { n: '네온 화물 상자', look: 'crate' },
    chief: { n: '촌장 할머니 너구리', i: '🦝', sp: 'fox', tint: '#ced4da' }, keeper: { n: '상점 주인 햄스터', i: '🐹', sp: 'squirrel', tint: '#ffc078' }, client: { n: '의뢰인 부엉이 배달원', i: '🦉', sp: 'bird', tint: '#5c7cfa', s: 1.2 }, shopN: '네온 상점',
    mons: [{ k: 'drone', n: '꼬마 로봇 드론', look: 'drone', hp: 80, coin: [2, 3], dmg: 20, n0: 6 }, { k: 'bat', n: '해킹 박쥐 로봇', look: 'bat', hp: 60, coin: [2, 3], dmg: 22, n0: 4, fly: 1, spd: 1.25 }, { k: 'cleaner', n: '대장 청소 로봇', look: 'cleaner', hp: 420, coin: [18, 24], dmg: 30, boss: 1 }],
    picks: { battery: ['파란 배터리', 0x4dabf7, 3, 0.5, '🔋'], gear: ['금색 톱니바퀴', 0xfcc419, 4, 0.25, '⚙️'], orb: ['분홍 에너지 구슬', 0xff6bcb, 5, 0.18, '🔮'], chip: ['민트 칩', 0x38d9a9, 10, 0.07, '💾'] },
    land: '네온 거리', quests: [
      { t: '파란 배터리 5개 모아 오기', d: '거리 곳곳에 떨어진 파란 배터리 5개를 모아 와 주세요. 정전 난 가로등을 켜야 해요.', w: '네온 거리 곳곳의 파란 배터리' },
      { t: '드론·박쥐 로봇 6마리 멈추기', d: '고장 나서 심술을 부리는 꼬마 로봇 드론과 해킹 박쥐 로봇 6마리를 멈춰 주세요.', w: '거리를 돌아다니는 드론·박쥐 로봇' },
      { t: '청소 로봇 멈추고 화물 상자 밀기', d: '신전 문 앞을 네온 화물 상자가 막았고, 대장 청소 로봇이 지키고 있어요. 청소 로봇을 멈춘 뒤 상자를 밀어 주세요. 상자는 힘 캐릭터만 밀 수 있어요.', w: '북쪽 신전 문 앞 화물 상자' }],
    items: [['g:cyber:vr', 'VR 고글', 'gear', 0, 0], ['g:cyber:headset', '네온 헤드폰', 'gear', 0, 0], ['g:cyber:tie', '네온 넥타이', 'gear', 0, 0], ['g:cyber:pack', '로봇 가방', 'gear', 0, 0], ['gm11', '빛나는 미래 고글', 'items/glasses.jpg', 10, 33], ['gw18', '회색 고글 선글라스', 'items/glasses.jpg', 32, 33], ['gw16', '연보라 네모 안경', 'items/glasses.jpg', 30, 33], ['gw17', '연보라 팔각 안경', 'items/glasses.jpg', 31, 33],
      ['gw13', '은테 파란 거울 보잉', 'items/glasses.jpg', 27, 33], ['hm9', '검은 망사 야구모자', 'items/hats.jpg', 8, 30], ['hw2', '연보라 중절모', 'items/hats.jpg', 16, 30], ['hw10', '연보라 베레모', 'items/hats.jpg', 24, 30],
      ['tb13', '은하수 나비넥타이', 'items/ties.jpg', 12, 15], ['tb5', '보라 하트 나비넥타이', 'items/ties.jpg', 4, 15]],
    col: { base: 0x6d64b8, plaza: 0x8c84d6, path: 0x2b2f5e, sea: 0x3b2f7a, wet: 0x63e6be, foam: 0xff8cc6, sky: 0x8c9ad6, mLand: '#7d74c4', mSea: '#3b2f7a', mPlaza: '#a59ce0', mGate: '#4c3f91' },
    room: { floorA: '#3d3577', floorB: '#4a418f', seam: '#63e6be', mark: '#ff8cc6', rugA: '#ff8cc6', rugB: '#2b2f5e', edge: '#63e6be', gold: 0x63e6be, goldE: 0x0b4f3f, stone: 0x4c3f91, band: 0xff8cc6, flameO: 0x63e6be, flameI: 0xe6fcf5, spark: 0xff8cc6, ray: 0xc5f6fa, bg: 'arena-cyber.jpg' } },
  jungle: { deco: 'jungle', name: '초록 정글', short: '정글', cat: '수도', next: 'desert', bg: 'arena-jungle.jpg', caveBg: 'rpg/art/room-jungle.jpg', altarY: 0.31, ground: { sand: 'rpg/art/ground-jungle.jpg', path: 'rpg/art/path-jungle.jpg', tile: 8, ptile: 6 }, gate: 'ruin', gateN: '정글 유적', block: { n: '이끼 낀 통나무', look: 'log' },
    chief: { n: '촌장 할아버지 나무늘보', i: '🦥', sp: 'mole', tint: '#d9b38c' }, keeper: { n: '상점 주인 큰부리새', i: '🐦', sp: 'bird', tint: '#5c5f66', s: 1.25 }, client: { n: '의뢰인 아기 원숭이', i: '🐒', sp: 'squirrel', tint: '#c08a5a' }, shopN: '정글 상점',
    mons: [{ k: 'bush', n: '덤불 몬스터', look: 'bush', hp: 90, coin: [2, 3], dmg: 21, n0: 6, spd: 0.9 }, { k: 'shroom', n: '독버섯 병정', look: 'shroom', hp: 70, coin: [2, 4], dmg: 23, n0: 4, spd: 1.15 }, { k: 'gorilla', n: '덩굴 고릴라', look: 'gorilla', hp: 480, coin: [20, 26], dmg: 32, boss: 1 }],
    picks: { berry: ['빨간 열매 송이', 0xe03131, 3, 0.5, '🍒'], banana: ['노란 바나나 송이', 0xffd43b, 4, 0.25, '🍌'], bflower: ['파란 꽃', 0x4dabf7, 6, 0.18, '🌼'], mush: ['주황 버섯', 0xff922b, 12, 0.07, '🍄'] },
    land: '정글 숲', quests: [
      { t: '빨간 열매 송이 5개 모아 오기', d: '숲 곳곳에 열린 빨간 열매 송이 5개를 따 와 주세요. 마을 잔치에 쓸 거예요.', w: '정글 숲 곳곳의 빨간 열매 송이' },
      { t: '덤불 몬스터·독버섯 병정 6마리 혼내 주기', d: '길을 막고 심술부리는 덤불 몬스터와 독버섯 병정 6마리를 혼내 주세요.', w: '숲을 돌아다니는 덤불 몬스터·독버섯 병정' },
      { t: '덩굴 고릴라 혼내고 통나무 밀기', d: '유적 문 앞을 이끼 낀 통나무가 막았고, 대장 덩굴 고릴라가 지키고 있어요. 고릴라를 혼낸 뒤 통나무를 밀어 주세요. 통나무는 힘 캐릭터만 밀 수 있어요.', w: '북쪽 유적 문 앞 통나무' }],
    items: [['g:jungle:safari', '탐험가 모자', 'gear', 0, 0], ['g:jungle:vineglass', '덩굴 안경', 'gear', 0, 0], ['g:jungle:lei', '정글 꽃목걸이', 'gear', 0, 0], ['g:jungle:banana', '바나나 모자', 'gear', 0, 0], ['hm2', '갈색 중절모', 'items/hats.jpg', 1, 30], ['hm6', '가죽 카우보이 모자', 'items/hats.jpg', 5, 30], ['hm7', '체크 헌팅캡', 'items/hats.jpg', 6, 30], ['hw14', '깃털 장식 모자', 'items/hats.jpg', 28, 30],
      ['hw1', '민트 꽃무늬 야구모자', 'items/hats.jpg', 15, 30], ['gm6', '호피 동그란 선글라스', 'items/glasses.jpg', 5, 33], ['gw5', '호피 큰 동그란 선글라스', 'items/glasses.jpg', 19, 33], ['tb3', '초록 체크 나비넥타이', 'items/ties.jpg', 2, 15],
      ['tb8', '데이지 나비넥타이', 'items/ties.jpg', 7, 15], ['tb10', '초록 벨벳 금 매듭 나비넥타이', 'items/ties.jpg', 9, 15]],
    col: { base: 0x5c9e4a, plaza: 0xa47e52, path: 0x8a6a45, sea: 0x38b2ac, wet: 0x4a7a3a, foam: 0xd3f9d8, sky: 0xa9d98a, mLand: '#6aae57', mSea: '#38b2ac', mPlaza: '#b08a5c', mGate: '#7d8a7a' },
    room: { floorA: '#7d8a7a', floorB: '#6c7a69', seam: '#4f6b3f', mark: '#e03131', rugA: '#2f9e44', rugB: '#a47e52', edge: '#4f6b3f', gold: 0x94d82d, goldE: 0x1f4010, stone: 0x8d978b, band: 0x2f9e44, flameO: 0xff922b, flameI: 0xfff3bf, spark: 0xc0eb75, ray: 0xd8f5a2, bg: 'arena-jungle.jpg' } },
  desert: { deco: 'desert', name: '노을 사막', short: '사막', cat: '역사', next: 'sea', bg: 'arena-desert.jpg', caveBg: 'rpg/art/room-desert.jpg', altarY: 0.32, ground: { sand: 'rpg/art/ground-desert.jpg', path: 'rpg/art/path-desert.jpg', tile: 9, ptile: 5 }, gate: 'pyramid', gateN: '모래 피라미드', block: { n: '사암 덩어리', look: 'sandstone' },
    chief: { n: '촌장 할머니 미어캣', i: '🐿️', sp: 'squirrel', tint: '#f1d3a0' }, keeper: { n: '상점 주인 아르마딜로', i: '🐢', sp: 'turtle', tint: '#d8b48a' }, client: { n: '의뢰인 타조', i: '🐦', sp: 'bird', tint: '#ced4da', s: 1.45 }, shopN: '사막 시장',
    mons: [{ k: 'scorp', n: '꼬마 전갈', look: 'scorp', hp: 100, coin: [3, 4], dmg: 23, n0: 6 }, { k: 'ghost', n: '모래 유령', look: 'ghost', hp: 80, coin: [3, 4], dmg: 24, n0: 4, fly: 1, spd: 1.2 }, { k: 'hippo', n: '붕대 하마', look: 'hippo', hp: 540, coin: [22, 28], dmg: 34, boss: 1 }],
    picks: { rose: ['모래 장미 보석', 0xe8a598, 3, 0.5, '🌹'], cfruit: ['분홍 선인장 열매', 0xf06595, 4, 0.25, '🌵'], gpot: ['금색 항아리', 0xfcc419, 7, 0.18, '🏺'], sgem: ['하늘색 보석', 0x74c0fc, 14, 0.07, '💎'] },
    land: '모래 언덕', quests: [
      { t: '모래 장미 보석 5개 모아 오기', d: '모래밭에 반짝이는 모래 장미 보석 5개를 모아 와 주세요. 시장에 걸 장식이에요.', w: '모래 언덕 곳곳의 모래 장미 보석' },
      { t: '꼬마 전갈·모래 유령 6마리 혼내 주기', d: '시장 길을 어지럽히는 꼬마 전갈과 모래 유령 6마리를 혼내 주세요.', w: '모래 언덕을 돌아다니는 꼬마 전갈·모래 유령' },
      { t: '붕대 하마 혼내고 사암 덩어리 밀기', d: '피라미드 문 앞을 사암 덩어리가 막았고, 대장 붕대 하마가 지키고 있어요. 하마를 혼낸 뒤 덩어리를 밀어 주세요. 사암은 힘 캐릭터만 밀 수 있어요.', w: '북쪽 피라미드 문 앞 사암 덩어리' }],
    items: [['g:desert:nemes', '파라오 두건', 'gear', 0, 0], ['g:desert:goggles', '모래 고글', 'gear', 0, 0], ['g:desert:scarf', '사막 스카프', 'gear', 0, 0], ['g:desert:scarab', '풍뎅이 목걸이', 'gear', 0, 0], ['g:desert:straw', '사막 밀짚모자', 'gear', 0, 0], ['hm15', '파스텔 터번', 'items/hats.jpg', 14, 30], ['hw11', '민트 물결 터번', 'items/hats.jpg', 25, 30], ['hm3', '하얀 썬캡', 'items/hats.jpg', 2, 30], ['gm1', '금테 보잉 선글라스', 'items/glasses.jpg', 0, 33],
      ['gw6', '금테 갈색 보잉 선글라스', 'items/glasses.jpg', 20, 33], ['gw2', '금빛 동그란 안경', 'items/glasses.jpg', 16, 33], ['gw15', '노란 렌즈 안경', 'items/glasses.jpg', 29, 33], ['tb2', '노란 물방울 나비넥타이', 'items/ties.jpg', 1, 15],
      ['tb12', '주황 물방울 나비넥타이', 'items/ties.jpg', 11, 15], ['tb6', '갈색 체크 나비넥타이', 'items/ties.jpg', 5, 15]],
    col: { base: 0xf0b176, plaza: 0xc9784a, path: 0xc46a3c, sea: 0xe9a35f, wet: 0xdc9a5c, foam: 0xf5c89a, sky: 0xf4b19a, mLand: '#f0b176', mSea: '#e09a58', mPlaza: '#c9784a', mGate: '#d9925b' },
    room: { bg: 'arena-desert.jpg' } },
  sea: { deco: 'sea', name: '깊은 바다', short: '깊은 바다', cat: '영화', next: 'cave', bg: 'arena-sea.jpg', caveBg: 'rpg/art/room-sea.jpg', altarY: 0.37, ground: { sand: 'rpg/art/ground-sea.jpg', path: 'rpg/art/path-sea.jpg', tile: 8, ptile: 6 }, gate: 'coral', gateN: '바닷속 신전', block: { n: '따개비 닻돌', look: 'anchor' },
    chief: { n: '촌장 할아버지 듀공', i: '🦭', sp: 'penguin', tint: '#a5b4c8' }, keeper: { n: '상점 주인 문어', i: '🐙', sp: 'cat', tint: '#b197fc' }, client: { n: '의뢰인 해마 우체부', i: '🐴', sp: 'lizard', tint: '#ffe066' }, shopN: '소라 상점',
    mons: [{ k: 'puffer', n: '가시 복어', look: 'puffer', hp: 110, coin: [3, 5], dmg: 25, n0: 6, fly: 1, spd: 0.9 }, { k: 'jelly', n: '전기 해파리', look: 'jelly', hp: 90, coin: [3, 5], dmg: 27, n0: 4, fly: 1, spd: 1.1 }, { k: 'shark', n: '해적 상어', look: 'shark', hp: 600, coin: [24, 30], dmg: 36, boss: 1 }],
    picks: { wpearl: ['흰 진주', 0xf8f9fa, 4, 0.5, '🫧'], coral: ['빨간 산호 가지', 0xe03131, 5, 0.25, '🪸'], kelp: ['빛나는 해초', 0x63e6be, 8, 0.18, '🌿'], ostar: ['주황 불가사리', 0xff922b, 15, 0.07, '⭐'] },
    land: '바다 밑', quests: [
      { t: '흰 진주 5개 모아 오기', d: '바다 밑 모래에 떨어진 흰 진주 5개를 모아 와 주세요. 촌장님 조끼 단추를 달 거예요.', w: '바다 밑 곳곳의 흰 진주' },
      { t: '가시 복어·전기 해파리 6마리 혼내 주기', d: '마을 둘레를 떠다니며 심술부리는 가시 복어와 전기 해파리 6마리를 혼내 주세요.', w: '바다 밑을 떠다니는 가시 복어·전기 해파리' },
      { t: '해적 상어 혼내고 닻돌 밀기', d: '신전 문 앞을 따개비 붙은 닻돌이 막았고, 대장 해적 상어가 지키고 있어요. 상어를 혼낸 뒤 닻돌을 밀어 주세요. 닻돌은 힘 캐릭터만 밀 수 있어요.', w: '북쪽 신전 문 앞 닻돌' }],
    items: [['g:sea:coraltiara', '산호 티아라', 'gear', 0, 0], ['g:sea:divehelm', '잠수 헬멧', 'gear', 0, 0], ['g:sea:goggle', '물안경', 'gear', 0, 0], ['g:sea:pearls', '진주 목걸이', 'gear', 0, 0], ['hw15', '하늘 레이스 보닛', 'items/hats.jpg', 29, 30], ['hm1', '남색 야구모자', 'items/hats.jpg', 0, 30], ['hw9', '파스텔 물결 야구모자', 'items/hats.jpg', 23, 30], ['hm11', '검은 중산모', 'items/hats.jpg', 10, 30],
      ['gw11', '둥근 반테 선글라스', 'items/glasses.jpg', 25, 33], ['gm3', '동그란 금속테 안경', 'items/glasses.jpg', 2, 33], ['gw1', '투명 둥근 뿔테 안경', 'items/glasses.jpg', 15, 33], ['tb7', '남색 줄무늬 나비넥타이', 'items/ties.jpg', 6, 15],
      ['tb11', '검정 진주 나비넥타이', 'items/ties.jpg', 10, 15], ['tb14', '빨강 하양 사선 나비넥타이', 'items/ties.jpg', 13, 15]],
    col: { base: 0x7fd1c4, plaza: 0x9ad8e8, path: 0xf3a9c0, sea: 0x1864ab, wet: 0x4fb0b0, foam: 0xc5f6fa, sky: 0x52ced7, mLand: '#7fd1c4', mSea: '#1864ab', mPlaza: '#9ad8e8', mGate: '#3b5bdb' },
    room: { floorA: '#3b6e9e', floorB: '#33618c', seam: '#63e6be', mark: '#ff8787', rugA: '#ff8787', rugB: '#1c4f7c', edge: '#63e6be', gold: 0x63e6be, goldE: 0x0b4f3f, stone: 0x4c6ef5, band: 0xff8787, flameO: 0x63e6be, flameI: 0xe6fcf5, spark: 0xc5f6fa, ray: 0xc5f6fa, bg: 'arena-sea.jpg' } },
  cave: { deco: 'crystal', name: '수정 동굴', short: '수정 동굴', cat: '음악', next: 'gate', bg: 'arena-cave.jpg', caveBg: 'rpg/art/room-crystal.jpg', altarY: 0.35, ground: { sand: 'rpg/art/ground-crystal.jpg', path: 'rpg/art/path-crystal.jpg', tile: 9, ptile: 5 }, gate: 'crystal', gateN: '수정 신전', block: { n: '수정 박힌 바위', look: 'crock' },
    chief: { n: '촌장 할아버지 오소리', i: '🦡', sp: 'wolf', tint: '#dee2e6' }, keeper: { n: '상점 주인 판다 광부', i: '🐼', sp: 'bichon', tint: '#ffffff' }, client: { n: '의뢰인 반딧불이', i: '🪲', sp: 'bird', tint: '#ffe066' }, shopN: '광산 상점',
    mons: [{ k: 'hedge', n: '수정 고슴도치', look: 'hedge', hp: 120, coin: [4, 5], dmg: 27, n0: 6 }, { k: 'cbat', n: '동굴 박쥐', look: 'cbat', hp: 95, coin: [4, 5], dmg: 28, n0: 4, fly: 1, spd: 1.3 }, { k: 'golem', n: '수정 골렘', look: 'golem', hp: 660, coin: [26, 32], dmg: 38, boss: 1 }],
    picks: { pcrys: ['보라 수정', 0x9775fa, 4, 0.5, '💜'], scrys: ['하늘색 수정', 0x74c0fc, 6, 0.25, '💎'], gmush: ['빛나는 주황 버섯', 0xff922b, 9, 0.18, '🍄'], gold: ['금 원석', 0xfcc419, 16, 0.07, '🪙'] },
    land: '동굴 바닥', quests: [
      { t: '보라 수정 5개 모아 오기', d: '동굴 바닥에 떨어진 보라 수정 5개를 모아 와 주세요. 등불에 넣을 거예요.', w: '동굴 곳곳의 보라 수정' },
      { t: '수정 고슴도치·동굴 박쥐 6마리 혼내 주기', d: '광산 길을 어지럽히는 수정 고슴도치와 동굴 박쥐 6마리를 혼내 주세요.', w: '동굴을 돌아다니는 수정 고슴도치·동굴 박쥐' },
      { t: '수정 골렘 혼내고 바위 밀기', d: '신전 문 앞을 수정 박힌 바위가 막았고, 대장 수정 골렘이 지키고 있어요. 골렘을 혼낸 뒤 바위를 밀어 주세요. 바위는 힘 캐릭터만 밀 수 있어요.', w: '북쪽 신전 문 앞 수정 박힌 바위' }],
    items: [['g:crystal:miner', '광부 헬멧', 'gear', 0, 0], ['g:crystal:gemglass', '수정 안경', 'gear', 0, 0], ['g:crystal:gemneck', '수정 목걸이', 'gear', 0, 0], ['g:crystal:mushcap', '버섯 모자', 'gear', 0, 0], ['hm5', '회색 꽈배기 털모자', 'items/hats.jpg', 4, 30], ['hw5', '노란 털모자', 'items/hats.jpg', 19, 30], ['hm13', '체크 털 귀덮개 모자', 'items/hats.jpg', 12, 30], ['hw13', '베이지 체크 털 귀덮개 모자', 'items/hats.jpg', 27, 30],
      ['hw6', '연보라 클로슈', 'items/hats.jpg', 20, 30], ['gm4', '까만 둥근 뿔테 안경', 'items/glasses.jpg', 3, 33], ['gw12', '장밋빛 동그란 안경', 'items/glasses.jpg', 26, 33], ['gm7', '까만 반테 안경', 'items/glasses.jpg', 6, 33],
      ['tb15', '무지개 나비넥타이', 'items/ties.jpg', 14, 15], ['tb1', '빨간 벨벳 나비넥타이', 'items/ties.jpg', 0, 15]],
    col: { base: 0x4c3f7a, plaza: 0xb197fc, path: 0xb197fc, sea: 0x1b1640, wet: 0x3b2f6b, foam: 0x74c0fc, sky: 0x6f6796, mLand: '#5a4b8a', mSea: '#1b1640', mPlaza: '#b197fc', mGate: '#6741d9' },
    room: { floorA: '#4c3f7a', floorB: '#5a4b8a', seam: '#74c0fc', mark: '#b197fc', rugA: '#9775fa', rugB: '#2b2045', edge: '#74c0fc', gold: 0x74c0fc, goldE: 0x0b3a66, stone: 0x6741d9, band: 0xb197fc, flameO: 0xff922b, flameI: 0xfff3bf, spark: 0xd0bfff, ray: 0xd0ebff, bg: 'arena-cave.jpg' } },
  gate: { deco: 'palace', name: '광화문', short: '광화문', cat: '속담·사자성어', next: null, last: 1, bg: 'arena-gate.jpg', caveBg: 'rpg/art/room-gate.jpg', altarY: 0.3, ground: { sand: 'rpg/art/ground-gate.jpg', path: 'rpg/art/path-gate.jpg', tile: 8, ptile: 5 }, gate: 'palace', gateN: '궁궐 문', block: { n: '큰 전통 북', look: 'drum' },
    chief: { n: '촌장 할아버지 호랑이', i: '🐯', sp: 'cat', tint: '#ffc078' }, keeper: { n: '상점 주인 까치', i: '🐦', sp: 'penguin', tint: '#ffffff' }, client: { n: '의뢰인 두루미 선비', i: '🕊️', sp: 'bird', tint: '#ffffff', s: 1.4 }, shopN: '한옥 가게',
    mons: [{ k: 'wisp', n: '꼬마 도깨비불', look: 'wisp', hp: 110, coin: [4, 6], dmg: 29, n0: 4, fly: 1, spd: 1.3 }, { k: 'goblin', n: '장난꾸러기 도깨비', look: 'goblin', hp: 140, coin: [4, 6], dmg: 30, n0: 6 }, { k: 'haetae', n: '돌 해태 대장', look: 'haetae', hp: 720, coin: [30, 36], dmg: 40, boss: 1 }],
    picks: { pouch: ['복주머니', 0xe64980, 5, 0.5, '👛'], yeop: ['금색 엽전', 0xfcc419, 6, 0.25, '🪙'], pine: ['솔방울', 0x8a5a2b, 9, 0.18, '🌰'], mugung: ['분홍 무궁화', 0xf783ac, 18, 0.07, '🌸'] },
    land: '궁궐 마당', quests: [
      { t: '복주머니 5개 모아 오기', d: '마당 곳곳에 떨어진 복주머니 5개를 모아 와 주세요. 잔치 날 아이들에게 나눠 줄 거예요.', w: '궁궐 마당 곳곳의 복주머니' },
      { t: '도깨비·도깨비불 6마리 혼내 주기', d: '마당에서 장난치는 장난꾸러기 도깨비와 꼬마 도깨비불 6마리를 혼내 주세요.', w: '궁궐 마당을 돌아다니는 도깨비·도깨비불' },
      { t: '돌 해태 대장 혼내고 북 밀기', d: '궁궐 문 앞을 큰 전통 북이 막았고, 돌 해태 대장이 지키고 있어요. 해태를 혼낸 뒤 북을 밀어 주세요. 북은 힘 캐릭터만 밀 수 있어요.', w: '북쪽 궁궐 문 앞 큰 북' }],
    items: [['g:palace:gat', '선비 갓', 'gear', 0, 0], ['g:palace:roundglass', '금테 동그란 안경', 'gear', 0, 0], ['g:palace:norigae', '노리개', 'gear', 0, 0], ['g:palace:crown', '금관', 'gear', 0, 0], ['hm14', '검은 실크 높은 모자', 'items/hats.jpg', 13, 30], ['hm10', '검은 베레모', 'items/hats.jpg', 9, 30], ['hw7', '체크 베일 필박스', 'items/hats.jpg', 21, 30], ['gm2', '까만 뿔테 선글라스', 'items/glasses.jpg', 1, 33],
      ['gm5', '까만 네모 뿔테 안경', 'items/glasses.jpg', 4, 33], ['gw3', '까만 두꺼운 네모 안경', 'items/glasses.jpg', 17, 33], ['gw7', '금테 회색 보잉 선글라스', 'items/glasses.jpg', 21, 33], ['gm8', '가는 네모 선글라스', 'items/glasses.jpg', 7, 33],
      ['gw10', '까만 반테 선글라스', 'items/glasses.jpg', 24, 33], ['tb9', '딸기 나비넥타이', 'items/ties.jpg', 8, 15]],
    col: { base: 0x6fa95a, plaza: 0xc9ccd1, path: 0xefe2c4, sea: 0x4dabf7, wet: 0x5c8f4a, foam: 0xd0ebff, sky: 0x8cc9f4, mLand: '#7cb864', mSea: '#4dabf7', mPlaza: '#c9ccd1', mGate: '#c92a2a' },
    room: { floorA: '#b9b2a4', floorB: '#a8a091', seam: '#7d7566', mark: '#c92a2a', rugA: '#c92a2a', rugB: '#1c3faa', edge: '#fcc419', gold: 0xfcc419, goldE: 0x4a3500, stone: 0xc92a2a, band: 0x2f9e44, flameO: 0xff922b, flameI: 0xfff3bf, spark: 0xffe066, ray: 0xfff3bf, bg: 'arena-gate.jpg' } },
};
// 처음 깨는 보상 액세서리(12-28 jeong 그림, 3D 작업의 clear/ 모델). 임시로 주던 소품은 받은 사람에게 그대로 남아요
const CLEAR_IT = { beach: ['wavetie', '파도 넥타이'], cyber: ['neonshades', '네온 선글라스'], jungle: ['leafglasses', '나뭇잎 안경'], desert: ['pharaohcap', '파라오 모자'], sea: ['captainhat', '바다 선장 모자'], cave: ['crystalshades', '수정 선글라스'] };
for (const r in CLEAR_IT) if (REGIONS[r]) REGIONS[r].items.unshift(['g:clear:' + CLEAR_IT[r][0], CLEAR_IT[r][1], 'gear', 0, 0]);
const REG_ORDER = ['beach', 'cyber', 'jungle', 'desert', 'sea', 'cave', 'gate'];
const REG_SOON = { jungle: '초록 정글', desert: '노을 사막', sea: '깊은 바다', cave: '수정 동굴', gate: '광화문' };
const PALL = {}; for (const r in REGIONS) Object.assign(PALL, REGIONS[r].picks); // 다른 지역 물건도 어느 상점에서나 팔 수 있어요
// ---------- 저장(이 기기에만, 게임과 다른 칸) ----------
const LS = 'alpacaRPG.v1';
const today = () => { const d = new Date(Date.now() + 9 * 3600e3); return d.toISOString().slice(0, 10); };
let S = {};
try { S = JSON.parse(localStorage.getItem(LS)) || {}; } catch (e) { S = {}; }
S = Object.assign({ pots: { hp: 2, mp: 2 }, party: [], coins: 0, bag: { fan: 0, conch: 0, star: 0, pearl: 0 }, bd: { day: '', done: 0, cur: null, n: 0 }, qi: 0, qa: 0, qShell: 0, qKill: 0, boulder: 0, caveClear: 0, caveLast: 0, items: [], reg: 'beach', unlock: ['beach'], rs: {}, qBoss: 0, day: '', dayCoins: 0 }, S);
// 지역별 진행: 지금 지역의 진행은 S에 바로 있고, 다른 지역 진행은 S.rs[지역]에 보관해요. 지역을 옮기면 바꿔 넣고 페이지를 다시 읽어 그 지역을 새로 지어요
const RS_KEYS = ['qi', 'qa', 'qShell', 'qKill', 'qBoss', 'boulder', 'caveClear', 'caveLast', 'key', 'doorOpen', 'keyDrop'];
const RS0 = { qi: 0, qa: 0, qShell: 0, qKill: 0, qBoss: 0, boulder: 0, caveClear: 0, caveLast: 0, key: 0, doorOpen: 0, keyDrop: null };
function regSwap(to) { const o = {}; for (const k of RS_KEYS) o[k] = S[k]; S.rs[S.reg] = o; Object.assign(S, RS0, S.rs[to] || {}); S.reg = to; if (!S.unlock.includes(to)) S.unlock.push(to); }
try { const q = new URLSearchParams(location.search).get('reg'); if (q && REGIONS[q] && location.pathname.includes('/preview/')) { if (q !== S.reg) regSwap(q); history.replaceState(null, '', location.pathname); } } catch (e) {} // 시험 페이지에서만: ?reg=cyber 로 바로 그 지역
if (!REGIONS[S.reg]) S.reg = 'beach';
const REG = REGIONS[S.reg], PICK = {}, PICK_I = {}; for (const k in REG.picks) { PICK[k] = REG.picks[k]; PICK_I[k] = REG.picks[k][4]; }
const PK = Object.keys(PICK)[0], QUESTS = REG.quests, MON = REG.mons, BOSS = MON.find(m => m.boss);
for (const k in PALL) if (S.bag[k] == null) S.bag[k] = 0;
const pkI = k => (PALL[k] || [])[4] || '📦';
function travel(to) { if (!REGIONS[to]) return; regSwap(to); save(); $('load').classList.remove('hide'); $('load').textContent = REGIONS[to].name + '(으)로 가는 중…'; // 01-02: 계정에 저장이 끝난 뒤에 다시 읽어요(전에는 저장 전에 다시 읽어서 서버의 옛 지역으로 돌아갔어요)
  const go = () => { try { sessionStorage.setItem('rpgNoPick', '1'); } catch (e) {} (window.__reload || (() => location.reload()))(); }; Promise.race([ON.on ? srvFlush() : Promise.resolve(), new Promise(r => setTimeout(r, 5000))]).then(() => setTimeout(go, 300)); }
const bagN = () => Object.values(S.bag).reduce((a, b) => a + b, 0);
const saveLocal = () => { try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) {} };
const save = () => { if (ON.on) { S._dirty = 1; S._at = Date.now(); } saveLocal(); if (ON.on) srvSave(); }; // _dirty: 계정에 아직 안 올라간 기록이 이 폰에 있어요
const LOCAL_K = new Set(['_dirty', '_ver']), SRV_OWN = new Set(['coins', 'pots', 'items', 'giftPen', 'gift', 'day', 'dayCoins']);
// ---------- 계정 저장·한 지갑(12-28 jeong "서버에 더해줘"): 로그인했으면 코인은 퀴즈와 한 지갑, 진행·물약·보상은 계정에. 금액은 서버가 정해요 ----------
const ON = { on: false, ver: 0, busy: 0, t: null, again: 0 };
const TOKK = 'alpacaOX.tok' + (/\/preview\//.test(location.pathname) ? 'p' : '');
async function api(path, body) {
  try { if (QH && QH.acct) return await QH.acct(path, body ? 'POST' : 'GET', body); } catch (e) {}
  let tok = ''; try { tok = localStorage.getItem(TOKK) || ''; } catch (e) {} if (!tok || !/\.workers\.dev$/.test(location.hostname)) return { error: 'login' }; // 로비 밖(시험 페이지 바로)은 같은 로그인으로
  try { const r = await fetch(location.origin + '/api/' + path, { method: body ? 'POST' : 'GET', keepalive: !!body, headers: { 'content-type': 'application/json', authorization: 'Bearer ' + tok }, body: body ? JSON.stringify(body) : undefined }); const j = await r.json().catch(() => ({})); return r.ok && !j.error ? j : Object.assign({ error: j.error || 'http' + r.status }, j); } catch (e) { return { error: 'net' }; }
}
function applySrv(v) { // 서버 기록이 기준이에요
  if (v.data && typeof v.data === 'object') for (const k of Object.keys(v.data)) if (!LOCAL_K.has(k)) S[k] = v.data[k];
  if (typeof v.coins === 'number') S.coins = v.coins; if (v.own) { S.pots = Object.assign({ hp: 0, mp: 0 }, v.own.pots); S.items = (v.own.items || []).slice(); S.giftPen = v.own.giftPen ? 1 : 0; S.gift = v.own.gift ? 1 : 0; }
  if (typeof v.earned === 'number') { S.day = today(); S.dayCoins = v.earned; } if (typeof v.ver === 'number') ON.ver = v.ver; S._ver = ON.ver; S._dirty = 0; saveLocal();
}
async function srvFlush() { // 기다리던 저장을 지금 올리고 끝날 때까지 기다려요
  clearTimeout(ON.t); ON.pend = 0; for (let i = 0; i < 60 && ON.busy; i++) await new Promise(r => setTimeout(r, 100)); if (S._dirty) await srvSave(true);
}
addEventListener('pagehide', () => { if (ON.on && S._dirty) srvSave(true); }); addEventListener('visibilitychange', () => { if (document.hidden && ON.on && S._dirty) srvSave(true); });
async function onlineInit() {
  let v = await api('rpg'); if (!v || v.error) return; // 로그인 안 했으면 지금처럼 이 폰에만
  if (!v.imported) { // 처음 한 번: 이 폰의 모험 기록을 계정으로(코인은 3,000까지)
    const d = {}; for (const k in S) d[k] = S[k];
    const w = await api('rpg/import', { data: d, coins: S.coins, pots: S.pots, items: S.items, giftPen: S.giftPen, gift: S.gift });
    if (w && !w.error) { v = w; ON.moved = w.got || 0; } else if (w && w.error === 'imported') v = await api('rpg'); else return;
    if (!v || v.error) return;
  }
  ON.on = true; const loc = S._dirty && (S._ver === v.ver || (S._at || 0) > ((v.data && v.data._at) || 0)) ? Object.assign({}, S) : null; applySrv(v); // 01-02: 이 폰에 계정보다 새 기록이 있으면(저장 전에 닫혔을 때) 그것을 살려서 올려요
  if (loc) { for (const k of Object.keys(loc)) if (!SRV_OWN.has(k) && !LOCAL_K.has(k)) S[k] = loc[k]; S._dirty = 1; saveLocal(); srvFlush(); }
  const rk = Object.keys(REGIONS).find(k => REGIONS[k] === REG); if (S.reg !== rk && REGIONS[S.reg] && !sessionStorage.getItem('rpgSrvRe')) { sessionStorage.setItem('rpgSrvRe', '1'); if (sessionStorage.getItem('rpgNoPick') !== '1' && QH) sessionStorage.setItem('rpgNoPick', '0'); location.reload(); await new Promise(() => {}); } // 계정 기록이 다른 지역이면 그 지역으로 다시 읽어요
  try { sessionStorage.removeItem('rpgSrvRe'); } catch (e) {}
}
function srvSave(now) {
  clearTimeout(ON.t); const go = async () => {
    ON.pend = 0; if (ON.busy) { ON.again = 1; return; } ON.busy = 1; let r;
    for (let n = 0; n < 2; n++) { const d = {}; for (const k in S) if (!LOCAL_K.has(k)) d[k] = S[k]; r = await api('rpg/save', { ver: ON.ver, data: d, pots: S.pots }); // 01-02: 계정 기록보다 이 폰 기록이 나중 것이면 한 번 더 올려요
      if (r && r.conflict && typeof r.ver === 'number' && (S._at || 0) > ((r.data && r.data._at) || 0)) { ON.ver = r.ver; continue; } break; }
    ON.busy = 0;
    if (r && r.conflict) { applySrv(r); toast('다른 기기에서 한 모험 기록으로 맞췄어요', 1.6); hud(); potHud(); } else if (r && typeof r.ver === 'number') { ON.ver = S._ver = r.ver; if (!ON.pend && !ON.again) S._dirty = 0; saveLocal(); }
    if (ON.again) { ON.again = 0; srvSave(); }
  };
  if (now) return go(); ON.pend = 1; ON.t = setTimeout(go, 1500);
}
function srvEarn(b) { if (!ON.on) return; api('rpg/earn', b).then(r => { if (!r || r.error) return; if (typeof r.coins === 'number') S.coins = r.coins; if (typeof r.earned === 'number') S.dayCoins = r.earned; saveLocal(); hud(); }); }
function srvSpend(b) { if (!ON.on) return; api('rpg/spend', b).then(r => { if (r && typeof r.coins === 'number') { S.coins = r.coins; saveLocal(); hud(); } }); }
// ---------- 퀴즈 게임 로비에서 왔을 때(12-28 jeong: 로비 연동). 퀴즈 기록은 읽기만 하고 고치지 않아요 ----------
const QH = (() => { try { return window.parent !== window && window.parent.__oxRpgHost ? window.parent.__oxRpgHost : null; } catch (e) { return null; } })(); // 로비 화면 안에 떠 있을 때만
const QI = (() => { try { if (QH) return QH.info(); const P = (JSON.parse(localStorage.getItem('alpacaOX.v1')) || {}).profile; if (!P) return { name: '', own: [] }; return { name: String(P.name || '').trim(), sp: P.sp || 'alpaca', rep: P.rep && P.rep.sp ? P.rep.sp : P.sp || 'alpaca', own: Array.isArray(P.ownSp) ? P.ownSp : ['alpaca'], hat: P.hat, gl: P.gl, ti: P.ti }; } catch (e) { return { name: '', own: [] }; } })();
const qiName = () => String(QI.name || '').slice(0, 14);
async function toLobby() { saveLocal(); if (ON.on) { try { await Promise.race([srvSave(true), new Promise(r => setTimeout(r, 2500))]); } catch (e) {} } try { if (QH) { QH.back(); return; } } catch (e) {} location.href = '../'; }
function addCoin(n, grind, srv) { // srv: 서버에 알릴 보상 종류(퀘스트·첫 클리어·의뢰판). 없으면 노가다 코인
  if (grind) { if (S.day !== today()) { S.day = today(); S.dayCoins = 0; } const left = Math.max(0, N.dayCap - S.dayCoins); n = Math.min(n, left); S.dayCoins += n; if (!n) { toast('오늘 노가다 코인을 다 모았어요(하루 ' + N.dayCap + '개)'); return 0; } }
  S.coins += n; save(); hud(); if (ON.on) srvEarn(srv || { k: 'grind', n }); return n;
}

// ---------- 화면 ----------
let renderer, scene, cam, clock;
const W3 = window.THREE;
function setup3d() {
  renderer = new W3.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setSize(innerWidth, innerHeight);
  document.body.prepend(renderer.domElement);
  scene = new W3.Scene();
  cam = new W3.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 400);
  scene.add(new W3.HemisphereLight(0xffffff, 0xbdb6aa, 0.85)); // 12-28: 퀴즈게임과 같은 빛. 땅 색(갈색)이 털에 묻어 붉게 보이지 않게 무채색으로
  const sun = new W3.DirectionalLight(0xffffff, 0.32); sun.position.set(20, 40, 15); scene.add(sun);
  clock = new W3.Clock();
  addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); });
}
const texCache = {};
// 먼 배경 그림을 화면 비율에 맞춰 가운데를 잘라 써요(세로 폰에서 위아래로 늘어나 보이지 않게)
function bgTex(url) { const t = tex(url); if (!t) return null; t.userData = t.userData || {}; t.userData.bg = 1; bgFit(t); if (!t.image) { const iv = setInterval(() => { if (t.image && t.image.width) { clearInterval(iv); bgFit(t); } }, 200); setTimeout(() => clearInterval(iv), 15000); } return t; }
function bgFit(t) { const im = t && t.image; if (!im || !im.width) return; const ia = im.width / im.height, sa = innerWidth / innerHeight; t.repeat.set(1, 1); t.offset.set(0, 0); if (sa < ia) { t.repeat.x = sa / ia; t.offset.x = (1 - t.repeat.x) / 2; } else { t.repeat.y = ia / sa; t.offset.y = (1 - t.repeat.y) / 2; } t.needsUpdate = true; }
addEventListener('resize', () => { for (const k in texCache) if (texCache[k].userData && texCache[k].userData.bg) bgFit(texCache[k]); });
function tex(url) { if (!url) return null; if (texCache[url]) return texCache[url]; const t = new W3.TextureLoader().load(AP(url) + '?v=' + VER); texCache[url] = t; return t; }

// 그림 자리: 그림이 있으면 화면을 보는 판(스프라이트), 네 방향이면 보는 쪽에 맞춰 바꿔요
function artObj(slot, h) {
  const urls = typeof slot === 'string' ? { f: slot } : slot, mats = {};
  const g = new W3.Group(), spr = new W3.Sprite(); spr.center.set(0.5, 0); spr.scale.set(h, h, 1); g.add(spr);
  for (const k in urls) if (urls[k]) mats[k] = new W3.SpriteMaterial({ map: new W3.TextureLoader().load(AP(urls[k]), t => { if (spr.material === mats[k] && t.image) spr.scale.x = h * t.image.width / t.image.height; }), transparent: true });
  spr.material = mats.f || Object.values(mats)[0]; g.userData.dir = mats; g.userData.spr = spr; g.userData.h = h; return g;
}
function faceArt(g, ry) {
  const d = g.userData.dir; if (!d) return; const a = ((ry % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const k = a < Math.PI / 4 || a > Math.PI * 7 / 4 ? 'f' : a < Math.PI * 3 / 4 ? 'r' : a < Math.PI * 5 / 4 ? 'b' : 'l', m = d[k] || d.f;
  if (m && g.userData.spr.material !== m) { const sp = g.userData.spr; sp.material = m; const im = m.map && m.map.image; if (im && im.width) sp.scale.x = g.userData.h * im.width / im.height; }
}
const artOr = (slot, h, fb) => slot ? artObj(slot, h) : fb();

// ---------- 모델 불러오기(없으면 도형) ----------
const models = {};
function loadGlb(url) {
  return new Promise(res => {
    setTimeout(() => res(null), 15000);
    if (!W3.GLTFLoader) return res(null);
    try { new W3.GLTFLoader().load(ROOT + url, g => res(g.scene), undefined, () => res(null)); } catch (e) { res(null); }
  });
}
// 걷는 뼈대가 든 게임 모델(walk/*.glb)을 게임과 같은 방법으로 읽어요. 걷기는 ../walk.js(OXWalk)가 맡아요
const WH = { sphinx: 1.3, alpaca: 1.35, cat: 1.2, bichon: 1.2, bird: 1.15, lizard: 0.95, mole: 1.0, penguin: 1.05, turtle: 0.92, squirrel: 1.15, fox: 1.15, wolf: 1.2, rabbit: 1.3, kangaroo: 1.45, camel: 1.4, snake: 1.2 };
async function loadRig(k) {
  const res = await fetch(k === 'sphinx' ? 'walk/sphinx-game.glb?v=2' : ROOT + 'walk/' + k + '-game.glb?v=1224-1150'); if (!res.ok) throw new Error('walk ' + res.status); // 스핑크스 고양이는 시험 페이지 안(rpg/walk/)에만 있어요
  const buf = await res.arrayBuffer(), dv = new DataView(buf); if (dv.getUint32(0, true) !== 0x46546C67) throw new Error('not glb');
  const jl = dv.getUint32(12, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jl))), bo = 20 + jl + 8;
  const view = i => { const v = J.bufferViews[i], o = bo + (v.byteOffset || 0); return buf.slice(o, o + v.byteLength); };
  const acc = i => { const a = J.accessors[i], TT = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }[a.componentType], n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type], v = J.bufferViews[a.bufferView], o = bo + (v.byteOffset || 0) + (a.byteOffset || 0); return new TT(buf.slice(o, o + a.count * n * TT.BYTES_PER_ELEMENT)); };
  const geos = J.meshes.map(m => { const pr = m.primitives[0], A = pr.attributes, g = new W3.BufferGeometry();
    g.setAttribute('position', new W3.BufferAttribute(acc(A.POSITION), 3)); if (A.TEXCOORD_0 != null) g.setAttribute('uv', new W3.BufferAttribute(acc(A.TEXCOORD_0), 2)); if (pr.indices != null) g.setIndex(new W3.BufferAttribute(acc(pr.indices), 1));
    if (A.JOINTS_0 != null && A.WEIGHTS_0 != null) { g.setAttribute('skinIndex', new W3.BufferAttribute(acc(A.JOINTS_0), 4)); g.setAttribute('skinWeight', new W3.BufferAttribute(Float32Array.from(acc(A.WEIGHTS_0), v => v / 255), 4)); }
    if (A.COLOR_0 != null) { const c = acc(A.COLOR_0), n = J.accessors[A.COLOR_0].type === 'VEC4' ? 4 : 3, d = c instanceof Uint8Array ? 255 : c instanceof Uint16Array ? 65535 : 1, f = new Float32Array(c.length / n * 3); for (let i = 0, j = 0; i < c.length; i += n) { f[j++] = c[i] / d; f[j++] = c[i + 1] / d; f[j++] = c[i + 2] / d; } g.setAttribute('color', new W3.BufferAttribute(f, 3)); }
    if (A.NORMAL != null) g.setAttribute('normal', new W3.BufferAttribute(acc(A.NORMAL), 3)); else g.computeVertexNormals(); return g; });
  geos[0].computeBoundingBox(); const bb = geos[0].boundingBox, H = WH[k] || 1.2, sc = H / (bb.max.y - bb.min.y), cx = (bb.min.x + bb.max.x) / 2, cz = (bb.min.z + bb.max.z) / 2, y0 = bb.min.y;
  for (const g of geos) { g.translate(-cx, -y0, -cz); g.scale(sc, sc, sc); g.computeBoundingSphere(); }
  const im = J.images[0], url = URL.createObjectURL(new Blob([view(im.bufferView)], { type: im.mimeType || 'image/png' }));
  const img = await new Promise((ok, no) => new W3.ImageLoader().load(url, ok, undefined, no)); URL.revokeObjectURL(url);
  const tex = new W3.Texture(img); tex.flipY = false; tex.needsUpdate = true; // 12-28: 바닥·배경 그림처럼 그림 색 그대로(sRGB로 풀면 화면이 이를 되돌리지 않아 털이 진하고 붉게 보였어요)
  const rig = J.asset && J.asset.extras && J.asset.extras.rig && geos[0].getAttribute('skinIndex') ? J.asset.extras.rig : null;
  let tintMap = null; // 게임과 같이: 1 = 고른 색이 입혀지는 곳, 0 = 눈·코처럼 원래 색 그대로
  if (J.images[1]) { try { const u2 = URL.createObjectURL(new Blob([view(J.images[1].bufferView)], { type: J.images[1].mimeType || 'image/png' })), i2 = await new Promise((ok, no) => new W3.ImageLoader().load(u2, ok, undefined, no)); URL.revokeObjectURL(u2); tintMap = new W3.Texture(i2); tintMap.flipY = false; tintMap.needsUpdate = true; } catch (e) { tintMap = null; } }
  return { rigged: true, hi: geos[0], lo: k === 'bichon' ? geos[0] : (geos[1] || geos[0]), tex, rig, H, tintMap };
}
async function loadSp(k) {
  if (models[k] !== undefined) return models[k];
  if (window.OXWalk) { try { models[k] = await loadRig(k); return models[k]; } catch (e) {} }
  const g = await loadGlb('walk/' + k + '-game.glb?v=1224-1150');
  let m = null;
  if (g) { g.traverse(o => { if (o.isMesh && (o.name === 'lo' || !m)) m = o; }); }
  models[k] = m; return m;
}
const EYES = {"alpaca":{"c":"#f3ede4","e":[[0.134,0.877,0.39,0.047,0.059,0.038,0.454,0.094,0.886],[-0.134,0.877,0.391,0.047,0.059,0.036,-0.44,0.098,0.892]]},"cat":{"c":"#f2cca2","e":[[0.167,0.725,0.511,0.108,0.08,0.06,0.321,0.067,0.945],[-0.167,0.725,0.511,0.108,0.08,0.053,-0.294,0.056,0.954]]},"bird":{"c":"#efd8bc","e":[[0.146,0.732,0.409,0.062,0.062,0.028,0.213,0.056,0.975],[-0.146,0.732,0.409,0.062,0.062,0.025,-0.191,0.04,0.981]]},"lizard":{"c":"#f79c56","e":[[0.19,0.666,0.474,0.146,0.132,0.102,0.349,0.173,0.921],[-0.264,0.666,0.455,0.146,0.132,0.122,-0.406,0.2,0.892]]},"bichon":{"c":"#f2eee8","e":[[0.151,0.754,0.39,0.05,0.05,0.012,0.2,0.112,0.973],[-0.149,0.754,0.391,0.05,0.05,0.012,-0.256,0.112,0.96]]},"mole":{"c":"#5b5152","e":[[0.152,0.662,0.389,0.049,0.049,0.027,0.26,0.167,0.951],[-0.151,0.661,0.39,0.049,0.049,0.032,-0.31,0.159,0.937]]},"penguin":{"c":"#feecd2","e":[[0.154,0.751,0.277,0.031,0.034,0.008,0.807,0.021,0.59],[-0.154,0.751,0.277,0.031,0.034,0.008,-0.807,0.021,0.59]],"ball":1},"fox":{"c":"#ec8d48","e":[[0.149,0.664,0.521,0.042,0.05,0.011,0.302,-0.327,0.895],[-0.149,0.664,0.521,0.042,0.05,0.011,-0.302,-0.327,0.895]],"ball":1},"wolf":{"c":"#b9ada7","e":[[0.146,0.717,0.439,0.04,0.042,0.01,0.371,-0.519,0.77],[-0.146,0.717,0.439,0.04,0.042,0.01,-0.371,-0.519,0.77]],"ball":1},"rabbit":{"c":"#fbe5c9","e":[[0.137,0.661,0.447,0.033,0.041,0.008,0.368,0.048,0.929],[-0.137,0.661,0.447,0.033,0.041,0.008,-0.368,0.048,0.929]],"ball":1},"kangaroo":{"c":"#e49b5c","e":[[0.102,0.985,0.376,0.028,0.036,0.007,0.516,0.141,0.845],[-0.102,0.985,0.376,0.028,0.036,0.007,-0.516,0.141,0.845]],"ball":1},"camel":{"c":"#e4b07b","e":[[0.16,1.102,0.538,0.033,0.043,0.008,0.562,-0.001,0.827],[-0.16,1.102,0.538,0.033,0.043,0.008,-0.562,-0.001,0.827]],"ball":1},"snake":{"c":"#b7b783","e":[[0.144,0.969,0.347,0.04,0.044,0.01,0.423,0.495,0.759],[-0.144,0.969,0.347,0.04,0.044,0.01,-0.423,0.495,0.759]],"ball":1},"turtle":{"c":"#cdcc98","e":[[0.128,0.4823,0.6048,0.0359,0.0442,0.0092,0.649,0.004,0.761],[-0.128,0.4823,0.6048,0.0359,0.0442,0.0092,-0.649,0.004,0.761]],"ball":1},"squirrel":{"c":"#7a5234","e":[[0.138,0.7412,0.4684,0.0355,0.0439,0.0094,0.37,0.009,0.929],[-0.138,0.7412,0.4684,0.0355,0.0439,0.0094,-0.37,0.009,0.929]],"ball":1}}; // 퀴즈게임과 같은 눈 자리 표(눈꺼풀·깜박임용)
const lidGeo = new W3.SphereGeometry(1, 14, 8), _zAx = new W3.Vector3(0, 0, 1), eyeMat = new W3.MeshPhongMaterial({ color: 0x1d1512, specular: 0x444444, shininess: 60 }), eyeHiMat = new W3.MeshBasicMaterial({ color: 0xffffff }), arcGeo = new W3.TorusGeometry(1, 0.13, 5, 18, Math.PI).rotateZ(Math.PI);
function addLids(ms, sp) { // 게임의 눈꺼풀을 그대로: 평소엔 숨어 있다가 깜박일 때 보여요. 스핑크스 고양이는 sphinx.js의 납작한 눈꺼풀 모양을 써요
  const E = sp === 'sphinx' && window.OXSphinx ? OXSphinx.EYE : EYES[sp]; if (!E) return;
  const mat = new W3.MeshLambertMaterial({ color: new W3.Color(E.c).multiply(ms.mat ? ms.mat.color : new W3.Color(1, 1, 1)) }), head = ms.bones && ms.bones[1], hp = head ? head.position : new W3.Vector3();
  if (E.ball) { ms.lids = []; ms.balls = E.e.map(([x, y, z, rx, ry, dp, nx, ny, nz]) => {
      const n = new W3.Vector3(nx * 0.5, ny * 0.5, nz * 0.5 + 0.5).normalize(), g = new W3.Group(), r = Math.max(rx, ry) * 1.2;
      const ball = new W3.Mesh(lidGeo, eyeMat); ball.scale.set(rx * 1.2, ry * 1.2, r * 0.5); g.add(ball);
      const hl = new W3.Mesh(lidGeo, eyeHiMat); hl.scale.setScalar(r * 0.17); hl.position.set(rx * 0.32, ry * 0.4, r * 0.4); g.add(hl);
      const arc = new W3.Mesh(arcGeo, eyeMat); arc.scale.set(rx * 1.15, ry * 0.55, r * 0.3); arc.position.z = r * 0.32; arc.visible = false; g.add(arc);
      g.userData = { ball, hl, arc, sy: ry * 1.2 }; g.quaternion.setFromUnitVectors(_zAx, n); g.position.set(x, y, z).sub(hp).addScaledVector(n, -r * 0.04); (head || ms.pose).add(g); return g; }); return; }
  ms.lids = E.e.map(([x, y, z, rx, ry, dp, nx, ny, nz]) => {
    const n = new W3.Vector3(nx * 0.4, ny * 0.4, nz * 0.4 + 0.6).normalize(), m = new W3.Mesh(lidGeo, mat), rz = dp + 0.45 * Math.min(rx, ry), base = new W3.Vector3(x, y, z - dp).sub(hp);
    m.quaternion.setFromUnitVectors(_zAx, n); m.userData = { base, rx: rx * 1.15, ry: ry * 1.15, rz }; m.visible = false; m.position.copy(base); (head || ms.pose).add(m); return m; });
}
function blinkMs(ms, t, seed) { // 2초마다 깜박(window.__lidF가 있으면 그 값으로: 그림 찍기용)
  if (!ms || !ms.lids) return; const ph = (t + seed * 0.613) % 2, d = 0.18, f = window.__lidF != null ? window.__lidF : ph < d ? Math.sin(ph / d * Math.PI) : 0;
  if (ms.balls) { for (const g of ms.balls) { const u = g.userData; u.ball.scale.y = u.sy * Math.max(0.05, 1 - f); u.hl.visible = f < 0.3; u.arc.visible = f > 0.65; u.ball.visible = f <= 0.65; } return; }
  for (const m of ms.lids) { const u = m.userData; m.visible = f > 0.04; if (!m.visible) continue; m.scale.set(u.rx, u.ry * Math.max(0.08, f), u.rz); m.position.copy(u.base); m.position.y += (1 - f) * u.ry * 0.75; }
}
function makeChar(k, tint) {
  const grp = new W3.Group(), H = MH[k] || 1.2, src = models[k];
  if (src && src.rigged) {
    const mat = new W3.MeshLambertMaterial({ map: src.tex, skinning: !!src.rig, color: tint ? new W3.Color(tint) : 0xffffff }), pose = new W3.Group(), inner = new W3.Group();
    if (tint && src.tintMap) { const TM = { value: src.tintMap }; mat.onBeforeCompile = sh => { sh.uniforms.tintMap = TM; sh.fragmentShader = 'uniform sampler2D tintMap;\n' + sh.fragmentShader.replace('vec4 diffuseColor = vec4( diffuse, opacity );', 'vec4 diffuseColor = vec4( mix( vec3( 1.0 ), diffuse, texture2D( tintMap, vUv ).r ), opacity );'); }; mat.customProgramCacheKey = () => 'tintEyes'; } // 마을 사람 물들이기는 몸에만(눈·코는 원래 색). 대표 캐릭터는 물들이지 않아 원래 털색 그대로
    let mesh, bones = null;
    if (src.rig) { mesh = new W3.SkinnedMesh(src.hi, mat); bones = [new W3.Bone()]; const inv = [new W3.Matrix4()];
      for (let i = 1; i < src.rig.pivots.length; i++) { const q = src.rig.pivots[i], b = new W3.Bone(); b.position.set(q[0], q[1], q[2]); b.userData.y0 = q[1]; bones[0].add(b); bones.push(b); inv.push(new W3.Matrix4().makeTranslation(-q[0], -q[1], -q[2])); }
      const WB = OXWalk.bones(src.rig); if (WB) { bones = WB.bones; inv.length = 0; inv.push(...WB.inv); }
      pose.add(bones[0]); mesh.bind(new W3.Skeleton(bones, inv), new W3.Matrix4()); }
    else mesh = new W3.Mesh(src.hi, mat);
    pose.add(mesh); inner.add(pose); inner.scale.setScalar(k === 'snake' ? 1 : H / src.H); grp.add(inner);
    const ms = { root: inner, pose, bones: bones || [], sp: k, mat, hi: mesh }; if (src.rig) OXWalk.setup(ms, src.rig); grp.userData.ms = ms; if (k !== 'snake') addLids(ms, k);
    if (k === 'snake' && src.rig && window.OXSnake) { const lo = new W3.SkinnedMesh(src.lo, mat); lo.bind(mesh.skeleton, new W3.Matrix4()); lo.visible = false; pose.add(lo); ms.lo = lo; ms.root = grp; OXSnake.setup(ms, src); }
  } else if (src) {
    // 게임처럼 빛을 받는 무광 재질로(모델의 금속 재질은 빛이 없으면 까맣게 보여요)
    const sm = src.material || {}, mat = new W3.MeshLambertMaterial({ map: sm.map || null, vertexColors: !!(src.geometry.attributes.color), color: tint ? new W3.Color(tint) : 0xffffff });
    const m = new W3.Mesh(src.geometry, mat);
    m.geometry.computeBoundingBox(); const bb = m.geometry.boundingBox, h = (bb.max.y - bb.min.y) || 1, s = H / h;
    m.scale.setScalar(s); m.position.y = -bb.min.y * s; grp.add(m);
  } else {
    const c = tint || '#f6ead7', body = new W3.Mesh(new W3.SphereGeometry(0.45, 16, 12), new W3.MeshLambertMaterial({ color: c }));
    body.position.y = 0.5; grp.add(body);
    const head = new W3.Mesh(new W3.SphereGeometry(0.28, 14, 10), body.material); head.position.set(0, 0.95, 0.25); grp.add(head);
  }
  return grp;
}

// ---------- 머리 위 데미지 숫자와 체력 막대(그림 판) ----------
const pops = [], POPV = new W3.Vector3();
function popNum(x, y, z, n, kind) {
  const big = kind === 'big', cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const c = cv.getContext('2d'), fs = big ? 84 : 64; if (!c || !c.createLinearGradient || !scene) return;
  c.font = `900 ${fs}px system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  const col = kind === 'me' ? ['#e599f7', '#9c36b5', '#2b0a3d'] : big ? ['#ffe066', '#f03e3e', '#3b0a0a'] : ['#fff3bf', '#fd7e14', '#3d2300'];
  const g = c.createLinearGradient(0, 64 - fs / 2, 0, 64 + fs / 2); if (!g) return; g.addColorStop(0, col[0]); g.addColorStop(1, col[1]);
  const t = String(n); c.lineWidth = 12; c.strokeStyle = col[2]; c.strokeText(t, 128, 66); c.fillStyle = g; c.fillText(t, 128, 66);
  if (big) { c.font = '900 30px system-ui, sans-serif'; c.lineWidth = 7; c.strokeText('×2', 210, 30); c.fillStyle = '#fff'; c.fillText('×2', 210, 30); }
  const sp = new W3.Sprite(new W3.SpriteMaterial({ map: new W3.CanvasTexture(cv), depthTest: false, transparent: true })); sp.renderOrder = 999;
  const k = big ? 0.78 : 0.56; sp.scale.set(k * 2, k, 1); sp.position.set(x, y, z); scene.add(sp); pops.push({ sp, t: 0, k, y, num: 1, ax: x + (Math.random() - 0.5) * 0.5 + (kind === 'me' ? 0.35 : 0), az: z });
}
function nameTag(t) { // 내 닉네임(퀴즈 게임과 같은 이름): 체력·마나 막대 밑에
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 48; const c = cv.getContext('2d'); if (!c || !c.fillText) return new W3.Object3D();
  c.font = '700 28px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; const w = Math.min(250, c.measureText(t).width + 26);
  c.fillStyle = 'rgba(30,24,48,.62)'; c.beginPath(); if (c.roundRect) c.roundRect(128 - w / 2, 4, w, 40, 20); else c.rect(128 - w / 2, 4, w, 40); c.fill(); c.fillStyle = '#ffffff'; c.fillText(t, 128, 25);
  const sp = new W3.Sprite(new W3.SpriteMaterial({ map: new W3.CanvasTexture(cv), depthTest: false, transparent: true })); sp.renderOrder = 997; sp.scale.set(1.3, 0.244, 1); return sp;
}
function popWord(x, y, z, t) { // 기술 이름을 머리 위에 잠깐(본게임의 말풍선처럼)
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64; const c = cv.getContext('2d'); if (!c || !c.strokeText || !scene) return;
  c.font = '900 34px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 8; c.strokeStyle = '#2b2540'; c.strokeText(t, 128, 34); c.fillStyle = '#ffffff'; c.fillText(t, 128, 34);
  const sp = new W3.Sprite(new W3.SpriteMaterial({ map: new W3.CanvasTexture(cv), depthTest: false, transparent: true })); sp.renderOrder = 999; sp.scale.set(2.2, 0.55, 1); sp.position.set(x, y, z); scene.add(sp); pops.push({ sp, t: 0.1, k: 0.55, y, w: 4 });
}
function popStep(dt) {
  for (let i = pops.length - 1; i >= 0; i--) { const p = pops[i]; p.t += dt; const u = p.t;
    p.sp.position.y = p.y + (p.w ? 0.4 : 1.3) * (1 - Math.pow(1 - Math.min(1, u / 0.8), 2));
    let zf = 1; if (p.num && cam) { const v = POPV.set(p.ax, p.sp.position.y, p.az).project(cam), cx = Math.max(-0.78, Math.min(0.78, v.x)), cy = Math.max(-0.85, Math.min(0.8, v.y)); if (cx !== v.x || cy !== v.y) { v.x = cx; v.y = cy; v.unproject(cam); p.sp.position.copy(v); } else p.sp.position.set(p.ax, p.sp.position.y, p.az); zf = Math.max(0.85, Math.min(2, p.sp.position.distanceTo(cam.position) / 7.9)); } // 12-28: 숫자가 화면 밖(폰 세로 화면 가장자리·위)으로 잘리지 않게 화면 안으로 당기고, 멀리서 봐도 같은 크기로
    const b = u < 0.12 ? (p.w ? 1.35 - u * 2.9 : 1.75 - u * 6.2) : 1; p.sp.scale.set(p.k * (p.w || 2) * b * zf, p.k * b * zf, 1);
    p.sp.material.opacity = u < 0.6 ? 1 : Math.max(0, 1 - (u - 0.6) / 0.35);
    if (u > 0.95) { scene.remove(p.sp); p.sp.material.map.dispose(); p.sp.material.dispose(); pops.splice(i, 1); } }
}
function hpBar(w) {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 20; const c = cv.getContext('2d'), tx = new W3.CanvasTexture(cv); if (!c || !c.fillRect) { const o = new W3.Object3D(); o.userData.set = () => {}; return o; }
  const sp = new W3.Sprite(new W3.SpriteMaterial({ map: tx, depthTest: false, transparent: true })); sp.renderOrder = 998; sp.scale.set(w, w * 20 / 128, 1);
  let last = -1; sp.userData.set = (f, col) => { f = Math.max(0, Math.min(1, f)); if (Math.abs(f - last) < 0.004) return; last = f;
    c.clearRect(0, 0, 128, 20); c.fillStyle = '#2b2540'; c.fillRect(0, 0, 128, 20); c.fillStyle = '#ffffff33'; c.fillRect(3, 3, 122, 14);
    c.fillStyle = col || (f > 0.5 ? '#51cf66' : f > 0.25 ? '#fcc419' : '#ff6b6b'); c.fillRect(3, 3, Math.round(122 * f), 14); c.fillStyle = '#ffffff55'; c.fillRect(3, 3, Math.round(122 * f), 5); tx.needsUpdate = true; };
  return sp;
}
function badge(c) { // 꽃게 머리 위 상태: 마비·침묵·느림·독·유혹
  const k = c.frz > 0 ? '얼음' : c.lure > 0 ? '유혹' : c.stun > 0 ? (c.fear > 0 ? '공포' : '마비') : c.poi > 0 ? '독' : c.sil > 0 ? '침묵' : c.slow > 0 ? '느림' : '';
  if (!c.bd) { const cv = document.createElement('canvas'); cv.width = 128; cv.height = 48; const g = cv.getContext('2d'); if (!g || !g.fillText) return; const sp = new W3.Sprite(new W3.SpriteMaterial({ map: new W3.CanvasTexture(cv), depthTest: false, transparent: true })); sp.renderOrder = 998; sp.scale.set(1.0, 0.375, 1); c.bd = { sp, g, cv, k: '' }; world.group.add(sp); }
  const B = c.bd; B.sp.visible = !!k && !c.dead; if (!k) return; B.sp.position.set(c.x, 1.85, c.z); if (B.k === k) return; B.k = k;
  const col = { 얼음: '#339af0', 마비: '#fab005', 공포: '#7048e8', 침묵: '#868e96', 느림: '#4dabf7', 독: '#9c36b5', 유혹: '#f06595' }[k], g = B.g; g.clearRect(0, 0, 128, 48); g.fillStyle = col; g.beginPath(); if (g.roundRect) g.roundRect(4, 4, 120, 40, 18); else g.rect(4, 4, 120, 40); g.fill();
  g.font = '900 26px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(k, 64, 25); B.sp.material.map.needsUpdate = true;
}
const myTop = () => (MH[curK()] || 1.2) * (mode === 'cave' ? (cave.big || 1) : 1) + 0.55;

// 카메라와 내 캐릭터 사이를 가리는 나무·언덕·덤불은 반투명하게(가린 동안만)
const ray = new W3.Raycaster(), _fv = new W3.Vector3(); let fadeT = 0;
function fadeStep(dt) {
  if (!world.fade.length || !me.grp || !cam) return;
  fadeT -= dt; if (fadeT <= 0 && mode === 'field') { fadeT = 0.12; const hit = new Set();
    for (const hy of [0.4, 1.1]) { _fv.set(me.grp.position.x, hy, me.grp.position.z).sub(cam.position); const d = _fv.length(); ray.set(cam.position, _fv.normalize()); ray.far = d - 0.5;
      for (const h of ray.intersectObjects(world.fade, true)) { let o = h.object; while (o && !world.fade.includes(o)) o = o.parent; if (o) hit.add(o); } }
    for (const o of world.fade) o.userData.fadeTo = hit.has(o) ? 0.15 : 1; } // 가리면 거의 투명하게(싸움이 잘 보이게)
  for (const o of world.fade) { const to = mode === 'field' ? (o.userData.fadeTo || 1) : 1, cur = o.userData.op == null ? 1 : o.userData.op; if (Math.abs(to - cur) < 0.01 && (cur === 1 || cur === to)) continue;
    const nv = cur + (to - cur) * Math.min(1, dt * 8), v = Math.abs(nv - to) < 0.01 ? to : nv; o.userData.op = v;
    if (!o.userData.own) { o.userData.own = 1; o.traverse(m => { if (m.isMesh) m.material = Array.isArray(m.material) ? m.material.map(x => x.clone()) : m.material.clone(); }); }
    o.traverse(m => { if (!m.isMesh) return; for (const x of [].concat(m.material)) { x.transparent = v < 1; x.opacity = v; x.depthWrite = v >= 1; } }); }
}

// 바닥 섞기: 그림 4장을 한 장의 큰 바닥 그림(2048칸)으로 합쳐요. 모래가 바탕, 마을 광장과 동굴 길은 돌길, 언덕·나무 둘레와 섬 가장자리는 풀밭, 바다 쪽은 젖은 모래. 경계는 부드러운 붓 자국처럼 섞어요
function groundArt(mesh) {
  const G = (S.reg === 'beach' ? ART.ground : REG.ground) || {}; if (!G.sand) return; const names = ['sand', 'path', 'grass', 'wet'].filter(k => G[k]);
  Promise.all(names.map(k => new Promise(ok => new W3.ImageLoader().load(AP(G[k]) + '?v=' + VER, im => ok([k, im]), undefined, () => ok([k, null]))))).then(list => {
    const IM = {}; for (const [k, im] of list) if (im) IM[k] = im; world.groundMiss = names.filter(k => !IM[k]); verTag(world.groundMiss.length ? '바닥 그림 ' + world.groundMiss.length + '장 못 읽음' : ''); if (!IM.sand) { console.warn('바닥 그림을 못 읽었어요', world.groundMiss); return; }
    const fine = !(window.matchMedia && matchMedia('(pointer:coarse)').matches), SZ = fine ? 2048 : 1024, W0 = -(R + 6), SPAN = (R + 6) * 2, px = x => (x - W0) / SPAN * SZ, cv = document.createElement('canvas'); cv.width = cv.height = SZ; const c = cv.getContext('2d'); if (!c || !c.createPattern) return;
    const TILE = G.tile || 7, tilePx = TILE / SPAN * SZ, pat = im => { const t = document.createElement('canvas'); t.width = t.height = Math.round(tilePx); t.getContext('2d').drawImage(im, 0, 0, t.width, t.height); return c.createPattern(t, 'repeat'); };
    c.fillStyle = pat(IM.sand); c.fillRect(0, 0, SZ, SZ);
    const layer = (im, paint, tile) => { if (!im) return; const tilePx = (tile || TILE) / SPAN * SZ; const L = document.createElement('canvas'); L.width = L.height = SZ; const l = L.getContext('2d'); l.fillStyle = l.createPattern((() => { const t = document.createElement('canvas'); t.width = t.height = Math.round(tilePx); t.getContext('2d').drawImage(im, 0, 0, t.width, t.height); return t; })(), 'repeat'); l.fillRect(0, 0, SZ, SZ);
      const M = document.createElement('canvas'); M.width = M.height = SZ; const m = M.getContext('2d'); paint(m); l.globalCompositeOperation = 'destination-in'; l.drawImage(M, 0, 0); c.drawImage(L, 0, 0); L.width = L.height = M.width = M.height = 1; }; // 다 쓴 큰 캔버스는 바로 비워요(폰 메모리)
    const blob = (m, x, z, r, a) => { const g2 = m.createRadialGradient(px(x), px(z), 0, px(x), px(z), r / SPAN * SZ); g2.addColorStop(0, `rgba(0,0,0,${a || 1})`); g2.addColorStop(0.6, `rgba(0,0,0,${(a || 1) * 0.85})`); g2.addColorStop(1, 'rgba(0,0,0,0)'); m.fillStyle = g2; m.beginPath(); m.arc(px(x), px(z), r / SPAN * SZ, 0, Math.PI * 2); m.fill(); };
    layer(IM.grass, m => { for (const o of world.fade) blob(m, o.position.x, o.position.z, 6 + (o.scale.x || 1) * 2, 0.9); for (let a = 0; a < Math.PI * 2; a += 0.12) blob(m, Math.sin(a) * (R + 2), Math.cos(a) * (R + 2), 7, 0.8); });
    layer(IM.wet, m => { const g2 = m.createLinearGradient(0, px(27), 0, px(34)); g2.addColorStop(0, 'rgba(0,0,0,0)'); g2.addColorStop(1, 'rgba(0,0,0,1)'); m.fillStyle = g2; m.fillRect(0, px(27), SZ, SZ); });
    layer(IM.path, m => { blob(m, CHIEF.x - 0.5, CHIEF.z - 2, 8, 1); const A = { x: CHIEF.x, z: CHIEF.z }, B = { x: GATE.x, z: GATE.z + 5 }, n = 40; for (let i = 0; i <= n; i++) { const u = i / n; blob(m, A.x + (B.x - A.x) * u + Math.sin(u * 9) * 0.6, A.z + (B.z - A.z) * u, 2.1, 1); } blob(m, GATE.x, GATE.z + 5, 3.6, 1); }, G.ptile || 4);
    const t = new W3.CanvasTexture(cv); t.anisotropy = 4;
    const geo = mesh.geometry, pos = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) - W0) / SPAN, 1 - (-pos.getY(i) - W0) / SPAN); uv.needsUpdate = true;
    mesh.material.map = t; mesh.material.color.set(0xffffff); mesh.material.needsUpdate = true; world.groundOn = true; if (!world.groundMiss.length) verTag('바닥 ✓'); for (const f of world.flats) f.visible = false;
  });
}

// ---------- 세계(햇살 해변) ----------
const world = { flats: [], fade: [], pee: [], snow: [], group: null, claws: [], shells: [], boulder: null, chief: null, gate: null, deco: [] };
const R = 42;
// 카메라가 늘 북쪽(-z)을 보니 마을·동굴은 플레이어보다 북쪽에 두어야 잘 보여요
const CHIEF = { x: -22, z: 2 }, SHOP = { x: -24.3, z: -2 }, BOARD = { x: -19.5, z: -1.5 }, GATE = { x: 0, z: -36 }, BOULDER0 = { x: 0, z: -32 };
const rnd = (a, b) => a + Math.random() * (b - a);
const SAFE = { x: CHIEF.x, z: CHIEF.z - 1, r: 13 }; // 마을 둘레는 안전 구역: 몬스터가 못 들어오고, 내가 안에 있으면 쫓다가 돌아가요
const HILLS = [[-34, -22, 1.6], [-18, -38, 1.4], [20, -36, 1.5], [36, -18, 1.7], [38, 6, 1.3], [-40, 10, 1.4]]; // 둘레 큰 언덕(몬스터·물건은 언덕에서 떨어진 곳에만 나와요)
function buildField(clawModel, bushModel, treeModel, hillModels) {
  world.lod = [];
  const g = new W3.Group(); world.group = g; scene.add(g);
  scene.background = bgTex(REG.bg) || new W3.Color(REG.col.sky);
  const sand = new W3.Mesh(new W3.CircleGeometry(R + 6, 48), new W3.MeshLambertMaterial({ color: REG.col.base }));
  sand.rotation.x = -Math.PI / 2; g.add(sand); world.sand = sand; groundArt(sand);
  const sea = new W3.Mesh(new W3.PlaneGeometry(300, 120), new W3.MeshLambertMaterial({ color: REG.col.sea, transparent: true, opacity: 0.92 }));
  sea.rotation.x = -Math.PI / 2; sea.position.set(0, 0.02, 92); g.add(sea); world.sea = sea;
  const wet = new W3.Mesh(new W3.PlaneGeometry(300, REG.deco !== 'city' ? 6 : 1.2), REG.deco !== 'city' ? new W3.MeshLambertMaterial({ color: REG.col.wet }) : new W3.MeshBasicMaterial({ color: REG.col.wet }));
  wet.rotation.x = -Math.PI / 2; wet.position.set(0, 0.015, REG.deco !== 'city' ? 32 + 3 : 33.2); g.add(wet);
  // 마을: 상점(왼쪽)과 의뢰판(오른쪽). ART.shop·ART.board 가 오면 그림으로
  const SHM = !ART.shop && ((RMR() && RMR().shop && OXProps.make(RMR().dir + '/' + RMR().shop[0])) || MD('shop')); if (SHM) SHM.g.scale.setScalar(1.1); // 지역 상점 모델(12-28)이 있으면 그걸로
  if (SHM) (world.lod = world.lod || []).push(SHM.g);
  const shop = SHM ? SHM.g : artOr(ART.shop, 4.5, () => { const q = new W3.Group();
    const hut = new W3.Mesh(new W3.CylinderGeometry(2.2, 2.2, 2, 10), new W3.MeshLambertMaterial({ color: 0xfff3d6 })); hut.position.y = 1; q.add(hut);
    const roof = new W3.Mesh(new W3.ConeGeometry(3, 1.8, 10), new W3.MeshLambertMaterial({ color: 0xff8787 })); roof.position.y = 2.9; q.add(roof);
    const door = new W3.Mesh(new W3.PlaneGeometry(1, 1.4), new W3.MeshLambertMaterial({ color: 0x8a5a2b })); door.position.set(0, 0.7, 2.21); q.add(door);
    const sg = signTex('상점', '#c92a2a', '#fff5f5'); sg.position.set(0, 1.75, 2.24); q.add(sg); return q; });
  shop.position.set(SHOP.x, 0, SHOP.z - 2.5); g.add(shop); world.shop = shop; faceArt(shop, 0);
  const BDM = !ART.board && MD('quest-board'); if (BDM) BDM.g.scale.setScalar(1.05);
  const board = BDM ? BDM.g : artOr(ART.board, 2.6, () => { const q = new W3.Group(), wood = new W3.MeshLambertMaterial({ color: 0xa9743b });
    for (const sx of [-0.8, 0.8]) { const leg = new W3.Mesh(new W3.BoxGeometry(0.18, 2, 0.18), wood); leg.position.set(sx, 1, 0); q.add(leg); }
    const pl = new W3.Mesh(new W3.BoxGeometry(2.2, 1.3, 0.15), new W3.MeshLambertMaterial({ color: 0xe8c48a })); pl.position.y = 1.8; q.add(pl);
    const face = signTex('의뢰판', '#7a4b1c', '#fff4dc', true); face.position.set(0, 1.8, 0.09); q.add(face); return q; });
  board.position.set(BOARD.x, 0, BOARD.z - 1.2); g.add(board); world.board = board; faceArt(board, 0);
  // 동굴 입구(도형, ART.caveGate 가 오면 그림으로)
  const rock = new W3.MeshLambertMaterial({ color: 0x9c8461 });
  const hill = new W3.Mesh(new W3.SphereGeometry(9, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), rock); hill.scale.set(1.3, 0.75, 0.8); hill.position.set(GATE.x, 0, GATE.z - 4); g.add(hill);
  const hole = new W3.Mesh(new W3.CircleGeometry(2.4, 20, 0, Math.PI), new W3.MeshBasicMaterial({ color: 0x1b1410 })); hole.position.set(GATE.x, 0.01, GATE.z + 2.3); g.add(hole); world.gate = hole;
  const CVM = REG.gate === 'cave' && !(ART.gateClosed || ART.gateOpen) && MD('cave');
  if (CVM) { CVM.g.scale.setScalar(1.6); CVM.g.position.set(GATE.x, 0, GATE.z + 0.5); g.add(CVM.g); hole.visible = false; hill.position.z = GATE.z - 11; hill.scale.set(1.2, 0.68, 0.6); { const I = CVM.info || {}, cap = new W3.Mesh(new W3.CircleGeometry((I.holeR || 1.5) * 1.05, 24), new W3.MeshBasicMaterial({ color: 0xe9a93a })); cap.position.set(0, I.holeY || 1.9, -1.45); CVM.g.add(cap); } world.cave = CVM; world.doorU = S.boulder >= 3 ? 1 : 0; if (window.OXRpg) OXRpg.door(CVM, world.doorU); }
  if (REG.gate === 'dome') { hill.visible = hole.visible = false; buildDome(g); }
  if (REG.gate === 'ruin') { hill.visible = hole.visible = false; buildRuin(g); }
  if (REG.gate === 'pyramid') { hill.visible = hole.visible = false; buildPyramid(g); }
  if (REG.gate === 'coral') { hill.visible = hole.visible = false; buildCoral(g); }
  if (REG.gate === 'crystal') { hill.visible = hole.visible = false; buildCrystalGate(g); }
  if (REG.gate === 'palace') { hill.visible = hole.visible = false; buildPalace(g); }
  if (ART.gateClosed || ART.gateOpen) { hill.visible = hole.visible = false; for (const k of ['gateClosed', 'gateOpen']) { if (!ART[k]) continue; const a = artObj(ART[k], 9); a.position.set(GATE.x, 0, GATE.z - 2); g.add(a); world[k] = a; } }
  const BOM = REG.block.look === 'boulder' && !ART.boulder && MD('boulder'); if (BOM) { BOM.g.scale.setScalar(2.3); BOM.g.userData.slide = 1; }
  const BKM = RMF('block') && OXProps.make(RMF('block')); if (BKM) { BKM.g.scale.setScalar(RMR().bs); BKM.g.userData.slide = 1; }
  const boulder = BKM ? BKM.g : REG.block.look === 'crate' ? crateShape() : REG.block.look === 'log' ? logShape() : REG.block.look === 'sandstone' ? sandShape() : REG.block.look === 'anchor' ? anchorShape() : REG.block.look === 'crock' ? crockShape() : REG.block.look === 'drum' ? drumShape() : BOM ? BOM.g : artOr(ART.boulder, 3.6, () => { const q = new W3.Group(), m = new W3.Mesh(new W3.DodecahedronGeometry(2, 1), new W3.MeshLambertMaterial({ color: 0x868e96, flatShading: true })); m.position.y = 1.8; q.add(m); return q; });
  boulder.position.set(BOULDER0.x + Math.min(3, S.boulder) * 1.2, 0, BOULDER0.z); g.add(boulder); world.boulder = boulder;
  // 바닥 색: 마을 광장(밝은 모래), 마을→동굴 길, 바다 쪽 젖은 모래와 파도 거품
  const flat = (geo, c, x, z, y, rot) => { const m = new W3.Mesh(geo, new W3.MeshLambertMaterial({ color: c })); m.rotation.x = -Math.PI / 2; if (rot) m.rotation.z = rot; m.position.set(x, y || 0.01, z); g.add(m); world.flats.push(m); if (world.groundOn) m.visible = false; return m; };
  flat(new W3.CircleGeometry(11, 32), REG.col.plaza, -22, 0);
  const pathLen = Math.hypot(GATE.x - CHIEF.x, GATE.z + 4 - CHIEF.z); flat(new W3.PlaneGeometry(3, pathLen), REG.col.path, (CHIEF.x + GATE.x) / 2, (CHIEF.z + GATE.z + 4) / 2, 0.012, Math.atan2(GATE.x - CHIEF.x, GATE.z + 4 - CHIEF.z));
  flat(new W3.PlaneGeometry(300, 0.6), REG.col.foam, 0, 34.6, 0.03);
  if (REG.deco === 'city') cityDeco(g, pathLen); else if (REG.deco === 'jungle') jungleDeco(g); else if (REG.deco === 'desert') desertDeco(g); else if (REG.deco === 'sea') seaDeco(g); else if (REG.deco === 'crystal') crystalDeco(g); else if (REG.deco === 'palace') palaceDeco(g); // 사이버펑크 등: 타일 바닥 무늬·네온 길 테두리·마을 소품
  // 장식: 지금 있는 모델(언덕·나무·덤불)만. 폰에서 느려지지 않게 개수를 줄여요
  const put = (src, x, z, s, ry) => { if (!src) return; const o = src.clone(); o.position.set(x, 0, z); o.scale.setScalar(s); o.rotation.y = ry || 0; g.add(o); world.fade.push(o); };
  const hills = (hillModels || []).filter(Boolean);
  if (['city', 'desert', 'sea', 'crystal'].includes(REG.deco)) { const D = REG.deco === 'city' ? decoSet() : REG.deco === 'sea' ? seaSet() : REG.deco === 'crystal' ? crystalSet() : desertSet(); hills.length = 0; hills.push(...D.towers); { const R = RMR(); if (R && window.OXMob) { const L = rmObj(...R.lamp); if (L) D.lamp = L; const sm = R.small.map(a => rmObj(...a)); if (sm.every(Boolean)) D.small = sm; } } treeModel = D.lamp; bushModel = null; D.small.forEach((m, i) => { m.userData.k = i; }); world.decoSmall = D.small; }
  HILLS.forEach(([x, z, s], i) => put(hills[i % hills.length], x, z, s, i));
  { const R = RMR(); if (R && R.village) for (const [n, x, z, ry, sc] of R.village) { const o = rmObj('village', n, sc); if (o) { o.position.set(x, 0, z); o.rotation.y = ry; g.add(o); world.fade.push(o); } } } // 마을 소품 모델(12-28)
  [[-30, 8], [-14, 9], [-31, -8], [-12, -9], [-26, -12], [8, 18], [24, 14], [30, -4], [12, -20], [-8, -24], [26, -26], [-36, -4]].forEach(([x, z], i) => put(treeModel, x, z, 0.8 + (i % 3) * 0.15, i));
  [[-18, 6], [-27, 6], [4, 10], [16, 4], [-6, -12], [18, -12], [6, -28], [-20, -24], [32, 8], [-38, 18], [36, 20], [0, 24]].forEach(([x, z], i) => put(world.decoSmall ? world.decoSmall[i % world.decoSmall.length] : bushModel, x, z, world.decoSmall ? 1 : 0.55 + (i % 2) * 0.2, i));
  if (!treeModel && !bushModel) for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + 0.3, b = new W3.Mesh(new W3.SphereGeometry(1, 10, 8), new W3.MeshLambertMaterial({ color: 0x51cf66 })); b.position.set(Math.sin(a) * (R - 2), 0.7, -Math.cos(a) * (R - 2) * 0.9); g.add(b); }
  // 촌장 알파카
  world.npcs = []; const npcM = key => { const R = RMR(), a = R && R.npc && R.npc[key]; if (!a || !(a[2] ? window.OXFolk : window.OXNpc)) return null; const p = OXProps.make(R.dir + '/' + a[0]); if (!p) return null; p.g.scale.setScalar(a[1]); const q = new W3.Group(); q.add(p.g); q.userData.tagY = new W3.Box3().setFromObject(p.g).max.y + 0.45; world.npcs.push({ p, q, seed: world.npcs.length * 1.7 + 0.4, folk: a[2] }); (world.lod = world.lod || []).push(q); return q; }; // 지역 마을 사람 모델(12-28)이 있으면 그걸로
  const chief = npcM('chief') || makeChar(REG.chief.sp, REG.chief.tint); chief.position.set(CHIEF.x, 0, CHIEF.z); chief.rotation.y = 0; g.add(chief); world.chief = chief;
  const sign = new W3.Mesh(new W3.ConeGeometry(0.25, 0.5, 4), new W3.MeshBasicMaterial({ color: 0xfcc419 })); sign.rotation.x = Math.PI; sign.position.set(CHIEF.x, 2.6, CHIEF.z); g.add(sign); world.sign = sign;
  for (const [P, key, dx, dz, ry] of [[SHOP, 'keeper', -2.9, 0.6, 0.4], [BOARD, 'client', 2.3, 0.6, -0.4]]) { const N0 = REG[key], NM = npcM(key), m = NM || makeChar(N0.sp, N0.tint); if (!NM) m.scale.multiplyScalar(N0.s || 1); m.position.set(P.x + dx, 0, P.z + dz); m.rotation.y = ry; g.add(m); world[key] = m; }
  for (const [P, key, y] of [[CHIEF, 'chief', 3.0], [SHOP, 'keeper', 2.25], [BOARD, 'client', 2.0]]) { const o = world[key], t = nameTag(REG[key].n); t.position.set(o.position.x, o.userData.tagY || y, o.position.z); g.add(t); }
  // 줍는 물건(부채 조개·소라·불가사리·진주조개)
  for (let i = 0; i < 14; i++) { const s = { m: null, x: 0, z: 0, gone: 0, k: '' }; world.shells.push(s); placePick(s); }
  // 몬스터: 지역마다 보통 2종 + 대장 1. 꽃게는 모델 스레드의 crab-lo(여러 마리를 한 번에 그려요), 나머지는 그림이 올 때까지 도형
  const crabN = MON.filter(m => m.look === 'crab').reduce((a, m) => a + (m.n0 || 0), 0);
  if (crabN && window.OXRpg && window.OXProps && !ART.crab) { const C = OXRpg.crabs(crabN, 'models/crab-lo'); if (C) { world.crabs = C; g.add(C.g); } }
  let ci = 0; world.herds = {}; const hi = {};
  { const R = RMR(); if (R) for (const look in R.mon) { const n = MON.filter(m => m.look === look).reduce((a, m) => a + (m.boss ? 1 : m.n0 || 0), 0), [f, kind] = R.mon[look], solo = n === 1 && MON.some(m => m.look === look && m.boss), file = R.dir + '/' + (R.mon[look][4] || kind) + (solo ? '' : '-lo'); const H = n && (solo ? soloHerd(f, kind, file) : f === 'mob' ? window.OXMob && OXMob.many(n, kind, file) : window.OXMaps && OXMaps.herd(kind, n, file)); if (H) { world.herds[look] = { H, kind, s: R.mon[look][2], y: R.mon[look][3] }; hi[look] = 0; g.add(H.g); } } } // 지역 몬스터 모델(여러 마리를 한 번에 그려요)
  for (const K of MON) for (let i = 0; i < (K.boss ? 1 : K.n0 || 0); i++) {
    const p = K.boss ? { x: BOULDER0.x - 5, z: BOULDER0.z + 6 } : randSpot();
    let m, inst = -1;
    if (K.look === 'crab' && (world.crabs || ART.crab)) { m = ART.crab ? artObj(ART.crab, 1.3) : new W3.Group(); if (world.crabs) inst = ci++; }
    else if (K.look === 'crab') { m = clawModel ? clawModel.clone() : monShape('crab'); if (clawModel) m.scale.setScalar(1.1); }
    else if (world.herds[K.look]) { m = new W3.Group(); m.userData.s0 = world.herds[K.look].s * (K.boss ? 0.95 : 0.7); inst = hi[K.look]++; }
    else m = monShape(K.look);
    m.position.set(p.x, 0, p.z); g.add(m);
    const bar = hpBar(K.boss ? 1.6 : 0.95); bar.visible = false; g.add(bar);
    const c = { K, max: K.hp, inst, herd: world.herds[K.look] ? K.look : null, bar, shown: 0, m, x: p.x, z: p.z, hx: p.x, hz: p.z, hp: K.hp, stun: 0, cd: 0, dead: 0, wt: rnd(0, 3), tx: p.x, tz: p.z, kb: null, flash: 0, rad: K.boss ? 1.9 : 1.1 };
    if (K.boss) { world.boss = c; const t = nameTag(K.n, '#ffe066', '#7a1f1f', 1); g.add(t); c.tag = t; }
    world.claws.push(c);
  }
}
const MD = n => (window.OXProps && OXProps.make('models/' + n)) || null; // 모델 스레드의 모델(없으면 null → 예전 도형)
// 지역별 3D 모델(모델 스레드, 12-28): rpg/<dir>/*.glb. 없거나 못 읽으면 예전 도형 그대로
const RM = {
  beach: { dir: 'beach', files: ['hermit-lo', 'octoking', 'otter', 'pelican', 'seal', 'village'], mon: { hermit: ['mob', 'hermit', 1.35, 0], octo: ['mob', 'octoking', 1.7, 0] }, npc: { chief: ['otter', 1.0, 'otter'], keeper: ['pelican', 1.0, 'pelican'], client: ['seal', 1.0, 'seal'] }, village: [['parasol', -30.5, 6, 0.3, 1.2], ['barrel', -15.5, 4.5, 0.4, 1.2], ['castle', -14, 8, -0.5, 1.2], ['boat', -16.5, -4.5, -0.4, 1.2]] },
  sea: { dir: 'sea', files: ['puffer-lo', 'gate', 'block', 'pickups', 'decor', 'jelly-lo', 'pirateshark', 'dugong', 'octoshop', 'seahorse', 'shop', 'village'], mon: { puffer: ['mob', 'puffer', 1.45, 0.9], jelly: ['mob', 'jelly', 1.3, 0.4], shark: ['mob', 'pirateshark', 1.5, 0] }, npc: { chief: ['dugong', 1.0, 'dugong'], keeper: ['octoshop', 1.0, 'octoshop'], client: ['seahorse', 1.0, 'seahorse'] }, shop: ['shop', 1.1], town: 1, gear: 1, gate: 'mob', gs: 1.15, dz: 0.6, bs: 1.9, pick: { wpearl: 'pearl', coral: 'coral', kelp: 'glowweed', ostar: 'starfish' }, lamp: ['decor', 'kelp', 2.6], small: [['decor', 'coral', 1.4], ['decor', 'clam', 1.3], ['decor', 'pillar', 1.5], ['decor', 'coral', 1.6]] },
  cave: { dir: 'crystal', files: ['hedgehog-lo', 'gate', 'block', 'pickups', 'decor', 'bat-lo', 'golem', 'badger', 'panda', 'firefly', 'shop', 'town'], mon: { hedge: ['mob', 'hedgehog', 1.5, 0], cbat: ['maps', 'batbot', 1.2, 0.5, 'bat'], golem: ['maps', 'gorilla', 1.2, 0, 'golem'] }, npc: { chief: ['badger', 1.0], keeper: ['panda', 1.0], client: ['firefly', 1.0] }, shop: ['shop', 1.0], town: 1, gear: 1, gate: 'mob', gs: 1.1, dz: 0.7, bs: 1.8, pick: { pcrys: 'purple', scrys: 'cyan', gmush: 'mushroom', gold: 'gold' }, lamp: ['decor', 'lantern', 1.9], small: [['decor', 'crystals', 1.4], ['decor', 'mushrooms', 1.3], ['decor', 'spires', 1.5], ['decor', 'crystals', 1.6]] },
  jungle: { dir: 'jungle', files: ['bushling-lo', 'gate', 'log', 'pickups', 'palm', 'fern', 'ruin', 'bromeliad', 'shroom-lo', 'gorilla', 'sloth', 'toucan', 'monkey', 'shop', 'town'], mon: { bush: ['maps', 'bushling', 1.4, 0], shroom: ['maps', 'shroom', 1.35, 0], gorilla: ['maps', 'gorilla', 1.3, 0] }, npc: { chief: ['sloth', 1.0], keeper: ['toucan', 1.0], client: ['monkey', 1.0] }, shop: ['shop', 1.0], town: 1, gear: 1, gate: 'maps', gs: 1.15, dz: 0.51, bs: 1.9, pick: { berry: 'berry', banana: 'banana', bflower: 'bloom', mush: 'mushroom' }, block: 'log' },
  gate: { dir: 'palace', files: ['wisp-lo', 'gate', 'block', 'pickups', 'decor', 'goblin-lo', 'haetae', 'tiger', 'magpie', 'crane', 'shop', 'town'], mon: { wisp: ['mob', 'wisp', 1.4, 0.9], goblin: ['mob', 'goblin', 1.3, 0], haetae: ['mob', 'haetae', 1.6, 0] }, npc: { chief: ['tiger', 1.0, 'tiger'], keeper: ['magpie', 1.0, 'magpie'], client: ['crane', 1.0, 'crane'] }, shop: ['shop', 1.0], town: 1, gear: 1, gate: 'mob', gs: 1.15, dz: 0.6, bs: 1.6, pick: { pouch: 'pouch', yeop: 'coin', pine: 'pinecone', mugung: 'mugunghwa' } },
  desert: { dir: 'desert', files: ['scorpion-lo', 'gate', 'block', 'pickups', 'cactus', 'rocks', 'tent', 'columns', 'ghost-lo', 'hippo', 'meerkat', 'armadillo', 'ostrich', 'shop', 'town'], mon: { scorp: ['maps', 'scorpion', 1.4, 0], ghost: ['maps', 'ghost', 1.3, 0], hippo: ['maps', 'hippo', 1.45, 0] }, npc: { chief: ['meerkat', 1.0], keeper: ['armadillo', 1.0], client: ['ostrich', 1.0] }, shop: ['shop', 1.0], town: 1, gear: 1, gate: 'maps', gs: 1.1, dz: 1.16, bs: 2.0, pick: { rose: 'rose', cfruit: 'fruit', gpot: 'urn', sgem: 'gem' }, lamp: ['cactus', null, 1.3], small: [['rocks', null, 1.0], ['tent', null, 1.0], ['columns', null, 1.0], ['rocks', null, 1.2]] },
  cyber: { dir: 'cyber', files: ['drone-lo', 'gate', 'block', 'pickups', 'lamp', 'tree', 'bench', 'vending', 'batbot-lo', 'cleaner', 'raccoon', 'hamster', 'owl', 'shop', 'town'], mon: { drone: ['maps', 'drone', 1.5, 0], bat: ['maps', 'batbot', 1.3, 0.5], cleaner: ['maps', 'cleaner', 1.55, 0] }, npc: { chief: ['raccoon', 1.0], keeper: ['hamster', 1.0], client: ['owl', 1.0] }, shop: ['shop', 1.05], town: 1, gear: 1, gate: 'maps', gs: 1.1, dz: 0.96, bs: 2.0, pick: { battery: 'battery', gear: 'gear', orb: 'orb', chip: 'chip' }, lamp: ['lamp', null, 1.45], small: [['tree', null, 1.1], ['bench', null, 1.1], ['vending', null, 1.0], ['tree', null, 1.25]] },
};
const RMR = () => (window.OXProps && RM[S.reg]) || null;
const RMF = f => (RMR() && RMR().block && f === 'block' ? (f = RMR().block) : f) && RMR() && OXProps.geo(RMR().dir + '/' + f) ? RMR().dir + '/' + f : null;
function rmObj(f, node, sc, y) { const R = RMR(); if (!R || !window.OXMob) return null; const o = OXMob.pick(R.dir + '/' + f, node || undefined); if (!o) return null; const q = new W3.Group(); o.scale.setScalar(sc || 1); o.position.y = y || 0; q.add(o); return q; }
function modelGate(g, fz) { // 지역 입구 모델: 문 자리를 도형 아치 문과 같은 곳에 맞춰요
  const R = RMR(); if (!R || !R.gate || !(R.gate === 'mob' ? window.OXMob : window.OXMaps)) return false; const p = OXProps.make(R.dir + '/gate'); if (!p) return false;
  p.g.scale.setScalar(R.gs); p.g.position.set(GATE.x, 0, fz + 0.79 - R.dz * R.gs); g.add(p.g); world.mgate = { p, f: R.gate, u: -1 }; mgateSet(doorOK() ? 1 : 0); return true;
}
const LOD_D = 32, LOD_V = new W3.Vector3();
// 01-02: 몬스터 묶음처럼 (0,0)에 놓인 그릇은 안에 든 것의 자리가 달라서 거리로 숨기지 않아요(대장이 사라지던 원인)
function lodScan() { // 삼각형이 많은 장식(야자수·석등·담장 등)은 멀면 안 그려요. 입구와 여러 마리 몬스터는 늘 그려요
  const g = world.group; if (!g) return; world.lod = world.lod || [];
  for (const c of g.children) { if (world.lod.includes(c) || c.userData.noLod || Math.hypot(c.position.x - GATE.x, c.position.z - GATE.z) < 9) continue; if (c.position.x === 0 && c.position.z === 0 && c.children.length) continue; let t = 0, inst = false;
    c.traverse(m => { if (m.isInstancedMesh) inst = true; else if (m.isMesh && m.geometry) t += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; });
    if (!inst && t > 4000) world.lod.push(c); }
}
function soloHerd(f, kind, file) { // 대장은 한 마리뿐이라 자세한 모델 하나로 그려요(가벼운 폰용 모델은 다리가 각져 보여요). 여러 마리용과 쓰는 법이 같아요
  const p = OXProps.make(file); if (!p) return null; const g = new W3.Group(); g.userData.noLod = 1; g.add(p.g);
  return { g, commit() {}, set(i, o) { p.g.visible = !o.hide && Math.hypot((o.x || 0) - me.x, (o.z || 0) - me.z) < LOD_D + 6; if (!p.g.visible) return; p.g.position.set(o.x || 0, o.y || 0, o.z || 0); p.g.rotation.y = o.ry || 0; p.g.scale.set((o.s || 1) * (o.sx || 1), (o.s || 1) * (o.sy || 1), (o.s || 1) * (o.sx || 1)); if (o.fl || p.fl) { p.fl = o.fl; flashMats(p.g, o.fl || 0); }
    if (f === 'mob') { if (window.OXFolk && OXFolk.pose[kind]) OXFolk.one(p, kind, Object.assign({ seed: 3 }, o)); else OXMob.one(p, kind, o); }
    else { OXMaps.pose(kind, p, o); if (window.OXNpc) OXNpc.blink(p, o.t || 0, 3); } } };
}
function mgateSet(u) { const M = world.mgate; if (!M || M.u === u) return; M.u = u; if (M.f === 'mob') OXMob.gate(M.p, u); else OXMaps.door(M.p, u); }
function pickKind() { let r = Math.random(); for (const k in PICK) { r -= PICK[k][3]; if (r <= 0) return k; } return PK; }
function pickShape(k) {
  if (ART.pickup[k]) return artObj(ART.pickup[k], 0.8);
  { const R = RMR(), o = R && R.pick && R.pick[k] && rmObj('pickups', R.pick[k], 1.7, 0.42); if (o) return o; } // 지역 모델의 모으는 물건
  if (JPICK[k]) return JPICK[k](PICK[k][1]);
  if (DPICK[k]) return DPICK[k](PICK[k][1]);
  if (SPICK[k]) return SPICK[k](PICK[k][1]);
  if (CPICK[k]) return CPICK[k](PICK[k][1]);
  if (GPICK[k]) return GPICK[k](PICK[k][1]);
  if (S.reg !== 'beach') { const q = new W3.Group(), c = PICK[k][1]; // 사이버: 배터리·톱니바퀴·에너지 구슬·칩(도형)
    if (k === 'battery') { mesh(new W3.CylinderGeometry(0.17, 0.17, 0.55, 12), LM(c), 0, 0.3, 0, q); mesh(new W3.CylinderGeometry(0.08, 0.08, 0.08, 8), LM(0xdee2e6), 0, 0.62, 0, q); mesh(new W3.CylinderGeometry(0.175, 0.175, 0.12, 12), BM(0x63e6be), 0, 0.42, 0, q); }
    else if (k === 'gear') { const gg = mesh(new W3.CylinderGeometry(0.3, 0.3, 0.1, 10), LM(c), 0, 0.35, 0, q); gg.rotation.x = Math.PI / 2; for (let i = 0; i < 8; i++) { const t = mesh(new W3.BoxGeometry(0.12, 0.12, 0.1), LM(c), Math.cos(i / 8 * Math.PI * 2) * 0.34, 0.35 + Math.sin(i / 8 * Math.PI * 2) * 0.34, 0, q); t.rotation.z = i / 8 * Math.PI * 2; } }
    else if (k === 'orb') { mesh(new W3.SphereGeometry(0.24, 14, 10), new W3.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.85 }), 0, 0.38, 0, q); mesh(new W3.SphereGeometry(0.11, 10, 8), BM(0xfff0f6), 0, 0.38, 0, q); }
    else { mesh(new W3.BoxGeometry(0.45, 0.07, 0.45), LM(0x087f5b), 0, 0.12, 0, q); mesh(new W3.BoxGeometry(0.26, 0.09, 0.26), BM(c), 0, 0.17, 0, q); for (let i = -1; i <= 1; i++) for (const sx of [-1, 1]) mesh(new W3.BoxGeometry(0.1, 0.03, 0.05), LM(0xfcc419), sx * 0.27, 0.12, i * 0.13, q); }
    return q; }
  const PU = MD('pickups'), nm = { fan: 'scallop', conch: 'conch', star: 'starfish', pearl: 'clam' }[k];
  if (PU && PU.nodes[nm]) { for (const n in PU.nodes) if (n !== nm && PU.g.getObjectByName(n)) PU.g.getObjectByName(n).visible = false; const q = new W3.Group(), o = PU.g.getObjectByName(nm); o.position.set(0, 0, 0); PU.g.position.y = 0.42; PU.g.scale.setScalar(1.6); q.add(PU.g); return q; }
  const q = new W3.Group(), mat = new W3.MeshLambertMaterial({ color: PICK[k][1] });
  if (k === 'fan') { const m = new W3.Mesh(new W3.SphereGeometry(0.32, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat); m.scale.set(1, 0.5, 1); q.add(m); }
  else if (k === 'conch') { const m = new W3.Mesh(new W3.ConeGeometry(0.22, 0.6, 8), mat); m.rotation.z = Math.PI / 2; m.position.y = 0.2; q.add(m); }
  else if (k === 'star') { const m = new W3.Mesh(new W3.CylinderGeometry(0.38, 0.38, 0.08, 5), mat); m.position.y = 0.05; q.add(m); }
  else { const sh = new W3.Mesh(new W3.SphereGeometry(0.3, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), new W3.MeshLambertMaterial({ color: 0x748ffc })); sh.scale.set(1, 0.45, 1); q.add(sh); const pe = new W3.Mesh(new W3.SphereGeometry(0.12, 10, 8), mat); pe.position.y = 0.14; q.add(pe); }
  return q;
}
function placePick(s) {
  if (s.m) world.group.remove(s.m); s.k = pickKind(); s.m = pickShape(s.k); const p = randSpot(); s.x = p.x; s.z = p.z; s.m.position.set(p.x, 0.05, p.z); world.group.add(s.m); s.gone = 0;
}
function signTex(txt, fg, bg, notes) { // 앞면 글씨 판(도형 자리용)
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = notes ? 150 : 72; const c = cv.getContext('2d');
  c.fillStyle = bg; c.fillRect(0, 0, cv.width, cv.height); c.fillStyle = fg; c.font = 'bold 40px Jua, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, 128, notes ? 32 : 38);
  if (notes) { for (let i = 0; i < 3; i++) { c.fillStyle = ['#fff9db', '#e7f5ff', '#fff0f6'][i]; c.fillRect(20 + i * 78, 66, 64, 70); c.fillStyle = '#868e96'; for (let k = 0; k < 4; k++) c.fillRect(28 + i * 78, 80 + k * 13, 48, 4); } }
  const m = new W3.Mesh(new W3.PlaneGeometry(notes ? 2.05 : 1.7, notes ? 1.2 : 0.48), new W3.MeshBasicMaterial({ map: new W3.CanvasTexture(cv) })); return m;
}
// ---------- 그림이 오기 전 대신 쓰는 도형(몬스터·길막이·신전·장식). 그림·모델이 오면 바꿔요 ----------
const LM = c => new W3.MeshLambertMaterial({ color: c }), BM = (c, o) => new W3.MeshBasicMaterial(o == null ? { color: c } : { color: c, transparent: true, opacity: o, depthWrite: false });
function mesh(geo, mat, x, y, z, par) { const m = new W3.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); if (par) par.add(m); return m; }
function screenEyes(par, y, z, w, col, angry) { // 화면 얼굴: 까만 화면에 빛나는 눈
  mesh(new W3.PlaneGeometry(w, w * 0.55), BM(0x1b1f3b), 0, y, z, par);
  for (const sx of [-1, 1]) { const e = mesh(new W3.CircleGeometry(w * 0.11, 12), BM(col), sx * w * 0.2, y, z + 0.01, par); if (angry) { const br = mesh(new W3.PlaneGeometry(w * 0.26, w * 0.05), BM(col), sx * w * 0.2, y + w * 0.16, z + 0.01, par); br.rotation.z = -sx * 0.45; } e.scale.y = 1.1; }
}
function monShape(look) {
  const g = new W3.Group(), body = new W3.Group(); g.add(body); g.userData.body = body;
  if (look === 'crab') { const mat = LM(0xfa5252), b = mesh(new W3.SphereGeometry(0.5, 12, 8), mat, 0, 0.35, 0, body); b.scale.set(1.2, 0.6, 0.9); for (const sx of [-1, 1]) mesh(new W3.SphereGeometry(0.22, 8, 6), mat, sx * 0.55, 0.45, 0.45, body); }
  else if (look === 'hermit') { // 소라게: 작은 빨간 몸 + 등에 주황 소라 껍데기
    const mat = LM(0xff6b6b), b = mesh(new W3.SphereGeometry(0.36, 12, 8), mat, 0, 0.3, 0.15, body); b.scale.set(1.1, 0.7, 1);
    for (const sx of [-1, 1]) { mesh(new W3.SphereGeometry(0.17, 8, 6), mat, sx * 0.38, 0.32, 0.5, body); mesh(new W3.SphereGeometry(0.07, 8, 6), BM(0x222222), sx * 0.12, 0.55, 0.45, body); }
    const sh = mesh(new W3.ConeGeometry(0.42, 0.9, 12), LM(0xffa94d), 0, 0.62, -0.2, body); sh.rotation.x = -0.9; mesh(new W3.TorusGeometry(0.3, 0.07, 8, 16), LM(0xe8590c), 0, 0.5, -0.05, body).rotation.x = 0.7; }
  else if (look === 'octo') { // 왕 문어(대장): 큰 분홍 머리 + 다리 8개 + 왕관
    const mat = LM(0xf783ac), h = mesh(new W3.SphereGeometry(1.1, 18, 14), mat, 0, 1.55, 0, body); h.scale.set(1, 1.1, 0.95);
    const legs = []; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, l = new W3.Group(); l.position.set(Math.sin(a) * 0.7, 0.55, Math.cos(a) * 0.7); l.rotation.y = a; const c = mesh(new W3.CylinderGeometry(0.12, 0.22, 1.1, 8), mat, 0, -0.1, 0.35, l); c.rotation.x = 1.1; body.add(l); legs.push(l); } g.userData.legs = legs;
    for (const sx of [-1, 1]) { mesh(new W3.SphereGeometry(0.26, 12, 10), BM(0xffffff), sx * 0.4, 1.7, 0.92, body); mesh(new W3.SphereGeometry(0.13, 10, 8), BM(0x222222), sx * 0.4, 1.66, 1.12, body); const br = mesh(new W3.BoxGeometry(0.4, 0.08, 0.05), BM(0x5c1a33), sx * 0.4, 2.02, 1.0, body); br.rotation.z = -sx * 0.4; }
    mesh(new W3.CylinderGeometry(0.45, 0.55, 0.4, 6), LM(0xfcc419), 0, 2.75, 0, body); }
  else if (look === 'drone') { // 꼬마 로봇 드론: 흰 동그란 몸, 보라·민트 띠, 화면 눈, 짧은 집게 팔, 바퀴 하나
    const b = mesh(new W3.SphereGeometry(0.5, 16, 12), LM(0xf8f9fa), 0, 0.75, 0, body);
    mesh(new W3.TorusGeometry(0.5, 0.05, 8, 24), BM(0x9775fa), 0, 0.75, 0, body).rotation.x = Math.PI / 2; mesh(new W3.TorusGeometry(0.44, 0.04, 8, 24), BM(0x63e6be), 0, 0.98, 0, body).rotation.x = Math.PI / 2;
    screenEyes(body, 0.8, 0.46, 0.5, 0x63e6be, 1);
    for (const sx of [-1, 1]) { const a = mesh(new W3.CylinderGeometry(0.05, 0.05, 0.4, 6), LM(0xadb5bd), sx * 0.55, 0.65, 0.15, body); a.rotation.z = sx * 1.1; mesh(new W3.SphereGeometry(0.09, 8, 6), BM(0x9775fa), sx * 0.72, 0.56, 0.22, body); }
    const wh = mesh(new W3.TorusGeometry(0.18, 0.07, 8, 16), LM(0x343a40), 0, 0.22, 0, g); wh.rotation.y = Math.PI / 2; g.userData.wheel = wh; }
  else if (look === 'bat') { // 해킹 박쥐 로봇: 남보라 몸, 네온 분홍 날개, 화면 눈, 심술 눈썹
    mesh(new W3.SphereGeometry(0.42, 14, 10), LM(0x5f3dc4), 0, 0, 0, body); screenEyes(body, 0.05, 0.4, 0.44, 0xff6bcb, 1);
    for (const sx of [-1, 1]) mesh(new W3.ConeGeometry(0.12, 0.28, 4), LM(0x5f3dc4), sx * 0.22, 0.42, 0, body);
    const wings = []; for (const sx of [-1, 1]) { const piv = new W3.Group(); piv.position.set(sx * 0.35, 0.05, 0); const sh = new W3.Shape(); sh.moveTo(0, 0); sh.lineTo(sx * 0.9, 0.35); sh.lineTo(sx * 0.75, -0.05); sh.lineTo(sx * 0.95, -0.3); sh.lineTo(sx * 0.45, -0.15); sh.lineTo(0, -0.2); const w = new W3.Mesh(new W3.ShapeGeometry(sh), new W3.MeshBasicMaterial({ color: 0xff6bcb, side: W3.DoubleSide })); piv.add(w); body.add(piv); wings.push([piv, sx]); } g.userData.wings = wings; body.position.y = 1.15; }
  else if (look === 'cleaner') { // 대장 청소 로봇: 큰 원통 몸, 두꺼운 집게 팔, 빨간 경고등 모자, 화난 화면 얼굴
    mesh(new W3.CylinderGeometry(0.95, 1.05, 1.9, 20), LM(0xe9ecef), 0, 1.15, 0, body); mesh(new W3.TorusGeometry(1.0, 0.07, 8, 28), BM(0x63e6be), 0, 0.55, 0, body).rotation.x = Math.PI / 2; mesh(new W3.TorusGeometry(0.97, 0.06, 8, 28), BM(0x9775fa), 0, 1.85, 0, body).rotation.x = Math.PI / 2;
    screenEyes(body, 1.45, 0.98, 1.0, 0xff6b6b, 1); mesh(new W3.CylinderGeometry(0.98, 0.98, 0.18, 20), LM(0xadb5bd), 0, 2.15, 0, body);
    const lamp = mesh(new W3.SphereGeometry(0.35, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), new W3.MeshBasicMaterial({ color: 0xff3b3b, transparent: true, opacity: 0.95 }), 0, 2.22, 0, body); g.userData.lamp = lamp;
    for (const sx of [-1, 1]) { const arm = new W3.Group(); arm.position.set(sx * 1.05, 1.35, 0.1); mesh(new W3.CylinderGeometry(0.16, 0.16, 0.9, 10), LM(0xadb5bd), sx * 0.3, -0.2, 0.25, arm).rotation.set(0.9, 0, sx * 0.4); for (const k of [-1, 1]) mesh(new W3.BoxGeometry(0.12, 0.45, 0.12), LM(0x495057), sx * 0.55 + k * 0.12, -0.45, 0.7, arm); body.add(arm); }
    for (const sx of [-0.55, 0.55]) mesh(new W3.TorusGeometry(0.28, 0.1, 8, 16), LM(0x343a40), sx, 0.28, 0, g).rotation.y = Math.PI / 2; }
  else if (look === 'bush') { // 덤불 몬스터: 둥근 초록 덤불 몸, 큰 눈과 심술 눈썹, 머리에 빨간 꽃, 짧은 뿌리 발
    const gm = LM(0x2f9e44); for (const [x, y, z, r] of [[0, 0.7, 0, 0.62], [0.42, 0.62, -0.1, 0.42], [-0.42, 0.62, -0.1, 0.42], [0, 1.15, -0.1, 0.42], [0.25, 0.45, 0.3, 0.35], [-0.25, 0.45, 0.3, 0.35]]) mesh(new W3.SphereGeometry(r, 12, 10), gm, x, y, z, body);
    for (const sx of [-1, 1]) { mesh(new W3.SphereGeometry(0.17, 12, 10), BM(0xffffff), sx * 0.22, 0.85, 0.55, body); mesh(new W3.SphereGeometry(0.08, 10, 8), BM(0x222222), sx * 0.22, 0.82, 0.68, body); const br = mesh(new W3.BoxGeometry(0.26, 0.06, 0.05), BM(0x1b4d22), sx * 0.22, 1.06, 0.6, body); br.rotation.z = -sx * 0.4; }
    for (let i = 0; i < 5; i++) { const pe = mesh(new W3.SphereGeometry(0.13, 8, 6), LM(0xe03131), Math.cos(i / 5 * 6.28) * 0.15, 1.55, -0.1 + Math.sin(i / 5 * 6.28) * 0.15, body); pe.scale.y = 0.5; } mesh(new W3.SphereGeometry(0.08, 8, 6), BM(0xffd43b), 0, 1.6, -0.1, body);
    for (const sx of [-0.25, 0.25]) mesh(new W3.CylinderGeometry(0.07, 0.11, 0.3, 6), LM(0x8a5a2b), sx, 0.12, 0.05, g); }
  else if (look === 'shroom') { // 독버섯 병정: 빨간 갓에 흰 점, 통통한 몸, 짧은 팔다리
    mesh(new W3.CylinderGeometry(0.3, 0.36, 0.6, 14), LM(0xfff4e6), 0, 0.55, 0, body);
    const cap = mesh(new W3.SphereGeometry(0.62, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), LM(0xe03131), 0, 0.82, 0, body); cap.scale.y = 0.7;
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const d = mesh(new W3.SphereGeometry(0.09, 8, 6), BM(0xffffff), Math.sin(a) * 0.42, 1.08, Math.cos(a) * 0.42, body); d.scale.y = 0.5; } mesh(new W3.SphereGeometry(0.1, 8, 6), BM(0xffffff), 0, 1.25, 0, body);
    for (const sx of [-1, 1]) { mesh(new W3.SphereGeometry(0.08, 10, 8), BM(0x222222), sx * 0.12, 0.62, 0.3, body); const br = mesh(new W3.BoxGeometry(0.15, 0.04, 0.04), BM(0x5c1a1a), sx * 0.12, 0.74, 0.31, body); br.rotation.z = -sx * 0.45; mesh(new W3.CylinderGeometry(0.06, 0.06, 0.3, 6), LM(0xfff4e6), sx * 0.38, 0.5, 0, body).rotation.z = sx * 0.6; mesh(new W3.CylinderGeometry(0.08, 0.08, 0.25, 6), LM(0xd0bfa8), sx * 0.13, 0.12, 0, g); } }
  else if (look === 'gorilla') { // 대장 덩굴 고릴라: 이끼 초록 몸, 머리에 큰 꽃, 두꺼운 팔
    const mm = LM(0x2b8a3e), vine = LM(0x5c940d), b = mesh(new W3.SphereGeometry(1.05, 18, 14), mm, 0, 1.35, 0, body); b.scale.set(1.15, 1, 0.9);
    const h = mesh(new W3.SphereGeometry(0.62, 16, 12), mm, 0, 2.5, 0.2, body); mesh(new W3.SphereGeometry(0.42, 14, 10), LM(0xb5e48c), 0, 2.38, 0.62, body).scale.set(1.1, 0.75, 0.6);
    for (const sx of [-1, 1]) { mesh(new W3.SphereGeometry(0.11, 10, 8), BM(0x222222), sx * 0.2, 2.6, 0.72, body); const br = mesh(new W3.BoxGeometry(0.28, 0.07, 0.05), BM(0x14401e), sx * 0.2, 2.78, 0.72, body); br.rotation.z = -sx * 0.4;
      const arm = mesh(new W3.CylinderGeometry(0.3, 0.38, 1.6, 12), mm, sx * 1.25, 1.1, 0.2, body); arm.rotation.z = sx * 0.25; mesh(new W3.SphereGeometry(0.42, 12, 10), mm, sx * 1.42, 0.35, 0.3, body);
      mesh(new W3.CylinderGeometry(0.28, 0.3, 0.6, 10), mm, sx * 0.5, 0.3, 0, g); }
    for (let i = 0; i < 6; i++) { const v = mesh(new W3.TorusGeometry(1.0 + (i % 2) * 0.05, 0.05, 6, 24, Math.PI * 1.2), vine, 0, 0.8 + i * 0.28, 0, body); v.rotation.set(Math.PI / 2 + (i % 2 ? 0.2 : -0.2), 0, i); }
    for (let i = 0; i < 6; i++) { const pe = mesh(new W3.SphereGeometry(0.22, 10, 8), LM(0xff6b9a), Math.cos(i / 6 * 6.28) * 0.28, 3.12, 0.1 + Math.sin(i / 6 * 6.28) * 0.28, body); pe.scale.y = 0.45; } mesh(new W3.SphereGeometry(0.15, 10, 8), BM(0xffd43b), 0, 3.18, 0.1, body); }
  else if (look === 'scorp') { // 꼬마 전갈: 동글동글 주황 몸, 작은 집게 두 개, 말린 꼬리 끝 둥근 방울
    const om = LM(0xff922b); const b = mesh(new W3.SphereGeometry(0.45, 14, 10), om, 0, 0.35, 0, body); b.scale.set(1, 0.65, 1.2);
    for (const sx of [-1, 1]) { const a = mesh(new W3.CylinderGeometry(0.06, 0.06, 0.45, 6), om, sx * 0.38, 0.32, 0.45, body); a.rotation.set(1.2, 0, -sx * 0.5); mesh(new W3.SphereGeometry(0.15, 10, 8), om, sx * 0.48, 0.35, 0.72, body).scale.set(1, 0.7, 1.3); mesh(new W3.SphereGeometry(0.1, 10, 8), BM(0xffffff), sx * 0.15, 0.55, 0.45, body); mesh(new W3.SphereGeometry(0.05, 8, 6), BM(0x222222), sx * 0.15, 0.55, 0.54, body); for (let k = 0; k < 3; k++) { const l = mesh(new W3.CylinderGeometry(0.03, 0.03, 0.35, 5), LM(0xe8590c), sx * 0.42, 0.15, -0.2 + k * 0.22, body); l.rotation.z = sx * 1.0; } }
    const tail = new W3.Group(); tail.position.set(0, 0.4, -0.45); body.add(tail); for (let k = 0; k < 4; k++) mesh(new W3.SphereGeometry(0.13 - k * 0.01, 10, 8), om, 0, Math.sin(k * 0.7) * 0.4 + k * 0.08, -Math.cos(k * 0.7) * 0.25 + 0.1, tail); mesh(new W3.SphereGeometry(0.15, 10, 8), LM(0xfcc419), 0, 0.75, 0.15, tail); g.userData.tail = tail; }
  else if (look === 'ghost') { // 모래 유령: 모래로 된 통통한 물방울 몸, 작은 손, 큰 눈
    const sm = new W3.MeshLambertMaterial({ color: 0xf2c98a, transparent: true, opacity: 0.92 }); const b = mesh(new W3.SphereGeometry(0.45, 16, 12), sm, 0, 0, 0, body); const tip = mesh(new W3.ConeGeometry(0.42, 0.6, 16), sm, 0, -0.45, 0, body); tip.rotation.x = Math.PI;
    mesh(new W3.ConeGeometry(0.15, 0.35, 10), sm, 0, 0.52, -0.05, body).rotation.x = -0.4;
    for (const sx of [-1, 1]) { mesh(new W3.SphereGeometry(0.12, 10, 8), BM(0xffffff), sx * 0.16, 0.08, 0.38, body); mesh(new W3.SphereGeometry(0.06, 8, 6), BM(0x222222), sx * 0.16, 0.06, 0.48, body); const br = mesh(new W3.BoxGeometry(0.17, 0.04, 0.04), BM(0x7a4b1c), sx * 0.16, 0.24, 0.42, body); br.rotation.z = -sx * 0.4; mesh(new W3.SphereGeometry(0.1, 8, 6), sm, sx * 0.48, -0.1, 0.1, body); }
    body.position.y = 1.15; }
  else if (look === 'hippo') { // 대장 붕대 하마: 크림색 붕대를 감은 통통한 하마, 금색·남색 머리띠
    const cm = LM(0xf3e8d0); const b = mesh(new W3.SphereGeometry(1.1, 18, 14), cm, 0, 1.25, 0, body); b.scale.set(1.15, 1, 1.25);
    const h = mesh(new W3.SphereGeometry(0.7, 16, 12), cm, 0, 2.05, 0.85, body); h.scale.set(1.1, 0.9, 1); const sn = mesh(new W3.SphereGeometry(0.55, 14, 10), cm, 0, 1.85, 1.35, body); sn.scale.set(1.2, 0.75, 0.8);
    for (const sx of [-1, 1]) { mesh(new W3.SphereGeometry(0.07, 8, 6), BM(0x7a5c3c), sx * 0.22, 1.9, 1.78, body); mesh(new W3.SphereGeometry(0.13, 10, 8), BM(0xffffff), sx * 0.3, 2.3, 1.38, body); mesh(new W3.SphereGeometry(0.07, 8, 6), BM(0x222222), sx * 0.3, 2.3, 1.5, body); mesh(new W3.SphereGeometry(0.16, 10, 8), cm, sx * 0.48, 2.62, 0.75, body); mesh(new W3.CylinderGeometry(0.28, 0.3, 0.55, 10), cm, sx * 0.6, 0.28, 0.4, g); mesh(new W3.CylinderGeometry(0.28, 0.3, 0.55, 10), cm, sx * 0.6, 0.28, -0.5, g); }
    for (let i = 0; i < 6; i++) { const t = mesh(new W3.TorusGeometry(1.12 - Math.abs(i - 2.5) * 0.08, 0.05, 6, 28), LM(0xe2d3b0), 0, 0.7 + i * 0.22, 0, body); t.rotation.set(Math.PI / 2 + (i % 2 ? 0.18 : -0.18), 0, 0); t.scale.set(1.15, 1.25, 1); }
    const band = mesh(new W3.TorusGeometry(0.66, 0.08, 8, 24), LM(0xfcc419), 0, 2.38, 0.82, body); band.rotation.x = Math.PI / 2 - 0.2; const band2 = mesh(new W3.TorusGeometry(0.68, 0.05, 8, 24), LM(0x1c3faa), 0, 2.27, 0.84, body); band2.rotation.x = Math.PI / 2 - 0.2; }
  else if (look === 'puffer') { // 가시 복어: 빵빵한 보라 몸, 짧고 둥근 가시, 작은 지느러미, 큰 눈
    const pm = LM(0x9775fa); mesh(new W3.SphereGeometry(0.5, 16, 12), pm, 0, 0, 0, body);
    for (let i = 0; i < 18; i++) { const a = i * 2.39996, y = 1 - (i + 0.5) / 18 * 2, r = Math.sqrt(1 - y * y); const sp = mesh(new W3.ConeGeometry(0.06, 0.18, 6), LM(0xd0bfff), Math.cos(a) * r * 0.52, y * 0.52, Math.sin(a) * r * 0.52, body); sp.lookAt(Math.cos(a) * r * 2, y * 2, Math.sin(a) * r * 2); sp.rotateX(Math.PI / 2); }
    for (const sx of [-1, 1]) { mesh(new W3.SphereGeometry(0.14, 10, 8), BM(0xffffff), sx * 0.2, 0.1, 0.42, body); mesh(new W3.SphereGeometry(0.07, 8, 6), BM(0x222222), sx * 0.2, 0.08, 0.54, body); const br = mesh(new W3.BoxGeometry(0.2, 0.05, 0.04), BM(0x3b1f7a), sx * 0.2, 0.3, 0.46, body); br.rotation.z = -sx * 0.4; const fin = mesh(new W3.CircleGeometry(0.16, 8), new W3.MeshLambertMaterial({ color: 0xffd43b, side: W3.DoubleSide }), sx * 0.52, 0, 0, body); fin.rotation.y = Math.PI / 2; }
    const tl = mesh(new W3.ConeGeometry(0.18, 0.3, 8), LM(0xffd43b), 0, 0, -0.6, body); tl.rotation.x = -Math.PI / 2; body.position.y = 1.0; g.userData.puff = body; }
  else if (look === 'jelly') { // 전기 해파리: 투명한 분홍 갓, 노란 번개 무늬, 짧은 다리 여섯
    const dm = new W3.MeshLambertMaterial({ color: 0xf783ac, transparent: true, opacity: 0.8 }); const cap = mesh(new W3.SphereGeometry(0.55, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), dm, 0, 0, 0, body); cap.scale.y = 0.85;
    for (let k = 0; k < 3; k++) { const z = mesh(new W3.BoxGeometry(0.06, 0.25, 0.02), BM(0xffe066), Math.sin(k * 2.1) * 0.5, 0.18, Math.cos(k * 2.1) * 0.5, body); z.rotation.set(0, k * 2.1, 0.6); }
    const legs = []; for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2, l = mesh(new W3.CylinderGeometry(0.04, 0.02, 0.55, 5), dm, Math.sin(a) * 0.32, -0.28, Math.cos(a) * 0.32, body); legs.push(l); } g.userData.jl = legs;
    for (const sx of [-1, 1]) { mesh(new W3.SphereGeometry(0.11, 10, 8), BM(0xffffff), sx * 0.18, 0.22, 0.42, body); mesh(new W3.SphereGeometry(0.055, 8, 6), BM(0x222222), sx * 0.18, 0.2, 0.52, body); const br = mesh(new W3.BoxGeometry(0.17, 0.04, 0.04), BM(0x7a1f4a), sx * 0.18, 0.38, 0.45, body); br.rotation.z = -sx * 0.4; }
    body.position.y = 1.4; }
  else if (look === 'shark') { // 대장 해적 상어: 통통한 청회색 몸, 두 발로 서기, 안대와 해적 모자, 작고 둥근 이빨
    const sm = LM(0x748ba6); const b = mesh(new W3.SphereGeometry(1.0, 18, 14), sm, 0, 1.7, 0, body); b.scale.set(0.95, 1.45, 0.9); mesh(new W3.SphereGeometry(0.85, 16, 12), LM(0xf1f3f5), 0, 1.45, 0.25, body).scale.set(0.8, 1.2, 0.8);
    const fin = mesh(new W3.ConeGeometry(0.35, 0.8, 4), sm, 0, 3.0, -0.6, body); fin.rotation.x = -0.5;
    for (let k = 0; k < 5; k++) mesh(new W3.SphereGeometry(0.07, 8, 6), BM(0xffffff), -0.3 + k * 0.15, 1.95, 0.88, body);
    mesh(new W3.TorusGeometry(0.38, 0.05, 6, 16, Math.PI), BM(0x343a40), 0, 2.02, 0.86, body).rotation.z = Math.PI;
    mesh(new W3.SphereGeometry(0.13, 10, 8), BM(0xffffff), 0.32, 2.45, 0.78, body); mesh(new W3.SphereGeometry(0.07, 8, 6), BM(0x222222), 0.32, 2.45, 0.9, body); mesh(new W3.CircleGeometry(0.17, 12), BM(0x212529), -0.32, 2.45, 0.86, body); const strap = mesh(new W3.TorusGeometry(0.95, 0.03, 6, 24), BM(0x212529), 0, 2.5, 0, body); strap.rotation.set(Math.PI / 2, 0.25, 0);
    const hat = mesh(new W3.CylinderGeometry(0.9, 0.9, 0.08, 20), LM(0x212529), 0, 3.15, 0, body); hat.scale.z = 0.6; mesh(new W3.SphereGeometry(0.6, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), LM(0x212529), 0, 3.15, 0, body).scale.set(1, 0.7, 0.7);
    for (const sx of [-1, 1]) { const f = mesh(new W3.ConeGeometry(0.25, 0.8, 4), sm, sx * 0.95, 1.6, 0.1, body); f.rotation.z = sx * 2.2; mesh(new W3.CylinderGeometry(0.22, 0.26, 0.5, 10), sm, sx * 0.45, 0.25, 0.1, g); } }
  else if (look === 'hedge') { // 수정 고슴도치: 회보라 통통한 몸, 등에 보라 수정, 큰 눈
    const hm = LM(0x9a8fb5); const b = mesh(new W3.SphereGeometry(0.5, 14, 10), hm, 0, 0.42, 0, body); b.scale.set(1, 0.8, 1.15); const sn = mesh(new W3.SphereGeometry(0.2, 10, 8), LM(0xd8cfe8), 0, 0.38, 0.55, body); sn.scale.set(1, 0.8, 1.2); mesh(new W3.SphereGeometry(0.06, 8, 6), BM(0x222222), 0, 0.42, 0.78, body);
    for (let k = 0; k < 9; k++) { const a = k * 2.4, cr = mesh(new W3.ConeGeometry(0.09, 0.38, 5), new W3.MeshLambertMaterial({ color: 0x9775fa, emissive: 0x2b1a66 }), Math.cos(a) * 0.3, 0.72 + (k % 2) * 0.05, -0.15 + Math.sin(a) * 0.3, body); cr.rotation.set(-0.5 + Math.sin(a) * 0.3, 0, Math.cos(a) * 0.5); }
    for (const sx of [-1, 1]) { mesh(new W3.SphereGeometry(0.1, 10, 8), BM(0xffffff), sx * 0.18, 0.55, 0.45, body); mesh(new W3.SphereGeometry(0.05, 8, 6), BM(0x222222), sx * 0.18, 0.54, 0.54, body); const br = mesh(new W3.BoxGeometry(0.16, 0.04, 0.04), BM(0x2b2045), sx * 0.18, 0.68, 0.48, body); br.rotation.z = -sx * 0.4; for (const z of [-0.25, 0.25]) mesh(new W3.CylinderGeometry(0.06, 0.06, 0.18, 6), hm, sx * 0.25, 0.08, z, g); } }
  else if (look === 'cbat') { // 동굴 박쥐: 동글동글 남보라 몸, 귀 끝에 작은 수정
    mesh(new W3.SphereGeometry(0.4, 14, 10), LM(0x3b2f6b), 0, 0, 0, body);
    for (const sx of [-1, 1]) { mesh(new W3.SphereGeometry(0.11, 10, 8), BM(0xffffff), sx * 0.15, 0.06, 0.35, body); mesh(new W3.SphereGeometry(0.055, 8, 6), BM(0x222222), sx * 0.15, 0.05, 0.45, body); const br = mesh(new W3.BoxGeometry(0.16, 0.04, 0.04), BM(0xd0bfff), sx * 0.15, 0.22, 0.38, body); br.rotation.z = -sx * 0.4; mesh(new W3.ConeGeometry(0.11, 0.3, 4), LM(0x3b2f6b), sx * 0.22, 0.42, 0, body); mesh(new W3.OctahedronGeometry(0.07, 0), BM(0x74c0fc), sx * 0.22, 0.62, 0, body); }
    const wings = []; for (const sx of [-1, 1]) { const piv = new W3.Group(); piv.position.set(sx * 0.33, 0.05, 0); const sh = new W3.Shape(); sh.moveTo(0, 0); sh.lineTo(sx * 0.85, 0.3); sh.lineTo(sx * 0.7, -0.05); sh.lineTo(sx * 0.9, -0.28); sh.lineTo(sx * 0.4, -0.15); sh.lineTo(0, -0.2); piv.add(new W3.Mesh(new W3.ShapeGeometry(sh), new W3.MeshBasicMaterial({ color: 0x5f3dc4, side: W3.DoubleSide }))); body.add(piv); wings.push([piv, sx]); } g.userData.wings = wings; body.position.y = 1.15; }
  else if (look === 'golem') { // 대장 수정 골렘: 보라 바위 몸에 하늘색 수정, 두꺼운 팔, 작은 다리
    const rm = LM(0x6741d9), cm = new W3.MeshLambertMaterial({ color: 0x74c0fc, emissive: 0x0b3a66 }); const b = mesh(new W3.DodecahedronGeometry(1.15, 1), rm, 0, 1.6, 0, body); b.scale.set(1.1, 1, 0.9); const h = mesh(new W3.DodecahedronGeometry(0.6, 1), rm, 0, 2.85, 0.2, body);
    for (const sx of [-1, 1]) { mesh(new W3.SphereGeometry(0.13, 10, 8), BM(0xfff3bf), sx * 0.22, 2.9, 0.72, body); const br = mesh(new W3.BoxGeometry(0.28, 0.07, 0.06), BM(0x1b1640), sx * 0.22, 3.08, 0.72, body); br.rotation.z = -sx * 0.35; const arm = mesh(new W3.DodecahedronGeometry(0.5, 0), rm, sx * 1.4, 1.5, 0.2, body); arm.scale.set(0.8, 1.5, 0.8); mesh(new W3.DodecahedronGeometry(0.45, 0), rm, sx * 1.5, 0.55, 0.35, body); mesh(new W3.CylinderGeometry(0.3, 0.32, 0.5, 8), rm, sx * 0.5, 0.25, 0, g); }
    for (const [x, y, z, r] of [[0.5, 2.3, -0.6, 0.35], [-0.6, 1.9, -0.7, 0.3], [0, 3.35, 0, 0.3], [0.9, 1.4, 0.5, 0.22], [-0.3, 2.4, 0.8, 0.18]]) { const c = mesh(new W3.ConeGeometry(r * 0.6, r * 2.4, 5), cm, x, y, z, body); c.rotation.set(z * 0.6, 0, -x * 0.5); } }
  else if (look === 'wisp') { // 꼬마 도깨비불: 통통한 파란 불꽃 몸, 뿔 하나, 큰 눈, 짧은 손
    const fm = new W3.MeshBasicMaterial({ color: 0x4dabf7, transparent: true, opacity: 0.9 }); mesh(new W3.SphereGeometry(0.42, 14, 10), fm, 0, 0, 0, body); const t = mesh(new W3.ConeGeometry(0.36, 0.7, 12), fm, 0, 0.5, 0, body); g.userData.flame = t; mesh(new W3.SphereGeometry(0.25, 10, 8), BM(0xd0ebff, 0.8), 0, -0.05, 0.12, body);
    mesh(new W3.ConeGeometry(0.06, 0.2, 6), LM(0xfff3bf), 0.12, 0.42, 0.25, body); for (const sx of [-1, 1]) { mesh(new W3.SphereGeometry(0.1, 10, 8), BM(0xffffff), sx * 0.15, 0.05, 0.37, body); mesh(new W3.SphereGeometry(0.05, 8, 6), BM(0x222222), sx * 0.15, 0.04, 0.46, body); const br = mesh(new W3.BoxGeometry(0.15, 0.04, 0.04), BM(0x1c3faa), sx * 0.15, 0.2, 0.4, body); br.rotation.z = -sx * 0.4; mesh(new W3.SphereGeometry(0.08, 8, 6), fm, sx * 0.45, -0.05, 0.1, body); }
    body.position.y = 1.1; }
  else if (look === 'goblin') { // 장난꾸러기 도깨비: 초록 피부 통통한 꼬마, 뿔 하나, 줄무늬 바지, 둥근 나무 방망이
    const sk = LM(0x69db7c); mesh(new W3.SphereGeometry(0.42, 14, 10), sk, 0, 0.95, 0, body); mesh(new W3.SphereGeometry(0.36, 14, 10), sk, 0, 1.55, 0.05, body); mesh(new W3.ConeGeometry(0.08, 0.28, 6), LM(0xfff3bf), 0, 1.98, 0.05, body);
    const pants = mesh(new W3.CylinderGeometry(0.42, 0.38, 0.45, 12), LM(0xffd43b), 0, 0.62, 0, body); for (const y of [0.5, 0.72]) mesh(new W3.CylinderGeometry(0.43, 0.43, 0.06, 12), LM(0x1c3faa), 0, y, 0, body);
    for (const sx of [-1, 1]) { mesh(new W3.SphereGeometry(0.1, 10, 8), BM(0xffffff), sx * 0.13, 1.6, 0.32, body); mesh(new W3.SphereGeometry(0.05, 8, 6), BM(0x222222), sx * 0.13, 1.59, 0.41, body); const br = mesh(new W3.BoxGeometry(0.15, 0.04, 0.04), BM(0x1b4d22), sx * 0.13, 1.74, 0.35, body); br.rotation.z = -sx * 0.4; mesh(new W3.CylinderGeometry(0.1, 0.1, 0.35, 8), sk, sx * 0.17, 0.25, 0, g); }
    const club = new W3.Group(); club.position.set(0.5, 1.0, 0.1); mesh(new W3.CylinderGeometry(0.06, 0.06, 0.6, 6), LM(0x8a5a2b), 0, 0.25, 0, club); mesh(new W3.SphereGeometry(0.2, 10, 8), LM(0xa47e52), 0, 0.6, 0, club); club.rotation.z = -0.5; body.add(club); }
  else if (look === 'haetae') { // 돌 해태 대장: 연회색 돌 큰 해태, 구름 모양 갈기, 금색 방울 목걸이, 큰 눈
    const st = LM(0xced4da), dk = LM(0xadb5bd); const b = mesh(new W3.SphereGeometry(1.0, 18, 14), st, 0, 1.3, -0.2, body); b.scale.set(1.0, 0.95, 1.35); const h = mesh(new W3.SphereGeometry(0.75, 16, 12), st, 0, 2.35, 0.75, body);
    for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2; mesh(new W3.SphereGeometry(0.3, 10, 8), dk, Math.cos(a) * 0.8, 2.35 + Math.sin(a) * 0.75, 0.45, body); }
    mesh(new W3.SphereGeometry(0.4, 12, 10), st, 0, 2.1, 1.35, body).scale.set(1.2, 0.7, 0.7);
    for (const sx of [-1, 1]) { mesh(new W3.SphereGeometry(0.18, 12, 10), BM(0xffffff), sx * 0.3, 2.55, 1.32, body); mesh(new W3.SphereGeometry(0.09, 8, 6), BM(0x222222), sx * 0.3, 2.53, 1.48, body); const br = mesh(new W3.BoxGeometry(0.32, 0.08, 0.06), BM(0x495057), sx * 0.3, 2.82, 1.35, body); br.rotation.z = -sx * 0.4; mesh(new W3.ConeGeometry(0.12, 0.3, 6), dk, sx * 0.25, 3.15, 0.6, body); for (const z of [-0.9, 0.6]) mesh(new W3.CylinderGeometry(0.25, 0.3, 0.7, 10), st, sx * 0.6, 0.35, z, g); }
    const col = mesh(new W3.TorusGeometry(0.62, 0.07, 8, 24), LM(0xfcc419), 0, 1.75, 0.75, body); col.rotation.x = Math.PI / 2 - 0.3; mesh(new W3.SphereGeometry(0.18, 10, 8), LM(0xfcc419), 0, 1.5, 1.32, body); }
  return g;
}
function monAnim(c, T, i) { // 도형 몬스터 움직임(날개·다리·바퀴·경고등)
  const u = c.m.userData; if (u.wings) for (const [p, sx] of u.wings) p.rotation.z = sx * Math.sin(T * (c.stun > 0 ? 3 : 16) + i) * 0.6;
  if (u.body && c.K.fly) u.body.position.y = 1.15 + Math.sin(T * 3 + i) * 0.15;
  if (u.legs) u.legs.forEach((l, k) => { l.rotation.z = Math.sin(T * 4 + k) * 0.25; });
  if (u.wheel && c.moving) u.wheel.rotation.x += 0.3;
  if (u.flame) u.flame.scale.set(1, 1 + Math.sin(T * 10 + i) * 0.2, 1);
  if (u.puff) { const k = 1 + (c.cd > 1.2 ? 0.25 : 0) + Math.sin(T * 2 + i) * 0.05; u.puff.scale.setScalar(k); }
  if (u.jl) u.jl.forEach((l, k) => { l.rotation.x = Math.sin(T * 4 + k) * 0.3; });
  if (u.tail) u.tail.rotation.x = Math.sin(T * (c.cd > 1.2 ? 14 : 3) + i) * 0.25;
  if (u.lamp) u.lamp.material.opacity = 0.55 + Math.abs(Math.sin(T * 6)) * 0.45;
}
function nameTag(txt, fg, bg, crown) { // 머리 위 이름표(그림 판). 이모지는 폰 글꼴에서 네모로 깨져서 쓰지 않고, 대장 왕관은 선으로 그려요
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 56; const c = cv.getContext('2d');
  if (c && c.fillText) { c.font = 'bold 30px Jua, sans-serif'; const w = Math.min(254, ((c.measureText(txt) || {}).width || 120) + 28 + (crown ? 30 : 0)); c.fillStyle = bg || 'rgba(255,255,255,0.88)'; if (c.beginPath && c.arcTo) { const x = 128 - w / 2; c.beginPath(); c.moveTo(x + 18, 4); c.arcTo(x + w, 4, x + w, 52, 18); c.arcTo(x + w, 52, x, 52, 18); c.arcTo(x, 52, x, 4, 18); c.arcTo(x, 4, x + w, 4, 18); c.fill(); } c.fillStyle = fg || '#5f3dc4'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, crown ? 140 : 128, 30); if (crown && c.beginPath && c.lineTo) { const tw = (c.measureText(txt) || {}).width || 100, x = 140 - tw / 2 - 30; c.fillStyle = '#ffd43b'; c.beginPath(); c.moveTo(x, 40); c.lineTo(x, 18); c.lineTo(x + 7, 28); c.lineTo(x + 12, 14); c.lineTo(x + 17, 28); c.lineTo(x + 24, 18); c.lineTo(x + 24, 40); c.closePath(); c.fill(); } }
  const sp = new W3.Sprite(new W3.SpriteMaterial({ map: new W3.CanvasTexture(cv), transparent: true, depthWrite: false })); sp.scale.set(2.0, 0.44, 1); sp.renderOrder = 4; return sp;
}
function crateShape() { // 길막이: 네온 화물 상자(남보라 몸 + 민트 띠). 밀면 미끄러져요
  const q = new W3.Group(), b = mesh(new W3.BoxGeometry(2.7, 2.4, 2.7), LM(0x5f3dc4), 0, 1.2, 0, q);
  for (const y of [0.45, 1.95]) { const band = mesh(new W3.BoxGeometry(2.78, 0.18, 2.78), BM(0x63e6be), 0, y, 0, q); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) mesh(new W3.BoxGeometry(0.22, 2.46, 0.22), LM(0x7048e8), sx * 1.3, 1.2, sz * 1.3, q);
  q.userData.slide = 1; return q;
}
function buildDome(g) { // 스핑크스 방 입구(사이버): 둥근 미래형 건물, 네온 테두리 아치 문, 양옆 작은 스핑크스 석상과 화분. 문은 상자를 다 밀면 위로 열려요
  const mg = modelGate(g, GATE.z + 2.4); // 입구 모델이 있으면 둘레 네온 고리는 빼고, 뒤 건물은 작고 옅게 뒤로 물려서 문 안쪽을 뚫고 나오지 않게 해요
  const dome = mesh(new W3.SphereGeometry(9, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), LM(mg ? 0x9d8fe0 : 0x4c3f91), GATE.x, 0, GATE.z - (mg ? 9.5 : 4), g); if (mg) dome.scale.set(0.95, 0.5, 0.5); else dome.scale.set(1.3, 0.78, 0.8);
  if (!mg) for (const [r, y, c] of [[11.4, 0.3, 0xff8cc6], [10.6, 2.4, 0x63e6be], [8.2, 4.6, 0xff8cc6]]) { const t = mesh(new W3.TorusGeometry(r, 0.12, 8, 48), BM(c), GATE.x, y, GATE.z - 4, g); t.rotation.x = Math.PI / 2; t.scale.set(1, 0.8 * (r === 11.4 ? 1 : 1), 1); }
  const fz = GATE.z + 2.4; if (mg) return; archGate(g, 0x5f3dc4, 0x63e6be, 0xff8cc6, fz);
  for (const sx of [-1, 1]) { const st = new W3.Group(); st.position.set(GATE.x + sx * 4.3, 0, fz + 1.2); mesh(new W3.BoxGeometry(1.3, 0.7, 1.6), LM(0xadb5bd), 0, 0.35, 0, st); mesh(new W3.SphereGeometry(0.45, 12, 10), LM(0xced4da), 0, 1.1, 0.35, st); mesh(new W3.BoxGeometry(0.9, 0.6, 1.2), LM(0xced4da), 0, 0.95, -0.15, st); g.add(st);
    const pot = new W3.Group(); pot.position.set(GATE.x + sx * 6, 0, fz + 1.6); mesh(new W3.CylinderGeometry(0.5, 0.38, 0.7, 12), LM(0xf8f9fa), 0, 0.35, 0, pot); mesh(new W3.SphereGeometry(0.7, 12, 10), LM(0xfcc2d7), 0, 1.25, 0, pot); g.add(pot); }
}
function decoSet() { // 지역 장식(사이버): 둘레 네온 빌딩, 둥근 가로등, 벚나무 화분·흰 벤치·음료 자판기
  const towers = [0, 1, 2].map(i => { const q = new W3.Group(), h = [9, 12, 7][i], w = [4, 3.2, 5][i], col = [0x5f3dc4, 0x4263eb, 0x7048e8][i];
    mesh(new W3.BoxGeometry(w, h, w), LM(col), 0, h / 2, 0, q); for (let k = 1; k < h / 1.6; k++) mesh(new W3.BoxGeometry(w + 0.04, 0.12, w + 0.04), BM(k % 2 ? 0x63e6be : 0xff8cc6), 0, k * 1.6, 0, q); mesh(new W3.SphereGeometry(w * 0.32, 10, 8), BM(0xff8cc6), 0, h + 0.4, 0, q); return q; });
  const lamp = new W3.Group(); mesh(new W3.CylinderGeometry(0.1, 0.14, 3.4, 8), LM(0xdee2e6), 0, 1.7, 0, lamp); mesh(new W3.SphereGeometry(0.42, 14, 10), BM(0xc5f6fa), 0, 3.6, 0, lamp); mesh(new W3.TorusGeometry(0.45, 0.05, 6, 20), BM(0xff8cc6), 0, 3.6, 0, lamp).rotation.x = Math.PI / 2;
  const tree = new W3.Group(); mesh(new W3.CylinderGeometry(0.55, 0.42, 0.8, 12), LM(0xf8f9fa), 0, 0.4, 0, tree); mesh(new W3.CylinderGeometry(0.1, 0.12, 0.9, 6), LM(0x8a5a44), 0, 1.2, 0, tree); for (const [x, y, z, r] of [[0, 2.1, 0, 0.8], [0.5, 1.85, 0.2, 0.55], [-0.5, 1.9, -0.1, 0.6]]) mesh(new W3.SphereGeometry(r, 12, 10), LM(0xfcc2d7), x, y, z, tree);
  const bench = new W3.Group(); mesh(new W3.BoxGeometry(2.2, 0.15, 0.7), LM(0xf8f9fa), 0, 0.6, 0, bench); mesh(new W3.BoxGeometry(2.2, 0.6, 0.12), LM(0xf8f9fa), 0, 0.95, -0.3, bench); for (const sx of [-0.9, 0.9]) mesh(new W3.BoxGeometry(0.12, 0.6, 0.6), LM(0x9775fa), sx, 0.3, 0, bench);
  const vend = new W3.Group(); mesh(new W3.BoxGeometry(1.3, 2.3, 0.9), LM(0xff8cc6), 0, 1.15, 0, vend); mesh(new W3.PlaneGeometry(0.9, 1.3), BM(0xc5f6fa), 0, 1.4, 0.46, vend); for (let k = 0; k < 3; k++) mesh(new W3.CylinderGeometry(0.08, 0.08, 0.3, 8), BM([0xffe066, 0x63e6be, 0x9775fa][k]), -0.25 + k * 0.25, 1.4, 0.48, vend);
  return { towers, lamp, small: [tree, bench, vend, tree] };
}
// 바닥 무늬(그림이 오기 전 도형 무늬): 캔버스에 그려 반복해 깔아요. 그림(프롬프트 2·3번)이 오면 ART 자리로 바꿔요
function patTex(draw, rx, ry) { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d'); if (!c || !c.fillRect) return null; draw(c); const t = new W3.CanvasTexture(cv); t.wrapS = t.wrapT = W3.RepeatWrapping; t.repeat.set(rx, ry); return t; }
function patOn(m, t) { if (!m || !t) return; m.material.map = t; m.material.color.set(0xffffff); m.material.needsUpdate = true; }
const PAT = {
  cityPlaza: c => { c.fillStyle = '#9b92e0'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#a99fe8'; for (const [x, y] of [[0, 0], [64, 64]]) c.fillRect(x, y, 64, 64); c.fillStyle = '#8ff0d4'; c.fillRect(0, 0, 128, 2); c.fillRect(0, 0, 2, 128); c.fillRect(0, 63, 128, 2); c.fillRect(63, 0, 2, 128); c.fillStyle = '#ff8cc6'; for (const [x, y] of [[32, 32], [96, 96]]) { c.beginPath && (c.beginPath(), c.arc(x, y, 6, 0, 7), c.fill()); } },
  cityPath: c => { c.fillStyle = '#262a56'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#2f3468'; for (let r = 0; r < 4; r++) for (let k = 0; k < 2; k++) c.fillRect((r % 2) * 32 + k * 64 + 3, r * 32 + 3, 58, 26); c.fillStyle = '#74c0fc'; c.fillRect(0, 0, 128, 1); c.fillStyle = '#ff6bcb'; c.fillRect(0, 63, 128, 1); },
  desSand: c => { c.fillStyle = '#f0b176'; c.fillRect(0, 0, 128, 128); c.strokeStyle = '#e19a5c'; c.lineWidth = 3; if (c.beginPath && c.quadraticCurveTo) for (let i = 0; i < 6; i++) { const y = 10 + i * 21; c.beginPath(); c.moveTo(0, y); c.quadraticCurveTo(32, y - 8, 64, y); c.quadraticCurveTo(96, y + 8, 128, y); c.stroke(); } c.fillStyle = '#f7c792'; for (let i = 0; i < 20; i++) c.fillRect((i * 37) % 128, (i * 53) % 128, 2, 2); },
  desSlab: c => { c.fillStyle = '#e6b07a'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#c46a3c'; for (const [x, y, w, h] of [[3, 3, 58, 58], [67, 3, 58, 58], [3, 67, 58, 58], [67, 67, 58, 58]]) c.fillRect(x, y, w, h); c.fillStyle = '#b05c33'; for (const [x, y] of [[10, 10], [80, 20], [20, 90], [100, 100]]) c.fillRect(x, y, 14, 3); },
  seaSand: c => { c.fillStyle = '#7fd1c4'; c.fillRect(0, 0, 128, 128); c.strokeStyle = '#96dccf'; c.lineWidth = 3; if (c.beginPath && c.quadraticCurveTo) for (let i = 0; i < 5; i++) { const y = 12 + i * 26; c.beginPath(); c.moveTo(0, y); c.quadraticCurveTo(32, y - 6, 64, y); c.quadraticCurveTo(96, y + 6, 128, y); c.stroke(); } c.fillStyle = '#f3a9c0'; for (const [x, y] of [[20, 40], [90, 100], [70, 20]]) c.fillRect(x, y, 5, 3); c.fillStyle = '#f8f9fa'; for (const [x, y] of [[100, 50], [40, 90]]) c.fillRect(x, y, 3, 3); },
  seaStone: c => { c.fillStyle = '#5fb8b0'; c.fillRect(0, 0, 128, 128); for (const [x, y, r, col] of [[24, 24, 20, '#9ad8e8'], [80, 20, 18, '#f3a9c0'], [110, 64, 16, '#9ad8e8'], [44, 72, 22, '#f3a9c0'], [96, 106, 18, '#9ad8e8'], [12, 108, 14, '#9ad8e8']]) { c.fillStyle = col; c.beginPath && (c.beginPath(), c.arc(x, y, r, 0, 7), c.fill()); } },
  cavRock: c => { c.fillStyle = '#4c3f7a'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#56488a'; for (const [x, y, w, h] of [[10, 14, 40, 22], [70, 8, 46, 26], [24, 62, 50, 30], [84, 70, 36, 24], [6, 104, 30, 18]]) c.fillRect(x, y, w, h); c.fillStyle = '#d0bfff'; for (const [x, y] of [[30, 40], [100, 50], [60, 110], [112, 112], [14, 80]]) c.fillRect(x, y, 3, 3); },
  cavSlab: c => { c.fillStyle = '#74c0fc'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#b197fc'; for (const [x, y] of [[2, 2], [66, 2], [2, 66], [66, 66]]) c.fillRect(x, y, 60, 60); c.fillStyle = '#c4b0fd'; for (const [x, y] of [[10, 10], [74, 74]]) c.fillRect(x, y, 30, 6); },
  palYard: c => { c.fillStyle = '#c9ccd1'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#d6d9dd'; for (const [x, y, w, h] of [[2, 2, 76, 44], [82, 2, 44, 44], [2, 50, 40, 76], [46, 50, 80, 36], [46, 90, 80, 36]]) c.fillRect(x, y, w, h); c.fillStyle = '#7cb864'; for (const [x, y] of [[78, 30], [42, 100], [100, 86]]) c.fillRect(x, y, 4, 6); },
  palPath: c => { c.fillStyle = '#d9cbb0'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#efe2c4'; for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) c.fillRect(k * 32 + 2, r * 32 + 2, 28, 28); },
  junGrass: c => { c.fillStyle = '#4f9a40'; c.fillRect(0, 0, 128, 128); const r = n => (Math.sin(n * 12.9898) * 43758.5453) % 1; for (let i = 0; i < 70; i++) { const x = Math.abs(r(i)) * 128, y = Math.abs(r(i + 99)) * 128; c.fillStyle = i % 3 ? '#5fae4b' : '#3f8433'; c.fillRect(x, y, 3, 7); } c.fillStyle = '#8cc35a'; for (let i = 0; i < 6; i++) { const x = Math.abs(r(i + 7)) * 120, y = Math.abs(r(i + 33)) * 120; c.beginPath && (c.beginPath(), c.ellipse ? c.ellipse(x, y, 6, 3, i, 0, 7) : c.arc(x, y, 4, 0, 7), c.fill()); } },
  junDirt: c => { c.fillStyle = '#9a7650'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#b4906a'; for (const [x, y, w, h] of [[8, 10, 30, 18], [60, 6, 40, 22], [20, 50, 36, 24], [76, 46, 34, 20], [6, 90, 28, 22], [50, 88, 44, 26], [104, 92, 22, 18]]) { c.beginPath && (c.beginPath(), c.ellipse ? c.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, 7) : c.arc(x + w / 2, y + h / 2, h / 2, 0, 7), c.fill()); } c.fillStyle = '#5c940d'; for (const [x, y] of [[44, 34], [108, 30], [40, 80], [96, 76]]) c.fillRect(x, y, 6, 4); },
};
function floorPats(a, b, c) { const len = world.flats[1] ? world.flats[1].geometry.parameters.height : 30; patOn(world.sand, patTex(a, 22, 22)); patOn(world.flats[0], patTex(b, 6, 6)); patOn(world.flats[1], patTex(c, 1, Math.round(len / 3))); }
function cityDeco(g, pathLen) { // 타일 바닥(연보라 큰 타일 + 민트 빛줄기), 빛나는 길(짙은 남색 + 분홍·하늘 네온 선), 마을 소품 4(배달 드론·홀로그램 안내판·전동 킥보드·네온 울타리)
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d');
  if (c && c.fillRect) { c.fillStyle = '#6d64b8'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#7469c0'; c.fillRect(0, 0, 64, 64); c.fillRect(64, 64, 64, 64); c.fillStyle = '#8ff0d4'; c.fillRect(0, 0, 128, 3); c.fillRect(0, 0, 3, 128); c.fillRect(0, 63, 128, 2); c.fillRect(63, 0, 2, 128); }
  const t = new W3.CanvasTexture(cv); t.wrapS = t.wrapT = W3.RepeatWrapping; t.repeat.set(16, 16); world.sand.material.map = t; world.sand.material.color.set(0xffffff); world.sand.material.needsUpdate = true;
  patOn(world.flats[0], patTex(PAT.cityPlaza, 6, 6)); if (world.flats[1]) patOn(world.flats[1], patTex(PAT.cityPath, 1, Math.round(world.flats[1].geometry.parameters.height / 3)));
  const ang = Math.atan2(GATE.x - CHIEF.x, GATE.z + 4 - CHIEF.z), mx = (CHIEF.x + GATE.x) / 2, mz = (CHIEF.z + GATE.z + 4) / 2;
  if (!REG.ground) for (const [off, col] of [[-1.6, 0xff6bcb], [1.6, 0x74c0fc]]) { const ln = mesh(new W3.PlaneGeometry(0.22, pathLen), BM(col), mx + Math.cos(ang) * off, 0.02, mz - Math.sin(ang) * off, g); ln.rotation.x = -Math.PI / 2; ln.rotation.z = ang; }
  // 길 그림(REG.ground)이 있으면 위의 예전 네온 직선은 빼요
  const ring = mesh(new W3.RingGeometry(10.6, 11, 48), BM(0x63e6be), -22, 0.02, 0, g); ring.rotation.x = -Math.PI / 2;
  const P = [];
  { const q = new W3.Group(); mesh(new W3.BoxGeometry(0.9, 0.25, 0.9), LM(0xf8f9fa), 0, 0, 0, q); for (const [x, z] of [[-0.55, -0.55], [0.55, -0.55], [-0.55, 0.55], [0.55, 0.55]]) mesh(new W3.CylinderGeometry(0.28, 0.28, 0.04, 12), BM(0x63e6be, 0.7), x, 0.15, z, q); mesh(new W3.BoxGeometry(0.5, 0.4, 0.5), LM(0xffd43b), 0, -0.35, 0, q); q.position.set(-15, 2.6, 4); q.userData.hover = 1; P.push(q); }
  { const q = new W3.Group(); mesh(new W3.CylinderGeometry(0.35, 0.45, 0.25, 12), LM(0x495057), 0, 0.12, 0, q); const h = mesh(new W3.PlaneGeometry(1.8, 1.2), new W3.MeshBasicMaterial({ color: 0x74c0fc, transparent: true, opacity: 0.55, side: W3.DoubleSide, depthWrite: false }), 0, 1.3, 0, q); for (let k = 0; k < 3; k++) mesh(new W3.PlaneGeometry(1.3 - k * 0.3, 0.1), BM(0xe7f5ff, 0.9), 0, 1.6 - k * 0.3, 0.01, q); q.position.set(-28.5, 0, 3.5); q.rotation.y = 0.6; P.push(q); }
  { const q = new W3.Group(); mesh(new W3.BoxGeometry(0.35, 0.08, 1.3), LM(0x212529), 0, 0.2, 0, q); mesh(new W3.CylinderGeometry(0.04, 0.04, 1.1, 6), LM(0xadb5bd), 0, 0.75, 0.6, q); mesh(new W3.BoxGeometry(0.6, 0.06, 0.06), LM(0xadb5bd), 0, 1.3, 0.6, q); for (const z of [-0.55, 0.55]) mesh(new W3.TorusGeometry(0.13, 0.05, 6, 12), BM(0x63e6be), 0, 0.14, z, q).rotation.y = Math.PI / 2; q.position.set(-16.5, 0, -4.5); q.rotation.y = -0.4; P.push(q); }
  for (const [x, z, ry] of [[-31, -6, 0.3], [-13.5, 7.5, -0.5]]) { const q = new W3.Group(); for (const sx of [-1.1, 1.1]) mesh(new W3.BoxGeometry(0.16, 1.0, 0.16), LM(0x7048e8), sx, 0.5, 0, q); for (const y of [0.4, 0.85]) mesh(new W3.BoxGeometry(2.3, 0.08, 0.08), BM(0xff8cc6), 0, y, 0, q); q.position.set(x, 0, z); q.rotation.y = ry; P.push(q); }
  { const R = RMR(); if (R && R.town && OXProps.geo(R.dir + '/town', 'fence')) { const nm = ['courier', 'sign', 'scooter', 'fence', 'fence']; P.forEach((q, i) => { let o; // 마을 소품 모델(12-28)이 있으면 도형 대신
      if (nm[i] === 'courier') { const p = OXProps.make(R.dir + '/town'); if (!p) return; for (const n of ['sign', 'scooter', 'fence']) if (p.nodes[n]) p.nodes[n].visible = false; o = p.g; world.rotors = Object.keys(p.nodes).filter(n => /rotor/.test(n)).map(n => p.nodes[n]); } else o = rmObj('town', nm[i], 1.1, 0);
      if (!o) return; q.children.slice().forEach(c => q.remove(c)); q.add(o); }); } }
  for (const q of P) { g.add(q); world.fade.push(q); } world.props = P;
}
function logShape() { // 길막이(정글): 세워진 이끼 낀 통나무 토막
  const q = new W3.Group(); mesh(new W3.CylinderGeometry(1.3, 1.4, 2.6, 18), LM(0x8a5a2b), 0, 1.3, 0, q); const top = mesh(new W3.CylinderGeometry(1.25, 1.25, 0.06, 18), LM(0xd9b38c), 0, 2.63, 0, q);
  mesh(new W3.TorusGeometry(0.7, 0.05, 6, 20), LM(0xa47e52), 0, 2.67, 0, q).rotation.x = Math.PI / 2; for (const [x, y, z, r] of [[0.9, 2.5, 0.6, 0.5], [-0.8, 1.2, 1.0, 0.45], [0.2, 0.4, 1.3, 0.4]]) { const m = mesh(new W3.SphereGeometry(r, 10, 8), LM(0x5c940d), x, y, z, q); m.scale.y = 0.5; }
  q.userData.slide = 1; return q;
}
function buildRuin(g) { // 스핑크스 방 입구(정글): 이끼 낀 회색 돌 계단 유적, 아치 문, 양옆 스핑크스 석상, 덩굴과 붉은 꽃. 문(돌판)은 통나무를 다 밀면 위로 열려요
  const mg = modelGate(g, GATE.z + 1.6), K = mg ? 0.65 : 1, Z = mg ? 7 : 0; // 입구 모델이 있으면 뒤 계단 유적은 작고 옅게 뒤로 물려요
  const st = LM(mg ? 0xb5bdb2 : 0x8d978b), moss = LM(mg ? 0x8ccf5a : 0x5c940d);
  for (let i = 0; i < 4; i++) { const w = (20 - i * 4.2) * K, d = (13 - i * 2.6) * K; mesh(new W3.BoxGeometry(w, 2.3 * K, d), st, GATE.x, (1.15 + i * 2.3) * K, GATE.z - 5 - Z - i * 0.4, g); for (let k = 0; k < 4; k++) { const m = mesh(new W3.SphereGeometry(0.9 * K, 8, 6), moss, GATE.x - w / 2 + 1 + k * (w - 2) / 3, (2.2 + i * 2.3) * K, GATE.z - 5 - Z - i * 0.4 + d / 2 - 0.3, g); m.scale.set(1.4, 0.35, 0.6); } }
  if (mg) return;
  archGate(g, 0x6c7a69, 0x5c940d, 0xe03131, GATE.z + 1.6);
  for (const sx of [-1, 1]) { const s2 = new W3.Group(); s2.position.set(GATE.x + sx * 4.6, 0, GATE.z + 2.6); mesh(new W3.BoxGeometry(1.3, 0.7, 1.6), LM(0xadb5bd), 0, 0.35, 0, s2); mesh(new W3.SphereGeometry(0.45, 12, 10), LM(0xced4da), 0, 1.1, 0.35, s2); mesh(new W3.BoxGeometry(0.9, 0.6, 1.2), LM(0xced4da), 0, 0.95, -0.15, s2); g.add(s2); }
}
function archGate(g, wallC, edgeC, edge2C, fz) { // 둥근 아치 문(신전·유적 공통): 문틀·네온/덩굴 테두리·문판이 같은 아치 모양이라 어긋나지 않아요
  const R0 = 2.2, R1 = 3.1, H0 = 2.2, sh = new W3.Shape(); sh.moveTo(-R1, 0); sh.lineTo(-R1, H0); sh.absarc(0, H0, R1, Math.PI, 0, true); sh.lineTo(R1, 0); sh.lineTo(R0, 0); sh.lineTo(R0, H0); sh.absarc(0, H0, R0, 0, Math.PI, false); sh.lineTo(-R0, 0); sh.lineTo(-R1, 0);
  const frame = new W3.Mesh(new W3.ExtrudeGeometry(sh, { depth: 1.6, bevelEnabled: false, curveSegments: 24 }), LM(wallC)); frame.position.set(GATE.x, 0, fz - 0.8); g.add(frame);
  const hs = new W3.Shape(); hs.moveTo(-R0, 0); hs.lineTo(-R0, H0); hs.absarc(0, H0, R0, Math.PI, 0, true); hs.lineTo(R0, 0); hs.lineTo(-R0, 0);
  mesh(new W3.ShapeGeometry(hs, 24), BM(0x14102a), GATE.x, 0.01, fz - 0.7, g);
  for (const [r, c] of [[R0 + 0.06, edge2C], [R1 - 0.06, edgeC]]) { const t = mesh(new W3.TorusGeometry(r, 0.14, 8, 40, Math.PI), BM(c), GATE.x, H0, fz + 0.82, g); for (const sx of [-1, 1]) mesh(new W3.BoxGeometry(0.28, H0, 0.28), BM(c), GATE.x + sx * r, H0 / 2, fz + 0.82, g); }
  const door = mesh(new W3.ShapeGeometry(hs, 24), BM(edgeC, 0.85), GATE.x, 0, fz + 0.79, g); world.domeDoor = door; door.userData.y0 = 0;
}
function jungleDeco(g) {
  floorPats(PAT.junGrass, PAT.junDirt, PAT.junDirt); // 정글: 있는 언덕·소나무·덤불 위에 야자나무·붉은 꽃·부서진 돌기둥, 마을 소품 4(모닥불·통나무 울타리·과일 바구니·나무 장승)
  const P = [], put = (q, x, z, ry, fade) => { q.position.set(x, 0, z); q.rotation.y = ry || 0; g.add(q); if (fade !== false) world.fade.push(q); P.push(q); return q; };
  const palm = () => { const q = new W3.Group(); for (let i = 0; i < 6; i++) { const seg = mesh(new W3.CylinderGeometry(0.22, 0.27, 0.8, 8), LM(0x9c7a4c), Math.sin(i * 0.25) * 0.3, 0.4 + i * 0.75, 0, q); seg.rotation.z = -0.08; }
    for (let k = 0; k < 6; k++) { const lf = new W3.Group(); lf.position.set(0.5, 4.6, 0); lf.rotation.y = k / 6 * Math.PI * 2; const l = mesh(new W3.BoxGeometry(2.4, 0.05, 0.6), LM(0x37b24d), 1.1, -0.3, 0, lf); l.rotation.z = -0.35; q.add(lf); } return q; };
  const flower = () => { const q = new W3.Group(); for (let i = 0; i < 3; i++) { const st = mesh(new W3.CylinderGeometry(0.04, 0.04, 0.8, 5), LM(0x2f9e44), (i - 1) * 0.3, 0.4, 0, q); for (let k = 0; k < 5; k++) { const pe = mesh(new W3.SphereGeometry(0.14, 8, 6), LM(0xe03131), (i - 1) * 0.3 + Math.cos(k * 1.26) * 0.14, 0.85, Math.sin(k * 1.26) * 0.14, q); pe.scale.y = 0.45; } } return q; };
  const pillar = () => { const q = new W3.Group(); mesh(new W3.CylinderGeometry(0.5, 0.55, 2.2, 10), LM(0xadb5bd), 0, 1.1, 0, q); const top = mesh(new W3.CylinderGeometry(0.5, 0.5, 0.7, 10), LM(0xadb5bd), 0.6, 0.35, 0.4, q); top.rotation.z = 1.4; const m = mesh(new W3.SphereGeometry(0.55, 8, 6), LM(0x5c940d), 0, 2.2, 0, q); m.scale.y = 0.35; return q; };
  const md = (f, sc, fb) => () => rmObj(f, null, sc) || fb(); // 정글 모델(야자수·브로멜리아드·유적 기둥)이 있으면 그걸로
  [[-36, 0], [-8, 16], [22, 22], [34, -10], [10, -30], [-30, -26], [-4, 30], [28, 2]].forEach(([x, z], i) => put(md('palm', 1.6, palm)(), x, z, i));
  [[-20, 8.5], [-25, 8], [6, 6], [-10, -18], [14, -6], [20, -22]].forEach(([x, z], i) => put(md(i % 2 ? 'fern' : 'bromeliad', 0.9, flower)(), x, z, i, false));
  [[-14, -30], [16, -30], [26, -14], [-26, 16]].forEach(([x, z], i) => put(md('ruin', 1.1, pillar)(), x, z, i));
  const TW = (() => { const R = RMR(); return R && R.town && OXProps.geo(R.dir + '/town', 'fence') ? R : null; })(), tw = (n, sc) => TW && rmObj('town', n, sc, 0); // 정글 마을 소품 모델(12-28)이 있으면 도형 대신
  if (TW) { const p = OXProps.make(TW.dir + '/town'); for (const n of ['fence', 'basket', 'totem']) if (p.nodes[n]) p.nodes[n].visible = false; const q = new W3.Group(); q.add(p.g); put(q, -16, 4.5, 0, false); world.fire = p.nodes.campfire_flame || null; }
  else { const q = new W3.Group(); for (let i = 0; i < 4; i++) { const l = mesh(new W3.CylinderGeometry(0.12, 0.12, 1.2, 6), LM(0x8a5a2b), 0, 0.15, 0, q); l.rotation.set(Math.PI / 2, i * 0.8, 0); } const f = mesh(new W3.ConeGeometry(0.4, 0.9, 10), new W3.MeshBasicMaterial({ color: 0xff922b, transparent: true, opacity: 0.9 }), 0, 0.6, 0, q); q.userData.fire = f; put(q, -16, 4.5, 0, false); world.fire = f; }
  if (tw('fence', 1.15)) put(tw('fence', 1.15), -31, -6, 0.3); else { const q = new W3.Group(); for (const sx of [-1.1, 1.1]) mesh(new W3.CylinderGeometry(0.14, 0.14, 1.1, 8), LM(0x8a5a2b), sx, 0.55, 0, q); for (const y of [0.4, 0.85]) mesh(new W3.CylinderGeometry(0.09, 0.09, 2.4, 8), LM(0xa47e52), 0, y, 0, q).rotation.z = Math.PI / 2; put(q, -31, -6, 0.3); }
  if (TW) put(tw('basket', 1.15), -16.5, -4.5, 0); else { const q = new W3.Group(); mesh(new W3.CylinderGeometry(0.55, 0.42, 0.5, 12), LM(0xc08a5a), 0, 0.25, 0, q); for (const [x, z, c] of [[-0.2, 0, 0xffd43b], [0.2, 0.1, 0xe03131], [0, -0.2, 0xff922b]]) mesh(new W3.SphereGeometry(0.2, 10, 8), LM(c), x, 0.55, z, q); put(q, -16.5, -4.5, 0); }
  if (TW) put(tw('totem', 1.2), -13.5, 7.5, -0.5); else { const q = new W3.Group(); mesh(new W3.CylinderGeometry(0.45, 0.5, 2.6, 10), LM(0xa47e52), 0, 1.3, 0, q); for (const sx of [-1, 1]) mesh(new W3.SphereGeometry(0.12, 8, 6), BM(0x222222), sx * 0.18, 2.1, 0.43, q); mesh(new W3.BoxGeometry(0.4, 0.1, 0.1), BM(0x5c3a1a), 0, 1.75, 0.45, q); for (const sx of [-1, 1]) mesh(new W3.SphereGeometry(0.22, 8, 6), LM(0xa47e52), sx * 0.45, 2.35, 0, q); put(q, -13.5, 7.5, -0.5); }
  world.props = (world.props || []).concat(P.filter(q => q.userData.hover));
}
const JPICK = { // 정글 줍는 물건(도형): 빨간 열매·바나나·파란 꽃·주황 버섯
  berry: c => { const q = new W3.Group(); for (const [x, y, z] of [[0, 0.25, 0], [0.16, 0.2, 0.1], [-0.16, 0.2, 0.1], [0, 0.4, 0.05], [0.08, 0.18, -0.15]]) mesh(new W3.SphereGeometry(0.13, 10, 8), LM(c), x, y, z, q); mesh(new W3.ConeGeometry(0.08, 0.2, 5), LM(0x2f9e44), 0, 0.58, 0, q); return q; },
  banana: c => { const q = new W3.Group(); for (let i = 0; i < 3; i++) { const b = mesh(new W3.TorusGeometry(0.28, 0.07, 6, 12, Math.PI * 0.8), LM(c), (i - 1) * 0.1, 0.32, 0, q); b.rotation.set(0, 0, Math.PI * 1.1 + (i - 1) * 0.2); } return q; },
  bflower: c => { const q = new W3.Group(); mesh(new W3.CylinderGeometry(0.03, 0.03, 0.5, 5), LM(0x2f9e44), 0, 0.25, 0, q); for (let k = 0; k < 6; k++) { const pe = mesh(new W3.SphereGeometry(0.13, 8, 6), LM(c), Math.cos(k * 1.05) * 0.15, 0.52, Math.sin(k * 1.05) * 0.15, q); pe.scale.y = 0.4; } mesh(new W3.SphereGeometry(0.08, 8, 6), BM(0xffe066), 0, 0.55, 0, q); return q; },
  mush: c => { const q = new W3.Group(); mesh(new W3.CylinderGeometry(0.1, 0.13, 0.3, 8), LM(0xfff4e6), 0, 0.15, 0, q); const cp = mesh(new W3.SphereGeometry(0.28, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), LM(c), 0, 0.28, 0, q); cp.scale.y = 0.7; return q; },
};
function sandShape() { // 길막이(사막): 모서리가 둥근 사암 덩어리, 얕은 금
  const q = new W3.Group(), sm = LM(0xe0a96a); mesh(new W3.BoxGeometry(2.6, 2.3, 2.6), sm, 0, 1.15, 0, q); for (const sx of [-1, 1]) for (const sz of [-1, 1]) mesh(new W3.CylinderGeometry(0.2, 0.2, 2.3, 8), sm, sx * 1.2, 1.15, sz * 1.2, q);
  for (const [x, y, r] of [[-0.4, 1.6, 0.4], [0.5, 0.8, -0.7]]) { const c = mesh(new W3.BoxGeometry(0.9, 0.05, 0.05), BM(0xa66b3a), x, y, 1.31, q); c.rotation.z = r; }
  q.userData.slide = 1; return q;
}
function buildPyramid(g) { // 스핑크스 방 입구(사막): 주황 사암 계단 피라미드, 금색·남색 띠, 네모 문, 양옆 스핑크스 석상과 선인장. 문은 덩어리를 다 밀면 위로 올라가요
  const mg = modelGate(g, GATE.z + 2.2); // 입구 모델이 있으면 뒤 피라미드는 0.6배로 줄여 옅게 뒤로 물려요(문 안쪽 금빛이 보이게)
  if (mg) { const k = 0.6, q = new W3.Group(); q.scale.setScalar(k); q.position.set(GATE.x * (1 - k), 0, (GATE.z - 5) * (1 - k) - 7); g.add(q); g = q; }
  const sm = LM(mg ? 0xf2c28e : 0xe0a060); for (let i = 0; i < 6; i++) { const w = 22 - i * 3.6; mesh(new W3.BoxGeometry(w, 1.9, w * 0.62), sm, GATE.x, 0.95 + i * 1.9, GATE.z - 5, g); if (i === 1 || i === 3) { mesh(new W3.BoxGeometry(w + 0.04, 0.3, w * 0.62 + 0.04), LM(0xfcc419), GATE.x, 1.75 + i * 1.9, GATE.z - 5, g); mesh(new W3.BoxGeometry(w + 0.06, 0.18, w * 0.62 + 0.06), LM(0x1c3faa), GATE.x, 1.45 + i * 1.9, GATE.z - 5, g); } }
  mesh(new W3.ConeGeometry(1.4, 1.6, 4), LM(0xfcc419), GATE.x, 12.2, GATE.z - 5, g).rotation.y = Math.PI / 4;
  if (mg) return;
  const fz = GATE.z + 2.2; mesh(new W3.BoxGeometry(6.4, 5.4, 1.6), LM(0xd08a4c), GATE.x, 2.7, fz - 0.5, g); mesh(new W3.BoxGeometry(6.6, 0.45, 1.7), LM(0xfcc419), GATE.x, 5.2, fz - 0.45, g); mesh(new W3.BoxGeometry(6.6, 0.25, 1.72), LM(0x1c3faa), GATE.x, 4.85, fz - 0.45, g);
  mesh(new W3.PlaneGeometry(3.6, 4.0), BM(0x2b1a0e), GATE.x, 2.0, fz + 0.31, g); for (const sx of [-1, 1]) mesh(new W3.BoxGeometry(0.3, 4.2, 0.2), LM(0xfcc419), GATE.x + sx * 1.95, 2.1, fz + 0.33, g);
  const door = mesh(new W3.PlaneGeometry(3.6, 4.0), LM(0xc9894f), GATE.x, 2.0, fz + 0.36, g); world.domeDoor = door; door.userData.box = 1;
  for (const sx of [-1, 1]) { const s2 = new W3.Group(); s2.position.set(GATE.x + sx * 4.6, 0, fz + 1.4); mesh(new W3.BoxGeometry(1.3, 0.7, 1.6), LM(0xf2c98a), 0, 0.35, 0, s2); mesh(new W3.SphereGeometry(0.45, 12, 10), LM(0xf2c98a), 0, 1.1, 0.35, s2); mesh(new W3.BoxGeometry(0.9, 0.6, 1.2), LM(0xf2c98a), 0, 0.95, -0.15, s2); mesh(new W3.ConeGeometry(0.5, 0.6, 4), LM(0x1c3faa), 0, 1.45, 0.3, s2).rotation.y = Math.PI / 4; g.add(s2); const c = cactus(); c.position.set(GATE.x + sx * 6.6, 0, fz + 1.8); g.add(c); }
}
function cactus() { const q = new W3.Group(), gm = LM(0x5c940d); mesh(new W3.CylinderGeometry(0.38, 0.42, 2.6, 10), gm, 0, 1.3, 0, q); mesh(new W3.SphereGeometry(0.38, 10, 8), gm, 0, 2.6, 0, q); for (const sx of [-1, 1]) { const a = mesh(new W3.CylinderGeometry(0.2, 0.2, 0.7, 8), gm, sx * 0.6, 1.3 + (sx > 0 ? 0.3 : 0), 0, q); mesh(new W3.CylinderGeometry(0.2, 0.2, 0.5, 8), gm, sx * 0.4, 1.3 + (sx > 0 ? 0.3 : 0), 0, q).rotation.z = Math.PI / 2; mesh(new W3.SphereGeometry(0.2, 8, 6), gm, sx * 0.6, 1.65 + (sx > 0 ? 0.3 : 0), 0, q); } for (const [x, y] of [[0, 2.95], [0.6, 2.0]]) mesh(new W3.SphereGeometry(0.16, 8, 6), LM(0xf06595), x, y, 0, q); return q; }
function desertSet() { // 사막 장식: 둘레 큰 모래 언덕, 꽃 핀 선인장, 바위 무더기·줄무늬 천막·부러진 돌기둥
  const dunes = [0, 1, 2].map(i => { const q = new W3.Group(), d = mesh(new W3.SphereGeometry(6, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), LM([0xf0b176, 0xe9a35f, 0xf5c08a][i]), 0, 0, 0, q); d.scale.set(1.4, 0.55 + i * 0.1, 1); return q; });
  const rocks = new W3.Group(); for (const [x, y, z, r] of [[0, 0.45, 0, 0.6], [0.7, 0.3, 0.2, 0.42], [-0.6, 0.3, 0.3, 0.38], [0.1, 0.9, 0.1, 0.35]]) mesh(new W3.DodecahedronGeometry(r, 0), LM(0xc9784a), x, y, z, rocks);
  const tent = new W3.Group(); const tc = mesh(new W3.ConeGeometry(1.5, 1.7, 4), LM(0xf8f0e3), 0, 0.85, 0, tent); tc.rotation.y = Math.PI / 4; for (let k = 0; k < 2; k++) { const st = mesh(new W3.ConeGeometry(1.52 - k * 0.5, 0.22, 4, 1, true), LM(k ? 0x1c3faa : 0xe8590c), 0, 0.5 + k * 0.55, 0, tent); st.rotation.y = Math.PI / 4; } mesh(new W3.PlaneGeometry(0.7, 0.9), BM(0x5c3a1a), 0, 0.45, 1.07, tent);
  const pil = new W3.Group(); mesh(new W3.CylinderGeometry(0.5, 0.55, 2.0, 10), LM(0xe0a96a), 0, 1.0, 0, pil); const tp = mesh(new W3.CylinderGeometry(0.5, 0.5, 0.8, 10), LM(0xe0a96a), 0.7, 0.4, 0.3, pil); tp.rotation.z = 1.45;
  return { towers: dunes, lamp: cactus(), small: [rocks, tent, pil, rocks] };
}
function desertDeco(g) { // 바닥 무늬(모래 물결·돌판), 마을 소품 4(항아리 둘·만 양탄자·돌 우물·금 등잔)
  floorPats(PAT.desSand, PAT.desSlab, PAT.desSlab); const P = [], put = (q, x, z, ry) => { q.position.set(x, 0, z); q.rotation.y = ry || 0; g.add(q); world.fade.push(q); P.push(q); };
  { const q = new W3.Group(); for (const [x, s2, c] of [[-0.45, 1, 0xd9480f], [0.45, 0.8, 0x1c7ed6]]) { const b = mesh(new W3.SphereGeometry(0.45 * s2, 12, 10), LM(c), x, 0.5 * s2, 0, q); b.scale.y = 1.2; mesh(new W3.CylinderGeometry(0.2 * s2, 0.25 * s2, 0.3 * s2, 10), LM(c), x, 1.05 * s2, 0, q); } put(q, -15.5, 4.5, 0); }
  { const q = new W3.Group(); const r = mesh(new W3.CylinderGeometry(0.3, 0.3, 2.2, 12), LM(0xc92a2a), 0, 0.3, 0, q); r.rotation.z = Math.PI / 2; for (const x of [-0.7, 0, 0.7]) { const b = mesh(new W3.CylinderGeometry(0.31, 0.31, 0.12, 12), LM(0xfcc419), x, 0.3, 0, q); b.rotation.z = Math.PI / 2; } put(q, -29.5, 4, 0.5); }
  { const q = new W3.Group(); mesh(new W3.CylinderGeometry(0.9, 1.0, 0.9, 14), LM(0xbfa080), 0, 0.45, 0, q); mesh(new W3.CircleGeometry(0.75, 14), BM(0x1864ab), 0, 0.91, 0, q).rotation.x = -Math.PI / 2; for (const sx of [-1, 1]) mesh(new W3.BoxGeometry(0.12, 1.6, 0.12), LM(0x8a5a2b), sx * 0.85, 1.25, 0, q); mesh(new W3.BoxGeometry(1.9, 0.12, 0.12), LM(0x8a5a2b), 0, 2.05, 0, q); put(q, -31, -6, 0.3); }
  { const q = new W3.Group(); mesh(new W3.CylinderGeometry(0.06, 0.08, 1.2, 6), LM(0xb08a3c), 0, 0.6, 0, q); const l = mesh(new W3.SphereGeometry(0.32, 12, 8), LM(0xfcc419), 0, 1.3, 0, q); l.scale.set(1.3, 0.6, 1); const f = mesh(new W3.ConeGeometry(0.1, 0.35, 8), new W3.MeshBasicMaterial({ color: 0xff922b, transparent: true, opacity: 0.9 }), 0.38, 1.5, 0, q); world.fire = f; put(q, -13.5, 7.5, -0.5); }
  { const R = RMR(); if (R && R.town && OXProps.geo(R.dir + '/town', 'well')) { [['jars', 1.3], ['carpet', 1.4], ['well', 1.1]].forEach(([n, sc], k) => { const o = rmObj('town', n, sc, 0), q = P[k]; if (!o || !q) return; q.children.slice().forEach(c => q.remove(c)); q.add(o); }); // 사막 마을 소품 모델(12-28)이 있으면 도형 대신
    const q = P[3], o = q && rmObj('town', 'lamp', 1.1, 1.2); if (o) { q.children.slice(1).forEach(c => { if (c !== world.fire) q.remove(c); }); q.add(o); if (world.fire) world.fire.position.set(-0.55, 1.5, 0); } } }
  world.props = (world.props || []).concat(P.filter(q => q.userData.hover));
}
const DPICK = { // 사막 줍는 물건(도형)
  rose: c => { const q = new W3.Group(); for (let k = 0; k < 6; k++) { const p = mesh(new W3.CircleGeometry(0.2, 6), new W3.MeshLambertMaterial({ color: c, side: W3.DoubleSide }), Math.cos(k) * 0.1, 0.25 + (k % 2) * 0.08, Math.sin(k) * 0.1, q); p.rotation.set(k * 0.6, k * 1.1, 0); } return q; },
  cfruit: c => { const q = new W3.Group(); const b = mesh(new W3.SphereGeometry(0.2, 12, 10), LM(c), 0, 0.24, 0, q); b.scale.y = 1.25; for (let k = 0; k < 5; k++) mesh(new W3.SphereGeometry(0.03, 6, 4), BM(0xfff0f6), Math.cos(k * 1.26) * 0.19, 0.24 + (k % 2) * 0.08, Math.sin(k * 1.26) * 0.19, q); mesh(new W3.ConeGeometry(0.08, 0.12, 5), LM(0x5c940d), 0, 0.5, 0, q); return q; },
  gpot: c => { const q = new W3.Group(); const b = mesh(new W3.SphereGeometry(0.24, 12, 10), LM(c), 0, 0.26, 0, q); b.scale.y = 1.1; mesh(new W3.CylinderGeometry(0.1, 0.14, 0.18, 10), LM(c), 0, 0.55, 0, q); mesh(new W3.TorusGeometry(0.24, 0.025, 6, 16), LM(0x1c3faa), 0, 0.3, 0, q).rotation.x = Math.PI / 2; return q; },
  sgem: c => { const q = new W3.Group(); mesh(new W3.OctahedronGeometry(0.24, 0), new W3.MeshLambertMaterial({ color: c, emissive: 0x0b3a66 }), 0, 0.35, 0, q).scale.y = 1.3; return q; },
};
function anchorShape() { // 길막이(바다): 따개비 붙은 둥근 닻돌(푸른 회색)
  const q = new W3.Group(), m = mesh(new W3.DodecahedronGeometry(1.7, 1), LM(0x748ba6), 0, 1.6, 0, q); m.scale.set(1, 0.9, 1); mesh(new W3.TorusGeometry(0.5, 0.15, 8, 16), LM(0x495057), 0, 3.2, 0, q);
  for (let k = 0; k < 9; k++) { const a = k * 2.4, y = 0.6 + (k % 3) * 0.8; mesh(new W3.ConeGeometry(0.16, 0.22, 8), LM(0xe9ecef), Math.cos(a) * 1.55, y, Math.sin(a) * 1.55, q); }
  q.userData.slide = 1; return q;
}
function buildCoral(g) { // 스핑크스 방 입구(바다): 푸른 바위 언덕과 산호, 아치 문(조개 모양 문판), 양옆 스핑크스 석상, 빛나는 해초
  const mg = modelGate(g, GATE.z + 2.4); // 입구 모델이 있으면 뒤 바위 언덕은 작고 옅게, 뒤로 물려서 문 안쪽을 뚫고 나오지 않게 해요
  for (const [x, z, r] of [[0, -6, 8], [-6, -4, 5], [6, -4, 5], [-3, -9, 6], [4, -10, 6]]) { const m = mesh(new W3.SphereGeometry(mg ? r * 0.7 : r, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), LM(mg ? 0x91a7ff : 0x3b5bdb), GATE.x + x, 0, GATE.z + z - (mg ? 6 : 0), g); m.scale.y = mg ? 0.7 : 0.85; }
  if (mg) return; archGate(g, 0x4c6ef5, 0x63e6be, 0xff8787, GATE.z + 2.4); const door = world.domeDoor; door.material.color.set(0xffc9c9);
  for (let k = 0; k < 7; k++) { const r = mesh(new W3.TorusGeometry(0.35 + k * 0.28, 0.03, 4, 16, Math.PI), BM(0xff8787), 0, 0.05, 0.01, door); }
  for (const sx of [-1, 1]) { const s2 = new W3.Group(); s2.position.set(GATE.x + sx * 4.6, 0, GATE.z + 3.8); mesh(new W3.BoxGeometry(1.3, 0.7, 1.6), LM(0xadb5bd), 0, 0.35, 0, s2); mesh(new W3.SphereGeometry(0.45, 12, 10), LM(0xced4da), 0, 1.1, 0.35, s2); mesh(new W3.BoxGeometry(0.9, 0.6, 1.2), LM(0xced4da), 0, 0.95, -0.15, s2); g.add(s2); const kp = kelp(); kp.position.set(GATE.x + sx * 6.5, 0, GATE.z + 3.6); g.add(kp); }
}
function kelp() { const q = new W3.Group(), km = new W3.MeshBasicMaterial({ color: 0x63e6be, transparent: true, opacity: 0.85 }); for (let i = 0; i < 3; i++) { const h = 2.6 + i * 0.6, b = mesh(new W3.CylinderGeometry(0.06, 0.1, h, 6), km, (i - 1) * 0.3, h / 2, (i % 2) * 0.2, q); b.rotation.z = (i - 1) * 0.12; for (let k = 0; k < 3; k++) { const l = mesh(new W3.SphereGeometry(0.16, 8, 6), km, (i - 1) * 0.3 + (k % 2 ? 0.15 : -0.15), 0.8 + k * 0.7, (i % 2) * 0.2, q); l.scale.set(1, 1.8, 0.5); } } return q; }
function seaSet() { // 바다 장식: 둘레 푸른 바위 언덕, 키 큰 빛나는 해초, 분홍 산호 숲·진주 든 조개·이끼 낀 푸른 돌
  const rocks = [0, 1, 2].map(i => { const q = new W3.Group(); for (const [x, z, r] of [[0, 0, 5], [3, 1, 3.4], [-3, 1, 3]]) mesh(new W3.SphereGeometry(r, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), LM([0x3b5bdb, 0x364fc7, 0x4263eb][i]), x, 0, z, q); return q; });
  const coralF = new W3.Group(); for (let k = 0; k < 5; k++) { const h = 0.8 + (k % 3) * 0.4, c = mesh(new W3.CylinderGeometry(0.08, 0.14, h, 6), LM([0xf783ac, 0xff8787, 0xfaa2c1][k % 3]), Math.cos(k * 1.3) * 0.5, h / 2, Math.sin(k * 1.3) * 0.5, coralF); c.rotation.z = Math.cos(k) * 0.4; mesh(new W3.SphereGeometry(0.16, 8, 6), LM(0xf783ac), Math.cos(k * 1.3) * 0.5 + Math.sin(Math.cos(k) * 0.4) * -h / 2, h, Math.sin(k * 1.3) * 0.5, coralF); }
  const clam = new W3.Group(); const lo = mesh(new W3.SphereGeometry(0.8, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), LM(0xf8f0fc), 0, 0.4, 0, clam); const up = mesh(new W3.SphereGeometry(0.8, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), LM(0xeebefa), 0, 0.45, -0.25, clam); up.rotation.x = -0.6; mesh(new W3.SphereGeometry(0.25, 12, 10), LM(0xffffff), 0, 0.55, 0.1, clam);
  const stone = new W3.Group(); const st = mesh(new W3.DodecahedronGeometry(0.8, 0), LM(0x4c6ef5), 0, 0.55, 0, stone); const ms = mesh(new W3.SphereGeometry(0.6, 8, 6), LM(0x2f9e44), 0, 1.05, 0, stone); ms.scale.y = 0.3;
  return { towers: rocks, lamp: kelp(), small: [coralF, clam, stone, coralF] };
}
function seaDeco(g) { // 바다 밑: 바닥 무늬(청록 모래·산호 돌길), 물빛 안개, 올라가는 물방울, 마을 소품 4(가라앉은 보물상자·해초 울타리·물방울 등불·부서진 배 조각)
  floorPats(PAT.seaSand, PAT.seaStone, PAT.seaStone); patOn(world.flats[0], patTex(PAT.seaStone, 12, 12)); scene.fog = world.fog = new W3.Fog(0x3bc9db, 30, 95);
  const P = [], put = (q, x, z, ry) => { q.position.set(x, 0, z); q.rotation.y = ry || 0; g.add(q); world.fade.push(q); P.push(q); };
  { const q = new W3.Group(); mesh(new W3.BoxGeometry(1.2, 0.7, 0.8), LM(0x8a5a2b), 0, 0.35, 0, q); const lid = mesh(new W3.CylinderGeometry(0.4, 0.4, 1.2, 12, 1, false, 0, Math.PI), LM(0x8a5a2b), 0, 0.7, 0, q); lid.rotation.z = Math.PI / 2; mesh(new W3.BoxGeometry(1.24, 0.12, 0.84), LM(0xfcc419), 0, 0.68, 0, q); mesh(new W3.SphereGeometry(0.2, 10, 8), LM(0xfcc419), 0, 0.8, 0.35, q); q.rotation.z = 0.12; put(q, -15.5, 4.5, 0.3); }
  { const q = kelp(); q.scale.setScalar(0.7); put(q, -31, -6, 0); const q2 = kelp(); q2.scale.setScalar(0.7); put(q2, -29.5, 4, 0.5); }
  { const q = new W3.Group(); mesh(new W3.CylinderGeometry(0.05, 0.05, 1.4, 6), LM(0x495057), 0, 0.7, 0, q); const b = mesh(new W3.SphereGeometry(0.35, 14, 10), new W3.MeshBasicMaterial({ color: 0xc5f6fa, transparent: true, opacity: 0.7 }), 0, 1.65, 0, q); mesh(new W3.SphereGeometry(0.15, 10, 8), BM(0xffe066), 0, 1.65, 0, q); world.fire = b; put(q, -13.5, 7.5, -0.5); }
  { const q = new W3.Group(); const hull = mesh(new W3.CylinderGeometry(1.2, 1.2, 2.6, 12, 1, true, 0, Math.PI), new W3.MeshLambertMaterial({ color: 0x8a5a2b, side: W3.DoubleSide }), 0, 0.3, 0, q); hull.rotation.z = Math.PI / 2; const mast = mesh(new W3.CylinderGeometry(0.08, 0.08, 2.2, 6), LM(0x6b4423), 0.2, 1.1, 0, q); mast.rotation.z = 0.4; put(q, -16.5, -4.5, -0.4); }
  { const N2 = 60, pos = new Float32Array(N2 * 3); for (let i = 0; i < N2; i++) { pos[i * 3] = rnd(-R, R); pos[i * 3 + 1] = rnd(0, 12); pos[i * 3 + 2] = rnd(-R, R); } const geo = new W3.BufferGeometry(); geo.setAttribute('position', new W3.BufferAttribute(pos, 3)); const pts = new W3.Points(geo, new W3.PointsMaterial({ color: 0xe3fafc, size: 0.22, transparent: true, opacity: 0.7, depthWrite: false })); g.add(pts); world.bubbles = geo; }
  { const R = RMR(); if (R && R.town && OXProps.geo(R.dir + '/village', 'chest')) [['chest', 0.85], ['fence', 1.0], ['fence', 1.0], ['lamp', 0.95], ['wreck', 1.0]].forEach(([n, sc], k) => { const q = P[k], o = q && rmObj('village', n, sc, 0); if (!o) return; if (n === 'lamp' && world.fire && world.fire.parent === q) world.fire = null; q.children.slice().forEach(c => q.remove(c)); q.scale.setScalar(1); q.add(o); }); } // 바다 마을 소품 모델(12-28)이 있으면 도형 대신
  world.props = (world.props || []).concat(P.filter(q => q.userData.hover));
}
const SPICK = { // 바다 줍는 물건(도형)
  wpearl: c => { const q = new W3.Group(); mesh(new W3.SphereGeometry(0.2, 14, 10), new W3.MeshLambertMaterial({ color: c, emissive: 0x333333 }), 0, 0.22, 0, q); return q; },
  coral: c => { const q = new W3.Group(); for (let k = 0; k < 4; k++) { const b = mesh(new W3.CylinderGeometry(0.04, 0.06, 0.45, 6), LM(c), Math.cos(k * 1.6) * 0.08, 0.25, Math.sin(k * 1.6) * 0.08, q); b.rotation.set(Math.sin(k) * 0.5, 0, Math.cos(k) * 0.5); } return q; },
  kelp: c => { const q = new W3.Group(), m = new W3.MeshBasicMaterial({ color: c }); for (let k = 0; k < 3; k++) { const l = mesh(new W3.SphereGeometry(0.1, 8, 6), m, (k - 1) * 0.1, 0.25 + k * 0.08, 0, q); l.scale.set(0.6, 2.2, 0.4); } return q; },
  ostar: c => { const q = new W3.Group(); for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2, arm = mesh(new W3.ConeGeometry(0.09, 0.3, 6), LM(c), Math.cos(a) * 0.14, 0.08, Math.sin(a) * 0.14, q); arm.rotation.set(Math.PI / 2, 0, -a + Math.PI / 2); arm.rotation.order = 'YXZ'; arm.rotation.y = -a - Math.PI / 2; } mesh(new W3.SphereGeometry(0.1, 8, 6), LM(c), 0, 0.08, 0, q); return q; },
};
function crystal(c, h) { const q = new W3.Group(), m = new W3.MeshLambertMaterial({ color: c, emissive: c === 0x74c0fc ? 0x0b3a66 : 0x2b1a66, transparent: true, opacity: 0.92 }); for (const [x, z, s2, r] of [[0, 0, 1, 0], [0.4, 0.15, 0.7, 0.4], [-0.35, 0.1, 0.6, -0.4], [0.1, -0.35, 0.55, 0.2]]) { const k = mesh(new W3.ConeGeometry(0.28 * s2, h * s2, 6), m, x, h * s2 / 2, z, q); k.rotation.set(z, 0, -r); } return q; }
function crockShape() { // 길막이(수정 동굴): 수정이 박힌 둥근 바위
  const q = new W3.Group(); mesh(new W3.DodecahedronGeometry(1.7, 1), LM(0x5f4b8b), 0, 1.6, 0, q); for (const [x, y, z, r] of [[0.9, 2.6, 0.6, 0.6], [-1.1, 2.0, 0.8, -0.7], [0.2, 3.2, -0.2, 0.1], [1.3, 1.2, -0.6, 1]]) { const c = crystal(r > 0 ? 0x74c0fc : 0x9775fa, 1.0); c.position.set(x, y - 0.4, z); c.rotation.z = -r * 0.6; q.add(c); }
  q.userData.slide = 1; return q;
}
function buildCrystalGate(g) { // 스핑크스 방 입구(수정 동굴): 보랏빛 바위 언덕, 둘레 큰 수정, 아치 문, 양옆 스핑크스 석상과 따뜻한 등불
  const mg = modelGate(g, GATE.z + 2.4); // 입구 모델이 있으면 뒤 바위는 작고 옅게 뒤로 물리고, 문 앞 큰 수정 둘만 남겨요
  for (const [x, z, r] of [[0, -6, 8.5], [-6.5, -4, 5], [6.5, -4, 5]]) { const m = mesh(new W3.DodecahedronGeometry(mg ? r * 0.7 : r, 1), LM(mg ? 0x9c8ccf : 0x5f4b8b), GATE.x + x, 0, GATE.z + z - (mg ? 6 : 0), g); m.scale.y = mg ? 0.6 : 0.75; }
  if (!mg) archGate(g, 0x6741d9, 0x74c0fc, 0xffa94d, GATE.z + 2.4);
  for (const [x, z, c, h] of [[-4.2, 1.5, 0x9775fa, 3.4], [4.2, 1.5, 0x74c0fc, 3.0], [-6.5, -1.5, 0x74c0fc, 4], [6.5, -1.5, 0x9775fa, 4.4], [0, -3.2, 0x9775fa, 3.2]]) { if (mg && z < 0) continue; const k = crystal(c, h); k.position.set(GATE.x + x, z > 0 ? 0 : 3.5, GATE.z + z); g.add(k); }
  if (mg) return;
  for (const sx of [-1, 1]) { const s2 = new W3.Group(); s2.position.set(GATE.x + sx * 4.6, 0, GATE.z + 4.0); mesh(new W3.BoxGeometry(1.3, 0.7, 1.6), LM(0xadb5bd), 0, 0.35, 0, s2); mesh(new W3.SphereGeometry(0.45, 12, 10), LM(0xced4da), 0, 1.1, 0.35, s2); mesh(new W3.BoxGeometry(0.9, 0.6, 1.2), LM(0xced4da), 0, 0.95, -0.15, s2); g.add(s2); const l = lanternPost(); l.position.set(GATE.x + sx * 6.4, 0, GATE.z + 3.8); g.add(l); }
}
function lanternPost() { const q = new W3.Group(); mesh(new W3.CylinderGeometry(0.1, 0.13, 2.6, 8), LM(0x8a5a2b), 0, 1.3, 0, q); mesh(new W3.BoxGeometry(0.7, 0.08, 0.08), LM(0x8a5a2b), 0.3, 2.55, 0, q); mesh(new W3.BoxGeometry(0.32, 0.42, 0.32), new W3.MeshBasicMaterial({ color: 0xffc078 }), 0.6, 2.25, 0, q); return q; }
function crystalSet() { // 수정 동굴 장식: 둘레 보라 바위 무더기, 나무 기둥 등불, 큰 수정 무더기·빛나는 버섯 무더기·종유석
  const rocks = [0, 1, 2].map(i => { const q = new W3.Group(); mesh(new W3.DodecahedronGeometry(3.6, 1), LM([0x9c8ccf, 0x8f80c6, 0xa898dc][i]), 0, 0, 0, q).scale.y = 0.7; const c = crystal(i % 2 ? 0x74c0fc : 0x9775fa, 2.6); c.position.set(1.1, 2, 0.7); q.add(c); return q; });
  const crys = crystal(0x9775fa, 1.8); const mush = new W3.Group(); for (let k = 0; k < 4; k++) { const st = mesh(new W3.CylinderGeometry(0.07, 0.09, 0.5 + k * 0.1, 6), LM(0xfff4e6), Math.cos(k * 1.6) * 0.35, 0.25, Math.sin(k * 1.6) * 0.35, mush); const cp = mesh(new W3.SphereGeometry(0.22, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), new W3.MeshBasicMaterial({ color: 0xff922b }), Math.cos(k * 1.6) * 0.35, 0.5 + k * 0.1, Math.sin(k * 1.6) * 0.35, mush); cp.scale.y = 0.6; }
  const stal = new W3.Group(); for (const [x, z, h] of [[0, 0, 2.2], [0.5, 0.3, 1.4], [-0.4, 0.2, 1.1]]) mesh(new W3.ConeGeometry(0.35 * h / 2, h, 8), LM(0x7d6fae), x, h / 2, z, stal);
  return { towers: rocks, lamp: lanternPost(), small: [crys, mush, stal, crys] };
}
function crystalDeco(g) { // 바닥 무늬(남보라 바위·연보라 돌판), 어두운 동굴 안개, 반짝이, 마을 소품 4(수정 수레·나무 사다리·곡괭이와 양동이·나무 울타리)
  floorPats(PAT.cavRock, PAT.cavSlab, PAT.cavSlab); scene.fog = world.fog = new W3.Fog(0x2b2045, 30, 100);
  const P = [], put = (q, x, z, ry) => { q.position.set(x, 0, z); q.rotation.y = ry || 0; g.add(q); world.fade.push(q); P.push(q); };
  { const q = new W3.Group(); mesh(new W3.BoxGeometry(1.4, 0.7, 0.9), LM(0x6b4423), 0, 0.6, 0, q); for (const sx of [-0.5, 0.5]) for (const sz of [-0.48, 0.48]) mesh(new W3.TorusGeometry(0.18, 0.05, 6, 12), LM(0x343a40), sx, 0.2, sz, q); const c = crystal(0x9775fa, 0.8); c.position.y = 0.9; q.add(c); put(q, -15.5, 4.5, 0.3); }
  { const q = new W3.Group(); for (const sx of [-0.35, 0.35]) mesh(new W3.BoxGeometry(0.1, 2.6, 0.1), LM(0xa47e52), sx, 1.3, 0, q); for (let k = 0; k < 6; k++) mesh(new W3.BoxGeometry(0.7, 0.07, 0.07), LM(0xa47e52), 0, 0.3 + k * 0.4, 0, q); q.rotation.x = -0.15; put(q, -29.5, 4, 0.5); }
  { const q = new W3.Group(); mesh(new W3.CylinderGeometry(0.3, 0.25, 0.45, 12), LM(0x868e96), 0, 0.22, 0, q); const h = mesh(new W3.CylinderGeometry(0.04, 0.04, 1.1, 6), LM(0x8a5a2b), 0.55, 0.5, 0, q); h.rotation.z = 0.5; const pk = mesh(new W3.BoxGeometry(0.7, 0.08, 0.08), LM(0x495057), 0.85, 1.0, 0, q); pk.rotation.z = -0.3; put(q, -16.5, -4.5, -0.4); }
  { const q = new W3.Group(); for (const sx of [-1.1, 1.1]) mesh(new W3.BoxGeometry(0.14, 1.0, 0.14), LM(0x8a5a2b), sx, 0.5, 0, q); for (const y of [0.4, 0.8]) mesh(new W3.BoxGeometry(2.4, 0.08, 0.08), LM(0xa47e52), 0, y, 0, q); put(q, -31, -6, 0.3); }
  { const N2 = 70, pos = new Float32Array(N2 * 3); for (let i = 0; i < N2; i++) { pos[i * 3] = rnd(-R, R); pos[i * 3 + 1] = rnd(0.3, 6); pos[i * 3 + 2] = rnd(-R, R); } const geo = new W3.BufferGeometry(); geo.setAttribute('position', new W3.BufferAttribute(pos, 3)); g.add(new W3.Points(geo, new W3.PointsMaterial({ color: 0xd0bfff, size: 0.16, transparent: true, opacity: 0.8, depthWrite: false }))); world.bubbles = geo; }
  { const R = RMR(); if (R && R.town && OXProps.geo(R.dir + '/town', 'cart')) { const Q = P.slice(-4); [['cart', 1.15], ['ladder', 1.4], ['pick', 1.0], ['fence', 1.15]].forEach(([n, sc], k) => { const q = Q[k], o = q && rmObj('town', n, sc, 0); if (!o) return; q.children.slice().forEach(c => q.remove(c)); q.scale.setScalar(1); q.add(o); }); } } // 수정 동굴 마을 소품 모델(12-28)이 있으면 도형 대신
  world.props = (world.props || []).concat(P.filter(q => q.userData.hover));
}
const CPICK = { // 수정 동굴 줍는 물건(도형)
  pcrys: c => { const q = crystal(c, 0.6); return q; },
  scrys: c => { const q = crystal(c, 0.6); return q; },
  gmush: c => { const q = new W3.Group(); mesh(new W3.CylinderGeometry(0.08, 0.1, 0.25, 8), LM(0xfff4e6), 0, 0.13, 0, q); const cp = mesh(new W3.SphereGeometry(0.22, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), new W3.MeshBasicMaterial({ color: c }), 0, 0.25, 0, q); cp.scale.y = 0.65; return q; },
  gold: c => { const q = new W3.Group(); mesh(new W3.DodecahedronGeometry(0.22, 0), new W3.MeshLambertMaterial({ color: c, emissive: 0x4a3500 }), 0, 0.2, 0, q); return q; },
};
function drumShape() { // 길막이(광화문): 큰 전통 북(붉은 몸통, 금색 못)
  const q = new W3.Group(), d = new W3.Group(); d.position.y = 1.6; q.add(d); const b = mesh(new W3.CylinderGeometry(1.3, 1.3, 1.8, 20), LM(0xc92a2a), 0, 0, 0, d); b.scale.set(1.08, 1, 1.08); for (const sy of [-0.95, 0.95]) { mesh(new W3.CylinderGeometry(1.22, 1.22, 0.06, 20), LM(0xfff4e6), 0, sy, 0, d); for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; mesh(new W3.SphereGeometry(0.06, 6, 4), LM(0xfcc419), Math.cos(a) * 1.38, sy * 0.8, Math.sin(a) * 1.38, d); } }
  d.rotation.x = Math.PI / 2; for (const sx of [-1, 1]) { const leg = mesh(new W3.BoxGeometry(0.18, 1.0, 0.18), LM(0x6b4423), sx * 1.0, 0.4, 0, q); leg.rotation.z = sx * 0.3; }
  q.userData.slide = 1; return q;
}
function giwa(w, d, c) { const q = new W3.Group(); const r = mesh(new W3.CylinderGeometry(0.01, w * 0.62, 1.4, 4, 1), LM(c || 0x495057), 0, 0.7, 0, q); r.rotation.y = Math.PI / 4; r.scale.set(1, 1, d / w); for (const sx of [-1, 1]) { const e = mesh(new W3.ConeGeometry(0.25, 0.7, 4), LM(c || 0x495057), sx * w * 0.47, 0.1, 0, q); e.rotation.z = sx * 2.0; } return q; }
function buildPalace(g) { // 스핑크스 방 입구(광화문): 돌 기단, 붉은 기둥, 단청 띠, 기와지붕, 붉은 문짝(현판은 글자 없이), 양옆 스핑크스 석상과 석등
  const mg = modelGate(g, GATE.z + 1.5); // 입구 모델이 있으면 뒤 궁궐 건물은 0.65배로 줄여 뒤로 물려요(문 안쪽 금빛이 보이게)
  if (mg) { const k = 0.65, q = new W3.Group(); q.scale.setScalar(k); q.position.set(GATE.x * (1 - k), 0, (GATE.z - 3) * (1 - k) - 7); g.add(q); g = q; }
  const fz = GATE.z + 1.5; mesh(new W3.BoxGeometry(22, 2.2, 9), LM(0xbfbab0), GATE.x, 1.1, GATE.z - 3, g); for (let k = 0; k < 11; k++) mesh(new W3.BoxGeometry(1.9, 0.05, 0.05), LM(0x8d877b), GATE.x - 10 + k * 2, 0.6 + (k % 2) * 0.7, GATE.z + 1.52, g);
  mesh(new W3.BoxGeometry(14, 4.2, 5), LM(0xf8f0e3), GATE.x, 4.3, GATE.z - 3, g); for (const sx of [-6.6, -3.3, 3.3, 6.6]) mesh(new W3.CylinderGeometry(0.28, 0.3, 4.2, 10), LM(0xc92a2a), GATE.x + sx, 4.3, GATE.z - 0.4, g);
  mesh(new W3.BoxGeometry(14.4, 0.5, 5.4), LM(0x2f9e44), GATE.x, 6.55, GATE.z - 3, g); mesh(new W3.BoxGeometry(14.5, 0.15, 5.5), LM(0xc92a2a), GATE.x, 6.85, GATE.z - 3, g);
  const rf = giwa(18, 8); rf.position.set(GATE.x, 6.9, GATE.z - 3); g.add(rf);
  mesh(new W3.BoxGeometry(2.6, 0.9, 0.12), LM(0x1c3faa), GATE.x, 5.4, GATE.z - 0.38, g);
  if (mg) return;
  mesh(new W3.BoxGeometry(7, 4.4, 1.2), LM(0xbfbab0), GATE.x, 2.2 + 0, fz - 0.6, g); mesh(new W3.PlaneGeometry(3.4, 3.4), BM(0x2b1a0e), GATE.x, 1.7, fz + 0.01, g);
  const door = mesh(new W3.PlaneGeometry(3.4, 3.4), LM(0xc92a2a), GATE.x, 1.7, fz + 0.05, g); door.userData.box = 1; door.userData.base = 1.7; world.domeDoor = door; mesh(new W3.BoxGeometry(0.06, 3.4, 0.02), BM(0xfcc419), 0, 0, 0.01, door);
  for (const sx of [-1, 1]) { const s2 = new W3.Group(); s2.position.set(GATE.x + sx * 4.6, 0, fz + 1.6); mesh(new W3.BoxGeometry(1.3, 0.7, 1.6), LM(0xfcc419), 0, 0.35, 0, s2); mesh(new W3.SphereGeometry(0.45, 12, 10), LM(0xfcc419), 0, 1.1, 0.35, s2); mesh(new W3.BoxGeometry(0.9, 0.6, 1.2), LM(0x1c3faa), 0, 0.95, -0.15, s2); g.add(s2); const l = stoneLamp(); l.position.set(GATE.x + sx * 6.6, 0, fz + 1.6); g.add(l); }
}
function stoneLamp() { const q = new W3.Group(), st = LM(0xced4da); mesh(new W3.CylinderGeometry(0.35, 0.45, 0.3, 8), st, 0, 0.15, 0, q); mesh(new W3.CylinderGeometry(0.14, 0.16, 1.0, 8), st, 0, 0.8, 0, q); mesh(new W3.BoxGeometry(0.7, 0.6, 0.7), st, 0, 1.6, 0, q); mesh(new W3.BoxGeometry(0.4, 0.35, 0.72), BM(0xffd8a8), 0, 1.6, 0, q); const r = mesh(new W3.ConeGeometry(0.6, 0.45, 4), st, 0, 2.12, 0, q); r.rotation.y = Math.PI / 4; return q; }
function palaceDeco(g) { // 광화문: 있는 언덕·소나무·덤불 위에 돌 해태 석상·석등·기와 돌담, 바닥 무늬(화강암 마당·크림 돌길), 마을 소품 4(장독 셋·등 달린 기둥·가마·돌 해시계)
  floorPats(PAT.palYard, PAT.palYard, PAT.palPath); patOn(world.flats[0], patTex(PAT.palYard, 5, 5));
  const P = [], put = (q, x, z, ry, fade) => { q.position.set(x, 0, z); q.rotation.y = ry || 0; g.add(q); if (fade !== false) world.fade.push(q); P.push(q); return q; };
  const haetae = () => { const q = new W3.Group(), st = LM(0xced4da); mesh(new W3.BoxGeometry(1.1, 0.5, 1.4), LM(0xadb5bd), 0, 0.25, 0, q); const b = mesh(new W3.SphereGeometry(0.5, 12, 10), st, 0, 0.95, -0.1, q); b.scale.set(0.9, 1, 1.2); mesh(new W3.SphereGeometry(0.42, 12, 10), st, 0, 1.5, 0.35, q); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; mesh(new W3.SphereGeometry(0.15, 8, 6), LM(0xadb5bd), Math.cos(a) * 0.42, 1.5 + Math.sin(a) * 0.42, 0.2, q); } return q; };
  const wall = () => { const q = new W3.Group(); mesh(new W3.BoxGeometry(3.4, 1.1, 0.6), LM(0xd9cbb2), 0, 0.55, 0, q); for (let k = 0; k < 5; k++) mesh(new W3.BoxGeometry(0.5, 0.25, 0.25), LM(0xa8a091), -1.4 + k * 0.7, 0.4, 0.31, q); const r = giwa(3.8, 1.2); r.position.y = 1.05; r.scale.y = 0.4; q.add(r); return q; };
  const md = (n, sc, fb) => rmObj('decor', n, sc) || fb(); // 광화문 모델(돌 해태·석등·담장)이 있으면 그걸로
  [[-14, -30], [16, -30], [26, -14], [-26, 16]].forEach(([x, z], i) => put(md('haetae', 1.3, haetae), x, z, i));
  [[-8, 16], [22, 22], [34, -10], [10, -24]].forEach(([x, z], i) => put(md('lantern', 1.5, stoneLamp), x, z, i, false));
  [[-36, 0, 1.4], [-4, 30, 0], [28, 2, 1.8], [-30, -26, 0.8]].forEach(([x, z, r]) => put(md('wall', 1.8, wall), x, z, r));
  { const q = new W3.Group(); for (const [x, s2] of [[-0.6, 1], [0.15, 0.85], [0.8, 0.7]]) { const b = mesh(new W3.SphereGeometry(0.4 * s2, 12, 10), LM(0x6b4423), x, 0.45 * s2, 0, q); b.scale.y = 1.15; mesh(new W3.CylinderGeometry(0.28 * s2, 0.32 * s2, 0.12, 12), LM(0x4a2f17), x, 0.92 * s2, 0, q); } put(q, -15.5, 4.5, 0); }
  { const q = new W3.Group(); mesh(new W3.CylinderGeometry(0.09, 0.11, 2.6, 8), LM(0x8a5a2b), 0, 1.3, 0, q); const lt = mesh(new W3.CylinderGeometry(0.28, 0.28, 0.5, 10), new W3.MeshBasicMaterial({ color: 0xff8787 }), 0, 2.3, 0, q); mesh(new W3.CylinderGeometry(0.3, 0.3, 0.06, 10), LM(0x1c3faa), 0, 2.58, 0, q); world.fire = lt; put(q, -13.5, 7.5, -0.5); }
  { const q = new W3.Group(); mesh(new W3.BoxGeometry(1.0, 1.0, 1.2), LM(0xc92a2a), 0, 0.85, 0, q); const r = giwa(1.5, 1.6, 0x1c3faa); r.position.y = 1.35; r.scale.y = 0.35; q.add(r); for (const sx of [-0.35, 0.35]) mesh(new W3.BoxGeometry(0.08, 0.08, 2.6), LM(0x8a5a2b), sx, 0.45, 0, q); put(q, -16.5, -4.5, -0.4); }
  { const q = new W3.Group(); mesh(new W3.CylinderGeometry(0.4, 0.5, 0.8, 10), LM(0xbfbab0), 0, 0.4, 0, q); const b = mesh(new W3.SphereGeometry(0.42, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), LM(0xd9cbb2), 0, 1.15, 0, q); const n = mesh(new W3.CylinderGeometry(0.02, 0.02, 0.5, 4), LM(0x495057), 0, 1.1, 0, q); n.rotation.z = 0.7; put(q, -31, -6, 0.3); }
  { const R = RMR(); if (R && R.town && OXProps.geo(R.dir + '/town', 'jars')) { const Q = P.slice(-4), mk = n => { if (n !== 'lamp') return rmObj('town', n, 1.15, 0); const p = OXProps.make(R.dir + '/town'); for (const m of ['jars', 'palanquin', 'sundial']) if (p.nodes[m]) p.nodes[m].visible = false; p.g.scale.setScalar(1.15); world.fire = null; world.lantern = p.nodes.lantern || null; return p.g; }; // 광화문 마을 소품 모델(12-28)이 있으면 도형 대신
    ['jars', 'lamp', 'palanquin', 'sundial'].forEach((n, k) => { const q = Q[k], o = q && mk(n); if (!o) return; q.children.slice().forEach(c => q.remove(c)); q.add(o); }); } }
  world.props = (world.props || []).concat(P.filter(q => q.userData.hover));
}
const GPICK = { // 광화문 줍는 물건(도형)
  pouch: c => { const q = new W3.Group(); const b = mesh(new W3.SphereGeometry(0.22, 12, 10), LM(c), 0, 0.22, 0, q); b.scale.y = 0.9; mesh(new W3.ConeGeometry(0.1, 0.16, 8), LM(c), 0, 0.46, 0, q); mesh(new W3.TorusGeometry(0.08, 0.025, 6, 12), LM(0xfcc419), 0, 0.4, 0, q).rotation.x = Math.PI / 2; return q; },
  yeop: c => { const q = new W3.Group(); const r = mesh(new W3.TorusGeometry(0.17, 0.08, 4, 4), LM(c), 0, 0.22, 0, q); r.rotation.z = Math.PI / 4; return q; },
  pine: c => { const q = new W3.Group(); for (let k = 0; k < 4; k++) mesh(new W3.ConeGeometry(0.17 - k * 0.03, 0.12, 8), LM(c), 0, 0.12 + k * 0.09, 0, q).rotation.x = Math.PI; return q; },
  mugung: c => { const q = new W3.Group(); for (let k = 0; k < 5; k++) { const p = mesh(new W3.SphereGeometry(0.13, 8, 6), LM(c), Math.cos(k * 1.26) * 0.12, 0.2, Math.sin(k * 1.26) * 0.12, q); p.scale.y = 0.35; } mesh(new W3.SphereGeometry(0.06, 8, 6), BM(0xc2255c), 0, 0.23, 0, q); return q; },
};
function randSpot() {
  for (;;) { const a = Math.random() * Math.PI * 2, r = rnd(6, R - 5), x = Math.sin(a) * r, z = Math.cos(a) * r;
    if (Math.hypot(x - SAFE.x, z - SAFE.z) < SAFE.r + 2 || Math.hypot(x - GATE.x, z - GATE.z) < 9 || z > 31 || HILLS.some(([hx, hz, hs]) => Math.hypot(x - hx, z - hz) < 7 * hs + 2)) continue; return { x, z }; }
}

// ---------- 나와 파티 ----------
const me = { x: -22, z: 8, ry: Math.PI, grp: null, act: 0, hp: [], aCd: 0, bCd: 0, swapCd: 0, hurt: 0, moving: 0, t: 0 };
const curK = () => S.party[me.act];
const curT = () => SP[curK()][2];
// 보상 소품(12-28, 3D 모델): 대표 캐릭터가 써요. 자리는 퀴즈게임 표(모자 높이·얼굴·눈 자리)와 모델 표면을 재서 맞춰요
// FIT[캐릭터] = [모자(머리 꼭대기) y, z, 얼굴 y, z, 목 y, 귀가 긴지, 두 눈 사이의 반, 눈 y, 눈 앞 z, 눈 반지름] (게임 단위)
const FIT = {"alpaca":[1.21,0.08,1.05,0.21,0.77,0,0.134,0.877,0.42,0.059],"cat":[1.07,0.04,0.85,0.3,0.54,0,0.167,0.725,0.565,0.108],"bichon":[1.16,0.07,0.86,0.26,0.57,0,0.15,0.754,0.416,0.05],"bird":[1.12,0.02,0.86,0.3,0.66,0,0.146,0.732,0.44,0.062],"lizard":[0.93,0.15,0.72,0.32,0.5,0,0.227,0.666,0.547,0.146],"mole":[0.97,0.03,0.72,0.32,0.6,0,0.151,0.661,0.415,0.049],"penguin":[0.98,0.03,0.72,0.08,0.66,0,0.154,0.751,0.294,0.034],"turtle":[0.76,0.42,0.52,0.5,0.46,0,0.128,0.482,0.627,0.044],"squirrel":[1.03,0.18,0.76,0.32,0.68,0,0.138,0.741,0.49,0.044],"fox":[0.93,0.18,0.72,0.25,0.51,0,0.149,0.664,0.546,0.05],"wolf":[1.02,0.2,0.82,0.28,0.59,0,0.146,0.717,0.46,0.042],"rabbit":[0.92,0.16,0.66,0.2,0.56,1,0.137,0.661,0.468,0.041],"kangaroo":[1.12,0.17,0.98,0.2,0.9,1,0.102,0.985,0.394,0.036],"camel":[1.3,0.3,1.1,0.36,1.0,0,0.16,1.102,0.559,0.043],"snake":[1.18,0.1,0.96,0.18,0.88,0,0.144,0.969,0.369,0.044],"sphinx":[1.318,0.09,0.93,0.36,0.75,0,0.147,0.869,0.43,0.096]};
const gearFile = G => G.dir === 'clear' ? 'clear/' + G.node : G.dir + (G.dir === 'beach' || G.dir === 'sea' ? '/wear' : '/gear'); // 모험 클리어 액세서리는 하나씩 따로 파일
const GEAR_IC = { wavetie: '👔', neonshades: '🕶️', leafglasses: '👓', pharaohcap: '👑', captainhat: '🧢', crystalshades: '🕶️', vr: '🥽', headset: '🎧', tie: '👔', pack: '🎒', safari: '👒', vineglass: '👓', lei: '🌺', banana: '🍌', miner: '⛑️', gemglass: '🔮', gemneck: '💎', mushcap: '🍄', gat: '🎩', crown: '👑', roundglass: '👓', norigae: '🎐', nemes: '👑', goggles: '🥽', scarf: '🧣', scarab: '🪲', straw: '👒' }, GEAR_IMG = { 'clear:wavetie': 'art/clear/wavetie.webp?v=2', 'clear:neonshades': 'art/clear/neonshades.webp?v=2', 'clear:leafglasses': 'art/clear/leafglasses.webp?v=2', 'clear:pharaohcap': 'art/clear/pharaohcap.webp?v=2', 'clear:captainhat': 'art/clear/captainhat.webp?v=2', 'clear:crystalshades': 'art/clear/crystalshades.webp?v=2', 'beach:tiara': 'beach/icons/icon-tiara.png', 'beach:glasses': 'beach/icons/icon-starglasses.png', 'beach:lei': 'beach/icons/icon-lei.png', 'beach:shellhat': 'beach/icons/icon-shellhat.png', 'palace:gat': 'palace/icons/icon-gat.png', 'palace:roundglass': 'palace/icons/icon-goldglasses.png', 'palace:norigae': 'palace/icons/icon-norigae.png', 'palace:crown': 'palace/icons/icon-crown.png', 'sea:coraltiara': 'sea/icons/icon-coraltiara.png', 'sea:divehelm': 'sea/icons/icon-divehelm.png', 'sea:goggle': 'sea/icons/icon-goggle.png', 'sea:pearls': 'sea/icons/icon-pearls.png' }, GEAR_ON = { wavetie: 'neck', neonshades: 'face', leafglasses: 'face', pharaohcap: 'head', captainhat: 'head', crystalshades: 'face', tiara: 'head', shellhat: 'head', glasses: 'face', lei: 'neck', safari: 'head', banana: 'head', vineglass: 'face', nemes: 'head', straw: 'head', goggles: 'face', scarf: 'neck', scarab: 'neck', gat: 'head', crown: 'head', roundglass: 'face', norigae: 'neck', coraltiara: 'head', divehelm: 'head', goggle: 'face', pearls: 'neck' }, gearOf = id => { const a = String(id).split(':'); return a[0] === 'g' ? { dir: a[1], node: a[2] } : null; };
// 보상 소품 자리(12-28): 게임의 hatFit·glassesFit·tieFit·accVerts를 그대로 옮겨 3D 쪽 OXGear와 같은 값을 내요
const GEO3 = { cat: { hat: [1.07, 0.04], head: [0.85, 0.3], mouth: 0.54 }, bird: { hat: [1.12, 0.02], head: [0.86, 0.3], mouth: 0.66 }, lizard: { hat: [0.93, 0.15], head: [0.72, 0.32], mouth: 0.5 }, mole: { hat: [0.97, 0.03], head: [0.72, 0.32], mouth: 0.6 },
  bichon: { hatUp: 0.035, tieDy: -0.06, hat: [1.16, 0.07], head: [0.86, 0.26], mouth: 0.63 }, penguin: { hat: [0.98, 0.03], head: [0.72, 0.08], mouth: 0.66 }, fox: { tieDy: -0.07, hat: [0.93, 0.18], head: [0.72, 0.25], mouth: 0.58 }, wolf: { tieDy: -0.07, hat: [1.02, 0.2], head: [0.82, 0.28], mouth: 0.66 },
  rabbit: { longEars: 1, hat: [0.92, 0.16], head: [0.66, 0.2], mouth: 0.56 }, kangaroo: { longEars: 1, hat: [1.12, 0.17], head: [0.98, 0.2], mouth: 0.9 }, camel: { hat: [1.3, 0.3], head: [1.1, 0.36], mouth: 1.0 }, snake: { hat: [1.18, 0.1], head: [0.96, 0.18], mouth: 0.88 },
  turtle: { noEars: 1, hatUp: 0.1, hat: [0.76, 0.42], head: [0.52, 0.5], mouth: 0.46 }, squirrel: { hat: [1.03, 0.18], head: [0.76, 0.32], mouth: 0.68 }, alpaca: { hat: [1.21, 0.08], head: [1.05, 0.21], mouth: 0.77 } };
const _accV = new Map();
function accVerts(ms, key) { // 몸 표면 점(포즈 좌표, 거칠게 추림). 캐릭터마다 한 번만 재요
  if (_accV.has(key)) return _accV.get(key);
  const P = []; const v = new W3.Vector3(), hv = ms.hi ? ms.hi.visible : true; if (ms.hi) ms.hi.visible = true; // 먼 캐릭터라 가벼운 모양을 보이는 중이어도 자세한 모양으로 재요
  try {
    ms.root.updateMatrixWorld(true); const inv = new W3.Matrix4().copy(ms.pose.matrixWorld).invert();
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
  const key = Object.keys(GEO3).find(x => GEO3[x] === ms.G) || 'x';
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
function frontIn(A, f) { let z = -9; for (let i = 0, n = A.length / 3; i < n; i++) if (f(A[i * 3], A[i * 3 + 1])) z = Math.max(z, A[i * 3 + 2]); return z; }
function glassesFit(ms, sp) { // 한 가지 기본형(동그란 렌즈·코다리·코받침·안경다리)을 비율 그대로 두고 크기만: 두 렌즈 가운데가 두 눈에 오게
  if (ms.G._glFit) return ms.G._glFit; const E = EYES[sp]; if (!E) return null;
  const key = Object.keys(GEO3).find(x => GEO3[x] === ms.G) || 'x', A = accVerts(ms, key);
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
const TIE_HW = 0.16; // 나비넥타이 날개 끝까지(모양 단위)
const TIE_ADJ = { lizard: { y: -0.09, s: 0.72, zr: 0.5, z: -0.02 }, squirrel: { y: 0.03, s: 0.66, zr: 0.3, z: -0.035 }, mole: { y: -0.07, s: 0.85 }, turtle: { y: 0.06, s: 0.85 }, penguin: { y: -0.05, s: 0.78 } }; // 도마뱀: 턱 아래 가슴, 다람쥐: 앞발 위 목, 두더지: 입에서 조금 아래
function tieFit(ms, sp) { // 나비넥타이: 얼굴(입·코·턱·볼) 아래 목 자리를 재서 그 아래에, 자리가 좁으면 작게
  if (ms.G._tieFit) return ms.G._tieFit;
  const key = Object.keys(GEO3).find(x => GEO3[x] === ms.G) || 'x', V = accVerts(ms, key), n = V.length / 3, E = EYES[ms.sp || sp];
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
const GEAR_G = k => GEO3[k] || (k === 'sphinx' && window.OXSphinx && (EYES.sphinx = EYES.sphinx || OXSphinx.EYE, GEO3.sphinx = OXSphinx.GEO)) || null;
const NEMES_K = { sphinx: 1.3, alpaca: 1.22, bichon: 1.16, rabbit: 1.15, bird: 1.12, mole: 1.28, penguin: 1.28 }; // 파라오 두건이 털·머리와 겹치지 않게 더 키우는 값(12-28, 15마리 앞뒤로 보고 정함)
const NEMES_D = { sphinx: [0.05, -0.08], alpaca: [0.05, -0.08], bird: [0.05, -0.05], mole: [0.06, -0.05], penguin: [0.06, -0.05] }; // 정수리가 두건 뒤로 나오지 않게 올리고 뒤로(y, z)
const HOOD_IN = [[0.02, 0.06], [-0.03, 0.11], [-0.07, 0.14], [-0.11, 0.17], [-0.15, 0.186], [-0.19, 0.197], [-0.27, 0.208]]; // 파라오 두건 안쪽 반지름(두건 단위, 높이별)
function hoodFit(ms, h, k) { // 두건이 머리와 털에 겹치지 않게(12-28 jeong): 머리 점이 두건 안쪽 면을 넘으면 그만큼 키워요
  const A = accVerts(ms, k), F = hatFit(ms), w = new W3.Vector3(), inv = new W3.Matrix4(), rIn = y => { for (let i = 1; i < HOOD_IN.length; i++) if (y >= HOOD_IN[i][0]) { const [y0, r0] = HOOD_IN[i - 1], [y1, r1] = HOOD_IN[i]; return r1 + (r0 - r1) * (y - y1) / (y0 - y1); } return 0.208; };
  for (let it = 0; it < 1; it++) { ms.pose.updateMatrixWorld(true); inv.copy(h.matrixWorld).invert(); const R = [];
    for (let i = 0; i < A.length; i += 3) { if (A[i + 1] < F.y - 0.42) continue; w.set(A[i], A[i + 1], A[i + 2]); ms.pose.localToWorld(w).applyMatrix4(inv); if (w.y > 0 || w.y < -0.22 || w.z > -0.04) continue; R.push(Math.hypot(w.x, w.z) / rIn(w.y)); }
    if (R.length < 20) return; R.sort((a, b) => a - b); const q = R[Math.floor(R.length * 0.97)]; h.userData.hoodQ = q; if (q <= 0.97) return; h.scale.multiplyScalar(Math.min(1.3, q / 0.95)); }
}
function hatPlace(ms, h) { // 게임의 setHat과 같은 자리 계산(12-28): 머리 크기·귀·눈에 맞춰 모자를 얹어요
  const head = ms.bones && ms.bones[1], F = hatFit(ms), M = h.userData.meta || { cr: 0.17, ch: 0.12, R: 0.2, H: 0.2 }; let s = F.hw ? Math.max(0.55, Math.min(2.4, F.hw * 0.75 / M.cr)) : F.s, z = F.z, y = F.y, tilt = 0, sy = 1;
    if (M.wrap && F.hw) { s = Math.max(0.55, Math.min(2.6, F.hw * 1.02 / M.cr)); y = F.y - (M.sink != null ? M.sink : M.cr * 0.14) * s; }
    const r = M.R * s, shortEar = F.earZ != null && F.earTop - F.y < 0.2 && !ms.G.longEars;
    if (shortEar && !M.open && !M.side) { // 귀가 짧으면(알파카·고양이·여우·늑대·다람쥐) 모자는 머리 크기 그대로 얹고 귀는 모자 밖으로 나오게
      if (!M.wrap) y = F.y - 0.015; sy = Math.max(0.62, Math.min(1, (F.earTop - 0.06 - y) / (M.ch * s)));
    } else if (F.earZ != null && F.earIn < r * 0.85 + 0.01 && F.topAt && !M.side) { // 귀가 길면(토끼·캥거루) 귀 사이가 아니라 귀 앞 이마 위에, 이마 기울기만큼 숙여요
      z = Math.min(F.earZ + Math.min(r, M.cr * s) * 0.8 + 0.01, F.zf - 0.06); if (ms.G.longEars) for (let zz = F.earZ; zz < F.zf - 0.02; zz += 0.01) if (F.topAt(zz, 0.02) < F.y - 0.08) { z = zz + 0.015; break; }
      y = F.topAt(z, 0.04); const y2 = F.topAt(z + 0.06, 0.03); tilt = Math.max(0, Math.min(0.3, Math.atan2(y - y2, 0.06)));
    }
    y -= M.wrap ? 0 : 0.028 * s; { const E = EYES[ms.sp]; if (E && !M.side && !M.noEye) { const et = Math.max(...E.e.map(x => x[1] + Math.max(x[3], x[4]))); if (h.userData.frontLow == null) { let lo = 0; h.updateMatrixWorld(true); const v = new W3.Vector3(); h.traverse(o => { if (!o.isMesh) return; const p = o.geometry.attributes.position; for (let q = 0; q < p.count; q += 3) { v.fromBufferAttribute(p, q).applyMatrix4(o.matrixWorld); if (v.z > M.cr * 0.6 && Math.abs(v.x) < M.cr * 0.8 && v.y > -0.1) lo = Math.min(lo, v.y); } }); h.userData.frontLow = lo; } y = Math.max(y, et + 0.035 - h.userData.frontLow * s * sy + 0.012 * s, et + 0.02 + (M.low || 0.04) * s * 0.5); } } // 감싸는 모자도 눈은 가리지 않게
    y += ms.G.hatUp || 0; h.scale.set(s, s * sy, s); h.rotation.x = tilt - (M.back || 0); h.position.set(0, y - 0.012 * s, z); // 야구모자는 살짝 뒤로 젖혀 챙이 눈을 덮지 않게
    ms.hatTop = y + M.H * s * sy + 0.12; // 이름표 높이
  if (head) { h.position.sub(head.position).y -= 0.015; head.add(h); } else ms.pose.add(h); ms.hat = h; return h;
}

const fitM = {};
function fitMeasure(k) { // 쉬는 자세의 모델 점들로 머리 폭, 목 앞, 등 뒤를 재요(한 번만)
  if (fitM[k]) return fitM[k]; const F = FIT[k], src = models[k]; if (!F || !src || !src.hi) return null; const P = src.hi.getAttribute('position').array, SI = src.hi.getAttribute('skinIndex'), SW = src.hi.getAttribute('skinWeight'), ny = F[4] - 0.2;
  const onHead = i => !SI || (SI.array[i / 3 * 4] === 1 && SW.array[i / 3 * 4] > 0.5); // 머리 뼈에 붙은 점만(등껍질·몸통은 빼요)
  let hw = 0, nw = 0, nz = -9, bz = 9; for (let i = 0; i < P.length; i += 3) { const x = P[i], y = P[i + 1], z = P[i + 2];
    if (Math.abs(y - ny) < 0.03) nw = Math.max(nw, Math.abs(x));
    if (Math.abs(y - F[2]) < 0.06 && onHead(i)) hw = Math.max(hw, Math.abs(x));
    if (Math.abs(x) < 0.06 && Math.abs(y - ny) < 0.035) nz = Math.max(nz, z);
    if (Math.abs(x) < 0.08 && Math.abs(y - (ny - 0.12)) < 0.05) bz = Math.min(bz, z); }
  if (k === 'sphinx') hw = 0.29; return (fitM[k] = { hw: hw || 0.25, nw: nw || 0.2, ny, nz: nz > -9 ? nz : F[3], bz: bz < 9 ? bz : -0.2 });
}
function wearGear(grp, k) {
  const ms = grp.userData.ms, F = FIT[k]; if (!ms || !F || !S.wear || !window.OXMob) return; const Mz = fitMeasure(k); if (!Mz) return;
  grp.updateMatrixWorld(true); const head = ms.bones[1] || ms.pose, body = ms.bones[0] || ms.pose, v = new W3.Vector3();
  for (const slot in S.wear) { const G = gearOf(S.wear[slot]); if (!G) continue; const file = gearFile(G), P = OXProps.make(file); if (!P) continue; const I = (P.info.gear || {})[G.node] || P.info[G.node] || {}; let o = null;
    if ((G.dir === 'beach' || G.dir === 'sea') && window.OXWear && OXWear.goggles) { const N = G.node, ON = GEAR_ON[N]; ms.G = ms.G || GEAR_G(k); if (!ms.G) continue; // 해변·바다: 3D 쪽 wear.js와 게임 자리 계산(12-28)
      if (ON === 'head') { const h = OXWear.hat(file, N, P.info); if (h) { hatPlace(ms, h); if (k === 'turtle' && N !== 'divehelm') { h.scale.multiplyScalar(0.78); h.position.y += 0.06; } } }
      else if (ON === 'face') { const GF = glassesFit(ms, k), m = GF && (N === 'goggle' ? OXWear.goggles(file, GF) : OXWear.glasses(file, GF)); if (m) { if (head !== ms.pose) { m.position.copy(head.position).negate(); head.add(m); } else ms.pose.add(m); } }
      else { const m = N === 'pearls' ? OXWear.pearls(file, accVerts(ms, k), tieFit(ms, k)) : OXWear.lei(file, accVerts(ms, k), tieFit(ms, k)); if (m) ms.pose.add(m); }
      continue; }
    if (G.dir === 'beach' && (G.node === 'glasses' || G.node === 'lei')) { if (!window.OXWear) continue; const kk = Math.max(F[6], F[9] * 1.08 / 0.78), z = F[8] + 0.012 * kk / 0.15;
      o = G.node === 'glasses' ? OXWear.glasses(file, { k: kk, y: F[7], z, bz: z, yaw: 0 }) : OXWear.lei(file, models[k].hi.getAttribute('position').array, { y: k === 'sphinx' ? 0.55 : Mz.ny + 0.04, z: k === 'sphinx' ? 0.53 : Mz.nz, s: Math.max(0.8, Math.min(1.3, Mz.hw / 0.25)) });
      if (!o) continue; if (G.node === 'lei') { ms.pose.add(o); continue; } const hd = new W3.Group(); hd.add(o); v.set(0, 0, 0); ms.pose.localToWorld(v); head.worldToLocal(v); hd.position.copy(v); head.add(hd); continue; }
    if (G.dir !== 'beach' && G.dir !== 'sea' && G.node !== 'headset' && window.OXGear) { const N = G.node; ms.G = ms.G || GEAR_G(k); if (!ms.G) continue; // 사이버·정글·사막: 3D 쪽 OXGear와 게임 자리 계산(15마리에 맞춘 값)
      const ON = I.on || GEAR_ON[N];
      if (ON === 'head') { const h = OXGear.hat(file, N, P.info); if (h) { hatPlace(ms, h); OXGear.fitHat(ms, N, k); if (N === 'nemes' && NEMES_K[k]) h.scale.multiplyScalar(NEMES_K[k]); if (N === 'nemes' && NEMES_D[k]) { h.position.y += NEMES_D[k][0]; h.position.z += NEMES_D[k][1]; } if (k === 'turtle' && (N === 'gat' || N === 'crown' || N === 'miner' || N === 'mushcap')) { h.scale.multiplyScalar(N === 'gat' ? 0.72 : N === 'crown' ? 0.8 : 0.85); h.position.y += 0.05; } } }
      else if (ON === 'face' || N === 'vr') { const m = OXGear.face(file, N, glassesFit(ms, k), k); if (m) { if (head !== ms.pose) { m.position.copy(head.position).negate(); head.add(m); } else ms.pose.add(m); } }
      else if (N === 'norigae' && OXGear.pendant) { const m = OXGear.pendant(file, N, accVerts(ms, k), tieFit(ms, k)); if (m) ms.pose.add(m); }
      else if (N === 'pack') { const m = OXGear.back(file, N, accVerts(ms, k), tieFit(ms, k), k); if (m) ms.pose.add(m); }
      else { const m = OXGear.neck(file, N, accVerts(ms, k), tieFit(ms, k), k); if (m) ms.pose.add(m); }
      continue; }
    o = OXMob.pick(file, G.node); if (!o) continue;
    let at, s = 1, par = head;
    if (G.node === 'vr') { const kk = Math.max(F[6], F[9] * 1.08 / 0.78), bw = new W3.Box3().setFromObject(o), hv = (bw.max.x - bw.min.x) / 2 || 1; s = Math.min(kk, Mz.hw * 0.98 / hv); at = [0, F[7], F[8] + 0.012 * kk / 0.15]; }
    else if (G.node === 'headset') { const cr = I.cr || 0.18; s = Math.max(0.5, Math.min(2.2, Mz.hw * 0.8 / cr)); at = [0, F[0] - cr * 0.3 * s, F[1]]; }
    else if (G.node === 'vineglass' || G.node === 'goggles') { s = Math.max(F[6], F[9] * 1.08 / 0.78); at = [0, F[7], F[8] + 0.012 * s / 0.15]; }
    else if (G.node === 'scarf' || G.node === 'scarab') { const bw = new W3.Box3().setFromObject(o), hv = (bw.max.x - bw.min.x) / 2 || 0.2; s = k === 'sphinx' ? 1.4 : Math.max(0.7, Math.min(2.2, Mz.nw * 1.12 / hv)); at = [0, k === 'sphinx' ? 0.55 : Mz.ny + 0.02, (k === 'sphinx' ? 0.53 : Mz.nz) + 0.01]; par = body; }
    else if (G.node === 'lei') { s = k === 'sphinx' ? 1.35 : Math.max(0.7, Math.min(2.2, Mz.nw * 1.1 / 0.165)); at = [0, k === 'sphinx' ? 0.55 : Mz.ny + 0.02, (k === 'sphinx' ? 0.53 : Mz.nz) + 0.01]; par = body; }
    else if (G.node === 'tiara' || G.node === 'shellhat' || G.node === 'safari' || G.node === 'banana' || G.node === 'nemes' || G.node === 'straw') { if (G.node === 'nemes') { const c = OXMob.pick(file, 'nemes_collar'); if (c) o.add(c); } const cr = I.cr || 0.17; s = Math.max(0.55, Math.min(G.node === 'nemes' ? 1.85 : 2.4, Mz.hw * (G.node === 'nemes' ? 0.95 : I.wrap ? 1.02 : 0.75) / cr)); at = [0, F[0] - (I.wrap ? (I.sink != null ? I.sink : cr * 0.14) * s : 0.03 * s), F[1] + (F[5] ? 0.06 : 0)]; }
    else if (G.node === 'tie') { s = k === 'sphinx' ? 1.2 : Math.max(0.8, Math.min(1.3, Mz.hw / 0.25)); at = [0, k === 'sphinx' ? 0.55 : Mz.ny + 0.04, (k === 'sphinx' ? 0.53 : Mz.nz) + 0.01]; par = body; }
    else if (G.node === 'pack') { s = Math.max(0.7, Math.min(1.3, Mz.hw / 0.25)); at = [0, Mz.ny - 0.16, Mz.bz - 0.01]; par = body; }
    else continue;
    o.scale.setScalar(s); v.set(at[0], at[1], at[2]); ms.pose.localToWorld(v); par.worldToLocal(v); o.position.copy(v); par.add(o); }
}
// 퀴즈 게임에서 쓴 모자·안경·나비넥타이를 모험에서도(로비에서 왔을 때). 모험 소품을 같은 자리에 쓰면 모험 소품이 먼저예요
const QW = {};
function qzParse(P) { // 로비 창이 보낸 소품: 모양은 그대로 읽고, 무늬 그림은 이 화면 캔버스에 다시 그려 바로 보이게
  if (!P || !P.j) return null; const o = new W3.ObjectLoader().parse(P.j), T = {}; for (const t of P.j.textures || []) T[t.uuid] = t.image;
  o.traverse(m => { if (!m.isMesh) return; for (const M of [].concat(m.material)) { const tx = M && M.map, D = tx && P.px && P.px[T[tx.uuid]]; if (!D) continue;
    const cv = document.createElement('canvas'); cv.width = D.w; cv.height = D.h; const g = cv.getContext('2d'); if (!g || !g.createImageData) continue; const id = g.createImageData(D.w, D.h); id.data.set(D.d); g.putImageData(id, 0, 0); tx.image = cv; tx.needsUpdate = true; } });
  return o;
}
function qzObj(key, mk) { if (!(key in QW)) { let P = null; try { P = mk(); } catch (e) {} try { QW[key] = P ? qzParse(P) : null; } catch (e) { QW[key] = null; } } return QW[key] ? QW[key].clone() : null; }
function wearQuiz(grp, k) {
  if (!QH || !grp || !FIT[k]) return; const ms = grp.userData.ms; if (!ms) return; ms.G = ms.G || GEAR_G(k); if (!ms.G) return;
  const W0 = S.wear || {}, head = (ms.bones && ms.bones[1]) || ms.pose; grp.updateMatrixWorld(true); const on = v => v && v !== 'none';
  try { if (on(QI.hat) && !W0.head) { const h = qzObj('h:' + QI.hat, () => QH.hat(QI.hat)); if (h) hatPlace(ms, h); } } catch (e) {}
  try { if (on(QI.gl) && !W0.face) { const GF = glassesFit(ms, k), m = GF && qzObj('g:' + QI.gl + ':' + k, () => QH.gl(QI.gl, GF)); if (m) { if (head !== ms.pose) { m.position.copy(head.position).negate(); head.add(m); } else ms.pose.add(m); } } } catch (e) {}
  try { if (on(QI.ti) && !W0.neck) { const T = tieFit(ms, k), m = T && qzObj('t:' + QI.ti + ':' + k, () => QH.ti(QI.ti, T.bend)); if (m) { m.position.set(0, T.y, T.z); m.scale.setScalar(T.s); ms.pose.add(m); } } } catch (e) {}
}
function buildMe() {
  if (me.grp) { me.grp.parent && me.grp.parent.remove(me.grp); }
  me.grp = makeChar(curK()); wearGear(me.grp, curK()); wearQuiz(me.grp, curK()); me.grp.position.set(me.x, 0, me.z); me.grp.rotation.y = me.ry; scene.add(me.grp);
}
function heal() { me.hp = S.party.map(() => HPM); me.mp = S.party.map(() => MPM); }
function swapTo(i, auto) {
  if (i === me.act || i < 0 || i >= S.party.length) return;
  if (me.hp[i] <= 0) { if (!auto) toast(SP[S.party[i]][0] + '은(는) 기절해 있어요. 촌장님께 쉬어 가요'); return; }
  if (!auto && me.swapCd > 0) return;
  me.act = i; me.swapCd = 1; buildMe(); party(); hud();
  if (!auto) { toast(SP[curK()][1] + ' ' + SP[curK()][0] + ' 차례! (' + curT() + ')', 1.2); tutEv('swap'); }
}
function meHitFx(src) { // 내가 맞을 때 타격감: 빨간 번쩍, 뒤로 조금 밀림, 화면 가장자리 붉은 빛, 약한 흔들림, 소리, 폰 진동(대장은 더 크게)
  const boss = !!(src && src.K && src.K.boss); me.hitT = 0.35;
  if (src && mode === 'field') { const L = Math.hypot(me.x - src.x, me.z - src.z) || 1; me.kb = { x: (me.x - src.x) / L * (boss ? 1.0 : 0.55), z: (me.z - src.z) / L * (boss ? 1.0 : 0.55), t: 0.15 }; }
  shakeT = boss ? 0.22 : 0.14; shakeA = boss ? 0.09 : 0.05; hitSnd(boss ? 2.2 : 1.3);
  const V = $('hurtV'); if (V) { V.classList.remove('on'); void V.offsetWidth; V.classList.add('on'); clearTimeout(meHitFx.t); meHitFx.t = setTimeout(() => V.classList.remove('on'), boss ? 380 : 260); }
  try { if (navigator.vibrate) navigator.vibrate(boss ? 70 : 35); } catch (e) {}
}
function meShove(dt) { // 밀려도 섬 밖·바위·동굴 건물·눈사람 속으로는 안 들어가요(걷기와 같은 규칙)
  const k = me.kb; if (!k) return; const f = 2 * Math.max(0, k.t) / 0.15 * dt / 0.15; k.t -= dt; if (k.t <= 0) me.kb = null;
  let nx = me.x + k.x * f, nz = me.z + k.z * f; const d = Math.hypot(nx, nz); if (d > R) { nx *= R / d; nz *= R / d; }
  const bo = world.boulder; if (bo && S.boulder < 3 && Math.hypot(nx - bo.position.x, nz - bo.position.z) < 2.4) return;
  if (Math.hypot(nx - GATE.x, (nz - (GATE.z - 4)) / 0.8) < 9.5) return; for (const sn of world.snow) if (Math.hypot(nx - sn.x, nz - sn.z) < 1.0) return;
  me.x = nx; me.z = nz;
}
function hurt(n, src) {
  if (me.hurt > 0) return; me.hurt = 0.8;
  if (curT() === '단단') n *= 0.5; n = Math.round(n);
  me.hp[me.act] = Math.max(0, me.hp[me.act] - n); hud(); party(); popNum(me.x, myTop(), me.z, n, 'me'); meHitFx(src);
  if (me.hp[me.act] <= 0) faint();
}
function faint(why) {
  toast((why || '') + SP[curK()][0] + '이(가) 기절했어요', 1.6);
  const nx = me.hp.findIndex(h => h > 0);
  if (nx >= 0) { swapTo(nx, true); return true; }
  return false;
}
// 모두 쓰러지면(12-28 jeong): 코인 100으로 부활, 또는 퀴즈게임 1·2·3등 보상인 리셋물약 1개로 부활. 둘 다 없으면 퀴즈게임에서 물약을 받아 와요(진행은 저장돼 있어요)
const POT_KEY = 'aoxPotion.v1', REV_COIN = 100, potN = () => { try { return Math.max(0, +localStorage.getItem(POT_KEY) || 0); } catch (e) { return 0; } }, potUse = () => { const n = potN(); if (n < 1) return false; try { localStorage.setItem(POT_KEY, String(n - 1)); } catch (e) { return false; } return true; };
function revive(how) { heal(); me.act = 0; buildMe(); hud(); party(); S.down = 0; save(); for (const c of world.claws) if (!c.dead && Math.hypot(c.x - me.x, c.z - me.z) < 4) { const L = Math.hypot(c.x - me.x, c.z - me.z) || 1; c.kb = { x: (c.x - me.x) / L * 3, z: (c.z - me.z) / L * 3, t: 0.25 }; cc(c, 'stun', 1.5); } me.hurt = 1.5; toast(how + ' 3마리 모두 기운을 차렸어요!', 2); }
function allDown() {
  S.down = 1; save(); const pots = potN(), btns = [];
  if (S.coins >= REV_COIN) btns.push(['🪙 ' + REV_COIN + '코인으로 부활', () => { S.coins -= REV_COIN; srvSpend({ k: 'revive' }); save(); revive('코인으로'); }, 'go']);
  if (pots > 0) btns.push(['🧪 리셋물약으로 부활', () => { if (potUse()) revive('리셋물약으로'); else allDown(); }, 'go']);
  if (!btns.length) btns.push(['퀴즈게임에서 물약 받기', toLobby, 'go']);
  modal('😵 모두 쓰러졌어요', `<p>코인 ${REV_COIN}개나 리셋물약 1개로 그 자리에서 다시 일어날 수 있어요.</p><p><img src="art/potion.png" alt="리셋물약" style="width:72px;height:72px"></p><p>지금 🪙 ${S.coins.toLocaleString()}개 · 리셋물약 ${pots}개</p>${btns[0][0].startsWith('퀴즈') ? '<p>둘 다 없어요. 퀴즈게임에서 1·2·3등을 하면 리셋물약을 받아요. 진행은 저장돼 있어서 받아 오면 이어서 해요.</p>' : ''}`, btns);
  const B = $('tkBtns'); if (B) B.dataset.lock = '1';
}

// ---------- 입력 ----------
let zoom = 1, camGate = 1;
const keys = {};
const joy = { x: 0, z: 0, id: null };
addEventListener('keydown', e => {
  keys[e.code] = 1;
  if (e.code === 'Space') { act('J'); e.preventDefault(); } // 본게임과 같게: 스페이스 점프, Q 기술1, W 기술2(J도 기술2)
  if (e.code === 'KeyQ' && !e.repeat) aDown();
  if (e.code === 'KeyW' || e.code === 'KeyJ') act('B');
  if (e.code === 'KeyE' || e.code === 'Enter') act('T');
  if (e.code === 'KeyR') drinkPot('hp'); if (e.code === 'KeyF') drinkPot('mp');
  if (e.code === 'Digit1') swapTo(0); if (e.code === 'Digit2') swapTo(1); if (e.code === 'Digit3') swapTo(2);
});
addEventListener('keyup', e => { keys[e.code] = 0; if (e.code === 'KeyQ') aUp(); });
function setupTouch() {
  const cv = renderer.domElement, pts = new Map(); let d0 = 0, z0 = 1;
  const pd = () => { const a = [...pts.values()]; return a.length < 2 ? 0 : Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); };
  cv.addEventListener('pointerdown', e => { pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.size === 2) { d0 = pd(); z0 = zoom; } });
  cv.addEventListener('pointermove', e => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.size === 2 && d0) zoom = Math.max(0.6, Math.min(1.8, z0 * d0 / (pd() || d0))); });
  const pu = e => { pts.delete(e.pointerId); if (pts.size < 2) d0 = 0; }; cv.addEventListener('pointerup', pu); cv.addEventListener('pointercancel', pu);
  addEventListener('wheel', e => { zoom = Math.max(0.6, Math.min(1.8, zoom * (e.deltaY > 0 ? 1.1 : 1 / 1.1))); }, { passive: true });
  const J = $('joy'), K = $('joyK');
  const mv = t => { const r = J.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; let dx = t.clientX - cx, dy = t.clientY - cy; const L = Math.hypot(dx, dy), M = r.width / 2 - 20; if (L > M) { dx *= M / L; dy *= M / L; } K.style.left = (40 + dx) + 'px'; K.style.top = (40 + dy) + 'px'; joy.x = dx / M; joy.z = dy / M; };
  J.addEventListener('pointerdown', e => { joy.id = e.pointerId; J.setPointerCapture(e.pointerId); mv(e); });
  J.addEventListener('pointermove', e => { if (e.pointerId === joy.id) mv(e); });
  const up = e => { if (e.pointerId !== joy.id) return; joy.id = null; joy.x = joy.z = 0; K.style.left = '40px'; K.style.top = '40px'; };
  J.addEventListener('pointerup', up); J.addEventListener('pointercancel', up);
  $('tutNext').addEventListener('click', () => tutEv('next')); $('tutSkip').addEventListener('click', tutEnd); $('mapB').addEventListener('click', mapOpen); if (QH) { $('lobB').classList.remove('hide'); $('lobB').addEventListener('click', toLobby); } mapDrag(); $('mapX').addEventListener('click', mapClose); $('mapL').addEventListener('click', e => { const b = e.target.closest && e.target.closest('button[data-r]'); if (b) mapPick(b.dataset.r, b.dataset.a); }); $('help').addEventListener('click', () => { if (mode === 'field' && !paused) tutStart(); });
  $('qFold').addEventListener('click', e => { e.stopPropagation(); const q = $('quest'); q.classList.toggle('fold'); $('qFold').textContent = q.classList.contains('fold') ? '▾' : '▴'; });
  $('quest').addEventListener('click', e => { const r = e.target.closest && e.target.closest('.qrow'); if (r) questDetail(r.dataset.k); else if ($('quest').classList.contains('fold')) $('qFold').click(); else questDetail('main'); });
  $('bA').addEventListener('pointerdown', e => { e.preventDefault(); try { $('bA').setPointerCapture(e.pointerId); } catch (x) {} aDown(); }); // 누르고 있으면 모아 치기
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) $('bA').addEventListener(ev, aUp);
  $('bB').addEventListener('pointerdown', e => { e.preventDefault(); act('B'); });
  $('pbhp').addEventListener('pointerdown', e => { e.preventDefault(); drinkPot('hp'); }); $('pbmp').addEventListener('pointerdown', e => { e.preventDefault(); drinkPot('mp'); }); potTint('hp'); potTint('mp');
  $('bJ').addEventListener('pointerdown', e => { e.preventDefault(); act('J'); });
}

// ---------- 기술 ----------
let mode = 'pick', paused = true;
function inFront(x, z, range, arc) {
  const dx = x - me.x, dz = z - me.z, d = Math.hypot(dx, dz); if (d > range) return false; if (d < 0.6) return true;
  const fx = Math.sin(me.ry), fz = Math.cos(me.ry); return (dx * fx + dz * fz) / d > Math.cos(arc);
}
function act(k, pw) {
  tutEv(k);
  if (paused) return;
  if (k === 'T') { talk(); return; }
  if (mode === 'cave') return;
  if (k === 'J') return jump();
  if (k === 'A') return skillA(pw);
  if (k === 'B') return skillB();
}
// ---------- 스킬 동작·효과(퀴즈 게임 game.js에서 그대로 옮김, 12-28) ----------
const SP_B = { penguin: 'bird', fox: 'cat', wolf: 'bichon', rabbit: 'alpaca', kangaroo: 'cat', camel: 'alpaca', snake: 'lizard', turtle: 'cat', squirrel: 'cat', sphinx: 'cat' }, bsp = k => SP_B[k] || k || 'alpaca';
const OWN_B = new Set(['turtle', 'squirrel', 'kangaroo', 'snake', 'rabbit']);
const B_DUR = { alpaca: 0.4, cat: 0.8, bichon: 0.6, bird: 0.7, lizard: 0.65, mole: 0.4, fox: 0.8, wolf: 1.0, penguin: 0.5, turtle: 0.4, squirrel: 1.2, kangaroo: 0.6, snake: 0.55, rabbit: 0.45 };
const bEnv = u => u < 0.2 ? Math.sin(u / 0.2 * Math.PI / 2) : u > 0.8 ? Math.sin((1 - u) / 0.2 * Math.PI / 2) : 1; // 기술 B 동작: 들어가고 나오는 모양
const bThrust = u => u < 0.1 || u > 0.9 ? 0 : Math.max(0, Math.sin((u - 0.1) / 0.8 * 2 * Math.PI * 2 - Math.PI / 2) * 0.5 + 0.5); // 두 번 내밀기
const RB = { head: 1, FL: 2, FR: 3, BL: 4, BR: 5, tail: 6, WL: 7, WR: 8 };
function animRig(e, ms, dt, now, dancing) { // 퀴즈 게임 animRig 그대로(12-28 jeong: 스킬 동작을 퀴즈 게임과 똑같이)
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
// 기술 효과(퀴즈 게임과 같은 모양): 침(날아가는 물방울), 짖기 음파, 하악질 둘레 파동, 도마뱀 혀
const FXG = { spit: new W3.SphereGeometry(0.07, 8, 6), wave: new W3.TorusGeometry(0.32, 0.035, 6, 20, Math.PI * 0.8).rotateZ(Math.PI * 0.1), hiss: new W3.RingGeometry(0.82, 1, 40).rotateX(-Math.PI / 2), tongue: new W3.CylinderGeometry(0.03, 0.05, 1, 8).translate(0, 0.5, 0) };
const FXM = { spit: new W3.MeshLambertMaterial({ color: '#e6fbff', emissive: '#4aa8c8' }), tongue: new W3.MeshLambertMaterial({ color: '#ff6f91', emissive: '#5a1020' }) }, FXS = [], FX_UP = new W3.Vector3(0, 1, 0), FXV = [new W3.Vector3(), new W3.Vector3(), new W3.Vector3()];
function fxAdd(kind, o) { const m = new W3.Mesh(FXG[kind], FXM[kind] || new W3.MeshBasicMaterial({ color: kind === 'wave' ? '#fff1a8' : '#ff9ab8', transparent: true, depthWrite: false, side: W3.DoubleSide })); m.visible = false; scene.add(m); FXS.push(Object.assign({ kind, m, t: 0, d: 0.4 }, o)); }
const mouthY = k => ((k === 'sphinx' && window.OXSphinx ? OXSphinx.GEO : GEO3[k]) || {}).mouth || 0.7;
function skillFxB(k, target) { // 퀴즈 게임 skillBFx와 같은 갈래: 여우·늑대·펭귄·거북이·다람쥐·캥거루·뱀·토끼는 몸 동작만
  const sp = bsp(k), [fx, fz] = fwd(); me.spitT = me.spitD = B_DUR[k] || B_DUR[sp] || 0.4; if (sp === 'alpaca' || sp === 'bichon' || sp === 'lizard') me.recoil = 0.2; // 쏠 때 몸이 뒤로 살짝 반동
  if (k === 'fox' || k === 'wolf' || k === 'penguin' || OWN_B.has(k)) return;
  const my = mouthY(k), a = new W3.Vector3(me.x + fx * 0.45, my, me.z + fz * 0.45);
  if (sp === 'alpaca') { me.spitT = 0.4; const b = target ? new W3.Vector3(target.x, target.K.fly ? 1.6 : target.K.boss ? 1.6 : 0.8, target.z) : new W3.Vector3(me.x + fx * 3.4, 0.1, me.z + fz * 3.4); fxAdd('spit', { a, b, t: -0.18, d: 0.22 + a.distanceTo(b) * 0.04 }); }
  else if (sp === 'cat') fxAdd('hiss', { t: -0.15, d: 0.45 });
  else if (sp === 'bichon') { for (const t0 of [0.08, 0.08 + me.spitD / 2]) for (const q of [0, 1]) fxAdd('wave', { t: -(t0 + q * 0.08), d: 0.42 }); }
  else if (sp === 'lizard') fxAdd('tongue', { tg: target || null, d: me.spitD });
}
function fxTick(dt) {
  const [fx, fz] = fwd();
  for (let i = FXS.length - 1; i >= 0; i--) { const f = FXS[i], m = f.m; f.t += dt;
    if (f.t >= f.d || mode !== 'field') { scene.remove(m); if (m.material !== FXM[f.kind]) m.material.dispose(); FXS.splice(i, 1); continue; }
    if (f.t < 0) { m.visible = false; continue; } const u = f.t / f.d; m.visible = true;
    if (f.kind === 'spit') { m.scale.setScalar(2.2); m.position.set(f.a.x + (f.b.x - f.a.x) * u, f.a.y + (f.b.y - f.a.y) * u + Math.sin(u * Math.PI) * 0.25, f.a.z + (f.b.z - f.a.z) * u); const tr = hfxGet('glow'); tr.position.copy(m.position); HFX.push({ m: tr, kind: 'trail', t: 0, d: 0.22 }); }
    else if (f.kind === 'wave') { const dist = 0.45 + u * 3.6; m.position.set(me.x + fx * dist, mouthY(curK()), me.z + fz * dist); m.rotation.set(0, Math.atan2(fx, fz), 0); m.scale.setScalar(0.7 + u * 1.3); m.material.opacity = 0.9 * (1 - u); }
    else if (f.kind === 'hiss') { m.position.set(me.x, 0.06, me.z); m.scale.setScalar((0.5 + u * 1.1) * 2.2); m.material.opacity = 0.85 * (1 - u); }
    else { const t = f.tg, a = FXV[0].set(me.x + fx * 0.5, mouthY(curK()), me.z + fz * 0.5), tx = t ? t.x - fx * 0.35 : me.x + fx * 1.6, tz = t ? t.z - fz * 0.35 : me.z + fz * 1.6, lo = FXV[1].set(tx, 0.15, tz), hiY = t ? (t.K.boss ? 1.8 : 1.0) : a.y + 0.2;
      let tip; if (u < 0.3) tip = FXV[2].copy(a).lerp(lo, u / 0.3); else if (u < 0.65) tip = FXV[2].copy(lo).setY(0.15 + (hiY - 0.15) * (u - 0.3) / 0.35); else tip = FXV[2].set(tx, hiY, tz).lerp(a, (u - 0.65) / 0.35);
      const dv = tip.sub(a), len = Math.max(0.01, dv.length()); m.position.copy(a); m.quaternion.setFromUnitVectors(FX_UP, dv.divideScalar(len)); m.scale.set(1, len, 1); } }
}
// ---------- 기술(본게임 그대로)·점프 ----------
const airborne = () => !!me.jump && (me.jump.y || 0) > 0.25, safe = () => airborne() || me.under > 0 || me.shell > 0 || me.rideT > 0; // 점프 중·땅속·등껍질·올라탄 동안은 꽃게에게 안 맞아요
const fwd = () => [Math.sin(me.ry), Math.cos(me.ry)];
function inDir(c, dx, dz, range, arc) { const x = c.x - me.x, z = c.z - me.z, d = Math.hypot(x, z); if (d > range) return false; if (d < 0.5) return true; return (x * dx + z * dz) / d > Math.cos(arc); }
const liveC = () => world.claws.filter(c => !c.dead);
const busy = () => me.under > 0 || me.shell > 0 || me.rideT > 0;
// ---------- 타격감(12-28 jeong: "몬스터가 피격시 타격감을 살려줘") ----------
// 공격이 닿는 순간: 하얗게 번쩍, 찌그러졌다 튕김, 뒤로 밀림(대장은 덜), 별·파편, 아주 짧은 멈춤, 약한 화면 흔들림, 타격 소리. 센 공격·쓰러뜨리는 공격은 더 크게
const HITQ = []; function later(t, fn) { HITQ.push({ t, fn }); }
let hitStop = 0, shakeT = 0, shakeA = 0, hsT = 0, hsBuf = null; const camShake = new W3.Vector3(), HFX = [], HFX_POOL = { glow: [], star: [], deb: [] }, WHITE = new W3.Color(1, 1, 1);
let hfxTex = null;
function hfxTexs() {
  if (hfxTex) return hfxTex; const mk = (f) => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d'); try { if (c && c.createRadialGradient) f(c); } catch (e) {} return new W3.CanvasTexture(cv); };
  hfxTex = { glow: mk(c => { const g = c.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,0.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }),
    star: mk(c => { c.translate(64, 64); c.beginPath(); for (let i = 0; i < 16; i++) { const r = i % 2 ? 16 : (i % 4 ? 46 : 62), a = i / 16 * Math.PI * 2; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fillStyle = '#fff3bf'; c.strokeStyle = '#ffa94d'; c.lineWidth = 5; c.fill(); c.stroke(); c.beginPath(); c.arc(0, 0, 14, 0, Math.PI * 2); c.fillStyle = '#ffffff'; c.fill(); }) };
  return hfxTex;
}
const DEB_G = new W3.TetrahedronGeometry(0.08), DEB_M = [new W3.MeshBasicMaterial({ color: 0xffffff }), new W3.MeshBasicMaterial({ color: 0xffd43b }), new W3.MeshBasicMaterial({ color: 0xff922b }), new W3.MeshBasicMaterial({ color: 0x99e9f2 }), new W3.MeshBasicMaterial({ color: 0xff8fab })];
function hfxGet(kind, mi) {
  const P = HFX_POOL[kind] || (HFX_POOL[kind] = []), o = P.pop(); if (o) { o.visible = true; if (kind === 'deb') o.material = DEB_M[mi != null ? mi : (Math.random() * 3) | 0]; return o; } const T = hfxTexs(); let m;
  if (kind === 'deb') m = new W3.Mesh(DEB_G, DEB_M[mi != null ? mi : (Math.random() * 3) | 0]);
  else if (kind === 'ring') m = new W3.Mesh(new W3.TorusGeometry(0.5, 0.06, 6, 28), new W3.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false }));
  else if (kind === 'splat') { m = new W3.Mesh(new W3.CircleGeometry(0.5, 14).rotateX(-Math.PI / 2), new W3.MeshBasicMaterial({ color: 0xc5f6fa, transparent: true, opacity: 0.7, depthWrite: false })); m.renderOrder = 3; }
  else { m = new W3.Sprite(new W3.SpriteMaterial({ map: T[kind], transparent: true, depthWrite: false, depthTest: kind !== 'star', blending: kind === 'glow' ? W3.AdditiveBlending : W3.NormalBlending })); m.renderOrder = kind === 'star' ? 990 : 980; }
  scene.add(m); return m;
}
const monMid = c => c.K.boss ? 1.25 : c.K.fly ? 1.6 : 0.55;
const RED = new W3.Color(1, 0.15, 0.1), FXK = { spit: { deb: 3, w: '철퍽!', ring: 0xc5f6fa }, bark: { deb: 1, w: '왕!', ring: 0xfff1a8 }, lick: { deb: 2, w: '찰싹!', ring: 0xff9ab8 }, hiss: { deb: 1, w: '하악!', ring: 0xd0bfff } };
function hitFx(c, pw, light, kind) { // pw: 보통 1, 상성 ×2 1.5, 쓰러뜨림 2.2 / light: 데미지 없는 기술(묶기·침묵)이 닿을 때
  if (!scene || mode !== 'field') return; const boss = c.K.boss;
  c.hitT = 0.24; c.hitP = light ? 0.55 : pw; c.wf = light ? 0.08 : 0.12;
  let dx = c.x - me.x, dz = c.z - me.z; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
  const y = monMid(c), hx = c.x - dx * c.rad * 0.55, hz = c.z - dz * c.rad * 0.55;
  const g = hfxGet('glow'), gs = (boss ? 3.2 : c.K.fly ? 1.9 : 1.7) * (light ? 0.8 : 1); g.position.set(c.x, y, c.z + 0.2); HFX.push({ m: g, kind: 'glow', t: 0, d: light ? 0.1 : 0.14, s: gs, o: light ? 0.45 : 0.8 });
  const s = hfxGet('star'); s.position.set(hx, y + 0.1, hz + 0.15); s.material.rotation = Math.random() * Math.PI; HFX.push({ m: s, kind: 'star', t: 0, d: light ? 0.15 : 0.2, s: (light ? 0.6 : 0.85) + 0.35 * Math.min(pw, 2.2) });
  const nd = light ? 3 : pw > 2 ? 12 : pw > 1.2 ? 8 : 5;
  const XK = FXK[kind]; if (XK) { popWord(c.x, monMid(c) + 1.1, c.z, XK.w); const rg = hfxGet('ring'); rg.material.color.setHex(XK.ring); rg.position.set(c.x, monMid(c), c.z); rg.lookAt(cam ? cam.position : rg.position); HFX.push({ m: rg, kind: 'ring', t: 0, d: 0.3, s: c.K.boss ? 2.4 : 1.4 }); if (kind === 'spit') { const sp = hfxGet('splat'); sp.position.set(c.x + (Math.random() - 0.5) * 0.4, 0.035, c.z + (Math.random() - 0.5) * 0.4); HFX.push({ m: sp, kind: 'splat', t: 0, d: 1.4, s: c.K.boss ? 1.8 : 1.1 }); } }
  for (let i = 0; i < nd; i++) { const d = hfxGet('deb', XK && XK.deb), a = Math.atan2(-dx, -dz) + (Math.random() - 0.5) * 2.6, sp = 2 + Math.random() * 2.5 * Math.min(pw, 2); d.position.set(hx, y, hz); HFX.push({ m: d, kind: 'deb', t: 0, d: 0.4 + Math.random() * 0.2, v: [Math.sin(a) * sp, 2 + Math.random() * 2.5, Math.cos(a) * sp], r: Math.random() * 10 }); }
  if (!light) { hitStop = Math.max(hitStop, pw > 2 ? 0.1 : pw > 1.2 ? 0.07 : 0.045); shakeT = 0.16 + (pw > 2 ? 0.08 : 0); shakeA = Math.max(shakeT > 0 ? shakeA : 0, Math.min(0.12, 0.045 * pw)); }
  hitSnd(light ? 0.4 : pw);
}
function hitSnd(pw) {
  const now = performance.now(); if (now - hsT < 45) return; hsT = now;
  try { beepCtx = beepCtx || new (window.AudioContext || window.webkitAudioContext)(); const C = beepCtx, t = C.currentTime, v = Math.min(1.4, pw);
    const o = C.createOscillator(), g = C.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(pw > 2 ? 150 : 190, t); o.frequency.exponentialRampToValueAtTime(50, t + 0.13); g.gain.setValueAtTime(0.3 * v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.15); o.connect(g); g.connect(C.destination); o.start(t); o.stop(t + 0.16);
    if (!hsBuf) { hsBuf = C.createBuffer(1, (C.sampleRate * 0.08) | 0, C.sampleRate); const d = hsBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2); }
    const n = C.createBufferSource(), f = C.createBiquadFilter(), g2 = C.createGain(); n.buffer = hsBuf; f.type = 'bandpass'; f.frequency.value = pw > 1.2 ? 1700 : 2500; g2.gain.value = 0.22 * v; n.connect(f); f.connect(g2); g2.connect(C.destination); n.start(t);
  } catch (e) {}
}
function hfxStep(rdt, dt) {
  for (let i = HITQ.length - 1; i >= 0; i--) { const q = HITQ[i]; q.t -= dt; if (q.t <= 0) { HITQ.splice(i, 1); if (mode === 'field') q.fn(); } }
  for (let i = HFX.length - 1; i >= 0; i--) { const f = HFX[i], m = f.m; f.t += f.kind === 'deb' ? dt : rdt; const u = f.t / f.d;
    if (u >= 1 || mode !== 'field') { m.visible = false; HFX_POOL[f.kind === 'trail' ? 'glow' : f.kind].push(m); HFX.splice(i, 1); continue; }
    if (f.kind === 'glow') { m.scale.setScalar(f.s * (0.8 + 0.3 * u)); m.material.opacity = f.o * (1 - u); }
    else if (f.kind === 'ring') { m.scale.setScalar(f.s * (0.4 + u * 1.2)); m.material.opacity = 0.9 * (1 - u); }
    else if (f.kind === 'splat') { m.scale.set(f.s * Math.min(1, u * 6), 1, f.s * Math.min(1, u * 6) * 0.85); m.material.opacity = 0.7 * (1 - Math.max(0, u - 0.5) * 2); }
    else if (f.kind === 'trail') { m.scale.setScalar(0.32 * (1 - u)); m.material.opacity = 0.6 * (1 - u); }
    else if (f.kind === 'star') { const k = u < 0.3 ? 0.5 + u / 0.3 * 0.7 : 1.2 - (u - 0.3) * 0.5; m.scale.setScalar(f.s * k); m.material.opacity = u < 0.5 ? 1 : 1 - (u - 0.5) / 0.5; }
    else { f.v[1] -= 14 * dt; m.position.x += f.v[0] * dt; m.position.y = Math.max(0.04, m.position.y + f.v[1] * dt); m.position.z += f.v[2] * dt; m.rotation.set(f.r * u, f.r * u * 0.7, 0); m.scale.setScalar(1 - u * 0.6); } }
}
function squash(c) { // 맞은 몸: 납작하게 찌그러졌다가 통통 튀며 돌아와요(대장은 덜)
  if (!(c.hitT > 0)) return [1, 1]; const u = 1 - c.hitT / 0.24, p = Math.min(1.6, c.hitP || 1) * (c.K.boss ? 0.6 : 1);
  const e = u < 0.25 ? u / 0.25 : Math.cos((u - 0.25) / 0.75 * Math.PI * 2.5) * (1 - (u - 0.25) / 0.75); return [1 + 0.2 * p * e, 1 - 0.3 * p * e];
}
function flashMats(root, k, col) { // 한 마리짜리 모델은 몸 전체가 하얗게 번쩍(재질을 이 몬스터 것으로 떼어 내서 다른 몬스터는 그대로)
  root.traverse(o => { if (!o.isMesh) return; if (!o.userData.ownMat) { const cl = m => { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; if (m.customProgramCacheKey) c.customProgramCacheKey = m.customProgramCacheKey; return c; }; o.material = Array.isArray(o.material) ? o.material.map(cl) : cl(o.material); o.userData.ownMat = 1; }
    for (const m of [].concat(o.material)) if (m.emissive) { if (!m.userData.e0) m.userData.e0 = m.emissive.clone(); m.emissive.copy(m.userData.e0).lerp(col || WHITE, k); } });
}
const hitL = (c, mul, push, dir, t) => { const m2 = (mul || 1) * atkMul; later(t ?? 0.07, () => { if (!c.dead && c.hp > 0) hitC(c, m2, push, dir); }); return 1; }; // 휘두른 발이 닿는 때에 맞아요
function hitC(c, mul, push, dir, soft) { // 꽃게 때리기: 데미지(상성 2배) + 밀기. soft: 묶기 기술·독처럼 효과가 따로 있는 기술(멈춤 없이 가볍게)
  if (!hitC.noF) frzOn(c); const x2 = BEATS[curT()] === '단단', dmg = Math.max(1, Math.round((20 + (Math.random() * 5 | 0)) * (mul || 1))) * (x2 ? 2 : 1); c.hp -= dmg; c.flash = 0.25; c.shown = 4; if (soft && c.hp > 0) hitFx(c, 1, true); else hitFx(c, c.hp <= 0 ? 2.2 : (x2 ? 1.5 : 1) * ((mul || 1) < 0.6 ? 0.8 : 1)); popNum(c.x, c.K.boss ? 2.6 : c.K.fly ? 2.1 : 1.5, c.z, dmg, x2 ? 'big' : 'hit');
  if (push) { let [dx, dz] = dir || [c.x - me.x, c.z - me.z]; const L = Math.hypot(dx, dz) || 1, pk = push * (c.K.boss ? 0.35 : 1); c.kb = { x: dx / L * pk, z: dz / L * pk, t: 0.25 }; }
  if (c.hp <= 0) clawDown(c); else if (x2 && !hitC.told) { hitC.told = 1; setTimeout(() => { hitC.told = 0; }, 1500); toast('효과가 굉장했어요! ×2', 0.9); } return 1;
}
function cc(c, kind, t) { if ((kind === 'stun' || kind === 'sil' || kind === 'lure') && (c.imm > 0 || c[kind] > 0) && c !== me.rideC) return; if (kind !== 'slow' && kind !== 'poi') apCancel(c); // 묶기·침묵·유혹은 걸려 있는 동안 다시 늘지 않고, 풀린 뒤 1.5초는 안 걸려요(쿨타임 0.5초라 끝없이 묶이지 않게)
  if (kind === 'stun') c.stun = Math.max(c.stun || 0, t); else if (kind === 'sil') c.sil = Math.max(c.sil || 0, t); else if (kind === 'slow') c.slow = Math.max(c.slow || 0, t); else if (kind === 'poi') { c.poi = Math.max(c.poi || 0, t); } else if (kind === 'lure') c.lure = Math.max(c.lure || 0, t); c.shown = Math.max(c.shown || 0, t); }
function say(t) { popWord(me.x, myTop() - 0.25, me.z, t); }
function boulderPush() {
  const bo = world.boulder; if (S.boulder >= 3 || Math.hypot(bo.position.x - me.x, bo.position.z - me.z) >= 3.2) return false;
  const B = REG.block.n; if (BOSS && !S.qBoss) { if (!boulderPush.t || Date.now() - boulderPush.t > 4000) { boulderPush.t = Date.now(); toast('대장 ' + BOSS.n + '이(가) ' + B + '를 지키고 있어요. 먼저 혼내 줘요', 2); } return false; } // 공격은 그대로 나가요
  if (curT() !== '힘') { toast('이 ' + B + '는 힘 캐릭터만 밀 수 있어요(알파카·낙타·캥거루·토끼)', 2); return true; }
  S.boulder++; save(); toast(S.boulder < 3 ? '쿵! ' + B + '가 조금 밀렸어요 (' + S.boulder + '/3)' : B + '가 비켜나서 ' + REG.gateN + ' 입구가 열렸어요!', 1.8); questTick(); return true;
}
function skillA(pw) { // pw: 모아 치기 세기 0~1(없으면 보통 밀기 = 콤보)
  if (mode === 'cave' || paused) return; const k = curK(), K = SKL[k]; if (!K) return;
  if (K[2] === 'burrow' && me.under > 0) return emerge();
  if (me.aCd > 0 && pw == null && me.cb > 0 && me.cb < CMB.max && CMB_K.has(K[2])) { me.aBuf = 0.3; return; } // 콤보 중에 조금 일찍 눌러도 이어서 나가요
  if ((me.aCd > 0 && pw == null) || me.shell > 0 || me.under > 0) return; me.lunge = pw != null ? 0.3 : 0.2;
  const cb = CMB_K.has(K[2]); let cm = 1, pm = 1; // 01-02 jeong: 밀기는 3번까지 쿨타임 없이 이어 치기(콤보), 누르고 있으면 모아서 세게
  if (cb && pw == null) { me.cb = me.cbT > 0 && me.cb < CMB.max ? me.cb + 1 : 1; cm = CMB.mul[me.cb - 1]; pm = CMB.push[me.cb - 1]; }
  else if (cb) { me.cb = 0; cm = CHG.mul(pw); pm = CHG.push(pw); }
  if (boulderPush()) { me.aCd = 0.8; return; }
  atkMul = mpUse(MP.a) ? 1 : 0.5; if (atkMul < 1) mpTell('마나가 모자라 약하게 공격해요'); // 기술1은 마나 5, 모자라면 절반 힘
  const [fx, fz] = fwd(); let n = 0; me.aCd = !cb ? SK_T.kick : pw != null ? CHG.cd : me.cb >= CMB.max ? SK_T.kick : CMB.gap; me.cbT = cb && pw == null && me.cb < CMB.max ? CMB.win : 0; me.kickT = k === 'fox' ? 0.5 : k === 'squirrel' || k === 'kangaroo' ? 0.45 : 0.35; // 퀴즈 게임 기술 A 동작 길이
  const rg = pw != null ? 1 + 0.25 * pw : 1; if (!me.cb || me.cb < 2) say(K[0]); // 모아 치면 닿는 거리도 조금 늘어요
  if (K[2] === 'back') { for (const c of liveC()) if (inDir(c, -fx, -fz, 2.6 * rg, 0.9)) n += hitL(c, cm, 3.4 * pm, [-fx, -fz]); me.lunge = 0; }
  else if (K[2] === 'front' || K[2] === 'front2') { for (const c of liveC()) if (inDir(c, fx, fz, 2.3 * rg, 0.8)) n += hitL(c, cm, (K[2] === 'front2' ? 3.4 : 2.2) * pm, [fx, fz]); }
  else if (K[2] === 'wings') { for (const [sx, sz] of [[fz, -fx], [-fz, fx]]) for (const c of liveC()) if (inDir(c, sx, sz, 2.3 * rg, 0.8)) n += hitL(c, cm, 2.2 * pm, [sx, sz]); }
  else if (K[2] === 'hop') { jump(true); for (const c of liveC()) if (inDir(c, fx, fz, 2.4 * rg, 0.8)) { n += hitL(c, cm, 2.2 * pm, [fx, fz], 0.12); cc(c, 'sil', SK_T.ban); } }
  else if (K[2] === 'pee') { const x = me.x - fx * 1.2, z = me.z - fz * 1.2; addPuddle(x, z); n = 1; }
  else if (K[2] === 'ride') { const c = liveC().filter(c => inDir(c, fx, fz, 2.8, 0.9)).sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z))[0];
    if (c) { me.rideC = c; me.rideT = SK_T.ride; cc(c, 'stun', SK_T.ride); hitC(c, 1, 0); me.aCd = SK_T.ride + SK_T.rideCd; n = 1; } else { me.aCd = 0.5; toast('앞에 올라탈 몬스터가 없어요', 1); } }
  else if (K[2] === 'burrow') { me.under = SK_T.under; n = 1; for (const c of liveC()) if (Math.hypot(c.x - me.x, c.z - me.z) < 1.7) hitL(c, DMG_B.burrow, 1.2, null, 0.1); } // 파고드는 흙에 둘레 몬스터가 맞아요
  else if (K[2] === 'paw') { for (const c of liveC()) if (inDir(c, fx, fz, 2.0 * rg, 0.7)) n += hitL(c, cm, 1.2 * pm, [fx, fz], 0.1); } // 스핑크스 고양이: 앞발 내려치기, 앞 1칸 밀기(3초마다)
  atkMul = 1; if (!n) beep(); else if (cb) cmbShow(pw ?? null, me.cb);
  if (cb && me.cb >= CMB.max) me.cb = 0;
}
function emerge() { me.under = 0; me.aCd = SK_T.kick; me.spitT = me.spitD = 0.4; say('뿅!'); for (const c of liveC()) if (Math.hypot(c.x - me.x, c.z - me.z) < 1.8) { hitC(c, 1, 3.4); cc(c, 'stun', 1); } }
function skillB() {
  if (mode === 'cave' || paused) return; const k = curK(), K = SKL[k]; if (!K) return;
  if (K[3] === 'emerge') { if (me.under > 0) emerge(); return; }
  if (me.bCd > 0 || me.shell > 0 || me.under > 0) return; if (!mpUse(MP.b)) { mpTell('💙 마나가 모자라요 (기술2는 마나 ' + MP.b + ')'); beep(); return; } const [fx, fz] = fwd(); let n = 0; me.bCd = SK_T.cc; say(K[1]);
  const front = (r, a) => liveC().filter(c => inDir(c, fx, fz, r, a)), ring = r => liveC().filter(c => Math.hypot(c.x - me.x, c.z - me.z) < r);
  skillFxB(k, front(K[3] === 'lick' ? 2.2 : 3.4, 0.6).sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z))[0]); // 퀴즈 게임과 같은 몸 동작·효과
  const dd = c => Math.hypot(c.x - me.x, c.z - me.z), tap = (c, t, f) => later(t, () => { if (c.dead) return; f(c); if (FXK[K[3]]) { hitFx(c, 1.2, false, K[3]); const L = Math.hypot(c.x - me.x, c.z - me.z) || 1, pk = c.K.boss ? 0.3 : 0.9; c.kb = { x: (c.x - me.x) / L * pk, z: (c.z - me.z) / L * pk, t: 0.2 }; } else hitFx(c, 1, true); }); // 날아가는 침·음파·파동·혀가 실제로 닿을 때 맞아요
  if (K[3] === 'spit') for (const c of front(3.4, 0.35)) { tap(c, 0.4 + dd(c) * 0.04, c => { cc(c, 'sil', SK_T.ban); hitC(c, DMG_B.spit, 0, null, true); }); n++; }
  else if (K[3] === 'hiss') for (const c of ring(2.4)) { tap(c, 0.15 + Math.max(0, Math.min(1, (dd(c) / 2.2 - 0.5) / 1.1)) * 0.45, c => { cc(c, 'sil', SK_T.ban); hitC(c, DMG_B.hiss, 0, null, true); }); n++; }
  else if (K[3] === 'bark') for (const c of front(3.6, 0.7)) { tap(c, 0.08 + Math.max(0, Math.min(1, (dd(c) - 0.45) / 3.6)) * 0.42, c => { cc(c, 'sil', SK_T.ban); hitC(c, DMG_B.bark, 0, null, true); }); n++; }
  else if (K[3] === 'peck') for (const c of front(1.9, 0.7)) { hitL(c, 0.4, 0, null, 0.1); hitL(c, 0.4, 0, null, 0.3); cc(c, 'sil', SK_T.ban); n++; }
  else if (K[3] === 'lick') for (const c of front(2.2, 0.6)) { tap(c, 0.2, c => { cc(c, 'sil', SK_T.ban); cc(c, 'slow', SK_T.ban); hitC(c, DMG_B.lick, 0, null, true); }); n++; }
  else if (K[3] === 'bonk') for (const c of front(1.9, 0.7)) { tap(c, 0.12, c => { cc(c, 'sil', SK_T.ban); hitC(c, DMG_B.bonk, 0, null, true); }); n++; }
  else if (K[3] === 'fear') for (const c of front(3.6, 0.7)) { cc(c, 'stun', SK_T.ban); c.fear = SK_T.ban; hitC(c, DMG_B.fear, 0, null, true); n++; }
  else if (K[3] === 'punch') for (const c of front(1.9, 0.7)) { hitL(c, 0.5, 0.6, [fx, fz], 0.1); hitL(c, 0.5, 0.9, [fx, fz], 0.3); cc(c, 'stun', SK_T.ban); n++; }
  else if (K[3] === 'poison') for (const c of front(1.9, 0.7)) { tap(c, 0.15, c => { cc(c, 'poi', SK_T.poison); c.poiT = 0; hitC(c, DMG_B.poison, 0, null, true); }); n++; }
  else if (K[3] === 'dance') for (const c of ring(2.4)) { cc(c, 'stun', SK_T.ban); cc(c, 'sil', SK_T.ban); hitC(c, DMG_B.dance, 0, null, true); n++; }
  else if (K[3] === 'lure') { const c = front(3, 0.5)[0]; if (c) { cc(c, 'lure', SK_T.ban); cc(c, 'sil', SK_T.ban); hitC(c, DMG_B.lure, 0, null, true); n = 1; } }
  else if (K[3] === 'snowman') { addSnowman(me.x + fx * 1.6, me.z + fz * 1.6); n = 1; }
  else if (K[3] === 'riddle') for (const c of front(3.2, 0.6)) { cc(c, 'stun', SK_T.ban); cc(c, 'sil', SK_T.ban); hitC(c, DMG_B.riddle, 0, null, true); n++; } // 스핑크스 고양이: 수수께끼, 앞 3칸 2초 묶기(3초마다, 재주 1.5배보다 2초가 먼저)
  else if (K[3] === 'shell') { me.shell = SK_T.shell; me.bCd = SK_T.shell + SK_T.shellCd; n = 1; for (const c of ring(1.9)) hitL(c, DMG_B.shell, 1.8, null, 0.1); } // 등껍질에 숨는 순간 둘레 몬스터를 튕겨 내요
  if (!n) beep();
}
function jump(free) {
  if (mode === 'cave' || paused || me.under > 0 || me.shell > 0) return;
  if (me.jump) { if (curK() === 'bird' && !me.jump.two && !free) { me.jump.two = 1; me.jump.t = 0; me.jump.y0 = me.jump.y || 0; say('파닥!'); } return; } // 뱁새는 2단 점프
  if (!free && me.jCd > 0) return; if (me.rideT > 0) { me.rideT = 0; me.rideC = null; }
  me.jump = { t: 0, d: 0.45, h: 0.9, y: 0, y0: 0 }; if (!free) me.jCd = SK_T.jump;
}
function addPuddle(x, z) { const m = new W3.Mesh(new W3.CircleGeometry(0.75, 18), new W3.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.75 })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.03, z); world.group.add(m); world.pee.push({ x, z, t: SK_T.pee, m }); if (world.pee.length > 3) { const o = world.pee.shift(); world.group.remove(o.m); } }
// 펭귄 눈사람(12-28 jeong): 3초 뒤 폭발, 둘레 한 칸(반지름 2.4)의 몬스터가 데미지를 받고 눈사람 반대쪽으로 한 칸 밀려요. 나는 안 다치고 안 밀려요
// 데미지는 기술1의 1.5배(30~36, 상성 2배). 터지기 전 3초 동안 점점 부풀고, 마지막 1초는 빨갛게 깜박여요
const SNOW_FUSE = 3, SNOW_R = 2.4;
function snowBoom(sn) {
  if (!scene) return; popWord(sn.x, 2.0, sn.z, '펑!'); hitSnd(1.8); shakeT = 0.2; shakeA = Math.max(shakeA, 0.08); hitStop = Math.max(hitStop, 0.06);
  const g = hfxGet('glow'); g.position.set(sn.x, 0.9, sn.z); HFX.push({ m: g, kind: 'glow', t: 0, d: 0.22, s: 4.2, o: 0.9 });
  const rg = hfxGet('ring'); rg.material.color.setHex(0xe7f5ff); rg.position.set(sn.x, 0.15, sn.z); rg.rotation.set(-Math.PI / 2, 0, 0); HFX.push({ m: rg, kind: 'ring', t: 0, d: 0.35, s: SNOW_R * 1.7 });
  for (let i = 0; i < 16; i++) { const d = hfxGet('deb', 0), a = Math.random() * Math.PI * 2, sp = 3 + Math.random() * 3; d.position.set(sn.x, 0.8, sn.z); d.scale.setScalar(1.6); HFX.push({ m: d, kind: 'deb', t: 0, d: 0.55, v: [Math.sin(a) * sp, 3 + Math.random() * 3, Math.cos(a) * sp], r: Math.random() * 10 }); }
  for (const c of liveC()) { const dx = c.x - sn.x, dz = c.z - sn.z, d = Math.hypot(dx, dz); if (d > SNOW_R + (c.K.boss ? 1.2 : 0)) continue; hitC(c, 1.5, 1.6, d > 0.01 ? [dx, dz] : [0, 1]); }
}
function addSnowman(x, z) {
  const g = new W3.Group(), wm = new W3.MeshLambertMaterial({ color: 0xffffff }), b1 = new W3.Mesh(new W3.SphereGeometry(0.55, 14, 10), wm), b2 = new W3.Mesh(new W3.SphereGeometry(0.38, 14, 10), wm);
  b1.position.y = 0.5; b2.position.y = 1.15; g.add(b1, b2); const ey = new W3.MeshBasicMaterial({ color: 0x222222 }); for (const sx of [-0.12, 0.12]) { const e = new W3.Mesh(new W3.SphereGeometry(0.05, 8, 6), ey); e.position.set(sx, 1.22, 0.34); g.add(e); }
  const nose = new W3.Mesh(new W3.ConeGeometry(0.06, 0.3, 8), new W3.MeshLambertMaterial({ color: 0xff922b })); nose.rotation.x = Math.PI / 2; nose.position.set(0, 1.14, 0.45); g.add(nose);
  g.position.set(x, 0, z); g.rotation.y = me.ry; world.group.add(g); world.snow.push({ x, z, t: SNOW_FUSE, fuse: 1, m: g, wm }); if (world.snow.length > 2) { const o = world.snow.shift(); snowBoom(o); world.group.remove(o.m); } // 한 번에 2개까지: 세 번째를 만들면 가장 오래된 것이 바로 터져요
}

// ---------- 밀기 콤보·모아 치기(01-02 jeong) ----------
// 짧게 누르면 보통 밀기: 1초 안에 다시 누르면 쿨타임 없이 이어져 3번까지(2 COMBO, 3 COMBO). 3번째 뒤에는 0.5초 쉬고 처음부터.
// 누르고 있으면 0.18초부터 게이지가 차요(노랑 → 초록 → 빨강), 놓으면 찬 만큼 세게, 1.2초에 가득 차면 저절로 나가요.
const CMB = { max: 3, win: 1.0, gap: 0.12, mul: [1, 1.15, 1.4], push: [1, 1.1, 1.5] };
const CHG = { tap: 0.18, full: 1.2, cd: 0.35, mul: u => 1.4 + 2.1 * u, push: u => 1.3 + 1.2 * u }; // 가득 차면 데미지 3.5배, 밀기 2.5배
const CMB_K = new Set(['back', 'front', 'front2', 'wings', 'hop', 'paw']); // 밀기 기술(오줌·올라타기·땅파기는 그대로)
let chg = null;
function aDown() { const K = SKL[curK()]; if (chg) return; if (paused || mode !== 'field' || !K || !CMB_K.has(K[2]) || me.shell > 0 || me.under > 0) return act('A'); chg = { t: 0 }; }
function aUp() { if (!chg) return; const t = chg.t; chg = null; chgHud(-1); if (t < CHG.tap) act('A'); else act('A', Math.min(1, (t - CHG.tap) / (CHG.full - CHG.tap))); }
const SCRV = new W3.Vector3();
function scrAt(x, y, z) { if (!cam) return null; const v = SCRV.set(x, y, z).project(cam); return [(v.x * 0.5 + 0.5) * innerWidth, (-v.y * 0.5 + 0.5) * innerHeight]; }
function chgHud(u) {
  const E = $('chg'); if (!E) return; if (u < 0) { E.classList.add('hide'); return; }
  const p = scrAt(me.x, myTop() - 0.15, me.z); E.classList.remove('hide'); if (p) { E.style.left = p[0] + 'px'; E.style.top = p[1] + 'px'; }
  $('chgF').style.width = (u * 100).toFixed(1) + '%'; E.dataset.lv = u >= 1 ? 'max' : u >= 0.67 ? 'r' : u >= 0.34 ? 'g' : 'y';
}
function chargeStep(dt) {
  if (me.cbT > 0) { me.cbT -= dt; if (me.cbT <= 0) me.cb = 0; }
  if (me.aBuf > 0) { me.aBuf -= dt; if (me.aCd <= 0 && !paused && mode === 'field') { me.aBuf = 0; act('A'); } }
  if (!chg) return; if (paused || mode !== 'field') { chg = null; chgHud(-1); return; }
  chg.t += dt; if (chg.t < CHG.tap) return; const u = Math.min(1, (chg.t - CHG.tap) / (CHG.full - CHG.tap)); chgHud(u);
  if (u >= 1) { chg = null; chgHud(-1); act('A', 1); } // 가득 차면 저절로
}
function cmbShow(pw, n) { // pw: 모아 치기 세기(0~1, 없으면 null), n: 콤보 수
  const E = $('cmb'); if (!E) return; let t = '', cls = '';
  if (pw == null) { if (n < 2) return; t = n + ' COMBO!'; cls = n >= 3 ? 'c3' : 'c2'; if (n >= 3) { shakeT = 0.18; shakeA = Math.max(shakeA, 0.07); hitStop = Math.max(hitStop, 0.08); } }
  else { t = pw >= 1 ? '💥 MAX!' : pw >= 0.67 ? '강하게!' : pw >= 0.34 ? '세게!' : '모아 치기!'; cls = pw >= 1 ? 'cmax' : pw >= 0.67 ? 'cr' : pw >= 0.34 ? 'cg' : 'cy'; shakeT = 0.2 + 0.15 * pw; shakeA = Math.max(shakeA, 0.05 + 0.08 * pw); hitStop = Math.max(hitStop, 0.06 + 0.08 * pw); }
  E.style.left = '50%'; E.style.top = '24%'; // 01-02: 기술 이름·데미지 숫자와 겹치지 않게 화면 위쪽 가운데 한 자리에
  E.textContent = t; E.className = ''; void E.offsetWidth; E.className = 'on ' + cls;
}

// ---------- 얼음(01-02 jeong): 내 공격에 맞은 몬스터는 1초 동안 못 움직이고 못 때려요. 대장은 풀린 뒤 3초는 다시 안 얼어요 ----------
const FRZ = { t: 1, bossImm: 3 };
function frzOn(c) { if (c.dead || c.frzImm > 0) return; if (!(c.frz > 0)) apCancel(c); c.frz = Math.max(c.frz || 0, FRZ.t); c.shown = Math.max(c.shown || 0, FRZ.t); }
let ICE_G = null;
function frzMesh(c) {
  const on = c.frz > 0 && !c.dead; if (!on && !c.ice) return;
  if (!c.ice) { ICE_G = ICE_G || new W3.IcosahedronGeometry(1, 1); c.ice = new W3.Mesh(ICE_G, new W3.MeshLambertMaterial({ color: 0xa5d8ff, emissive: 0x1c7ed6, emissiveIntensity: 0.25, transparent: true, opacity: 0.42, depthWrite: false })); c.ice.renderOrder = 5; world.group.add(c.ice); }
  c.ice.visible = on; if (!on) return; const r = c.K.boss ? 2.1 : c.K.fly ? 1.0 : Math.max(0.75, c.rad * 1.05), u = Math.min(1, (FRZ.t - c.frz) / 0.08);
  c.ice.position.set(c.x, (c.K.fly ? 1.6 : r * 0.55), c.z); c.ice.scale.set(r * (0.6 + 0.4 * u), r * 0.85 * (0.6 + 0.4 * u), r * (0.6 + 0.4 * u)); c.ice.material.opacity = c.frz < 0.25 ? 0.42 * c.frz / 0.25 : 0.42;
}

// ---------- 몬스터 공격 5가지(01-02 jeong) ----------
// 노란 표시 = 점프로 피해요(물방울 쏘기·충격파·할퀴기), 빨간 표시 = 자리를 옮겨 피해요(돌진·내려찍기).
// 대장은 다섯 가지를 다 쓰고, 일반 몬스터는 스테이지가 올라갈수록 쓰는 가짓수가 늘어요. 뒤 스테이지일수록 세고, 예고가 짧고, 이어서 써요.
const ATK = {
  claw: { n: '할퀴기', m: 1.0, w: 0.45, jump: 1 }, // 바로 옆에서 몸을 부르르 떨다 할퀴어요: 뒤로 빠지거나 점프
  shot: { n: '물방울 쏘기', m: 0.8, w: 0.6, jump: 1 }, // 노란 줄을 따라 공이 굴러와요: 옆으로 비키거나 점프
  dash: { n: '돌진', m: 1.2, w: 1.0, jump: 0 }, // 빨간 길을 따라 달려들어요: 길 밖으로 비켜요(점프로는 못 피해요)
  wave: { n: '충격파', m: 0.9, w: 0.8, jump: 1 }, // 땅을 쳐서 노란 고리가 퍼져요: 고리가 올 때 점프
  slam: { n: '내려찍기', m: 1.3, w: 1.1, jump: 0 }, // 내 자리에 빨간 원이 차올라요: 원 밖으로 나가요(점프로는 못 피해요)
};
const ATK_ORD = ['claw', 'shot', 'dash', 'wave', 'slam'];
const STG = [ // dm: 데미지 배수, warn: 예고 시간 배수, np: 일반 몬스터가 쓰는 가짓수, chain: 대장이 이어서 쓰는 수(일반 몬스터는 5스테이지부터 2)
  { dm: 1.0, warn: 1.0, np: 2, chain: 1 }, // 해변
  { dm: 1.15, warn: 0.9, np: 2, chain: 1 }, // 사이버
  { dm: 1.3, warn: 0.82, np: 3, chain: 2 }, // 정글
  { dm: 1.45, warn: 0.74, np: 3, chain: 2 }, // 사막
  { dm: 1.6, warn: 0.66, np: 4, chain: 2 }, // 깊은 바다
  { dm: 1.65, warn: 0.62, np: 4, chain: 2 }, // 수정 동굴
  { dm: 1.75, warn: 0.58, np: 5, chain: 3 }, // 광화문
];
const stg = () => STG[Math.max(0, REG_ORDER.indexOf(S.reg))] || STG[0];
const APX = []; let AP_G = null;
function apGeo() { if (AP_G) return AP_G; const pl = new W3.PlaneGeometry(1, 1); pl.rotateX(-Math.PI / 2); pl.translate(0, 0, 0.5); const ring = new W3.RingGeometry(0.86, 1, 56); ring.rotateX(-Math.PI / 2); const disk = new W3.CircleGeometry(1, 48); disk.rotateX(-Math.PI / 2); const ball = new W3.SphereGeometry(1, 16, 12); return AP_G = { pl, ring, disk, ball }; }
function apMesh(geo, col, op, y) { const m = new W3.Mesh(apGeo()[geo], new W3.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false, side: W3.DoubleSide })); m.position.y = y ?? 0.06; m.renderOrder = 4; world.group.add(m); return m; }
function apDrop(m) { if (!m) return; if (m.parent) m.parent.remove(m); m.material.dispose(); }
function apCancel(c) { const a = c && c.atk; if (!a) return; for (const m of a.fx || []) apDrop(m); c.atk = null; c.dash = null; }
const YEL = 0xffd43b, REDC = 0xff4d4f;
function apTip() { try { const n = +(localStorage.getItem('rpgApTip') || 0); if (n >= 2) return; localStorage.setItem('rpgApTip', n + 1); } catch (e) {} toast('노란 표시는 점프로, 빨간 표시는 비켜서 피해요', 2.4); }
function apStart(c, d, force) { // force: 시험용으로 패턴을 정해서
  const G = stg(), boss = !!c.K.boss, okP = ATK_ORD.slice(0, boss ? 5 : G.np), melee = c.rad + (c.K.fly ? 0.85 : 0.25) + 0.1;
  const can = okP.filter(p => p === 'claw' ? d < melee : p === 'shot' ? d > 2.2 && d < 8.5 : p === 'dash' ? d > 2.2 && d < 7.5 : p === 'wave' ? d < (boss ? 5.5 : 4.5) : d < 8);
  if (force) can.splice(0, can.length, force); if (!can.length) return; let p;
  if (can.includes('claw') && Math.random() < (boss ? 0.3 : 0.55)) p = 'claw'; else { const o = can.filter(q => q !== 'claw' && q !== c.lastP); p = o.length ? o[Math.random() * o.length | 0] : can[0]; }
  if (force) p = force; if (!boss && p !== 'claw' && c.cd2 > 0 && !force) { if (can.includes('claw')) p = 'claw'; else return; } // 일반 몬스터의 먼 공격은 너무 자주 나오지 않게
  const dx = me.x - c.x, dz = me.z - c.z, L = Math.hypot(dx, dz) || 1, A = { p, t: 0, w: ATK[p].w * G.warn * (boss ? 1.1 : 1), dx: dx / L, dz: dz / L, tx: me.x, tz: me.z, fx: [] };
  c.atk = A; c.lastP = p; c.m.rotation.y = Math.atan2(dx, dz); faceArt(c.m, c.m.rotation.y); c.moving = false;
  if (p !== 'claw') apTip();
  if (p === 'claw') popWord(c.x, monMid(c) + (boss ? 2.2 : 1.2), c.z, '!');
  else if (p === 'shot') { const len = Math.min(9, L + 2); const m = apMesh('pl', YEL, 0.3); m.position.set(c.x, 0.06, c.z); m.rotation.y = Math.atan2(A.dx, A.dz); m.scale.set(0.7, 1, len); A.fx.push(m); A.len = len; }
  else if (p === 'dash') { const len = Math.min(9, L + 2.5), w = (boss ? 2.4 : c.rad * 2) + 0.5; const m = apMesh('pl', REDC, 0.28); m.position.set(c.x, 0.06, c.z); m.rotation.y = Math.atan2(A.dx, A.dz); m.scale.set(w, 1, len); A.fx.push(m); A.len = len; A.wd = w; }
  else if (p === 'wave') { A.R = boss ? 6 : 4.8; const m = apMesh('ring', YEL, 0.55); m.position.set(c.x, 0.07, c.z); m.scale.setScalar(A.R); const f = apMesh('disk', YEL, 0.12); f.position.set(c.x, 0.05, c.z); f.scale.setScalar(0.01); A.fx.push(m, f); popWord(c.x, monMid(c) + (boss ? 2.4 : 1.4), c.z, '점프!'); }
  else if (p === 'slam') { A.R = boss ? 2.6 : 1.9; const m = apMesh('ring', REDC, 0.7); m.position.set(A.tx, 0.07, A.tz); m.scale.setScalar(A.R); const f = apMesh('disk', REDC, 0.3); f.position.set(A.tx, 0.05, A.tz); f.scale.setScalar(0.01); A.fx.push(m, f); }
}
function apHit(c, p, jumpOk) {
  if (mode !== 'field' || me.hurt > 0) return false; if (jumpOk ? safe() : (me.under > 0 || me.shell > 0)) return false; if (Math.hypot(me.x - SAFE.x, me.z - SAFE.z) < SAFE.r) return false;
  hurt(Math.round(((c.K.dmg || 18) + (Math.random() * 5 | 0)) * ATK[p].m * stg().dm), c); if (me.hp.every(h => h <= 0)) allDown(); return true;
}
function apEnd(c) { const A = c.atk, G = stg(), boss = !!c.K.boss; for (const m of A.fx) apDrop(m); c.atk = null; c.dash = null; c.chain = (c.chain || 0) + 1;
  const ch = boss ? G.chain : G.chain >= 3 ? 2 : 1; if (c.chain < ch) c.cd = 0.3; else { c.chain = 0; c.cd = boss ? 1.8 : 1.5; } if (!boss && A.p !== 'claw') c.cd2 = 3.2 - G.warn; }
function apRun(c, dt) {
  if (c.sil > 0 || c.stun > 0) return apCancel(c); // 침묵·마비가 걸리면 준비하던 공격도 취소(01-02 jeong)
  const A = c.atk; A.t += dt; const u = Math.min(1, A.t / A.w), pulse = 0.75 + 0.25 * Math.sin(A.t * 18);
  if (c.dash) { const D = c.dash, st = Math.min(D.left, 15 * dt); c.x += A.dx * st; c.z += A.dz * st; D.left -= st; c.m.rotation.y = Math.atan2(A.dx, A.dz);
    if (!D.hit && Math.hypot(me.x - c.x, me.z - c.z) < c.rad + 0.45) D.hit = apHit(c, 'dash', false) || 1;
    if (D.left <= 0.01) apEnd(c); return; }
  if (A.p === 'shot' || A.p === 'dash') { A.fx[0].material.opacity = (A.p === 'dash' ? 0.32 : 0.34) * pulse; }
  else if (A.p === 'wave' || A.p === 'slam') { A.fx[1].scale.setScalar(Math.max(0.01, A.R * u)); A.fx[1].material.opacity = (A.p === 'slam' ? 0.35 : 0.16) * pulse; }
  if (A.t < A.w) return;
  if (A.p === 'claw') { if (Math.hypot(me.x - c.x, me.z - c.z) < c.rad + (c.K.fly ? 0.85 : 0.25) + 0.55) apHit(c, 'claw', true); apEnd(c); c.cd = Math.max(c.cd, c.K.boss ? 1.8 : 1.5); }
  else if (A.p === 'shot') { const b = apMesh('ball', YEL, 0.95, 0.38); b.scale.setScalar(c.K.boss ? 0.5 : 0.34); b.position.set(c.x + A.dx * c.rad, 0.38, c.z + A.dz * c.rad); APX.push({ k: 'shot', m: b, c, vx: A.dx * 8, vz: A.dz * 8, left: A.len }); apEnd(c); }
  else if (A.p === 'dash') { A.fx[0].material.opacity = 0.18; c.dash = { left: A.len - 0.5, hit: 0 }; }
  else if (A.p === 'wave') { const m = apMesh('ring', 0xfff3bf, 0.9, 0.12); m.position.set(c.x, 0.12, c.z); APX.push({ k: 'wave', m, c, x: c.x, z: c.z, r: 0.3, R: A.R, v: 6.5 }); shakeT = 0.12; shakeA = Math.max(shakeA, 0.04); apEnd(c); }
  else if (A.p === 'slam') { const hit = Math.hypot(me.x - A.tx, me.z - A.tz) < A.R; if (hit) apHit(c, 'slam', false); popWord(A.tx, 1.4, A.tz, '쾅!'); shakeT = 0.2; shakeA = Math.max(shakeA, 0.09); hitSnd(1.6);
    const rg = apMesh('ring', 0xffa8a8, 0.9, 0.1); rg.position.set(A.tx, 0.1, A.tz); APX.push({ k: 'boom', m: rg, r: A.R * 0.4, R: A.R * 1.3, v: 9 }); apEnd(c); }
}
function apStep(dt) { // 날아가는 공·퍼지는 고리
  for (let i = APX.length - 1; i >= 0; i--) { const f = APX[i]; let done = mode !== 'field' || !f.m.parent;
    if (!done && f.k === 'shot') { const st = 8 * dt; f.m.position.x += f.vx * dt; f.m.position.z += f.vz * dt; f.left -= st; f.m.rotation.x += dt * 10; if (!f.hit && Math.hypot(me.x - f.m.position.x, me.z - f.m.position.z) < 0.65 && (f.hit = apHit(f.c, 'shot', true))) done = true; if (f.left <= 0) done = true; }
    else if (!done && f.k === 'wave') { f.r += f.v * dt; f.m.scale.setScalar(f.r); f.m.material.opacity = 0.9 * (1 - Math.max(0, f.r - f.R * 0.7) / (f.R * 0.3)); const d = Math.hypot(me.x - f.x, me.z - f.z); if (!f.hit && Math.abs(d - f.r) < 0.5) f.hit = apHit(f.c, 'wave', true); if (f.r >= f.R) done = true; }
    else if (!done && f.k === 'boom') { f.r += f.v * dt; f.m.scale.setScalar(f.r); f.m.material.opacity = 0.9 * (1 - f.r / f.R); if (f.r >= f.R) done = true; }
    if (done) { apDrop(f.m); APX.splice(i, 1); } }
}

function clawDown(c) {
  apCancel(c); c.frz = 0; if (c.ice) c.ice.visible = false; c.dead = N.clawRespawn; c.m.visible = false;
  const K = c.K, got = 0; dropsFor(c); // 코인·물약은 바닥에 떨어져요(12-28)
  if (K.boss) { c.dead = 90; if (S.qi === 2 && !S.qBoss) { S.qBoss = 1; save(); } keyDropAt(c); }
  else { if (S.qi === 1 && S.qa) { S.qKill = Math.min(6, S.qKill + 1); save(); } if (S.bd.cur && S.bd.cur.k === 'kill') { S.bd.n++; save(); } }
  toast((K.boss ? '👑 대장 ' : '') + K.n + '을(를) 혼내 줬어요' + (got ? ' 🪙 +' + got : '') + (K.boss && world.key ? '<br>🗝️ 대장이 떨어뜨린 열쇠를 주워요' : K.boss && S.qi === 2 ? '<br>이제 ' + REG.block.n + '를 밀 수 있어요' : ''), K.boss ? 2.2 : 1); questHud();
}
let beepCtx = null;
function beep() { try { beepCtx = beepCtx || new (window.AudioContext || window.webkitAudioContext)(); const o = beepCtx.createOscillator(), gg = beepCtx.createGain(); o.frequency.value = 220; gg.gain.value = 0.04; o.connect(gg); gg.connect(beepCtx.destination); o.start(); o.stop(beepCtx.currentTime + 0.06); } catch (e) {} }

// ---------- 말걸기·퀘스트 ----------
function near(p, r) { return Math.hypot(p.x - me.x, p.z - me.z) < r; }
function talk() {
  if (mode === 'cave') return;
  if (near(CHIEF, 3.5)) { npcIn.chief = 1; return chiefTalk(); } // 직접 말 걸었으면 자동 말걸기가 또 뜨지 않게
  if (near(SHOP, 4)) { npcIn.shop = 1; return shopTalk(); }
  if (near(BOARD, 3.5)) { npcIn.board = 1; return boardTalk(); }
  if (near(GATE, 4.5)) { npcIn.gate = 1; return gateTry(); }
  toast('가까이에 말 걸 사람이 없어요', 1);
}
function modal(h, body, btns) {
  paused = true; $('tkH').textContent = h; $('tkB').innerHTML = body; const B = $('tkBtns'); B.innerHTML = '';
  for (const [t, f, cls] of btns) { const b = document.createElement('button'); b.className = cls || 'sub'; b.textContent = t; b.onclick = () => { closeModal(); f && f(); }; B.appendChild(b); }
  $('mTalk').classList.remove('hide');
}
function closeModal() { $('mTalk').classList.add('hide'); paused = false; }
function chiefTalk() {
  const q = QUESTS[S.qi], btns = [];
  let body = '';
  if (S.qi >= 3) { body = S.caveClear ? '<p>' + REG.gateN + '을(를) 깼군요! 다른 지역으로 떠날 수 있어요. 다시 도전하면 코인을 받아요.</p>' : '<p>고마워요! ' + REG.gateN + ' 안의 스핑크스가 문제 5개를 다 맞힌 손님에게 선물을 준대요.</p>';
    const nx = REG.next; if (S.caveClear && nx && REGIONS[nx]) body += '<p>🌀 동굴 앞 블랙홀에 들어가면 ' + REGIONS[nx].name + '(으)로 가요.</p>'; else if (S.caveClear && nx && REG_SOON[nx]) body += '<p>다음 지역 ' + REG_SOON[nx] + '은(는) 곧 열려요.</p>'; }
  else if (!S.qa) { body = `<p><b>${q.t}</b></p><p>${q.d}${S.qi === 2 ? ' 대장을 혼내면 떨어지는 🗝️ 열쇠도 꼭 주워요. ' + REG.gateN + ' 문을 여는 열쇠예요.' : ''}</p><p>보상: 🪙 ${N.qReward[S.qi]}</p>`; btns.push(['퀘스트 받기', () => { S.qa = 1; if (S.qi === 0) S.qShell = 0; if (S.qi === 1) S.qKill = 0; save(); questHud(); toast('퀘스트: ' + q.t, 1.6); }, 'main']); }
  else { const done = qDone(); body = `<p><b>${q.t}</b> ${qProg()}</p><p>${done ? '다 했네요! 보상을 받아요.' : q.d + (S.qi === 2 ? ' 🗝️ 열쇠도 꼭 주워요.' : '')}</p>`; if (done) btns.push(['보상 받기', () => qClaim(), 'main']); }
  if (S.unlock.length > 1) btns.push(['🗺️ 지도 보기(다른 지역·다시 도전)', mapOpen]);
  if (S.gift && !S.party.includes('sphinx')) btns.push(['🦁 스핑크스 고양이 데려가기', () => giftSwap(), 'go']);
  if (S.giftPen && !S.party.includes('penguin')) btns.push(['🐧 펭귄 데려가기', () => charSwap('penguin'), 'go']);
  if (me.hp.some(h => h < HPM)) btns.push(['쉬어 가기(체력 회복)', () => { heal(); hud(); party(); toast('모두 기운을 차렸어요', 1.2); }]);
  btns.push(['닫기', null]);
  modal(REG.chief.i + ' ' + REG.chief.n, body, btns);
}
function keepFan() { return S.qi === 0 && S.qa ? Math.min(5, S.bag[PK]) : 0; }
function shopTalk() {
  const ks = Object.keys(PALL).filter(k => PICK[k] || S.bag[k] > 0), rows = ks.map(k => { const n = S.bag[k] - (k === PK ? keepFan() : 0); return `<p>${pkI(k)} ${PALL[k][0]} ${n}개 × 🪙 ${PALL[k][2]}</p>`; }).join('');
  let tot = 0; for (const k of ks) tot += (S.bag[k] - (k === PK ? keepFan() : 0)) * PALL[k][2];
  const left = S.day === today() ? Math.max(0, N.dayCap - S.dayCoins) : N.dayCap;
  modal('🏪 ' + REG.shopN + ' · ' + REG.keeper.n, `<p>🪙 ${S.coins.toLocaleString()} · ${POT.hp.ic} ${S.pots.hp || 0}개 · ${POT.mp.ic} ${S.pots.mp || 0}개</p><p style="font-size:12px;color:#888">${POT.hp.n}은 체력 +${POT.hp.add}, ${POT.mp.n}은 마나 +${POT.mp.add}</p>` + rows + (keepFan() ? '<p style="font-size:12px;color:#888">퀘스트에 쓸 ' + PICK[PK][0] + '은(는) 남겨 둬요</p>' : '') + `<p style="font-size:12px;color:#888">오늘 더 벌 수 있는 노가다 코인 ${left}</p>`, [[POT.hp.ic + ' ' + POT.hp.n + ' 사기 🪙 ' + POT.hp.price, () => buyPot('hp'), 'go'], [POT.mp.ic + ' ' + POT.mp.n + ' 사기 🪙 ' + POT.mp.price, () => buyPot('mp'), 'go'], [tot ? `모두 팔기 (🪙 ${tot})` : '팔 물건이 없어요', tot ? sellAll : null, tot ? 'main' : 'sub'], ['닫기', null]]);
}
function sellAll() {
  let got = 0;
  for (const k of Object.keys(PALL).sort((a, b) => PALL[b][2] - PALL[a][2])) { let n = S.bag[k] - (k === PK ? keepFan() : 0); while (n > 0) { const g = addCoinQuiet(PALL[k][2]); if (!g) break; S.bag[k]--; n--; got += g; } }
  if (got && ON.on) srvEarn({ k: 'grind', n: got }); save(); hud(); toast(got ? '팔았어요 🪙 +' + got : '오늘 노가다 코인을 다 모았어요', 1.4);
}
function addCoinQuiet(n) { if (S.day !== today()) { S.day = today(); S.dayCoins = 0; } if (S.dayCoins + n > N.dayCap) return 0; S.dayCoins += n; S.coins += n; return n; }
const BD_KINDS = [{ k: 'kill', t: MON[0].n + '·' + MON[1].n + ' 5마리 혼내 주기', need: 5 }, { k: 'pick', t: '물건 6개 줍기', need: 6 }];
function boardTalk() {
  if (S.bd.day !== today()) { S.bd = { day: today(), done: 0, cur: null, n: 0 }; save(); }
  const c = S.bd.cur;
  if (c && S.bd.n >= c.need) { S.bd.done++; S.bd.cur = null; S.bd.n = 0; addCoin(N.boardReward, false, { k: 'board', n: S.bd.done }); save(); questHud(); modal('📋 의뢰판', `<p>의뢰 완료! 🪙 +${N.boardReward}</p><p>오늘 ${S.bd.done}/${N.boardMax}개 했어요.</p>`, [['좋아요', null, 'main']]); return; }
  if (c) { modal('📋 의뢰판', `<p><b>${c.t}</b> (${S.bd.n}/${c.need})</p>`, [['닫기', null]]); return; }
  if (S.bd.done >= N.boardMax) { modal('📋 의뢰판', '<p>오늘 의뢰는 다 했어요. 내일 오전 9시에 새 의뢰가 붙어요.</p>', [['닫기', null]]); return; }
  const nx = BD_KINDS[(S.bd.done + new Date().getDate()) % BD_KINDS.length];
  modal('📋 의뢰판', `<p><b>${nx.t}</b></p><p>보상 🪙 ${N.boardReward} · 오늘 ${S.bd.done}/${N.boardMax}</p>`, [['의뢰 받기', () => { S.bd.cur = Object.assign({}, nx); S.bd.n = 0; save(); questHud(); toast('의뢰: ' + nx.t, 1.4); }, 'main'], ['닫기', null]]);
}
function qProg() { if (S.qi === 0) return `(${Math.min(5, S.bag[PK])}/5)`; if (S.qi === 1) return `(${S.qKill}/6)`; if (S.qi === 2) return BOSS && !S.qBoss ? `(대장 0/1)` : keyNeed() ? `(열쇠 0/1)` : `(${Math.min(3, S.boulder)}/3)`; return ''; }
function qDone() { return S.qi === 0 ? S.bag[PK] >= 5 : S.qi === 1 ? S.qKill >= 6 : S.qi === 2 ? S.boulder >= 3 && !keyNeed() : false; }
function qClaim() {
  if (S.qi === 0) S.bag[PK] -= 5;
  const r = N.qReward[S.qi]; S.qi++; S.qa = 0; addCoin(r, false, { k: 'quest', reg: S.reg, i: S.qi - 1 }); save();
  toast('퀘스트 완료! 🪙 +' + r + (S.qi >= 3 ? '<br>' + REG.gateN + '이 열렸어요. 북쪽으로 가요!' : ''), 2.2); questHud();
}
function questTick() { questHud(); }
// ---------- 블랙홀과 모험 지도(12-28 jeong: 지역을 깨면 다음 지역으로 가는 블랙홀, 지도에 남은 스테이지는 물음표로 잠금·스테이지마다 보상·클리어 표시와 다시 도전) ----------
const HOLE = { x: GATE.x - 10, z: GATE.z + 14 };
const holeOpen = () => !!(S.caveClear && REG.next && REGIONS[REG.next]);
let holeIn = 0;
function holeTex(kind) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c = cv.getContext('2d');
  try {
    if (kind === 'swirl') { c.translate(128, 128); for (let arm = 0; arm < 4; arm++) { for (let i = 0; i < 70; i++) { const u = i / 70, a = arm * Math.PI / 2 + u * Math.PI * 2.6, r = 30 + u * 92; c.fillStyle = ['rgba(132,94,247,', 'rgba(240,101,149,', 'rgba(51,154,240,', 'rgba(190,75,219,'][arm] + (0.85 * (1 - u)).toFixed(2) + ')'; c.beginPath(); c.arc(Math.cos(a) * r, Math.sin(a) * r, 14 * (1 - u * 0.7), 0, Math.PI * 2); c.fill(); } } }
    else { const g = c.createRadialGradient(128, 128, 10, 128, 128, 126); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.42, 'rgba(10,0,25,1)'); g.addColorStop(0.55, 'rgba(120,60,200,0.9)'); g.addColorStop(0.7, 'rgba(255,170,230,0.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, 256, 256); }
  } catch (e) {}
  return new W3.CanvasTexture(cv);
}
function holeBuild() {
  const g = new W3.Group(), face = new W3.Group(); g.position.set(HOLE.x, 0, HOLE.z); g.add(face);
  const pm = (t, add) => new W3.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: W3.DoubleSide, blending: add ? W3.AdditiveBlending : W3.NormalBlending });
  const core = new W3.Mesh(new W3.PlaneGeometry(2.6, 2.6), pm(holeTex('core'))); core.position.set(0, 1.7, 0.06); core.renderOrder = 2; face.add(core);
  const sw = holeTex('swirl'), s1 = new W3.Mesh(new W3.PlaneGeometry(3.6, 3.6), pm(sw)), s2 = new W3.Mesh(new W3.PlaneGeometry(2.6, 2.6), pm(sw)); s2.material.opacity = 0.7; s1.position.set(0, 1.7, 0.02); s2.position.set(0, 1.7, 0.04); face.add(s1, s2);
  const ring = new W3.Mesh(new W3.RingGeometry(1.1, 1.7, 48).rotateX(-Math.PI / 2), new W3.MeshBasicMaterial({ color: 0x9775fa, transparent: true, opacity: 0.45, depthWrite: false })); ring.position.y = 0.04; g.add(ring);
  const N0 = 40, pos = new Float32Array(N0 * 3), seed = []; for (let i = 0; i < N0; i++) seed.push([Math.random() * Math.PI * 2, Math.random()]);
  const pg = new W3.BufferGeometry(); pg.setAttribute('position', new W3.BufferAttribute(pos, 3)); const pts = new W3.Points(pg, new W3.PointsMaterial({ color: 0xe5dbff, size: 0.14, transparent: true, depthWrite: false })); face.add(pts);
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 96; const c = cv.getContext('2d');
  try { c.font = '900 40px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 9; c.strokeStyle = '#2b2045'; const t = '🌀 ' + REGIONS[REG.next].name + '(으)로'; c.strokeText(t, 256, 48); c.fillStyle = '#ffffff'; c.fillText(t, 256, 48); } catch (e) {}
  const tag = new W3.Sprite(new W3.SpriteMaterial({ map: new W3.CanvasTexture(cv), transparent: true, depthWrite: false })); tag.scale.set(3.6, 0.68, 1); tag.position.y = 3.65; g.add(tag);
  world.group.add(g); world.hole = { g, face, s1, s2, core, ring, pts, pos, seed, N0 };
  toast('🌀 ' + REGIONS[REG.next].name + '(으)로 가는 블랙홀이 열렸어요', 2.2);
}
function holeStep(dt) {
  if (!world.group || mode !== 'field') return; if (!holeOpen()) { if (world.hole) world.hole.g.visible = false; return; }
  if (!world.hole) holeBuild(); const H = world.hole, T = clock ? clock.elapsedTime : 0; H.g.visible = true;
  if (cam) H.face.rotation.y = Math.atan2(cam.position.x - HOLE.x, cam.position.z - HOLE.z);
  H.s1.rotation.z -= dt * 1.6; H.s2.rotation.z += dt * 2.4; H.core.scale.setScalar(1 + Math.sin(T * 3) * 0.05); H.ring.scale.setScalar(1 + Math.sin(T * 2.4) * 0.08);
  for (let i = 0; i < H.N0; i++) { const s = H.seed[i], u = 1 - ((T * 0.45 + s[1]) % 1), a = s[0] + (1 - u) * 6, r = 0.25 + u * 1.7; H.pos[i * 3] = Math.cos(a) * r; H.pos[i * 3 + 1] = 1.7 + Math.sin(a) * r; H.pos[i * 3 + 2] = 0.06; } H.pts.geometry.attributes.position.needsUpdate = true;
  const d = Math.hypot(me.x - HOLE.x, me.z - HOLE.z); if (d < 1.5 && !holeIn && !paused) { holeIn = 1; holeAsk(); } if (d > 3) holeIn = 0;
}
function holeAsk() { const nx = REG.next; modal('🌀 블랙홀', `<p>블랙홀에 들어가면 다음 지역 <b>${esc(REGIONS[nx].name)}</b>(으)로 가요.</p><p>깬 지역은 🗺️ 지도에서 언제든 다시 도전할 수 있어요.</p>`, [['들어가기', holeEnter, 'go'], ['나중에', null]]); }
function holeEnter() { // 빨려 들어가는 장면 뒤에 다음 지역으로
  if (!holeOpen()) return; const nx = REG.next, g = me.grp, t0 = performance.now(), s0 = g ? g.scale.x : 1; paused = true;
  const raf = f => setTimeout(f, 16);
  const tick = () => { const u = Math.min(1, (performance.now() - t0) / 900); if (g) { g.scale.setScalar(s0 * (1 - u * 0.95)); g.rotation.y += 0.35; g.position.x += (HOLE.x - g.position.x) * 0.15; g.position.z += (HOLE.z - g.position.z) * 0.15; g.position.y = u * 1.5; } if (u < 1) raf(tick); else travel(nx); };
  tick();
}
const regDone = r => r === S.reg ? !!S.caveClear : !!((S.rs[r] || {}).caveClear);
// 지도 그림 7장(12-28 jeong): d = 앞 장과 길이 이어지게 옮긴 높이(그림 높이 비율), cx·cy = 가운데 둥근 돌 공터 자리
const MAPBG = { beach: { d: 0.078, cx: 0.47, cy: 0.53 }, cyber: { d: 0.041, cx: 0.5, cy: 0.56 }, jungle: { d: 0.041, cx: 0.5, cy: 0.53 }, desert: { d: 0.041, cx: 0.5, cy: 0.5 }, sea: { d: 0.031, cx: 0.49, cy: 0.5 }, cave: { d: 0.014, cx: 0.5, cy: 0.55 }, gate: { d: -0.078, cx: 0.42, cy: 0.57 } };
function mapOpen() {
  if (mode !== 'field' || paused) return; paused = true;
  $('mapL').innerHTML = REG_ORDER.map((r, i) => { const G = REGIONS[r], open = S.unlock.includes(r), done = regDone(r), here = r === S.reg, M = MAPBG[r];
    const fi = firstOf(r), got = hasFirst(r), its = fi ? `<span class="mbig${got ? ' got' : ''}">${itemIc(fi)}</span><span class="mbn"><b>${esc(fi[1])}</b>${got ? '<br><small>✓ 받았어요</small>' : ''}<span class="mvR">${done ? `다시 깨면 🪙 ${N.caveAgain}` : `처음 깨면 이 선물 + 🪙 ${N.caveFirst}`}</span></span>` : '';
    const st = done ? '<span class="mvC">✅ 클리어</span>' : here ? '<span class="mvN">📍 지금 여기</span>' : open ? '<span class="mvN">열림</span>' : '<span class="mvL">🔒 잠김</span>';
    const btn = done ? `<button class="mvB" data-r="${r}" data-a="retry">${here ? '🔁 다시 도전' : '🔁 다시 도전'}</button>` : open && !here ? `<button class="mvB go" data-r="${r}" data-a="go">가기</button>` : '';
    const y0 = -0.125 + M.d * 1.25; // 지도 그림 자리(지역마다 길 높이를 맞춘 값)
    return `<div class="mvS${open ? '' : ' lock'}${done ? ' done' : ''}${here ? ' here' : ''}" style="background-image:url(art/map/${r}.webp);background-position:0 calc(var(--mh) * ${y0.toFixed(4)})">${open ? '' : '<i class="mvCl"></i>'}<div class="mvPin" style="left:${(M.cx * 100).toFixed(1)}%;top:${((y0 + M.cy * 1.25) * 100).toFixed(1)}%"><b class="mvNo">${i + 1}</b><span class="mvNm">${open ? esc(G.name) : '❓ ❓ ❓'}</span>${st}</div><div class="mvCard">${its}${btn}</div></div>`; }).join('');
  $('mapV').classList.remove('hide');
  { const L = $('mapL'), h = L.querySelector('.mvS.here') || L.querySelector('.mvS'); if (h) L.scrollLeft = Math.max(0, h.offsetLeft - (L.clientWidth - h.offsetWidth) / 2); }
}
function mapDrag() { // 지도는 왼쪽(1번)에서 오른쪽(7번)으로: 폰은 손가락으로 밀고, PC는 끌거나 휠로 옆으로
  const L = $('mapL'); let d = null;
  L.addEventListener('mousedown', e => { if (e.target.closest && e.target.closest('button')) return; d = { x: e.clientX, s: L.scrollLeft, m: 0 }; L.classList.add('drag'); });
  addEventListener('mousemove', e => { if (!d) return; const dx = e.clientX - d.x; if (Math.abs(dx) > 3) d.m = 1; L.scrollLeft = d.s - dx; });
  addEventListener('mouseup', () => { if (d) { d = null; L.classList.remove('drag'); } });
  L.addEventListener('wheel', e => { e.stopPropagation(); if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && L.scrollWidth > L.clientWidth) { L.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
}
function mapClose() { $('mapV').classList.add('hide'); paused = false; }
function mapPick(r, a) {
  mapClose(); if (!REGIONS[r]) return;
  if (a === 'go') { if (r !== S.reg) travel(r); return; }
  if (r === S.reg) { gateTry(); return; }
  S.retryAsk = 1; save(); travel(r);
}
// ---------- 마나·물약·떨어지는 보상(12-28 jeong: 모든 공격 0.5초, 마나는 체력 밑 파랑, 스킬은 마나 소모, 몬스터를 잡으면 코인이나 물약이 확률로, 상점에서 물약) ----------
// 정한 숫자: 마나 100, 초당 6 회복, 기술1 마나 5(모자라면 절반 힘으로 그래도 나가요), 기술2 마나 25(모자라면 못 써요)
// 물약: 체력 +50, 마나 +60, 상점 30코인. 떨어지는 것: 보통 코인 70%·체력 물약 18%·마나 물약 12%, 대장은 코인과 두 물약 모두
const MPM = 100, MP = { regen: 6, a: 5, b: 25 }, POT = { hp: { n: '체력 물약', ic: '❤️', add: 50, price: 30, hue: 28 }, mp: { n: '마나 물약', ic: '💙', add: 60, price: 30, hue: -118 } }, DROP = { coin: 0.7, hp: 0.18, mp: 0.12, life: 40 };
let atkMul = 1, potCd = 0, mpTold = 0;
const curMp = () => (me.mp && me.mp[me.act]) || 0;
function mpUse(n) { if (!me.mp) return false; if (me.mp[me.act] < n) return false; me.mp[me.act] -= n; return true; }
function mpTell(t) { const now = performance.now(); if (now - mpTold < 1500) return; mpTold = now; toast(t, 1.1); }
const potImg = {};
function potTint(k) { // 리셋물약 그림을 색만 바꿔서(체력 = 빨강, 마나 = 파랑)
  if (potImg[k] !== undefined) return potImg[k]; potImg[k] = null; const im = new Image();
  im.onload = () => { try { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d'); c.drawImage(im, 0, 0, 128, 128); const D = c.getImageData(0, 0, 128, 128), d = D.data, h0 = POT[k].hue / 360;
      for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; let r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; if (mx - mn < 0.08) continue; const s = l > 0.5 ? (mx - mn) / (2 - mx - mn) : (mx - mn) / (mx + mn);
        let h = mx === r ? (g - b) / (mx - mn) + (g < b ? 6 : 0) : mx === g ? (b - r) / (mx - mn) + 2 : (r - g) / (mx - mn) + 4; h /= 6; if (h > 0.75 || h < 0.04) { h = (h + h0 + 1) % 1; const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q, f = t => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 0.5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; }; d[i] = f(h + 1 / 3) * 255; d[i + 1] = f(h) * 255; d[i + 2] = f(h - 1 / 3) * 255; } }
      c.putImageData(D, 0, 0); potImg[k] = cv; const el = $('pi' + k); if (el) el.src = cv.toDataURL(); } catch (e) {} };
  im.src = 'art/potion.png?v=1'; return null;
}
function potHud() { if (!S.pots) return; for (const k of ['hp', 'mp']) { const n = $('pn' + k); if (n) n.textContent = S.pots[k] || 0; const b = $('pb' + k); if (b) b.classList.toggle('cd', !(S.pots[k] > 0) || potCd > 0); } }
function drinkPot(k) {
  if (paused || potCd > 0 || !curK()) return; const P = POT[k], i = me.act;
  if (!(S.pots[k] > 0)) { mpTell(P.ic + ' ' + P.n + '이 없어요. 몬스터가 떨어뜨리거나 상점에서 사요'); return; }
  if (k === 'hp' && me.hp[i] <= 0) return; if (k === 'hp' ? me.hp[i] >= HPM : me.mp[i] >= MPM) { mpTell('이미 가득 찼어요'); return; }
  S.pots[k]--; potCd = 0.8; if (k === 'hp') me.hp[i] = Math.min(HPM, me.hp[i] + P.add); else me.mp[i] = Math.min(MPM, me.mp[i] + P.add);
  save(); hud(); potHud(); popWord(me.x, myTop() + 0.3, me.z, P.ic + ' +' + P.add);
}
function buyPot(k) { const P = POT[k]; if (S.coins < P.price) { toast('코인이 모자라요 (🪙 ' + P.price + ')', 1.2); shopTalk(); return; } S.coins -= P.price; S.pots[k] = (S.pots[k] || 0) + 1; srvSpend({ k: 'pot', pot: k }); save(); hud(); potHud(); toast(P.ic + ' ' + P.n + ' 1개를 샀어요', 1); shopTalk(); }
const DROP_G = { coin: new W3.CylinderGeometry(0.24, 0.24, 0.07, 18).rotateX(Math.PI / 2) }, DROP_M = { coin: new W3.MeshLambertMaterial({ color: 0xfcc419, emissive: 0x8a5a00 }) };
function dropAt(x, z, k, n) { // 바닥에 떨어진 보상: 빙글 돌며 떠 있다가 가까이 가면 주워요
  world.drops = world.drops || []; const g = new W3.Group(); let spr = null;
  if (k === 'coin') { const m = new W3.Mesh(DROP_G.coin, DROP_M.coin); m.position.y = 0.45; g.add(m); g.userData.spin = m; }
  else { const col = k === 'hp' ? 0xff4d6d : 0x3d8bfd, f = new W3.Group(), gm = new W3.MeshLambertMaterial({ color: col, emissive: col, emissiveIntensity: 0.35, transparent: true, opacity: 0.92 }); // 리셋물약 모양을 색만 바꿔 3D로(둥근 병·금 목·코르크)
    mesh(new W3.SphereGeometry(0.2, 14, 10), gm, 0, 0.2, 0, f); mesh(new W3.CylinderGeometry(0.075, 0.09, 0.1, 10), LM(0xfcc419), 0, 0.42, 0, f); mesh(new W3.CylinderGeometry(0.06, 0.07, 0.08, 10), LM(0xb08a5a), 0, 0.5, 0, f); mesh(new W3.SphereGeometry(0.05, 8, 6), new W3.MeshBasicMaterial({ color: 0xffffff }), -0.08, 0.27, 0.15, f);
    f.position.y = 0.25; f.scale.setScalar(1.4); g.add(f); g.userData.spin = f; }
  const ring = new W3.Mesh(new W3.RingGeometry(0.22, 0.36, 24).rotateX(-Math.PI / 2), new W3.MeshBasicMaterial({ color: k === 'coin' ? 0xffe066 : k === 'hp' ? 0xff6b6b : 0x4dabf7, transparent: true, opacity: 0.7, depthWrite: false })); ring.position.y = 0.04; g.add(ring);
  const a = Math.random() * Math.PI * 2, r = 0.4 + Math.random() * 0.8; g.position.set(x + Math.cos(a) * r, 0, z + Math.sin(a) * r); world.group.add(g);
  world.drops.push({ g, k, n, x: g.position.x, z: g.position.z, t: 0, spr, ring });
}
function dropsFor(c) { const K = c.K, coin = Math.round(rnd(K.coin[0], K.coin[1]));
  if (K.boss) { dropAt(c.x, c.z, 'coin', coin); dropAt(c.x, c.z, 'hp', 1); dropAt(c.x, c.z, 'mp', 1); return; }
  if (Math.random() < DROP.coin) dropAt(c.x, c.z, 'coin', coin); if (Math.random() < DROP.hp) dropAt(c.x, c.z, 'hp', 1); if (Math.random() < DROP.mp) dropAt(c.x, c.z, 'mp', 1); }
function dropsStep(dt) {
  const L = world.drops; if (!L || !L.length) return; const T = clock ? clock.elapsedTime : 0;
  for (let i = L.length - 1; i >= 0; i--) { const d = L[i]; d.t += dt; const dist = Math.hypot(me.x - d.x, me.z - d.z);
    if (dist < 2.4 && d.t > 0.4 && mode === 'field') { const v = Math.min(dist, 7 * dt); d.x += (me.x - d.x) / (dist || 1) * v; d.z += (me.z - d.z) / (dist || 1) * v; }
    d.g.position.set(d.x, Math.abs(Math.sin(d.t * 3)) * 0.12, d.z); if (d.g.userData.spin) d.g.userData.spin.rotation.y += dt * 4; d.ring.scale.setScalar(1 + Math.sin(T * 5) * 0.15);
    if ((dist < 0.7 && d.t > 0.4) || d.t > DROP.life) { world.group.remove(d.g); d.ring.material.dispose(); L.splice(i, 1);
      if (d.t > DROP.life) continue;
      if (d.k === 'coin') { const got = addCoin(d.n, true); if (got) popWord(me.x, myTop() + 0.3, me.z, '🪙 +' + got); }
      else { S.pots[d.k] = (S.pots[d.k] || 0) + d.n; for (let q = 0; q < d.n; q++) srvEarn({ k: 'pot', pot: d.k }); save(); potHud(); popWord(me.x, myTop() + 0.3, me.z, POT[d.k].ic + ' ' + POT[d.k].n); } } }
}
// ---------- 스핑크스 문 열쇠(12-28 jeong: 대장을 잡으면 스핑크스로 가는 열쇠, 그걸 주워야 던전이 열려요) ----------
// 흐름: 대장 혼내기 → 금빛 열쇠 줍기 → 길막이 밀기 → 문 앞에서 열쇠로 열기 → 스핑크스 방. 열쇠·열린 문은 지역마다 저장(S.key·S.doorOpen·S.keyDrop)
const doorOK = () => S.boulder >= 3 && !!(S.doorOpen || S.caveClear);
const keyNeed = () => !S.key && !S.doorOpen && !S.caveClear;
function keyHud() { const el = $('keyP'); if (el) el.classList.toggle('hide', !(S.key && !S.doorOpen)); }
function keyMesh() {
  const g = new W3.Group(), gold = new W3.MeshLambertMaterial({ color: 0xffd43b, emissive: 0xb07800, emissiveIntensity: 0.6 }), k = new W3.Group();
  mesh(new W3.TorusGeometry(0.2, 0.06, 8, 20), gold, 0, 0.36, 0, k); mesh(new W3.CylinderGeometry(0.045, 0.045, 0.55, 8), gold, 0, -0.05, 0, k);
  mesh(new W3.BoxGeometry(0.16, 0.06, 0.06), gold, 0.08, -0.2, 0, k); mesh(new W3.BoxGeometry(0.12, 0.06, 0.06), gold, 0.06, -0.08, 0, k); mesh(new W3.SphereGeometry(0.07, 10, 8), new W3.MeshBasicMaterial({ color: 0xff6b6b }), 0, 0.36, 0, k);
  k.position.y = 0.9; k.scale.setScalar(1.5); g.add(k); g.userData.k = k;
  const ring = new W3.Mesh(new W3.RingGeometry(0.4, 0.75, 32).rotateX(-Math.PI / 2), new W3.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.75, depthWrite: false })); ring.position.y = 0.04; g.add(ring); g.userData.ring = ring;
  const col = new W3.Mesh(new W3.CylinderGeometry(0.35, 0.55, 3.2, 16, 1, true), new W3.MeshBasicMaterial({ color: 0xfff3bf, transparent: true, opacity: 0.25, depthWrite: false, side: W3.DoubleSide, blending: W3.AdditiveBlending })); col.position.y = 1.6; g.add(col); g.userData.col = col;
  return g;
}
function keySpawn() {
  if (!world.group || !BOSS) return; if (keyNeed() && !S.keyDrop && (S.qBoss || S.boulder >= 3)) { S.keyDrop = { x: BOULDER0.x - 5, z: BOULDER0.z + 6 }; save(); } // 예전 기록: 대장을 이미 잡았으면 대장 자리에 열쇠를 놓아요
  if (world.key) { world.group.remove(world.key); world.key = null; }
  if (S.keyDrop && keyNeed()) { const g = keyMesh(); g.position.set(S.keyDrop.x, 0, S.keyDrop.z); world.group.add(g); world.key = g; }
  keyHud();
}
function keyStep(dt) {
  const g = world.key; if (!g || mode !== 'field') return; const T = clock ? clock.elapsedTime : 0;
  g.userData.k.rotation.y += dt * 2.4; g.userData.k.position.y = 0.9 + Math.sin(T * 3) * 0.12; g.userData.ring.scale.setScalar(1 + Math.sin(T * 4) * 0.12); g.userData.col.material.opacity = 0.18 + Math.sin(T * 3) * 0.08;
  if (Math.hypot(me.x - g.position.x, me.z - g.position.z) < 1.3) { S.key = 1; S.keyDrop = null; save(); world.group.remove(g); world.key = null; keyHud(); questHud(); hitSnd(0.6);
    toast('🗝️ 스핑크스 문 열쇠를 주웠어요!<br>' + (S.boulder >= 3 ? REG.gateN + ' 문 앞으로 가요' : REG.block.n + '를 밀고 ' + REG.gateN + ' 문을 열어요'), 2.4); }
}
function keyDropAt(c) { if (!keyNeed() || S.keyDrop) return; S.keyDrop = { x: c.x, z: c.z }; save(); keySpawn(); }
function gateTry() { // 스핑크스 문 앞: 길막이 → 열쇠 → 열린 문
  if (S.boulder < 3) { toast(REG.block.n + '가 입구를 막고 있어요', 1.4); return; }
  if (doorOK()) return caveAsk();
  if (S.key) { S.doorOpen = 1; save(); keyHud(); toast('🗝️ 열쇠로 ' + REG.gateN + ' 문을 열었어요!', 1.8); hitSnd(0.8); later(1.5, () => { if (!paused && mode === 'field') caveAsk(); }); return; }
  toast('🔒 문이 잠겨 있어요<br>대장 ' + (BOSS ? BOSS.n : '') + '을(를) 잡아 열쇠를 얻어요', 2.2);
}
function questHud() {
  const rows = [];
  if (S.qi >= 3) rows.push(['main', S.caveClear ? (holeOpen() ? '🌀 블랙홀 타고 ' + REGIONS[REG.next].name + '(으)로' : '🏆 스핑크스 동굴 다시 도전') : '스핑크스 동굴: 문제 5개', '']);
  else if (!S.qa) rows.push(['main', REG.chief.i + ' ' + REG.chief.n + '에게 말 걸기', '']);
  else rows.push(['main', QUESTS[S.qi].t, qDone() ? '<span class="ok">✓ 촌장님께</span>' : '<span class="qp">' + qProg().replace(/[()]/g, '') + '</span>']);
  if (S.bd.cur) rows.push(['bd', '📋 ' + S.bd.cur.t, S.bd.n >= S.bd.cur.need ? '<span class="ok">✓ 의뢰판에</span>' : '<span class="qp">' + Math.min(S.bd.n, S.bd.cur.need) + '/' + S.bd.cur.need + '</span>']);
  const R = $('qRows'); R.innerHTML = rows.map(r => `<div class="qrow" data-k="${r[0]}">${r[1]}${r[2]}</div>`).join('');
}
// 퀘스트 상세: 할 일, 어디로, 보상. 갈 곳은 미니맵에 별로 표시돼요
function questDetail(k) {
  tutEv('quest');
  const P = (w, wh, rw) => `<p><b>할 일</b> ${w}</p><p><b>어디로</b> ${wh} <small>(미니맵의 ★)</small></p><p><b>보상</b> ${rw}</p>`;
  if (k === 'bd' && S.bd.cur) { const c = S.bd.cur, dn = S.bd.n >= c.need; return modal('📋 ' + c.t, P(dn ? '다 했어요! 의뢰판에 알려 주세요' : c.t + ' (' + Math.min(S.bd.n, c.need) + '/' + c.need + ')', dn ? '마을 의뢰판' : '모래밭 어디서나', '🪙 ' + N.boardReward), [['닫기', null, 'go']]); }
  if (S.qi >= 3) return modal('🏛️ ' + REG.gateN + ' 스핑크스', P('동굴 안 스핑크스의 문제 ' + N.caveNeed + '개를 맞혀요. 답이 O면 파란 칸, X면 빨간 칸에 서요. 3번 틀리면 실패예요.', '북쪽 ' + REG.gateN, S.caveClear ? '🪙 ' + N.caveAgain + ' (다시 깨면 코인만)' : REG.short + ' 소품 1개 + 🪙 ' + N.caveFirst), [['닫기', null, 'go']]);
  if (!S.qa) return modal(REG.chief.i + ' ' + REG.chief.n, P(REG.chief.n + '에게 가서 말을 걸면 퀘스트를 받아요', '마을 가운데', '퀘스트마다 코인'), [['닫기', null, 'go']]);
  const q = QUESTS[S.qi], where = S.qi === 2 && BOSS && !S.qBoss ? REG.block.n + ' 앞을 지키는 대장 ' + BOSS.n : q.w;
  modal('📜 ' + q.t, P(q.d + ' ' + qProg(), qDone() ? '마을의 ' + REG.chief.n : where, '🪙 ' + N.qReward[S.qi]), [['닫기', null, 'go']]);
}
// ---------- 길 안내: 다음 목적지까지 바닥 화살표(막힌 곳은 돌아서), 화면 밖이면 가장자리 표시 ----------
const nav = { tg: null, obj: null, path: [], t: 0, dist: 0, arrows: [], blk: null, grid: null };
function navTarget() { // 꽃게·조개는 가장 가까운 것으로, 다른 게 4칸 넘게 더 가까워지기 전에는 바꾸지 않아요(화살표가 흔들리지 않게)
  const base = qTarget(), o = nav.obj, live = o && (S.qi === 1 && S.qa && !qDone() ? world.claws.includes(o) && !o.dead : world.shells.includes(o) && o.gone <= 0 && o.k === PK);
  if (base && (world.claws.includes(base) || world.shells.includes(base))) { if (live && Math.hypot(o.x - me.x, o.z - me.z) < Math.hypot(base.x - me.x, base.z - me.z) + 4) return o; nav.obj = base; return base; }
  nav.obj = null; return base;
}
const GX0 = -46, GZ0 = -46, GW = 93, GH = 84;
function navGrid() { // 1칸 격자: 바다·섬 밖, 바위, 동굴 언덕, 나무·언덕·덤불·상점·의뢰판은 막힘
  const g = new Uint8Array(GW * GH), blk = (x, z, r) => { for (let i = Math.floor(x - r - GX0); i <= Math.ceil(x + r - GX0); i++) for (let j = Math.floor(z - r - GZ0); j <= Math.ceil(z + r - GZ0); j++) if (i >= 0 && j >= 0 && i < GW && j < GH && Math.hypot(i + GX0 - x, j + GZ0 - z) <= r) g[j * GW + i] = 1; };
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { const x = i + GX0, z = j + GZ0; if (Math.hypot(x, z) > R - 1 || z > 33 || (Math.hypot(x - GATE.x, (z - (GATE.z - 4)) / 0.8) < 10)) g[j * GW + i] = 1; }
  const bb = new W3.Box3(), sz = new W3.Vector3();
  for (const o of world.fade.concat([world.shop, world.board].filter(Boolean))) { bb.setFromObject(o); bb.getSize(sz); blk(o.position.x, o.position.z, Math.min(6, Math.max(sz.x, sz.z) / 2 * 0.75) + 0.4); }
  if (S.boulder < 3 && world.boulder) blk(world.boulder.position.x, world.boulder.position.z, 2.8);
  nav.grid = g; nav.gk = S.boulder >= 3 ? 1 : 0;
}
function navFind(sx, sz, tx, tz) {
  if (!nav.grid || nav.gk !== (S.boulder >= 3 ? 1 : 0)) navGrid(); const g = nav.grid, id = (i, j) => j * GW + i, ci = x => Math.max(0, Math.min(GW - 1, Math.round(x - GX0))), cj = z => Math.max(0, Math.min(GH - 1, Math.round(z - GZ0)));
  let si = ci(sx), sj = cj(sz), ti = ci(tx), tj = cj(tz);
  const free = (i, j) => i >= 0 && j >= 0 && i < GW && j < GH && !g[id(i, j)];
  const near = (i, j) => { if (free(i, j)) return [i, j]; for (let r = 1; r < 12; r++) for (let a = -r; a <= r; a++) for (const [di, dj] of [[a, -r], [a, r], [-r, a], [r, a]]) if (free(i + di, j + dj)) return [i + di, j + dj]; return [i, j]; };
  [ti, tj] = near(ti, tj); [si, sj] = near(si, sj);
  const N = GW * GH, gs = new Float32Array(N).fill(1e9), from = new Int32Array(N).fill(-1), done = new Uint8Array(N), open = [id(si, sj)], h = (i, j) => Math.hypot(i - ti, j - tj);
  gs[open[0]] = 0; let guard = 0;
  while (open.length && guard++ < 9000) { let bi = 0, bf = 1e9; for (let k = 0; k < open.length; k++) { const c = open[k], f = gs[c] + h(c % GW, (c / GW) | 0); if (f < bf) { bf = f; bi = k; } }
    const c = open.splice(bi, 1)[0], ci0 = c % GW, cj0 = (c / GW) | 0; if (ci0 === ti && cj0 === tj) break; done[c] = 1;
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) { if (!di && !dj) continue; const ni = ci0 + di, nj = cj0 + dj; if (!free(ni, nj) || (di && dj && (!free(ci0 + di, cj0) || !free(ci0, cj0 + dj)))) continue;
      const n = id(ni, nj); if (done[n]) continue; const ng = gs[c] + (di && dj ? 1.414 : 1); if (ng < gs[n]) { if (gs[n] >= 1e9) open.push(n); gs[n] = ng; from[n] = c; } } }
  const pts = []; let c = id(ti, tj); if (from[c] < 0 && c !== id(si, sj)) return [{ x: sx, z: sz }, { x: tx, z: tz }];
  while (c >= 0) { pts.push({ x: c % GW + GX0, z: ((c / GW) | 0) + GZ0 }); c = from[c]; } pts.reverse(); pts[0] = { x: sx, z: sz };
  const los = (a, b) => { const L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(L * 2); for (let k = 1; k < n; k++) { const x = a.x + (b.x - a.x) * k / n, z = a.z + (b.z - a.z) * k / n; if (!free(ci(x), cj(z))) return false; } return true; };
  const out = [pts[0]]; let k = 0; while (k < pts.length - 1) { let m = pts.length - 1; while (m > k + 1 && !los(pts[k], pts[m])) m--; out.push(pts[m]); k = m; } return out;
}
function navArrowMat() { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d'); if (c && c.beginPath && c.fill) { c.lineJoin = 'round'; c.beginPath(); c.moveTo(32, 6); c.lineTo(58, 38); c.lineTo(44, 38); c.lineTo(32, 24); c.lineTo(20, 38); c.lineTo(6, 38); c.closePath(); c.lineWidth = 7; c.strokeStyle = '#3b2406'; c.stroke(); c.fillStyle = '#ffe14d'; c.fill(); c.lineWidth = 2; c.strokeStyle = '#fffbe6'; c.stroke(); }
  return new W3.MeshBasicMaterial({ map: new W3.CanvasTexture(cv), transparent: true, depthWrite: false }); }
function navStep(dt) {
  if (!world.group) return; if (!nav.arrows.length) { const geo = new W3.PlaneGeometry(1.1, 1.1).rotateX(-Math.PI / 2); for (let i = 0; i < 14; i++) { const m = new W3.Mesh(geo, navArrowMat()); m.renderOrder = 5; m.visible = false; world.group.add(m); nav.arrows.push(m); } }
  const tg = navTarget(); nav.tg = tg; const E = $('navE'), show = mode === 'field' && tg && Math.hypot(tg.x - me.x, tg.z - me.z) > 3;
  nav.t -= dt; if (show && nav.t <= 0) { nav.t = 0.5; nav.path = navFind(me.x, me.z, tg.x, tg.z); let L = 0; for (let k = 1; k < nav.path.length; k++) L += Math.hypot(nav.path[k].x - nav.path[k - 1].x, nav.path[k].z - nav.path[k - 1].z); nav.dist = Math.round(L); const D = $('qDist'); if (D) D.textContent = ' · 남은 길 ' + nav.dist + '칸'; }
  if (!show) { for (const a of nav.arrows) a.visible = false; if (E) E.classList.add('hide'); const D = $('qDist'); if (D) D.textContent = ''; return; }
  if (nav.path.length) nav.path[0] = { x: me.x, z: me.z };
  const fight = world.claws.some(c => !c.dead && Math.hypot(c.x - me.x, c.z - me.z) < 5) || me.hurt > 0, T = clock ? clock.elapsedTime : 0, sp = 1.4, off = (T * 1.6) % sp;
  let seg = 1, acc = 0, want = 1.2 + off;
  for (let i = 0; i < nav.arrows.length; i++, want += sp) { const a = nav.arrows[i]; let placed = false;
    while (seg < nav.path.length) { const p = nav.path[seg - 1], q = nav.path[seg], l = Math.hypot(q.x - p.x, q.z - p.z); if (acc + l >= want) { const u = (want - acc) / (l || 1), x = p.x + (q.x - p.x) * u, z = p.z + (q.z - p.z) * u, dx = q.x - p.x, dz = q.z - p.z;
        a.position.set(x, 0.06, z); a.rotation.y = Math.atan2(-dx, -dz); const left = nav.dist - want; a.material.opacity = (fight ? 0.25 : 0.9) * Math.min(1, (want - 0.8) / 1.2) * Math.min(1, i < 13 ? 1 : 0.4) * Math.min(1, Math.max(0, left) / 1.5 + 0.2); a.visible = left > 0.5; placed = true; break; } acc += l; seg++; }
    if (!placed) a.visible = false; }
  if (!E || !cam) return; const v = new W3.Vector3(tg.x, 1, tg.z).project(cam), behind = v.z > 1, W = innerWidth, H = innerHeight;
  let sx = (v.x + 1) / 2 * W, sy = (1 - v.y) / 2 * H; const on = !behind && sx > 30 && sx < W - 30 && sy > 30 && sy < H - 30;
  if (on) { E.classList.add('hide'); return; } if (behind) { sx = W - sx; sy = H - sy; }
  const cx = W / 2, cy = H / 2, ang = Math.atan2(sy - cy, sx - cx), m = 42, kx = (W / 2 - m) / Math.abs(Math.cos(ang) || 1e-6), ky = (H / 2 - m) / Math.abs(Math.sin(ang) || 1e-6), k = Math.min(kx, ky);
  E.classList.remove('hide'); E.style.left = (cx + Math.cos(ang) * k) + 'px'; E.style.top = (cy + Math.sin(ang) * k) + 'px'; E.style.transform = `translate(-50%,-50%) rotate(${ang}rad)`; E.style.opacity = fight ? 0.4 : 1;
}
function qTarget() {
  if (S.bd.cur && S.bd.n >= S.bd.cur.need && (!S.qa || S.qi >= 3)) return BOARD;
  if (S.qi >= 3) return holeOpen() ? HOLE : world.key ? world.key.position : { x: GATE.x, z: GATE.z + 4.4 }; if (!S.qa || qDone()) return CHIEF; if (S.qi === 2) return BOSS && !S.qBoss && world.boss && !world.boss.dead ? world.boss : world.key ? world.key.position : S.boulder < 3 ? BOULDER0 : { x: GATE.x, z: GATE.z + 4.4 };
  let best = null, bd = 1e9; const L = S.qi === 1 ? world.claws.filter(c => !c.dead && !c.K.boss) : world.shells.filter(s => s.gone <= 0 && s.k === PK);
  for (const o of L) { const d = Math.hypot(o.x - me.x, o.z - me.z); if (d < bd) { bd = d; best = o; } } return best;
}
// 미니맵: 섬 전체(북쪽이 위). 나는 화살표, 꽃게 빨간 점, 마을(촌장·상점·의뢰판), 동굴, 갈 곳은 반짝이는 별
let miniT = 0;
function miniDraw(dt) {
  const cv = $('mini'); if (!cv) return; const on = mode === 'field' && !$('hud').classList.contains('hide'); cv.classList.toggle('hide', !on); if (!on) return;
  miniT -= dt; if (miniT > 0) return; miniT = 0.1; const c = cv.getContext('2d'); if (!c || !c.fillRect) return;
  const Wd = cv.width, X0 = -46, Z0 = -48, SP = 92, k = Wd / SP, px = x => (x - X0) * k, pz = z => (z - Z0) * k, t = performance.now() / 1000;
  c.clearRect(0, 0, Wd, Wd); c.fillStyle = REG.col.mLand; c.beginPath(); c.arc(px(0), pz(0), (R + 2) * k, 0, Math.PI * 2); c.fill();
  c.fillStyle = REG.col.mSea; c.fillRect(0, pz(34.6), Wd, Wd); c.fillStyle = REG.col.mPlaza; c.beginPath(); c.arc(px(CHIEF.x), pz(CHIEF.z - 1), 8 * k, 0, Math.PI * 2); c.fill();
  c.strokeStyle = REG.col.mPlaza; c.lineWidth = 3 * k; c.beginPath(); c.moveTo(px(CHIEF.x), pz(CHIEF.z)); c.lineTo(px(GATE.x), pz(GATE.z + 4)); c.stroke();
  c.fillStyle = REG.col.mGate; c.beginPath(); c.arc(px(GATE.x), pz(GATE.z), 6 * k, Math.PI, 0); c.fill(); c.fillStyle = doorOK() ? '#ffd43b' : '#3b2a1a'; c.beginPath(); c.arc(px(GATE.x), pz(GATE.z), 2.2 * k, Math.PI, 0); c.fill();
  if (S.boulder < 3 && world.boulder) { c.fillStyle = '#868e96'; c.beginPath(); c.arc(px(world.boulder.position.x), pz(world.boulder.position.z), 2 * k, 0, Math.PI * 2); c.fill(); }
  const sq = (o, col) => { c.fillStyle = col; c.fillRect(px(o.x) - 2.4 * k, pz(o.z) - 2.4 * k, 4.8 * k, 4.8 * k); c.strokeStyle = '#fff'; c.lineWidth = 2; c.strokeRect(px(o.x) - 2.4 * k, pz(o.z) - 2.4 * k, 4.8 * k, 4.8 * k); };
  sq(SHOP, '#f03e3e'); sq(BOARD, '#a0642a'); c.fillStyle = '#fab005'; c.beginPath(); c.arc(px(CHIEF.x), pz(CHIEF.z), 2.4 * k, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke();
  for (const o of world.claws) if (!o.dead) { c.fillStyle = o.K.boss ? '#ffd43b' : '#e03131'; c.beginPath(); c.arc(px(o.x), pz(o.z), (o.K.boss ? 2.6 : 1.5) * k, 0, Math.PI * 2); c.fill(); if (o.K.boss) { c.strokeStyle = '#c92a2a'; c.lineWidth = 2; c.stroke(); } }
  const tg = nav.tg || qTarget(); if (tg) { const r = (3.2 + Math.sin(t * 6) * 0.8) * k, cx = px(tg.x), cy = pz(tg.z); c.fillStyle = '#ffe066'; c.strokeStyle = '#7a4b1c'; c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; c.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } c.closePath(); c.fill(); c.stroke(); }
  const mx = px(me.x), my = pz(me.z), fx = Math.sin(me.ry), fz = Math.cos(me.ry), L = 4.2 * k, Wg = 2.6 * k;
  c.fillStyle = '#fff'; c.strokeStyle = '#1c3faa'; c.lineWidth = 3; c.beginPath(); c.moveTo(mx + fx * L, my + fz * L); c.lineTo(mx - fx * L * 0.6 + fz * Wg, my - fz * L * 0.6 - fx * Wg); c.lineTo(mx - fx * L * 0.25, my - fz * L * 0.25); c.lineTo(mx - fx * L * 0.6 - fz * Wg, my - fz * L * 0.6 + fx * Wg); c.closePath(); c.stroke(); c.fill();
}

// ---------- 스핑크스 동굴 ----------
let QB = [];
const cave = { group: null, n: 0, wrong: 0, list: [], i: 0, ph: '', t: 0, sph: null, oPad: null, xPad: null, back: null };
function caveAsk() {
  const again = S.caveClear;
  modal('🗿 스핑크스 동굴', `<p>스핑크스가 OX 문제를 내요. 10초 안에 <b>O 바닥</b>이나 <b>X 바닥</b>으로 걸어가요.</p><p><b>${N.caveNeed}문제</b>를 맞히면 클리어! 틀리면 지금 나온 캐릭터가 기절하고 다음 캐릭터가 나와요.</p><p>${again ? '다시 도전 보상: 🪙 ' + N.caveAgain + ' (소품은 처음 한 번만)' : '처음 클리어 보상: ' + REG.short + ' 소품 1개 + 🪙 ' + N.caveFirst}</p>`, [['들어가기', caveEnter, 'main'], ['나중에', null]]);
}
// 스핑크스 문제: 지역(라운드)마다 카테고리 하나로 고정(jeong 12-28). 해변 = 상식(설계서 3번 표). 다음 지역은 REGION.cat만 바꾸면 돼요
const REGION = REG; // 해변 = 상식, 사이버펑크 = 과학(REGIONS 표)
function pickQs() {
  const ok = q => q.stars <= 2 && (q.a === 'O' || q.a === 'X');
  let src = QB.filter(q => ok(q) && q.cat === REGION.cat); if (src.length < 12) src = QB.filter(q => q.cat === REGION.cat && (q.a === 'O' || q.a === 'X')); if (src.length < 12) src = QB.filter(ok);
  const out = [], used = new Set(); cave.cat = REGION.cat;
  while (out.length < 12 && used.size < src.length) { const k = Math.floor(Math.random() * src.length); if (used.has(k)) continue; used.add(k); out.push(src[k]); }
  return out;
}
function caveEnter() {
  heal(); mode = 'cave'; scene.fog = null; world.group.visible = false; if (me.grp) me.grp.visible = true;
  if (!cave.group) {
    const g = new W3.Group(); cave.group = g; scene.add(g);
    const RM = Object.assign({ floorA: '#efc27f', floorB: '#e4b06a', seam: '#c98f45', mark: '#d79a4c', rugA: '#2f3e6e', rugB: '#f2b530', edge: '#d99a3a', gold: 0xf2b530, goldE: 0x5a3a00, stone: 0xe0b170, band: 0x2f3e6e, flameO: 0xff922b, flameI: 0xfff3bf, spark: 0xffe066, ray: 0xfff3bf }, REG.room || {}); // 지역마다 방 색(사이버: 남보라·분홍·민트 네온)
    const fl = new W3.Mesh(new W3.PlaneGeometry(60, 40), new W3.MeshBasicMaterial({ color: 0xf5c887 })); fl.rotation.x = -Math.PI / 2; fl.position.z = -2; g.add(fl);
    // 동굴 안 배경 그림: 뒤쪽 벽으로 세워요. 그림의 제단(아래쪽 32% 높이, 가운데)에 스핑크스를 앉혀요
    const BW = 52, BH = BW * 720 / 1280, BZ = -13, BY = -BH * 0.15; // 그림 아래 15%(바닥)는 3D 바닥 밑으로, 화면 양옆·위에 가장자리가 안 보이게 크게
    if (REG.caveBg) { const bg = new W3.Mesh(new W3.PlaneGeometry(BW, BH), new W3.MeshBasicMaterial({ map: tex(REG.caveBg) })); bg.position.set(0, BY + BH / 2, BZ); g.add(bg); }
    cave.altar = { x: 0, y: REG.caveBg ? BY + BH * (REG.altarY || 0.33) : 1.2, z: REG.caveBg ? BZ + 0.8 : -8 };
    const pad = (x, c, txt) => {
      const p = new W3.Mesh(new W3.PlaneGeometry(7, 7), new W3.MeshLambertMaterial({ color: c, transparent: true, opacity: 0.85 })); p.rotation.x = -Math.PI / 2; p.position.set(x, 0.02, 0); g.add(p);
      const cv = document.createElement('canvas'); cv.width = cv.height = 128; const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.font = 'bold 110px sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(txt, 64, 70);
      const lb = new W3.Mesh(new W3.PlaneGeometry(3, 3), new W3.MeshBasicMaterial({ map: new W3.CanvasTexture(cv), transparent: true })); lb.rotation.x = -Math.PI / 2; lb.position.set(x, 0.04, 0); g.add(lb);
      return [p, lb];
    };
    cave.oPad = pad(-4.5, 0x1c7ed6, 'O'); cave.xPad = pad(4.5, 0xe03131, 'X');
    // 바닥 장식: 그림의 남색·금색 줄무늬 길(제단 앞까지)과 돌 테두리. 도형이라 가벼워요
    { const cv = document.createElement('canvas'); cv.width = 64; cv.height = 256; const c = cv.getContext('2d'); for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? RM.rugA : RM.rugB; c.fillRect(0, i * 16, 64, 16); } c.fillStyle = RM.edge; c.fillRect(0, 0, 6, 256); c.fillRect(58, 0, 6, 256);
      const rug = new W3.Mesh(new W3.PlaneGeometry(2.2, 11), new W3.MeshBasicMaterial({ map: new W3.CanvasTexture(cv) })); rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.015, -7.5); g.add(rug);
      const stone = new W3.MeshLambertMaterial({ color: RM.stone }); for (const sx of [-1, 1]) for (let k = 0; k < 5; k++) { const b = new W3.Mesh(new W3.CylinderGeometry(0.45, 0.55, 0.5 + (k % 2) * 0.3, 8), stone); b.position.set(sx * (6 + k * 0.8), 0.3, 4 - k * 3.4); g.add(b); } }
    // 해변 방 바닥은 아스트라 그림(REG.roomFloor, 12-28)
    // 더 근사하게(jeong 12-28): 무늬 바닥, 금 테두리 O·X, 금빛 기둥과 횃불(불꽃이 일렁여요), 떠다니는 금가루, 위에서 내리는 빛
    cave.fx = [];
    { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d');
      if (c && c.fillRect) { c.fillStyle = RM.floorA; c.fillRect(0, 0, 128, 128); c.fillStyle = RM.floorB; c.fillRect(0, 0, 64, 64); c.fillRect(64, 64, 64, 64); c.strokeStyle = RM.seam; c.lineWidth = 3; c.strokeRect(1.5, 1.5, 125, 125); c.strokeRect(64, 0, 0.1, 128); c.beginPath(); c.moveTo(0, 64); c.lineTo(128, 64); c.stroke(); c.fillStyle = RM.mark; for (const [x, y] of [[32, 32], [96, 96]]) { c.beginPath(); c.moveTo(x, y - 9); c.lineTo(x + 9, y); c.lineTo(x, y + 9); c.lineTo(x - 9, y); c.fill(); } }
      const t = REG.roomFloor ? tex(REG.roomFloor) : new W3.CanvasTexture(cv); t.wrapS = t.wrapT = W3.RepeatWrapping; t.repeat.set(REG.roomFloor ? 12 : 15, REG.roomFloor ? 8 : 10); fl.material.map = t; fl.material.color.set(0xffffff); fl.material.needsUpdate = true; }
    const gold = new W3.MeshLambertMaterial({ color: RM.gold, emissive: RM.goldE }), sand = new W3.MeshLambertMaterial({ color: RM.stone }), navy = new W3.MeshLambertMaterial({ color: RM.band });
    cave.frames = [];
    for (const sx of [-1, 1]) { const fr = new W3.Group(); for (const [w, h, x, z] of [[7.4, 0.25, 0, -3.6], [7.4, 0.25, 0, 3.6], [0.25, 7.4, -3.6, 0], [0.25, 7.4, 3.6, 0]]) { const b = new W3.Mesh(new W3.BoxGeometry(w, 0.12, h), gold); b.position.set(x, 0.06, z); fr.add(b); } fr.position.set(sx * 4.5, 0, 0); g.add(fr); cave.frames.push(fr); }
    const TCH = window.OXMaps && window.OXProps && OXProps.make('common/torch'); // 모델 스레드의 횃불 기둥(12-28)이 있으면 도형 기둥 대신 써요
    for (const sx of [-1, 1]) for (const z of [-9, -4, 1]) { if (TCH) { if (z > 0) continue; const p = OXProps.make('common/torch'); p.g.scale.setScalar(2.0); p.g.position.set(sx * (z < -5 ? 5.2 : 7.2), 0, z - 0.6); g.add(p.g); const sd = sx * 3 + z; cave.fx.push(t => OXMaps.flame(p, t, sd)); continue; } const col = new W3.Group(), base = new W3.Mesh(new W3.BoxGeometry(1.3, 0.4, 1.3), sand), sh = new W3.Mesh(new W3.CylinderGeometry(0.45, 0.5, 4.2, 12), sand), band = new W3.Mesh(new W3.CylinderGeometry(0.52, 0.52, 0.3, 12), navy), cap = new W3.Mesh(new W3.BoxGeometry(1.4, 0.35, 1.4), gold);
      base.position.y = 0.2; sh.position.y = 2.5; band.position.y = 3.6; cap.position.y = 4.75; col.add(base, sh, band, cap);
      const bowl = new W3.Mesh(new W3.CylinderGeometry(0.42, 0.22, 0.35, 12), gold); bowl.position.y = 5.1; col.add(bowl);
      const fo = new W3.Mesh(new W3.ConeGeometry(0.32, 0.95, 10), new W3.MeshBasicMaterial({ color: RM.flameO, transparent: true, opacity: 0.9 })), fi = new W3.Mesh(new W3.ConeGeometry(0.17, 0.6, 10), new W3.MeshBasicMaterial({ color: RM.flameI }));
      fo.position.y = 5.7; fi.position.y = 5.6; col.add(fo, fi); col.position.set(sx * 8.5, 0, z); g.add(col); const ph = Math.random() * 6;
      cave.fx.push(t => { const k = 1 + Math.sin(t * 13 + ph) * 0.12 + Math.sin(t * 7.3 + ph) * 0.08; fo.scale.set(1, k, 1); fi.scale.set(1, 2 - k, 1); fo.rotation.y = t * 2; }); }
    { const N2 = 90, pos = new Float32Array(N2 * 3), sp = []; for (let i = 0; i < N2; i++) { pos[i * 3] = rnd(-11, 11); pos[i * 3 + 1] = rnd(0.3, 7); pos[i * 3 + 2] = rnd(-11, 8); sp.push(rnd(0.15, 0.45)); }
      const geo = new W3.BufferGeometry(); geo.setAttribute('position', new W3.BufferAttribute(pos, 3));
      const pts = new W3.Points(geo, new W3.PointsMaterial({ color: RM.spark, size: 0.13, transparent: true, opacity: 0.85, depthWrite: false })); g.add(pts);
      cave.fx.push((t, dt) => { const a = geo.attributes.position.array; for (let i = 0; i < N2; i++) { a[i * 3 + 1] += sp[i] * dt; a[i * 3] += Math.sin(t + i) * 0.003; if (a[i * 3 + 1] > 7.5) a[i * 3 + 1] = 0.3; } geo.attributes.position.needsUpdate = true; pts.material.opacity = 0.65 + Math.sin(t * 2) * 0.2; }); }
    for (const sx of [-1, 1]) { const ray = new W3.Mesh(new W3.PlaneGeometry(3.2, 16), new W3.MeshBasicMaterial({ color: RM.ray, transparent: true, opacity: 0.12, depthWrite: false, side: W3.DoubleSide })); ray.position.set(sx * 4.5, 7, -1); ray.rotation.z = sx * 0.35; g.add(ray); cave.fx.push(t => { ray.material.opacity = 0.09 + Math.sin(t * 0.8 + sx) * 0.04; }); }
    // 스핑크스(임시): 고양이 모델을 크게, 금빛으로. ART.sphinx 가 오면 바꿔요
    const A = cave.altar;
    if (REG.caveBg) { // 12-28: 스핑크스가 떠 보이지 않게 그림 앞에 3단 받침 단을 세우고 그 위에 앉혀요. 그림과 바닥이 만나는 줄은 낮은 턱으로 가려요
      const top = new W3.MeshLambertMaterial({ color: RM.stone }), edge = new W3.MeshLambertMaterial({ color: RM.gold, emissive: RM.goldE });
      for (const [w, h, z, d] of [[11, 0.8, -8.6, 1.4], [8.6, 1.6, -10.0, 1.4], [6.4, 2.4, -11.6, 2.0]]) { mesh(new W3.BoxGeometry(w, h, d), top, 0, h / 2, z, g); mesh(new W3.BoxGeometry(w + 0.08, 0.14, d + 0.08), edge, 0, h - 0.05, z, g); }
      mesh(new W3.BoxGeometry(70, 0.9, 1.2), top, 0, 0.45, -12.75, g); mesh(new W3.BoxGeometry(70, 0.12, 1.28), edge, 0, 0.88, -12.75, g);
      const sh = mesh(new W3.CircleGeometry(1.9, 28), new W3.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false }), 0, 2.42, -11.7, g); sh.rotation.x = -Math.PI / 2; sh.scale.set(1.2, 0.8, 1);
      A.y = 2.4; A.z = -11.1;
    }
    if (!REG.caveBg) { mesh(new W3.BoxGeometry(5, 1.2, 3.2), sand, A.x, 0.6, A.z - 0.6, g); mesh(new W3.BoxGeometry(5.2, 0.12, 3.4), gold, A.x, 1.22, A.z - 0.6, g); for (const sx of [-1, 1]) mesh(new W3.BoxGeometry(0.2, 9, 0.2), BM(RM.band), sx * 3.4, 4.5, A.z - 2.5, g); } // 방 그림이 오기 전: 제단과 네온 기둥 도형
    const SPX = window.OXProps && OXProps.make('models/sphinx');
    const putSph = P => { P.g.scale.setScalar(1.6); P.g.position.set(A.x, A.y, A.z - 0.6); g.add(P.g); cave.sphx = P; if (cave.sph) { cave.sph.visible = false; cave.sph = null; } if (cave.crown) cave.crown.visible = false; };
    if (!SPX && !ART.sphinx && window.OXProps) OXProps.load('models/sphinx').then(() => { const P = OXProps.make('models/sphinx'); if (P && !cave.sphx) putSph(P); }).catch(() => {}); // 아직이면 임시 모양을 두었다가 읽히면 바꿔요
    if (SPX) putSph(SPX);
    else if (ART.sphinx) { const sp = artObj(ART.sphinx, 5); sp.position.set(A.x, A.y, A.z); g.add(sp); faceArt(sp, 0); cave.sph = null; }
    else { const sp = makeChar('cat', '#f2c14e'); sp.scale.setScalar(3.2); sp.position.set(A.x, A.y, A.z); g.add(sp); cave.sph = sp;
      const crown = new W3.Mesh(new W3.CylinderGeometry(0.9, 1.1, 0.8, 6), new W3.MeshLambertMaterial({ color: 0x1c3faa })); crown.position.set(A.x, A.y + (MH.cat || 1.2) * 3.2 + 0.3, A.z); g.add(crown); cave.crown = crown; }
  }
  cave.group.visible = true; scene.background = (REG.room && REG.room.bg && bgTex(REG.room.bg)) || new W3.Color(0xe39a4c);
  // 폰 세로면 O·X 바닥을 가운데로 모으고 작게(화면 양옆에 잘리지 않게)
  const port = innerWidth < innerHeight; cave.half = port ? 1.45 : 3.5; const px = port ? 1.75 : 4.5, ps = port ? 0.41 : 1;
  for (const [pd, sx] of [[cave.oPad, -1], [cave.xPad, 1]]) for (const m of pd) { m.position.x = sx * px; m.scale.set(ps, ps, 1); }
  (cave.frames || []).forEach((fr, i) => { fr.position.x = (i ? 1 : -1) * px; fr.scale.set(ps, 1, ps); });
  cave.big = port ? 1.6 : 1; // 폰 세로에서는 내 캐릭터를 조금 크게
  cave.n = 0; cave.wrong = 0; cave.list = pickQs(); toast(REGION.name + ' 스핑크스 문제: <b>' + esc(cave.cat || '') + '</b>', 2.4); cave.i = 0; me.x = 0; me.z = 6; me.ry = Math.PI; cave.ph = 'read'; cave.t = N.readT;
  $('cave').classList.remove('hide'); caveShow(); hud(); party();
}
function caveShow() {
  const q = cave.list[cave.i];
  $('cvMeta').textContent = `맞힘 ${cave.n}/${N.caveNeed} · 틀림 ${cave.wrong} · ${q ? q.cat + ' ' + '★'.repeat(q.stars) : ''}`;
  $('cvQ').textContent = q ? q.q : '';
}
function caveStep(dt) {
  if (cave.fx) { const t = clock ? clock.elapsedTime : 0; for (const f of cave.fx) f(t, dt); }
  cave.t -= dt;
  $('cvT').style.width = (cave.ph === 'ans' ? Math.max(0, cave.t / N.ansT) * 100 : 100) + '%';
  if (cave.sph) cave.sph.rotation.y = Math.sin(clock.elapsedTime * 0.7) * 0.15;
  if (cave.sphx && window.OXRpg) { const t = clock.elapsedTime; OXRpg.sphinx(cave.sphx, t, cave.ph === 'ans' ? Math.sin(t * 1.3) * 0.3 : (me.x / 12), cave.ph === 'read' ? 0.1 : 0.02); }
  if (cave.t > 0) return;
  if (cave.ph === 'read') { cave.ph = 'ans'; cave.t = N.ansT; return; }
  if (cave.ph === 'ans') {
    const q = cave.list[cave.i], zin = Math.abs(me.z) < (cave.half || 3.5) + 0.5, pick = me.x < -0.8 && zin ? 'O' : me.x > 0.8 && zin ? 'X' : '';
    if (pick === q.a) { cave.n++; toast('정답! ' + (q.note ? '<br><small>' + esc(q.note) + '</small>' : ''), 1.8); }
    else {
      cave.wrong++; toast((pick ? '틀렸어요. ' : '바닥을 고르지 않았어요. ') + '정답은 ' + q.a + (q.note ? '<br><small>' + esc(q.note) + '</small>' : ''), 2.2);
      me.hp[me.act] = 0; hud(); party();
      if (!faint('')) { cave.ph = 'fail'; cave.t = 2.4; caveShow(); return; }
    }
    caveShow();
    if (cave.n >= N.caveNeed) { cave.ph = 'win'; cave.t = 1.5; return; }
    cave.i++; if (cave.i >= cave.list.length) { cave.list = cave.list.concat(pickQs()); }
    cave.ph = 'gap'; cave.t = 2.2; return;
  }
  if (cave.ph === 'gap') { cave.ph = 'read'; cave.t = N.readT; caveShow(); me.x = 0; me.z = 6; return; }
  if (cave.ph === 'fail') { caveExit(); modal('🗿 스핑크스', '<p>이번엔 아쉬웠어요. 촌장님께 쉬었다가 다시 도전해요.</p>', [['마을로', null, 'main']]); allDownQuiet(); return; }
  if (cave.ph === 'win') { caveExit(); caveWin(); }
}
function allDownQuiet() { heal(); me.act = 0; me.x = CHIEF.x; me.z = CHIEF.z + 4; buildMe(); hud(); party(); }
function caveExit() {
  mode = 'field'; scene.fog = world.fog || null; cave.group.visible = false; world.group.visible = true; scene.background = bgTex(REG.bg) || new W3.Color(REG.col.sky);
  $('cave').classList.add('hide'); me.x = GATE.x; me.z = GATE.z + 6.5; me.ry = 0; npcIn.gate = 1; // 나오자마자 다시 묻지 않게
}
// 처음 깨는 보상(12-28 jeong): 스테이지마다 정해진 1개. 1 넥타이, 2 선글라스, 3 안경, 4 모자, 5 모자, 6 선글라스, 7 펭귄 캐릭터
// 어떤 것인지는 지역 분위기로 골랐어요(그림으로 만든 지역 소품이 있으면 그것). 해변은 넥타이 소품이 없어 하늘 별 나비넥타이, 사이버는 회색 고글 선글라스, 수정 동굴은 선글라스가 없어 수정 안경
const FIRST = { beach: 'g:clear:wavetie', cyber: 'g:clear:neonshades', jungle: 'g:clear:leafglasses', desert: 'g:clear:pharaohcap', sea: 'g:clear:captainhat', cave: 'g:clear:crystalshades', gate: 'char:penguin' }; // 12-28 저녁: 그림대로 만든 액세서리로(전에 준 임시 소품은 지우지 않아요)
function clearBackfill() { // 전에 깬 지역은 새 액세서리도 받아요(한 번)
  const got = []; for (const r of REG_ORDER) { const it = firstOf(r); if (!it || it[2] === 'char' || !regDone(r) || S.items.includes(it[0])) continue; S.items.push(it[0]); got.push(it[1]); if (ON.on) srvEarn({ k: 'clearitem', reg: r }); }
  if (got.length) { saveLocal(); setTimeout(() => toast('🎁 깬 스테이지의 새 보상: ' + got.join(', '), 3), 1600); }
}
const firstOf = r => { const id = FIRST[r]; if (!id) return null; if (id.startsWith('char:')) { const k = id.slice(5); return [id, SP[k][0] + ' 캐릭터', 'char', 0, 0, k]; } return REGIONS[r].items.find(it => it[0] === id) || null; };
const hasFirst = r => { const it = firstOf(r); return !!it && (it[2] === 'char' ? !!S.giftPen : S.items.includes(it[0])); };
function caveWin() {
  S.caveLast = Math.floor(Date.now() / 1000);
  if (!S.caveClear) {
    S.caveClear = 1; if (REG.last) S.allClear = 1; const it = firstOf(S.reg) || REG.items[0];
    if (it[2] === 'char') S.giftPen = 1; else { if (!S.items.includes(it[0])) S.items.push(it[0]); if (it[2] === 'gear') wearOn(it[0]); } addCoin(N.caveFirst, false, { k: 'first', reg: S.reg }); save();
    const nx = REG.next, nxt = REGIONS[nx] ? REGIONS[nx].name : REG_SOON[nx]; if (nx && !S.unlock.includes(nx) && REGIONS[nx]) S.unlock.push(nx); save();
    modal('🏆 ' + REG.name + ' 클리어!', `<p>스핑크스가 선물을 줬어요.</p><p>${itemIc(it)}</p><p><b>${it[1]}</b></p><p>🪙 +${N.caveFirst}</p>${REG.last ? '<p>🎉 일곱 지역을 모두 깼어요!</p>' : ''}${nxt ? `<p>🗺️ 다음 지역 <b>${nxt}</b>${REGIONS[nx] ? '이(가) 열렸어요. ' + REG.chief.n + '에게 말하면 떠날 수 있어요.' : '은(는) 곧 열려요.'}</p>` : ''}<p style="font-size:12px;color:#888">시험판이라 아직 게임 가방과 따로 저장돼요. 합치면 게임 가방으로 옮겨요.</p>`, [['좋아요', it[2] === 'char' ? () => penScene(it[5]) : null, 'main']]);
  } else { const got = addCoin(N.caveAgain, true); save(); modal('🏆 다시 클리어!', `<p>🪙 +${got}</p><p>${got ? '다시 깨면 소품 없이 코인만 받아요. 소품은 처음 깰 때 한 번만 줘요.' : '오늘 모을 수 있는 코인을 다 모았어요.'}</p>`, [['좋아요', null, 'main']]); }
  questHud();
}
// 선물 캐릭터(12-28 jeong): 광화문을 처음 깨면 펭귄. 스핑크스 고양이 선물(giftScene·giftSwap)은 지우지 않고 남겨 둬요(이미 받은 사람은 그대로)
async function penScene(k) {
  await loadSp(k); const g = cave.group;
  if (g && mode === 'cave') { const c = makeChar(k); c.scale.setScalar(2.2); c.position.set(0, 0, -5.5); c.rotation.y = 0; g.add(c); cave.gift = c;
    const ring = new W3.Mesh(new W3.RingGeometry(1.2, 1.6, 40), new W3.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.8, side: W3.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.set(0, 0.05, -5.5); g.add(ring);
    cave.fx.push(t => { c.rotation.y = Math.sin(t * 1.2) * 0.5; c.position.y = Math.abs(Math.sin(t * 3)) * 0.25; ring.scale.setScalar(1 + Math.sin(t * 4) * 0.12); ring.material.opacity = 0.55 + Math.sin(t * 4) * 0.25; }); }
  const K = SKL[k], has = S.party.includes(k);
  modal('🎁 선물 캐릭터를 받았어요!', `<p>${SP[k][1]} <b>${SP[k][0]}</b> · 성질 ${SP[k][2]}</p><p><b>${K[0]}</b> · <b>${K[1]}</b></p><p>🎉 일곱 지역을 모두 깼어요!</p><p>${has ? SP[k][0] + '은(는) 이미 함께 모험하고 있어요.' : '대표 3마리에 넣어 함께 모험할 수 있어요. 나중에 촌장님께 말해도 데려갈 수 있어요.'}</p><p style="font-size:12px;color:#888">시험판이라 이 폰에만 저장돼요. 퀴즈게임 계정의 펭귄은 게임에 합칠 때 열어요.</p>`, has ? [['좋아요', null, 'main']] : [['대표로 데려가기', () => charSwap(k), 'go'], ['나중에', null]]);
}
function charSwap(k) {
  if (S.party.includes(k)) return;
  if (S.party.length < 3) { S.party.push(k); me.act = 0; save(); toast(SP[k][0] + '을(를) 빈칸에 넣었어요', 1.4); if (mode === 'cave') caveExit(); travel(S.reg); return; } // 빈칸이 있으면 바로 넣어요
  modal(SP[k][1] + ' 누구 대신 데려갈까요?', '<p>' + SP[k][0] + '와(과) 자리를 바꿀 대표를 골라요.</p>', S.party.map((q, i) => [SP[q][1] + ' ' + SP[q][0], () => { S.party[i] = k; me.act = 0; save(); if (mode === 'cave') caveExit(); travel(S.reg); }]).concat([['그만두기', null]]));
}
// (예전) 광화문 스핑크스 방을 처음 깨면 스핑크스 고양이를 받았어요. 이 폰에만 저장(S.gift), 계정 저장은 게임에 합칠 때
async function giftScene() {
  if (S.gift) return; S.gift = 1; save();
  await loadSp('sphinx'); const g = cave.group;
  if (g && mode === 'cave') { const c = makeChar('sphinx'); c.scale.setScalar(2.2); c.position.set(0, 0, -5.5); c.rotation.y = 0; g.add(c); cave.gift = c;
    const ring = new W3.Mesh(new W3.RingGeometry(1.2, 1.6, 40), new W3.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.8, side: W3.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.set(0, 0.05, -5.5); g.add(ring);
    cave.fx.push(t => { c.rotation.y = Math.sin(t * 1.2) * 0.5; c.position.y = Math.abs(Math.sin(t * 3)) * 0.25; ring.scale.setScalar(1 + Math.sin(t * 4) * 0.12); ring.material.opacity = 0.55 + Math.sin(t * 4) * 0.25; }); }
  const K = SKL.sphinx;
  modal('🎁 선물 캐릭터를 받았어요!', `<p>🦁 <b>스핑크스 고양이</b> · 성질 재주</p><p><b>${K[0]}</b>: 앞 1칸 밀기 (0.5초마다, 마나 5)<br><b>${K[1]}</b>: 앞 3칸 2초 묶기 (0.5초마다, 마나 25)</p><p>대표 3마리에 넣어 함께 모험할 수 있어요. 나중에 촌장님께 말해도 데려갈 수 있어요.</p><p style="font-size:12px;color:#888">시험판이라 이 폰에만 저장돼요.</p>`, [['대표로 데려가기', giftSwap, 'go'], ['나중에', null]]);
}
function wearOn(id) { const G = gearOf(id); if (!G) return; const F = gearFile(G); if (window.OXProps && !OXProps.geo(F)) { OXProps.load(F).then(() => wearOn(id)).catch(() => null); return; } // 보상 소품 파일은 받을 때 읽어요(12-28 폰 무게)
  const P = window.OXProps && OXProps.make(F), on = (P && P.info.gear && P.info.gear[G.node] && P.info.gear[G.node].on) || GEAR_ON[G.node] || G.node; S.wear = S.wear || {}; S.wear[on] = id; save(); buildMe(); }
function giftSwap() { // 대표 3마리 중 누구와 바꿀지 고르면 저장하고 다시 읽어요
  if (!S.gift || S.party.includes('sphinx')) return;
  if (S.party.length < 3) { S.party.push('sphinx'); me.act = 0; save(); if (mode === 'cave') caveExit(); travel(S.reg); return; }
  modal('🦁 누구 대신 데려갈까요?', '<p>스핑크스 고양이와 자리를 바꿀 대표를 골라요.</p>', S.party.map((k, i) => [SP[k][1] + ' ' + SP[k][0], () => { S.party[i] = 'sphinx'; me.act = 0; save(); if (mode === 'cave') caveExit(); travel(S.reg); }]).concat([['그만두기', null]]));
}
function itemIc(it) { if (it[2] === 'char') return it[5] === 'penguin' ? '<img src="art/clear/penguin.webp?v=2" alt="" style="width:64px;height:64px">' : `<i class="itI" style="font-size:46px;font-style:normal;line-height:64px;text-align:center">${SP[it[5]][1]}</i>`; if (it[2] === 'gear') { const G = gearOf(it[0]); if (G && GEAR_IMG[G.dir + ':' + G.node]) return `<img src="${GEAR_IMG[G.dir + ':' + G.node]}" alt="" style="width:64px;height:64px">`; return `<i class="itI" style="font-size:46px;font-style:normal;line-height:64px;text-align:center">${GEAR_IC[G && G.node] || '🎁'}</i>`; } const rows = Math.ceil(it[4] / 8), c = it[3] % 8, r = Math.floor(it[3] / 8); return `<i class="itI" style="background-image:url('${ROOT}${it[2]}');background-size:800% ${rows * 100}%;background-position:${c / 7 * 100}% ${rows > 1 ? r / (rows - 1) * 100 : 0}%"></i>`; }
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- 한 프레임 ----------
function step(dt) {
  dt = Math.min(dt, 0.1); const rdt = dt; if (hitStop > 0) { hitStop -= dt; dt *= 0.06; } // 맞는 순간 아주 짧게 멈춰요
  if (HITQ.length || HFX.length) hfxStep(rdt, dt);
  chargeStep(rdt); if (APX.length) apStep(dt);
  popStep(dt); miniDraw(dt); fadeStep(dt); navStep(dt);
  if (tut.on && TUT[tut.i].ev === 'move' && Math.hypot(me.x - tut.x, me.z - tut.z) > 2.5) tutEv('move');
  if (!me.bar && scene) { me.bar = hpBar(1.0); scene.add(me.bar); me.mbar = hpBar(1.0); me.mbar.scale.y *= 0.7; scene.add(me.mbar); }
  if (me.bar && !me.nm && scene && qiName()) { me.nm = nameTag(qiName()); scene.add(me.nm); } if (me.nm) { me.nm.visible = !!(me.bar && me.bar.visible); if (me.bar) me.nm.position.set(me.bar.position.x, 0.1, me.bar.position.z + 0.34); }
  if (me.bar && me.grp) { me.bar.visible = me.grp.visible && !!curK(); me.bar.position.set(me.grp.position.x, 0.1, me.grp.position.z + 0.8 * (mode === 'cave' ? (cave.big || 1) : 1)); me.bar.userData.set((me.hp[me.act] || 0) / HPM, '#fa5252'); if (me.mbar) { me.mbar.visible = me.bar.visible; me.mbar.position.copy(me.bar.position); me.mbar.position.z += 0.17; me.mbar.userData.set(curMp() / MPM, '#339af0'); } }
  if (me.mp) for (let i = 0; i < me.mp.length; i++) me.mp[i] = Math.min(MPM, (me.mp[i] || 0) + MP.regen * dt); if (potCd > 0) { potCd -= dt; if (potCd <= 0) potHud(); } dropsStep(dt); hudMp();
  me.aCd = Math.max(0, me.aCd - dt); me.bCd = Math.max(0, me.bCd - dt); me.jCd = Math.max(0, (me.jCd || 0) - dt); me.under = Math.max(0, (me.under || 0) - dt); me.shell = Math.max(0, (me.shell || 0) - dt);
  if (me.rideT > 0) { me.rideT -= dt; const rc = me.rideC; if (!rc || rc.dead || me.rideT <= 0) { me.rideT = 0; me.rideC = null; } else { me.x = rc.x; me.z = rc.z; } }
  if (me.jump) { const J = me.jump; J.t += dt; const u = Math.min(1, J.t / J.d); J.y = J.y0 * (1 - u) + 4 * J.h * u * (1 - u); if (u >= 1) me.jump = null; } me.swapCd = Math.max(0, me.swapCd - dt); me.hurt = Math.max(0, me.hurt - dt);
  $('bA').classList.toggle('cd', me.aCd > 0); $('bB').classList.toggle('cd', (me.bCd > 0 || curMp() < MP.b) && !(curK() === 'mole' && me.under > 0)); $('bA').classList.toggle('weak', curMp() < MP.a); $('bJ').classList.toggle('cd', me.jCd > 0);
  if (!paused) {
    let mx = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0) + joy.x;
    let mz = (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp ? 1 : 0) + joy.z;
    const L = Math.hypot(mx, mz); if (L > 1) { mx /= L; mz /= L; }
    me.moving = L > 0.1 && !(me.shell > 0);
    if (me.moving && me.rideT > 0) { me.rideT = 0; me.rideC = null; }
    if (me.moving) {
      const sp = N.speed * (curT() === '날쌤' ? 1.2 : 1);
      let nx = me.x + mx * sp * dt, nz = me.z + mz * sp * dt;
      if (mode === 'cave') { nx = Math.max(-11, Math.min(11, nx)); nz = Math.max(-5, Math.min(9, nz)); }
      else {
        const d = Math.hypot(nx, nz); if (d > R) { nx *= R / d; nz *= R / d; }
        const bo = world.boulder; if (S.boulder < 3 && Math.hypot(nx - bo.position.x, nz - bo.position.z) < 2.4) { nx = me.x; nz = me.z; }
        if (Math.hypot(nx - GATE.x, (nz - (GATE.z - 4)) / 0.8) < 9.5) { nx = me.x; nz = me.z; } // 피라미드(동굴) 건물 속으로는 못 들어가요. 입구 앞에 서면 저절로 말걸기
        for (const sn of world.snow) if (Math.hypot(nx - sn.x, nz - sn.z) < 1.0) { nx = me.x; nz = me.z; }
        if (!airborne() && !(me.under > 0)) for (const c of world.claws) if (!c.dead && Math.hypot(nx - c.x, nz - c.z) < 1.1 && Math.hypot(nx - c.x, nz - c.z) < Math.hypot(me.x - c.x, me.z - c.z)) { nx = me.x; nz = me.z; }
      }
      me.x = nx; me.z = nz; me.ry = Math.atan2(mx, mz);
    }
    if (me.kb && mode === 'field') meShove(dt);
    if (mode === 'field') fieldStep(dt); else caveStep(dt);
  }
  me.t += dt * (me.moving ? 1 : 0);
  if (me.grp) {
    me.grp.position.set(me.x, me.moving ? Math.abs(Math.sin(me.t * 11)) * 0.14 : 0, me.z);
    if (me.recoil > 0) { me.recoil -= dt; const [rx, rz] = fwd(), o = Math.sin(Math.max(0, me.recoil) / 0.2 * Math.PI) * 0.22; me.grp.position.x -= rx * o; me.grp.position.z -= rz * o; }
    if (me.hitT > 0 || me.hitOn) { me.hitT = (me.hitT || 0) - dt; me.hitOn = me.hitT > 0; flashMats(me.grp, me.hitOn ? 0.9 * Math.min(1, me.hitT / 0.15) : 0, RED); } // 내가 맞으면 빨갛게 번쩍
    const ms = me.grp.userData.ms;
    if (ms && ms.gait) { me.grp.position.y = 0; ms.bones.forEach(b => b.quaternion.identity()); me.rx = me.x; me.rz = me.z; ms.root.rotation.y = me.ry; OXWalk.track(me, ms, dt, me.moving); ms.root.rotation.y = 0; me.alive = true; me.id = 0; animRig(me, ms, dt, performance.now(), false); OXWalk.pose(me, ms, dt, performance.now(), me.lunge > 0 || me.kickT > 0 || me.spitT > 0 || !!me.jump); }
    else if (ms && ms.snk) { me.grp.position.y = 0; me.alive = true; me.ride = -1; ms.walk = me.moving ? 1 : 0; me.grp.rotation.y = me.ry; me.grp.updateMatrix(); OXSnake.crawl(me, ms, dt); me.id = 0; animRig(me, ms, dt, performance.now(), false); const hb = ms.bones[1]; hb.position.y = hb.userData.y0 / (ms.snk.kc || 1); }
    else if (ms) me.grp.position.y = 0;
    if (me.jump) me.grp.position.y += me.jump.y || 0; if (me.rideT > 0) me.grp.position.y += 0.55;
    me.grp.visible = !(me.under > 0) || mode !== 'field'; if (me.bar) me.bar.visible = me.bar.visible && me.grp.visible;
    if (me.under > 0 && mode === 'field') { if (!me.mound) { me.mound = new W3.Mesh(new W3.SphereGeometry(0.6, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), new W3.MeshLambertMaterial({ color: 0x9c7a4c })); me.mound.scale.y = 0.45; scene.add(me.mound); } me.mound.visible = true; me.mound.position.set(me.x, 0, me.z); } else if (me.mound) me.mound.visible = false;
    if (!me.shellM && scene) { me.shellM = new W3.Mesh(new W3.SphereGeometry(0.75, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), new W3.MeshLambertMaterial({ color: 0x5c940d })); me.shellM.scale.y = 0.75; scene.add(me.shellM); }
    if (me.shellM) { me.shellM.visible = me.shell > 0 && mode === 'field'; if (me.shell > 0) me.shellM.position.set(me.x, 0.02, me.z); }
    me.grp.rotation.y = me.ry; me.grp.rotation.z = ms && (ms.gait || ms.snk) ? 0 : me.moving ? Math.sin(me.t * (ms ? 9 : 11)) * (ms ? 0.09 : 0.05) : 0; me.grp.scale.setScalar((mode === 'cave' ? (cave.big || 1) : 1) * (me.shell > 0 && mode === 'field' ? 0.45 : 1));
    me.grp.visible = !(me.hurt > 0 && Math.floor(me.hurt * 12) % 2);
    if (me.kickT > 0) me.kickT -= dt; if (me.spitT > 0) me.spitT -= dt;
    if (me.lunge > 0) { me.lunge -= dt; me.grp.position.x += Math.sin(me.ry) * 0.35; me.grp.position.z += Math.cos(me.ry) * 0.35; }
  }
  if (cam) {
    const port = innerWidth < innerHeight;
    if (mode === 'cave') { const cp = port ? [0, 10.5, 19] : [0, 9, 15]; cam.position.lerp(new W3.Vector3(cp[0], cp[1], cp[2]), Math.min(1, dt * 6)); cam.lookAt(0, port ? 3.1 : 2.2, port ? -3 : -4); }
    else { // 12-27: 캐릭터가 폰 세로 화면 높이의 6분의 1쯤 보이게 가까이·조금 낮게. 두 손가락·휠로 0.6~1.8배
      const gd = Math.hypot(me.x - GATE.x, me.z - GATE.z); camGate += ((gd < 16 ? 2.1 : 1) - camGate) * Math.min(1, dt * 3); // 동굴 앞에서는 입구가 한눈에 보이게 멀리
      const tx = me.x + Math.max(-1.2, Math.min(1.2, (GATE.x - me.x) * (camGate - 1) * 0.6)) * (port ? 0.6 : 1), tz = me.z, k = zoom * camGate * (port ? 1 : 1.15); cam.position.sub(camShake); cam.position.lerp(new W3.Vector3(tx, 4.4 * k, tz + 6.6 * k), Math.min(1, rdt * 6)); cam.lookAt(tx, 0.9, tz - 1 - (camGate - 1) * 4); camShake.set(0, 0, 0); if (shakeT > 0) { shakeT -= rdt; const a = shakeA * Math.max(0, shakeT / 0.2); camShake.set((Math.random() - 0.5) * 2 * a, (Math.random() - 0.5) * 2 * a, 0); cam.position.add(camShake); } }
  }
}
const npcIn = {};
function npcAuto() { // NPC 근처에만 가도 말걸기가 저절로 떠요. 한 번 뜬 뒤에는 멀어졌다 다시 와야 또 떠요
  if (paused || mode !== 'field') return;
  const E = { x: GATE.x, z: GATE.z + 4.4 }, L = [['chief', CHIEF, 2.1, chiefTalk], ['shop', SHOP, 2.1, shopTalk], ['board', BOARD, 2.1, boardTalk], ['gate', E, 2.8, gateTry]];
  for (const [k, p, r, f] of L) { const d = Math.hypot(p.x - me.x, p.z - me.z); if (d < r && !npcIn[k]) { npcIn[k] = 1; f(); return; } if (d > r + 1.5) npcIn[k] = 0; }
}
function fieldStep(dt) {
  npcAuto();
  const T = clock ? clock.elapsedTime : 0;
  if (world.sign) { world.sign.position.y = 2.6 + Math.sin(T * 3) * 0.15; world.sign.visible = !S.qa || qDone() || S.qi >= 3; }
  const bo = world.boulder, bx = BOULDER0.x + (S.boulder >= 3 ? 7 : S.boulder * 1.2);
  const ox = bo.position.x; bo.position.x += (bx - bo.position.x) * Math.min(1, dt * 4); if (!bo.userData.dir && !bo.userData.slide) bo.rotation.z -= (bo.position.x - ox) / 2;
  if (world.cave && window.OXRpg) { const want = doorOK() && Math.abs(bo.position.x - bx) < 0.6 ? 1 : 0; if (world.doorU !== want) { world.doorU = want ? Math.min(1, world.doorU + dt * 0.9) : 0; OXRpg.door(world.cave, world.doorU); } } // 바위가 다 비켜나면 돌문이 1초쯤 걸려 열려요
  if (world.mgate) { const M = world.mgate, want = doorOK() && Math.abs(bo.position.x - bx) < 0.6 ? 1 : 0; mgateSet(want ? Math.min(1, Math.max(0, M.u) + dt * 0.9) : 0); } // 입구 모델: 길막이가 다 비켜나면 문이 1초쯤 걸려 열려요
  if (world.domeDoor) { const d = world.domeDoor, want = doorOK() && Math.abs(bo.position.x - bx) < 0.6 ? 1 : 0, u = (d.userData.u || 0) + (want - (d.userData.u || 0)) * Math.min(1, dt * 2); d.userData.u = u; if (d.userData.box) { d.position.y = 2.0 - 4.1 * u; } else if (d.userData.y0 != null) { d.scale.y = Math.max(0.001, 1 - u); d.position.y = 5.3 * u; } else { d.position.y = 2.1 + 4.4 * u; d.material.opacity = 0.85 - u * 0.5; } } // 문이 위로 말려 올라가며 열려요
  if (me.grp) blinkMs(me.grp.userData.ms, T, 0); for (const key of ['chief', 'keeper', 'client']) if (world[key] && world[key].userData.ms) blinkMs(world[key].userData.ms, T, key.length);
  if (world.npcs) for (const n of world.npcs) { const o = { t: T, talk: Math.hypot(n.q.position.x - me.x, n.q.position.z - me.z) < 3.5 ? 1 : 0, seed: n.seed }; if (n.folk) OXFolk.one(n.p, n.folk, o); else OXNpc.npc(n.p, o); }
  if (FXS.length) fxTick(dt);
  holeStep(dt); keyStep(dt);
  if (world.rotors) for (const r of world.rotors) r.rotation.y += dt * 22;
  if (world.lod) for (const q of world.lod) { const P = q.parent ? q.getWorldPosition(LOD_V) : q.position; q.visible = Math.hypot(P.x - me.x, P.z - me.z) < LOD_D; } // 멀리 있는 마을 사람·상점·대장은 안 그려요(12-28 폰 무게)
  if (world.lantern) world.lantern.rotation.z = Math.sin(T * 1.7) * 0.12;
  if (world.bubbles) { const a = world.bubbles.attributes.position.array; for (let k = 1; k < a.length; k += 3) { a[k] += dt * 0.9; if (a[k] > 12) a[k] = 0; } world.bubbles.attributes.position.needsUpdate = true; }
  if (world.fire) world.fire.scale.set(1, 1 + Math.sin(T * 13) * 0.15 + Math.sin(T * 7.7) * 0.1, 1);
  if (world.props) for (const q of world.props) if (q.userData.hover) { q.position.y = 2.6 + Math.sin(T * 2) * 0.25; q.rotation.y += dt * 0.6; }
  if (world.gateClosed) world.gateClosed.visible = !doorOK(); if (world.gateOpen) world.gateOpen.visible = doorOK();
  for (const s of world.shells) {
    if (s.gone > 0) { s.gone -= dt; if (s.gone <= 0) placePick(s); continue; }
    if (!s.m.userData.dir) s.m.rotation.y += dt;
    if (Math.hypot(s.x - me.x, s.z - me.z) < 1.2) {
      s.gone = N.shellRespawn; s.m.visible = false; S.bag[s.k]++;
      if (S.bd.cur && S.bd.cur.k === 'pick') S.bd.n++;
      save(); hud(); questHud(); toast(PICK_I[s.k] + ' ' + PICK[s.k][0] + '을(를) 주웠어요', 0.8);
    }
  }
  for (const sn of world.snow) if (sn.fuse) { const u = 1 - Math.max(0, sn.t) / SNOW_FUSE; sn.m.scale.setScalar(1 + u * 0.28 + (sn.t < 1 ? Math.sin(sn.t * 40) * 0.04 : 0)); if (sn.wm) sn.wm.emissive.setHex(sn.t < 1 && Math.sin(sn.t * 30) > 0 ? 0xff3b3b : sn.t < 2 && Math.sin(sn.t * 14) > 0.6 ? 0x5a2020 : 0x000000); if (sn.t - dt <= 0) snowBoom(sn); }
  for (const L of [world.pee, world.snow]) for (let i = L.length - 1; i >= 0; i--) { L[i].t -= dt; if (L[i].t <= 0) { world.group.remove(L[i].m); L.splice(i, 1); } }
  for (const c of world.claws) {
    if (c.dead > 0) { if (c.bd) c.bd.sp.visible = false; if (c.tag) c.tag.visible = false; c.dead -= dt; if (c.dead <= 0) { c.dead = 0; c.hp = c.max; c.x = c.hx; c.z = c.hz; c.m.visible = true; } continue; }
    { const on = c.stun > 0 || c.sil > 0 || c.lure > 0; if (on) c.ccOn = 1; else if (c.ccOn) { c.ccOn = 0; c.imm = c.K.boss ? 3 : 1.5; } if (c.imm > 0) c.imm -= dt; }
    if (c.frz > 0) { c.frz -= dt; if (c.frz <= 0) { c.frz = 0; if (c.K.boss) c.frzImm = FRZ.bossImm; } } else if (c.frzImm > 0) c.frzImm -= dt; frzMesh(c);
    c.cd = Math.max(0, c.cd - dt); if (c.cd2 > 0) c.cd2 -= dt; c.flash = Math.max(0, c.flash - dt); if (c.hitT > 0) c.hitT -= dt; if (c.wf > 0) { c.wf -= dt; }  for (const q of ['sil', 'slow', 'poi', 'lure', 'fear']) if (c[q] > 0) c[q] = Math.max(0, c[q] - dt);
    if (c.poi > 0) { c.poiT = (c.poiT || 0) + dt; if (c.poiT >= 1) { c.poiT -= 1; hitC.noF = 1; hitC(c, DMG_B.poiTick, 0, null, true); hitC.noF = 0; if (c.dead) continue; } } // 독: 1초마다 조금씩
    for (const pd of world.pee) if (pd.t > 0 && !c.kb && Math.hypot(pd.x - c.x, pd.z - c.z) < 0.9) { pd.t = 0; const a = c.m.rotation.y; hitC(c, 1, 2.6, [Math.sin(a), Math.cos(a)]); cc(c, 'stun', 0.6); popWord(c.x, 2.1, c.z, '미끌!'); }
    if (c.dead) continue;
    if (c.lure > 0) { const [fx, fz] = fwd(), tx = me.x - fx * 1.3, tz = me.z - fz * 1.3, L = Math.hypot(tx - c.x, tz - c.z); if (L > 0.1) { const v = Math.min(L, 6 * dt); c.x += (tx - c.x) / L * v; c.z += (tz - c.z) / L * v; c.m.rotation.y = Math.atan2(me.x - c.x, me.z - c.z); } }
    else if (c.kb) { const kv = 2 * Math.max(0, c.kb.t) / 0.25 * dt / 0.25; c.x += c.kb.x * kv; c.z += c.kb.z * kv; c.kb.t -= dt; if (c.kb.t <= 0) c.kb = null; }
    else if (c.stun > 0) c.stun -= dt;
    else if (c.frz > 0) c.moving = false; // 01-02 jeong: 내 공격에 맞으면 1초 얼어요
    else if (c.atk) { c.moving = !!c.dash; apRun(c, dt); }
    else {
      const d = Math.hypot(me.x - c.x, me.z - c.z);
      let tx = c.tx, tz = c.tz;
      const boss = c.K.boss, far = (boss && Math.hypot(me.x - c.hx, me.z - c.hz) > 8) || Math.hypot(me.x - SAFE.x, me.z - SAFE.z) < SAFE.r + 0.5; // 대장은 제자리(길막이 앞)를 지켜요
      if (d < 7 && !far) { tx = me.x; tz = me.z; }
      else if (boss || far) { tx = c.hx; tz = c.hz; }
      else { c.wt -= dt; if (c.wt <= 0) { c.wt = rnd(2, 4); c.tx = c.hx + rnd(-4, 4); c.tz = c.hz + rnd(-4, 4); } }
      const dx = tx - c.x, dz = tz - c.z, L = Math.hypot(dx, dz);
      c.moving = L > c.rad + 0.05; if (c.moving) { const sp = (d < 7 ? 2.6 : 1.2) * (c.K.spd || 1) * (c.K.boss ? 0.8 : 1) * (c.slow > 0 || c.poi > 0 ? 0.5 : 1); c.x += dx / L * sp * dt; c.z += dz / L * sp * dt; c.m.rotation.y = Math.atan2(dx, dz); faceArt(c.m, c.m.rotation.y); }
      if (c.cd <= 0 && !(c.sil > 0) && !far && d < 9.5 && Math.hypot(me.x - SAFE.x, me.z - SAFE.z) >= SAFE.r) apStart(c, d); // 공격 5가지(아래 ATK)
    }
    // 겹치지 않게: 꽃게끼리, 꽃게와 나, 눈사람
    for (const o of world.claws) if (o !== c && !o.dead) { const dx = c.x - o.x, dz = c.z - o.z, d = Math.hypot(dx, dz), rr = Math.max(c.rad, o.rad); if (d < rr && d > 1e-4) { const p = (rr - d) / 2; c.x += dx / d * p; c.z += dz / d * p; o.x -= dx / d * p; o.z -= dz / d * p; } }
    if (!airborne() && !(me.under > 0) && !(me.rideC === c)) { const dx = c.x - me.x, dz = c.z - me.z, d = Math.hypot(dx, dz) || 1e-4; const rr = c.rad + 0.05; if (d < rr) { c.x = me.x + dx / d * rr; c.z = me.z + dz / d * rr; } }
    for (const sn of world.snow) { const dx = c.x - sn.x, dz = c.z - sn.z, d = Math.hypot(dx, dz) || 1e-4; if (d < 1.1) { c.x = sn.x + dx / d * 1.1; c.z = sn.z + dz / d * 1.1; } }
    if (Math.hypot(c.x - GATE.x, (c.z - (GATE.z - 4)) / 0.8) < 9.8) { const a = Math.atan2((c.z - (GATE.z - 4)) / 0.8, c.x - GATE.x); c.x = GATE.x + Math.cos(a) * 9.8; c.z = GATE.z - 4 + Math.sin(a) * 9.8 * 0.8; }
    { const dx = c.x - SAFE.x, dz = c.z - SAFE.z, d = Math.hypot(dx, dz) || 1e-4, rr = SAFE.r + c.rad; if (d < rr) { c.x = SAFE.x + dx / d * rr; c.z = SAFE.z + dz / d * rr; } }
    if (c.K.fly) { const dx = c.x - me.x, dz = c.z - me.z, d = Math.hypot(dx, dz) || 1e-4; if (d < 1.7) { c.x = me.x + dx / d * 1.7; c.z = me.z + dz / d * 1.7; } if (d < 3 && c.z > me.z - 0.6) c.z -= Math.min(c.z - (me.z - 0.6), 4 * dt); } // 날아다니는 몬스터는 카메라와 나 사이로 오지 않고 내 앞쪽에 떠 있어요
    badge(c);
    const r = Math.hypot(c.x, c.z); if (r > R) { c.x *= R / r; c.z *= R / r; }
    c.m.position.set(c.x, c.stun > 0 ? 0.05 : Math.abs(Math.sin(T * 8 + c.hx)) * 0.06, c.z); monAnim(c, T, c.hx); if (c.tag) { c.tag.visible = true; c.tag.position.set(c.x, (c.m.userData.s0 || 1) * 3.4, c.z); }
    c.m.rotation.z = c.stun > 0 ? Math.sin(T * 20) * 0.2 : c.atk && !c.dash ? Math.sin(T * 38) * 0.07 : 0; // 공격 예고 동안 몸을 부르르 떨어요
    { const s0 = c.m.userData.s0 || (c.m.userData.s0 = c.m.scale.x), [sx, sy] = squash(c); c.sq = [sx, sy]; c.m.scale.set(s0 * sx, s0 * sy, s0 * sx); if (c.inst < 0 && (c.wf > 0 || c.wfOn)) { c.wfOn = c.wf > 0; flashMats(c.m, c.wf > 0 ? 0.85 : 0); } }
  }
  if (world.herds) { for (const look in world.herds) { const W = world.herds[look]; world.claws.forEach(c => { if (c.herd !== look) return; const d = Math.hypot(me.x - c.x, me.z - c.z); c.dist = (c.dist || 0) + Math.hypot(c.x - (c.px ?? c.x), c.z - (c.pz ?? c.z)); c.px = c.x; c.pz = c.z; W.H.set(c.inst, { hide: c.dead > 0, x: c.x, y: W.y + (c.K.fly ? Math.sin(T * 2 + c.hx) * 0.12 : 0), z: c.z, ry: c.m.rotation.y, s: W.s, sx: (c.sq || [1, 1])[0], sy: (c.sq || [1, 1])[1], fl: c.wf > 0 ? 0.85 : 0, t: T + c.inst, walk: c.stun > 0 || c.kb || c.frz > 0 ? 0 : c.moving ? 1 : 0.2, dist: c.dist, hit: c.stun > 0 || c.frz > 0 ? 0 : c.atk ? 0.9 : c.cd > 1.2 ? (c.K.boss ? 0.5 + Math.min(1, (1.8 - c.cd) / 0.6) * 0.5 : 1) : d < (c.K.boss ? 3.6 : 2.2) ? (c.K.boss ? 0.5 : 0.4) : 0, claw: c.stun > 0 ? 0 : d < 3 ? 1 : 0.2, snap: c.cd > 1.2 ? 1 : 0, sting: c.cd > 1.2 ? Math.sin((c.cd - 1.2) / 0.3 * Math.PI) : 0 }); }); W.H.commit(); } }
  if (world.crabs) { world.claws.forEach(c => { if (c.inst < 0 || c.herd) return; const i = c.inst, d = Math.hypot(me.x - c.x, me.z - c.z); world.crabs.set(i, { hide: c.dead > 0, x: c.x, y: 0, z: c.z, ry: c.m.rotation.y + Math.PI / 2, s: 1.25 * (c.sq || [1, 1])[0], t: T + i, walk: c.stun > 0 || c.kb ? 0 : c.moving ? 1 : 0, claw: c.stun > 0 ? 0 : d < 3 ? 1 : 0.2, snap: c.cd > 1.2 ? 1 : 0 }); }); world.crabs.commit(); }
  for (const c of world.claws) { const b = c.bar; if (!b) continue; c.shown = Math.max(0, c.shown - dt); const d = Math.hypot(me.x - c.x, me.z - c.z); b.visible = !c.dead && (c.shown > 0 || d < 6 || c.hp < c.max); if (b.visible) { const lo = !c.K.boss && !c.K.fly && d < 3 && c.z > me.z - 0.3; b.position.set(c.x, c.K.boss || c.K.fly || lo ? 0.12 : 1.45, c.z + (c.K.boss ? 1.6 : lo ? c.rad * 0.6 : 0)); b.userData.set(c.hp / c.max, '#ff6b6b'); } }
  if (world.sea) world.sea.position.z = 92 + Math.sin(T * 0.8) * 0.6;
}

// ---------- 화면 글자 ----------
let toastT = 0;
function toast(h, t = 1.6) { const m = $('msg'); m.innerHTML = h; m.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => m.classList.remove('on'), t * 1000); }
function hud() {
  $('coin').textContent = S.coins.toLocaleString(); $('shell').textContent = bagN();
  const h = me.hp[me.act] || 0, f = h / HPM;
  $('hearts').innerHTML = (curK() ? SP[curK()][1] + ' ' : '') + `<span class="bars"><i class="hpb"><i style="width:${Math.round(f * 100)}%;background:#fa5252"></i></i><i class="hpb mpb"><i id="mpI" style="background:#339af0"></i></i></span> <b>${h}</b>`; hudMp(true); potHud();
}
let mpW = -1; function hudMp(force) { const el = $('mpI'); if (!el) return; const w = Math.round(curMp() / MPM * 100); if (w !== mpW || force) { mpW = w; el.style.width = w + '%'; } }
function skLabels() { const K = SKL[curK()]; if (!K) return; $('bA').textContent = K[0]; $('bB').textContent = K[1]; }
function party() {
  skLabels();
  const P = $('party'); P.innerHTML = '';
  S.party.forEach((k, i) => { const d = document.createElement('div'); d.className = 'pc' + (i === me.act ? ' on' : '') + (me.hp[i] <= 0 ? ' ko' : ''); d.innerHTML = `<span class="ty">${SP[k][2]}</span>${SP[k][1]}<small>${i + 1} ${SP[k][0]}</small>`; d.onpointerdown = e => { e.preventDefault(); swapTo(i); }; P.appendChild(d); });
}

// ---------- 시작: 3마리 고르기 ----------
// 01-02 jeong: 로비에서 모험에 들어갈 때마다 데려갈 캐릭터를 3마리까지 골라요. 퀴즈 게임에서 가진 캐릭터(+모험 선물)만, 모자라면 빈칸
const ownSet = () => { const o = new Set((QI.own || []).filter(k => SP[k] && k !== 'sphinx')); if (!o.size) return null; if (S.giftPen) o.add('penguin'); if (S.gift) o.add('sphinx'); if (QI.rep && SP[QI.rep]) o.add(QI.rep); return o; }; // null: 퀴즈 기록이 없는 폰(예전처럼 모두)
const partyOk = () => { const o = ownSet(); return S.party.length >= 1 && S.party.length <= 3 && S.party.every(k => SP[k] && (!o || o.has(k))); };
function pickScreen() {
  const G = $('pickG'), own = ownSet(), canUse = k => own ? own.has(k) : (k !== 'sphinx' || S.gift) && (k !== 'penguin' || S.giftPen), rep = QI.rep;
  const sel = S.party.slice(0, 3).filter(k => SP[k] && canUse(k)); G.innerHTML = '';
  if (!sel.length && rep && SP[rep] && canUse(rep)) sel.push(rep); if (!sel.length && own) sel.push([...own][0]);
  const mine = k => k === rep ? '<i class="mine rep">⭐ 대표</i>' : (QI.own || []).includes(k) ? '<i class="mine">내 캐릭터</i>' : ''; { const h = $('pickHi'); if (h) h.textContent = qiName() ? qiName() + '님, ' : ''; }
  const go = $('pickGo'), cards = {}, slots = () => { $('pickSlots').innerHTML = [0, 1, 2].map(i => sel[i] ? `<div class="sl" data-i="${i}"><b>${i + 1}</b>${SP[sel[i]][1]}<small>${SP[sel[i]][0]}</small></div>` : `<div class="sl empty"><b style="color:#b3a8d1">${i + 1}</b>빈칸</div>`).join(''); };
  const upd = () => { go.disabled = sel.length < 1; go.textContent = `모험 시작 (${sel.length}/3)`; slots(); for (const k in cards) cards[k].classList.toggle('sel', sel.includes(k)); };
  $('pickSlots').onclick = e => { const b = e.target.closest && e.target.closest('.sl[data-i]'); if (!b) return; sel.splice(+b.dataset.i, 1); upd(); }; // 칸을 누르면 빼요
  const n = own ? own.size : 0, O = $('pickOwn'); O.classList.toggle('hide', !own); if (own) O.textContent = n < 3 ? `가진 캐릭터가 ${n}마리라 남는 칸은 빈칸이에요. 캐릭터는 퀴즈 게임 상점에서 살 수 있어요.` : '가진 캐릭터 중에서 골라요. 다른 캐릭터는 퀴즈 게임 상점에서 살 수 있어요.';
  for (const k in SP) {
    if (own && !own.has(k)) continue;
    if (k === 'sphinx' && !S.gift) continue;
    if (!own && k === 'penguin' && !S.giftPen && !sel.includes(k)) { const b = document.createElement('div'); b.className = 'sp lock'; b.innerHTML = `${SP[k][1]}<small>${SP[k][0]}</small><em>🔒 광화문 선물</em>`; b.onclick = () => toast('펭귄은 마지막 광화문을 깨면 받아요', 1.6); G.appendChild(b); continue; }
    const b = document.createElement('div'); b.className = 'sp' + (sel.includes(k) ? ' sel' : ''); b.innerHTML = `${mine(k)}${SP[k][1]}<small>${SP[k][0]}</small><em>${SP[k][2]}</em>`; cards[k] = b;
    b.onclick = () => { const i = sel.indexOf(k); if (i >= 0) sel.splice(i, 1); else if (sel.length < 3) sel.push(k); else toast('3마리까지예요. 위 칸을 눌러 빼고 골라요', 1.4); upd(); };
    G.appendChild(b);
  }
  upd(); $('mPick').classList.remove('hide');
  go.onclick = async () => { if (!sel.length) return; const same = sel.join() === S.party.join(); S.party = sel.slice(); save(); $('mPick').classList.add('hide'); if (mode === 'field' && !same) { travel(S.reg); return; } if (mode !== 'field') await start(); };
}
// ---------- 튜토리얼: 3마리를 고른 직후 한 번. 건너뛰기는 늘 보여요. ❓로 다시 볼 수 있어요 ----------
const skN = i => { const K = SKL[curK()]; return K ? K[i] : ''; };
const TUT = [
  { t: () => '안녕하세요! 해변 모험을 시작하기 전에 하나씩 직접 해 봐요. 왼쪽 아래 <b>조이스틱</b>을 밀어 걸어 보세요. (PC는 방향키)', el: 'joy', ev: 'move' },
  { t: () => '오른쪽 아래 첫째 버튼은 <b>' + skN(0) + '</b>(기술1)이에요. 퀴즈게임의 기술 그대로, 캐릭터마다 달라요. 눌러 보세요. 꽃게를 맞히면 머리 위에 데미지 숫자가 떠요. (PC는 Q)', el: 'bA', ev: 'A' },
  { t: () => '둘째 버튼은 <b>' + skN(1) + '</b>(기술2)예요. 꽃게를 마비·침묵시키거나 몸을 지켜요. 눌러 보세요. (PC는 W)', el: 'bB', ev: 'B' },
  { t: '파란 <b>점프</b> 버튼을 눌러 보세요. 점프하는 동안은 꽃게에게 맞지 않고, 뱁새는 2단 점프를 해요. (PC는 Space)', el: 'bJ', ev: 'J' },
  { t: '오른쪽 동그라미 <b>1·2·3</b>을 눌러 캐릭터를 바꿔요. 바꿔 보세요. 힘 → 단단 → 재주 → 날쌤 → 힘 순서로 강해요. 꽃게는 단단이라 힘 캐릭터가 2배로 세요.', el: 'party', ev: 'swap' },
  { t: '빨간 막대는 <b>체력</b>이에요. 0이 되면 기절하고 다음 캐릭터로 바뀌어요. 촌장님께 가면 다시 기운을 차려요.', el: 'hearts', ev: 'next' },
  { t: '빨간 막대 밑 파란 막대는 <b>마나</b>예요. 기술1은 마나 5, 기술2는 마나 25를 쓰고, 가만있어도 다시 차요. 마나가 모자라면 기술1은 약하게 나가고 기술2는 못 써요.', el: 'hearts', ev: 'next' },
  { t: '❤️ 체력 물약과 💙 마나 물약 버튼이에요. 누르면 바로 채워요(PC는 R·F). 몬스터를 잡으면 코인이나 물약이 떨어지고, 마을 상점에서도 살 수 있어요.', el: 'pots', ev: 'next' },
  { t: '모래밭의 조개·소라·불가사리·진주 조개는 지나가기만 해도 주워요. 마을 <b>상점</b>에서 코인으로 바꿔요.', el: null, ev: 'next' },
  { t: '오른쪽 위 <b>퀘스트 칸</b>에 할 일과 진행 수가 늘 보여요. 눌러서 자세히 보세요.', el: 'quest', ev: 'quest' },
  { t: '왼쪽 위 <b>미니맵</b>이에요. 흰 화살표가 나, 빨간 점이 꽃게, 반짝이는 별이 지금 갈 곳이에요. 바닥의 <b>금색 화살표</b>를 따라가면 그곳까지 길을 알려 줘요.', el: 'mini', ev: 'next' },
  { t: '촌장님·상점·의뢰판은 <b>가까이 가기만 해도</b> 말을 걸어요. 퀘스트를 다 하면 북쪽 <b>피라미드</b>의 바위를 밀고 입구 앞에 서요. 스핑크스 문제 5개를 맞히면 보상을 받아요.', el: null, ev: 'next' },
  { t: () => '준비 끝! 먼저 <b>' + REG.chief.n + '</b>에게 가 보세요. 다시 보고 싶으면 위쪽 ❓를 누르면 돼요.', el: null, ev: 'next', last: 1 },
];
const tut = { on: false, i: 0, x: 0, z: 0 };
function tutShow() {
  if (TUT[tut.i] && TUT[tut.i].ev === 'swap' && S.party.length < 2) tut.i++; // 1마리면 바꾸기 설명은 건너뛰어요
  document.querySelectorAll('.tutHi').forEach(e => e.classList.remove('tutHi'));
  const st = TUT[tut.i]; $('tutN').textContent = '튜토리얼 ' + (tut.i + 1) + '/' + TUT.length; $('tutT').innerHTML = typeof st.t === 'function' ? st.t() : st.t;
  $('tutNext').classList.toggle('hide', st.ev !== 'next'); $('tutNext').textContent = st.last ? '시작하기' : '다음';
  if (st.el && $(st.el)) $(st.el).classList.add('tutHi'); tut.x = me.x; tut.z = me.z;
}
function tutStart() { tut.on = true; tut.i = 0; $('tut').classList.remove('hide'); tutShow(); }
function tutEnd() { tut.on = false; $('tut').classList.add('hide'); document.querySelectorAll('.tutHi').forEach(e => e.classList.remove('tutHi')); S.tut = 1; save(); }
function tutEv(ev) { if (!tut.on) return; const st = TUT[tut.i]; if (st.ev !== ev) return; if (st.last) return tutEnd(); tut.i++; setTimeout(tutShow, ev === 'quest' ? 50 : 350); }
async function start() {
  $('load').classList.remove('hide');
  await Promise.all(S.party.map(loadSp));
  heal(); me.act = 0; buildMe(); mode = 'field'; paused = false; keySpawn();
  for (const id of ['hud', 'quest', 'party', 'joy', 'btns', 'tip', 'pots']) $(id).classList.remove('hide');
  if (matchMedia && matchMedia('(pointer:fine)').matches) $('joy').classList.add('hide');
  hud(); party(); questHud(); $('load').classList.add('hide');
  if (S.down && me.hp.length) { me.hp = me.hp.map(() => 0); hud(); party(); allDown(); } else if (!S.tut) tutStart(); else toast('📍 ' + REG.name + '<br>' + (S.qi === 0 && !S.qa ? REG.chief.i + ' ' + REG.chief.n + '에게 가서 말을 걸어 봐요' : '다시 왔어요!'), 2.6);
  if (S.retryAsk) { S.retryAsk = 0; save(); setTimeout(() => { if (mode === 'field' && !paused && doorOK()) caveAsk(); }, 1500); }
}
// 모델(glb)을 고치면 boot 안의 MV를 올려요. 폰에 예전 파일이 남지 않게 주소 뒤에 붙어요
function verTag(x) { const v = $('ver'); if (v) v.textContent = 'v' + VER + (x ? ' · ' + x : ''); }
async function boot() {
  try { await onlineInit(); } catch (e) {} // 로그인했으면 계정 기록부터
  try { clearBackfill(); } catch (e) {}
  verTag(''); setup3d(); setupTouch();
  for (const f of ['questions-v2.json', 'questions.json']) { try { const r = await fetch(ROOT + f + '?v=' + VER); if (!r.ok) continue; QB = await r.json(); if (!Array.isArray(QB)) QB = QB.q || []; if (QB.length) break; } catch (e) { QB = []; } } // 4,000문제(음악·영화 포함), 없으면 3,000문제
  // 모델 스레드가 만든 스핑크스·꽃게(rpg/models/, props.js 로 읽어요)
  if (window.OXProps) { OXProps.cfg.base = ''; const MV = VER, f0 = window.fetch.bind(window); window.fetch = (u, o) => f0(typeof u === 'string' && /^(models|common|beach|sea|cyber|crystal|jungle|desert|palace|clear)\/[\w-]+\.glb$/.test(u) ? u + '?v=' + MV : u, o); const RR = RM[S.reg], base = RR && RR.gate ? (RR.shop ? ['quest-board'] : ['shop', 'quest-board']) : ['crab-lo', 'cave', 'boulder', 'shop', 'quest-board', 'pickups']; // 그 맵에 쓰는 것만 받아요(12-28 폰 무게)
    await Promise.all(base.map(n => OXProps.load('models/' + n).catch(() => null)).concat(Object.values(S.wear || {}).map(gearOf).filter(Boolean).map(G => OXProps.load(gearFile(G)).catch(() => null))).concat(RM[S.reg] ? RM[S.reg].files.map(n => OXProps.load(RM[S.reg].dir + '/' + n).catch(() => null)) : [])); OXProps.load('models/sphinx').catch(() => null); OXProps.load('common/torch').catch(() => null); } // 스핑크스와 횃불은 동굴에서만 쓰니 뒤에서 읽어요
  const [claw, bush, tree, h1, h2, h3] = await Promise.all([RM[S.reg] && RM[S.reg].gate ? null : loadGlb('props/claw.glb'), loadGlb('props/bush.glb'), loadGlb('props/tree-pine.glb'), loadGlb('props/hill-1.glb'), loadGlb('props/hill-2.glb'), loadGlb('props/hill-3.glb'), loadSp('alpaca'), loadSp('cat')].concat(['chief', 'keeper', 'client'].map(kk => RM[S.reg] && RM[S.reg].npc && RM[S.reg].npc[kk] ? null : loadSp(REG[kk].sp))));
  buildField(claw, bush, tree, [h1, h2, h3]); lodScan();
  $('load').classList.add('hide');
  let last = performance.now();
  const loop = now => { step((now - last) / 1000); last = now; renderer.render(scene, cam); requestAnimationFrame(loop); };
  window.__rpgRender = () => renderer.render(scene, cam); window.__rpgInfo = () => ({ tri: renderer.info.render.triangles, calls: renderer.info.render.calls });
  requestAnimationFrame(loop);
  if (S.tut == null && S.party.length === 3) { S.tut = 1; save(); } // 이미 하던 사람은 튜토리얼 없이 그대로
  let noPick = 0; try { noPick = sessionStorage.getItem('rpgNoPick') === '1'; sessionStorage.removeItem('rpgNoPick'); } catch (e) {} // 블랙홀·지도로 지역을 옮겨 다시 읽을 때는 고르기 없이 이어서
  if (partyOk() && (!QH || noPick)) await start(); else pickScreen(); // 로비에서 들어오면 들어올 때마다 고르기
  window.__rpgReady = 1; try { if (window.parent !== window) window.parent.postMessage({ t: 'rpgReady' }, location.origin); } catch (e) {} // 로비 창의 '불러오는 중'을 닫아요
  if (ON.on) setTimeout(() => toast(ON.moved != null ? '이 폰의 모험 기록을 계정으로 옮겼어요' + (ON.moved ? ' 🪙 +' + ON.moved : '') : '☁️ 모험 기록과 코인을 계정에 저장해요', 2.4), 800);
}
window.__rpg = { faint, charSwap, pickScreen, get cam() { return cam; }, ATK, ATK_ORD, STG, stg, APX, apStart, apCancel, aDown, aUp, CMB, CHG, FRZ, get chg() { return chg; }, ON, api, onlineInit, addCoin, save, QI, get QH() { return QH; }, toLobby, wearQuiz, gateTry, doorOK, keySpawn, get key() { return world.key; }, shopTalk, drinkPot, buyPot, dropAt, POT, MP, get drops() { return world.drops || []; }, holeOpen, holeEnter, HOLE, mapOpen, mapClose, mapPick, regDone, get hole() { return world.hole; }, skillA, skillB, FXS, HFX, hitC, hitFx, get hitStop() { return hitStop; }, fitMeasure, wearGear, wearOn, buildMe, FIT, giftScene, giftSwap, caveWin, SAFE, REG, REGIONS, travel, regSwap, MON, BOSS, PK, nameTag, monShape, groundArt, allDown, revive, questHud, tutStart, tutEnd, ART, PICK, shopTalk, boardTalk, sellAll, get S() { return S; }, me, world, cave, step, act, talk, swapTo, get mode() { return mode; }, get paused() { return paused; }, set paused(v) { paused = v; }, N, QUESTS, chiefTalk, caveEnter, closeModal, keys, joy, CHIEF, GATE, BOARD, SHOP };
boot().catch(e => { const L = $('load'); L.classList.remove('hide'); L.textContent = '불러오다 멈췄어요: ' + (e && e.message || e); try { if (window.parent !== window) window.parent.postMessage({ t: 'rpgErr', m: String(e && e.message || e) }, location.origin); } catch (x) {} });
})();
