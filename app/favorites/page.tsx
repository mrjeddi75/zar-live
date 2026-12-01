'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { CategorySection } from '@/components/CategorySection';
import { ErrorBox } from '@/components/ErrorBox';
import { ThemeToggle } from '@/components/ThemeToggle';
import { useFavorites } from '@/hooks/useFavorites';
import { useMarketData } from '@/hooks/useMarketData';
import { filterByFavorites } from '@/lib/favorites';
import { formatRelativeTime } from '@/lib/format';

/**
 * صفحه علاقه‌مندی‌ها: همان کارت‌های صفحه اصلی، فقط برای دارایی‌هایی که
 * کاربر با ستاره انتخاب کرده است. فهرست در localStorage مرورگر ذخیره می‌شود.
 */
export default function FavoritesPage() {
  const { results, status, lastUpdated, refresh, globalError } = useMarketData();
  const { favorites, ready, isFavorite, toggle, clear } = useFavorites();
  const [now, setNow] = useState<number>(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const refreshing = status === 'loading' || status === 'refreshing';
  const filtered = results
    .map((result) => ({ ...result, quotes: filterByFavorites(result.quotes, favorites) }))
    .filter((result) => result.quotes.length > 0);

  const hasFavorites = favorites.length > 0;

  return (
    <main className="page page--favorites">
      <header className="topbar">
        <div className="topbar__brand">
          <Link className="icon-btn" href="/" aria-label="بازگشت به صفحه اصلی" title="صفحه اصلی">
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
              <path
                d="M9.5 6l6 6-6 6"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </Link>
          <div className="topbar__titles">
            <h1 className="topbar__title">علاقه‌مندی‌ها</h1>
            <p className="topbar__subtitle">
              {hasFavorites
                ? `${favorites.length.toLocaleString('fa-IR')} دارایی انتخاب‌شده`
                : 'هنوز دارایی‌ای انتخاب نکرده‌اید'}
            </p>
          </div>
        </div>

        <div className="topbar__actions">
          <ThemeToggle />
          {hasFavorites ? (
            <button type="button" className="btn btn--ghost btn--sm" onClick={clear}>
              پاک کردن
            </button>
          ) : null}
          <button type="button" className="btn btn--primary" onClick={refresh} disabled={refreshing}>
            {refreshing ? 'بروزرسانی…' : 'بروزرسانی'}
          </button>
        </div>
      </header>

      <p className="statusline" aria-live="polite">
        {lastUpdated ? `آخرین بروزرسانی: ${formatRelativeTime(lastUpdated, now)}` : 'در حال دریافت داده…'}
      </p>

      {globalError ? (
        <ErrorBox title="مشکل در دریافت داده" message={globalError} onRetry={refresh} busy={refreshing} />
      ) : null}

      {!ready || (status === 'loading' && !lastUpdated) ? (
        <p className="empty-state">در حال خواندن علاقه‌مندی‌ها…</p>
      ) : !hasFavorites ? (
        <div className="empty-state empty-state--card">
          <h2>هنوز ستاره‌ای نزده‌اید</h2>
          <p>
            در صفحه اصلی روی ستاره هر کارت بزنید تا آن دارایی اینجا کنار بقیه بیاید. فهرست فقط در
            همین مرورگر ذخیره می‌شود و نیازی به حساب کاربری ندارد.
          </p>
          <Link className="btn btn--primary" href="/">
            رفتن به صفحه اصلی
          </Link>
        </div>
      ) : (
        <div className="categories">
          {filtered.map((result) => (
            <CategorySection
              key={result.category}
              result={result}
              loading={false}
              refreshing={refreshing}
              onRetry={refresh}
              now={now}
              isFavorite={isFavorite}
              onToggleFavorite={toggle}
            />
          ))}
        </div>
      )}
    </main>
  );
}
