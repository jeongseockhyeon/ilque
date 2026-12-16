# 작업 백로그 및 마일스톤 현황

> 확인 기준일: 2026-12-16. GitHub에서 다시 확인한 마일스톤과 열린 이슈를 기록합니다. 원격 상태는 변경될 수 있으므로 작업 시작 전 최신 상태를 확인합니다.

## 열린 GitHub 마일스톤

| 마일스톤 | 열린 이슈 | 닫힌 이슈 | 범위 |
|---|---:|---:|---|
| M7. CalendarEvent / Reminder | 1 | 0 | 일정·게임 이벤트 CRUD, 기간 조회, Upcoming, 알림 대상 계산, 화면 연동 |
| M8. Electron Tray / Notification | 1 | 0 | 트레이·데스크톱 알림, 백엔드 수명주기 및 패키징 환경 검증 |

## 열린 이슈

| 이슈 | 마일스톤 | 라벨 | 요약 |
|---|---|---|---|
| #8 Quest 입력값 검증 및 백엔드 테스트 | 미지정 (안정화 백로그) | `enhancement` | DTO·Category·ResetPolicy 검증, Service/API 테스트, 공통 오류 응답 및 빌드 검증 |
| [#40 CalendarEvent CRUD 및 Upcoming 화면 연동](https://github.com/jeongseockhyeon/ilque/issues/40) | M7. CalendarEvent / Reminder | `enhancement` | 일정·이벤트 CRUD, 기간·Upcoming 조회, reminderAt 대상 계산 및 화면 연동 |
| [#41 Electron 트레이·알림 및 앱 수명주기 안정화](https://github.com/jeongseockhyeon/ilque/issues/41) | M8. Electron Tray / Notification | `enhancement` | 트레이·알림과 백엔드 생명주기, 패키징 환경 DB 경로·종료 검증 |

현재 열린 이슈는 총 3개입니다. M6 구현 이슈 #36·#37은 종료되었고 마일스톤도 닫혔습니다. #8은 M1 마일스톤이 닫힌 뒤에도 열린 상태였으므로 M1에서 분리해 안정화 백로그로 관리합니다.

## 완료된 M6 이슈

| 이슈 | 상태 | 결과 |
|---|---|---|
| [#36 Quest 수정 및 활성 상태 관리 UI 구현](https://github.com/jeongseockhyeon/ilque/issues/36) | 종료 | Quest 상세·수정, 활성 상태 관리, Category·ResetPolicy 변경, Query 캐시 갱신 |
| [#37 Game Quest 목록 및 Category별 조회 화면 구현](https://github.com/jeongseockhyeon/ilque/issues/37) | 종료 | Category별 목록·필터, Quest 정보 표시, 상세·수정·생성 진입점, 상태별 UI |

M6 구현과 마일스톤 종료는 완료되었습니다. QA 보고서는 PR #46으로 병합되었으며, 일부 저장 요청·API 오류 및 QuestExecution 보존 시나리오는 미검증 또는 미실행으로 기록되어 있습니다. 후속 안정화 작업은 [M6 Game Quest QA 보고서](./docs/qa/m6-game-quest-qa-report.md)를 기준으로 별도 관리합니다.

## 완료된 후속 버그 수정

| 이슈 | 상태 | 결과 |
|---|---|---|
| [#44 Local User SQLite 기본 키 오류](https://github.com/jeongseockhyeon/ilque/issues/44) | 종료 | PR #45에서 Local User ID를 고정 값으로 저장하고 초기화 통합 테스트를 보완 |

PR #45 기록 기준으로 대상 통합 테스트, 백엔드 전체 테스트 및 build가 통과했습니다.

## M6 Quest 수정 정책 결정사항

M6 #36 구현에 적용하는 확정 정책입니다.

- Quest의 ResetPolicy 변경은 저장 즉시 Quest 정의에 반영합니다.
- 대상 ResetPolicy는 활성 상태인지 확인하며, 진행 중인 QuestExecution이 있으면 사용자 확인을 받습니다.
- 이미 생성된 QuestExecution의 `periodStart`, `periodEnd`, `status`, 실제 수행량 및 `earnedExp`는 변경하지 않습니다.
- 진행 중인 QuestExecution을 새 ResetPolicy 기준으로 재계산하거나 재생성하지 않습니다.
- 이후 새로운 QuestExecution을 생성할 때부터 새 ResetPolicy를 사용합니다.
- `QuestExecution`에 별도 `resetPolicyId`를 추가하지 않습니다.
- 사용자가 재할당을 취소하면 기존 Quest 정책과 상태를 유지합니다.

## M7·M8에 승인 등록된 작업 이슈

M7과 M8에 기존 이슈가 없었던 시점에 사용자 승인을 받아 각각 #40과 #41을 생성했습니다. 아래 내용은 현재 GitHub 이슈에 등록된 요약입니다.

### M7 이슈 #40

- 제목: `[Feature] CalendarEvent CRUD 및 Upcoming 화면 연동`
- 마일스톤: `M7. CalendarEvent / Reminder`
- 라벨: `enhancement`
- 등록 내용 요약:
  - 개요: 개인 일정과 게임 이벤트를 관리하고 기간 및 Upcoming 화면에서 확인하는 기능을 완성한다. CalendarEvent는 QuestExecution이나 성장 보상을 생성하지 않는다.
  - 작업: CRUD API·화면 연동, 날짜/기간 조회, Upcoming 표시, `reminderAt` 알림 대상 계산, Dashboard·캘린더 연동, 로딩·빈 결과·오류 처리
  - 완료 조건: 일정 생성·조회·수정·삭제, 기간 조회 및 Upcoming 동작, 알림 대상 계산, 화면 상태별 처리와 관련 테스트 확인

### M8 이슈 #41

- 제목: `[Feature] Electron 트레이·알림 및 앱 수명주기 안정화`
- 마일스톤: `M8. Electron Tray / Notification`
- 라벨: `enhancement`
- 등록 내용 요약:
  - 개요: 패키징된 데스크톱 앱에서 백엔드 프로세스와 트레이·알림이 안정적으로 동작하도록 한다.
  - 작업: 시스템 트레이, 데스크톱 알림, 백엔드 실행·종료 수명주기 확인, 패키징 환경의 DB 경로와 앱 종료 검증
  - 완료 조건: 개발·패키징 환경에서 앱 실행과 종료, 트레이·알림, 데이터 경로와 보존을 검증하고 결과를 기록

## 승인된 GitHub 반영 기록

사용자가 두 항목을 승인한 뒤 아래 PowerShell `gh` 명령을 실행해 이슈를 생성했습니다. GitHub가 반환한 이슈 번호는 #40과 #41입니다.

```powershell
$m7Body = @'
## 개요
개인 일정과 게임 이벤트를 관리하고 기간 및 Upcoming 화면에서 확인하는 기능을 완성한다. CalendarEvent는 QuestExecution이나 성장 보상을 생성하지 않는다.

## 작업 내용
- [ ] CalendarEvent CRUD API 및 화면 연동
- [ ] 날짜/기간 조회 및 Upcoming 표시
- [ ] reminderAt 기반 알림 대상 계산
- [ ] Dashboard 및 캘린더 화면 연동
- [ ] 로딩·빈 결과·오류 상태와 관련 테스트 처리

## 완료 조건
- [ ] 일정·이벤트를 생성·조회·수정·삭제할 수 있다.
- [ ] 기간 조회 및 Upcoming 화면에서 일정을 확인할 수 있다.
- [ ] reminderAt 기반 알림 대상이 계산된다.
- [ ] Dashboard·캘린더 연동과 화면 상태별 처리가 검증된다.
- [ ] CalendarEvent 변경이 QuestExecution, EXP, Level, Streak에 영향을 주지 않는다.
'@
gh issue create --repo jeongseockhyeon/ilque --title "[Feature] CalendarEvent CRUD 및 Upcoming 화면 연동" --label enhancement --milestone "M7. CalendarEvent / Reminder" --body $m7Body

$m8Body = @'
## 개요
패키징된 데스크톱 앱에서 백엔드 프로세스와 트레이·알림이 안정적으로 동작하도록 한다.

## 작업 내용
- [ ] 시스템 트레이 구현
- [ ] 데스크톱 알림 구현
- [ ] 백엔드 프로세스 실행·종료 수명주기 검증
- [ ] 패키징 환경의 DB 경로 및 앱 종료 검증

## 완료 조건
- [ ] 데스크톱 앱에서 트레이와 알림을 사용할 수 있다.
- [ ] 백엔드 프로세스가 앱 생명주기에 맞게 실행·종료된다.
- [ ] 패키징 환경의 DB 경로와 기존 데이터 보존을 검증한다.
- [ ] 실행·종료 및 검증 결과를 기록한다.
'@
gh issue create --repo jeongseockhyeon/ilque --title "[Feature] Electron 트레이·알림 및 앱 수명주기 안정화" --label enhancement --milestone "M8. Electron Tray / Notification" --body $m8Body
```

생성 결과: [#40](https://github.com/jeongseockhyeon/ilque/issues/40), [#41](https://github.com/jeongseockhyeon/ilque/issues/41)
