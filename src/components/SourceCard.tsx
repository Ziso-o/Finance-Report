import type { SourceResult } from '../../shared/types';
import NewsItemRow from './NewsItemRow';

interface Props {
  result: SourceResult;
}

export default function SourceCard({ result }: Props) {
  const hasItems = result.items.length > 0;

  return (
    <section className="source-card">
      <header className="source-card-header">
        <h2>{result.sourceName}</h2>
      </header>

      {result.error && (
        <p className="card-error" title={result.error}>
          소스 오류: {result.error}
          {hasItems && ' (이전 데이터 표시 중)'}
        </p>
      )}

      {hasItems ? (
        <ul className="news-list">
          {result.items.map((item) => (
            <NewsItemRow key={item.id} item={item} />
          ))}
        </ul>
      ) : (
        !result.error && <p className="empty-note">표시할 항목이 없습니다</p>
      )}
    </section>
  );
}
