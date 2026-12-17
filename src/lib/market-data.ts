import {
  ASSETS,
  CATEGORY_ORDER,
  COINGECKO_SOURCE,
  ESTJT_SOURCE,
  TGJU_SOURCE,
} from './config';
import { logSourceError, userMessageFor } from './errors';
import { fetchCoinGecko, mapCoinGeckoResponse } from './sources/coingecko';
import { fetchEstjt, mapEstjt } from './sources/estjt';
import { fetchTgjuSnapshot, mapTgjuSnapshot, type TgjuSnapshot } from './sources/tgju';
import type {
  AssetDefinition,
  Category,
  CategoryResult,
  FetchLike,
  ProviderId,
  Quote,
} from './types';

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
  /** پاسخ خام TGJU برای استفاده به‌عنوان منبع پشتیبان estjt */
  snapshot?: TgjuSnapshot;
}


export const PROVIDERS: ProviderId[] = ['estjt', 'tgju', 'coingecko'];

export function providerName(provider: ProviderId): string {
  if (provider === 'coingecko') return COINGECKO_SOURCE.name;
  if (provider === 'estjt') return ESTJT_SOURCE.name;
  return TGJU_SOURCE.name;
}

/** کدام منابع برای یک بخش داده می‌دهند */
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
    if (provider === 'tgju') {
      const snapshot = await fetchTgjuSnapshot(fetchImpl, signal, TGJU_SOURCE);
      return {
        name: TGJU_SOURCE.name,
        quotes: mapTgjuSnapshot(snapshot, assets, TGJU_SOURCE.name),
        error: null,
        snapshot,
      };
    }
    const payload = await fetchEstjt(fetchImpl, signal, ESTJT_SOURCE);
    return {
      name: ESTJT_SOURCE.name,
      quotes: mapEstjt(payload, assets, ESTJT_SOURCE.name),
      error: null,
    };
  } catch (error) {
    // پیام کاربر کوتاه است؛ جزئیات فنی در کنسول می‌ماند تا عیب‌یابی سخت نشود
    logSourceError(provider, error);
    return { name: providerName(provider), quotes: [], error: userMessageFor(error) };
  }
}

/**
 * بارگذاری همه دسته‌ها.
 *
 * هر منبع مستقل فراخوانی می‌شود، پس خطای یک منبع فقط نرخ‌های همان منبع را حذف
 * می‌کند؛ بقیه بخش‌ها سالم می‌مانند. اگر estjt قطع شود، «طلا و سکه» از TGJU
 * (منبع پشتیبان) پر می‌شود؛ ارزها و رمزارزها هم مستقیم از منبع خودشان‌اند.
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

  // پشتیبان: اگر estjt جواب نداد (یا نرخی نداشت)، نرخ طلا و سکه از پاسخ TGJU
  // که همین حالا گرفته شد خوانده می‌شود تا بخش طلا خطا نشان ندهد.
  const estjtOutcome = outcomeByProvider.get('estjt');
  const tgjuOutcome = outcomeByProvider.get('tgju');
  if (estjtOutcome && tgjuOutcome?.snapshot) {
    const haveIds = new Set(estjtOutcome.quotes.map((quote) => quote.id));
    const missing = assets
      .filter(
        (asset) =>
          asset.provider === 'estjt' && asset.tgjuFallbackKey && !haveIds.has(asset.id),
      )
      .map((asset) => ({ ...asset, tgjuKey: asset.tgjuFallbackKey }));
    if (missing.length > 0) {
      try {
        const fallbackQuotes = mapTgjuSnapshot(tgjuOutcome.snapshot, missing, TGJU_SOURCE.name);
        estjtOutcome.quotes = [...estjtOutcome.quotes, ...fallbackQuotes];
        // چون نرخ پشتیبان داریم، خطای estjt دیگر باعث خطای بخش نمی‌شود
        estjtOutcome.error = null;
      } catch (error) {
        logSourceError('estjt-fallback', error);
      }
    }
  }

  const allQuotes = outcomes.flatMap((outcome) => outcome.quotes);

  const results: CategoryResult[] = CATEGORY_ORDER.map((category) => {
    const quotes = allQuotes.filter((quote) => quote.category === category);
    const failures = providersForCategory(category, assets)
      .map((provider) => outcomeByProvider.get(provider))
      .filter((outcome): outcome is ProviderOutcome => Boolean(outcome?.error));

    if (quotes.length > 0) {
      return { category, quotes, error: null, sourceName: quotes[0].sourceName };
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

/**
 * وضعیت اولیه پیش از بارگذاری: بخش‌ها خالی‌اند و رابط کاربری به‌جای عدد
 * ساختگی، «اسکلت بارگذاری» نشان می‌دهد.
 */
export function initialResults(): CategoryResult[] {
  return CATEGORY_ORDER.map((category) => ({
    category,
    quotes: [],
    error: null,
    sourceName: '',
  }));
}
