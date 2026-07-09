# STATE — Market Risk Radar

매 회차 기록: 시도한 작업 / 결과 / 실패 사유 / 다음 액션.
소스 접근 실패는 원인(CORS, 차단, 포맷 변경)을 반드시 기록.

---

## 회차 0 (2026-07-08)

- 시도: PLAN.md / STATE.md 생성, 루프 초기화
- 결과: 완료
- 다음 액션: T1 프로젝트 스캐폴딩 + 탭/속보 레이아웃(목데이터)

## 회차 1 (2026-07-08)

- 시도: T1 — Vite+React+TS 스캐폴딩, [국장]/[미장] 탭(활성 빨강), 좌측 속보 패널, 소스 카드 그리드, 목데이터 렌더
- 결과: 완료. `npm run build` 타입에러 0, `npm run test` 2 PASS
- 실패 사유: 없음
- 다음 액션: T2 프록시 서버(server/proxy.ts) + RSS 파서 공통 모듈 + fixture 테스트

## 회차 2 (2026-07-08)

- 시도: T2 — server/proxy.ts(/api/health, /api/source/:id, /api/all, 55초 TTL 캐시, in-flight 중복 제거),
  server/lib/rss.ts(RSS 2.0/Atom 공통 파서, fast-xml-parser), server/lib/http.ts(UA/타임아웃/429 호스트별 5분 백오프),
  server/health.ts(24h 내 1건 이상 검증 CLI), fixture 기반 파서 테스트 14건
- 결과: 완료. build PASS, test 14 PASS, 프록시 부팅 + /api/health 응답 확인
- **소스 접근 제약 발견(환경)**: 이 샌드박스의 네트워크 정책이 뉴스 호스트 전체를 차단
  (egress gateway가 CONNECT에 403 응답 — CORS 아님, 컨테이너 환경의 allowlist 정책).
  cnbc.com, dowjones.io, sec.gov, finviz.com, einfomax.co.kr, naver.com, hankyung.com,
  mk.co.kr, dart.fss.or.kr, faireconomy.media 전부 403. WebFetch도 동일 차단.
  → 대응: 실서식 기반 fixture로 파서를 검증하고, `npm run health`(라이브 검증)는
  네트워크 제약 없는 로컬 환경에서 실행하도록 명시. fixture는 각 소스의 공개 문서/실서식과
  동일 구조로 작성하되, 로컬에서 최초 실행 시 실응답으로 재캡처 권장.
- 다음 액션: T3a 미장 MarketWatch/CNBC RSS 어댑터

## 회차 3 (2026-07-08)

- 시도: T3a — marketwatch-cnbc 어댑터. MW(feeds.content.dowjones.io/public/rss/mw_topstories) +
  CNBC(cnbc.com/id/100003114 RSS) 병렬 수집, 한쪽 실패 허용(allSettled), [라벨] 접두, 병합 시간 역순.
  공통 헬퍼 server/sources/common.ts(feedToNews/mergeNews/링크 sha1 id) 추가
- 결과: 완료. build PASS, test 18 PASS (fixture: 실서식 기반 재구성 — 회차 2의 네트워크 정책 제약)
- 다음 액션: T3b Finviz 헤드라인

## 회차 4 (2026-07-08)

- 시도: T3b — finviz 어댑터. RSS 미제공이라 news.ashx HTML 파싱(nn-tab-link 앵커 + news_date-cell).
  시간 셀이 ET 벽시계라 server/lib/tz.ts(wallTimeToIso — Intl 기반, DST 2회 보정) 추가.
  "시간만" 행은 오늘(ET), "Jul-06-26 09:41PM" 행은 날짜 갱신. 55초 캐시로 저빈도 접근
- 결과: 완료. build PASS, test 24 PASS (EDT/EST/KST 변환 케이스 포함)
- 리스크 기록: finviz는 HTML 구조 변경 시 파서가 0건을 반환할 수 있음 → 헬스체크가 감지.
  차단(403/429) 시 http.ts의 호스트 백오프가 동작
- 다음 액션: T3c SEC EDGAR 최신 8-K

## 회차 5 (2026-07-08)

- 시도: T3c — sec-8k 어댑터. EDGAR getcurrent Atom(type=8-K&output=atom) → 공통 파서 재사용.
  SEC 접근 정책에 따라 UA에 연락처 명시
- 결과: 완료. build PASS, test 28 PASS
- 다음 액션: T3d 경제 캘린더(당일 주요 지표)

## 회차 6 (2026-07-08)

- 시도: T3d — econ-calendar 어댑터
- **소스 전환 기록**: Investing.com 경제 캘린더는 Cloudflare 봇 차단으로 무키(무료) 프로그래매틱
  접근 불가(사유: 차단). → 대체 소스 ForexFactory 공개 주간 캘린더 JSON
  (nfs.faireconomy.media/ff_calendar_thisweek.json, 키 불필요)으로 전환
- 구현: 당일(KST) 필터 + High 전체/Medium USD 포함, 제목에 KST 시각·예상·이전값,
  KST 자정 경계 케이스 테스트 포함
- 결과: 완료. build PASS, test 33 PASS
- 다음 액션: T4a 국장 연합인포맥스

## 회차 7 (2026-07-08)

- 시도: T4a — infomax 어댑터. news.einfomax.co.kr/rss/allArticle.xml (ndsoft CMS 표준 RSS),
  공통 파서 재사용, CDATA 한글/KST(+0900) 변환 테스트
- 결과: 완료. build PASS, test 36 PASS
- 다음 액션: T4b 네이버 증권 뉴스

## 회차 8 (2026-07-08)

- 시도: T4b — naver-finance 어댑터
- **소스 접근 메모**: 네이버는 뉴스 RSS 제공 중단(포맷 변경/폐지) → 모바일 증권 주요뉴스
  JSON API(m.stock.naver.com/api/news/mainnews, 무키 공개)로 전환.
  비공식 스키마라 루트 배열/객체 래핑 모두 수용하는 방어적 파서로 구현,
  datetime 2종 포맷(yyyyMMddHHmm, yyyy-MM-dd HH:mm:ss, 둘 다 KST) 지원.
  스키마 변경 시 items 0건 → 헬스체크가 감지
- 결과: 완료. build PASS, test 43 PASS
- 다음 액션: T4c 한경/매경 증권

## 회차 9 (2026-07-08)

- 시도: T4c — hk-mk 어댑터. 한경(hankyung.com/feed/finance) + 매경(mk.co.kr/rss/50200011 증권)
  RSS 병렬 수집, 한쪽 실패 허용, [한경]/[매경] 라벨, 병합 시간 역순
- 결과: 완료. build PASS, test 47 PASS
- 다음 액션: T4d DART 최신 공시

## 회차 10 (2026-07-08)

- 시도: T4d — dart 어댑터. 기본 경로는 DART 공개 RSS(dart.fss.or.kr/api/todayRSS.xml, 키 불필요).
  OpenDART list.json은 무료 키(DART_API_KEY 환경변수)가 있을 때만 선택 사용 — 유료 API 아님.
  OpenDART status!=000은 예외 승격(에러 UI/헬스체크로 전파)
- 결과: 완료. build PASS, test 51 PASS. 국장/미장 8개 소스 어댑터 전부 등록 완료
- 다음 액션: T5 속보 패널 통합 + 60초 폴링 + 마지막 갱신 시각

## 회차 11 (2026-07-08)

- 시도: T5 — useNewsFeed 훅(/api/all 60초 폴링, 실패 시 직전 데이터 유지+에러 표시),
  collectBreaking(src/lib/feed.ts — breaking 소스만 시간 역순, 발행시각 없는 항목 제외, 상한 30),
  헤더에 마지막 갱신 시각(KST). T1 목데이터 제거
- 결과: 완료. build PASS, test 53 PASS.
  프록시 e2e 스모크: /api/all?market=kr → 8개 소스 등록, 소스별 error 필드 정상 전파 확인
  (이 샌드박스에선 egress 403이라 items는 빈 배열 — 회차 2 기록 참조)
- 다음 액션: T6 에러/빈상태/로딩 UI

## 회차 12 (2026-07-08)

- 시도: T6 — 소스 카드 에러 배너(스테일 데이터 병기), 빈상태 문구, 초기 로딩 스켈레톤(shimmer),
  속보 패널 로딩/빈상태, 프록시 미기동 안내 문구
- 결과: 완료. build PASS, test 53 PASS
- 다음 액션: 성공 exit 판정(전 작업 완료 + 전체 테스트 PASS) 후 푸시

## 회차 13 (2026-07-08) — 성공 EXIT

- 판정: PLAN.md 전 작업(T1~T6, 12항목) 완료 ✚ `npm run test` 11파일 53 PASS ✚ `npm run build` 타입에러 0
- 실기동 검증: proxy(:8787) + vite(:5173) 기동, Chromium 스크린샷으로 국장/미장 탭·속보 패널·
  에러 UI 렌더 확인 (샌드박스 egress 차단으로 소스별 403 에러 배너가 표시됨 — T6 UI 정상 동작 증빙)
- 미결(환경 제약): `npm run health` 라이브 헬스체크는 네트워크가 열린 로컬에서 실행할 것.
  fixture는 실서식 기반 재구성이므로 로컬 최초 기동 시 실응답 확인 권장 (회차 2 기록)
- 실행법: `npm install` 후 터미널 1 `npm run proxy`, 터미널 2 `npm run dev` → http://localhost:5173

## 회차 14 (2026-07-09)

- 시도: T7a — 티커 검색/차트/퀀트 백엔드
  - 데이터: Yahoo Finance 공개 엔드포인트(무키). v8 chart(일봉 OHLCV), v1 search(한글 종목명·.KS/.KQ 지원)
  - server/lib/quant.ts: SMA 시리즈, 일수익률, 연변동성, 샤프(rf=0), MDD, RSI(14, Wilder),
    역사적 VaR95(ceil(0.05n)번째 최악), 골든/데드크로스 감지, 신호 요약
  - 프록시 라우트: /api/ticker/search?q=, /api/ticker/chart?symbol=&range=3mo|6mo|1y|3y (5분 캐시)
- 결과: 완료. build PASS, test 75 PASS (VaR 분위 인덱스 1회 수정 후)
- 다음 액션: T7b 프론트 — 헤더 검색창(자동완성) + SVG 캔들차트(SMA20/60 오버레이,
  상승 빨강/하락 파랑 — dataviz 팔레트 검증: 4색 모두 PASS, 최악 인접 ΔE 41.3) + 지표 타일

## 회차 15 (2026-07-09)

- 시도: T7b — 티커 프론트엔드
  - 헤더 검색창: 300ms 디바운스 자동완성(/api/ticker/search), 키보드 탐색(↑↓/Enter/Esc),
    결과 없이 Enter 시 입력값을 심볼로 직접 조회
  - TickerPanel: 종목명·현재가·전일比, 기간 버튼(3개월/6개월/1년/3년), 닫기
  - CandleChart(순수 SVG, 라이브러리 없음): 캔들(상승 빨강 #e66767/하락 파랑 #3987e5 — 국내 관례,
    dataviz 팔레트 다크 서피스 검증 PASS) + SMA20/60 오버레이 + 범례,
    거래량은 동일 x축의 분리 미니 패널(이중축 금지 준수), 크로스헤어+OHLC 툴팁
  - 퀀트 타일 8종(기간수익률/변동성/샤프/MDD/RSI/VaR95/고점·저점 대비) + 신호 배지
- 검증: build PASS, test 75 PASS. Yahoo가 샌드박스에서 차단되어 실제 quant 모듈을 통과시킨
  합성 시세 스텁으로 Chromium 렌더 확인 — 첫 x축 라벨 잘림 1건 발견·수정 후 재확인
- 결과: 완료. 라이브 Yahoo 연동은 네트워크 열린 로컬에서 확인 필요(회차 2와 동일 제약)
