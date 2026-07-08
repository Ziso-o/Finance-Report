import { createHash } from 'node:crypto';
import type { NewsItem } from '../../shared/types';
import type { FeedItem } from '../lib/rss';

export const DEFAULT_LIMIT = 15;

/** 링크 기반 안정 id — 폴링 간 리렌더 키로 사용 */
export function itemId(link: string): string {
  return createHash('sha1').update(link).digest('hex').slice(0, 12);
}

/** FeedItem[] → NewsItem[] 공통 변환: 빈 항목 제거, 시간 역순 정렬, 상한 적용 */
export function feedToNews(
  feed: FeedItem[],
  meta: { source: string; sourceName: string; limit?: number },
): NewsItem[] {
  return feed
    .filter((f) => f.title && f.link)
    .map((f) => ({
      id: itemId(f.link),
      title: f.title,
      link: f.link,
      source: meta.source,
      sourceName: meta.sourceName,
      publishedAt: f.publishedAt,
    }))
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .slice(0, meta.limit ?? DEFAULT_LIMIT);
}

/** 여러 하위 피드를 병합 — 일부 실패는 허용하고 성공분만 시간 역순 병합 */
export function mergeNews(lists: NewsItem[][], limit = DEFAULT_LIMIT): NewsItem[] {
  const seen = new Set<string>();
  return lists
    .flat()
    .filter((it) => (seen.has(it.id) ? false : (seen.add(it.id), true)))
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .slice(0, limit);
}
