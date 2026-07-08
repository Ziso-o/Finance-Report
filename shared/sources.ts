import type { SourceDef } from './types';

/** 소스 레지스트리 — 프론트 그리드 구성과 프록시 라우팅이 공유 */
export const SOURCES: SourceDef[] = [
  // 국장
  { id: 'infomax', name: '연합인포맥스', market: 'kr', breaking: true },
  { id: 'naver-finance', name: '네이버 증권 뉴스', market: 'kr', breaking: true },
  { id: 'hk-mk', name: '한경·매경 증권', market: 'kr', breaking: true },
  { id: 'dart', name: 'DART 최신 공시', market: 'kr', breaking: false },
  // 미장
  { id: 'marketwatch-cnbc', name: 'MarketWatch·CNBC', market: 'us', breaking: true },
  { id: 'finviz', name: 'Finviz 헤드라인', market: 'us', breaking: true },
  { id: 'sec-8k', name: 'SEC EDGAR 8-K', market: 'us', breaking: false },
  { id: 'econ-calendar', name: '경제 캘린더(당일)', market: 'us', breaking: false },
];

export function sourcesByMarket(market: 'kr' | 'us'): SourceDef[] {
  return SOURCES.filter((s) => s.market === market);
}
