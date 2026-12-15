/** اسکلت بارگذاری کارت، هم‌ساختار با کارت واقعی تا چیدمان هنگام دریافت داده نپرد */
export function SkeletonCard() {
  return (
    <div className="asset-card asset-card--skeleton" aria-hidden="true">
      <header className="asset-card__head">
        <div className="skeleton skeleton--title" />
      </header>
      <div className="asset-card__body">
        <div className="skeleton skeleton--price" />
        <div className="skeleton skeleton--unit" />
        <div className="skeleton skeleton--badge" />
      </div>
      <footer className="asset-card__foot">
        <div className="skeleton skeleton--foot" />
        <div className="skeleton skeleton--foot skeleton--short" />
      </footer>
    </div>
  );
}
