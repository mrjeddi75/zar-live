'use client';

interface FavoriteButtonProps {
  active: boolean;
  label: string;
  onToggle: () => void;
}

/** ستاره افزودن/حذف دارایی از علاقه‌مندی‌ها */
export function FavoriteButton({ active, label, onToggle }: FavoriteButtonProps) {
  return (
    <button
      type="button"
      className={`fav-btn${active ? ' fav-btn--active' : ''}`}
      onClick={onToggle}
      aria-pressed={active}
      aria-label={active ? `حذف ${label} از علاقه‌مندی‌ها` : `افزودن ${label} به علاقه‌مندی‌ها`}
      title={active ? 'حذف از علاقه‌مندی‌ها' : 'افزودن به علاقه‌مندی‌ها'}
    >
      <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false">
        <path
          d="M12 3.6l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 9.8l5.9-.9z"
          fill={active ? 'currentColor' : 'none'}
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}
