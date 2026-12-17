import { describe, expect, it, vi } from 'vitest';
import { ESTJT_SOURCE, TGJU_SOURCE } from '@/lib/config';
import { initialResults, loadMarketData, providersForCategory } from '@/lib/market-data';

const estjtPayload = {
  success: true,
  data: {
    date: '2026-12-15 12:20:03',
    GOLD: { value: 3700, compare_value: 9.48, compare_percent: 0.26 },
    IRG18: { value: 24747300, compare_value: -38345.8, compare_percent: 0.15 },
    IRCNEW: { value: 250200000, compare_value: 967283.07, compare_percent: 0.39 },
    IRCGRAM: { value: 0, compare_value: 0, compare_percent: 0 },
  },
};

const tgjuPayload = {
  current: {
    price_dollar_rl: { p: '2,849,800', d: '2,300', dp: 0.08, ts: '2026-12-15 15:51:05' },
    price_eur: { p: '3,073,700', d: '8,300', dp: 0.27, ts: '2026-12-15 15:51:08' },
    oil_brent: { p: '84.02', d: '0.9', dp: 1.09, ts: '2026-12-15 15:50:47' },
    silver: { p: '42.68', d: '0.74', dp: 1.76, ts: '2026-12-15 15:50:40' },
    'basemetal-copper': { p: '5.2169', d: '0.025', dp: 0.49, ts: '2026-12-15 15:49:30' },
  },
};

const cryptoPayload = {
  bitcoin: { usd: 60581.41, usd_24h_change: 4.45 },
  ethereum: { usd: 1701.89, usd_24h_change: -1.1 },
};

/** یک fetch قلابی که پاسخ هر منبع را از روی URL انتخاب می‌کند */
function makeFetch(handlers: {
  estjt?: () => Promise<Response>;
  tgju?: () => Promise<Response>;
  coingecko?: () => Promise<Response>;
}) {
  return vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    // آدرس estjt داخل واسط CORS کدگذاری شده است
    if (url.includes('allorigins') || url.includes('estjt')) {
      if (!handlers.estjt) throw new Error('estjt not mocked');
      return handlers.estjt();
    }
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

const healthy = () =>
  makeFetch({
    estjt: okJson(estjtPayload),
    tgju: okJson(tgjuPayload),
    coingecko: okJson(cryptoPayload),
  });

describe('providersForCategory', () => {
  it('هر بخش را به منبع درست نسبت می‌دهد', () => {
    expect(providersForCategory('currency')).toEqual(['tgju']);
    expect(providersForCategory('gold')).toEqual(['estjt']);
    expect(providersForCategory('commodity')).toEqual(['estjt', 'tgju']);
    expect(providersForCategory('crypto')).toEqual(['coingecko']);
  });
});

describe('loadMarketData', () => {
  it('وقتی همه منابع سالم‌اند، هر چهار بخش نرخ دارند', async () => {
    const outcome = await loadMarketData({ fetchImpl: healthy() });

    expect(outcome.results).toHaveLength(4);
    expect(outcome.results.every((result) => result.error === null)).toBe(true);
    expect(outcome.results.find((r) => r.category === 'currency')?.quotes).toHaveLength(2);
    expect(outcome.results.find((r) => r.category === 'gold')?.quotes).toHaveLength(2);
    expect(outcome.results.find((r) => r.category === 'commodity')?.quotes).toHaveLength(4);
    expect(outcome.results.find((r) => r.category === 'crypto')?.quotes).toHaveLength(2);
    expect(outcome.fetchedAt).not.toBeNull();
  });

  it('دلار TGJU را از ریال به تومان تبدیل می‌کند و طلای estjt تومانی را بدون تقسیم نگه می‌دارد', async () => {
    const outcome = await loadMarketData({ fetchImpl: healthy() });
    const byCategory = Object.fromEntries(outcome.results.map((r) => [r.category, r]));

    const usd = byCategory.currency.quotes.find((quote) => quote.id === 'usd');
    expect(usd?.price).toBe(284_980);

    const gold18 = byCategory.gold.quotes.find((quote) => quote.id === 'gold-18');
    expect(gold18?.price).toBe(24_747_300);

    const ounce = byCategory.commodity.quotes.find((quote) => quote.id === 'gold-ounce');
    expect(ounce?.price).toBeCloseTo(3700);
  });

  it('خطای estjt فقط بخش طلا را خطادار می‌کند و بقیه سالم می‌مانند', async () => {
    const outcome = await loadMarketData({
      fetchImpl: makeFetch({
        estjt: () => Promise.resolve(new Response('down', { status: 500 })),
        tgju: okJson(tgjuPayload),
        coingecko: okJson(cryptoPayload),
      }),
    });

    const byCategory = Object.fromEntries(outcome.results.map((r) => [r.category, r]));
    expect(byCategory.gold.error).toBeTruthy();
    expect(byCategory.gold.quotes).toHaveLength(0);
    // بازار جهانی هنوز نرخ‌های TGJU را دارد
    expect(byCategory.commodity.error).toBeNull();
    expect(byCategory.commodity.quotes).toHaveLength(3);
    expect(byCategory.currency.error).toBeNull();
    expect(byCategory.crypto.error).toBeNull();
    expect(outcome.fetchedAt).not.toBeNull();
  });

  it('اگر estjt خطا بدهد، طلا و سکه و انس از TGJU به‌عنوان منبع پشتیبان می‌آیند', async () => {
    const tgjuWithGold = {
      current: {
        ...tgjuPayload.current,
        tgju_gold_irg18: { p: '250,000,000', d: '300,000', dp: 0.12, ts: '2026-12-15 15:51:05' },
        mesghal: { p: '1,090,570,000', d: '5,020,000', dp: 0.46, ts: '2026-12-15 15:51:05' },
        sekee: { p: '2,540,800,000', d: '4,150,000', dp: 0.16, ts: '2026-12-15 15:51:05' },
        ons: { p: '3,684.94', d: '37.52', dp: 1.03, ts: '2026-12-15 15:51:05' },
      },
    };
    const outcome = await loadMarketData({
      fetchImpl: makeFetch({
        estjt: () => Promise.reject(new TypeError('Failed to fetch')),
        tgju: okJson(tgjuWithGold),
        coingecko: okJson(cryptoPayload),
      }),
    });

    const byCategory = Object.fromEntries(outcome.results.map((r) => [r.category, r]));
    expect(byCategory.gold.error).toBeNull();
    const gold18 = byCategory.gold.quotes.find((quote) => quote.id === 'gold-18');
    expect(gold18?.price).toBe(25_000_000);
    expect(gold18?.sourceName).toBe(TGJU_SOURCE.name);
    const emami = byCategory.gold.quotes.find((quote) => quote.id === 'sekke-emami');
    expect(emami?.price).toBe(254_080_000);
    const ounce = byCategory.commodity.quotes.find((quote) => quote.id === 'gold-ounce');
    expect(ounce?.price).toBeCloseTo(3684.94);
    expect(byCategory.commodity.error).toBeNull();
  });

  it('خطای TGJU فقط بخش ارز را خطادار می‌کند و طلا و انس سالم می‌مانند', async () => {
    const outcome = await loadMarketData({
      fetchImpl: makeFetch({
        estjt: okJson(estjtPayload),
        tgju: () => Promise.resolve(new Response('down', { status: 503 })),
        coingecko: okJson(cryptoPayload),
      }),
    });

    const byCategory = Object.fromEntries(outcome.results.map((r) => [r.category, r]));
    expect(byCategory.currency.error).toBeTruthy();
    expect(byCategory.gold.error).toBeNull();
    expect(byCategory.gold.quotes).toHaveLength(2);
    // بازار جهانی فقط انس را از estjt دارد
    expect(byCategory.commodity.error).toBeNull();
    expect(byCategory.commodity.quotes.map((quote) => quote.id)).toEqual(['gold-ounce']);
  });

  it('خطای رمزارز بقیه بخش‌ها را از کار نمی‌اندازد', async () => {
    const outcome = await loadMarketData({
      fetchImpl: makeFetch({
        estjt: okJson(estjtPayload),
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
        estjt: () => Promise.reject(new TypeError('Failed to fetch')),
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

  it('نام منبع پیکربندی‌شده را در نتایج بخش‌هایش برمی‌گرداند', async () => {
    const outcome = await loadMarketData({ fetchImpl: healthy() });
    const byCategory = Object.fromEntries(outcome.results.map((r) => [r.category, r]));
    expect(byCategory.currency.sourceName).toBe(TGJU_SOURCE.name);
    expect(byCategory.gold.sourceName).toBe(ESTJT_SOURCE.name);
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
