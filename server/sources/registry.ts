import type { NewsItem, SourceDef } from '../../shared/types';
import { SOURCES } from '../../shared/sources';

export interface SourceAdapter {
  def: SourceDef;
  fetchItems(): Promise<NewsItem[]>;
}

const adapters = new Map<string, SourceAdapter>();

export function registerAdapter(id: string, fetchItems: () => Promise<NewsItem[]>): void {
  const def = SOURCES.find((s) => s.id === id);
  if (!def) throw new Error(`unknown source id: ${id}`);
  adapters.set(id, { def, fetchItems });
}

export function getAdapter(id: string): SourceAdapter | undefined {
  return adapters.get(id);
}

export function listAdapters(): SourceAdapter[] {
  return [...adapters.values()];
}
