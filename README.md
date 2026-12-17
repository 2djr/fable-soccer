# 페이블 사커 3D (Render 배포용)

브라우저에서 하는 3D 축구 게임과 수업용 대기실 서버입니다.

## Render에 올리기
1. 이 폴더의 파일을 GitHub 저장소에 올립니다. (`node_modules` 는 올리지 않습니다.)
2. Render 대시보드에서 New, Blueprint 를 고르고 그 저장소를 연결합니다. `render.yaml` 을 읽어 무료 웹 서비스를 만듭니다.
3. `ADMIN_KEY` 값을 묻는 칸에 선생님만 아는 관리자 비밀번호를 넣습니다.

Blueprint 대신 New, Web Service 로 만들 때는 Build Command `npm install`, Start Command `npm start`, 환경 변수 `ADMIN_KEY` 를 직접 넣습니다.

## 쓰는 법
- 학생: `https://<서비스 이름>.onrender.com/` 에서 이름을 쓰고 대기실 입장
- 선생님: `https://<서비스 이름>.onrender.com/admin` 에서 관리자 비밀번호 입력 후 "관리자 모드"

## 알아 둘 점
- 무료 서비스는 15분쯤 아무도 안 쓰면 잠들고, 다시 열 때 1분 정도 걸립니다. 수업 전에 미리 한 번 열어 두세요.
- 서버가 다시 시작되면 대기실이 비워집니다. 대기실은 서버 하나에 한 개입니다.

## 로컬 실행
`npm install` 후 `ADMIN_KEY=비밀번호 npm start`, 그리고 http://localhost:3000
