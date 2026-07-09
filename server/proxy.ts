import http from 'node:http';
import type { SourceResult } from '../shared/types';
import type { ChartRange, TickerChart } from '../shared/ticker';
import './sources/index';
import { getAdapter, listAdapters } from './sources/registry';
import { computeQuant, smaSeries } from './lib/quant';
import { fetchYahooChart, fetchYahooSearch } from './sources/ticker/yahoo';

const PORT = Number(process.env.PORT ?? 8787);
const CACHE_TTL_MS = 55_000; // 프론트 60초 폴링보다 약간 짧게

const cache = new Map<string, { at: number; result: SourceResult }>();
const inflight = new Map<string, Promise<SourceResult>>();

async function fetchSource(id: string): Promise<SourceResult> {
  const adapter = getAdapter(id);
  if (!adapter) {
    return {
      source: id,
      sourceName: id,
      market: 'kr',
      items: [],
      fetchedAt: new Date().toISOString(),
      error: `source not implemented: ${id}`,
    };
  }

  const cached = cache.get(id);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) return cached.result;

  const running = inflight.get(id);
  if (running) return running;

  const p = (async (): Promise<SourceResult> => {
    const base = {
      source: adapter.def.id,
      sourceName: adapter.def.name,
      market: adapter.def.market,
      fetchedAt: new Date().toISOString(),
    };
    try {
      const items = await adapter.fetchItems();
      const result: SourceResult = { ...base, items };
      cache.set(id, { at: Date.now(), result });
      return result;
    } catch (e) {
      const error = e instanceof Error ? e.message : String(e);
      // 실패 시 캐시가 있으면 stale 캐시 + 에러 병기, 없으면 빈 목록 + 에러
      const stale = cache.get(id)?.result;
      return { ...base, items: stale?.items ?? [], error };
    } finally {
      inflight.delete(id);
    }
  })();
  inflight.set(id, p);
  return p;
}

const RANGES = new Set<ChartRange>(['3mo', '6mo', '1y', '3y']);
const tickerCache = new Map<string, { at: number; body: unknown }>();
const TICKER_TTL_MS = 5 * 60_000;

function tickerCached<T>(key: string, load: () => Promise<T>): Promise<T> {
  const hit = tickerCache.get(key);
  if (hit && Date.now() - hit.at < TICKER_TTL_MS) return Promise.resolve(hit.body as T);
  return load().then((body) => {
    tickerCache.set(key, { at: Date.now(), body });
    return body;
  });
}

async function buildTickerChart(symbol: string, range: ChartRange): Promise<TickerChart> {
  const meta = await fetchYahooChart(symbol, range);
  const closes = meta.candles.map((c) => c.c);
  return {
    symbol: meta.symbol,
    name: meta.name,
    currency: meta.currency,
    range,
    candles: meta.candles,
    sma20: smaSeries(closes, 20),
    sma60: smaSeries(closes, 60),
    quant: computeQuant(meta.candles),
    fetchedAt: new Date().toISOString(),
  };
}

function json(res: http.ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://localhost:${PORT}`);

  try {
    if (url.pathname === '/api/health') {
      json(res, 200, { ok: true, sources: listAdapters().map((a) => a.def.id) });
      return;
    }

    const m = url.pathname.match(/^\/api\/source\/([\w-]+)$/);
    if (m) {
      json(res, 200, await fetchSource(m[1]));
      return;
    }

    if (url.pathname === '/api/ticker/search') {
      const q = url.searchParams.get('q')?.trim();
      if (!q) {
        json(res, 400, { error: 'q 파라미터가 필요합니다' });
        return;
      }
      json(res, 200, { results: await tickerCached(`s:${q.toLowerCase()}`, () => fetchYahooSearch(q)) });
      return;
    }

    if (url.pathname === '/api/ticker/chart') {
      const symbol = url.searchParams.get('symbol')?.trim().toUpperCase();
      const range = (url.searchParams.get('range') ?? '1y') as ChartRange;
      if (!symbol) {
        json(res, 400, { error: 'symbol 파라미터가 필요합니다' });
        return;
      }
      if (!RANGES.has(range)) {
        json(res, 400, { error: `range는 ${[...RANGES].join('/')} 중 하나여야 합니다` });
        return;
      }
      try {
        json(res, 200, await tickerCached(`c:${symbol}:${range}`, () => buildTickerChart(symbol, range)));
      } catch (e) {
        json(res, 502, { error: e instanceof Error ? e.message : String(e) });
      }
      return;
    }

    if (url.pathname === '/api/all') {
      const market = url.searchParams.get('market');
      let defs = listAdapters().map((a) => a.def);
      if (market === 'kr' || market === 'us') defs = defs.filter((d) => d.market === market);
      const results = await Promise.all(defs.map((d) => fetchSource(d.id)));
      json(res, 200, results);
      return;
    }

    json(res, 404, { error: 'not found' });
  } catch (e) {
    json(res, 500, { error: e instanceof Error ? e.message : String(e) });
  }
});

server.listen(PORT, () => {
  console.log(`[proxy] listening on http://localhost:${PORT} (sources: ${listAdapters().length})`);
});
