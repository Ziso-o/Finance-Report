import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseInfomax } from '../server/sources/kr/infomax';

const xml = readFileSync(join(__dirname, 'fixtures', 'rss2-sample.xml'), 'utf-8');

describe('infomax 어댑터', () => {
  const items = parseInfomax(xml);

  it('CDATA 한글 제목을 파싱한다', () => {
    expect(items.some((i) => i.title === '코스피, 외국인 순매도에 2,700선 하회')).toBe(true);
  });

  it('KST(+0900) pubDate를 UTC ISO로 변환하고 시간 역순 정렬한다', () => {
    expect(items[0].publishedAt).toBe('2026-07-07T00:15:00.000Z'); // 09:15 KST
    expect(items[0].publishedAt >= items[1].publishedAt).toBe(true);
  });

  it('source 메타가 붙는다', () => {
    expect(items[0].source).toBe('infomax');
    expect(items[0].sourceName).toBe('연합인포맥스');
  });
});
