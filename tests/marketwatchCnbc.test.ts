import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { mergeNews } from '../server/sources/common';
import { parseMarketFeed } from '../server/sources/us/marketwatchCnbc';

const fixture = (name: string) => readFileSync(join(__dirname, 'fixtures', name), 'utf-8');

describe('marketwatch-cnbc 어댑터', () => {
  const mw = parseMarketFeed(fixture('marketwatch-topstories.xml'), 'MarketWatch');
  const cnbc = parseMarketFeed(fixture('cnbc-topnews.xml'), 'CNBC');

  it('MarketWatch 피드를 파싱하고 라벨을 붙인다', () => {
    expect(mw).toHaveLength(2);
    expect(mw[0].title).toBe('[MarketWatch] Stocks slip as Treasury yields climb ahead of CPI report');
    expect(mw[0].source).toBe('marketwatch-cnbc');
    expect(mw[0].publishedAt).toBe('2026-07-07T14:20:00.000Z');
  });

  it('CNBC 피드(CDATA)를 파싱한다', () => {
    expect(cnbc).toHaveLength(2);
    expect(cnbc[0].title).toContain('Fed officials signal patience');
    expect(cnbc[0].link).toMatch(/^https:\/\/www\.cnbc\.com\//);
  });

  it('병합 시 전체가 시간 역순으로 정렬된다', () => {
    const merged = mergeNews([mw, cnbc]);
    expect(merged).toHaveLength(4);
    const times = merged.map((m) => m.publishedAt);
    expect([...times].sort().reverse()).toEqual(times);
    expect(merged[0].title).toContain('Fed officials'); // 14:45가 가장 최신
  });

  it('병합 시 동일 링크는 중복 제거된다', () => {
    const merged = mergeNews([mw, mw]);
    expect(merged).toHaveLength(2);
  });
});
