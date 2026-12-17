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

/** آدرس درخواست با یک پارامتر یکتا تا واسط‌ها پاسخ کهنه برنگردانند */
export function buildEstjtTargetUrl(config: EstjtSourceConfig, nonce: number = Date.now()): string {
  const target = new URL(config.apiUrl);
  target.searchParams.set('_', String(nonce));
  return target.toString();
}

/** جایگذاری آدرس estjt در قالب واسط CORS */
export function applyEstjtProxyTemplate(template: string, targetUrl: string): string {
  return template
    .replace(/\{rawUrl\}/g, targetUrl)
    .replace(/\{url\}/g, encodeURIComponent(targetUrl));
}

/**
 * فهرست آدرس‌هایی که به ترتیب امتحان می‌شوند: واسط‌های CORS و در آخر
 * درخواست مستقیم به estjt (که فقط اگر estjt هدر CORS بدهد از مرورگر کار می‌کند).
 */
export function buildEstjtRequestUrls(
  config: EstjtSourceConfig,
  nonce: number = Date.now(),
): string[] {
  const target = buildEstjtTargetUrl(config, nonce);
  const proxyUrls = config.proxyUrls
    .filter((template) => template.trim() !== '')
    .map((template) => applyEstjtProxyTemplate(template, target));
  return [...proxyUrls, target];
}

async function fetchText(
  fetchImpl: FetchLike,
  url: string,
  signal?: AbortSignal,
): Promise<string> {
  let response: Response;
  try {
    response = await fetchImpl(url, {
      method: 'GET',
      headers: { Accept: 'application/json, text/plain;q=0.9, */*;q=0.8' },
      signal,
      cache: 'no-store',
    });
  } catch (error) {
    if (isAbortError(error) || signal?.aborted) {
      throw new DataSourceError('network', 'estjt: درخواست لغو شد');
    }
    throw new DataSourceError('network', 'estjt: شبکه در دسترس نیست');
  }

  if (!response.ok) {
    throw new DataSourceError('http', 'estjt: پاسخ ناموفق', response.status);
  }

  try {
    return await response.text();
  } catch {
    throw new DataSourceError('parse', 'estjt: بدنه پاسخ قابل خواندن نبود');
  }
}

/** شکل‌های ممکن پاسخ واسط‌ها را به payload خام estjt تبدیل می‌کند */
export function extractEstjtPayload(raw: unknown): EstjtPayload | null {
  let value = raw;

  // متن خام (پاسخ مستقیم estjt یا خروجی متنی r.jina.ai)
  if (typeof value === 'string') {
    const start = value.indexOf('{');
    const end = value.lastIndexOf('}');
    if (start < 0 || end <= start) return null;
    try {
      value = JSON.parse(value.slice(start, end + 1));
    } catch {
      return null;
    }
  }

  if (!value || typeof value !== 'object') return null;

  // پاسخ /get در allorigins: { contents: "<json string>", status: {...} }
  if ('contents' in value) {
    const contents = (value as { contents?: unknown }).contents;
    if (typeof contents === 'string') {
      try {
        value = JSON.parse(contents);
      } catch {
        return null;
      }
    } else if (contents && typeof contents === 'object') {
      value = contents;
    } else {
      return null;
    }
  }

  const payload = value as EstjtPayload;
  if (!payload || typeof payload !== 'object' || !payload.data || typeof payload.data !== 'object') {
    return null;
  }
  return payload;
}

/** سقف انتظار هر تلاش estjt؛ تا واسط کند کل بارگذاری را معطل نکند */
export const ESTJT_ATTEMPT_TIMEOUT_MS = 5_000;

/**
 * دریافت داده زنده تابلو طلای اتحادیه تهران (estjt).
 * estjt هدر CORS ندارد؛ پس پاسخ به ترتیب از واسط‌های config.proxyUrls
 * (پیش‌فرض: r.jina.ai و allorigins) خوانده می‌شود و اگر همه خطا دادند،
 * درخواست مستقیم امتحان می‌شود. هر تلاش سقف زمانی دارد تا واسط کند یا
 * مسدود، مسیر را برای واسط بعدی (و منبع پشتیبان) باز کند.
 */
export async function fetchEstjt(
  fetchImpl: FetchLike = fetch,
  signal?: AbortSignal,
  config: EstjtSourceConfig = ESTJT_SOURCE,
  nonce: number = Date.now(),
  attemptTimeoutMs: number = ESTJT_ATTEMPT_TIMEOUT_MS,
): Promise<EstjtPayload> {
  const urls = buildEstjtRequestUrls(config, nonce);
  let lastError: DataSourceError | null = null;

  for (const url of urls) {
    if (signal?.aborted) {
      throw new DataSourceError('network', 'estjt: درخواست لغو شد');
    }
    const attempt = new AbortController();
    const onOuterAbort = () => attempt.abort();
    signal?.addEventListener('abort', onOuterAbort, { once: true });
    const timer = setTimeout(() => attempt.abort(), attemptTimeoutMs);

    try {
      const text = await fetchText(fetchImpl, url, attempt.signal);
      let parsed: unknown = text;
      try {
        parsed = JSON.parse(text);
      } catch {
        // متن ساده (مثل خروجی r.jina.ai)؛ extractEstjtPayload خودش JSON را جدا می‌کند
      }
      const payload = extractEstjtPayload(parsed);
      if (!payload) {
        throw new DataSourceError('parse', 'estjt: ساختار پاسخ غیرمنتظره بود');
      }
      return payload;
    } catch (error) {
      // فقط لغو از بیرون کل فرایند را متوقف می‌کند؛ سقف زمانی یعنی تلاش بعدی
      if (signal?.aborted) {
        throw new DataSourceError('network', 'estjt: درخواست لغو شد');
      }
      const dataError =
        error instanceof DataSourceError
          ? error
          : new DataSourceError('network', 'estjt: شبکه در دسترس نیست');
      lastError = dataError;
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onOuterAbort);
    }
  }

  throw lastError ?? new DataSourceError('network', 'estjt: شبکه در دسترس نیست');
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
