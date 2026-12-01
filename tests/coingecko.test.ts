import { describe, expect, it, vi } from 'vitest';
import { ASSETS, COINGECKO_SOURCE } from '@/lib/config';
import { buildCoinGeckoUrl, fetchCoinGecko, mapCoinGeckoResponse } from '@/lib/sources/coingecko';

const cryptoAssets = ASSETS.filter((asset) => asset.coingeckoId);

describe('buildCoinGeckoUrl', () => {
  it('شناسه‌ها و پارامترهای لازم را در آدرس می‌گذارد', () => {
    const url = new URL(buildCoinGeckoUrl(cryptoAssets, COINGECKO_SOURCE));
    expect(url.searchParams.get('ids')).toBe(
      cryptoAssets.map((asset) => asset.coingeckoId).join(','),
    );
    expect(url.searchParams.get('ids')?.split(',')).toHaveLength(10);
    expect(url.searchParams.get('vs_currencies')).toBe('usd');
    expect(url.searchParams.get('include_24hr_change')).toBe('true');
  });

  it('آدرس پایه قابل تعویض است', () => {
    const url = buildCoinGeckoUrl(cryptoAssets, { ...COINGECKO_SOURCE, baseUrl: 'https://api.example.dev/v3/' });
    expect(url.startsWith('https://api.example.dev/v3/simple/price')).toBe(true);
  });
});

describe('mapCoinGeckoResponse', () => {
  it('قیمت و درصد تغییر را نگاشت می‌کند', () => {
    const quotes = mapCoinGeckoResponse(
      {
        bitcoin: { usd: 60581.41, usd_24h_change: 4.45, last_updated_at: 1_764_578_296 },
        ethereum: { usd: 1701.89, usd_24h_change: -1.1 },
      },
      cryptoAssets,
    );

    const btc = quotes.find((quote) => quote.id === 'btc');
    expect(btc?.price).toBeCloseTo(60581.41);
    expect(btc?.changePercent).toBeCloseTo(4.45);
    expect(btc?.updatedAt).toBe(new Date(1_764_578_296 * 1000).toISOString());
    expect(quotes.find((quote) => quote.id === 'eth')?.changePercent).toBeCloseTo(-1.1);
  });

  it('رمزارز غایب را حذف می‌کند', () => {
    const quotes = mapCoinGeckoResponse({ bitcoin: { usd: 100 } }, cryptoAssets);
    expect(quotes.map((quote) => quote.id)).toEqual(['btc']);
  });

  it('وقتی هیچ نرخی نباشد خطا می‌دهد', () => {
    expect(() => mapCoinGeckoResponse({}, cryptoAssets)).toThrowError();
  });
});

describe('fetchCoinGecko', () => {
  it('هدر کلید Demo را وقتی تنظیم شده باشد می‌فرستد', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ bitcoin: { usd: 1, usd_24h_change: 0 } }), { status: 200 }),
    ) as unknown as typeof fetch;

    await fetchCoinGecko(cryptoAssets, fetchImpl, undefined, {
      ...COINGECKO_SOURCE,
      demoKey: 'demo-key',
    });

    const [, init] = (fetchImpl as unknown as { mock: { calls: [string, RequestInit][] } }).mock.calls[0];
    expect((init.headers as Record<string, string>)['x-cg-demo-api-key']).toBe('demo-key');
  });

  it('خطای ۴۲۹ را با پیام مشخص گزارش می‌کند', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(new Response('{}', { status: 429 })) as unknown as typeof fetch;
    await expect(fetchCoinGecko(cryptoAssets, fetchImpl)).rejects.toMatchObject({
      code: 'http',
      status: 429,
    });
  });
});
