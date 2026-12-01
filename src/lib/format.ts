import type { QuoteCurrency } from './types';

// منطق نمایش: قالب‌بندی عدد، درصد و زمان به فارسی.
// این توابع خالص (pure) هستند تا در تست‌ها به‌سادگی بررسی شوند.

export type ChangeTone = 'up' | 'down' | 'flat';

const faNumber = new Intl.NumberFormat('fa-IR');
const faDecimal = new Intl.NumberFormat('fa-IR', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 2,
});

/** جهت تغییر برای رنگ‌آمیزی کارت */
export function changeTone(percent: number | null | undefined): ChangeTone {
  if (percent === null || percent === undefined || !Number.isFinite(percent)) return 'flat';
  if (percent > 0) return 'up';
  if (percent < 0) return 'down';
  return 'flat';
}

/** نمایش درصد تغییر با علامت، مثل «۲٫۳۴٪+» */
export function formatPercent(percent: number | null | undefined): string {
  if (percent === null || percent === undefined || !Number.isFinite(percent)) return '—';
  const sign = percent > 0 ? '+' : percent < 0 ? '−' : '';
  return `${sign}${faDecimal.format(Math.abs(percent))}٪`;
}

/** نمایش قیمت؛ تومان بدون اعشار و دلار با اعشار مناسب */
export function formatPrice(
  price: number | null | undefined,
  options: { quoteCurrency: QuoteCurrency; decimals?: number },
): string {
  if (price === null || price === undefined || !Number.isFinite(price)) return '—';
  const digits = options.decimals ?? (options.quoteCurrency === 'IRT' ? 0 : 2);
  const formatter = new Intl.NumberFormat('fa-IR', {
    minimumFractionDigits: digits > 0 ? Math.min(digits, 2) : 0,
    maximumFractionDigits: digits,
  });
  return formatter.format(price);
}

const faTime = new Intl.DateTimeFormat('fa-IR', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
  timeZone: 'Asia/Tehran',
});

/** ساعت آخرین بروزرسانی به وقت تهران، مثل «۱۰:۵۸» */
export function formatTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return faTime.format(date);
}

/** فاصله زمانی خوانا، مثل «همین حالا» یا «۳ دقیقه پیش» */
export function formatRelativeTime(
  iso: string | null | undefined,
  now: number = Date.now(),
): string {
  if (!iso) return '—';
  const time = new Date(iso).getTime();
  if (Number.isNaN(time)) return '—';

  const diffSeconds = Math.max(0, Math.round((now - time) / 1000));
  if (diffSeconds < 45) return 'همین حالا';

  const diffMinutes = Math.round(diffSeconds / 60);
  if (diffMinutes < 60) return `${faNumber.format(diffMinutes)} دقیقه پیش`;

  const diffHours = Math.round(diffMinutes / 60);
  if (diffHours < 24) return `${faNumber.format(diffHours)} ساعت پیش`;

  const diffDays = Math.round(diffHours / 24);
  return `${faNumber.format(diffDays)} روز پیش`;
}
