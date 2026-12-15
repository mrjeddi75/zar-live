import { describe, expect, it, vi } from 'vitest';
import { TAKHMINZAN_SOURCE } from '@/lib/config';
import { initialResults, loadMarketData, providersForCategory } from '@/lib/market-data';

const takhminzanPayload = {
  USD: {
    symbol: 'USD',
    close: '286600',
    closeChgPer: 0.28,
    changeReferencePrice: '285800',
    lastTradeDate: '2026/12/15',
    lastTradeTime: '14:53:12',
  },
  EUR: {
    symbol: 'EUR',
    close: '309240',
    closeChgPer: 0,
    changeReferencePrice: '309240',
    lastTradeDate: '2026/12/15',
    lastTradeTime: '14:53:12',
  },
  Gold18: {
    symbol: 'Gold18',
    close: '24782000',
    closeChgPer: 2.52,
    changeReferencePrice: '24172000',
    lastTradeDate: '2026/12/15',
    lastTradeTime: '14:53:12',
  },
  BRENT: {
    symbol: 'BRENT',
    close: '83.76',
    closeChgPer: -1.39,
    changeReferencePrice: '84.94',
    lastTradeDate: '2026/12/15',
    lastTradeTime: '14:52:25',
  },
};

const cryptoPayload = {
  bitcoin: { usd: 60581.41, usd_24h_change: 4.45 },
  ethereum: { usd: 1701.89, usd_24h_change: -1.1 },
};

/** یک fetch قلابی که پاسخ هر منبع را از روی URL انتخاب می‌کند */
function makeFetch(handlers: { takhminzan?: () => Promise<Response>; coingecko?: () => Promise<Response> }) {
  return vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes('takhminzan')) {
      if (!handlers.takhminzan) throw new Error('takhminzan not mocked');
      return handlers.takhminzan();
    }
    if (url.includes('coingecko')) {
      if (!handlers.coingecko) throw new Error('coingecko not mocked');
      return handlers.coingecko();
    }
    throw new Error(`unexpected url ${url}`);
  }) as unknown as typeof fetch;
}

const okJson = (payload: unknown) => () =>
  Promise.resolve(new Response(JSON.stringify(payload), { status: 200 }));

describe('providersForCategory', () => {
  it('هر بخش را به منبع درست نسبت می‌دهد', () => {
    expect(providersForCategory('currency')).toEqual(['takhminzan']);
    expect(providersForCategory('gold')).toEqual(['takhminzan']);
    expect(providersForCategory('commodity')).toEqual(['takhminzan']);
    expect(providersForCategory('crypto')).toEqual(['coingecko']);
  });
});

describe('loadMarketData', () => {
  it('وقتی همه منابع سالم‌اند، هر چهار بخش نرخ دارند', async () => {
    const outcome = await loadMarketData({
      fetchImpl: makeFetch({ takhminzan: okJson(takhminzanPayload), coingecko: okJson(cryptoPayload) }),
    });

    expect(outcome.results).toHaveLength(4);
    expect(outcome.results.every((result) => result.error === null)).toBe(true);
    expect(outcome.results.find((r) => r.category === 'currency')?.quotes).toHaveLength(2);
    expect(outcome.results.find((r) => r.category === 'crypto')?.quotes).toHaveLength(2);
    expect(outcome.fetchedAt).not.toBeNull();
  });

  it('نرخ دلار تومانی تخمین‌زن را بدون تقسیم نمایش می‌دهد', async () => {
    const outcome = await loadMarketData({
      fetchImpl: makeFetch({ takhminzan: okJson(takhminzanPayload), coingecko: okJson(cryptoPayload) }),
    });
    const usd = outcome.results
      .find((result) => result.category === 'currency')
      ?.quotes.find((quote) => quote.id === 'usd');
    expect(usd?.price).toBe(286_600);
  });

  it('خطای منبع ایرانی فقط سه بخش خودش را خطادار می‌کند و رمزارز سالم می‌ماند', async () => {
    const outcome = await loadMarketData({
      fetchImpl: makeFetch({
        takhminzan: () => Promise.resolve(new Response('down', { status: 500 })),
        coingecko: okJson(cryptoPayload),
      }),
    });

    const byCategory = Object.fromEntries(outcome.results.map((r) => [r.category, r]));
    expect(byCategory.currency.error).toBeTruthy();
    expect(byCategory.gold.error).toBeTruthy();
    expect(byCategory.commodity.error).toBeTruthy();
    expect(byCategory.crypto.error).toBeNull();
    expect(byCategory.crypto.quotes).toHaveLength(2);
    expect(outcome.fetchedAt).not.toBeNull();
  });

  it('خطای رمزارز بقیه بخش‌ها را از کار نمی‌اندازد', async () => {
    const outcome = await loadMarketData({
      fetchImpl: makeFetch({
        takhminzan: okJson(takhminzanPayload),
        coingecko: () => Promise.resolve(new Response('{}', { status: 429 })),
      }),
    });

    const byCategory = Object.fromEntries(outcome.results.map((r) => [r.category, r]));
    expect(byCategory.crypto.error).toContain('منبع داده');
    expect(byCategory.currency.error).toBeNull();
    expect(byCategory.gold.quotes.length).toBeGreaterThan(0);
  });

  it('پیام خطا فارسی و قابل نمایش به کاربر است', async () => {
    const outcome = await loadMarketData({
      fetchImpl: makeFetch({
        takhminzan: () => Promise.reject(new TypeError('Failed to fetch')),
        coingecko: () => Promise.reject(new TypeError('Failed to fetch')),
      }),
    });

    expect(outcome.fetchedAt).toBeNull();
    for (const result of outcome.results) {
      expect(result.error).toMatch(/فارسی|اتصال|منبع|نرخ/);
      expect(result.quotes).toHaveLength(0);
    }
  });

  it('نام منبع پیکربندی‌شده را در نتایج بخش‌هایش برمی‌گرداند', async () => {
    const outcome = await loadMarketData({
      fetchImpl: makeFetch({ takhminzan: okJson(takhminzanPayload), coingecko: okJson(cryptoPayload) }),
    });
    const currency = outcome.results.find((r) => r.category === 'currency');
    expect(currency?.sourceName).toBe(TAKHMINZAN_SOURCE.name);
  });
});

describe('initialResults', () => {
  it('هر چهار بخش را خالی و بدون خطا برای شروع می‌سازد', () => {
    const results = initialResults();
    expect(results.map((result) => result.category)).toEqual([
      'currency',
      'gold',
      'commodity',
      'crypto',
    ]);
    expect(results.every((result) => result.quotes.length === 0)).toBe(true);
    expect(results.every((result) => result.error === null)).toBe(true);
  });
});
