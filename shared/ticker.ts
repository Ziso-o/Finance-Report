/** 티커 차트/퀀트 분석 공유 타입 */

export interface Candle {
  /** ISO 날짜 (일봉) */
  t: string;
  o: number;
  h: number;
  l: number;
  c: number;
  v: number;
}

export type ChartRange = '3mo' | '6mo' | '1y' | '3y';

export const CHART_RANGES: { id: ChartRange; label: string }[] = [
  { id: '3mo', label: '3개월' },
  { id: '6mo', label: '6개월' },
  { id: '1y', label: '1년' },
  { id: '3y', label: '3년' },
];

export interface QuantSignal {
  /** good = 강세 신호, bad = 약세 신호, info = 중립 */
  tone: 'good' | 'bad' | 'info';
  text: string;
}

export interface QuantMetrics {
  latest: number;
  /** 전일 대비 % */
  dayChangePct: number | null;
  /** 조회 구간 수익률 % */
  periodReturnPct: number | null;
  /** 연환산 변동성 % (일수익률 std × √252) */
  annualVolPct: number | null;
  /** 연환산 샤프 (rf=0) */
  sharpe: number | null;
  /** 최대 낙폭 % (음수) */
  maxDrawdownPct: number | null;
  rsi14: number | null;
  sma20: number | null;
  sma60: number | null;
  /** 구간 내 최고/최저 종가 */
  periodHigh: number;
  periodLow: number;
  /** 최고가 대비 이격 % (음수), 최저가 대비 % (양수) */
  fromHighPct: number;
  fromLowPct: number;
  /** 1일 역사적 VaR 95% — 손실률 % (양수 표기) */
  var95Pct: number | null;
  signals: QuantSignal[];
}

export interface TickerSearchResult {
  symbol: string;
  name: string;
  exchange: string;
  type: string;
}

export interface TickerChart {
  symbol: string;
  name: string;
  currency: string;
  range: ChartRange;
  candles: Candle[];
  /** 차트 오버레이용 SMA 시리즈 (candles와 같은 길이, 앞부분 null) */
  sma20: (number | null)[];
  sma60: (number | null)[];
  quant: QuantMetrics;
  fetchedAt: string;
  error?: string;
}
