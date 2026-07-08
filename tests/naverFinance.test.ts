import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { naverDatetimeToIso, parseNaverMainnews } from '../server/sources/kr/naverFinance';

const json = JSON.parse(readFileSync(join(__dirname, 'fixtures', 'naver-mainnews.json'), 'utf-8'));

describe('naver-finance 어댑터', () => {
  const items = parseNaverMainnews(json);

  it('articleId/officeId 없는 항목을 제외하고 파싱한다', () => {
    expect(items).toHaveLength(2);
  });

  it('n.news.naver.com 기사 링크를 조립한다', () => {
    const first = items.find((i) => i.title.includes('코스닥'));
    expect(first?.link).toBe('https://n.news.naver.com/mnews/article/008/0003987654');
  });

  it('HTML 엔티티를 복원하고 매체명을 붙인다', () => {
    const chip = items.find((i) => i.title.includes('반도체주'));
    expect(chip?.title).toBe('반도체주 동반 강세"삼성전자 2%대 상승" (한국경제TV)');
  });

  it('두 datetime 포맷(KST) 모두 UTC ISO로 변환하고 시간 역순 정렬한다', () => {
    // 15:42 KST가 14:10 KST보다 최신
    expect(items[0].publishedAt).toBe('2026-07-07T06:42:00.000Z');
    expect(items[1].publishedAt).toBe('2026-07-07T05:10:00.000Z');
  });

  it('루트가 객체({list: [...]})여도 수용한다', () => {
    expect(parseNaverMainnews({ list: json })).toHaveLength(2);
  });

  it('예상 외 응답이면 빈 배열', () => {
    expect(parseNaverMainnews('unexpected')).toEqual([]);
    expect(parseNaverMainnews(null)).toEqual([]);
  });
});

describe('naverDatetimeToIso', () => {
  it('잘못된 값은 빈 문자열', () => {
    expect(naverDatetimeToIso(undefined)).toBe('');
    expect(naverDatetimeToIso('nope')).toBe('');
  });
});
