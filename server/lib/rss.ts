import { XMLParser } from 'fast-xml-parser';

/** RSS 2.0 / Atom 공통 파싱 결과 */
export interface FeedItem {
  title: string;
  link: string;
  /** ISO 8601. 날짜 파싱 실패 시 빈 문자열 */
  publishedAt: string;
}

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  cdataPropName: '__cdata',
  trimValues: true,
});

/** 문자열 / CDATA / #text 혼합 노드에서 텍스트 추출 */
function text(v: unknown): string {
  if (v == null) return '';
  if (typeof v === 'string' || typeof v === 'number') return String(v).trim();
  if (typeof v === 'object') {
    const o = v as Record<string, unknown>;
    if (o.__cdata != null) return String(o.__cdata).trim();
    if (o['#text'] != null) return String(o['#text']).trim();
  }
  return '';
}

/** Atom <link> — rel=alternate 우선, 없으면 첫 href */
function atomLink(link: unknown): string {
  const links = Array.isArray(link) ? link : link != null ? [link] : [];
  for (const l of links) {
    if (typeof l === 'string') return l.trim();
    if (l && typeof l === 'object') {
      const o = l as Record<string, unknown>;
      const rel = o['@_rel'];
      if (rel == null || rel === 'alternate') return String(o['@_href'] ?? '').trim();
    }
  }
  const first = links[0];
  if (first && typeof first === 'object') {
    return String((first as Record<string, unknown>)['@_href'] ?? '').trim();
  }
  return '';
}

export function toIso(dateStr: string): string {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString();
}

function asArray<T>(v: T | T[] | undefined): T[] {
  if (v == null) return [];
  return Array.isArray(v) ? v : [v];
}

/**
 * RSS 2.0(rss > channel > item) 또는 Atom(feed > entry) 문서를
 * 공통 FeedItem 배열로 파싱한다. 둘 다 아니면 빈 배열.
 */
export function parseFeed(xml: string): FeedItem[] {
  let doc: Record<string, unknown>;
  try {
    doc = parser.parse(xml) as Record<string, unknown>;
  } catch {
    return [];
  }

  const rss = doc.rss as { channel?: { item?: unknown } } | undefined;
  if (rss?.channel) {
    return asArray(rss.channel.item).map((raw) => {
      const it = raw as Record<string, unknown>;
      return {
        title: text(it.title),
        link: text(it.link),
        publishedAt: toIso(text(it.pubDate) || text(it['dc:date'])),
      };
    });
  }

  const feed = doc.feed as { entry?: unknown } | undefined;
  if (feed) {
    return asArray(feed.entry).map((raw) => {
      const e = raw as Record<string, unknown>;
      return {
        title: text(e.title),
        link: atomLink(e.link),
        publishedAt: toIso(text(e.published) || text(e.updated)),
      };
    });
  }

  return [];
}
