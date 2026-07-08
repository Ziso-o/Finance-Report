/** 초기 로딩 중 소스 카드 자리 표시 */
export default function SkeletonCard() {
  return (
    <section className="source-card" aria-busy="true">
      <div className="skeleton skeleton-title" />
      {[0, 1, 2].map((i) => (
        <div key={i} className="skeleton skeleton-line" />
      ))}
    </section>
  );
}
