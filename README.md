# 테일스펠 · Tailspell

테일스펠 · Tailspell HTML5 게임 배포 저장소입니다.

게임은 GitHub Pages 활성화 후 동일한 주소로 접속할 수 있습니다.

v5.13.0은 30개 스테이지를 8개 지역으로 정리하고, 선택 도전 훈장·첫 완주 캡슐 교환권·지역 완주 보상을 추가합니다. 기존 클리어와 구매 기록은 유지됩니다.

맵·몬스터 신규 에셋과 무기 동작 설명을 정비했습니다. 검증은 `node tests/logic/run.cjs`로 실행합니다.

소스 위치

- 화면 마크업은 `index.html`, 스타일은 `game/styles/`에 있습니다.
- 초기 규칙은 `game/rules.js`, 그림 경로는 `game/art.js`, 게임 실행 코드는 `game/engine.js`, 업데이트 확인은 `game/updates.js`에 있습니다.

전투와 시뮬레이션은 `game/combat.js`, 전투 화면 그리기는 `game/rendering.js`, 화면 전환과 입력 처리는 `game/engine.js`에서 수정합니다. 변경 후 `node scripts/build-runtime.cjs`로 브라우저용 `game/runtime.js`를 생성합니다. 배포 시 원본과 생성 파일의 일치 여부를 검사합니다.
