import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseFinviz } from '../server/sources/us/finviz';
import { wallTimeToIso } from '../server/lib/tz';

const html = readFileSync(join(__dirname, 'fixtures', 'finviz-news.html'), 'utf-8');
// fixture 기준 '오늘' = 2026-07-07 (ET) 로 고정
const NOW = new Date('2026-07-07T20:00:00Z');

describe('finviz 어댑터', () => {
  const items = parseFinviz(html, NOW);

  it('헤드라인 3건을 추출한다', () => {
    expect(items).toHaveLength(3);
    expect(items[0].title).toBe('US stocks close lower as yields rise ahead of inflation data');
    expect(items[0].link).toContain('reuters.com');
  });

  it('시간만 있는 행은 오늘(ET) 날짜 + EDT(-4h) 변환', () => {
    // 2026-07-07 17:12 ET(EDT) = 21:12 UTC
    expect(items[0].publishedAt).toBe('2026-07-07T21:12:00.000Z');
    expect(items[1].publishedAt).toBe('2026-07-07T20:30:00.000Z');
  });

  it('날짜가 포함된 행("Jul-06-26 09:41PM")은 해당 날짜로 갱신한다', () => {
    expect(items[2].publishedAt).toBe('2026-07-07T01:41:00.000Z'); // 7/6 21:41 EDT
    expect(items[2].title).toContain('futures edge higher');
  });
});

describe('wallTimeToIso', () => {
  it('EST(겨울, -5h) 변환', () => {
    expect(wallTimeToIso('America/New_York', 2026, 1, 15, 12, 0)).toBe('2026-01-15T17:00:00.000Z');
  });

  it('EDT(여름, -4h) 변환', () => {
    expect(wallTimeToIso('America/New_York', 2026, 7, 7, 12, 0)).toBe('2026-07-07T16:00:00.000Z');
  });

  it('KST(+9h) 변환', () => {
    expect(wallTimeToIso('Asia/Seoul', 2026, 7, 7, 9, 0)).toBe('2026-07-07T00:00:00.000Z');
  });
});
