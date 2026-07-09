import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseYahooChart, parseYahooSearch } from '../server/sources/ticker/yahoo';

const fixture = (name: string) =>
  JSON.parse(readFileSync(join(__dirname, 'fixtures', name), 'utf-8'));

describe('parseYahooChart', () => {
  const meta = parseYahooChart(fixture('yahoo-chart.json'));

  it('메타(symbol/name/currency)를 추출한다', () => {
    expect(meta.symbol).toBe('AAPL');
    expect(meta.name).toBe('Apple Inc.');
    expect(meta.currency).toBe('USD');
  });

  it('OHLCV 결측 봉(null)은 건너뛴다', () => {
    expect(meta.candles).toHaveLength(3); // 4번째 봉은 open=null
    expect(meta.candles[2]).toEqual({
      t: '2025-07-03',
      o: 212.1,
      h: 214.6,
      l: 211.4,
      c: 213.55,
      v: 41230000,
    });
  });

  it('timestamp를 ISO 날짜로 변환한다', () => {
    expect(meta.candles[0].t).toBe('2025-07-01');
  });

  it('결과 없음/에러는 예외로 승격한다', () => {
    expect(() => parseYahooChart({ chart: { result: [] } })).toThrow(/결과 없음/);
    expect(() =>
      parseYahooChart({ chart: { error: { code: 'Not Found', description: 'No data' } } }),
    ).toThrow(/Not Found/);
  });
});

describe('parseYahooSearch', () => {
  const results = parseYahooSearch(fixture('yahoo-search.json'));

  it('주식/ETF/지수만 남긴다 (옵션, 비상장 제외)', () => {
    expect(results).toHaveLength(2);
    expect(results.map((r) => r.symbol)).toEqual(['AAPL', '005930.KS']);
  });

  it('국내 종목(.KS)도 정상 매핑된다', () => {
    const samsung = results[1];
    expect(samsung.name).toBe('Samsung Electronics Co., Ltd.');
    expect(samsung.exchange).toBe('KSE');
    expect(samsung.type).toBe('EQUITY');
  });
});
