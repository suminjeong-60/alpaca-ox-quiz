# 1. 빈 컴퓨터에서 켜기

## 필요한 도구
| 도구 | 써 본 버전 | 어디에 쓰나 |
|---|---|---|
| Git | 아무거나 | 저장소 받기·올리기 |
| Node.js | 22 | 시험, 서버 흉내, PC판, 표 만들기 |
| Python | 3.13 | 3D 모델 도구, 문제 만들기, 간단한 웹 서버 |
| 크롬·엣지 등 | 최신 | 게임 화면(WebGL 필요) |

게임 자체는 만드는 과정이 없어요. HTML과 자바스크립트를 그대로 열어요.
게임이 인터넷에서 불러오는 것: three.js r128(cdnjs), PeerJS 1.5.4(unpkg), 글꼴 Jua·Gowun Dodum(Google Fonts).
이 주소들이 언젠가 사라지면 `npm i three@0.128.0 peerjs@1.5.4` 로 받은 `three/build/three.min.js`, `peerjs/dist/peerjs.min.js` 를 저장소에 넣고 `index.html` 의 주소만 바꾸면 돼요(PC판은 이미 그렇게 해요).

## 받아서 켜기
```
git clone https://github.com/suminjeong-60/alpaca-ox-quiz.git
cd alpaca-ox-quiz
python3 -m http.server 8000
```
- 웹판 `http://localhost:8000/`, 시험판 `http://localhost:8000/preview/`
- 파일을 두 번 눌러 여는 방식(`file://`)은 안 돼요. 모델과 문제를 못 읽어요.
- 이렇게 켜면 혼자 AI와 하기, 상점, 가방은 되고, 계정·광장은 서버가 있어야 돼요.

## 서버까지 내 컴퓨터에서 켜기 (흉내 서버, 가입·돈 필요 없음)
```
npx wrangler@4.176.2 dev --port 8787 --ip 127.0.0.1
```
- 게임 `http://127.0.0.1:8787/preview/`, 상태 `http://127.0.0.1:8787/plaza-stats`
- 저장한 계정은 `.wrangler/` 폴더에 남아요. 지우면 처음부터예요. 이 폴더는 깃허브에 안 올라가요.
- 주소가 `workers.dev` 일 때만 게임이 스스로 서버에 붙어요. 내 컴퓨터에서 광장까지 보려면 [09-test.md](09-test.md) 를 봐요.

## 3D 도구
```
python3 -m venv venv && . venv/bin/activate
pip install -r tools/requirements.txt
```
걷기, 원본 6마리, 새 캐릭터 9마리, 소품을 모두 다시 만들 수 있어요. 순서는 [06-models.md](06-models.md).

## 인터넷에 처음부터 다시 올리기
원래 주소가 살아 있으면 할 일이 없어요. 계정까지 새로 만들어야 할 때만:
1. **GitHub Pages**: 저장소 Settings → Pages → Deploy from a branch → `main` / `/ (root)`. 저장소가 공개여야 무료예요.
2. **Cloudflare**: [07-server.md](07-server.md) 의 배포 순서. 주소가 바뀌면 `preview/game.js` 의 `CF_HOME` 도 새 주소로 고쳐요.
3. **Supabase(친구 접속 표시·초대·예비 중계)**: 실시간 방송만 쓰고 표는 안 써요. 새 프로젝트를 쓰려면 `game.js`·`preview/game.js` 의 `supabase.co` 주소와 그 옆 공개용(anon) 키를 바꿔요.

## 비밀값
이 게임을 켜고 배포하는 데 필요한 비밀값은 **없어요**. 코드에 보이는 Supabase 키는 누구에게나 보여도 되는 공개용 키예요.
깃허브·Cloudflare 로그인 정보와 2단계 인증 복구 코드는 여기 적지 않아요. 따로 안전한 곳(비밀번호 관리 앱이나 종이)에 두세요. **포맷 전에 꼭 확인할 것은 이 두 계정에 다시 로그인할 수 있는지예요.**
