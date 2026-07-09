import { useMemo, useState } from 'react';
import type { Market } from '../shared/types';
import TabBar from './components/TabBar';
import BreakingPanel from './components/BreakingPanel';
import SourceCard from './components/SourceCard';
import SkeletonCard from './components/SkeletonCard';
import TickerSearch from './components/TickerSearch';
import TickerPanel from './components/TickerPanel';
import { collectBreaking } from './lib/feed';
import { formatKstTime } from './lib/format';
import { useNewsFeed } from './lib/useNewsFeed';

export default function App() {
  const [market, setMarket] = useState<Market>('kr');
  const [ticker, setTicker] = useState<string | null>(null);
  const { results, lastUpdated, loading, error } = useNewsFeed();

  const breaking = useMemo(() => collectBreaking(results), [results]);
  const gridResults = results.filter((r) => r.market === market);
  const initialLoading = loading && results.length === 0;

  return (
    <div className="app">
      <header className="app-header">
        <h1 className="app-title">Market Risk Radar</h1>
        <TabBar active={market} onChange={setMarket} />
        <TickerSearch onSelect={setTicker} />
        <div className="last-updated">
          {error && <span className="status-error">갱신 실패: {error} · </span>}
          {lastUpdated
            ? `마지막 갱신 ${formatKstTime(lastUpdated)} KST`
            : loading
              ? '불러오는 중…'
              : '데이터 없음'}
        </div>
      </header>
      <div className="app-body">
        <BreakingPanel items={breaking} loading={initialLoading} />
        <main className="main-area">
          {ticker && <TickerPanel symbol={ticker} onClose={() => setTicker(null)} />}
          <div className="source-grid">
            {initialLoading
              ? [0, 1, 2, 3].map((i) => <SkeletonCard key={i} />)
              : gridResults.map((r) => <SourceCard key={r.source} result={r} />)}
            {!initialLoading && gridResults.length === 0 && (
              <p className="empty-note">
                {error ? `프록시에 연결할 수 없습니다 (${error}). server/proxy.ts 실행 여부를 확인하세요.` : '표시할 소스가 없습니다'}
              </p>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
