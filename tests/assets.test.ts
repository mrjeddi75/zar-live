import { describe, expect, it } from 'vitest';
import { ASSETS, CATEGORY_ORDER, assetsOfProvider } from '@/lib/config';

const byCategory = (category: string) => ASSETS.filter((asset) => asset.category === category);

describe('فهرست دارایی‌ها', () => {
  it('۳ ارز را دارد که تخمین‌زن پوشش می‌دهد', () => {
    const currencies = byCategory('currency');
    expect(currencies).toHaveLength(3);
    expect(currencies.map((asset) => asset.id)).toEqual(['usd', 'eur', 'aed']);
  });

  it('طلای ۲۴ عیار و سکه ۱ گرمی پارسیان را دارد', () => {
    const ids = byCategory('gold').map((asset) => asset.id);
    expect(byCategory('gold')).toHaveLength(8);
    expect(ids).toContain('gold-24');
    expect(ids).toContain('parsian-1g');
  });

  it('در بازار جهانی نفت برنت و انس‌ها و مس را دارد', () => {
    const commodities = byCategory('commodity');
    const ids = commodities.map((asset) => asset.id);
    expect(ids).toContain('oil-brent');
    expect(ids).toContain('gold-ounce');
    expect(ids).toContain('silver-ounce');
    expect(ids).toContain('copper');
    expect(commodities).toHaveLength(4);
  });

  it('ده رمزارز برتر را از CoinGecko پوشش می‌دهد', () => {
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
      if (asset.provider === 'takhminzan') expect(asset.takhminzanSymbol).toBeTruthy();
      if (asset.provider === 'coingecko') expect(asset.coingeckoId).toBeTruthy();
    }
    expect(assetsOfProvider('takhminzan')).toHaveLength(15);
    expect(assetsOfProvider('coingecko')).toHaveLength(10);
    expect(CATEGORY_ORDER).toEqual(['currency', 'gold', 'commodity', 'crypto']);
  });
});
