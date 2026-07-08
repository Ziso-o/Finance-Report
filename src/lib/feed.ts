import type { NewsItem, SourceResult } from '../../shared/types';
import { SOURCES } from '../../shared/sources';

export const BREAKING_LIMIT = 30;

/** 속보 스트림 — breaking 소스의 항목을 탭과 무관하게 시간 역순 병합 */
export function collectBreaking(results: SourceResult[], limit = BREAKING_LIMIT): NewsItem[] {
  const breakingIds = new Set(SOURCES.filter((s) => s.breaking).map((s) => s.id));
  return results
    .filter((r) => breakingIds.has(r.source))
    .flatMap((r) => r.items)
    .filter((it) => it.publishedAt)
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .slice(0, limit);
}
