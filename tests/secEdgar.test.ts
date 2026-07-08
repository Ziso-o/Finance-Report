import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseEdgar } from '../server/sources/us/secEdgar';

const xml = readFileSync(join(__dirname, 'fixtures', 'atom-sample.xml'), 'utf-8');

describe('sec-8k 어댑터', () => {
  const items = parseEdgar(xml);

  it('8-K entry를 모두 파싱한다', () => {
    expect(items).toHaveLength(2);
    expect(items.every((i) => i.title.startsWith('8-K'))).toBe(true);
  });

  it('filing index 링크(rel=alternate)를 사용한다', () => {
    expect(items.every((i) => i.link.includes('/Archives/edgar/data/'))).toBe(true);
  });

  it('시간 역순으로 정렬된다', () => {
    expect(items[0].publishedAt >= items[1].publishedAt).toBe(true);
    expect(items[0].publishedAt).toBe('2026-07-07T15:58:21.000Z');
  });

  it('source 메타가 붙는다', () => {
    expect(items[0].source).toBe('sec-8k');
    expect(items[0].sourceName).toBe('SEC EDGAR 8-K');
  });
});
