스팀 업로드 스크립트 (SteamPipe)

1. Steamworks에서 앱을 만들면 앱 번호(AppID)와 데포 번호(DepotID, 보통 AppID+1)가 생겨요.
   app_build.vdf 의 "0000000" 을 AppID로, "0000001" 을 DepotID로 바꾸세요.
2. Steamworks SDK를 받아 sdk\tools\ContentBuilder 폴더 안에 이 steam 폴더의 content, scripts, output 을 덮어 넣어요.
   (content\windows 안에 AlpacaOXQuiz.exe 가 있어야 해요)
3. ContentBuilder 폴더에서 명령 프롬프트를 열고:
   builder\steamcmd.exe +login <스팀 개발자 계정> +run_app_build ..\scripts\app_build.vdf +quit
   (처음엔 스팀 가드 코드를 물어봐요. 본인이 직접 입력하세요.)
4. Steamworks → 앱 관리 → SteamPipe → 빌드 에서 올라간 빌드를 default 브랜치로 설정해요.
5. 설치 → 일반 설치 → 실행 옵션: 실행 파일 AlpacaOXQuiz.exe, 운영체제 Windows.
