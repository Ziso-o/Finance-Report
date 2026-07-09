import { describe, expect, it } from 'vitest';
import type { Candle } from '../shared/ticker';
import {
  computeQuant,
  dailyReturns,
  detectCross,
  maxDrawdownPct,
  rsi,
  smaSeries,
  var95,
} from '../server/lib/quant';

function candlesFrom(closes: number[]): Candle[] {
  return closes.map((c, i) => ({
    t: new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10),
    o: c,
    h: c * 1.01,
    l: c * 0.99,
    c,
    v: 1000,
  }));
}

describe('smaSeries', () => {
  it('창이 차기 전은 null, 이후는 이동평균', () => {
    expect(smaSeries([1, 2, 3, 4, 5], 3)).toEqual([null, null, 2, 3, 4]);
  });
});

describe('dailyReturns', () => {
  it('단순수익률을 계산한다', () => {
    expect(dailyReturns([100, 110, 99])).toEqual([0.10000000000000009, -0.09999999999999998]);
  });
});

describe('maxDrawdownPct', () => {
  it('고점 대비 최대 낙폭(%)', () => {
    // 100 → 120 → 90: 낙폭 = 90/120 - 1 = -25%
    expect(maxDrawdownPct([100, 120, 90, 110])).toBeCloseTo(-25, 6);
  });

  it('단조 상승이면 0', () => {
    expect(maxDrawdownPct([1, 2, 3])).toBe(0);
  });

  it('데이터 1개면 null', () => {
    expect(maxDrawdownPct([100])).toBeNull();
  });
});

describe('rsi', () => {
  it('연속 상승이면 100', () => {
    const closes = Array.from({ length: 20 }, (_, i) => 100 + i);
    expect(rsi(closes)).toBe(100);
  });

  it('연속 하락이면 0', () => {
    const closes = Array.from({ length: 20 }, (_, i) => 100 - i);
    expect(rsi(closes)).toBeCloseTo(0, 6);
  });

  it('상승/하락 균형이면 50 부근', () => {
    const closes = Array.from({ length: 30 }, (_, i) => 100 + (i % 2)); // +1/-1 반복
    const v = rsi(closes)!;
    expect(v).toBeGreaterThan(40);
    expect(v).toBeLessThan(60);
  });

  it('데이터 부족 시 null', () => {
    expect(rsi([1, 2, 3])).toBeNull();
  });
});

describe('var95', () => {
  it('5% 분위 손실률을 양수로 반환한다', () => {
    // -5%가 최악 수익률 100개 중 5번째 이하가 되도록 구성
    const rets = [...Array.from({ length: 95 }, () => 0.001), ...Array.from({ length: 5 }, () => -0.05)];
    expect(var95(rets)).toBeCloseTo(5, 6);
  });

  it('표본 20개 미만이면 null', () => {
    expect(var95([0.01, -0.01])).toBeNull();
  });
});

describe('detectCross', () => {
  it('골든크로스 감지', () => {
    const s20 = [1, 1, 2, 3];
    const s60 = [2, 2, 2, 2];
    expect(detectCross(s20, s60)).toBe('golden');
  });

  it('데드크로스 감지', () => {
    const s20 = [3, 3, 2, 1];
    const s60 = [2, 2, 2, 2];
    expect(detectCross(s20, s60)).toBe('dead');
  });

  it('교차 없으면 null', () => {
    expect(detectCross([3, 3, 3], [2, 2, 2])).toBeNull();
  });
});

describe('computeQuant', () => {
  it('상승 시계열의 기본 지표', () => {
    const closes = Array.from({ length: 80 }, (_, i) => 100 * 1.005 ** i);
    const q = computeQuant(candlesFrom(closes));
    expect(q.latest).toBeCloseTo(closes[79], 6);
    expect(q.periodReturnPct).toBeCloseTo((closes[79] / closes[0] - 1) * 100, 6);
    expect(q.dayChangePct).toBeCloseTo(0.5, 6);
    expect(q.maxDrawdownPct).toBe(0);
    expect(q.rsi14).toBe(100);
    expect(q.sma20).not.toBeNull();
    expect(q.sma60).not.toBeNull();
    expect(q.periodHigh).toBeCloseTo(closes[79], 6);
    expect(q.fromHighPct).toBeCloseTo(0, 6);
    // 일정 수익률(변동성 0에 가까움) → 샤프 매우 큼, 신호에 상승 추세 포함
    expect(q.signals.some((s) => s.text.includes('상승 추세'))).toBe(true);
  });

  it('빈 데이터도 안전하다', () => {
    const q = computeQuant([]);
    expect(q.latest).toBe(0);
    expect(q.periodReturnPct).toBeNull();
    expect(q.rsi14).toBeNull();
  });
});
