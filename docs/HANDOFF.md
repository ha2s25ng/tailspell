# 테일스펠 개발 인수인계

## 이어서 시작할 지점

게임 기준 커밋은 [740dcd9](https://github.com/ha2s25ng/tailspell/commit/740dcd9), 배포 버전은 **5.18.45**다. 이번 인수인계는 문서만 추가했다. 새 기능은 아직 지정되지 않았다. 로컬 브랜치는 `main`, 원격은 `ha2s25ng/tailspell`이다. 이전 작업 폴더가 여러 개면 이 문서와 `scripts/build-runtime.cjs`가 함께 있는 **work/monster-refresh**를 선택한다.

- [정식 게임](https://ha2s25ng.github.io/tailspell/) · [테스트 페이지](https://ha2s25ng.github.io/tailspell/test.html) · [배포 버전](https://ha2s25ng.github.io/tailspell/version.json) · [배포 기록](https://github.com/ha2s25ng/tailspell/actions)
- 직전 패치의 41개 커밋은 `git log --reverse --oneline 747e6d8..740dcd9`로 볼 수 있다. 제목 앞 번호는 요청 항목이며 같은 번호의 후속 수정도 있다.
- 기존 미추적 파일 `Deploy-v597.cmd`는 예전 환경 경로를 쓰는 파일이다. 배포에 사용하지 않았으며 그대로 남겨뒀다. 필요한 경로만 선별해 스테이징한다.

## 현재 게임과 디자인

- 니모 전용 스타 샷, 도리 전용 삑삑이 공. 도리 해금 2,000골드. 스테이지 30개와 무한 생존, 주간 랭킹, 도전과제·일일·주간 미션이 있다.
- 공격 마법 15종과 패시브 16종, 장착은 각각 5칸이다. 무기 Lv.7에서 개화하고 지정 패시브 Lv.5와 조합하면 다음 선택에서 각성한다. 두 재료 모두 유지된다. 개화 카드에 파트너를 표시하며 도감은 발견 상태를 구분한다.
- 장난감·하네스·목줄·인식표, C/B/A/S 등급, 동일 장비 합성 및 +5 강화가 있다. 강화·장착 장비가 포함될 때 확인을 거친다. 화면에 표시되는 실패 중 조건부 확률과 전체 확률을 구분한다.
- 캡슐 뽑기와 장비 상자는 별도다. 전투 중 슬롯머신도 별도 기능이다. 뽑기 저장은 결제 시점에 처리하고 지갑·보장 수치는 결과 공개 뒤 갱신한다.
- 캐릭터 중심의 숲 배경, 베이지·크림 패널, 갈색 외곽선과 따뜻한 파스텔, 얼굴 없는 아이콘. 등급색은 C 흰색, B 초록, A 파랑, S 노랑을 유지한다. 화면 축소 시 HUD는 개화·각성 짧은 이름, 일시정지는 장착 목록 내부 스크롤과 하단 고정 버튼을 사용한다.
- 최근 작업은 아이콘 46개 통일, 카드·개화·각성·합성·강화·상자 연출, 합성 보호, 결과 비교, 모바일 잘림·숫자·문구 개선이다. 공격 판정이나 성장 수치를 바꾸는 패치가 아니었다.

## 파일 찾기

| 작업 | 먼저 볼 위치 |
|---|---|
| 진입·스타일 | `index.html`의 마크업과 로드 순서, `game/styles/finish.css`의 polish 레이어, `assets/ui-v51840/`, `game/scroll-hints.js` |
| 화면·저장·HUD | `game/engine.js`에서 setScreen, readSave, persist, updateHUD, renderCodex, renderEquipment, changeEquipment, buyLuckyDraw, openDrawCapsule 검색 |
| 전투 | `game/rules.js`, `game/combat.js`의 renderCards, selectCard, syncBloomWeapons, `game/rendering.js`의 drawBattle, `assets/combat-v51835/` |
| 각성 | `assets/awakening-v51224/design.js`, `awakening-v51218/awakening.js`, `awakening-v51814/stages.js`, `awakening-v51811/effects.js` 이 네 경로는 모두 assets 아래에 있다 |
| 아이콘 | `assets/cream-icons/`, `game/art.js`와 engine의 ASSET_DATA 최종 매핑. 전투용 투사체 비트맵은 UI와 분리했다 |
| 장비·뽑기 | `assets/equipment-v51821/`의 model, box, view, permanent와 `assets/photocards-v5102/cards.js` |
| 적·맵 | `assets/survival-v51834/encounters.js`, `assets/campaign-v590/`, `assets/regions-v5150/`, `assets/forest-v5163/`, `assets/stage-v5186/` |
| 미션·랭킹 | `assets/achievements-v51818/`, `assets/missions-v51832/`, engine의 rank 관련 함수, `ranking-config.json`, `supabase/` |
| 테스트 | `test.html`, `tests/logic/test-fixture.json`, `tests/logic/harness.cjs`, `tests/mobile_ui_qa.py` |

버전명 폴더 여러 개가 동시에 사용된다. 이름만 보고 구버전으로 판단하면 안 된다. README와 docs의 과거 밸런스 표는 해당 버전 기록이며 현재 수치는 실행 소스로 확인한다.

## 검증 명령

저장소 루트의 PowerShell에서 실행한다. 아래 Python 경로는 이 PC에서 확인한 값이다.

```powershell
git status -sb
git log -3 --oneline
rg -n 'function (renderCards|selectCard)' game/combat.js
# 전투·렌더링·엔진 변경 시에만 재생성
node scripts/build-runtime.cjs
node scripts/build-runtime.cjs --check
node tests/logic/run.cjs *> ../tailspell-logic.log
Get-Content ../tailspell-logic.log -Tail 3
$py = "$env:USERPROFILE/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe"
$env:PYTHONUTF8 = '1'
$env:PYTHONPATH = (Resolve-Path ../mobile-qa-deps).Path
& $py tests/mobile_ui_qa.py --phase handoff --cases phone-small,phone,desktop --interactions --strict
# 로컬 미리보기는 별도 터미널에서 실행
& $py -m http.server 8080 --bind 127.0.0.1
```

[로컬 게임](http://127.0.0.1:8080/) · [로컬 테스트](http://127.0.0.1:8080/test.html). 테스트 페이지는 원본 HTML과 JS를 받아 테스트용 코드를 주입한다. 소스의 정확한 문자열을 찾는 부분이 있어 초기화 함수 변경 시 테스트 페이지도 실제로 연다. 무한 골드, 레벨업, 무기 15종 목록과 저장 키 분리·랭킹 비활성화를 확인한다. 일반 사용자 저장을 테스트용으로 덮어쓰지 않는다.

## 검증 이력과 배포

- 직전 작업 중 로직 52개 묶음 통과. 이후 HUD 변경으로 실패했던 두 묶음은 최종 수정 후 각각 10/10, 11/11 재통과했다. 모바일·PC 129개 화면 검사와 27개 상호작용 검사 후 마지막 좁은 HUD는 별도로 확인했다. 최종 커밋에서 전체 검사를 다시 돌렸다는 의미는 아니다.
- 모바일은 Chrome 에뮬레이션 기준이다. 실제 저사양 폰 FPS는 측정하지 않았다. 처리가 무거운 이펙트 수정 시 실기기 성능은 별도로 확인할 부분이다.
- 릴리스 시 `version.json`, `game/updates.js`, `game/combat.js`의 기록 버전, `index.html` 캐시 쿼리·메타, `assets/patch-notes/history.json`을 맞추고 런타임을 재생성한다. 5.18.45의 일부 쿼리에는 후속 수정용 `-1`이 붙었다.
- 온라인 배포를 요청받으면 원격 변경을 먼저 확인한다. `git push origin HEAD:main`은 `.github/workflows/deploy.yml`을 실행한다. 푸시 후 실제 공개 버전, 변경 파일, 게임과 테스트 페이지 동작을 확인한다. 인증 정보는 문서나 저장소에 기록하지 않는다.
