import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseFeed, toIso } from '../server/lib/rss';

const fixture = (name: string) => readFileSync(join(__dirname, 'fixtures', name), 'utf-8');

describe('parseFeed — RSS 2.0', () => {
  const items = parseFeed(fixture('rss2-sample.xml'));

  it('모든 item을 파싱한다', () => {
    expect(items).toHaveLength(3);
  });

  it('CDATA 제목과 링크를 추출한다', () => {
    expect(items[0].title).toBe('코스피, 외국인 순매도에 2,700선 하회');
    expect(items[0].link).toBe('https://news.einfomax.co.kr/news/articleView.html?idxno=4300001');
  });

  it('RFC822 pubDate(+0900)를 ISO(UTC)로 변환한다', () => {
    expect(items[0].publishedAt).toBe('2026-07-07T00:15:00.000Z');
  });

  it('pubDate 없는 항목은 publishedAt이 빈 문자열', () => {
    expect(items[2].publishedAt).toBe('');
  });
});

describe('parseFeed — Atom (SEC EDGAR 형식)', () => {
  const items = parseFeed(fixture('atom-sample.xml'));

  it('모든 entry를 파싱한다', () => {
    expect(items).toHaveLength(2);
  });

  it('rel=alternate 링크를 선택한다', () => {
    expect(items[0].link).toContain('/Archives/edgar/data/123456/');
  });

  it('updated를 ISO(UTC)로 변환한다', () => {
    expect(items[0].publishedAt).toBe('2026-07-07T15:58:21.000Z');
  });

  it('제목을 추출한다', () => {
    expect(items[1].title).toBe('8-K - Globex Industries Inc (0000654321) (Filer)');
  });
});

describe('parseFeed — 엣지 케이스', () => {
  it('RSS도 Atom도 아니면 빈 배열', () => {
    expect(parseFeed('<html><body>blocked</body></html>')).toEqual([]);
  });

  it('깨진 XML이면 빈 배열', () => {
    expect(parseFeed('<<<not xml')).toEqual([]);
  });

  it('item이 1개(비배열)여도 배열로 파싱한다', () => {
    const xml = `<rss version="2.0"><channel><item><title>only one</title><link>https://x.test/1</link><pubDate>Mon, 06 Jul 2026 00:00:00 GMT</pubDate></item></channel></rss>`;
    const items = parseFeed(xml);
    expect(items).toHaveLength(1);
    expect(items[0].title).toBe('only one');
  });
});

describe('toIso', () => {
  it('잘못된 날짜는 빈 문자열', () => {
    expect(toIso('not a date')).toBe('');
    expect(toIso('')).toBe('');
  });
});
