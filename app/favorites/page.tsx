'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { AssetCard } from '@/components/AssetCard';
import { ErrorBox } from '@/components/ErrorBox';
import { ThemeToggle } from '@/components/ThemeToggle';
import { useFavorites } from '@/hooks/useFavorites';
import { useMarketData } from '@/hooks/useMarketData';
import { ASSETS } from '@/lib/config';
import {
  filterByFavorites,
  mergeFavorites,
  parseImportedFavorites,
  toFavoritesExport,
} from '@/lib/favorites';
import { formatRelativeTime } from '@/lib/format';

/**
 * صفحه علاقه‌مندی‌ها: همان کارت‌های صفحه اصلی، فقط برای دارایی‌هایی که
 * کاربر با ستاره انتخاب کرده است. همه کارت‌ها در یک شبکه پیوسته و بدون
 * جدا کردن بازارها کنار هم قرار می‌گیرند. فهرست در localStorage مرورگر
 * ذخیره می‌شود و می‌توان آن را در فایل JSON خروجی/ورودی کرد.
 */
export default function FavoritesPage() {
  const { results, status, lastUpdated, refresh, globalError } = useMarketData();
  const { favorites, ready, isFavorite, toggle, setAll, clear } = useFavorites();
  const [now, setNow] = useState<number>(() => Date.now());
  const [notice, setNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const refreshing = status === 'loading' || status === 'refreshing';
  const waitingForData = !ready || (status === 'loading' && !lastUpdated);
  // شناسه‌های قدیمی که دیگر در فهرست دارایی‌ها نیستند شمارش و نمایش داده نمی‌شوند
  const knownIds = new Set(ASSETS.map((asset) => asset.id));
  const activeFavorites = favorites.filter((id) => knownIds.has(id));
  const favoriteQuotes = results.flatMap((result) => filterByFavorites(result.quotes, favorites));
  const hasFailedResult = results.some((result) => result.error !== null);
  const hasFavorites = activeFavorites.length > 0;

  const exportFavorites = () => {
    const payload = toFavoritesExport(activeFavorites);
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `bazaar-favorites-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setNotice('فایل علاقه‌مندی‌ها دانلود شد.');
  };

  const importFavorites = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const text = await file.text();
    const imported = parseImportedFavorites(
      text,
      ASSETS.map((asset) => asset.id),
    );

    if (imported.length === 0) {
      setNotice('این فایل معتبر نبود یا دارایی شناخته‌شده‌ای نداشت.');
      return;
    }
    setAll(mergeFavorites(favorites, imported));
    setNotice(`${imported.length.toLocaleString('fa-IR')} دارایی از فایل اضافه شد.`);
  };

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
                ? `${activeFavorites.length.toLocaleString('fa-IR')} دارایی انتخاب‌شده`
                : 'هنوز دارایی‌ای انتخاب نکرده‌اید'}
            </p>
          </div>
        </div>

        <div className="topbar__actions">
          <ThemeToggle />
          <button type="button" className="btn btn--primary" onClick={refresh} disabled={refreshing}>
            {refreshing ? 'بروزرسانی…' : 'بروزرسانی'}
          </button>
        </div>
      </header>

      <p className="statusline" aria-live="polite">
        {lastUpdated
          ? `آخرین بروزرسانی: ${formatRelativeTime(lastUpdated, now)}`
          : 'در حال دریافت داده…'}
      </p>

      {hasFavorites ? (
        <div className="favorites-tools">
          <button type="button" className="btn btn--ghost btn--sm" onClick={exportFavorites}>
            خروجی فایل
          </button>
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() => fileInputRef.current?.click()}
          >
            بارگذاری فایل
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="visually-hidden"
            onChange={importFavorites}
            aria-label="بارگذاری فایل علاقه‌مندی‌ها"
          />
          <button type="button" className="btn btn--ghost btn--sm" onClick={clear}>
            پاک کردن همه
          </button>
          {notice ? (
            <span className="favorites-tools__note" role="status">
              {notice}
            </span>
          ) : null}
        </div>
      ) : null}

      {globalError ? (
        <ErrorBox title="مشکل در دریافت داده" message={globalError} onRetry={refresh} busy={refreshing} />
      ) : null}

      {waitingForData ? (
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
          {hasFailedResult && !globalError ? (
            <ErrorBox
              title="برخی نرخ‌ها دریافت نشد"
              message="نرخ بعضی دارایی‌ها الان در دسترس نیست؛ بقیه کارت‌ها پایین‌تر نمایش داده می‌شوند."
              onRetry={refresh}
              busy={refreshing}
            />
          ) : null}
          <div className="asset-grid">
            {favoriteQuotes.map((quote) => (
              <AssetCard
                key={quote.id}
                quote={quote}
                now={now}
                favorite={isFavorite(quote.id)}
                onToggleFavorite={toggle}
              />
            ))}
          </div>
        </div>
      )}
    </main>
  );
}
