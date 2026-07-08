import type { NewsItem } from '../../../shared/types';
import { fetchText } from '../../lib/http';
import { parseFeed } from '../../lib/rss';
import { feedToNews } from '../common';

const SOURCE = { source: 'sec-8k', sourceName: 'SEC EDGAR 8-K' };

// EDGAR 최신 접수분(getcurrent) Atom 피드 — 8-K만
const URL_ =
  'https://www.sec.gov/cgi-bin/browse-edgar?action=getcurrent&type=8-K&company=&dateb=&owner=include&count=40&output=atom';

// SEC 정책: UA에 연락처를 명시해야 함 (https://www.sec.gov/os/accessing-edgar-data)
const SEC_HEADERS = {
  'user-agent': 'MarketRiskRadar/0.1 (personal dashboard; jinwoo3390@gmail.com)',
  accept: 'application/atom+xml',
};

/** 순수 파서 — EDGAR getcurrent Atom을 NewsItem[]로 */
export function parseEdgar(xml: string): NewsItem[] {
  return feedToNews(parseFeed(xml), SOURCE);
}

export async function fetchSecEdgar(): Promise<NewsItem[]> {
  const xml = await fetchText(URL_, SEC_HEADERS);
  return parseEdgar(xml);
}
