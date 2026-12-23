# 2. 폴더 지도

## 게임으로 열리는 것
| 자리 | 내용 |
|---|---|
| `index.html`, `game.js`, `desk.js`, `desk.css`, `manifest.webmanifest` | **웹판**(누구나 여는 주소) |
| `preview/` | **시험판**. 새 기능은 여기 먼저 넣고, 좋다고 하면 웹판에 옮겨요 |
| `preview/index.html` | `<base href="../">` 가 있어서 모델·그림은 저장소 맨 위 폴더 것을 같이 써요 |
| `preview/walk.js`, `walk/*-game.glb` | 걷는 동작 코드와 걷는 뼈대가 든 캐릭터 15마리(시험판만) |
| `preview/shot/`, `preview/phone.html` | 폰 크기 화면을 확인하던 정적 그림. 게임에는 안 써요 |
| `preview/privacy.html` | 개인정보 처리방침 초안 화면 |
| `questions.json` | 문제 3000개. `{ id, cat, stars, q, a, note }` |
| `*-game.glb` (15마리) | 게임 캐릭터. `*-refined-game.glb` 2개는 옛 시험 파일 |
| `arena-*.jpg`, `load-1~3.jpg` | 경기장 7곳 배경, 불러오기 배경 |
| `items/*.jpg`, `items/tex/` | 상점 그림(가로 8개씩, 한 칸 112px), 모자 무늬 |
| `props/` | 게임에 넣은 소품과 읽는 코드 `props.js` |
| `square/` | 광장 연결 `plaza.js`, 100명 방 연결 `room.js`, 서버 점검 화면 `selftest.html` |

## 서버와 PC
| 자리 | 내용 |
|---|---|
| `wrangler.jsonc`, `.assetsignore` | Cloudflare 설정, 게임 파일로 올리지 않을 목록 |
| `cf/` | 서버 코드, 시험, 설명 |
| `pc/` | 윈도우용 PC판 |
| `pc/steam-net/` | 스팀 친구 연결까지 든 더 새로운 PC판 원본(아직 `pc/` 에 합치지 않음) |

## 만드는 재료와 도구 (게임으로는 안 열려요)
| 자리 | 내용 |
|---|---|
| `source/models/` | 받은 3D 원본 6마리(알파카, 고양이, 비숑, 뱁새, 도마뱀, 두더지) |
| `source/props/` | 소품 glb 29개 |
| `tools/question-generator/` | 문제 만드는 파이썬 |
| `tools/model/` | 원본 6마리를 게임용으로 바꾸는 도구. `old-steps/` 는 옛 과정 |
| `tools/sculpt/` | 새 캐릭터 9마리를 그림에서 빚는 도구, `spec/` 은 캐릭터마다 모양 값 |
| `tools/walk/` | 걷는 뼈대를 만드는 도구와 붙이는 도구 |
| `tools/props/` | 소품 만드는 스크립트와 게임에 넣는 방법 |
| `tools/items/` | 아이템 78개의 값(`items-data.js`)과 모양(`items-build.js`) |
| `tools/test/` | 진짜 브라우저로 켜 보는 시험, 게임 규칙 시험(`game/`, `old/`), 장면 그림 찍기(`shot/`) |
| `tools/preview-as-root.js` | 시험판을 맨 위 폴더 모양으로 풀기(시험과 웹판으로 옮길 때) |
| `tools/dev/` | 만들면서 쓴 작은 도구(아이콘, 옛 패치, 배포 스크립트) |
| `tools/docs/tables.js` | 04번 표 만들기 |
| `tools/backup-check.py` | 빠진 파일 찾기 |
| `tools/archive/` | 이제 안 쓰는 옛 패치·시험·중계 서버. 예전에 어떻게 만들었는지 볼 때만 |
| `docs/` | 이 안내서 |

## 웹판과 시험판이 다른 점 (시험판 12-24 11:50 기준)
시험판에만 있는 것: 이메일 가입과 서버 저장, 광장(오픈월드 로비)과 채팅, 방 찾기, 공개·비공개 방, 새 아이템 78개, 코인으로 구매하기 창, 가방 새 화면, 밀기로 보물상자 열기, 눈사람 새 규칙, 뱀 기어가기, 걷는 동작, 마비·침묵 2초와 기술 간격 3초, 전체 화면 방, 100명 방, 여러 동물로 나오는 AI.
웹판은 마비 5초, 기술 2 간격 2초, 옛 아이템 15개예요.

**시험판을 웹판으로 옮길 때**: `node tools/preview-as-root.js <새 폴더>` 로 웹판 모양 사본을 만들고, 거기서 `index.html`, `game.js`, `desk.js`, `walk.js` 를 맨 위 폴더로 복사해요. `NET_TAG` 는 주소가 `/preview/` 인지 보고 스스로 바뀌어요. PC판 `build.js` 는 `items/`, `props/`, `walk/`, `square/` 를 아직 복사하지 않으니 같이 고쳐야 해요.

## 가지(branch)
- `main`: 배포되는 것. 여기 올리면 GitHub Pages와 Cloudflare가 저절로 다시 배포해요.
- `newlobby`, `shopbag`: 새 로비와 상점을 만들던 가지(내용은 `main` 에 들어 있어요). `pc-steam`: 처음 PC판.
