import type { NewsItem } from '../../../shared/types';
import { fetchText } from '../../lib/http';
import { parseFeed } from '../../lib/rss';
import { feedToNews, mergeNews } from '../common';

const SOURCE = { source: 'hk-mk', sourceName: '한경·매경 증권' };

const FEEDS = [
  { label: '한경', url: 'https://www.hankyung.com/feed/finance' },
  { label: '매경', url: 'https://www.mk.co.kr/rss/50200011/' }, // 증권 섹션
];

/** 순수 파서 — 한쪽 신문사 RSS를 [라벨] 접두 NewsItem[]로 */
export function parseHkMk(xml: string, label: string): NewsItem[] {
  const items = feedToNews(parseFeed(xml), { ...SOURCE, limit: 10 });
  return items.map((it) => ({ ...it, title: `[${label}] ${it.title}` }));
}

export async function fetchHkMk(): Promise<NewsItem[]> {
  const settled = await Promise.allSettled(
    FEEDS.map(async (f) => parseHkMk(await fetchText(f.url), f.label)),
  );
  const ok = settled.filter((s) => s.status === 'fulfilled').map((s) => s.value);
  if (ok.length === 0) {
    const first = settled[0];
    throw first.status === 'rejected' ? first.reason : new Error('no feed available');
  }
  return mergeNews(ok);
}
