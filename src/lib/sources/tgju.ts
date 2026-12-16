import { TGJU_SOURCE, type TgjuSourceConfig } from '../config';
import { DataSourceError, isAbortError } from '../errors';
import { toNumber } from '../parse';
import { buildQuote } from '../quote';
import type { AssetDefinition, FetchLike, Quote } from '../types';

/** شکل ورودی هر ردیف در پاسخ tgju (فقط فیلدهای مورد استفاده) */
export interface TgjuEntry {
  /** قیمت (ریال برای بازار ایران، دلار برای کالاهای جهانی) */
  p?: string;
  /** بالاترین نرخ روز؛ فعلاً نمایش داده نمی‌شود ولی در پاسخ هست */
  h?: string | number;
  /** پایین‌ترین نرخ روز */
  l?: string | number;
  d?: string | number;
  dp?: string | number;
  ts?: string;
  t_en?: string;
}

export interface TgjuSnapshot {
  current?: Record<string, TgjuEntry>;
}

/**
 * زمان tgju به وقت ایران و بدون منطقه زمانی است («2026-12-01 10:58:16»).
 * از سال ۱۴۰۱ ساعت تابستانی در ایران حذف شده، پس آفست ثابت +03:30 درست است.
 */
export function parseTehranTimestamp(value: string | undefined | null): string | null {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const [, y, m, d, hh, mm, ss] = match;
  const date = new Date(`${y}-${m}-${d}T${hh}:${mm}:${ss}+03:30`);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

/** دریافت عکس لحظه‌ای بازار از TGJU (همه نرخ‌ها در یک پاسخ) */
export async function fetchTgjuSnapshot(
  fetchImpl: FetchLike = fetch,
  signal?: AbortSignal,
  config: TgjuSourceConfig = TGJU_SOURCE,
): Promise<TgjuSnapshot> {
  let response: Response;
  try {
    response = await fetchImpl(config.snapshotUrl, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal,
      cache: 'no-store',
    });
  } catch (error) {
    if (isAbortError(error)) throw new DataSourceError('network', 'tgju: درخواست لغو شد');
    throw new DataSourceError('network', 'tgju: شبکه در دسترس نیست');
  }

  if (!response.ok) {
    throw new DataSourceError('http', 'tgju: پاسخ ناموفق', response.status);
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new DataSourceError('parse', 'tgju: بدنه پاسخ JSON نبود');
  }

  const snapshot = payload as TgjuSnapshot;
  if (!snapshot || typeof snapshot !== 'object' || typeof snapshot.current !== 'object') {
    throw new DataSourceError('parse', 'tgju: ساختار پاسخ غیرمنتظره بود');
  }
  return snapshot;
}

/**
 * تبدیل عکس لحظه‌ای TGJU به فهرست نرخ‌ها.
 * TGJU نرخ بازار ایران را به ریال می‌دهد؛ buildQuote آن را به تومان تبدیل
 * می‌کند. دارایی‌هایی که در پاسخ نیستند یا مقدار نامعتبر دارند حذف می‌شوند،
 * اما اگر هیچ نرخی به دست نیاید خطا می‌دهیم.
 */
export function mapTgjuSnapshot(
  snapshot: TgjuSnapshot,
  assets: AssetDefinition[],
  sourceName: string = TGJU_SOURCE.name,
): Quote[] {
  const current = snapshot.current ?? {};
  const quotes: Quote[] = [];

  for (const asset of assets) {
    if (!asset.tgjuKey) continue;
    const entry = current[asset.tgjuKey];
    if (!entry) continue;

    const price = toNumber(entry.p);
    if (price === null) continue;

    quotes.push(
      buildQuote({
        asset,
        price,
        changePercent: toNumber(entry.dp),
        changeAmount: toNumber(entry.d),
        updatedAt: parseTehranTimestamp(entry.ts) ?? parseUpdatedAtFromEnglish(entry.t_en),
        sourceName,
      }),
    );
  }

  if (quotes.length === 0) {
    throw new DataSourceError('empty', 'tgju: هیچ نرخی برای دارایی‌های خواسته‌شده نبود');
  }
  return quotes;
}

/**
 * برخی ردیف‌ها فقط ساعت را دارند (مثل «10:58:16») و فقط تعداد نرخ‌های روزانه
 * تاریخ دارند. برای همین اگر ts نبود، از t_en با تاریخ امروز استفاده می‌کنیم.
 */
export function parseUpdatedAtFromEnglish(
  value: string | undefined | null,
  now: Date = new Date(),
): string | null {
  if (!value) return null;
  const match = /^(\d{1,2}):(\d{2}):(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const [, hh, mm, ss] = match;
  const iranToday = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Tehran',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
  const iso = parseTehranTimestamp(`${iranToday} ${hh.padStart(2, '0')}:${mm}:${ss}`);
  if (iso) return iso;
  return null;
}
