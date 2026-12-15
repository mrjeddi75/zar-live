import type { AssetDefinition, Category, ProviderId } from './types';

/**
 * تنظیمات مرکزی پروژه
 * برای عوض کردن منبع داده یا افزودن کلید API، تنها همین فایل و مقادیر
 * NEXT_PUBLIC_* در فایل .env.local را تغییر دهید (توضیح کامل در README.fa.md).
 */

export type { ProviderId };

export interface TakhminzanSourceConfig {
  name: string;
  /** آدرس JSON یکجای بازارهای تخمین‌زن (طلا، سکه، ارز و چند کالای جهانی) */
  apiUrl: string;
  categories: Category[];
}

export interface CoinGeckoSourceConfig {
  name: string;
  baseUrl: string;
  /** کلید اختیاری (Demo key)؛ خالی بودن آن هم کار می‌کند */
  demoKey: string;
  categories: Category[];
}

export const TAKHMINZAN_SOURCE: TakhminzanSourceConfig = {
  name: 'تخمین‌زن',
  apiUrl:
    process.env.NEXT_PUBLIC_TAKHMINZAN_API_URL ??
    'https://api.takhminzan.com/currencies-1.json',
  categories: ['currency', 'gold', 'commodity'],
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
    description: 'دلار، یورو و درهم امارات بازار آزاد تهران (به تومان)',
  },
  gold: {
    title: 'طلا و سکه',
    description: 'طلای ۱۸ و ۲۴ عیار، سکه‌های رایج و سکه ۱ گرمی پارسیان (به تومان)',
  },
  commodity: {
    title: 'بازار جهانی',
    description: 'نفت برنت، انس طلا و نقره و مس (به دلار)',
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
 * (takhminzanSymbol یا coingeckoId) را از همان منبع بردارید.
 */
export const ASSETS: AssetDefinition[] = [
  // ---------- ارز (تخمین‌زن) ----------
  {
    id: 'usd',
    labelFa: 'دلار آمریکا',
    unitFa: 'تومان',
    category: 'currency',
    quoteCurrency: 'IRT',
    provider: 'takhminzan',
    takhminzanSymbol: 'USD',
  },
  {
    id: 'eur',
    labelFa: 'یورو',
    unitFa: 'تومان',
    category: 'currency',
    quoteCurrency: 'IRT',
    provider: 'takhminzan',
    takhminzanSymbol: 'EUR',
  },
  {
    id: 'aed',
    labelFa: 'درهم امارات',
    unitFa: 'تومان',
    category: 'currency',
    quoteCurrency: 'IRT',
    provider: 'takhminzan',
    takhminzanSymbol: 'AED',
  },

  // ---------- طلا و سکه (تخمین‌زن) ----------
  {
    id: 'gold-18',
    labelFa: 'طلای ۱۸ عیار (هر گرم)',
    unitFa: 'تومان',
    category: 'gold',
    quoteCurrency: 'IRT',
    provider: 'takhminzan',
    takhminzanSymbol: 'Gold18',
  },
  {
    id: 'gold-24',
    labelFa: 'طلای ۲۴ عیار (هر گرم)',
    unitFa: 'تومان',
    category: 'gold',
    quoteCurrency: 'IRT',
    provider: 'takhminzan',
    takhminzanSymbol: 'Gold24',
  },
  {
    id: 'sekke-emami',
    labelFa: 'سکه امامی',
    unitFa: 'تومان',
    category: 'gold',
    quoteCurrency: 'IRT',
    provider: 'takhminzan',
    takhminzanSymbol: 'IMCOIN',
  },
  {
    id: 'sekke-bahar',
    labelFa: 'سکه بهار آزادی',
    unitFa: 'تومان',
    category: 'gold',
    quoteCurrency: 'IRT',
    provider: 'takhminzan',
    takhminzanSymbol: 'BACOIN',
  },
  {
    id: 'sekke-nim',
    labelFa: 'نیم سکه',
    unitFa: 'تومان',
    category: 'gold',
    quoteCurrency: 'IRT',
    provider: 'takhminzan',
    takhminzanSymbol: 'HACOIN',
  },
  {
    id: 'sekke-rob',
    labelFa: 'ربع سکه',
    unitFa: 'تومان',
    category: 'gold',
    quoteCurrency: 'IRT',
    provider: 'takhminzan',
    takhminzanSymbol: 'QUCOIN',
  },
  {
    id: 'sekke-gerami',
    labelFa: 'سکه گرمی',
    unitFa: 'تومان',
    category: 'gold',
    quoteCurrency: 'IRT',
    provider: 'takhminzan',
    takhminzanSymbol: 'GRCOIN',
  },
  {
    id: 'parsian-1g',
    labelFa: 'سکه ۱ گرمی پارسیان',
    unitFa: 'تومان',
    category: 'gold',
    quoteCurrency: 'IRT',
    provider: 'takhminzan',
    takhminzanSymbol: 'PARSIAN_1000',
  },

  // ---------- بازار جهانی (تخمین‌زن) ----------
  {
    id: 'oil-brent',
    labelFa: 'نفت برنت',
    unitFa: 'دلار (هر بشکه)',
    category: 'commodity',
    quoteCurrency: 'USD',
    provider: 'takhminzan',
    takhminzanSymbol: 'BRENT',
    decimals: 2,
  },
  {
    id: 'gold-ounce',
    labelFa: 'انس جهانی طلا',
    unitFa: 'دلار (هر اونس)',
    category: 'commodity',
    quoteCurrency: 'USD',
    provider: 'takhminzan',
    takhminzanSymbol: 'XAU',
    decimals: 2,
  },
  {
    id: 'silver-ounce',
    labelFa: 'انس نقره',
    unitFa: 'دلار (هر اونس)',
    category: 'commodity',
    quoteCurrency: 'USD',
    provider: 'takhminzan',
    takhminzanSymbol: 'XAG',
    decimals: 2,
  },
  {
    id: 'copper',
    labelFa: 'مس',
    unitFa: 'دلار (هر اونس)',
    category: 'commodity',
    quoteCurrency: 'USD',
    provider: 'takhminzan',
    takhminzanSymbol: 'COPPER_OZ',
    decimals: 3,
  },

  // ---------- رمزارزها (ده ارز برتر — CoinGecko) ----------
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
