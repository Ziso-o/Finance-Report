# Finance-Report — Market Risk Radar

국내(국장)/해외(미장) 증시에 영향을 주는 뉴스·리스크 소스를 한 페이지에서 탭 전환으로 모아보는 대시보드.

- 상단 [국장]/[미장] 탭 토글, 좌측 [속보] 패널(탭 무관, 시간 역순)
- 소스별 뉴스 카드 그리드 — 제목 / 소스 / 발행시각(KST) / 원문 링크
- 60초 자동 갱신 + 마지막 갱신 시각 표시

## 연결된 소스

| 시장 | 소스 | 방식 |
|---|---|---|
| 국장 | 연합인포맥스 | RSS (`news.einfomax.co.kr/rss/allArticle.xml`) |
| 국장 | 네이버 증권 뉴스 | 모바일 JSON API (RSS 미제공) |
| 국장 | 한경·매경 증권 | RSS 2종 병합 |
| 국장 | DART 최신 공시 | 공개 RSS (무키). `DART_API_KEY` 환경변수 지정 시 OpenDART 사용 |
| 미장 | MarketWatch·CNBC | RSS 2종 병합 |
| 미장 | Finviz 헤드라인 | HTML 파싱 (ET→UTC 변환) |
| 미장 | SEC EDGAR 8-K | getcurrent Atom 피드 |
| 미장 | 경제 캘린더(당일) | ForexFactory 공개 JSON (Investing.com은 봇 차단으로 대체 — STATE.md 참조) |

## 실행

```bash
npm install
npm run proxy   # 터미널 1 — 수집 프록시 (:8787, CORS 우회 + 55초 캐시)
npm run dev     # 터미널 2 — Vite 개발 서버 → http://localhost:5173
```

## 검증

```bash
npm run test     # 소스별 파서 단위테스트 (실서식 fixture 기반)
npm run build    # 타입체크 + 프로덕션 빌드
npm run health   # 라이브 헬스체크 — 각 소스가 24시간 내 항목 1건 이상 반환하는지
```

개발 이력과 소스 접근 이슈 기록은 `PLAN.md` / `STATE.md` 참조.
