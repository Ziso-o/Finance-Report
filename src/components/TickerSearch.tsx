import { useEffect, useRef, useState } from 'react';
import type { TickerSearchResult } from '../../shared/ticker';

interface Props {
  onSelect: (symbol: string) => void;
}

const DEBOUNCE_MS = 300;

export default function TickerSearch({ onSelect }: Props) {
  const [q, setQ] = useState('');
  const [results, setResults] = useState<TickerSearchResult[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const query = q.trim();
    if (query.length < 1) {
      setResults([]);
      setOpen(false);
      return;
    }
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/ticker/search?q=${encodeURIComponent(query)}`);
        if (!res.ok) throw new Error(String(res.status));
        const body = (await res.json()) as { results: TickerSearchResult[] };
        setResults(body.results);
        setActive(0);
        setOpen(true);
      } catch {
        setResults([]);
      }
    }, DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  const select = (symbol: string) => {
    onSelect(symbol);
    setOpen(false);
    setQ('');
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!open || results.length === 0) {
      // 드롭다운 없이 Enter → 입력값을 심볼로 간주 (예: AAPL, 005930.KS)
      if (e.key === 'Enter' && q.trim()) select(q.trim().toUpperCase());
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      select(results[active].symbol);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <div className="ticker-search" ref={boxRef}>
      <input
        className="ticker-input"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onKeyDown={onKeyDown}
        onFocus={() => results.length > 0 && setOpen(true)}
        placeholder="티커 검색 (AAPL, 005930.KS, 삼성전자…)"
        aria-label="티커 검색"
      />
      {open && results.length > 0 && (
        <ul className="ticker-dropdown" role="listbox">
          {results.map((r, i) => (
            <li
              key={r.symbol}
              role="option"
              aria-selected={i === active}
              className={`ticker-option ${i === active ? 'ticker-option-active' : ''}`}
              onMouseEnter={() => setActive(i)}
              onMouseDown={(e) => {
                e.preventDefault();
                select(r.symbol);
              }}
            >
              <span className="ticker-symbol">{r.symbol}</span>
              <span className="ticker-name">{r.name}</span>
              <span className="ticker-exch">{r.exchange}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
