import { describe, expect, it } from 'vitest';
import { SOURCES, sourcesByMarket } from '../shared/sources';

describe('source registry', () => {
  it('국장/미장 각각 4개 소스가 등록되어 있다', () => {
    expect(sourcesByMarket('kr')).toHaveLength(4);
    expect(sourcesByMarket('us')).toHaveLength(4);
  });

  it('소스 id는 중복이 없다', () => {
    const ids = SOURCES.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
