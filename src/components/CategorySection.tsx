'use client';

import { CATEGORY_META, assetsInCategory } from '@/lib/config';
import type { CategoryResult } from '@/lib/types';
import { AssetCard } from './AssetCard';
import { ErrorBox } from './ErrorBox';
import { SkeletonCard } from './SkeletonCard';

interface CategorySectionProps {
  result: CategoryResult;
  loading: boolean;
  refreshing: boolean;
  onRetry: () => void;
  now?: number;
  isFavorite?: (id: string) => boolean;
  onToggleFavorite?: (id: string) => void;
}

/**
 * یک بخش مستقل از صفحه (ارز، طلا، بازار جهانی، رمزارز).
 * تا وقتی نرخی نرسیده، به‌جای عدد ساختگی اسکلت نمایش می‌دهد و خطای یک بخش
 * هیچ تأثیری روی بخش‌های دیگر ندارد.
 */
export function CategorySection({
  result,
  loading,
  refreshing,
  onRetry,
  now,
  isFavorite,
  onToggleFavorite,
}: CategorySectionProps) {
  const meta = CATEGORY_META[result.category];
  const titleId = `cat-title-${result.category}`;
  const showSkeletons = loading && result.quotes.length === 0 && !result.error;
  const skeletonCount = assetsInCategory(result.category).length;

  return (
    <section
      className="category"
      id={`cat-${result.category}`}
      aria-labelledby={titleId}
      aria-busy={showSkeletons || undefined}
    >
      <div className="category__head">
        <h2 id={titleId} className="category__title">
          {meta.title}
        </h2>
        <p className="category__desc">{meta.description}</p>
      </div>

      {result.error ? (
        <ErrorBox
          title={`خطا در دریافت ${meta.title}`}
          message={result.error}
          onRetry={onRetry}
          busy={refreshing}
        />
      ) : showSkeletons ? (
        <div className="asset-grid">
          {Array.from({ length: skeletonCount }, (_, index) => (
            <SkeletonCard key={index} />
          ))}
        </div>
      ) : (
        <div className="asset-grid">
          {result.quotes.map((quote) => (
            <AssetCard
              key={quote.id}
              quote={quote}
              now={now}
              favorite={isFavorite ? isFavorite(quote.id) : false}
              onToggleFavorite={onToggleFavorite}
            />
          ))}
        </div>
      )}
    </section>
  );
}
