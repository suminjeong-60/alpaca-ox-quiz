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
- `cf/worker.js`: 서버. `/ws` 친구 방 중계, `/plaza` 광장, `/plaza-stats` 상태, `/api/…` 계정
- `cf/accounts.js`: 계정·저장 서버, `cf/catalog.js`: 펫·아이템 값, 레벨표, 판 보상(게임 값과 맞춰 두기)
- `square/selftest.html`: 진짜 서버 자체 점검 화면(광장 두 연결·방 목록·중계·계정)
- `square/plaza.js`: 광장 연결(화면 없음). `square/index.html`: 광장 시험 화면
- `cf/plaza-objects.js`: 광장 보물상자·얼음 자리, 몇 번에 열리는지, 다시 생기는 시간, 보여 줄 동작 이름
- `cf/filter.js`: 말 거르기(채팅·광장 이름·방 이름·닉네임), `cf/badwords.js`: 막을 말·예외 목록(여기만 고치면 돼요)
- `cf/test/`: 시험(plaza-test.js 기능, plaza-load.js 부하, filter-test.mjs 말 거르기, account-test.js 계정)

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
6. **광장 채팅** (캐릭터 선택 팝업 위 '채팅' 창):
   - 보내기: `PZ.chat(글)` (60글자까지, 앞뒤 빈칸은 지워요)
   - 받기: `on.chat(id, 글, 이름)` — 서버가 거른 글이 같은 광장의 다른 사람에게 와요(지금 시험판 game.js 순서와 같아요). 내 글은 다시 오지 않고 `on.chatMine(거른 글)` 로 와요.
     지금 시험판은 보내자마자 `chatAdd(myName(), t)` 로 그리니 그대로 둬도 되고, 내 화면도 서버 기준으로 맞추려면 그 줄 대신 `chatMine: t => chatAdd(myName(), t)` 를 쓰면 돼요. 화면 쪽 `cleanChat` 은 있어도 되지만, 다른 사람에게는 서버가 거른 글만 가요.
   - `on.chatWarn(why)`: 'fast'(1초 안에 또), 'many'(10초에 5번 넘게), 'same'(같은 말 세 번째) → "조금 천천히 보내 주세요" 같은 한 줄
   - 머리 위 말풍선이 필요하면 같은 `id` 의 캐릭터 위에 몇 초 띄우면 돼요. 대화는 서버에 저장하지 않아요(새로 들어온 사람은 지난 글을 못 봐요).
   - 광장에 300명이 넘으면 서로 보이는 거리(30칸) 안 사람에게만 가요.
   - 이름(광장 `me.n`)과 방 이름(`announceRoom` 의 `n`)도 서버가 같은 방식으로 걸러서 다른 사람에게 보내요. 가입 닉네임은 욕설이 들어 있으면 `nick` 오류("쓸 수 없는 닉네임이에요")로 막아요.
   - 친구 방 안(게임 중) 채팅을 만든다면 지금 중계는 글을 들여다보지 않으니, 방장 화면에서도 같은 거르기가 필요해요(그때 `cf/filter.js` 를 화면용으로도 내보낼게요).


## 계정·저장 서버 (`/api/…`, 2026-12-23 추가)
이메일 가입 → 닉네임 → 대표펫 한 마리. 고른 펫 말고는 잠겨 있고 1,000코인에 사요. 레벨·경험치·코인·가진 펫·아이템·착용·친구목록은 서버에 저장돼서 다른 기기에서 로그인해도 이어져요.
산백 앱 회원·데이터와는 완전히 따로예요(이 Cloudflare 안의 계정 객체 `Acct` 에 SQLite로 저장).

- **올리는 순서는 그대로예요.** 새 저장소(D1 등)를 따로 켤 필요가 없어요. main 에 올라가면 자동 배포 때 `Acct` 가 저절로 생겨요(wrangler.jsonc 의 migrations v2).
- **무료 한도(공식 문서):** Durable Objects SQLite 하루 읽기 500만 행, 쓰기 10만 행, 저장 5GB. 한 판 결과 저장은 쓰기 몇 행이라 넉넉해요. API 한 번 = Worker 요청 1건(하루 10만 건 안에서 광장 접속과 나눠 써요).
- **비밀번호:** PBKDF2-SHA256 10만 번(Workers 최대)·솔트 16바이트 해시로만 저장. Worker 무료 CPU(10ms)를 넘을 수 있어서 계산은 `Acct` 객체 안에서 해요(객체는 요청마다 CPU 30초). 내 컴퓨터에서 가입·로그인 한 번 20~26ms.
- **로그인 유지:** 토큰(무작위 32바이트, 서버엔 해시만) 90일, 쓰면 늘어나요. 비밀번호 5번 틀리면 15분 잠금, 같은 IP 가입 1시간 5번.
- **이메일 숨김:** 이메일은 `/api/me` 로 본인에게만. 친구·검색은 닉네임·대표펫·레벨·색만.
- **코인:** 펫 사기는 서버가 코인 확인·차감·잠금 해제를 한 번에(트랜잭션) 해요. 모자·안경·넥타이는 지금 무료(가진 것·착용만 저장). `ITEM_PRICES` 를 "1"로 바꾸면 catalog.js 값대로 받아요.
- **판 보상:** 개인전 1·2·3등 50·40·30, 생존 20, 탈락 10 / 팀전 승 40·패 10 / 상자(하트 10, 금 5·은 3·동 1) 한 판 최대 100 / 레벨 업 100. 경험치는 한 판 최대 1등 몫(1,353)까지. 같은 판 번호는 한 번만, 판 결과는 60초에 한 번까지.
  - 판정은 방장 브라우저가 해서, 마음먹고 고친 브라우저는 한도 안에서 결과를 부풀릴 수 있어요. 한 판 최대치와 60초 간격으로 막아 두었고, 완전히 막으려면 판정을 서버로 옮겨야 해요.

### 메일 보내기(가입 확인·비밀번호 찾기)
- 무료로 다른 사람에게 메일을 보내려면 자기 도메인이 있어야 해요(예: Resend 무료 월 3,000통·하루 100통, 자기 도메인 인증 필요). workers.dev 주소로는 인증할 수 없어요.
- 그래서 지금은 **메일 없이** 가요: 가입할 때 **복구 코드**(예: `ABCD-EFGH-JKLM`)를 한 번 보여 주고, 비밀번호를 잊으면 이메일 + 복구 코드로 새 비밀번호를 정해요(`/api/recover`). 복구 코드는 쓸 때마다 새로 바뀌어요.
- 추천: 나중에 도메인을 사면(연 1~2만 원쯤, 사는 건 jeong 몫) Resend 무료로 가입 확인·비밀번호 찾기 메일을 붙여요.

### 만 14세 미만
- 개인정보 보호법 제22조의2: 만 14세 미만은 법정대리인(부모님) 동의를 받고, 동의했는지 확인해야 해요(문자·휴대폰 인증·서면 등).
- 지금은 그 확인 절차를 만들 수 없어서 **만 14세 미만은 가입을 받지 않아요**(`age14: true` 없으면 거절). 14세 미만은 가입 없이 그 기기에서 지금처럼 놀 수 있어요(기기 저장).
- 가입 화면의 "만 14세 이상입니다" 칸은 가입하는 사람이 직접 체크해요.

### 폰에 있던 레벨·코인 옮기기
- 가입할 때 한 번만 `import: { xp, coins, items }` 로 보내요. 기기 값은 누구나 고칠 수 있어서 한도까지만 받아요: **레벨 10까지의 경험치, 코인 3,000개, 아이템 10개**(catalog.js 의 IMPORT_* 로 조절). 펫은 옮기지 않아요(처음 고른 한 마리만).
- 옮긴 뒤에는 서버 값이 기준이에요. 이미 가입한 계정은 다시 옮길 수 없어요.

### API (게임 화면에서 부르는 법)
같은 주소면 `fetch('/api/…')`, 깃허브판·PC판에서는 `https://alpaca-ox-quiz.mdr5234.workers.dev/api/…`(CORS 허용). 로그인 뒤에는 `Authorization: Bearer <token>`, token 은 localStorage 에 두기. 오류는 `{ error, msg }`(msg 는 그대로 보여 줄 한국어).

| 요청 | 보내는 것 | 받는 것 |
|---|---|---|
| `GET /api/nick-ok?n=닉` | | `{ ok, msg }` 닉네임 써도 되는지 |
| `POST /api/signup` | `{ email, password(8자+), nick(2~10자), pet, age14: true, agree: true, import? }` | `{ token, recovery, me }` — **recovery 는 이때 한 번만 보여 주기** |
| `POST /api/login` | `{ email, password }` | `{ token, me }` |
| `POST /api/recover` | `{ email, code, password }` | `{ token, recovery(새 코드), me }` |
| `GET /api/me` | | `{ me }` |
| `POST /api/logout` | | |
| `POST /api/nick` | `{ nick }` | `{ me }` |
| `POST /api/pet` | `{ sp }` 대표펫 바꾸기(가진 펫만) | `{ me }` |
| `POST /api/buy` | `{ kind: 'pet'|'item', id }` | `{ me, paid }` / 402 코인 부족 / 409 이미 있음 |
| `POST /api/equip` | `{ equip: { h, g, t, c } }`(가진 것만, 'none' 가능) | `{ me }` |
| `POST /api/result` | `{ gid, mode: 'solo'|'team', place, alive, win, box: { h, g, s, b }, xp }` | `{ me, got: { xp, coins, lvUp, lvCoins } }` |
| `GET /api/friends` | | `{ friends, incoming, outgoing }`(닉네임·대표펫·레벨·색) |
| `POST /api/friends` | `{ act: 'add'|'accept'|'decline'|'remove', nick }` | `{ st }` |
| `POST /api/password` | `{ old, password }` | 다른 기기 로그아웃 |
| `POST /api/delete` | `{ password }` | 탈퇴, 모든 기록 지움 |

`me = { email, nick, pet, pets[], items[], equip: { h, g, t, c }, xp, lv, coins, games, wins, created }`

게임 화면에 넣을 것(게임 작업): 첫 화면에 가입·로그인(이메일·비밀번호 → 닉네임 → 대표펫 7×4 칸에서 하나, 나머지 자물쇠), "만 14세 이상" 칸, 개인정보 동의 칸(cf/PRIVACY-draft.md 를 보여 주기), 가입 직후 복구 코드 보여 주기. 로그인돼 있으면 P.xp·P.coins·가진 것을 `me` 로 채우고, 판이 끝나면 `/api/result`, 상점은 `/api/buy`·`/api/equip`, 친구 화면은 `/api/friends`. 로그인 안 한 사람(14세 미만 포함)은 지금처럼 기기 저장으로 놀기.
7. **광장 보물상자·얼음 장애물·점프·스킬** (서버가 상태를 맡아 모두에게 똑같이 보여요):
   - 들어오면 `on.welcome(id, rooms, objs)` 의 `objs`(= `PZ.objs`)에 물건 목록 `{ i, k: 'box'|'ice', x, z, hp, up }` 이 와요. 자리는 광장 좌표(지금 로비 격자 칸). 이걸로 상자·얼음 모델을 놓으면 돼요.
   - 바뀌면 `on.obj(i, hp, up, 때린사람id)`: `hp` 남은 횟수(3→2→1), `up` 0 이면 상자는 열림·얼음은 부서짐 → 열리는 모습, 깨지는 조각. 상자는 30초, 얼음은 20초 뒤 `up` 1 로 다시 와요(코인은 주지 않음).
   - 내가 공격(밀기 등)으로 물건을 때리면 `PZ.act('push', i)`. 판정은 서버가 해요: 2칸 안에서만, 0.35초에 한 번만 맞아요. 화면에서는 맞는 모습만 바로 보여 주고, 열림·부서짐은 `on.obj` 로 온 것만 그리면 모두 같은 화면이 돼요.
   - 다른 사람에게 동작 보여 주기: `PZ.act('jump')`, `PZ.act('spit')`, `PZ.act('skill')` 등(jump push kick spit skill dash shell snow dig fly). 받으면 `on.act(id, 동작)` → 그 캐릭터에 같은 동작을 재생.
   - 올라탄 높이: 얼음 위에 서 있으면 `PZ.move(x, z, d, 높이)`(땅이면 0 또는 빼기). 받는 쪽은 `on.move(id, x, z, d, y)` / `on.add(…, y)` 의 `y` 로 띄우기. 점프의 오르내림은 `act('jump')` 를 받은 쪽에서 직접 그리면 돼요(0.2초 묶음이라 높이로 보내면 끊겨 보여요).
   - 물건 자리·횟수·시간은 `cf/plaza-objects.js` 만 고치면 돼요. 오픈월드를 넓히면 자리를 알려 주세요.
8. **펫 값**: 베타 동안 `/api/buy`(kind 'pet')가 코인을 줄이지 않고 산 것으로 저장해요(`paid: 0`). 나중에 값을 받으려면 `wrangler.jsonc` 의 `PET_PRICES` 를 "1"로 바꾸면 1,000코인이 줄어요. 화면에서 "베타 무료" 표시를 쓸 거면 `paid === 0` 으로 알 수 있어요.

## 말 거르기 (`cf/filter.js`, 2026-12-24 추가)
- 걸린 말은 글자 수만큼 ♡ 로 바뀌어요: 씨발 → ♡♡, 개새끼야 → ♡♡♡♡. 전화번호·링크는 ♡♡♡.
- 이렇게 피해도 걸려요: 띄어쓰기·기호(씨 발, 씨.발), 숫자 끼우기(시1발, 병1신), 쌍자음·비슷한 모음(쒸발, 씌발), 자모 나눔(ㅆㅣㅂㅏㄹ), 초성(ㅅㅂ, ㅂㅅ), 영어 숫자 바꿔치기(sh1t), 전각 글자(ｆｕｃｋ), 띄어 쓴 영어(F U C K).
- 보통 말은 그대로: 시발점, 시바견, 새끼손가락, 고양이 새끼, 보지 마, 자지 않았어, 호로록, cocktail, class 등(`OK` 목록).
- 아직 못 막는 것: 글자를 늘인 영어(fuuuck), 새로 생기는 은어. 보이면 `cf/badwords.js` 의 `BAD` 에 더하고, 보통 말이 잘못 걸리면 `OK` 에 더한 뒤 `node cf/test/filter-test.mjs` 로 확인하고 main 에 올리면 자동 배포돼요.
- 무료 한도: 채팅 한 줄은 들어오는 메시지 1개(요청 1/20개)라서, 광장 100명이 1분에 한 줄씩 쳐도 하루 2만 줄 = 요청 1,000개(하루 10만 개 중 1%)예요. 거르기는 한 줄에 약 0.02ms(내 컴퓨터).

## 광장 무료 한도 다시 잼 (2026-12-24, 내 컴퓨터 wrangler dev, 100명)
| 하는 것 | 1인·시간당 들어오는 메시지 | 하루 무료(약) |
|---|---|---|
| 걷기만 | 8,978 | 약 220인·시간 |
| 걷기 + 3초에 한 번 점프·공격 + 1분에 한 줄 채팅 | 10,158 | 약 195인·시간 |
지연은 둘 다 중간값 약 0.14초. 친구 방·100명 방과 같은 하루 한도(들어오는 메시지 200만 개)를 나눠 써요.
