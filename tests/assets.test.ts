import { describe, expect, it } from 'vitest';
import { ASSETS, CATEGORY_ORDER, assetsOfProvider } from '@/lib/config';

const byCategory = (category: string) => ASSETS.filter((asset) => asset.category === category);

describe('فهرست دارایی‌ها', () => {
  it('۱۲ ارز دارد: دلار و یورو + ۱۰ ارز پرطرفدار دیگر', () => {
    const currencies = byCategory('currency');
    expect(currencies).toHaveLength(12);
    expect(currencies.map((asset) => asset.id)).toEqual([
      'usd',
      'eur',
      'aed',
      'try',
      'gbp',
      'cad',
      'aud',
      'jpy',
      'cny',
      'rub',
      'chf',
      'sar',
    ]);
  });

  it('ین ژاپن به ازای هر ۱۰۰ ین نمایش داده می‌شود', () => {
    const jpy = ASSETS.find((asset) => asset.id === 'jpy');
    expect(jpy?.unitFa).toContain('۱۰۰');
  });

  it('طلای ۲۴ عیار و سکه ۱ گرمی پارسیان را دارد', () => {
    const ids = byCategory('gold').map((asset) => asset.id);
    expect(ids).toContain('gold-24');
    expect(ids).toContain('parsian-1g');
  });

  it('در بازار جهانی نقره و مس به‌همراه دست‌کم ۱۰ کالای دیگر هست', () => {
    const commodities = byCategory('commodity');
    const ids = commodities.map((asset) => asset.id);
    expect(ids).toContain('silver-ounce');
    expect(ids).toContain('copper');
    expect(commodities.length).toBeGreaterThanOrEqual(12);
  });

  it('ده رمزارز برتر را پوشش می‌دهد', () => {
    const crypto = byCategory('crypto');
    expect(crypto).toHaveLength(10);
    expect(crypto.map((asset) => asset.coingeckoId)).toEqual([
      'bitcoin',
      'ethereum',
      'tether',
      'binancecoin',
      'solana',
      'ripple',
      'dogecoin',
      'cardano',
      'tron',
      'the-open-network',
    ]);
  });

  it('هر دارایی به یک منبع معلوم نسبت داده شده و شناسه‌ها یکتا هستند', () => {
    const ids = ASSETS.map((asset) => asset.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const asset of ASSETS) {
      if (asset.provider === 'tgju') expect(asset.tgjuKey).toBeTruthy();
      if (asset.provider === 'tgju-parsian') expect(asset.parsianName).toBeTruthy();
      if (asset.provider === 'coingecko') expect(asset.coingeckoId).toBeTruthy();
    }
    expect(assetsOfProvider('coingecko')).toHaveLength(10);
    expect(CATEGORY_ORDER).toEqual(['currency', 'gold', 'commodity', 'crypto']);
  });
});
