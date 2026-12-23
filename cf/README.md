# Cloudflare 무료 주소로 옮기기 + 광장

게임 파일(index.html, game.js, 모델…)과 서버(친구 방 중계, 광장)를 Cloudflare 무료 플랜 하나로 올려요.
GitHub Pages 주소는 새 주소가 잘 되는 걸 확인할 때까지 그대로 둬요.

## 휴대폰으로 올리는 순서 (처음 한 번)
1. Cloudflare 가입(무료, 카드 필요 없음): dash.cloudflare.com
2. 왼쪽 메뉴 **Workers & Pages** → **Create application** → **GitHub** 선택
3. GitHub 로그인·허용 화면이 나오면 이 저장소(alpaca-ox-quiz)만 허용
4. 저장소 목록에서 **alpaca-ox-quiz** 선택
5. 이름은 꼭 `alpaca-ox-quiz`(wrangler.jsonc 의 name 과 같아야 해요). 나머지는 그대로 두고 **Save and Deploy**
6. 끝나면 `https://alpaca-ox-quiz.<계정 이름>.workers.dev` 주소가 생겨요. 이후 main 에 올라가는 것마다 저절로 다시 올라가요.

- 웹판: `/`   시험판: `/preview/`   광장(시험): `/square/`   서버 상태: `/plaza-stats`

## 무료 한도 (Cloudflare 공식 문서, 2026-12-23 확인)
- 게임 파일 요청: 무료·무제한
- Worker 요청: 하루 100,000건(접속 한 번 = 1건). 매일 00:00 UTC(한국 오전 9시)에 다시 채워져요.
- Durable Objects: 하루 요청 100,000건, 들어오는 웹소켓 메시지는 20개가 1건(하루 약 200만 메시지), 나가는 메시지는 무료.
  실행 시간 하루 13,000 GB-s → 객체 1개가 하루 종일 켜져 있어도 10,800 GB-s 라 들어가요. 그래서 중계와 광장을 객체(Hub) 하나로 돌려요.
- 빌드: 한 달 3,000분, 한 번에 1개.

## 부하 시험 결과 (내 개발 컴퓨터에서 wrangler dev 로 잰 값, 실제 Cloudflare와 다를 수 있어요)
`cf/test/plaza-load.js`: 봇이 좁은 곳에 몰려서 3초 걷고 3초 쉬기(걸을 때 1초 5번).

| 동시 인원 | 서버 처리(0.2초마다) | 남이 움직인 게 보이기까지(중간/95%) |
|---|---|---|
| 50 | 2ms | 0.11초 / 0.20초 |
| 100 | 4ms | 0.15초 / 0.21초 |
| 200 | 11ms | 0.13초 / 0.23초 |
| 400 | 24ms | 0.16초 / 0.26초 |
| 800 | 44ms | 밀림(수십 초) — 객체 하나가 1초에 약 1,000 메시지까지라서 |

- 한 사람이 광장에서 1시간 놀면 서버로 약 9,000 메시지를 보내요(절반쯤 걷는다고 보면).
- 무료 하루 약 200만 메시지 ÷ 9,000 ≈ **하루 약 220인·시간** (예: 50명 4시간, 100명 2시간, 200명 1시간).
- 동시 접속은 400명까지는 부드러웠어요. 친구 방 퀴즈를 중계로 하는 사람도 같은 한도를 나눠 써요(직접 연결로 붙은 사람은 안 씀).
- 한도를 넘으면 그날 오전 9시까지 광장·Cloudflare 중계가 안 되고, 퀴즈는 예전처럼 직접 연결·산백 중계로 돌아가요.

## 파일
- `wrangler.jsonc`, `.assetsignore`: 배포 설정(서버 코드·PC판·도구는 게임 파일로 안 올라가요)
- `cf/worker.js`: 서버. `/ws` 친구 방 중계, `/plaza` 광장, `/plaza-stats` 상태
- `square/plaza.js`: 광장 연결(화면 없음). `square/index.html`: 광장 시험 화면
- `cf/test/`: 시험(plaza-test.js 기능, plaza-load.js 부하)

## 게임에 연결할 부분 (게임 작업에서 넣기, game.js·index.html 은 여기서 안 고쳤어요)
1. **Cloudflare 중계 켜기** (웹판·시험판 game.js 둘 다):
   `const CF_RELAY = '';` → `const CF_RELAY = /\.workers\.dev$/.test(location.hostname) ? location.origin : '';`
   시험판은 이미 `RELAY_NS = 'aox1p/'` 라서 서버가 웹판(`aox1/`)과 방을 따로 나눠요(서버가 주제 앞부분으로 구분).
2. **초대 링크 주소**: `const SITE = 'https://suminjeong-60.github.io/alpaca-ox-quiz/'` 를 새 주소에서는 `location.origin + '/'`(시험판은 `+ 'preview/'`)로.
3. **광장**: index.html 에서 game.js 앞에 `<script src="square/plaza.js"></script>` (시험판은 `<base href="../">` 라 경로 그대로).
   로비에 들어오면 `const PZ = AoxPlaza.connect({ ns: 'aox1' + NET_TAG, me: { n: myName(), sp: P.sp, c: myColor(), h: P.hat, g: P.gl, t: P.ti, lv: myLv() }, x, z, d, on: { add, move, gone, emo, rooms } })`
   - `add(id, info, x, z, d)`: 그 사람의 캐릭터 모델을 로비 장면에 만들기(info.sp 종, info.c 색, info.h/g/t 아이템)
   - `move(id, x, z, d)`: 0.2초마다 오는 자리로 부드럽게 옮기기(lerp), `gone(id)`: 지우기
   - 내가 움직이면 `PZ.move(x, z, d)`, 이름·옷을 바꾸면 `PZ.setMe({...})`, 이모지 `PZ.emo('👍')`
   - 게임(퀴즈 판)에 들어가면 `PZ.close()`, 로비로 돌아오면 다시 connect
4. **방 찾기 목록**: 방장이 방을 열면 `PZ.announceRoom({ c: roomCode, n: 방이름, p: 인원, mx: 12, lk: 비공개, md: 'solo'|'team', st: 'wait'|'play' })`, 인원·상태가 바뀌면 다시 부르고, 나가면 `PZ.removeRoom()`.
   `on.rooms(list)` 로 오는 목록을 지금의 boardRooms 대신(또는 같이) 쓰면, 몇 초마다 모든 중계에 방송하지 않아도 돼요. 방장 연결이 끊기면 목록에서 저절로 빠져요.
5. 친구 접속 표시·초대는 지금처럼 산백 Supabase 를 써요(바꾸지 않음).
