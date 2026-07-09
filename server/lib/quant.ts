import type { Candle, QuantMetrics, QuantSignal } from '../../shared/ticker';

/** 연환산 기준 거래일수 */
const TRADING_DAYS = 252;

/** 단순이동평균 시리즈 — 입력과 같은 길이, 창이 차기 전은 null */
export function smaSeries(values: number[], window: number): (number | null)[] {
  const out: (number | null)[] = new Array(values.length).fill(null);
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    sum += values[i];
    if (i >= window) sum -= values[i - window];
    if (i >= window - 1) out[i] = sum / window;
  }
  return out;
}

/** 일간 단순수익률 */
export function dailyReturns(closes: number[]): number[] {
  const out: number[] = [];
  for (let i = 1; i < closes.length; i++) {
    if (closes[i - 1] > 0) out.push(closes[i] / closes[i - 1] - 1);
  }
  return out;
}

function mean(xs: number[]): number {
  return xs.reduce((a, b) => a + b, 0) / xs.length;
}

function std(xs: number[]): number {
  if (xs.length < 2) return 0;
  const m = mean(xs);
  return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / (xs.length - 1));
}

/** 최대 낙폭(MDD) — 음수 %(예: -23.4) */
export function maxDrawdownPct(closes: number[]): number | null {
  if (closes.length < 2) return null;
  let peak = closes[0];
  let mdd = 0;
  for (const c of closes) {
    if (c > peak) peak = c;
    const dd = c / peak - 1;
    if (dd < mdd) mdd = dd;
  }
  return mdd * 100;
}

/** RSI(14) — Wilder 평활. 데이터 부족 시 null */
export function rsi(closes: number[], period = 14): number | null {
  if (closes.length < period + 1) return null;
  let gain = 0;
  let loss = 0;
  for (let i = 1; i <= period; i++) {
    const d = closes[i] - closes[i - 1];
    if (d >= 0) gain += d;
    else loss -= d;
  }
  let avgGain = gain / period;
  let avgLoss = loss / period;
  for (let i = period + 1; i < closes.length; i++) {
    const d = closes[i] - closes[i - 1];
    avgGain = (avgGain * (period - 1) + Math.max(d, 0)) / period;
    avgLoss = (avgLoss * (period - 1) + Math.max(-d, 0)) / period;
  }
  if (avgLoss === 0) return 100;
  return 100 - 100 / (1 + avgGain / avgLoss);
}

/** 역사적 VaR 95% — 일수익률 5% 분위 손실률(양수 %). 표본 부족 시 null */
export function var95(returns: number[]): number | null {
  if (returns.length < 20) return null;
  const sorted = [...returns].sort((a, b) => a - b);
  // n개 중 ceil(0.05n)번째 최악 수익률 (예: 100개면 5번째)
  const idx = Math.max(0, Math.ceil(sorted.length * 0.05) - 1);
  return -sorted[idx] * 100;
}

/** SMA20/60 교차 신호 — 최근 lookback 세션 내 교차 발생 여부 */
export function detectCross(
  sma20: (number | null)[],
  sma60: (number | null)[],
  lookback = 5,
): 'golden' | 'dead' | null {
  for (let i = sma20.length - 1; i > 0 && i > sma20.length - 1 - lookback; i--) {
    const a20 = sma20[i];
    const a60 = sma60[i];
    const p20 = sma20[i - 1];
    const p60 = sma60[i - 1];
    if (a20 == null || a60 == null || p20 == null || p60 == null) break;
    if (p20 <= p60 && a20 > a60) return 'golden';
    if (p20 >= p60 && a20 < a60) return 'dead';
  }
  return null;
}

function buildSignals(m: Omit<QuantMetrics, 'signals'>, cross: 'golden' | 'dead' | null): QuantSignal[] {
  const s: QuantSignal[] = [];
  if (cross === 'golden') s.push({ tone: 'good', text: '골든크로스(SMA20↑60) 최근 발생' });
  if (cross === 'dead') s.push({ tone: 'bad', text: '데드크로스(SMA20↓60) 최근 발생' });
  if (m.sma20 != null && m.sma60 != null) {
    if (m.latest > m.sma20 && m.latest > m.sma60) s.push({ tone: 'good', text: '주가가 SMA20·60 위 (상승 추세)' });
    else if (m.latest < m.sma20 && m.latest < m.sma60) s.push({ tone: 'bad', text: '주가가 SMA20·60 아래 (하락 추세)' });
  }
  if (m.rsi14 != null) {
    if (m.rsi14 >= 70) s.push({ tone: 'bad', text: `RSI ${m.rsi14.toFixed(0)} — 과매수 구간` });
    else if (m.rsi14 <= 30) s.push({ tone: 'good', text: `RSI ${m.rsi14.toFixed(0)} — 과매도 구간` });
  }
  if (m.fromHighPct >= -2) s.push({ tone: 'info', text: '구간 고점 2% 이내 (신고가 영역)' });
  else if (m.fromHighPct <= -20) s.push({ tone: 'info', text: `고점 대비 ${m.fromHighPct.toFixed(0)}% (약세장 낙폭)` });
  return s;
}

/** 캔들 시계열 → 퀀트 지표 일괄 계산 */
export function computeQuant(candles: Candle[]): QuantMetrics {
  const closes = candles.map((c) => c.c);
  const latest = closes[closes.length - 1] ?? 0;
  const prev = closes.length > 1 ? closes[closes.length - 2] : null;
  const rets = dailyReturns(closes);
  const s20 = smaSeries(closes, 20);
  const s60 = smaSeries(closes, 60);
  const vol = rets.length >= 2 ? std(rets) : null;
  const periodHigh = Math.max(...closes);
  const periodLow = Math.min(...closes);

  const base: Omit<QuantMetrics, 'signals'> = {
    latest,
    dayChangePct: prev != null && prev > 0 ? (latest / prev - 1) * 100 : null,
    periodReturnPct: closes.length > 1 && closes[0] > 0 ? (latest / closes[0] - 1) * 100 : null,
    annualVolPct: vol != null ? vol * Math.sqrt(TRADING_DAYS) * 100 : null,
    sharpe: vol != null && vol > 0 ? (mean(rets) / vol) * Math.sqrt(TRADING_DAYS) : null,
    maxDrawdownPct: maxDrawdownPct(closes),
    rsi14: rsi(closes),
    sma20: s20[s20.length - 1] ?? null,
    sma60: s60[s60.length - 1] ?? null,
    periodHigh,
    periodLow,
    fromHighPct: periodHigh > 0 ? (latest / periodHigh - 1) * 100 : 0,
    fromLowPct: periodLow > 0 ? (latest / periodLow - 1) * 100 : 0,
    var95Pct: var95(rets),
  };

  return { ...base, signals: buildSignals(base, detectCross(s20, s60)) };
}
