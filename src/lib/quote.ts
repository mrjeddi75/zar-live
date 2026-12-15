import type { AssetDefinition, Quote } from './types';

/**
 * TGJU همه نرخ‌های ایران (ارز، طلا، سکه) را به **ریال** منتشر می‌کند،
 * اما رابط کاربری «تومان» نشان می‌دهد؛ پس هر مقدار ریالی باید پیش از نمایش
 * تقسیم بر ۱۰ شود.
 */
export const RIAL_PER_TOMAN = 10;

/** تبدیل مبلغ ریالی به تومان؛ مقدار نامعتبر null می‌شود */
export function tomanFromRial(value: number | null | undefined): number | null {
  if (value === null || value === undefined || !Number.isFinite(value)) return null;
  return value / RIAL_PER_TOMAN;
}

export interface QuoteInput {
  asset: AssetDefinition;
  /** قیمت خام همان‌طور که منبع داده است (برای دارایی‌های ایرانی: ریال) */
  price: number;
  changePercent?: number | null;
  /** مقدار تغییر خام منبع (برای دارایی‌های ایرانی: ریال) */
  changeAmount?: number | null;
  updatedAt?: string | null;
  sourceName: string;
}

/**
 * ساخت یک نرخ آماده نمایش از قیمت خام منبع.
 * تنها نقطه تبدیل واحد است؛ آداپترها فقط عدد را از پاسخ بیرون می‌کشند.
 */
export function buildQuote(input: QuoteInput): Quote {
  const { asset } = input;
  const isRial = asset.quoteCurrency === 'IRT';
  const changeAmount = input.changeAmount ?? null;

  return {
    id: asset.id,
    labelFa: asset.labelFa,
    unitFa: asset.unitFa,
    category: asset.category,
    price: isRial ? input.price / RIAL_PER_TOMAN : input.price,
    quoteCurrency: asset.quoteCurrency,
    decimals: asset.decimals,
    changePercent: input.changePercent ?? null,
    changeAmount: isRial ? tomanFromRial(changeAmount) : changeAmount,
    updatedAt: input.updatedAt ?? null,
    sourceName: input.sourceName,
  };
}
