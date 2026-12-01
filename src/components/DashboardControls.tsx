'use client';

import type { SortMode } from '@/lib/search';

interface DashboardControlsProps {
  query: string;
  onQueryChange: (value: string) => void;
  sort: SortMode;
  onSortChange: (value: SortMode) => void;
  shown: number;
  total: number;
}

const SORT_OPTIONS: { value: SortMode; label: string }[] = [
  { value: 'default', label: 'پیش‌فرض' },
  { value: 'change-desc', label: 'بیشترین رشد' },
  { value: 'change-asc', label: 'بیشترین افت' },
];

/** جستجو و مرتب‌سازی؛ با ۴۵ دارایی، اولین چیزی است که کاربر روزمره لازم دارد */
export function DashboardControls({
  query,
  onQueryChange,
  sort,
  onSortChange,
  shown,
  total,
}: DashboardControlsProps) {
  const filtering = query.trim() !== '';

  return (
    <div className="controls">
      <div className="controls__search">
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false">
          <circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <path d="M16 16l4.2 4.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
        <input
          type="search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="جستجوی دارایی…"
          aria-label="جستجوی دارایی"
          className="controls__input"
          enterKeyHint="search"
        />
        {filtering ? (
          <button
            type="button"
            className="controls__clear"
            onClick={() => onQueryChange('')}
            aria-label="پاک کردن جستجو"
          >
            ×
          </button>
        ) : null}
      </div>

      <div className="controls__sorts" role="group" aria-label="مرتب‌سازی">
        {SORT_OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            className={`sort-chip${sort === option.value ? ' sort-chip--active' : ''}`}
            aria-pressed={sort === option.value}
            onClick={() => onSortChange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>

      {filtering ? (
        <p className="controls__count" role="status">
          {shown.toLocaleString('fa-IR')} از {total.toLocaleString('fa-IR')} دارایی
        </p>
      ) : null}
    </div>
  );
}
