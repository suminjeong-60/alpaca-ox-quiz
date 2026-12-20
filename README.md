# 알파카 OX 퀴즈

동그란 알파카들이 3D 운동장의 O 땅과 X 땅으로 뛰어가 20문제를 푸는 OX 퀴즈 서바이벌 게임이에요. Three.js로 만든 브라우저 게임이라 설치 없이 링크로 바로 해요.

## 기능

- 최대 100마리: 나 + 친구 + AI 알파카(0~99마리 선택)
- 3000문제: 역사, 수도, 과학, 수학, 상식, 넌센스, 영어, 속담·사자성어, 별 1~5개 난이도
- 3초 읽기 + 10초 카운트다운, 틀린 쪽과 가운데 길은 탈락
- 뒷발차기(뒤 1칸 밀기, 1초마다), 침뱉기(앞 3칸, 맞으면 5초 뒷발차기 금지), 점프(앞 칸으로, 알파카를 밟고 빈 칸까지, 벽 밖이면 추락 탈락)
- 1등 카드: 1회 무적, 전체 생존, 반대로 보내기, 1등 날리기, 목줄, 덩치 커지기, 속도 2배, 관통, 종목 고르기, 얼음, 꽝
- 친구 방: 방 만들기 → 방 코드나 초대 링크(`?room=코드`)로 친구가 들어와요. 방장 기기가 게임을 진행하고, 연결은 PeerJS(무료 공개 서버, 기기끼리 직접 연결)로 해요.
- 누적 랭킹, 털 색깔, 모자 가게(체험용 캐시, 실제 결제 없음)

## 웹사이트로 열기 (GitHub Pages)

1. 저장소 Settings → General 맨 아래 Danger Zone → Change visibility → Public
2. Settings → Pages → Source를 "Deploy from a branch", Branch를 `main` / `/ (root)`로 고르고 Save
3. 1~2분 뒤 `https://suminjeong-60.github.io/alpaca-ox-quiz/`에서 열려요

## 파일

- `index.html`, `game.js`: 게임
- `questions.json`: 3000문제 (`id, cat, stars, q, a, note`)
- `tools/question-generator/`: 문제 만드는 파이썬 스크립트 (`python3 build.py 3000 questions.json`)

## 알아 둘 점

- 친구 방은 기기끼리 직접 연결해서, 일부 휴대폰 통신망이나 회사 와이파이에서는 연결이 안 될 수 있어요.
- 랭킹과 캐시는 각 기기 브라우저에만 저장돼요.
