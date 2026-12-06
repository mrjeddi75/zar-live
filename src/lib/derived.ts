import type { CategoryResult, Quote } from './types';

/** وضعیت تازگی داده برای هر کارت */
export type FreshnessKind = 'live' | 'daily' | 'stale' | 'unknown';

/**
 * tgju ردیف‌های روزانه (ارز، طلا، برخی فلزات) را با ساعت ۰۰:۰۰ ثبت می‌کند.
 * این «داده قدیمی» نیست، بلکه «نرخ روزانه/بسته» است و باید صادقانه همین‌طور
 * نمایش داده شود تا کاربر فکر نکند قیمت همین لحظه است.
 */
export function freshnessOf(updatedAt: string | null, now: number = Date.now()): FreshnessKind {
  if (!updatedAt) return 'unknown';
  const time = new Date(updatedAt).getTime();
  if (Number.isNaN(time)) return 'unknown';

  const tehranClock = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    timeZone: 'Asia/Tehran',
  }).format(new Date(time));

  const ageMinutes = (now - time) / 60_000;
  if (ageMinutes < 0) return 'unknown';
  if (tehranClock === '00:00:00') return ageMinutes <= 1440 ? 'daily' : 'stale';

  return ageMinutes > 90 ? 'stale' : 'live';
}

/** وزن و عیار استاندارد سکه‌های نقدی برای محاسبه ارزش ذاتی */
export const COIN_SPECS: Record<string, { grams: number; purity: number }> = {
  'sekke-emami': { grams: 8.133, purity: 0.9 },
  'sekke-bahar': { grams: 8.133, purity: 0.9 },
  'sekke-nim': { grams: 4.0665, purity: 0.9 },
  'sekke-rob': { grams: 2.0333, purity: 0.9 },
  'sekke-gerami': { grams: 1, purity: 0.9 },
};

/** یک اونس تروی = ۳۱٫۱۰۳۴۷۶۸ گرم */
export const GRAMS_PER_OUNCE = 31.1034768;

/** ارزش ذاتی یک سکه بر پایه انس جهانی و نرخ دلار آزاد (به تومان) */
export function coinIntrinsicToman(
  grams: number,
  purity: number,
  ounceUsd: number,
  usdToman: number,
): number | null {
  if (!Number.isFinite(grams) || !Number.isFinite(purity)) return null;
  if (!Number.isFinite(ounceUsd) || !Number.isFinite(usdToman)) return null;
  if (grams <= 0 || ounceUsd <= 0 || usdToman <= 0) return null;
  return (ounceUsd / GRAMS_PER_OUNCE) * grams * purity * usdToman;
}

/**
 * حباب سکه: درصد اختلاف قیمت بازار با ارزش ذاتی.
 * عدد مثبت یعنی بازار گران‌تر از ارزش طلای داخل سکه معامله می‌شود.
 */
export function bubblePercent(marketToman: number, intrinsicToman: number): number | null {
  if (!Number.isFinite(marketToman) || !Number.isFinite(intrinsicToman)) return null;
  if (intrinsicToman <= 0) return null;
  return (marketToman / intrinsicToman - 1) * 100;
}

/**
 * افزودن معیارهای مشتق‌شده به نتایج: حباب سکه‌ها با استفاده از
 * نرخ دلار تومانی و انس جهانی موجود در همان پاسخ.
 */
export function withDerivedMetrics(results: CategoryResult[], now: number = Date.now()): CategoryResult[] {
  const all = results.flatMap((result) => result.quotes);
  const usd = all.find((quote) => quote.id === 'usd');
  const ounce = all.find((quote) => quote.id === 'gold-ounce');
  if (!usd || !ounce) return results;

  return results.map((result) => ({
    ...result,
    quotes: result.quotes.map((quote) => {
      const spec = COIN_SPECS[quote.id];
      if (!spec) return quote;
      if ([usd, ounce, quote].some((item) => freshnessOf(item.updatedAt, now) !== 'live')) {
        return { ...quote, bubblePercent: null };
      }
      const times = [usd, ounce, quote].map((item) => new Date(item.updatedAt!).getTime());
      if (Math.max(...times) - Math.min(...times) > 90 * 60_000) return { ...quote, bubblePercent: null };
      const intrinsic = coinIntrinsicToman(spec.grams, spec.purity, ounce.price, usd.price);
      const bubble = intrinsic === null ? null : bubblePercent(quote.price, intrinsic);
      return { ...quote, bubblePercent: bubble };
    }),
  }));
}

/** نرخ دلار و انس را از نتایج برای توضیح‌های UI بیرون می‌کشد */
export function marketBasis(results: CategoryResult[]): { usd: Quote | null; ounce: Quote | null } {
  const all = results.flatMap((result) => result.quotes);
  return {
    usd: all.find((quote) => quote.id === 'usd') ?? null,
    ounce: all.find((quote) => quote.id === 'gold-ounce') ?? null,
  };
}
