import type { NewsItem } from '../../../shared/types';
import { fetchText } from '../../lib/http';
import { parseFeed } from '../../lib/rss';
import { feedToNews } from '../common';

const SOURCE = { source: 'infomax', sourceName: '연합인포맥스' };

// ndsoft CMS 표준 전체기사 RSS
const URL_ = 'https://news.einfomax.co.kr/rss/allArticle.xml';

/** 순수 파서 — 연합인포맥스 RSS를 NewsItem[]로 */
export function parseInfomax(xml: string): NewsItem[] {
  return feedToNews(parseFeed(xml), SOURCE);
}

export async function fetchInfomax(): Promise<NewsItem[]> {
  const xml = await fetchText(URL_, { accept: 'application/rss+xml, application/xml' });
  return parseInfomax(xml);
}
