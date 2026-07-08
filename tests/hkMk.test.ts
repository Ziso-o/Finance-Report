import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { mergeNews } from '../server/sources/common';
import { parseHkMk } from '../server/sources/kr/hkMk';

const fixture = (name: string) => readFileSync(join(__dirname, 'fixtures', name), 'utf-8');

describe('hk-mk 어댑터', () => {
  const hk = parseHkMk(fixture('hankyung-finance.xml'), '한경');
  const mk = parseHkMk(fixture('mk-stock.xml'), '매경');

  it('한경 피드를 파싱하고 [한경] 라벨을 붙인다', () => {
    expect(hk).toHaveLength(2);
    expect(hk[0].title).toBe('[한경] 기관 순매수 상위 종목 점검…2차전지주 담았다');
  });

  it('매경 피드(CDATA)를 파싱한다', () => {
    expect(mk).toHaveLength(2);
    expect(mk[0].title).toContain('외국인, 이달 들어 코스피 3조원 순매수');
  });

  it('병합 시 시간 역순 — 매경 16:30 > 한경 16:05 > 한경 15:20 > 매경 14:55', () => {
    const merged = mergeNews([hk, mk]);
    expect(merged.map((m) => m.title.slice(0, 4))).toEqual(['[매경]', '[한경]', '[한경]', '[매경]']);
  });

  it('KST pubDate가 UTC ISO로 저장된다', () => {
    expect(hk[0].publishedAt).toBe('2026-07-07T07:05:00.000Z'); // 16:05 KST
  });
});
