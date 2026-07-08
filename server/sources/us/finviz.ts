import type { NewsItem } from '../../../shared/types';
import { fetchText } from '../../lib/http';
import { todayInTz, wallTimeToIso } from '../../lib/tz';
import { DEFAULT_LIMIT, itemId } from '../common';

const SOURCE = { source: 'finviz', sourceName: 'Finviz 헤드라인' };
const URL_ = 'https://finviz.com/news.ashx';
const ET = 'America/New_York';

const MONTHS: Record<string, number> = {
  Jan: 1, Feb: 2, Mar: 3, Apr: 4, May: 5, Jun: 6,
  Jul: 7, Aug: 8, Sep: 9, Oct: 10, Nov: 11, Dec: 12,
};

interface EtDate { y: number; mo: number; d: number }

/** "Jul-07-26" / "Jul-07-2026" → EtDate */
function parseEtDate(s: string): EtDate | null {
  const m = s.match(/^([A-Z][a-z]{2})-(\d{2})-(\d{2,4})$/);
  if (!m || !(m[1] in MONTHS)) return null;
  const y = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
  return { y, mo: MONTHS[m[1]], d: Number(m[2]) };
}

/** "04:30PM" → { h, mi } (24시간제) */
function parseEtTime(s: string): { h: number; mi: number } | null {
  const m = s.match(/^(\d{1,2}):(\d{2})(AM|PM)$/);
  if (!m) return null;
  let h = Number(m[1]) % 12;
  if (m[3] === 'PM') h += 12;
  return { h, mi: Number(m[2]) };
}

/**
 * 순수 파서 — finviz news.ashx HTML에서 헤드라인 추출.
 * 셀 형식: 시간만("04:30PM") = 직전 날짜 유지, "Jul-07-26 04:30PM" = 날짜 갱신.
 * 시간대는 US Eastern → UTC ISO 변환.
 */
export function parseFinviz(html: string, now = new Date()): NewsItem[] {
  const items: NewsItem[] = [];
  let cur: EtDate = todayInTz(ET, now);

  const rowRe =
    /class="[^"]*news_date-cell[^"]*"[^>]*>([^<]*)<[\s\S]*?<a[^>]*class="[^"]*nn-tab-link[^"]*"[^>]*href="([^"]+)"[^>]*>([^<]+)<\/a>/g;

  for (const m of html.matchAll(rowRe)) {
    const cellText = m[1].trim().replace(/ /g, ' ');
    const href = m[2].trim();
    const title = m[3].trim();
    if (!href || !title) continue;

    let time = parseEtTime(cellText);
    if (!time) {
      // "Jul-07-26 04:30PM" 형태 — 날짜와 시간이 함께
      const both = cellText.match(/^(\S+)\s+(\d{1,2}:\d{2}(?:AM|PM))$/);
      if (both) {
        const d = parseEtDate(both[1]);
        if (d) cur = d;
        time = parseEtTime(both[2]);
      } else {
        const d = parseEtDate(cellText);
        if (d) cur = d; // 날짜 구분 행
        continue;
      }
    }
    if (!time) continue;

    const link = href.startsWith('http') ? href : `https://finviz.com/${href.replace(/^\//, '')}`;
    items.push({
      id: itemId(link + title),
      title,
      link,
      ...SOURCE,
      publishedAt: wallTimeToIso(ET, cur.y, cur.mo, cur.d, time.h, time.mi),
    });
  }

  return items.slice(0, DEFAULT_LIMIT);
}

export async function fetchFinviz(): Promise<NewsItem[]> {
  // robots.txt 존중: news.ashx는 공개 뉴스 페이지, 55초 캐시로 저빈도 접근
  const html = await fetchText(URL_, { accept: 'text/html' });
  return parseFinviz(html);
}
