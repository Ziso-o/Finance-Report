import type { NewsItem } from '../../shared/types';
import NewsItemRow from './NewsItemRow';

interface Props {
  items: NewsItem[];
  loading?: boolean;
}

/** 활성 탭과 무관하게 전체 소스의 최신 속보를 시간 역순으로 표시 */
export default function BreakingPanel({ items, loading = false }: Props) {
  return (
    <aside className="breaking-panel">
      <header className="breaking-header">
        <span className="breaking-badge">속보</span>
      </header>
      {items.length > 0 ? (
        <ul className="news-list">
          {items.map((item) => (
            <NewsItemRow key={`${item.source}-${item.id}`} item={item} showSource />
          ))}
        </ul>
      ) : (
        <p className="empty-note">{loading ? '속보를 불러오는 중…' : '표시할 속보가 없습니다'}</p>
      )}
    </aside>
  );
}
