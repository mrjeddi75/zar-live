import { TAKHMINZAN_SOURCE, type TakhminzanSourceConfig } from '../config';
import { DataSourceError, isAbortError } from '../errors';
import { toNumber } from '../parse';
import { buildQuote } from '../quote';
import type { AssetDefinition, FetchLike, Quote } from '../types';

/** هر ردیف پاسخ currencies-1.json تخمین‌زن (فقط فیلدهای مورد استفاده) */
export interface TakhminzanEntry {
  symbol?: string;
  /** آخرین قیمت؛ برای بازار ایران به تومان و برای کالاهای جهانی به دلار */
  close?: string | number;
  /** درصد تغییر نسبت به روز معاملاتی قبل */
  closeChgPer?: string | number;
  /** قیمت مرجع تغییر (برای محاسبه مقدار تغییر) */
  changeReferencePrice?: string | number;
  /** تاریخ میلادی به شکل 2026/12/15 */
  lastTradeDate?: string;
  /** ساعت ایران به شکل 14:53:12 */
  lastTradeTime?: string;
  title?: string;
  category?: string;
}

/** پاسخ ریشه شامل کلیدهایی مثل marketDetails و formatted هم هست */
export type TakhminzanPayload = Record<string, unknown>;

/**
 * زمان تخمین‌زن به وقت ایران است («2026/12/15» و «14:53:12»).
 * از سال ۱۴۰۱ ساعت تابستانی در ایران حذف شده، پس آفست ثابت +03:30 درست است.
 */
export function parseTakhminzanTimestamp(
  date: string | undefined | null,
  time: string | undefined | null,
): string | null {
  if (!date || !time) return null;
  const dateMatch = /^(\d{4})\/(\d{2})\/(\d{2})$/.exec(date.trim());
  const timeMatch = /^(\d{1,2}):(\d{2}):(\d{2})$/.exec(time.trim());
  if (!dateMatch || !timeMatch) return null;
  const [, y, m, d] = dateMatch;
  const [, hh, mm, ss] = timeMatch;
  const iso = `${y}-${m}-${d}T${hh.padStart(2, '0')}:${mm}:${ss}+03:30`;
  const parsed = new Date(iso);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

/** دریافت عکس لحظه‌ای بازار تخمین‌زن (همه نرخ‌ها در یک پاسخ) */
export async function fetchTakhminzan(
  fetchImpl: FetchLike = fetch,
  signal?: AbortSignal,
  config: TakhminzanSourceConfig = TAKHMINZAN_SOURCE,
): Promise<TakhminzanPayload> {
  let response: Response;
  try {
    response = await fetchImpl(config.apiUrl, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal,
      cache: 'no-store',
    });
  } catch (error) {
    if (isAbortError(error)) throw new DataSourceError('network', 'takhminzan: درخواست لغو شد');
    throw new DataSourceError('network', 'takhminzan: شبکه در دسترس نیست');
  }

  if (!response.ok) {
    throw new DataSourceError('http', 'takhminzan: پاسخ ناموفق', response.status);
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new DataSourceError('parse', 'takhminzan: بدنه پاسخ JSON نبود');
  }

  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new DataSourceError('parse', 'takhminzan: ساختار پاسخ غیرمنتظره بود');
  }
  return payload as TakhminzanPayload;
}

/**
 * تبدیل پاسخ تخمین‌زن به فهرست نرخ‌ها.
 * قیمت‌های بازار ایران در این منبع از ابتدا تومانی‌اند، پس با rateUnit: 'toman'
 * ساخته می‌شوند تا بر ۱۰ تقسیم نشوند.
 * دارایی‌هایی که در پاسخ نیستند یا مقدار نامعتبر دارند حذف می‌شوند، اما اگر
 * هیچ نرخی به دست نیاید خطا می‌دهیم تا خطا در بخش مربوطه نمایش داده شود.
 */
export function mapTakhminzan(
  payload: TakhminzanPayload,
  assets: AssetDefinition[],
  sourceName: string = TAKHMINZAN_SOURCE.name,
): Quote[] {
  const quotes: Quote[] = [];

  for (const asset of assets) {
    if (!asset.takhminzanSymbol) continue;
    const raw = payload[asset.takhminzanSymbol];
    if (!raw || typeof raw !== 'object') continue;
    const entry = raw as TakhminzanEntry;

    const price = toNumber(entry.close);
    if (price === null) continue;

    const reference = toNumber(entry.changeReferencePrice);
    const changeAmount = reference === null ? null : price - reference;

    quotes.push(
      buildQuote({
        asset,
        price,
        changePercent: toNumber(entry.closeChgPer),
        changeAmount,
        updatedAt: parseTakhminzanTimestamp(entry.lastTradeDate, entry.lastTradeTime),
        sourceName,
        rateUnit: 'toman',
      }),
    );
  }

  if (quotes.length === 0) {
    throw new DataSourceError('empty', 'takhminzan: هیچ نرخی برای دارایی‌های خواسته‌شده نبود');
  }
  return quotes;
}
