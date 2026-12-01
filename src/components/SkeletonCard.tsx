/** اسکلت بارگذاری کارت، تا چیدمان صفحه هنگام دریافت داده نپرد */
export function SkeletonCard() {
  return (
    <div className="asset-card asset-card--skeleton" aria-hidden="true">
      <div className="skeleton skeleton--line skeleton--w60" />
      <div className="skeleton skeleton--line skeleton--lg skeleton--w80" />
      <div className="skeleton skeleton--line skeleton--w40" />
    </div>
  );
}
