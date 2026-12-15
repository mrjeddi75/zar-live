import { COINGECKO_SOURCE, type CoinGeckoSourceConfig } from '../config';
import { DataSourceError, isAbortError } from '../errors';
import { toNumber } from '../parse';
import { buildQuote } from '../quote';
import type { AssetDefinition, Quote } from '../types';
import type { FetchLike } from './tgju';

/** پاسخ endpoint ساده قیمت CoinGecko */
export type CoinGeckoResponse = Record<
  string,
  { usd?: number; usd_24h_change?: number; last_updated_at?: number }
>;

/** ساخت آدرس درخواست قیمت‌های ساده برای فهرست دارایی‌ها */
export function buildCoinGeckoUrl(
  assets: AssetDefinition[],
  config: CoinGeckoSourceConfig = COINGECKO_SOURCE,
): string {
  const ids = assets
    .map((asset) => asset.coingeckoId)
    .filter((id): id is string => Boolean(id))
    .join(',');
  const url = new URL(`${config.baseUrl.replace(/\/$/, '')}/simple/price`);
  url.searchParams.set('ids', ids);
  url.searchParams.set('vs_currencies', 'usd');
  url.searchParams.set('include_24hr_change', 'true');
  url.searchParams.set('include_last_updated_at', 'true');
  return url.toString();
}

/**
 * دریافت نرخ رمزارزها از CoinGecko.
 * اگر کلید Demo در تنظیمات باشد به‌صورت هدر فرستاده می‌شود؛ بدون کلید هم
 * نسخه عمومی کار می‌کند، فقط سهمیه درخواست کمتری دارد.
 */
export async function fetchCoinGecko(
  assets: AssetDefinition[],
  fetchImpl: FetchLike = fetch,
  signal?: AbortSignal,
  config: CoinGeckoSourceConfig = COINGECKO_SOURCE,
): Promise<CoinGeckoResponse> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (config.demoKey) headers['x-cg-demo-api-key'] = config.demoKey;

  let response: Response;
  try {
    response = await fetchImpl(buildCoinGeckoUrl(assets, config), {
      method: 'GET',
      headers,
      signal,
      cache: 'no-store',
    });
  } catch (error) {
    if (isAbortError(error)) throw new DataSourceError('network', 'coingecko: درخواست لغو شد');
    throw new DataSourceError('network', 'coingecko: شبکه در دسترس نیست');
  }

  if (!response.ok) {
    // 429 یعنی سهمیه درخواست تمام شده؛ پیامش برای کاربر شفاف‌تر است
    if (response.status === 429) {
      throw new DataSourceError('http', 'coingecko: سهمیه درخواست تمام شد', 429);
    }
    throw new DataSourceError('http', 'coingecko: پاسخ ناموفق', response.status);
  }

  try {
    const payload = (await response.json()) as CoinGeckoResponse;
    if (!payload || typeof payload !== 'object') {
      throw new Error('bad shape');
    }
    return payload;
  } catch {
    throw new DataSourceError('parse', 'coingecko: پاسخ قابل خواندن نبود');
  }
}

/** تبدیل پاسخ CoinGecko به فهرست نرخ‌ها */
export function mapCoinGeckoResponse(
  payload: CoinGeckoResponse,
  assets: AssetDefinition[],
  sourceName: string = COINGECKO_SOURCE.name,
): Quote[] {
  const quotes: Quote[] = [];

  for (const asset of assets) {
    if (!asset.coingeckoId) continue;
    const row = payload[asset.coingeckoId];
    const price = toNumber(row?.usd);
    if (!row || price === null) continue;

    quotes.push(
      buildQuote({
        asset,
        price,
        changePercent: toNumber(row.usd_24h_change),
        updatedAt:
          typeof row.last_updated_at === 'number'
            ? new Date(row.last_updated_at * 1000).toISOString()
            : null,
        sourceName,
      }),
    );
  }

  if (quotes.length === 0) {
    throw new DataSourceError('empty', 'coingecko: هیچ نرخی برای رمزارزها نبود');
  }
  return quotes;
}
