import { TGJU_PARSIAN_SOURCE, type TgjuParsianSourceConfig } from '../config';
import { DataSourceError, isAbortError } from '../errors';
import { normalizeDigits, toNumber } from '../parse';
import { buildQuote } from '../quote';
import type { AssetDefinition, Quote } from '../types';
import type { FetchLike } from './tgju';

/** جدول سکه‌های پارسیان در tgju: هر ردیف آرایه‌ای از سلول‌های HTML است */
export type ParsianRow = string[];

export interface ParsianTable {
  data?: ParsianRow[];
}

/** سلول HTML را به متن ساده تبدیل می‌کند */
export function cellText(cell: string | undefined): string {
  if (!cell) return '';
  return cell
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const JALALI_MONTHS = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
];

const faJalaliDay = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
  day: 'numeric',
  month: 'long',
  timeZone: 'Asia/Tehran',
});

/**
 * تاریخ شمسی بدون سال (مثل «۸ آذر») را به نزدیک‌ترین تاریخ میلادی در ۷۵ روز
 * گذشته تبدیل می‌کند — بدون وابستگی به کتابخانه تقویم، با همان ICU مرورگر.
 */
export function resolveRecentJalaliDate(
  label: string | undefined | null,
  now: Date = new Date(),
): string | null {
  if (!label) return null;
  const wanted = normalizeDigits(cellText(label)).replace(/[يى]/g, 'ی');
  if (!/\d/.test(wanted)) return null;
  if (!JALALI_MONTHS.some((month) => wanted.includes(month))) return null;

  for (let daysBack = 0; daysBack <= 75; daysBack += 1) {
    const candidate = new Date(now.getTime() - daysBack * 86_400_000);
    const formatted = normalizeDigits(faJalaliDay.format(candidate))
      .replace(/\u200f|\u200e/g, '')
      .trim();
    if (formatted === wanted) {
      // همان روز در ساعت صفر به وقت تهران
      const iranDate = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Tehran',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(candidate);
      return new Date(`${iranDate}T00:00:00+03:30`).toISOString();
    }
  }
  return null;
}

/** دریافت جدول لحظه‌ای سکه‌های پارسیان */
export async function fetchParsianTable(
  fetchImpl: FetchLike = fetch,
  signal?: AbortSignal,
  config: TgjuParsianSourceConfig = TGJU_PARSIAN_SOURCE,
): Promise<ParsianTable> {
  let response: Response;
  try {
    response = await fetchImpl(config.listUrl, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal,
      cache: 'no-store',
    });
  } catch (error) {
    if (isAbortError(error)) throw new DataSourceError('network', 'parsian: درخواست لغو شد');
    throw new DataSourceError('network', 'parsian: شبکه در دسترس نیست');
  }

  if (!response.ok) {
    throw new DataSourceError('http', 'parsian: پاسخ ناموفق', response.status);
  }

  try {
    const payload = (await response.json()) as ParsianTable;
    if (!payload || !Array.isArray(payload.data)) {
      throw new Error('bad shape');
    }
    return payload;
  } catch {
    throw new DataSourceError('parse', 'parsian: پاسخ قابل خواندن نبود');
  }
}

/**
 * نگاشت ردیف‌های جدول پارسیان به نرخ‌ها.
 * ستون‌های جدول tgju: [نام، قیمت (ریال)، تاریخ شمسی، تغییر، درصد تغییر، …]
 */
export function mapParsianTable(
  table: ParsianTable,
  assets: AssetDefinition[],
  sourceName: string = TGJU_PARSIAN_SOURCE.name,
  now: Date = new Date(),
): Quote[] {
  const rows = table.data ?? [];
  const quotes: Quote[] = [];

  for (const asset of assets) {
    if (!asset.parsianName) continue;
    const row = rows.find((cells) => cellText(cells[0]) === asset.parsianName);
    if (!row) continue;

    const price = toNumber(cellText(row[1]));
    if (price === null) continue;

    quotes.push(
      buildQuote({
        asset,
        price,
        changePercent: toNumber(cellText(row[4])),
        changeAmount: toNumber(cellText(row[3])),
        updatedAt: resolveRecentJalaliDate(cellText(row[2]), now),
        sourceName,
      }),
    );
  }

  if (quotes.length === 0) {
    throw new DataSourceError('empty', 'parsian: ردیف سکه پارسیان پیدا نشد');
  }
  return quotes;
}
