# 6. 3D 모델 다시 만들기

먼저 [01-setup.md](01-setup.md) 의 3D 도구를 깔아요. 결과를 게임에 바로 덮어쓰지 말고, 먼저 나란히 비교해요.

## 캐릭터 파일의 약속
- 파일 하나(`이름-game.glb`)에 자세한 모양(hi)과 가벼운 모양(lo), JPEG 그림 한 장, 뼈 9개, 눈 가리개(tintMask)가 들어 있어요.
- 위 +y, 앞 +z, 발바닥 y=0. 게임에서 키는 `MODEL_SPECS` 의 `h` 칸 값으로 맞춰요.
- 뼈: root(몸), head, 앞다리 FL·FR, 뒷다리 BL·BR, 꼬리, 그 밖. `walk/` 의 것은 발목·엉덩이·꼬리 마디까지 최대 18개.
- 카메라에 가까운 12마리만 hi, 나머지는 lo로 그려요.

## A. 받은 원본 6마리 (알파카, 고양이, 비숑, 뱁새, 도마뱀, 두더지)
원본은 `source/models/`. 빈 폴더에서:
```
bash <저장소>/tools/model/make.sh alpaca 4420
bash <저장소>/tools/model/make.sh bichon 7731
bash <저장소>/tools/model/make.sh lizard 8696 1024
bash <저장소>/tools/model/make.sh mole   7356 1024
bash <저장소>/tools/model/make.sh bird   9248 1024
REFS=<그림 폴더> bash <저장소>/tools/model/make-cat.sh
```
결과는 `out/이름-game.glb`. 다섯은 게임 파일과 한 글자도 다르지 않게, 알파카는 모양과 그림이 똑같게 나오는 것을 확인했어요.
고양이만 네 방향 그림(`cat.png`)이 필요해요. 그림은 공개 저장소에 없어요([11-missing.md](11-missing.md)).

순서: 텍스처 줄이기(settex) → 가벼운 모양(decim) → 한 파일로(pack) → 뼈(rig/addskin) → 눈 가리개(rig/tintmask, addmask).

## B. 새 캐릭터 9마리 (펭귄, 여우, 늑대, 토끼, 캥거루, 낙타, 뱀, 거북이, 다람쥐)
네 방향 그림 한 장(앞, 왼쪽을 보는 옆, 오른쪽을 보는 옆, 뒤)에서 빚어요. 작업 폴더를 이렇게 만들어요:
```
일폴더/refs/이름.png    그림(저장소에 없음)
일폴더/spec/이름.json   tools/sculpt/spec 에서 복사
일폴더/out/
```
도구(`tools/sculpt/*.py`)도 일폴더에 복사하고:
```
python3 sdf.py 이름       # 타원체·캡슐·관을 부드럽게 합쳐 모양 만들기
python3 bake.py 이름      # 그림 네 장을 입혀 out/이름-game.glb
python3 compare.py 이름   # 원본 그림과 나란히
```
- `spec` 의 모양을 고쳤으면 꼭 `sdf.py` 부터 다시.
- **게임에 든 모양을 그대로 다시 만드는 값** (2026-12-24에 모두 돌려 확인, 한 마리에 1~2분):

| 캐릭터 | `spec/이름.json` 으로 쓸 파일 | bake.py 앞에 붙일 값 | 결과 |
|---|---|---|---|
| 펭귄 | `penguin.pre-feet.json` | `SEAM=2 TAUBIN=8` | 똑같음 |
| 거북이 | `turtle.json` | `SEAM=2 TAUBIN=8` | 똑같음 |
| 뱀 | `snake.json` | `SEAM=2 TAUBIN=8` | 똑같음 |
| 낙타 | `camel.pre-feet.json` | `SEAM=2 TAUBIN=8` | 똑같음 |
| 토끼 | `rabbit.v10.json` | `GAIN=1 SEAM=0.5` | 똑같음 |
| 늑대 | `wolf.json` | `GAIN=2 SEAM=0.7 TAUBIN=8` | 똑같음 |
| 다람쥐 | `squirrel.pre-feet.json` | `FACEMIN=0.15 SEAM=2 TAUBIN=8` | 모양 같음, 색은 눈에 안 보이는 차이 |
| 캥거루 | `kangaroo.pre-feet.json` | `SEAM=2 TAUBIN=8` | 모양 같음, 색은 눈에 안 보이는 차이 |
| 여우 | `fox.json` | `SEAM=2 TAUBIN=8` | 모양 같음, 색은 거의 같음 |

  보기: `cp spec/penguin.pre-feet.json spec/penguin.json && python3 sdf.py penguin && SEAM=2 TAUBIN=8 python3 bake.py penguin`
  이름만 있는 `penguin.json`, `camel.json`, `rabbit.json` 등은 그 뒤에 더 다듬던 것으로, 게임에는 아직 안 들어갔어요.
- 모양 자동 맞춤 `tfit.py` 는 torch가 있어야 하고, 없어도 만들 수 있어요.
- **올리기 전에 바로 앞 모양과 나란히 보고, 나빠졌으면 올리지 않아요.** (늑대에서 한 번 되돌린 뒤 정한 약속)
- 도구를 고치면 다른 캐릭터도 영향을 받아요. 다시 구울 때마다 비교해요.
- 12월 23일 처음 모양의 도구와 값은 `tools/archive/sculpt-1223/` 에 있어요.

## 모델을 바꾼 뒤 게임에서 고칠 곳
1. `MODEL_BYTES` 의 파일 크기(불러오기 막대용)
2. `EYES` 의 눈 자리(눈꺼풀·눈알이 이 자리에 붙어요). 게임 키와 만든 키가 다르면 그 비율을 곱해요.
3. 새 동물이면 `SPECIES`, `SP_INFO`, `MODEL_SPECS`, `SPECIES_GEO`, `SP_ICON`, 서버 `cf/catalog.js`
4. 시험판이면 걷는 뼈대도 다시(아래)

## 눈과 깜박임
2초쯤마다 깜박여요. 처음 6마리는 눈꺼풀이 내려오고, 새 9마리는 눈알이 납작해지며 가는 곡선이 보여요. 눈꺼풀 색은 몸 색을 따라가고 눈알은 색변경에도 그대로예요.

## 걷는 동작
```
python3 tools/walk/rigwalk.py <저장소> <내보낼 폴더> [이름]
```
- 저장소의 `이름-game.glb` 에 뼈를 늘려 `walk/이름-game.glb` 를 만들어요. 고양이·여우로 해 보니 똑같이 나왔어요.
- 낙타, 여우, 다람쥐, 펭귄, 캥거루, 뱀은 뼈를 넣은 다음 `paint.py` 로 발·무늬 경계 색도 다듬었어요(`python3 tools/walk/paint.py <저장소> <뼈대 넣은 폴더> <내보낼 폴더> 이름`).
- 걸음 모양은 `preview/walk.js` 의 `GAIT` 표: `S` 보폭, `h` 발 높이, `C` 빠르기, `body` 몸 흔들림. 움직이는 속도는 안 바꿔요.
- `tools/walk/apply.js` 가 게임 코드에 붙여요. 자세한 설명은 `tools/walk/README.md`.
- 그림 확인용 `harness.js`, `sync.sh` 는 만들 때 폴더 `/home/user/w` 를 그대로 써요. 쓰려면 그 주소를 고쳐요.
- 뱀은 뼈 대신 `game.js` 의 `snakeCrawl` 이 몸을 그려요.

## 먼 캐릭터 가벼운 모양 (`lod2.js`, 12-24)
100명 판을 가볍게 하려고, 카메라에서 먼 캐릭터(가까운 순서 28번째부터, 약한 기기는 14번째부터)는 삼각형을 줄인 모양으로 바꾸고 눈 반짝임을 끄며, 56번째(약한 기기 36번째)부터는 눈알도 숨겨요. 그림자는 하나의 InstancedMesh(256개)로 한 번에 그려요.
- `lod2.js` 는 종마다 `[인덱스 수, base64 Uint16 인덱스, 가벼운 모양의 점 수]`. 게임은 점 수와 인덱스 수가 맞을 때만 써요(안 맞으면 원래 가벼운 모양). 뱀과 `noLo`(비숑)는 빼요.
- 다시 만들기: 작업 폴더 `dev-tools/game/mklod.mjs` (meshoptimizer 필요). **반드시 `main` 의 캐릭터 glb로** 만들어요(개발 가지의 glb와 다를 수 있어요). 캐릭터 glb를 바꾸면 `lod2.js` 도 다시 만들고 `?v=` 를 올려요.
- 잰 값(390×844, 게임 중 가장 무거울 때): 그리기 670번·73만 삼각형 → 391번·48만.

## 소품 17가지
`tools/props/src/` 의 스크립트를 블렌더 파이썬(bpy)으로 돌려요. 축구공으로 확인: 똑같이 나왔어요.
```
mkdir -p 일폴더/src 일폴더/ref 일폴더/src/out    # src에 tools/props/src/* 복사
cd 일폴더/src && python3 p15_ball.py
```
그림에서 색을 뽑는 소품은 `일폴더/ref/NN-이름.png` 가 필요해요. 크기·기준점·게임에 넣는 법은 `tools/props/README.md`. 만든 결과 29개는 `source/props/`.

## 아이템 78개
그림 파일이 아니라 코드로 만들어요. 값은 `GLASSES`·`HATS`·`TIES`(코드 이름은 04번 표), 모양은 `hatBuild`·`glassesMesh2`·`tieBuild`. 최신은 `preview/game.js`, 처음 나눠 만든 파일은 `tools/items/`.
- 모자는 머리 너비·귀 자리를 재서 맞춰요(`hatFit`). 귀가 긴 토끼·캥거루는 이마 위.
- 모자 모양(12-24 14:40): 야구모자는 높은 여섯 쪽 몸통에 바느질 선, 챙은 앞으로 휨, hm9 뒤는 구멍 뚫린 망사. 터번은 앞 보석에서 퍼지는 사선 주름. 보닛은 머리 뒤를 감싸고 얼굴 둘레에 주름 레이스. 비교 그림은 원본 칸 옆에 같은 각도로(`pair.py`).
- 안경·넥타이·모자 3차(12-24 15:45): 렌즈 윤곽은 위아래 가운데를 0으로 맞춰 눈 가운데에 와요(`glShape`). 얼굴에 붙이고 위에서 봐도 눈을 덮게 조금 올려요(`glassesFit`, 다람쥐는 `GL_ADJ`). 귀 짧은 동물은 모자를 머리 크기로 얹고 귀가 밖으로 나와요. 챙 앞 끝은 눈보다 위(`frontLow`). 아주 진한 색 모자는 진회색 광택 재질. 나비넥타이는 부푼 구 날개와 둥근 네모 매듭.
- 안경 크기는 가장 큰 눈(도마뱀)에 맞춰 모두 같고, 눈 바로 앞에 놓아요(`glassesFit`).
- 나비넥타이는 턱 아래 목을 찾아 가슴 앞으로(`tieFit`).
- 상점 그림(`items/*.jpg`)은 만든 3D를 112px 칸, 가로 8개로 찍은 것. 순서는 코드의 순서와 같아야 해요.

## 문제 3000개
```
cd tools/question-generator && python3 build.py 3000 questions.json
```
확실한 사실표에서 조합해 만들어요. 답이 갈리는 사실(나일강과 아마존강, 수도가 둘인 나라 등)은 뺐어요.
