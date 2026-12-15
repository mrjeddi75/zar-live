import type { AssetDefinition, Category, ProviderId } from './types';

/**
 * تنظیمات مرکزی پروژه
 * برای عوض کردن منبع داده یا افزودن کلید API، تنها همین فایل و مقادیر
 * NEXT_PUBLIC_* در فایل .env.local را تغییر دهید (توضیح کامل در README.fa.md).
 */

export type { ProviderId };

export interface TgjuSourceConfig {
  name: string;
  /** آدرس JSON یکجای بازارهای tgju */
  snapshotUrl: string;
  categories: Category[];
}

export interface TgjuParsianSourceConfig {
  name: string;
  /** جدول لحظه‌ای سکه‌های پارسیان در API tgju */
  listUrl: string;
  categories: Category[];
}

export interface CoinGeckoSourceConfig {
  name: string;
  baseUrl: string;
  /** کلید اختیاری (Demo key)؛ خالی بودن آن هم کار می‌کند */
  demoKey: string;
  categories: Category[];
}

export const TGJU_SOURCE: TgjuSourceConfig = {
  name: 'TGJU',
  snapshotUrl:
    process.env.NEXT_PUBLIC_TGJU_SNAPSHOT_URL ?? 'https://call3.tgju.org/ajax.json',
  categories: ['currency', 'gold', 'commodity'],
};

export const TGJU_PARSIAN_SOURCE: TgjuParsianSourceConfig = {
  name: 'TGJU',
  listUrl:
    process.env.NEXT_PUBLIC_TGJU_PARSIAN_URL ??
    'https://api.tgju.org/v1/market/list-data?category_ids=79535&extra_data=1&lang=fa',
  categories: ['gold'],
};

export const COINGECKO_SOURCE: CoinGeckoSourceConfig = {
  name: 'CoinGecko',
  baseUrl: process.env.NEXT_PUBLIC_COINGECKO_BASE_URL ?? 'https://api.coingecko.com/api/v3',
  demoKey: process.env.NEXT_PUBLIC_COINGECKO_DEMO_KEY ?? '',
  categories: ['crypto'],
};

/** فاصله بروزرسانی خودکار؛ پیش‌فرض ۶۰ ثانیه */
export const DEFAULT_REFRESH_INTERVAL_MS = 60_000;

/** کمترین بازه مجاز؛ مقدار کمتر از این فقط سهمیه API را بی‌دلیل مصرف می‌کند */
export const MIN_REFRESH_INTERVAL_MS = 15_000;

/**
 * بازه بروزرسانی را از متغیر محیطی می‌خواند.
 * مقدار خالی، منفی یا غیرعددی به پیش‌فرض برمی‌گردد تا setInterval هرگز با
 * NaN یا صفر اجرا نشود (که باعث بروزرسانی پشت‌سرهم یا توقف کامل می‌شد).
 */
export function parseRefreshInterval(
  raw: string | number | undefined,
  fallback: number = DEFAULT_REFRESH_INTERVAL_MS,
): number {
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < MIN_REFRESH_INTERVAL_MS) return fallback;
  return Math.round(parsed);
}

export const REFRESH_INTERVAL_MS = parseRefreshInterval(
  process.env.NEXT_PUBLIC_REFRESH_INTERVAL_MS,
);

/** سقف زمان انتظار برای هر درخواست */
export const REQUEST_TIMEOUT_MS = 12_000;

export const CATEGORY_META: Record<Category, { title: string; description: string }> = {
  currency: {
    title: 'ارز',
    description: 'دلار و یورو و ۱۰ ارز پرطرفدار بازار آزاد تهران (به تومان)',
  },
  gold: {
    title: 'طلا و سکه',
    description: 'طلای ۱۸ و ۲۴ عیار، مثقال و سکه‌های رایج (به تومان)',
  },
  commodity: {
    title: 'بازار جهانی',
    description: 'نفت، فلزات گران‌بها، فلزات پایه و انرژی (به دلار)',
  },
  crypto: {
    title: 'رمزارزها',
    description: '۱۰ رمزارز برتر بازار (به دلار)',
  },
};

export const CATEGORY_ORDER: Category[] = ['currency', 'gold', 'commodity', 'crypto'];

/**
 * فهرست دارایی‌های نمایش‌داده‌شده.
 * برای افزودن یک دارایی جدید کافی است یک ردیف اینجا اضافه کنید و کلید معادلش
 * (tgjuKey، parsianName یا coingeckoId) را از همان منبع بردارید.
 */
export const ASSETS: AssetDefinition[] = [
  // ---------- ارز ----------
  {
    id: 'usd',
    labelFa: 'دلار آمریکا',
    unitFa: 'تومان',
    category: 'currency',
    quoteCurrency: 'IRT',
    provider: 'tgju',
    tgjuKey: 'price_dollar_rl',
  },
  {
    id: 'eur',
    labelFa: 'یورو',
    unitFa: 'تومان',
    category: 'currency',
    quoteCurrency: 'IRT',
    provider: 'tgju',
    tgjuKey: 'price_eur',
  },
  {
    id: 'aed',
    labelFa: 'درهم امارات',
    unitFa: 'تومان',
    category: 'currency',
    quoteCurrency: 'IRT',
    provider: 'tgju',
    tgjuKey: 'price_aed',
  },
  {
    id: 'try',
    labelFa: 'لیر ترکیه',
    unitFa: 'تومان',
    category: 'currency',
    quoteCurrency: 'IRT',
    provider: 'tgju',
    tgjuKey: 'price_try',
  },
  {
    id: 'gbp',
    labelFa: 'پوند انگلیس',
    unitFa: 'تومان',
    category: 'currency',
    quoteCurrency: 'IRT',
    provider: 'tgju',
    tgjuKey: 'price_gbp',
  },
  {
    id: 'cad',
    labelFa: 'دلار کانادا',
    unitFa: 'تومان',
    category: 'currency',
    quoteCurrency: 'IRT',
    provider: 'tgju',
    tgjuKey: 'price_cad',
  },
  {
    id: 'aud',
    labelFa: 'دلار استرالیا',
    unitFa: 'تومان',
    category: 'currency',
    quoteCurrency: 'IRT',
    provider: 'tgju',
    tgjuKey: 'price_aud',
  },
  {
    id: 'jpy',
    labelFa: 'ین ژاپن',
    // TGJU نرخ ین را برای هر ۱۰۰ ین منتشر می‌کند، نه هر ۱ ین
    unitFa: 'تومان (هر ۱۰۰ ین)',
    category: 'currency',
    quoteCurrency: 'IRT',
    provider: 'tgju',
    tgjuKey: 'price_jpy',
  },
  {
    id: 'cny',
    labelFa: 'یوان چین',
    unitFa: 'تومان',
    category: 'currency',
    quoteCurrency: 'IRT',
    provider: 'tgju',
    tgjuKey: 'price_cny',
  },
  {
    id: 'rub',
    labelFa: 'روبل روسیه',
    unitFa: 'تومان',
    category: 'currency',
    quoteCurrency: 'IRT',
    provider: 'tgju',
    tgjuKey: 'price_rub',
  },
  {
    id: 'chf',
    labelFa: 'فرانک سوئیس',
    unitFa: 'تومان',
    category: 'currency',
    quoteCurrency: 'IRT',
    provider: 'tgju',
    tgjuKey: 'price_chf',
  },
  {
    id: 'sar',
    labelFa: 'ریال عربستان',
    unitFa: 'تومان',
    category: 'currency',
    quoteCurrency: 'IRT',
    provider: 'tgju',
    tgjuKey: 'price_sar',
  },

  // ---------- طلا و سکه ----------
  {
    id: 'gold-18',
    labelFa: 'طلای ۱۸ عیار (هر گرم)',
    unitFa: 'تومان',
    category: 'gold',
    quoteCurrency: 'IRT',
    provider: 'tgju',
    tgjuKey: 'geram18',
  },
  {
    id: 'gold-24',
    labelFa: 'طلای ۲۴ عیار (هر گرم)',
    unitFa: 'تومان',
    category: 'gold',
    quoteCurrency: 'IRT',
    provider: 'tgju',
    tgjuKey: 'geram24',
  },
  {
    id: 'mesghal',
    labelFa: 'مثقال طلا',
    unitFa: 'تومان',
    category: 'gold',
    quoteCurrency: 'IRT',
    provider: 'tgju',
    tgjuKey: 'mesghal',
  },
  {
    id: 'sekke-emami',
    labelFa: 'سکه امامی',
    unitFa: 'تومان',
    category: 'gold',
    quoteCurrency: 'IRT',
    provider: 'tgju',
    tgjuKey: 'sekee',
  },
  {
    id: 'sekke-bahar',
    labelFa: 'سکه بهار آزادی',
    unitFa: 'تومان',
    category: 'gold',
    quoteCurrency: 'IRT',
    provider: 'tgju',
    tgjuKey: 'sekeb',
  },
  {
    id: 'sekke-nim',
    labelFa: 'نیم سکه',
    unitFa: 'تومان',
    category: 'gold',
    quoteCurrency: 'IRT',
    provider: 'tgju',
    tgjuKey: 'nim',
  },
  {
    id: 'sekke-rob',
    labelFa: 'ربع سکه',
    unitFa: 'تومان',
    category: 'gold',
    quoteCurrency: 'IRT',
    provider: 'tgju',
    tgjuKey: 'rob',
  },
  {
    id: 'sekke-gerami',
    labelFa: 'سکه گرمی',
    unitFa: 'تومان',
    category: 'gold',
    quoteCurrency: 'IRT',
    provider: 'tgju',
    tgjuKey: 'gerami',
  },
  {
    id: 'parsian-1g',
    labelFa: 'سکه ۱ گرمی پارسیان',
    unitFa: 'تومان',
    category: 'gold',
    quoteCurrency: 'IRT',
    provider: 'tgju-parsian',
    parsianName: 'سکه پارسیان ۱/۰۰۰',
  },

  // ---------- بازار جهانی ----------
  {
    id: 'oil-brent',
    labelFa: 'نفت برنت',
    unitFa: 'دلار (هر بشکه)',
    category: 'commodity',
    quoteCurrency: 'USD',
    provider: 'tgju',
    tgjuKey: 'oil_brent',
    decimals: 2,
  },
  {
    id: 'oil-wti',
    labelFa: 'نفت خام WTI',
    unitFa: 'دلار (هر بشکه)',
    category: 'commodity',
    quoteCurrency: 'USD',
    provider: 'tgju',
    tgjuKey: 'louisiana_light_oil',
    decimals: 2,
  },
  {
    id: 'gold-ounce',
    labelFa: 'انس جهانی طلا',
    unitFa: 'دلار (هر اونس)',
    category: 'commodity',
    quoteCurrency: 'USD',
    provider: 'tgju',
    tgjuKey: 'ons',
    decimals: 2,
  },
  {
    id: 'silver-ounce',
    labelFa: 'انس نقره',
    unitFa: 'دلار (هر اونس)',
    category: 'commodity',
    quoteCurrency: 'USD',
    provider: 'tgju',
    tgjuKey: 'silver',
    decimals: 2,
  },
  {
    id: 'copper',
    labelFa: 'مس',
    unitFa: 'دلار (هر پوند)',
    category: 'commodity',
    quoteCurrency: 'USD',
    provider: 'tgju',
    tgjuKey: 'basemetal-copper',
    decimals: 3,
  },
  {
    id: 'platinum',
    labelFa: 'پلاتین',
    unitFa: 'دلار (هر اونس)',
    category: 'commodity',
    quoteCurrency: 'USD',
    provider: 'tgju',
    tgjuKey: 'platinum',
    decimals: 2,
  },
  {
    id: 'palladium',
    labelFa: 'پالادیوم',
    unitFa: 'دلار (هر اونس)',
    category: 'commodity',
    quoteCurrency: 'USD',
    provider: 'tgju',
    tgjuKey: 'palladium',
    decimals: 2,
  },
  {
    id: 'aluminum',
    labelFa: 'آلومینیوم',
    unitFa: 'دلار (هر تن)',
    category: 'commodity',
    quoteCurrency: 'USD',
    provider: 'tgju',
    tgjuKey: 'basemetal-aluminum',
    decimals: 2,
  },
  {
    id: 'zinc',
    labelFa: 'روی',
    unitFa: 'دلار (هر تن)',
    category: 'commodity',
    quoteCurrency: 'USD',
    provider: 'tgju',
    tgjuKey: 'basemetal-zinc',
    decimals: 2,
  },
  {
    id: 'nickel',
    labelFa: 'نیکل',
    unitFa: 'دلار (هر تن)',
    category: 'commodity',
    quoteCurrency: 'USD',
    provider: 'tgju',
    tgjuKey: 'basemetal-nickel',
    decimals: 2,
  },
  {
    id: 'lead',
    labelFa: 'سرب',
    unitFa: 'دلار (هر تن)',
    category: 'commodity',
    quoteCurrency: 'USD',
    provider: 'tgju',
    tgjuKey: 'basemetal-lead',
    decimals: 2,
  },
  {
    id: 'tin',
    labelFa: 'قلع',
    unitFa: 'دلار (هر تن)',
    category: 'commodity',
    quoteCurrency: 'USD',
    provider: 'tgju',
    tgjuKey: 'basemetal-tin',
    decimals: 2,
  },
  {
    id: 'natural-gas',
    labelFa: 'گاز طبیعی',
    unitFa: 'دلار (هر MMBtu)',
    category: 'commodity',
    quoteCurrency: 'USD',
    provider: 'tgju',
    tgjuKey: 'energy_natural_gas',
    decimals: 3,
  },

  // ---------- رمزارزها (ده ارز برتر) ----------
  {
    id: 'btc',
    labelFa: 'بیت‌کوین',
    unitFa: 'دلار',
    category: 'crypto',
    quoteCurrency: 'USD',
    provider: 'coingecko',
    coingeckoId: 'bitcoin',
    decimals: 0,
  },
  {
    id: 'eth',
    labelFa: 'اتریوم',
    unitFa: 'دلار',
    category: 'crypto',
    quoteCurrency: 'USD',
    provider: 'coingecko',
    coingeckoId: 'ethereum',
    decimals: 2,
  },
  {
    id: 'usdt',
    labelFa: 'تتر',
    unitFa: 'دلار',
    category: 'crypto',
    quoteCurrency: 'USD',
    provider: 'coingecko',
    coingeckoId: 'tether',
    decimals: 4,
  },
  {
    id: 'bnb',
    labelFa: 'بایننس‌کوین',
    unitFa: 'دلار',
    category: 'crypto',
    quoteCurrency: 'USD',
    provider: 'coingecko',
    coingeckoId: 'binancecoin',
    decimals: 2,
  },
  {
    id: 'sol',
    labelFa: 'سولانا',
    unitFa: 'دلار',
    category: 'crypto',
    quoteCurrency: 'USD',
    provider: 'coingecko',
    coingeckoId: 'solana',
    decimals: 2,
  },
  {
    id: 'xrp',
    labelFa: 'ریپل',
    unitFa: 'دلار',
    category: 'crypto',
    quoteCurrency: 'USD',
    provider: 'coingecko',
    coingeckoId: 'ripple',
    decimals: 4,
  },
  {
    id: 'doge',
    labelFa: 'دوج‌کوین',
    unitFa: 'دلار',
    category: 'crypto',
    quoteCurrency: 'USD',
    provider: 'coingecko',
    coingeckoId: 'dogecoin',
    decimals: 4,
  },
  {
    id: 'ada',
    labelFa: 'کاردانو',
    unitFa: 'دلار',
    category: 'crypto',
    quoteCurrency: 'USD',
    provider: 'coingecko',
    coingeckoId: 'cardano',
    decimals: 4,
  },
  {
    id: 'trx',
    labelFa: 'ترون',
    unitFa: 'دلار',
    category: 'crypto',
    quoteCurrency: 'USD',
    provider: 'coingecko',
    coingeckoId: 'tron',
    decimals: 4,
  },
  {
    id: 'ton',
    labelFa: 'تون‌کوین',
    unitFa: 'دلار',
    category: 'crypto',
    quoteCurrency: 'USD',
    provider: 'coingecko',
    coingeckoId: 'the-open-network',
    decimals: 3,
  },
];

/** فهرست دارایی‌های هر منبع، برای فراخوانی یک‌باره هر API */
export function assetsOfProvider(provider: ProviderId): AssetDefinition[] {
  return ASSETS.filter((asset) => asset.provider === provider);
}

/** دارایی‌های یک بخش؛ برای شمارش کارت‌های اسکلت و ساخت فیلترها */
export function assetsInCategory(
  category: Category,
  assets: AssetDefinition[] = ASSETS,
): AssetDefinition[] {
  return assets.filter((asset) => asset.category === category);
}
