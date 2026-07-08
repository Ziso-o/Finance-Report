import type { NewsItem } from '../../../shared/types';
import { fetchJson } from '../../lib/http';
import { todayInTz } from '../../lib/tz';
import { itemId } from '../common';

const SOURCE = { source: 'econ-calendar', sourceName: '경제 캘린더(당일)' };

/**
 * 대체 소스: ForexFactory 주간 캘린더 공개 JSON (키 불필요).
 * Investing.com은 Cloudflare 봇 차단으로 무키 접근 불가 → STATE.md 회차 6 기록.
 */
const URL_ = 'https://nfs.faireconomy.media/ff_calendar_thisweek.json';
const CAL_LINK = 'https://www.forexfactory.com/calendar';

export interface FfEvent {
  title: string;
  country: string;
  date: string; // ISO 8601 (오프셋 포함)
  impact: string; // High | Medium | Low | Holiday
  forecast?: string;
  previous?: string;
}

const KST_TIME = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

function isSameKstDay(iso: string, now: Date): boolean {
  const t = new Date(iso);
  if (Number.isNaN(t.getTime())) return false;
  const a = todayInTz('Asia/Seoul', t);
  const b = todayInTz('Asia/Seoul', now);
  return a.y === b.y && a.mo === b.mo && a.d === b.d;
}

/**
 * 순수 파서 — 당일(KST) 주요 지표만 추출.
 * 포함 기준: High 임팩트 전체 + Medium 임팩트 중 USD.
 */
export function parseCalendar(events: FfEvent[], now = new Date()): NewsItem[] {
  return events
    .filter((e) => isSameKstDay(e.date, now))
    .filter((e) => e.impact === 'High' || (e.impact === 'Medium' && e.country === 'USD'))
    .map((e) => {
      const t = new Date(e.date);
      const extra = [e.forecast && `예상 ${e.forecast}`, e.previous && `이전 ${e.previous}`]
        .filter(Boolean)
        .join(', ');
      return {
        id: itemId(e.country + e.title + e.date),
        title: `${KST_TIME.format(t)} KST — [${e.country}] ${e.title}${extra ? ` (${extra})` : ''}`,
        link: CAL_LINK,
        ...SOURCE,
        publishedAt: t.toISOString(),
      };
    })
    .sort((a, b) => a.publishedAt.localeCompare(b.publishedAt)); // 캘린더는 시간 순서대로
}

export async function fetchEconCalendar(): Promise<NewsItem[]> {
  const events = await fetchJson<FfEvent[]>(URL_);
  return parseCalendar(events);
}
