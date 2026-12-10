# 개발 운영 및 배포 기준

## 현재 운영 모델

- MVP는 Electron 데스크톱 앱, 로컬 Spring Boot 프로세스, SQLite를 기준으로 합니다.
- 서버 배포, 인증, 다중 기기 동기화는 현재 MVP에서 다루지 않습니다.
- 앱과 백엔드 간 실행·종료 순서 및 로컬 데이터 보존을 함께 고려합니다.

## 실행 및 패키징

- 프론트엔드 개발·빌드와 Electron Main/Preload 빌드 스크립트는 `ilque-fe/package.json`을 기준으로 확인합니다.
- 백엔드 실행·빌드 설정은 `ilque-be/build.gradle` 및 Gradle Wrapper를 사용합니다.
- 패키징을 변경할 때 포함 파일, 백엔드 실행 파일, 앱 종료 동작, 사용자 데이터 경로를 검토합니다.
- SQLite는 WAL, `synchronous=NORMAL`, `busy_timeout=5000`을 고려하고 쓰기 트랜잭션은 짧게 유지합니다.
- DB 경로를 변경하거나 마이그레이션할 때 기존 사용자 데이터 보존 방안을 검토합니다.

## Electron 경계

- Main은 백엔드 프로세스 수명주기, 창, 트레이, 시스템 알림을 담당합니다.
- Renderer는 Preload가 안전하게 노출한 IPC만 사용합니다.
- IPC 변경은 Main·Preload·Renderer 세 영역을 함께 검토합니다.
- `contextIsolation` 등 보안 설정을 편의 목적으로 비활성화하지 않습니다.

## 운영 작업

실행 환경, 로그, 경로, 종료 및 복구 동작의 변경은 [`TASKS.md`](./TASKS.md)에 있는 M8 범위와 연결해 추적합니다. GitHub 설정 변경은 사용자 승인 절차를 따릅니다.
