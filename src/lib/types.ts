// انواع مشترک لایه داده و رابط کاربری

export type Category = 'currency' | 'gold' | 'commodity' | 'crypto';

/** شناسه منبع داده هر دارایی */
export type ProviderId = 'estjt' | 'tgju' | 'coingecko';

/** واحد پولی‌ای که نرخ با آن نمایش داده می‌شود */
export type QuoteCurrency = 'IRT' | 'USD';

/** شکل fetch قابل تزریق در تست‌ها */
export type FetchLike = typeof fetch;

/** تعریف هر دارایی در فهرست نمایش */
export interface AssetDefinition {
  /** شناسه پایدار و یکتا برای کلید React و تست‌ها */
  id: string;
  labelFa: string;
  /** واحد نمایش، مثل «تومان» یا «دلار» */
  unitFa: string;
  category: Category;
  quoteCurrency: QuoteCurrency;
  /** منبعی که این دارایی از آن خوانده می‌شود */
  provider: ProviderId;
  /** نام فیلد معادل در پاسخ زنده تابلو طلای اتحادیه تهران (estjt) */
  estjtField?: string;
  /** کلید معادل در پاسخ JSON سایت TGJU */
  tgjuKey?: string;
  /** کلید پشتیبان در TGJU؛ اگر منبع اصلی (estjt) خطا داد از این کلید خوانده می‌شود */
  tgjuFallbackKey?: string;
  /** شناسه معادل در CoinGecko (برای رمزارزها) */
  coingeckoId?: string;
  /** تعداد رقم اعشار پیشنهادی برای نمایش */
  decimals?: number;
}

/** یک نرخ آماده نمایش */
export interface Quote {
  id: string;
  labelFa: string;
  unitFa: string;
  category: Category;
  price: number;
  quoteCurrency: QuoteCurrency;
  /** تعداد رقم اعشار پیشنهادی (اگر تعریف نشده باشد از واحد پول استفاده می‌شود) */
  decimals?: number;
  /** درصد تغییر؛ اگر منبع عددی نداشته باشد null است */
  changePercent: number | null;
  /** مقدار تغییر مطلق (اختیاری) */
  changeAmount: number | null;
  /** زمان آخرین به‌روزرسانی به شکل ISO؛ اگر منبع زمانی نداشته باشد null است */
  updatedAt: string | null;
  /** حباب سکه (درصد اختلاف با ارزش ذاتی)؛ فقط برای سکه‌ها محاسبه می‌شود */
  bubblePercent?: number | null;
  /** نام منبعی که این نرخ از آن آمده است */
  sourceName: string;
}

/** نتیجه بارگذاری یک دسته؛ خطا فقط همان دسته را از کار می‌اندازد */
export interface CategoryResult {
  category: Category;
  quotes: Quote[];
  error: string | null;
  sourceName: string;
}
