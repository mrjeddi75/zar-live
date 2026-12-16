import { ESTJT_SOURCE, type EstjtSourceConfig } from '../config';
import { DataSourceError, isAbortError } from '../errors';
import { toNumber } from '../parse';
import { buildQuote } from '../quote';
import type { AssetDefinition, FetchLike, Quote } from '../types';

/** هر فیلد نرخی در پاسخ زنده estjt (فقط بخش‌های مورد استفاده) */
export interface EstjtEntry {
  /** قیمت؛ بازار ایران به تومان و انس جهانی به دلار */
  value?: string | number;
  /** مقدار تغییر نسبت به میانگین دیروز (علامت جهت تغییر از اینجا می‌آید) */
  compare_value?: string | number;
  /** بزرگی درصد تغییر (بدون علامت) */
  compare_percent?: string | number;
}

export interface EstjtData {
  /** زمان به UTC: «2026-12-15 12:20:03» */
  date?: string;
  [key: string]: unknown;
}

export interface EstjtPayload {
  success?: boolean;
  data?: EstjtData;
}

/**
 * زمان estjt در فیلد date به وقت UTC است («2026-12-15 12:20:03»).
 * زمان نمایشی فارسی (date_display) به وقت تهران است ولی تاریخ میلادی قابل
 * اتکا نیست، پس همان date میلادی UTC را به ISO تبدیل می‌کنیم.
 */
export function parseEstjtTimestamp(value: string | null | undefined): string | null {
  if (!value) return null;
  const match = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}:\d{2})$/.exec(value.trim());
  if (!match) return null;
  const parsed = new Date(`${match[1]}T${match[2]}Z`);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

/** آدرس درخواست با یک پارامتر یکتا تا واسط CORS پاسخ کهنه برنگرداند */
export function buildEstjtTargetUrl(config: EstjtSourceConfig, nonce: number = Date.now()): string {
  const target = new URL(config.apiUrl);
  target.searchParams.set('_', String(nonce));
  return target.toString();
}

/** ساخت آدرس واسط CORS؛ {url} با آدرس کدگذاری‌شده estjt جایگزین می‌شود */
export function buildEstjtRequestUrl(config: EstjtSourceConfig, nonce: number = Date.now()): string {
  const target = buildEstjtTargetUrl(config, nonce);
  if (!config.proxyUrl) return target;
  return config.proxyUrl.replace('{url}', encodeURIComponent(target));
}

async function fetchJson(
  fetchImpl: FetchLike,
  url: string,
  signal?: AbortSignal,
): Promise<unknown> {
  let response: Response;
  try {
    response = await fetchImpl(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal,
      cache: 'no-store',
    });
  } catch (error) {
    if (isAbortError(error)) throw new DataSourceError('network', 'estjt: درخواست لغو شد');
    throw new DataSourceError('network', 'estjt: شبکه در دسترس نیست');
  }

  if (!response.ok) {
    throw new DataSourceError('http', 'estjt: پاسخ ناموفق', response.status);
  }

  try {
    return await response.json();
  } catch {
    throw new DataSourceError('parse', 'estjt: بدنه پاسخ JSON نبود');
  }
}

/**
 * دریافت داده زنده تابلو طلای اتحادیه تهران (estjt).
 * estjt هدر CORS ندارد؛ پس پاسخ از طریق config.proxyUrl (پیش‌فرض allorigins)
 * خوانده می‌شود و اگر واسط پاسخ JSON خام بدهد یا آن را در فیلد contents بپیچد،
 * هر دو شکل پذیرفته می‌شود.
 */
export async function fetchEstjt(
  fetchImpl: FetchLike = fetch,
  signal?: AbortSignal,
  config: EstjtSourceConfig = ESTJT_SOURCE,
  nonce: number = Date.now(),
): Promise<EstjtPayload> {
  const url = buildEstjtRequestUrl(config, nonce);
  let raw = await fetchJson(fetchImpl, url, signal);

  // پاسخ /get در allorigins: { contents: "<json string>", status: {...} }
  if (raw && typeof raw === 'object' && 'contents' in raw) {
    const contents = (raw as { contents?: unknown }).contents;
    try {
      raw = typeof contents === 'string' ? JSON.parse(contents) : contents;
    } catch {
      throw new DataSourceError('parse', 'estjt: contents پاسخ قابل خواندن نبود');
    }
  }

  const payload = raw as EstjtPayload;
  if (!payload || typeof payload !== 'object' || !payload.data || typeof payload.data !== 'object') {
    throw new DataSourceError('parse', 'estjt: ساختار پاسخ غیرمنتظره بود');
  }
  return payload;
}

/**
 * تبدیل پاسخ estjt به فهرست نرخ‌ها.
 * قیمت‌های بازار ایران در estjt از ابتدا تومانی‌اند، پس با rateUnit: 'toman'
 * ساخته می‌شوند تا بر ۱۰ تقسیم نشوند. فیلدهای صفر (مثل IRG20) یا ناموجود حذف
 * می‌شوند و اگر هیچ نرخی نماند خطای «خالی» می‌دهیم.
 */
export function mapEstjt(
  payload: EstjtPayload,
  assets: AssetDefinition[],
  sourceName: string = ESTJT_SOURCE.name,
): Quote[] {
  const data = payload?.data;
  if (!data || typeof data !== 'object') {
    throw new DataSourceError('parse', 'estjt: ساختار پاسخ غیرمنتظره بود');
  }

  const updatedAt = parseEstjtTimestamp(typeof data.date === 'string' ? data.date : null);
  const quotes: Quote[] = [];

  for (const asset of assets) {
    if (!asset.estjtField) continue;
    const rawEntry = data[asset.estjtField];
    if (!rawEntry || typeof rawEntry !== 'object') continue;
    const entry = rawEntry as EstjtEntry;

    const price = toNumber(entry.value);
    if (price === null || price <= 0) continue;

    const changeAmount = toNumber(entry.compare_value);
    // estjt درصد را بدون علامت می‌دهد و جهت را در compare_value نگه می‌دارد
    const magnitude = toNumber(entry.compare_percent);
    const changePercent =
      magnitude === null
        ? null
        : changeAmount !== null && changeAmount < 0
          ? -Math.abs(magnitude)
          : Math.abs(magnitude);

    quotes.push(
      buildQuote({
        asset,
        price,
        changePercent,
        changeAmount,
        updatedAt,
        sourceName,
        rateUnit: 'toman',
      }),
    );
  }

  if (quotes.length === 0) {
    throw new DataSourceError('empty', 'estjt: هیچ نرخی برای دارایی‌های خواسته‌شده نبود');
  }
  return quotes;
}
