import { freshnessOf } from '@/lib/derived';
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
  const freshness = freshnessOf(quote.updatedAt, now);
  const relative = quote.updatedAt ? formatRelativeTime(quote.updatedAt, now) : null;
  const hasBubble = typeof quote.bubblePercent === 'number' && Number.isFinite(quote.bubblePercent);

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
            {hasBubble ? (
              <p
                className="asset-card__bubble"
                title="درصد اختلاف قیمت بازار با ارزش ذاتی طلای سکه (تقریبی، بر پایه انس و دلار آزاد)"
              >
                حباب {formatPercent(quote.bubblePercent)}
              </p>
            ) : null}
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
          className={`asset-card__time${freshness === 'stale' ? ' asset-card__time--stale' : ''}`}
          title={
            quote.updatedAt
              ? `ساعت ${formatTime(quote.updatedAt)} به وقت تهران${
                  freshness === 'daily' ? ' — نرخ روزانه (بازار بسته)' : ''
                }`
              : undefined
          }
        >
          {freshness === 'daily'
            ? `نرخ روزانه · ${relative}`
            : quote.updatedAt && freshness !== 'unknown'
              ? freshness === 'stale'
                ? `داده کهنه · ${relative}`
                : `بروزرسانی: ${relative}`
              : 'زمان بروزرسانی نامعلوم'}
        </span>
        {quote.sourceName ? (
          <span className="asset-card__source">منبع: {quote.sourceName}</span>
        ) : null}
      </footer>
    </article>
  );
}
