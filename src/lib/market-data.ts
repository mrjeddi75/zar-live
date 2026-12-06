import { ASSETS, CATEGORY_ORDER, COINGECKO_SOURCE, TGJU_PARSIAN_SOURCE, TGJU_SOURCE } from './config';
import { userMessageFor } from './errors';
import { fetchCoinGecko, mapCoinGeckoResponse } from './sources/coingecko';
import type { FetchLike } from './sources/tgju';
import { fetchTgjuSnapshot, mapTgjuSnapshot } from './sources/tgju';
import { fetchParsianTable, mapParsianTable } from './sources/tgjuParsian';
import type { AssetDefinition, Category, CategoryResult, ProviderId, Quote } from './types';

export interface LoadOptions {
  /** برای تست، fetch قابل تزریق است */
  fetchImpl?: FetchLike;
  signal?: AbortSignal;
  assets?: AssetDefinition[];
}

export interface LoadOutcome {
  results: CategoryResult[];
  /** زمان موفق‌ترین دریافت؛ اگر همه منابع خطا دادند null است */
  fetchedAt: string | null;
}

interface ProviderOutcome {
  name: string;
  quotes: Quote[];
  error: string | null;
}

export const PROVIDERS: ProviderId[] = ['tgju', 'tgju-parsian', 'coingecko'];

export function providerName(provider: ProviderId): string {
  if (provider === 'coingecko') return COINGECKO_SOURCE.name;
  if (provider === 'tgju-parsian') return TGJU_PARSIAN_SOURCE.name;
  return TGJU_SOURCE.name;
}

/** کدام منابع برای یک بخش داده می‌دهند (مثلاً طلا هم از tgju هم پارسیان) */
export function providersForCategory(
  category: Category,
  assets: AssetDefinition[] = ASSETS,
): ProviderId[] {
  const providers = new Set<ProviderId>();
  for (const asset of assets) {
    if (asset.category === category) providers.add(asset.provider);
  }
  return [...providers];
}

async function loadProvider(
  provider: ProviderId,
  assets: AssetDefinition[],
  fetchImpl: FetchLike,
  signal?: AbortSignal,
): Promise<ProviderOutcome> {
  try {
    if (provider === 'coingecko') {
      const payload = await fetchCoinGecko(assets, fetchImpl, signal, COINGECKO_SOURCE);
      return {
        name: COINGECKO_SOURCE.name,
        quotes: mapCoinGeckoResponse(payload, assets, COINGECKO_SOURCE.name),
        error: null,
      };
    }
    if (provider === 'tgju-parsian') {
      const table = await fetchParsianTable(fetchImpl, signal, TGJU_PARSIAN_SOURCE);
      return {
        name: TGJU_PARSIAN_SOURCE.name,
        quotes: mapParsianTable(table, assets, TGJU_PARSIAN_SOURCE.name),
        error: null,
      };
    }
    const snapshot = await fetchTgjuSnapshot(fetchImpl, signal, TGJU_SOURCE);
    return {
      name: TGJU_SOURCE.name,
      quotes: mapTgjuSnapshot(snapshot, assets, TGJU_SOURCE.name),
      error: null,
    };
  } catch (error) {
    return { name: providerName(provider), quotes: [], error: userMessageFor(error) };
  }
}

/**
 * بارگذاری همه دسته‌ها.
 *
 * هر منبع مستقل فراخوانی می‌شود، پس خطای یک منبع فقط نرخ‌های همان منبع را حذف
 * می‌کند؛ بقیه بخش‌ها سالم می‌مانند. مثلاً اگر TGJU قطع شود، «طلا و سکه» فقط
 * سکه پارسیان را نشان می‌دهد و رمزارزها دست‌نخورده‌اند.
 */
export async function loadMarketData(options: LoadOptions = {}): Promise<LoadOutcome> {
  const assets = options.assets ?? ASSETS;
  const fetchImpl = options.fetchImpl ?? fetch;
  const signal = options.signal;

  const outcomes = await Promise.all(
    PROVIDERS.map((provider) =>
      loadProvider(
        provider,
        assets.filter((asset) => asset.provider === provider),
        fetchImpl,
        signal,
      ),
    ),
  );

  const outcomeByProvider = new Map<ProviderId, ProviderOutcome>(
    PROVIDERS.map((provider, index) => [provider, outcomes[index]]),
  );

  const allQuotes = outcomes.flatMap((outcome) => outcome.quotes);

  const results: CategoryResult[] = CATEGORY_ORDER.map((category) => {
    const quotes = allQuotes.filter((quote) => quote.category === category);
    const failures = providersForCategory(category, assets)
      .map((provider) => outcomeByProvider.get(provider))
      .filter((outcome): outcome is ProviderOutcome => Boolean(outcome?.error));

    if (quotes.length > 0) {
      const expected = assets.filter((asset) => asset.category === category).length;
      const warnings = [];
      if (failures.length) warnings.push(`برخی منابع در دسترس نیستند: ${failures.map((failure) => failure.name).join('، ')}.`);
      if (quotes.length < expected) warnings.push(`${quotes.length} از ${expected} نرخ دریافت شد.`);
      return { category, quotes, error: null, sourceName: quotes[0].sourceName, warning: warnings.join(' ') || undefined };
    }
    const error = failures[0]?.error ?? 'برای این بخش نرخی از منبع برنگشت.';
    return {
      category,
      quotes,
      error,
      sourceName:
        failures[0]?.name ?? providerName(providersForCategory(category, assets)[0] ?? 'tgju'),
    };
  });

  const anySuccess = outcomes.some((outcome) => outcome.error === null);

  return { results, fetchedAt: anySuccess ? new Date().toISOString() : null };
}

/** وضعیت اولیه پیش از بارگذاری: همه بخش‌ها در حالت انتظار */
export function pendingResults(assets: AssetDefinition[] = ASSETS): CategoryResult[] {
  return CATEGORY_ORDER.map((category) => ({
    category,
    quotes: assets
      .filter((asset) => asset.category === category)
      .map((asset) => ({
        id: asset.id,
        labelFa: asset.labelFa,
        unitFa: asset.unitFa,
        category: asset.category,
        price: NaN,
        quoteCurrency: asset.quoteCurrency,
        decimals: asset.decimals,
        changePercent: null,
        changeAmount: null,
        updatedAt: null,
        sourceName: '',
      })),
    error: null,
    sourceName: '',
  }));
}
