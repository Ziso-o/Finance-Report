/** 타임존 벽시계 시각 → UTC 변환 (외부 tz 라이브러리 없이 Intl 사용) */

function tzOffsetMs(utc: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(utc);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  // hourCycle 구현에 따라 자정이 24로 나올 수 있음
  const wall = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour') % 24, get('minute'), get('second'));
  return wall - utc.getTime();
}

/**
 * timeZone의 벽시계 (y, mo(1-12), d, h, mi)를 UTC ISO로 변환.
 * DST 경계 보정을 위해 오프셋을 2회 반복 적용.
 */
export function wallTimeToIso(
  timeZone: string,
  y: number,
  mo: number,
  d: number,
  h: number,
  mi: number,
): string {
  const wall = Date.UTC(y, mo - 1, d, h, mi);
  let ts = wall;
  for (let i = 0; i < 2; i++) {
    ts = wall - tzOffsetMs(new Date(ts), timeZone);
  }
  return new Date(ts).toISOString();
}

/** 해당 타임존의 '오늘' 날짜 (y, mo 1-12, d) */
export function todayInTz(timeZone: string, now = new Date()): { y: number; mo: number; d: number } {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  return { y: get('year'), mo: get('month'), d: get('day') };
}
