import type { AssetDefinition, Category, ProviderId } from './types';

/**
 * تنظیمات مرکزی پروژه
 * برای عوض کردن منبع داده یا افزودن کلید API، تنها همین فایل و مقادیر
 * NEXT_PUBLIC_* در فایل .env.local را تغییر دهید (توضیح کامل در README.fa.md).
 */

export type { ProviderId };

export interface EstjtSourceConfig {
  name: string;
  /** آدرس داده زنده تابلو طلای اتحادیه تهران (طلا، سکه و انس جهانی) */
  apiUrl: string;
  /**
   * قالب آدرس واسط‌های CORS به ترتیب امتحان؛ {url} با آدرس کدگذاری‌شده و
   * {rawUrl} با آدرس خام estjt جایگزین می‌شود. اگر همه خطا بدهند، درخواست
   * مستقیم به estjt فرستاده می‌شود. آرایه خالی → فقط درخواست مستقیم.
   */
  proxyUrls: string[];
  categories: Category[];
}

export interface TgjuSourceConfig {
  name: string;
  /** آدرس JSON یکجای TGJU (ارزها، طلا و کالاهای جهانی) */
  snapshotUrl: string;
  categories: Category[];
}

export interface CoinGeckoSourceConfig {
  name: string;
  baseUrl: string;
  /** کلید اختیاری (Demo key)؛ خالی بودن آن هم کار می‌کند */
  demoKey: string;
  categories: Category[];
}

/** واسط‌های پیش‌فرض CORS برای estjt؛ به همین ترتیب امتحان می‌شوند */
export const ESTJT_DEFAULT_PROXY_URLS: string[] = [
  'https://r.jina.ai/{rawUrl}',
  'https://api.allorigins.win/get?url={url}',
];

/**
 * فهرست واسط‌ها را از متغیر محیطی می‌خواند؛ چند آدرس را با کاما جدا کنید.
 * undefined → واسط‌های پیش‌فرض؛ رشته خالی → بدون واسط و فقط درخواست مستقیم.
 */
export function parseEstjtProxyUrls(raw: string | undefined): string[] {
  if (raw === undefined) return [...ESTJT_DEFAULT_PROXY_URLS];
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

export const ESTJT_SOURCE: EstjtSourceConfig = {
  name: 'تابلو طلای اتحادیه تهران',
  apiUrl:
    process.env.NEXT_PUBLIC_ESTJT_API_URL ??
    'https://www.estjt.ir/wp-admin/admin-ajax.php?action=tablotala_timer',
  // estjt هدر CORS ندارد؛ پاسخ از واسط‌های عمومی خوانده می‌شود
  proxyUrls: parseEstjtProxyUrls(process.env.NEXT_PUBLIC_ESTJT_PROXY_URL),
  categories: ['gold', 'commodity'],
};

export const TGJU_SOURCE: TgjuSourceConfig = {
  name: 'TGJU',
  snapshotUrl: process.env.NEXT_PUBLIC_TGJU_SNAPSHOT_URL ?? 'https://call3.tgju.org/ajax.json',
  categories: ['currency', 'commodity'],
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
    description: 'ارزهای اصلی بازار آزاد تهران: دلار، یورو، درهم، پوند، لیر و یوان (به تومان)',
  },
  gold: {
    title: 'طلا و سکه',
    description: 'طلای ۱۸ و ۲۴ عیار، مظنه تهران، سکه‌های رایج و سکه گرمی (به تومان)',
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
 * (estjtField، tgjuKey یا coingeckoId) را از همان منبع بردارید.
 */
export const ASSETS: AssetDefinition[] = [
  // ---------- ارز (TGJU — ریالی، در نمایش به تومان تبدیل می‌شود) ----------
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
  {
    id: 'iqd',
    labelFa: 'دینار عراق',
    unitFa: 'تومان',
    category: 'currency',
    quoteCurrency: 'IRT',
    provider: 'tgju',
    tgjuKey: 'price_iqd',
  },

  // ---------- طلا و سکه (تابلو طلای اتحادیه تهران — تومانی از ابتدا) ----------
  {
    id: 'gold-18',
    labelFa: 'طلای ۱۸ عیار (هر گرم)',
    unitFa: 'تومان',
    category: 'gold',
    quoteCurrency: 'IRT',
    provider: 'estjt',
    estjtField: 'IRG18',
    tgjuFallbackKey: 'tgju_gold_irg18',
  },
  {
    id: 'gold-24',
    labelFa: 'طلای ۲۴ عیار (هر گرم)',
    unitFa: 'تومان',
    category: 'gold',
    quoteCurrency: 'IRT',
    provider: 'estjt',
    estjtField: 'IRG24',
  },
  {
    id: 'mesghal',
    labelFa: 'مظنه تهران (مثقال طلا)',
    unitFa: 'تومان',
    category: 'gold',
    quoteCurrency: 'IRT',
    provider: 'estjt',
    estjtField: 'IRG17',
    tgjuFallbackKey: 'mesghal',
  },
  {
    id: 'sekke-emami',
    labelFa: 'سکه امامی (طرح جدید)',
    unitFa: 'تومان',
    category: 'gold',
    quoteCurrency: 'IRT',
    provider: 'estjt',
    estjtField: 'IRCNEW',
    tgjuFallbackKey: 'sekee',
  },
  {
    id: 'sekke-bahar',
    labelFa: 'سکه بهار آزادی (طرح قدیم)',
    unitFa: 'تومان',
    category: 'gold',
    quoteCurrency: 'IRT',
    provider: 'estjt',
    estjtField: 'IRCOLD',
    tgjuFallbackKey: 'sekeb',
  },
  {
    id: 'sekke-nim',
    labelFa: 'نیم سکه',
    unitFa: 'تومان',
    category: 'gold',
    quoteCurrency: 'IRT',
    provider: 'estjt',
    estjtField: 'IRC2',
    tgjuFallbackKey: 'nim',
  },
  {
    id: 'sekke-rob',
    labelFa: 'ربع سکه',
    unitFa: 'تومان',
    category: 'gold',
    quoteCurrency: 'IRT',
    provider: 'estjt',
    estjtField: 'IRC4',
    tgjuFallbackKey: 'rob',
  },
  {
    id: 'sekke-gerami',
    labelFa: 'سکه گرمی',
    unitFa: 'تومان',
    category: 'gold',
    quoteCurrency: 'IRT',
    provider: 'estjt',
    estjtField: 'IRCGRAM',
    tgjuFallbackKey: 'gerami',
  },

  // ---------- بازار جهانی ----------
  {
    id: 'gold-ounce',
    labelFa: 'انس جهانی طلا',
    unitFa: 'دلار (هر اونس)',
    category: 'commodity',
    quoteCurrency: 'USD',
    provider: 'estjt',
    estjtField: 'GOLD',
    tgjuFallbackKey: 'ons',
    decimals: 2,
  },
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
