import type { Candle, ChartRange, TickerSearchResult } from '../../../shared/ticker';
import { fetchJson } from '../../lib/http';

/**
 * Yahoo Finance 공개 엔드포인트 (무키).
 * - 차트: query1.finance.yahoo.com/v8/finance/chart/{symbol}
 * - 심볼 검색: /v1/finance/search — 한글 종목명, 국내 코드(005930.KS/.KQ)도 검색됨
 */
const CHART_BASE = 'https://query1.finance.yahoo.com/v8/finance/chart/';
const SEARCH_BASE = 'https://query1.finance.yahoo.com/v1/finance/search';

export interface YahooChartMeta {
  symbol: string;
  name: string;
  currency: string;
  candles: Candle[];
}

interface YahooChartJson {
  chart?: {
    result?: {
      meta?: { symbol?: string; currency?: string; shortName?: string; longName?: string };
      timestamp?: number[];
      indicators?: {
        quote?: {
          open?: (number | null)[];
          high?: (number | null)[];
          low?: (number | null)[];
          close?: (number | null)[];
          volume?: (number | null)[];
        }[];
      };
    }[];
    error?: { code?: string; description?: string } | null;
  };
}

/** 순수 파서 — Yahoo v8 chart JSON을 일봉 배열로 (결측 봉 제거) */
export function parseYahooChart(json: YahooChartJson): YahooChartMeta {
  const err = json.chart?.error;
  if (err) throw new Error(`Yahoo chart error: ${err.code ?? ''} ${err.description ?? ''}`.trim());
  const result = json.chart?.result?.[0];
  if (!result?.timestamp || !result.indicators?.quote?.[0]) {
    throw new Error('Yahoo chart: 결과 없음 (심볼 확인)');
  }
  const q = result.indicators.quote[0];
  const candles: Candle[] = [];
  for (let i = 0; i < result.timestamp.length; i++) {
    const o = q.open?.[i];
    const h = q.high?.[i];
    const l = q.low?.[i];
    const c = q.close?.[i];
    if (o == null || h == null || l == null || c == null) continue;
    candles.push({
      t: new Date(result.timestamp[i] * 1000).toISOString().slice(0, 10),
      o,
      h,
      l,
      c,
      v: q.volume?.[i] ?? 0,
    });
  }
  const meta = result.meta ?? {};
  return {
    symbol: meta.symbol ?? '',
    name: meta.longName ?? meta.shortName ?? meta.symbol ?? '',
    currency: meta.currency ?? '',
    candles,
  };
}

interface YahooSearchJson {
  quotes?: {
    symbol?: string;
    shortname?: string;
    longname?: string;
    exchDisp?: string;
    quoteType?: string;
    isYahooFinance?: boolean;
  }[];
}

const SEARCH_TYPES = new Set(['EQUITY', 'ETF', 'INDEX']);

/** 순수 파서 — 검색 결과를 심볼 목록으로 (주식/ETF/지수만) */
export function parseYahooSearch(json: YahooSearchJson): TickerSearchResult[] {
  return (json.quotes ?? [])
    .filter((q) => q.symbol && q.isYahooFinance !== false && SEARCH_TYPES.has(q.quoteType ?? ''))
    .map((q) => ({
      symbol: q.symbol!,
      name: q.longname ?? q.shortname ?? q.symbol!,
      exchange: q.exchDisp ?? '',
      type: q.quoteType ?? '',
    }))
    .slice(0, 8);
}

export async function fetchYahooChart(symbol: string, range: ChartRange): Promise<YahooChartMeta> {
  const url = `${CHART_BASE}${encodeURIComponent(symbol)}?range=${range}&interval=1d&events=div%2Csplit`;
  return parseYahooChart(await fetchJson<YahooChartJson>(url));
}

export async function fetchYahooSearch(q: string): Promise<TickerSearchResult[]> {
  const url = `${SEARCH_BASE}?q=${encodeURIComponent(q)}&quotesCount=8&newsCount=0&listsCount=0`;
  return parseYahooSearch(await fetchJson<YahooSearchJson>(url));
}
