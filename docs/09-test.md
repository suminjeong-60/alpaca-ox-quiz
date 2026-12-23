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
```
2026-12-24에 모두 통과했어요. `cf/test/quota-test.js`(하루 사용량)는 쓰는 법이 파일 맨 위에 있어요. `cf/worker.js`, `tools/`, `docs/`, `source/` 주소는 404가 나와야 해요(게임 파일로 안 올라감).

## 올린 뒤에 볼 것
1. 폰으로 `/preview/` 와 `/` 가 열리는지, 환경설정의 버전 글자가 바뀌었는지
2. `/square/selftest.html` 이 "모두 통과"
3. 폰 두 대로 광장에서 서로 보이는지, 방 찾기로 들어가지는지
- 소품 그림 확인: 작업 폴더 dev-tools/game/shot/propgame.js(경기장마다 ARENA=정글 등으로 게임 화면과 가까운 그림), propshot.js(소품 모음). 그림 도구는 webp를 못 읽어서 로비 배경은 BG=png 로 붙여 찍어요.
