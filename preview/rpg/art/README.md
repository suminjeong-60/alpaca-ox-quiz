# 알파카 모험 그림 자리

아스트라 그림을 여기에 넣고 rpg/rpg.js 맨 위 ART 에 파일 이름을 적어요(예: 'rpg/art/sphinx-f.png').
네 방향 그림은 { f: 정면, l: 왼쪽 보는 옆, r: 오른쪽 보는 옆, b: 뒤 }. 배경 없는 PNG.

| 자리 | 쓰는 곳 | 방향 |
|---|---|---|
| sphinx | 동굴 안 문제 내는 스핑크스 | 네 방향 |
| crab | 들판 적 꽃게 | 네 방향 |
| gateClosed / gateOpen | 동굴 입구(바위로 닫힘 / 열림) | 정면 |
| boulder | 입구를 막는 큰 바위 | 네 방향 |
| shop | 해변 상점 | 네 방향 |
| board | 의뢰판 | 네 방향 |
| pickup.fan / conch / star / pearl | 줍는 물건: 부채 조개, 소라, 불가사리, 진주조개 | 정면 |
| caveBg | 동굴 안 배경 16:9 | - |

## 12-28 아스트라 그림(refs-rpg/set-56-1228)
- ground-{cyber,jungle,desert,sea,crystal,gate}.jpg = 02~07_02 땅, path-*.jpg = 02~07_03 길. 폰용 512 jpg.
  - 이음새: 원본 아래쪽 64칸 섞인 띠가 안쪽과 끊겨 있어 잘라 내고, 반 칸 민 사본과 차이가 가장 적은 선으로 위아래를 다시 이음(04_02는 좌우도). 07_03은 원본 그대로. 도구: alpaca-ox/dev-tools/game/seamfix.py
- room-{cyber,jungle,desert,sea,crystal,gate}.jpg = 02~07_08 스핑크스 방 안 배경(1672×941 → 1280×720).
- room-floor-beach.jpg = 01_06 해변 스핑크스 방 바닥.
- 해변 바닥 01_01~04는 예전 ground-sand/path/grass/wet.jpg 그대로(이음새가 더 좋음).
