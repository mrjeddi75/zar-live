import type { AssetDefinition, Quote } from './types';

/**
 * TGJU نرخ‌های بازار ایران (ارز) را به **ریال** منتشر می‌کند،
 * اما رابط کاربری «تومان» نشان می‌دهد؛ پس هر مقدار ریالی باید پیش از نمایش
 * تقسیم بر ۱۰ شود. منابعی مثل تابلو طلای اتحادیه تهران (estjt) که از ابتدا
 * تومانی می‌دهند، با rateUnit: 'toman' بدون تبدیل رد می‌شوند.
 */
export const RIAL_PER_TOMAN = 10;

/** تبدیل مبلغ ریالی به تومان؛ مقدار نامعتبر null می‌شود */
export function tomanFromRial(value: number | null | undefined): number | null {
  if (value === null || value === undefined || !Number.isFinite(value)) return null;
  return value / RIAL_PER_TOMAN;
}

export interface QuoteInput {
  asset: AssetDefinition;
  /** قیمت خام همان‌طور که منبع داده است */
  price: number;
  changePercent?: number | null;
  /** مقدار تغییر خام منبع */
  changeAmount?: number | null;
  updatedAt?: string | null;
  sourceName: string;
  /** واحد قیمت خام برای دارایی‌های تومانی: ریال (پیش‌فرض) یا تومان */
  rateUnit?: 'rial' | 'toman';
}

/**
 * ساخت یک نرخ آماده نمایش از قیمت خام منبع.
 * تنها نقطه تبدیل واحد است؛ آداپترها فقط عدد را از پاسخ بیرون می‌کشند.
 */
export function buildQuote(input: QuoteInput): Quote {
  const { asset } = input;
  const isTomanQuote = asset.quoteCurrency === 'IRT';
  const fromRial = isTomanQuote && (input.rateUnit ?? 'rial') === 'rial';
  const changeAmount = input.changeAmount ?? null;

  return {
    id: asset.id,
    labelFa: asset.labelFa,
    unitFa: asset.unitFa,
    category: asset.category,
    price: fromRial ? input.price / RIAL_PER_TOMAN : input.price,
    quoteCurrency: asset.quoteCurrency,
    decimals: asset.decimals,
    changePercent: input.changePercent ?? null,
    changeAmount: fromRial ? tomanFromRial(changeAmount) : changeAmount,
    updatedAt: input.updatedAt ?? null,
    sourceName: input.sourceName,
  };
}
