# 9. 시험하는 방법

고친 것은 **시험판에 먼저** 넣고, 폰으로 보고 좋다고 하면 웹판에 옮겨요.

## 처음 한 번
```
cd tools/test && npm install
```

## 진짜 브라우저로 켜 보기
```
node play.js             # 웹판
node play.js preview/    # 시험판
```
불러오기, 방 만들기, 게임 시작, 첫 문제까지 저절로 하고 `tools/test/out/` 에 화면을 찍어요. 친구 방 연결은 흉내예요. 한 번에 하나씩 돌려요(둘을 같이 돌리면 메모리가 모자라 탭이 죽기도 해요).

## 게임 규칙 시험 (화면 없이 빠르게)
시험판을 보통 폴더 모양으로 풀고 그 폴더를 `G` 로 줘요(끝에 `/`).
```
node ../preview-as-root.js /tmp/G
cd game && G=/tmp/G/ node smoke.js
```
| 시험 | 보는 것 | 2026-12-24 결과 |
|---|---|---|
| `smoke` | 켜지는지 | 통과 |
| `skills3`, `cctable` | 기술, 마비 2초·간격 3초 | 통과 |
| `chestpush` | 15마리 밀기와 보물상자 | 통과 |
| `snow`, `snowgame` | 눈사람 | 통과 |
| `coins`, `shopbuy` | 코인, 구매하기 | 통과 |
| `lobbyhide` | 상점에서 다른 캐릭터 가리기 | 통과 |
| `soccer` | 축구 히든 스테이지 | 100초 안에 안 끝나서 확인 못 함 |
| `newsp2`, `shopnew` | 옛 상점 화면 기준 | 화면이 바뀌어 시험을 고쳐야 함 |

`old/` 는 첫날부터 쓰던 시험(친구 방 `mp*.js` 포함), `shot/` 은 장면을 그림으로 찍는 도구예요. `shot/` 은 headless-gl, @napi-rs/canvas, pngjs, Jua 글꼴 파일이 더 필요하고 리눅스에서 `xvfb-run -a node …` 로 돌려요.

## 서버 시험
```
npx wrangler@4.176.2 dev --port 8787 --ip 127.0.0.1        # 저장소 맨 위에서, 켜 둔 채로
SERVER=http://127.0.0.1:8787 node cf/test/account-test.js     # 계정 36가지
SERVER=http://127.0.0.1:8787 node cf/test/plaza-test.js       # 광장 30여 가지
SERVER=http://127.0.0.1:8787 node cf/test/room-host-test.js   # 방장 이어받기 6가지
node cf/test/filter-test.mjs                                  # 욕설 거르기
SERVER=http://127.0.0.1:8787 node cf/test/friend-req-test.js  # 친구 요청
SERVER=http://127.0.0.1:8787 node cf/test/plaza-frq-test.js   # 광장 친구 요청 전달
SERVER=http://127.0.0.1:8787 node cf/test/plaza-mute-test.js  # 광장 채팅 가리기
# 보관 기간: wrangler dev 에 --var TEST_RETAIN_SEC:4 를 붙여 켠 뒤
SERVER=http://127.0.0.1:8787 node cf/test/retain-test.js
```
2026-12-24에 모두 통과했어요. 가입은 같은 IP에서 1시간 5번까지라 여러 번 돌릴 때는 `--persist-to` 를 새 폴더로 바꿔요. plaza-collide-test는 새 상태에서만 통과해요. `cf/test/quota-test.js`(하루 사용량)는 쓰는 법이 파일 맨 위에 있어요. `cf/worker.js`, `tools/`, `docs/`, `source/` 주소는 404가 나와야 해요(게임 파일로 안 올라감).

## 올린 뒤에 볼 것
1. 폰으로 `/preview/` 와 `/` 가 열리는지, 환경설정의 버전 글자가 바뀌었는지
2. `/square/selftest.html` 이 "모두 통과"
3. 폰 두 대로 광장에서 서로 보이는지, 방 찾기로 들어가지는지
- 소품 그림 확인: 작업 폴더 dev-tools/game/shot/propgame.js(경기장마다 ARENA=정글 등으로 게임 화면과 가까운 그림), propshot.js(소품 모음). 그림 도구는 webp를 못 읽어서 로비 배경은 BG=png 로 붙여 찍어요.

## 여러 창 시험과 화면 덤프 (작업 폴더 dev-tools/game)
- jsdom으로 창 여러 개를 띄워 진짜 wrangler에 붙여요: mpfriend(방 친구 요청), mplobfr(로비 친구 요청, 광장은 `__ox.pzTick` 을 직접 돌림), mpdel(탈퇴), mpchat(방 채팅), mpstart(시작 멈춤). 모두 `errors []` 가 나와야 해요.
- gamedump.js 는 lobby-main, game-read, game-answer, game-result를 `preview/shot/` 에 떠요(`TOUCH=1` 이면 폰 모양). roomchat.js 는 room-chat.
- 무게: shot/fullrun2.js(xvfb-run, 게임 중 그리기 수와 삼각형 수, lod2.js 같이 읽음). 경기장 그림: arena7.js(첫 장은 카메라가 덜 잡혀서 버리는 경기장을 먼저).
- 시상대·메달·퀘스트·부활·함정(12-24): test2/podium.js(PLACE·XP0·GAIN·BOTS), test2/topic.js·findtp.js(주제·랜덤방), test/mpquest.js(진짜 wrangler 퀘스트·업적), test2/revive.js(혼자 판 부활), test/mprevive.js(친구 방 부활, 기기 코인), test/mprevacct.js(진짜 wrangler: 서버 부활표를 방장이 확인, 가짜 표 거절. 가입이 막히면 `CF-Connecting-IP` 를 바꿔 보냄), test2/trap.js(구멍 수·걸어 들어가기·눈덩이·무료 부활), test/mptrap.js(친구 방 구멍·눈덩이), shot/pod3d.js(시상대 그림), shot/medal15.js(15마리 메달, `TIE=tb1` 넥타이), shot/trap3d.js(구멍·둘레 눈덩이 그림).
- 줄 가운데 `//` 주석 검사: `python3 tmp-scripts/scan.py game.js` 를 올리기 전에 꼭(같은 줄 뒤 코드가 주석에 먹히는 사고가 두 번 있었어요).
- 12-25: fbgoal.js(히든 축구), pengsnow.js(퀴즈 판 펭귄 눈사람), runtest.js(장애물 달리기 AI 100마리 완주·겹침·복귀), mprun.js(친구 방 장애물 달리기), mpgoal.js·mpsnow.js(진짜 wrangler 광장에서 로비 골·눈사람), cf/test/plaza-test.js 에 골·공 띄우기 시험. 그림: run3d.js, fb3d.js, goallob.js.
- 원격 브라우저는 웹소켓이 안 열려서 /square/selftest 가 모두 실패해요(바뀌지 않은 방 중계도). 진짜 서버의 광장·방 확인은 폰으로 해요.
