# 알파카 OX 퀴즈 다시 만들기 안내서

컴퓨터를 포맷해도, 이 저장소만 받으면 게임을 똑같이 켜고 이어서 만들 수 있게 적은 안내서예요.
기준: 웹판(본판) `12-24 19:45`, 시험판 `12-24 20:45` (버전은 게임의 환경설정이나 `game.js` 의 `BUILD` 에서 봐요).

| 문서 | 내용 |
|---|---|
| [01-setup.md](01-setup.md) | **빈 컴퓨터에서 처음부터 켜는 순서**, 필요한 도구와 버전 |
| [02-map.md](02-map.md) | 폴더 지도, 웹판과 시험판이 다른 점 |
| [03-rules.md](03-rules.md) | 게임 규칙 전부(진행, 기술, 카드, 경기장, 히든 스테이지, 점수) |
| [04-tables.md](04-tables.md) | 숫자와 표 전부(캐릭터 15, 카드 17, 아이템 78, 레벨 32). 코드에서 저절로 만들어요 |
| [05-screens.md](05-screens.md) | 화면마다 모양·버튼·동작 |
| [06-models.md](06-models.md) | 캐릭터·소품·아이템 3D를 다시 만드는 순서와 명령, 걷는 동작, 눈 |
| [07-server.md](07-server.md) | 친구 방 연결, 광장, 계정 서버, Cloudflare 설정과 배포 |
| [08-pc.md](08-pc.md) | 윈도우·스팀용 PC판 만들기 |
| [09-test.md](09-test.md) | 시험하는 방법과 순서 |
| [10-decisions.md](10-decisions.md) | 언제 무엇을 정했는지(날짜순) |
| [11-missing.md](11-missing.md) | 깃허브에 없는 것과 그 까닭, 아직 만드는 중인 것 |

## 포맷했을 때 (짧은 순서)
1. Git, Node.js 22, Python 3.13을 깔아요. → [01-setup.md](01-setup.md)
2. `git clone https://github.com/suminjeong-60/alpaca-ox-quiz.git`
3. `cd alpaca-ox-quiz` 다음 `python3 -m http.server 8000`
4. 브라우저에서 `http://localhost:8000/`(웹판)과 `http://localhost:8000/preview/`(시험판)를 열어요.
5. 인터넷 주소의 게임은 컴퓨터와 상관없이 그대로 살아 있어요. 고친 것을 `main` 에 올리면 저절로 다시 배포돼요.

## 안내서를 지금 게임과 맞추는 법
- 숫자를 고쳤으면 `node tools/docs/tables.js` 로 04번 표를 다시 만들어요.
- 규칙·화면·결정이 바뀌면 03·05·10번에 한 줄씩 적어요.
- 작업 폴더에만 있고 여기 없는 파일은 `python3 tools/backup-check.py <작업 폴더>` 로 찾아요.
