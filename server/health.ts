/**
 * 프록시 헬스체크 — VERIFIER 신호 3.
 * 등록된 각 소스가 최근 24시간 내 항목을 1건 이상 반환하는지 실측 확인.
 * 하나라도 실패하면 exit 1.
 *
 * 주의: 네트워크 정책이 뉴스 호스트를 차단하는 샌드박스에서는 실행 불가
 * (STATE.md 회차 2 기록 참조). 로컬/배포 환경에서 실행할 것.
 */
import './sources/index';
import { listAdapters } from './sources/registry';

const DAY_MS = 24 * 60 * 60 * 1000;

async function main(): Promise<void> {
  const adapters = listAdapters();
  if (adapters.length === 0) {
    console.error('[health] 등록된 소스가 없습니다');
    process.exit(1);
  }

  let failed = 0;
  for (const a of adapters) {
    try {
      const items = await a.fetchItems();
      const recent = items.filter((it) => {
        const t = new Date(it.publishedAt).getTime();
        return !Number.isNaN(t) && Math.abs(Date.now() - t) < DAY_MS;
      });
      if (recent.length >= 1) {
        console.log(`[health] PASS ${a.def.id} — 24h 내 ${recent.length}건 (전체 ${items.length}건)`);
      } else {
        failed += 1;
        console.error(`[health] FAIL ${a.def.id} — 24h 내 항목 0건 (전체 ${items.length}건)`);
      }
    } catch (e) {
      failed += 1;
      console.error(`[health] FAIL ${a.def.id} — ${e instanceof Error ? e.message : e}`);
    }
  }

  process.exit(failed > 0 ? 1 : 0);
}

void main();
