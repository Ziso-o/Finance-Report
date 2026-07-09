# PLAN — Market Risk Radar

국내(국장)/해외(미장) 증시 리스크 소스 통합 대시보드.
회차당 아래 작업 ONE개만 수행, 작업 완료 = 커밋 1개.
커밋 전 `npm run build && npm run test` 통과 필수.

## 작업 목록

- [x] T1. 프로젝트 스캐폴딩 + 탭/속보 레이아웃 (목데이터)
  - Vite + React + TS, [국장]/[미장] 탭 토글(활성 탭 빨강 강조)
  - 좌측 [속보] 패널 + 메인 소스별 카드 그리드, 목데이터로 렌더
- [x] T2. 프록시 서버 + RSS 파서 공통 모듈
  - server/proxy.ts (경량 Node HTTP 서버, /api/source/:id)
  - server/rss.ts (RSS 2.0 / Atom 공통 파서) + fixture 단위테스트
- [x] T3a. 미장: MarketWatch / CNBC RSS 연결
- [x] T3b. 미장: Finviz 헤드라인 연결
- [x] T3c. 미장: SEC EDGAR 최신 8-K 연결
- [x] T3d. 미장: 경제 캘린더(당일 주요 지표) 연결 — Investing.com → ForexFactory JSON 대체
- [x] T4a. 국장: 연합인포맥스 연결
- [x] T4b. 국장: 네이버 증권 뉴스 연결 — RSS 미제공, 모바일 JSON API 사용
- [x] T4c. 국장: 한경/매경 증권 연결
- [x] T4d. 국장: DART 최신 공시 연결 — 공개 RSS 기본, DART_API_KEY 있으면 OpenDART
- [x] T5. 속보 패널 통합 + 60초 폴링 + 마지막 갱신 시각
- [x] T6. 에러/빈상태/로딩 UI
- [x] T7a. 티커 검색·차트·퀀트 백엔드 — Yahoo 차트/검색 어댑터 + 퀀트 지표 모듈 + 프록시 라우트
- [ ] T7b. 티커 검색·차트·퀀트 프론트 — 검색 UI + SVG 캔들차트 + 지표 타일

## VERIFIER (관측 가능한 신호만 인정)

- `npm run test` — 소스별 파서 단위테스트 PASS (실제 응답 fixture 기반)
- `npm run build` — 타입에러 0
- 프록시 헬스체크(`npm run health`) — 각 소스가 최근 24시간 내 항목 1건 이상 반환

## STOP CONDITIONS

- 성공 exit: 전 작업 완료 + 전체 테스트 PASS
- 하드캡: 최대 25회차
- 무진전: 동일 작업 3회 연속 실패 시 SKIP 후 STATE.md 기록
- 치명적 오류(의존성 설치 불가, 디스크 권한): 즉시 하드 스톱
