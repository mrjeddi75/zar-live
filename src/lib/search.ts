import type { Quote } from './types';

export type SortMode = 'default' | 'change-desc' | 'change-asc';

/** یکدست‌سازی متن برای جستجوی فارسی: ارقام، ی/ک عربی، نیم‌فاصله */
export function normalizeSearchText(value: string): string {
  return value
    .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[\u200c\u200f\u200e]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/** آیا نرخ با عبارت جستجو تطبیق دارد؟ (نام فارسی و شناسه) */
export function matchesQuery(quote: Pick<Quote, 'labelFa' | 'id'>, query: string): boolean {
  const needle = normalizeSearchText(query);
  if (!needle) return true;
  const haystack = `${normalizeSearchText(quote.labelFa)} ${normalizeSearchText(quote.id)}`;
  return needle.split(' ').every((part) => haystack.includes(part));
}

/** فیلتر نرخ‌ها؛ عبارت خالی همه را برمی‌گرداند */
export function filterQuotes(quotes: Quote[], query: string): Quote[] {
  if (!normalizeSearchText(query)) return quotes;
  return quotes.filter((quote) => matchesQuery(quote, query));
}

/**
 * مرتب‌سازی نرخ‌ها.
 * دارایی‌های بدون درصد تغییر (مثل سکه پارسیان) همیشه در انتها می‌مانند.
 */
export function sortQuotes(quotes: Quote[], mode: SortMode): Quote[] {
  if (mode === 'default') return quotes;

  const direction = mode === 'change-desc' ? -1 : 1;
  return [...quotes].sort((first, second) => {
    const a = first.changePercent;
    const b = second.changePercent;
    if (a === null && b === null) return 0;
    if (a === null) return 1;
    if (b === null) return -1;
    if (a === b) return 0;
    return a > b ? direction : -direction;
  });
}
