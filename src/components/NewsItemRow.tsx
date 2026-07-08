import type { NewsItem } from '../../shared/types';
import { formatKst } from '../lib/format';

interface Props {
  item: NewsItem;
  showSource?: boolean;
}

export default function NewsItemRow({ item, showSource = false }: Props) {
  return (
    <li className="news-item">
      <a href={item.link} target="_blank" rel="noopener noreferrer" className="news-link">
        {item.title}
      </a>
      <div className="news-meta">
        {showSource && <span className="news-source">{item.sourceName}</span>}
        <time className="news-time">{formatKst(item.publishedAt)}</time>
      </div>
    </li>
  );
}
