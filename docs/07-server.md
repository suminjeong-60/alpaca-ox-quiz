# 7. 친구 방, 광장, 계정 서버와 배포

자세한 API 표와 잰 값은 [`cf/README.md`](../cf/README.md) 에 있어요. 여기는 전체 그림과 순서예요.

## 전체 그림
| 하는 일 | 어디서 | 돈 |
|---|---|---|
| 게임 파일 보여 주기 | GitHub Pages, Cloudflare(같은 저장소) | 무료 |
| 친구 방 | 방장 브라우저가 판정. 시험판의 Cloudflare 주소는 `/room`(100명), 나머지는 기기끼리 직접(PeerJS) 먼저, 안 되면 중계(12명) | 무료 |
| 중계 순서 | Cloudflare `/ws` → Supabase 실시간 방송 → 공개 MQTT(emqx, hivemq, mosquitto) | 무료 |
| 광장(로비) | Cloudflare `/plaza` | 무료 한도 안 |
| 계정·레벨·코인·친구 | Cloudflare `/api/…` | 무료 한도 안 |
| 친구 접속 표시·초대 | Supabase 실시간 방송 채널 `aox1-u-<내 번호>`(표는 안 씀) | 무료 |

계정과 저장은 다른 앱의 회원 자료와 섞이지 않게 Cloudflare 안에 따로 있어요.

## Cloudflare 설정 (`wrangler.jsonc`)
| 이름 | 값 | 뜻 |
|---|---|---|
| `name` | `alpaca-ox-quiz` | 대시보드의 Worker 이름과 꼭 같아야 해요 |
| `main` | `cf/worker.js` | 서버 코드 |
| `assets.directory` | `.` | 저장소 맨 위가 게임 폴더. 뺄 것은 `.assetsignore` |
| `durable_objects` | `HUB`(Hub), `ACCT`(Acct) | 중계·광장 하나, 계정 하나 |
| `migrations` | v1 Hub, v2 Acct | 순서를 바꾸거나 지우면 안 돼요 |
| `ALLOWED_ORIGINS` | GitHub Pages 주소, `app://game` | 다른 주소에서 접속해도 되는 곳 |
| `ITEM_PRICES`, `PET_PRICES` | `"0"` | 베타 무료. `"1"` 이면 코인이 줄어요 |

비밀값(Secret)은 쓰지 않아요. 새로 필요해지면 저장소가 아니라 Cloudflare 대시보드 → Worker → Settings → Variables and Secrets에 넣고, 이름만 여기 적어요.

## 새로 배포하는 순서 (처음 한 번)
1. Cloudflare 무료 계정으로 로그인(카드 필요 없음)
2. **Workers & Pages** → **Create application** → **GitHub** → 이 저장소만 허용
3. 이름 `alpaca-ox-quiz`, 나머지 그대로 **Save and Deploy**
4. `https://alpaca-ox-quiz.<계정 이름>.workers.dev/square/selftest.html` 을 열어 "모두 통과"가 나오는지 확인
5. 계정 이름이 달라졌으면 `preview/game.js` 의 `CF_HOME` 을 새 주소로

그다음부터는 `main` 에 올릴 때마다 저절로 배포돼요. 무료 빌드는 한 달 3,000분.

## 주의: 회원 자료는 깃허브에 없어요
가입한 사람의 레벨·코인·친구는 Cloudflare 안(`Acct`)에만 있어요. 컴퓨터를 포맷해도 그대로지만, **Cloudflare에서 Worker를 지우면 같이 사라져요.** 새 계정으로 옮기면 빈 상태에서 시작해요.

## 서버 숫자
- 광장: 0.2초마다 묶어 보냄, 30칸 안·가까운 40명까지 보임, 최대 2,000명. 내 컴퓨터에서 400명까지 부드러웠어요.
- 광장 물건 자리·횟수·시간·공의 빠르기는 `cf/plaza-objects.js` 한 곳에서 바꿔요.
- 100명 방(`/room`, `square/room.js`): 시험판이 Cloudflare 주소에서 열렸을 때 써요. 방장이 한 번 보내면 서버가 모두에게 나눠 줘요. 방장이 나가면 15초 기다렸다가 다음 사람이 이어받아요.
- 하루 무료 한도: 요청 10만 건, 들어오는 메시지 약 200만 개. 매일 한국 시간 오전 9시에 다시 채워져요. 광장은 하루 약 190인·시간. 서버가 스스로 세어 80·90·100%에 알리고, 다 차면 새 사람을 받지 않아요(`/quota`).
- 계정: 비밀번호는 PBKDF2-SHA256 10만 번 해시로만, 로그인 90일, 5번 틀리면 15분 잠금, 같은 IP에서 가입 1시간 5번, 친구 100명, 닉네임 2~10자.
- 판 보상은 한 판 한 번, 60초에 한 번까지. 값은 `cf/catalog.js` 이고 게임 코드의 값과 같아야 해요.
- 욕설 거르기: `cf/badwords.js` 의 `BAD`(막을 말), `OK`(괜찮은 말).
- 계정 보관: `RETAIN_DAYS`(365). `Acct` 가 하루 한 번 알람으로 마지막 접속이 그보다 오래된 사람과 그 사람의 owned·sessions·friends 줄, 지난 로그인 표, 오래된 rl 줄을 지워요. 시험 때만 `--var TEST_RETAIN_SEC:4` 로 2초마다.
- 탈퇴(`delete`): 비밀번호를 확인한 뒤 바로 지워요. 가입할 때 기기 기록을 한 번 가져와요(Lv10, 3000코인, 아이템 10개까지).
- 광장 친구 요청: 접속할 때 보낸 계정 닉네임(`ak`, 한글·영문·숫자·_ 10자)으로 찾아 `{fq}` 를 전해요. 보낸 사람도 `ak` 가 있어야 하고 1.5초에 한 번까지.
- GitHub Pages 주소(본판·시험판)도 계정과 광장은 Cloudflare 주소(`CF_HOME`)를 써요.

## 저장되는 곳
| 자리 | 내용 |
|---|---|
| 브라우저 `alpacaOX.v1` | 이름, 색, 고른 캐릭터·아이템, 경험치, 코인, 랭킹, 친구, 본 문제 |
| 브라우저 `alpacaOX.tok`(시험판은 `…tokp`) | 로그인 표 |
| 브라우저 `aoxEmoKeys` | 이모지 단축키 |
| 서버 표 `users` | 이메일, 비밀번호 해시, 닉네임, 대표펫, 경험치, 코인, 판 수 |
| 서버 표 `owned`, `friends`, `sessions`, `rl` | 가진 펫·아이템, 친구, 로그인 표(해시), 너무 많은 시도 막기 |

## 웹판과 시험판 나누기
주소에 `/preview/` 가 있으면 `NET_TAG = 'p'`. 방(`aox1p/`), PeerJS 이름(`alpacaoxp-`), 광장이 모두 웹판과 갈라져서 서로 안 섞여요.

## 친구 방이 주고받는 것
방장은 0.08초마다 장면(모든 캐릭터의 자리·상태)을 보내고, 손님은 누른 것만 보내요. 글 종류:
`hello roster ready start s drop storm afx grab arena cards pick cheat ice useice emo ban pw pwlock wait tolobby end inv dec fr busy full` 와 방 채팅·친구 요청 글
비공개 방 암호는 방장이 준 한 번짜리 숫자와 섞은 SHA-256으로만 확인해요.
