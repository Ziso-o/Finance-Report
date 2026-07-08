import type { Market } from '../../shared/types';

interface Props {
  active: Market;
  onChange: (m: Market) => void;
}

const TABS: { id: Market; label: string }[] = [
  { id: 'kr', label: '국장' },
  { id: 'us', label: '미장' },
];

export default function TabBar({ active, onChange }: Props) {
  return (
    <nav className="tabbar" role="tablist" aria-label="시장 선택">
      {TABS.map((t) => (
        <button
          key={t.id}
          role="tab"
          aria-selected={active === t.id}
          className={`tab ${active === t.id ? 'tab-active' : ''}`}
          onClick={() => onChange(t.id)}
        >
          {t.label}
        </button>
      ))}
    </nav>
  );
}
