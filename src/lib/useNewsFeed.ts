import { useCallback, useEffect, useRef, useState } from 'react';
import type { SourceResult } from '../../shared/types';

export const POLL_INTERVAL_MS = 60_000;

interface FeedState {
  results: SourceResult[];
  lastUpdated: Date | null;
  loading: boolean;
  error: string | null;
}

/** /api/all을 60초 주기로 폴링. 실패 시 직전 데이터 유지 + error 세팅 */
export function useNewsFeed(intervalMs = POLL_INTERVAL_MS): FeedState & { refresh: () => void } {
  const [state, setState] = useState<FeedState>({
    results: [],
    lastUpdated: null,
    loading: true,
    error: null,
  });
  const timer = useRef<ReturnType<typeof setInterval>>();

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/all');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const results = (await res.json()) as SourceResult[];
      setState({ results, lastUpdated: new Date(), loading: false, error: null });
    } catch (e) {
      setState((prev) => ({
        ...prev,
        loading: false,
        error: e instanceof Error ? e.message : String(e),
      }));
    }
  }, []);

  useEffect(() => {
    void load();
    timer.current = setInterval(() => void load(), intervalMs);
    return () => clearInterval(timer.current);
  }, [load, intervalMs]);

  return { ...state, refresh: () => void load() };
}
