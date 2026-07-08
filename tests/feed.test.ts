import { describe, expect, it } from 'vitest';
import type { SourceResult } from '../shared/types';
import { collectBreaking } from '../src/lib/feed';

function result(source: string, market: 'kr' | 'us', times: string[]): SourceResult {
  return {
    source,
    sourceName: source,
    market,
    fetchedAt: new Date().toISOString(),
    items: times.map((t, i) => ({
      id: `${source}-${i}`,
      title: `${source} #${i}`,
      link: `https://x.test/${source}/${i}`,
      source,
      sourceName: source,
      publishedAt: t,
    })),
  };
}

describe('collectBreaking', () => {
  it('breaking 소스만 포함하고(국장+미장), dart/sec-8k/econ-calendar는 제외한다', () => {
    const results = [
      result('infomax', 'kr', ['2026-07-07T07:00:00.000Z']),
      result('marketwatch-cnbc', 'us', ['2026-07-07T08:00:00.000Z']),
      result('dart', 'kr', ['2026-07-07T09:00:00.000Z']),
      result('sec-8k', 'us', ['2026-07-07T09:30:00.000Z']),
      result('econ-calendar', 'us', ['2026-07-07T10:00:00.000Z']),
    ];
    const breaking = collectBreaking(results);
    expect(breaking).toHaveLength(2);
    expect(breaking.map((b) => b.source)).toEqual(['marketwatch-cnbc', 'infomax']);
  });

  it('시간 역순 정렬 + 발행시각 없는 항목 제외 + 상한 적용', () => {
    const results = [
      result('finviz', 'us', ['2026-07-07T05:00:00.000Z', '', '2026-07-07T06:00:00.000Z']),
      result('hk-mk', 'kr', ['2026-07-07T05:30:00.000Z']),
    ];
    const breaking = collectBreaking(results, 2);
    expect(breaking.map((b) => b.publishedAt)).toEqual([
      '2026-07-07T06:00:00.000Z',
      '2026-07-07T05:30:00.000Z',
    ]);
  });
});
