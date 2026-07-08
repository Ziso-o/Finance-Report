export type Market = 'kr' | 'us';

export interface NewsItem {
  id: string;
  title: string;
  link: string;
  source: string;
  sourceName: string;
  /** ISO 8601 발행 시각 (UTC 기준 저장, 표시할 때 KST 변환) */
  publishedAt: string;
}

export interface SourceResult {
  source: string;
  sourceName: string;
  market: Market;
  items: NewsItem[];
  fetchedAt: string;
  error?: string;
}

export interface SourceDef {
  id: string;
  name: string;
  market: Market;
  /** 속보 패널 스트림에 포함할지 여부 */
  breaking: boolean;
}
