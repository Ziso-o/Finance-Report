/** 가격/수치 표시 헬퍼 — 통화별 소수 자릿수, 부호 있는 %, 축약 거래량 */

export function formatPrice(v: number, currency: string): string {
  const digits = currency === 'KRW' ? 0 : 2;
  return `${v.toLocaleString('ko-KR', { minimumFractionDigits: digits, maximumFractionDigits: digits })}${
    currency === 'KRW' ? '원' : ` ${currency}`
  }`;
}

export function formatAxisPrice(v: number, currency: string): string {
  const digits = currency === 'KRW' ? 0 : v < 10 ? 2 : v < 1000 ? 1 : 0;
  return v.toLocaleString('ko-KR', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export function formatSignedPct(v: number | null, digits = 2): string {
  if (v == null) return '—';
  const sign = v > 0 ? '+' : '';
  return `${sign}${v.toFixed(digits)}%`;
}

export function formatVolume(v: number): string {
  if (v >= 1e9) return `${(v / 1e9).toFixed(1)}B`;
  if (v >= 1e6) return `${(v / 1e6).toFixed(1)}M`;
  if (v >= 1e3) return `${(v / 1e3).toFixed(1)}K`;
  return String(v);
}

/** 등락 부호 → 국내 관례 색 클래스 (상승 빨강 / 하락 파랑) */
export function toneClass(v: number | null): string {
  if (v == null || v === 0) return 'tone-flat';
  return v > 0 ? 'tone-up' : 'tone-down';
}
