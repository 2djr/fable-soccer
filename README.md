# 페이블 사커 3D

브라우저에서 하는 3D 축구 게임과 수업용 대기실 서버입니다.

## 어디서 도나
- 화면과 그림: GitHub Pages, https://2djr.github.io/fable-soccer/ (선생님은 뒤에 `admin`). 2026-12-28 에 서비스를 끝내 닫았습니다. main에 합쳐도 올라가지 않고, 다시 열려면 Actions 의 `pages` 를 `Open the game` 을 켜고 직접 돌린 뒤 Neon 의 `OPEN_TO` 를 바꿉니다. 저장소 Settings > Pages 의 Source 는 GitHub Actions 여야 합니다.
- 대기실 서버: Neon Functions 의 `soccer` 함수(`neon.js`). 배포한 파일은 `neon-loader.mjs` 하나이고, 켜질 때 Pages 의 `server.js` 를 내려받아 돕니다. 관리자 비밀번호는 함수의 비밀 값 `ADMIN_KEY` 입니다. 아무도 접속하지 않아 꺼졌다가 다시 켜질 때 새 서버 코드가 적용됩니다.
- 여는 시간: 함수의 설정 값 `OPEN_FROM`, `OPEN_TO` 사이에만 접속됩니다. 지금은 2026-12-28 하루(한국 시간)이고, 최대 인원은 `MAX_PEERS` 12명입니다. 다른 날 열려면 이 값을 바꿉니다. 혼자 하는 경기는 늘 됩니다.
- 한도(무료): Neon 프로젝트마다 한 달 전송 5GB, 계산 10시간, 대기 400시간. 동시 접속 약 100개는 Neon 계정 전체가 함께 씁니다.
- 확인: `npm test`

## Render에 올리기
1. 이 폴더의 파일을 GitHub 저장소에 올립니다. (`node_modules` 는 올리지 않습니다.)
2. Render 대시보드에서 New, Blueprint 를 고르고 그 저장소를 연결합니다. `render.yaml` 을 읽어 무료 웹 서비스를 만듭니다.
3. `ADMIN_KEY` 값을 묻는 칸에 선생님만 아는 관리자 비밀번호를 넣습니다.

Blueprint 대신 New, Web Service 로 만들 때는 Build Command `npm install`, Start Command `npm start`, 환경 변수 `ADMIN_KEY` 를 직접 넣습니다.

## 쓰는 법
- 학생: `https://<서비스 이름>.onrender.com/` 에서 이름을 쓰고 대기실 입장
- 선생님: `https://<서비스 이름>.onrender.com/admin` 에서 관리자 비밀번호 입력 후 "관리자 모드"
- 관전: 첫 화면의 수업 · 팀 경기, 또는 대기실에서 "경기 관전하기". 진행 중인 경기를 자동으로 보여 주고, 끝나면 다음 경기로 넘어갑니다. 관전자는 대기실 명단에서 빠지지만 최대 인원에는 들어갑니다.

## 알아 둘 점
- 무료 서비스는 15분쯤 아무도 안 쓰면 잠들고, 다시 열 때 1분 정도 걸립니다. 수업 전에 미리 한 번 열어 두세요.
- 서버가 다시 시작되면 대기실이 비워집니다. 대기실은 서버 하나에 한 개입니다.

## 로컬 실행
`npm install` 후 `ADMIN_KEY=비밀번호 npm start`, 그리고 http://localhost:3000
