import { changeTone, formatPercent, formatPrice, formatRelativeTime, formatTime } from '@/lib/format';
import type { Quote } from '@/lib/types';
import { FavoriteButton } from './FavoriteButton';

interface AssetCardProps {
  quote: Quote;
  /** برای محاسبه «چند دقیقه پیش»؛ در تست‌ها هم قابل تزریق است */
  now?: number;
  favorite?: boolean;
  onToggleFavorite?: (id: string) => void;
}

/** کارت نمایش یک دارایی: نام، قیمت، درصد تغییر، زمان بروزرسانی و ستاره علاقه‌مندی */
export function AssetCard({ quote, now, favorite = false, onToggleFavorite }: AssetCardProps) {
  const tone = changeTone(quote.changePercent);
  const hasPrice = Number.isFinite(quote.price);

  return (
    <article className="asset-card" aria-label={quote.labelFa}>
      <header className="asset-card__head">
        <h3 className="asset-card__title">{quote.labelFa}</h3>
        {onToggleFavorite ? (
          <FavoriteButton
            active={favorite}
            label={quote.labelFa}
            onToggle={() => onToggleFavorite(quote.id)}
          />
        ) : null}
      </header>

      <div className="asset-card__body">
        {hasPrice ? (
          <>
            {/* بخش عددی جدا و LTR است تا ویرگول هزارگان در متن راست‌چین جابه‌جا نشود */}
            <p className="asset-card__price">
              <bdi className="asset-card__value" dir="ltr">
                {formatPrice(quote.price, {
                  quoteCurrency: quote.quoteCurrency,
                  decimals: quote.decimals,
                })}
              </bdi>
            </p>
            <p className="asset-card__unit">{quote.unitFa}</p>
          </>
        ) : (
          <p className="asset-card__price asset-card__price--empty">در حال دریافت…</p>
        )}

        {quote.changePercent === null ? null : (
          <p className="asset-card__change">
            <span
              className={`change-badge change-badge--${tone}`}
              aria-label={`تغییر ${formatPercent(quote.changePercent)}`}
            >
              <span aria-hidden="true">{tone === 'up' ? '▲' : tone === 'down' ? '▼' : '•'}</span>
              {formatPercent(quote.changePercent)}
            </span>
          </p>
        )}
      </div>

      <footer className="asset-card__foot">
        <span
          className="asset-card__time"
          title={quote.updatedAt ? `ساعت ${formatTime(quote.updatedAt)} به وقت تهران` : undefined}
        >
          {quote.updatedAt
            ? `بروزرسانی: ${formatRelativeTime(quote.updatedAt, now)}`
            : 'بدون زمان بروزرسانی'}
        </span>
        {quote.sourceName ? (
          <span className="asset-card__source">منبع: {quote.sourceName}</span>
        ) : null}
      </footer>
    </article>
  );
}
