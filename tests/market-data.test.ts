import { describe, expect, it, vi } from 'vitest';
import { ASSETS, TGJU_SOURCE } from '@/lib/config';
import { loadMarketData, pendingResults, providersForCategory } from '@/lib/market-data';

const tgjuPayload = {
  current: {
    price_dollar_rl: { p: '2,950,000', d: '0', dp: 0, ts: '2026-11-30 00:00:00' },
    price_eur: { p: '3,248,800', d: '0', dp: 0, ts: '2026-11-30 00:00:00' },
    geram18: { p: '257,853,000', d: '0', dp: 0, ts: '2026-11-30 00:00:00' },
    oil_brent: { p: '92.27', d: '1.44', dp: 1.59, ts: '2026-12-01 10:58:35' },
  },
};

const cryptoPayload = {
  bitcoin: { usd: 60581.41, usd_24h_change: 4.45 },
  ethereum: { usd: 1701.89, usd_24h_change: -1.1 },
};

/** یک fetch قلابی که پاسخ هر منبع را از روی URL انتخاب می‌کند */
function makeFetch(handlers: { tgju?: () => Promise<Response>; coingecko?: () => Promise<Response> }) {
  return vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes('tgju')) {
      if (!handlers.tgju) throw new Error('tgju not mocked');
      return handlers.tgju();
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
  it('هر بخش را به منبع یا منابع درست نسبت می‌دهد', () => {
    expect(providersForCategory('currency')).toEqual(['tgju']);
    expect(providersForCategory('gold')).toEqual(['tgju', 'tgju-parsian']);
    expect(providersForCategory('commodity')).toEqual(['tgju']);
    expect(providersForCategory('crypto')).toEqual(['coingecko']);
  });
});

describe('loadMarketData', () => {
  it('وقتی همه منابع سالم‌اند، هر چهار بخش نرخ دارند', async () => {
    const outcome = await loadMarketData({
      fetchImpl: makeFetch({ tgju: okJson(tgjuPayload), coingecko: okJson(cryptoPayload) }),
    });

    expect(outcome.results).toHaveLength(4);
    expect(outcome.results.every((result) => result.error === null)).toBe(true);
    expect(outcome.results.find((r) => r.category === 'currency')?.quotes).toHaveLength(2);
    expect(outcome.results.find((r) => r.category === 'crypto')?.quotes).toHaveLength(2);
    expect(outcome.fetchedAt).not.toBeNull();
  });

  it('خطای منبع ایرانی فقط سه بخش خودش را خطادار می‌کند و رمزارز سالم می‌ماند', async () => {
    const outcome = await loadMarketData({
      fetchImpl: makeFetch({
        tgju: () => Promise.resolve(new Response('down', { status: 500 })),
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

  it('نبود بخشی از داده‌ها با وجود نرخ سالم هشدار دارد', async () => {
    const outcome = await loadMarketData({
      fetchImpl: makeFetch({ tgju: okJson(tgjuPayload), coingecko: okJson(cryptoPayload) }),
    });
    expect(outcome.results.find((r) => r.category === 'currency')?.warning).toContain('نرخ دریافت شد');
    expect(outcome.results.find((r) => r.category === 'gold')?.warning).toContain('منابع');
  });

  it('خطای رمزارز بقیه بخش‌ها را از کار نمی‌اندازد', async () => {
    const outcome = await loadMarketData({
      fetchImpl: makeFetch({
        tgju: okJson(tgjuPayload),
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
        tgju: () => Promise.reject(new TypeError('Failed to fetch')),
        coingecko: () => Promise.reject(new TypeError('Failed to fetch')),
      }),
    });

    expect(outcome.fetchedAt).toBeNull();
    for (const result of outcome.results) {
      expect(result.error).toMatch(/فارسی|اتصال|منبع|نرخ/);
      expect(result.quotes).toHaveLength(0);
    }
  });
});

describe('pendingResults', () => {
  it('همه دارایی‌ها را با قیمت ناموجود و بدون خطا می‌سازد', () => {
    const results = pendingResults();
    const total = results.reduce((sum, result) => sum + result.quotes.length, 0);
    expect(total).toBe(ASSETS.length);
    expect(results.every((result) => result.error === null)).toBe(true);
    expect(results.every((result) => result.quotes.every((q) => Number.isNaN(q.price)))).toBe(true);
  });

  it('نام منبع پیکربندی‌شده را در نتایج بخش‌هایش برمی‌گرداند', async () => {
    const outcome = await loadMarketData({
      fetchImpl: makeFetch({ tgju: okJson(tgjuPayload), coingecko: okJson(cryptoPayload) }),
    });
    const currency = outcome.results.find((r) => r.category === 'currency');
    expect(currency?.sourceName).toBe(TGJU_SOURCE.name);
  });
});
