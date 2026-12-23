# 알파카 OX 퀴즈 친구 방 중계 서버 (Cloudflare 무료 플랜)

웹판 친구 방에서 직접 연결(PeerJS)이 안 될 때 메시지를 대신 전해 주는 서버예요.
방장 브라우저가 판정을 맡고, 이 서버는 같은 방 사람에게 메시지를 전달만 해요.

## 무료 플랜 한도 (Cloudflare 공식 요금 페이지, 2026-12-21 확인)
- Durable Objects 요청: 하루 100,000건. 웹소켓으로 들어오는 메시지는 20개가 1건으로 세져요(하루 약 200만 메시지). 나가는 메시지는 세지 않아요.
- 실행 시간: 하루 13,000 GB-s. 중계 객체를 1개(SHARDS = "1")로 두면 하루 종일 켜져 있어도 한도 안이에요.
- 한도는 매일 00:00 UTC(한국 오전 9시)에 다시 채워져요. 한도를 넘으면 접속이 실패하고, 게임은 저절로 Supabase·공개 MQTT 중계로 넘어가요.
- 대략(추정): 지금 게임 기준으로 중계로 붙은 손님 1명이 1초에 8~9개 메시지를 보내서, 하루에 중계 손님 약 65시간분까지 무료예요. 직접 연결이 되는 사람은 이 한도를 쓰지 않아요.

## 올리는 법 (처음 한 번)
1. Cloudflare 계정을 만들어요(무료). 결제 수단은 필요 없어요.
2. 이 폴더에서:
   ```
   npm install
   npx wrangler login
   npx wrangler deploy
   ```
3. 마지막에 나오는 주소(`https://alpaca-ox-relay.<내 이름>.workers.dev`)를 복사해요.
4. 확인: `RELAY=wss://alpaca-ox-relay.<내 이름>.workers.dev npm test` → "모두 통과"가 나오면 돼요.
5. 게임 `game.js` 의 `const CF_RELAY = '';` 에 그 주소를 넣고, `BUILD`·`index.html` 의 `?v=` 를 올려서 GitHub에 올려요.

## 설정 (wrangler.toml)
- `ALLOWED_ORIGINS`: 접속을 허용할 사이트. 지금은 GitHub Pages(`https://suminjeong-60.github.io`)와 PC판(`app://game`)만 돼요.
- `SHARDS`: 중계 객체 수. 무료 플랜은 1. 사람이 아주 많아져서 유료 플랜으로 바꾸면 늘릴 수 있어요(객체 하나가 1초에 약 1,000건까지).

## 시험
- `test/relay-test.js`: 메시지 전달, 다른 방 막기, 허용 안 된 사이트 막기, 방장 1명 → 손님 11명 부하.
- `test/game-cf-test.js`: 실제 게임 2명이 Cloudflare 중계만으로 한 판 끝까지(개발 PC 경로 기준이라 경로를 바꿔야 해요).
