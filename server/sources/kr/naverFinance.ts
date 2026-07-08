import type { NewsItem } from '../../../shared/types';
import { fetchJson } from '../../lib/http';
import { wallTimeToIso } from '../../lib/tz';
import { DEFAULT_LIMIT, itemId } from '../common';

const SOURCE = { source: 'naver-finance', sourceName: '네이버 증권 뉴스' };

/**
 * 네이버는 RSS 미제공 → 모바일 증권 주요뉴스 JSON API 사용 (공개, 무키).
 * 응답 스키마는 비공식이므로 방어적으로 파싱하고, 변경 시 헬스체크가 감지.
 */
const URL_ = 'https://m.stock.naver.com/api/news/mainnews?pageSize=20';

export interface NaverArticle {
  title?: string;
  officeId?: string;
  articleId?: string;
  officeName?: string;
  datetime?: string;
}

/** "&quot;" 등 기본 HTML 엔티티 복원 */
function decodeEntities(s: string): string {
  return s
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

/** "202607081130(22)" 또는 "2026-07-08 11:30:22" (둘 다 KST) → UTC ISO */
export function naverDatetimeToIso(dt: string | undefined): string {
  if (!dt) return '';
  const compact = dt.match(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})?$/);
  if (compact) {
    return wallTimeToIso(
      'Asia/Seoul',
      Number(compact[1]),
      Number(compact[2]),
      Number(compact[3]),
      Number(compact[4]),
      Number(compact[5]),
    );
  }
  const spaced = dt.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/);
  if (spaced) {
    return wallTimeToIso(
      'Asia/Seoul',
      Number(spaced[1]),
      Number(spaced[2]),
      Number(spaced[3]),
      Number(spaced[4]),
      Number(spaced[5]),
    );
  }
  const d = new Date(dt);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString();
}

/** 응답 루트가 배열이거나 {mainNewsList|list|items:[...]}인 경우 모두 수용 */
function extractArticles(json: unknown): NaverArticle[] {
  if (Array.isArray(json)) return json as NaverArticle[];
  if (json && typeof json === 'object') {
    const o = json as Record<string, unknown>;
    for (const key of ['mainNewsList', 'newsList', 'list', 'items', 'result']) {
      if (Array.isArray(o[key])) return o[key] as NaverArticle[];
    }
  }
  return [];
}

/** 순수 파서 — 주요뉴스 JSON을 NewsItem[]로 */
export function parseNaverMainnews(json: unknown): NewsItem[] {
  return extractArticles(json)
    .filter((a) => a.title && a.officeId && a.articleId)
    .map((a) => {
      const link = `https://n.news.naver.com/mnews/article/${a.officeId}/${a.articleId}`;
      const office = a.officeName ? ` (${a.officeName})` : '';
      return {
        id: itemId(link),
        title: decodeEntities(a.title!) + office,
        link,
        ...SOURCE,
        publishedAt: naverDatetimeToIso(a.datetime),
      };
    })
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .slice(0, DEFAULT_LIMIT);
}

export async function fetchNaverFinance(): Promise<NewsItem[]> {
  const json = await fetchJson<unknown>(URL_, { referer: 'https://m.stock.naver.com/' });
  return parseNaverMainnews(json);
}
