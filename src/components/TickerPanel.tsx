import { useEffect, useState } from 'react';
import type { ChartRange, TickerChart } from '../../shared/ticker';
import { CHART_RANGES } from '../../shared/ticker';
import CandleChart from './CandleChart';
import { formatPrice, formatSignedPct, toneClass } from '../lib/priceFormat';

interface Props {
  symbol: string;
  onClose: () => void;
}

interface Tile {
  label: string;
  value: string;
  tone?: string;
}

function buildTiles(data: TickerChart): Tile[] {
  const q = data.quant;
  return [
    { label: '기간 수익률', value: formatSignedPct(q.periodReturnPct), tone: toneClass(q.periodReturnPct) },
    { label: '연환산 변동성', value: q.annualVolPct != null ? `${q.annualVolPct.toFixed(1)}%` : '—' },
    { label: '샤프 (rf=0)', value: q.sharpe != null ? q.sharpe.toFixed(2) : '—', tone: toneClass(q.sharpe) },
    { label: '최대 낙폭 (MDD)', value: q.maxDrawdownPct != null ? `${q.maxDrawdownPct.toFixed(1)}%` : '—', tone: 'tone-down' },
    { label: 'RSI (14)', value: q.rsi14 != null ? q.rsi14.toFixed(1) : '—' },
    { label: 'VaR 95% (1일)', value: q.var95Pct != null ? `-${q.var95Pct.toFixed(2)}%` : '—', tone: 'tone-down' },
    { label: '구간 고점 대비', value: formatSignedPct(q.fromHighPct, 1), tone: toneClass(q.fromHighPct) },
    { label: '구간 저점 대비', value: formatSignedPct(q.fromLowPct, 1), tone: toneClass(q.fromLowPct) },
  ];
}

export default function TickerPanel({ symbol, onClose }: Props) {
  const [range, setRange] = useState<ChartRange>('1y');
  const [data, setData] = useState<TickerChart | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    (async () => {
      try {
        const res = await fetch(`/api/ticker/chart?symbol=${encodeURIComponent(symbol)}&range=${range}`);
        const body = await res.json();
        if (!res.ok) throw new Error(body.error ?? `HTTP ${res.status}`);
        if (!cancelled) setData(body as TickerChart);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : String(e));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [symbol, range]);

  return (
    <section className="ticker-panel">
      <header className="ticker-panel-header">
        <div>
          <h2 className="ticker-title">
            {data ? data.name : symbol} <span className="ticker-sub">{data?.symbol ?? ''}</span>
          </h2>
          {data && data.quant.latest > 0 && (
            <div className="ticker-price">
              <strong>{formatPrice(data.quant.latest, data.currency)}</strong>
              <span className={toneClass(data.quant.dayChangePct)}>
                {formatSignedPct(data.quant.dayChangePct)}
              </span>
            </div>
          )}
        </div>
        <div className="ticker-controls">
          <div className="range-buttons" role="group" aria-label="기간 선택">
            {CHART_RANGES.map((r) => (
              <button
                key={r.id}
                className={`range-btn ${range === r.id ? 'range-btn-active' : ''}`}
                onClick={() => setRange(r.id)}
              >
                {r.label}
              </button>
            ))}
          </div>
          <button className="close-btn" onClick={onClose} aria-label="티커 패널 닫기">✕ 닫기</button>
        </div>
      </header>

      {loading && <p className="empty-note">차트를 불러오는 중…</p>}
      {error && <p className="card-error">조회 실패: {error}</p>}

      {data && !loading && !error && (
        <>
          <CandleChart candles={data.candles} sma20={data.sma20} sma60={data.sma60} currency={data.currency} />

          {data.quant.signals.length > 0 && (
            <div className="signal-row">
              {data.quant.signals.map((s) => (
                <span key={s.text} className={`signal-badge signal-${s.tone}`}>{s.text}</span>
              ))}
            </div>
          )}

          <div className="quant-grid">
            {buildTiles(data).map((t) => (
              <div key={t.label} className="quant-tile">
                <div className="quant-label">{t.label}</div>
                <div className={`quant-value ${t.tone ?? ''}`}>{t.value}</div>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
