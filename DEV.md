# 개발 협업 및 구현 기준

## 작업 시작

- 프로젝트 공통 규칙은 [`AGENTS.md`](./AGENTS.md), 설계 기준은 [`docs/project-spec.md`](./docs/project-spec.md)를 확인합니다.
- 백엔드와 프론트엔드 작업은 각각 [`ilque-be/AGENTS.md`](./ilque-be/AGENTS.md), [`ilque-fe/AGENTS.md`](./ilque-fe/AGENTS.md)를 따릅니다.
- 변경 전 현재 구현, API 계약, 데이터 구조, 영향 파일을 확인하고 요청 범위를 합의합니다.
- 작업 목록은 [`TASKS.md`](./TASKS.md)를 참고합니다. 문서의 계획과 실제 원격 GitHub 상태가 다르면 최신 상태를 확인합니다.
- 구현 작업은 대상 GitHub 이슈를 `gh issue view <이슈번호>`로 확인한 뒤 계획을 먼저 보고합니다.
- 계획 승인 후 실제 변경을 시작하기 전에 대상 이슈의 브랜치를 생성합니다. 브랜치명은 `<이슈번호>-<구현내용-간단요약>` 형식의 소문자 kebab-case를 사용합니다. 예: `35-feature-quest-creation`.
- 브랜치명에 이슈 번호를 포함하여 GitHub 이슈와 브랜치가 자동으로 연결되도록 합니다. 구현은 해당 브랜치에서만 진행합니다.

## 설계 경계

- `Quest`는 정의이고 `QuestExecution`은 기간별 수행 기록입니다. 둘의 상태를 합치지 않습니다.
- Reset은 기존 기록 초기화가 아니라 새로운 기간의 Execution을 만드는 기준입니다.
- 백엔드는 도메인 판정과 보상 계산의 권위 있는 주체입니다. 프론트엔드는 API 결과를 표시합니다.
- Quick Todo 및 CalendarEvent를 QuestExecution·EXP·Level·Streak에 연결하지 않습니다.
- Electron Renderer는 Node/Electron 기능을 직접 호출하지 않고, 필요한 기능은 Preload IPC 경계를 사용합니다.
- 기존 구조를 점진적으로 확장하고, 요청과 무관한 재작성이나 의존성 추가를 피합니다.

## 협업 및 변경 관리

- FE/BE 계약 변경은 양쪽 영향과 호환성 계획을 함께 설명합니다.
- 요구사항이나 명세가 모호하거나 상충하면 가정을 기록하고 제품 결정을 임의로 확정하지 않습니다.
- GitHub 마일스톤·이슈 변경은 정확한 명령 또는 전·후 목록을 제시하고 사용자가 승인한 변경만 실행합니다.
- 작업 보고에는 변경 파일, 동작 및 계약 영향, 수행한 검증, 남은 문제를 포함합니다.

### 이슈 브랜치 생성 절차

계획 보고 전에는 저장소와 GitHub 이슈 상태를 확인하고, 계획 보고 후 구현을 시작하기 전에 다음 절차를 따릅니다.

```powershell
gh issue view <이슈번호> --json number,title,body,labels,milestone,state,url
git status --short --branch
git switch -c <이슈번호>-<구현내용-간단요약>
```

브랜치명은 이슈 번호로 시작하고 구현 내용을 짧은 소문자 kebab-case로 작성합니다. 예를 들어 이슈 #35의 Quest 생성 작업은 `35-feature-quest-creation`으로 생성합니다. 이미 같은 브랜치가 있으면 새로 생성하지 않고 상태를 확인한 뒤 해당 브랜치를 사용합니다.

구체적인 코딩 규칙과 기술 세부사항은 해당 `AGENTS.md` 문서를 우선 참고합니다.

## 커밋 절차

- 기본 유형은 Conventional Commits의 `feat`, `fix`, `refactor`, `docs`, `style`, `test`, `chore` 등을 사용합니다.
- 백엔드 형식: `feat(be) : #<이슈번호> <한국어 한 줄 요약>`.
- 프론트엔드 형식: `feat(fe) : #<이슈번호> <한국어 한 줄 요약>`.
- 실제 변경 종류에 따라 유형을 선택합니다. 예: `test(fe) : #37 Game Quest 목록 로딩 상태 검증 추가`.
- 문서 변경은 `docs: <한국어 한 줄 요약>` 형식을 사용합니다.
- 제목은 변경한 기능이나 수정 사항을 한국어 한 줄로 요약합니다. 구체적인 표현 사례는 `git log --oneline`에서 확인합니다. 기존 기록에는 `feat(be): #31 일간·주간·월간 통계 API 구현`, `fix(be): #14 Quest hard delete 시 Execution History 보존`, `feat(fe): #34 ResetPolicy 관리 메뉴를 별도 탭으로 분리` 등이 있습니다.
- 변경 내용 검토 후 커밋 직전에 정확한 메시지를 사용자에게 제시하고 승인을 요청합니다. 승인된 메시지와 동일한 제목으로 커밋합니다.
- 한 커밋에는 하나의 논리적 변경 단위만 포함하고, 작업과 무관한 변경은 포함하지 않습니다.
