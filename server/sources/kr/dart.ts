import type { NewsItem } from '../../../shared/types';
import { fetchJson, fetchText } from '../../lib/http';
import { parseFeed } from '../../lib/rss';
import { wallTimeToIso } from '../../lib/tz';
import { DEFAULT_LIMIT, feedToNews, itemId } from '../common';

const SOURCE = { source: 'dart', sourceName: 'DART 최신 공시' };

/** 기본 경로: DART 공개 RSS (키 불필요) — 오늘의 공시 */
const RSS_URL = 'https://dart.fss.or.kr/api/todayRSS.xml';

/**
 * 선택 경로: OpenDART list.json — 무료 발급 키를 DART_API_KEY 환경변수로 주면 사용.
 * (유료 API 아님. 키가 없으면 RSS 경로만 사용)
 */
const OPEN_DART_URL = 'https://opendart.fss.or.kr/api/list.json';

/** 순수 파서 — DART RSS를 NewsItem[]로 */
export function parseDartRss(xml: string): NewsItem[] {
  return feedToNews(parseFeed(xml), SOURCE);
}

export interface OpenDartEntry {
  corp_name?: string;
  report_nm?: string;
  rcept_no?: string;
  rcept_dt?: string; // yyyyMMdd (KST)
}

export interface OpenDartResponse {
  status?: string;
  message?: string;
  list?: OpenDartEntry[];
}

/** 순수 파서 — OpenDART list.json을 NewsItem[]로 */
export function parseOpenDart(json: OpenDartResponse): NewsItem[] {
  if (json.status && json.status !== '000') {
    throw new Error(`OpenDART error ${json.status}: ${json.message ?? ''}`);
  }
  return (json.list ?? [])
    .filter((e) => e.report_nm && e.rcept_no)
    .map((e) => {
      const link = `https://dart.fss.or.kr/dsaf001/main.do?rcpNo=${e.rcept_no}`;
      const m = (e.rcept_dt ?? '').match(/^(\d{4})(\d{2})(\d{2})$/);
      return {
        id: itemId(link),
        title: `${e.corp_name ? `${e.corp_name} — ` : ''}${e.report_nm}`,
        link,
        ...SOURCE,
        publishedAt: m
          ? wallTimeToIso('Asia/Seoul', Number(m[1]), Number(m[2]), Number(m[3]), 9, 0)
          : '',
      };
    })
    .slice(0, DEFAULT_LIMIT);
}

export async function fetchDart(): Promise<NewsItem[]> {
  const key = process.env.DART_API_KEY;
  if (key) {
    const url = `${OPEN_DART_URL}?crtfc_key=${encodeURIComponent(key)}&page_count=${DEFAULT_LIMIT}`;
    return parseOpenDart(await fetchJson<OpenDartResponse>(url));
  }
  const xml = await fetchText(RSS_URL, { accept: 'application/rss+xml, application/xml' });
  return parseDartRss(xml);
}
