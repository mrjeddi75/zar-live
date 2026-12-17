'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { CategoryNav } from '@/components/CategoryNav';
import { CategorySection } from '@/components/CategorySection';
import { DashboardControls } from '@/components/DashboardControls';
import { ErrorBox } from '@/components/ErrorBox';
import { InstallButton } from '@/components/InstallButton';
import { ThemeToggle } from '@/components/ThemeToggle';
import { useFavorites } from '@/hooks/useFavorites';
import { useMarketData } from '@/hooks/useMarketData';
import { REFRESH_INTERVAL_MS } from '@/lib/config';
import { formatRelativeTime, formatTime } from '@/lib/format';
import { filterQuotes, sortQuotes, type SortMode } from '@/lib/search';

/** فاصله بروزرسانی به زبان ساده برای متن راهنما */
function humanizeInterval(ms: number): string {
  const seconds = Math.round(ms / 1000);
  if (seconds < 60) return `${seconds.toLocaleString('fa-IR')} ثانیه`;
  const minutes = Math.round(seconds / 60);
  return `${minutes.toLocaleString('fa-IR')} دقیقه`;
}

export default function HomePage() {
  const { results, status, lastUpdated, refresh, globalError } = useMarketData();
  const { favorites, isFavorite, toggle } = useFavorites();
  const [now, setNow] = useState<number>(() => Date.now());
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SortMode>('default');

  // ساعت کوچک برای «چند دقیقه پیش»؛ هر ۳۰ ثانیه تازه می‌شود
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const refreshing = status === 'loading' || status === 'refreshing';

  const hasQuery = query.trim() !== '';

  // جستجو و مرتب‌سازی روی داده بارگذاری‌شده انجام می‌شود؛ درخواست تازه‌ای نمی‌زند
  const visible = useMemo(
    () =>
      results
        .map((result) => ({
          ...result,
          quotes: sortQuotes(filterQuotes(result.quotes, query), sort),
        }))
        .filter((result) => {
          if (result.quotes.length > 0) return true;
          // بخش خالی فقط قبل از رسیدن داده یا وقتی خطا دارد نمایش داده می‌شود
          if (hasQuery) return false;
          return status === 'loading' || result.error !== null;
        }),
    [results, query, sort, hasQuery, status],
  );

  const visibleCategories = useMemo(
    () => visible.map((result) => result.category),
    [visible],
  );

  const totalQuotes = results.reduce((sum, result) => sum + result.quotes.length, 0);
  const shownQuotes = visible.reduce((sum, result) => sum + result.quotes.length, 0);

  return (
    <main className="page">
      <header className="topbar">
        <div className="topbar__brand">
          <span className="logo" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="20" height="20" focusable="false">
              <path
                d="M4 17.5l4.5-5.5 3.4 3.1L20 6.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M14.6 6.5H20v5.2"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <div className="topbar__titles">
            <h1 className="topbar__title">بازار امروز</h1>
            <p className="topbar__subtitle">نرخ لحظه‌ای بازارهای مالی</p>
          </div>
        </div>

        <div className="topbar__actions">
          <Link className="icon-btn" href="/favorites/" aria-label="صفحه علاقه‌مندی‌ها" title="علاقه‌مندی‌ها">
            <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" focusable="false">
              <path
                d="M12 3.6l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 9.8l5.9-.9z"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
            </svg>
            {favorites.length > 0 ? (
              <span className="icon-btn__count">{favorites.length.toLocaleString('fa-IR')}</span>
            ) : null}
          </Link>

          <InstallButton />

          <ThemeToggle />

          <button
            type="button"
            className="btn btn--primary"
            onClick={refresh}
            disabled={refreshing}
            aria-label="بروزرسانی نرخ‌ها"
          >
            {refreshing ? (
              <span className="spinner" aria-hidden="true" />
            ) : (
              <svg
                className="btn__icon"
                viewBox="0 0 24 24"
                width="16"
                height="16"
                aria-hidden="true"
                focusable="false"
              >
                <path
                  d="M20 11.5a8 8 0 1 0-2.3 5.6M20 5.5v6h-6"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            )}
            <span className="btn__label">{refreshing ? 'بروزرسانی…' : 'بروزرسانی'}</span>
          </button>
        </div>
      </header>

      <p className="statusline" aria-live="polite">
        {lastUpdated
          ? `آخرین بروزرسانی: ${formatRelativeTime(lastUpdated, now)} — ساعت ${formatTime(lastUpdated)} (تهران)`
          : 'در حال دریافت اولین داده…'}
        <span className="statusline__dot" aria-hidden="true" />
        <span className="statusline__extra">
          بروزرسانی خودکار هر {humanizeInterval(REFRESH_INTERVAL_MS)}
        </span>
      </p>

      <CategoryNav categories={visibleCategories} />

      <DashboardControls
        query={query}
        onQueryChange={setQuery}
        sort={sort}
        onSortChange={setSort}
        shown={shownQuotes}
        total={totalQuotes}
      />

      {globalError ? (
        <ErrorBox
          title="مشکل در دریافت داده"
          message={globalError}
          onRetry={refresh}
          busy={refreshing}
        />
      ) : null}

      {hasQuery && visible.length === 0 && !globalError && status !== 'loading' ? (
        <div className="empty-state empty-state--card">
          <h2>چیزی با این جستجو پیدا نشد</h2>
          <p>نام دارایی را کوتاه‌تر بنویسید یا عبارت جستجو را پاک کنید.</p>
          <button type="button" className="btn btn--primary" onClick={() => setQuery('')}>
            پاک کردن جستجو
          </button>
        </div>
      ) : (
        <div className="categories">
          {visible.map((result) => (
            <CategorySection
              key={result.category}
              result={result}
              loading={status === 'loading'}
              refreshing={refreshing}
              onRetry={refresh}
              now={now}
              isFavorite={isFavorite}
              onToggleFavorite={toggle}
            />
          ))}
        </div>
      )}

      <footer className="footer">
        <p>
          داده‌ها از APIهای عمومی و رایگان خوانده می‌شوند (طلا، سکه و انس از تابلو طلای اتحادیه
          تهران و در صورت قطعی از TGJU، ارزها و کالاها از TGJU و رمزارزها از CoinGecko). «حباب سکه» تخمین اختلاف قیمت بازار با
          ارزش ذاتی طلاست، نه توصیه معاملاتی.
          ستاره هر کارت را بزنید تا در صفحه
          <Link href="/favorites/"> علاقه‌مندی‌ها </Link>
          ذخیره شود؛ این فهرست فقط در همین مرورگر نگه‌داری می‌شود.
        </p>
      </footer>
    </main>
  );
}
