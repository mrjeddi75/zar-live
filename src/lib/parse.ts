// ابزارهای تبدیل عدد: پاسخ منابع داده عددها را گاهی با ویرگول، فاصله یا
// رقم فارسی برمی‌گردانند؛ همه‌چیز اینجا یکدست می‌شود.

const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

/** تبدیل ارقام فارسی/عربی به لاتین */
export function normalizeDigits(input: string): string {
  return input.replace(/[۰-۹٠-٩]/g, (ch) => {
    const p = PERSIAN_DIGITS.indexOf(ch);
    if (p >= 0) return String(p);
    return String(ARABIC_DIGITS.indexOf(ch));
  });
}

/**
 * تبدیل مقدار متنی منبع داده به عدد.
 * نمونه‌های پشتیبانی‌شده: "2,950,000" ، "۲٫۹۵۰٫۰۰۰" ، " 92.27 " ، 60581.41
 * هر مقدار نامعتبر (خالی، "-"، متن) به null تبدیل می‌شود تا لایه نمایش
 * به‌جای NaN، به‌صورت امن «بدون داده» نشان دهد.
 */
export function toNumber(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;

  const cleaned = normalizeDigits(String(value))
    .replace(/[٬،,\s\u00a0]/g, '')
    .replace(/٫/g, '.')
    .replace(/−|–/g, '-');

  if (cleaned === '' || cleaned === '-' || cleaned === '.') return null;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
}
