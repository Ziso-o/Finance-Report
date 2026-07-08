/** 공용 fetch 헬퍼 — UA 지정, 타임아웃, 429 발생 시 호스트별 백오프 */

const UA =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36 MarketRiskRadar/0.1 (personal dashboard)';

const backoffUntil = new Map<string, number>();
const BACKOFF_MS = 5 * 60_000;

export class SourceFetchError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = 'SourceFetchError';
  }
}

export async function fetchText(url: string, headers: Record<string, string> = {}): Promise<string> {
  const host = new URL(url).host;
  const until = backoffUntil.get(host) ?? 0;
  if (Date.now() < until) {
    throw new SourceFetchError(`backoff active for ${host} (429 수신, ${new Date(until).toISOString()}까지 대기)`, 429);
  }

  const res = await fetch(url, {
    headers: { 'user-agent': UA, ...headers },
    signal: AbortSignal.timeout(15_000),
    redirect: 'follow',
  });

  if (res.status === 429) {
    backoffUntil.set(host, Date.now() + BACKOFF_MS);
    throw new SourceFetchError(`429 Too Many Requests from ${host} — ${BACKOFF_MS / 60000}분 백오프`, 429);
  }
  if (!res.ok) {
    throw new SourceFetchError(`HTTP ${res.status} from ${url}`, res.status);
  }
  return res.text();
}

export async function fetchJson<T>(url: string, headers: Record<string, string> = {}): Promise<T> {
  const body = await fetchText(url, { accept: 'application/json', ...headers });
  return JSON.parse(body) as T;
}
