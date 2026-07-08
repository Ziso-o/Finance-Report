import type { NewsItem } from '../../../shared/types';
import { fetchText } from '../../lib/http';
import { parseFeed } from '../../lib/rss';
import { feedToNews, mergeNews } from '../common';

const SOURCE = { source: 'marketwatch-cnbc', sourceName: 'MarketWatch·CNBC' };

const FEEDS = [
  { label: 'MarketWatch', url: 'https://feeds.content.dowjones.io/public/rss/mw_topstories' },
  { label: 'CNBC', url: 'https://www.cnbc.com/id/100003114/device/rss/rss.html' },
];

/** 순수 파서 — 피드 XML 1개를 NewsItem[]로 (fixture 테스트 대상) */
export function parseMarketFeed(xml: string, label: string): NewsItem[] {
  const items = feedToNews(parseFeed(xml), { ...SOURCE, limit: 10 });
  return items.map((it) => ({ ...it, title: `[${label}] ${it.title}` }));
}

export async function fetchMarketwatchCnbc(): Promise<NewsItem[]> {
  const settled = await Promise.allSettled(
    FEEDS.map(async (f) => parseMarketFeed(await fetchText(f.url), f.label)),
  );
  const ok = settled.filter((s) => s.status === 'fulfilled').map((s) => s.value);
  if (ok.length === 0) {
    const first = settled[0];
    throw first.status === 'rejected' ? first.reason : new Error('no feed available');
  }
  return mergeNews(ok);
}
