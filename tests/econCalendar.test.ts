import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseCalendar, type FfEvent } from '../server/sources/us/econCalendar';

const events = JSON.parse(
  readFileSync(join(__dirname, 'fixtures', 'ff-calendar.json'), 'utf-8'),
) as FfEvent[];

// 기준 시각: 2026-07-07 15:00 KST
const NOW = new Date('2026-07-07T06:00:00Z');

describe('econ-calendar 어댑터', () => {
  const items = parseCalendar(events, NOW);

  it('당일(KST) High 전체 + Medium USD만 포함한다', () => {
    // CPI(High USD) + Crude Oil(Medium USD). EUR Medium 제외.
    expect(items).toHaveLength(2);
    expect(items[0].title).toContain('CPI m/m');
    expect(items[1].title).toContain('Crude Oil Inventories');
  });

  it('KST 자정을 넘는 이벤트(GBP 15:00 UTC = 익일 00:00 KST)는 제외한다', () => {
    expect(items.some((i) => i.title.includes('Bailey'))).toBe(false);
  });

  it('다른 날짜 이벤트(7/9)는 제외한다', () => {
    expect(items.some((i) => i.title.includes('Retail Sales'))).toBe(false);
  });

  it('제목에 KST 시각과 예상/이전 값이 들어간다', () => {
    expect(items[0].title).toBe('21:30 KST — [USD] CPI m/m (예상 0.2%, 이전 0.1%)');
  });

  it('이벤트 시간 오름차순 정렬', () => {
    expect(items[0].publishedAt <= items[1].publishedAt).toBe(true);
  });
});
